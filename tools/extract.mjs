#!/usr/bin/env node
/**
 * WebGrab CI —— 网站前端源码自动提取器
 * 目标站、并发、层数等全部走环境变量，代码不硬编码任何站点。
 *
 * 四通道采集：
 *   1) Playwright 真实浏览器请求记录（page.on('request')）
 *   2) DOM 遍历 + Performance Resource Timing
 *   3) 滚动触发懒加载
 *   4) 原生 BFS 沿文本引用递归 + 两条正则抽引用
 *
 * 落盘：按 host + path 还原目录，query 加哈希后缀，路径穿越清洗。
 * 补丁：抓取 index.html 后若存在 MODS_FILE 则重新注入增强脚本引用。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

// ---------- 配置（全部来自环境变量） ----------
function intEnv(name, def, min, max) {
  const n = parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}
function boolEnv(name, def) {
  const v = (process.env[name] ?? '').toLowerCase();
  if (v === '1' || v === 'true' || v === 'yes') return true;
  if (v === '0' || v === 'false' || v === 'no') return false;
  return def;
}

const TARGET = (process.env.TARGET_URL || '').trim();
const OUT_DIR = process.env.OUT_DIR || 'app/src/main/assets';
const SEED_FILE = process.env.SEED_FILE || 'index.html';
const MAX_DEPTH = intEnv('MAX_DEPTH', 8, 1, 30);
const CONCURRENCY = intEnv('CONCURRENCY', 8, 1, 32);
const REQ_TIMEOUT = intEnv('REQ_TIMEOUT', 45, 5, 180) * 1000;  // 环境变量单位：秒
const WAIT_MS = intEnv('WAIT_MS', 3000, 0, 60000);
const MAX_FILE_MB = intEnv('MAX_FILE_MB', 512, 1, 4096);
const SCROLL = boolEnv('SCROLL', true);
const MODS_FILE = process.env.MODS_FILE || 'mods.js';       // 需重新注入的增强脚本
const MODS_TAG = process.env.MODS_TAG || '<script src="/mods.js"></script>';
const EXTRA_HOSTS = new Set(
  (process.env.EXTRA_HOSTS || '')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
         + '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 WebGrabCI/2.0';

if (!TARGET) {
  console.error('[webgrab] 缺少 TARGET_URL 环境变量，请把目标站配置为仓库 Variable。');
  process.exit(2);
}
let ORIGIN = '';
try { ORIGIN = new URL(TARGET).origin; }
catch (e) { console.error('[webgrab] TARGET_URL 非法:', TARGET); process.exit(2); }

// ---------- 全局状态 ----------
const found = new Map();                 // url -> hint，去重保序
const seenDownload = new Set();
let nDownload = 0, nFail = 0, nBytes = 0;
let cookieHeader = '';
let chromium = null;

function log(...a) { console.log('[webgrab]', ...a); }

function put(u, hint = '') {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return;
    if (u.includes('data:') || u.includes('blob:')) return;
    if (!found.has(x.href) || !found.get(x.href)) found.set(x.href, hint);
  } catch (e) {}
}
function isHttp(u) { return /^https?:\/\//i.test(u || ''); }
function resolve(base, r) {
  try {
    if (r.startsWith('//')) return 'https:' + r;
    return new URL(r, base).href;
  } catch (e) { return null; }
}

// URL -> 相对路径：host + path，空路径补 index.html，query 加哈希，清洗非法字符
function pathOf(u) {
  try {
    const x = new URL(u);
    let p = x.pathname || '';
    if (!p || p.endsWith('/')) p += 'index.html';
    if (x.search) p += '.' + crypto.createHash('sha1').update(x.search).digest('hex').slice(0, 8) + '.q';
    let rel = (x.hostname || 'unknown') + p;
    rel = rel.replace(/\.\./g, '_').replace(/[:*?"<>|]/g, '_').replace(/\\/g, '_');
    return rel;
  } catch (e) {
    return 'raw_' + crypto.createHash('sha1').update(String(u)).digest('hex').slice(0, 16);
  }
}

function isTextUrl(u) {
  try {
    let p = new URL(u).pathname.toLowerCase();
    const q = p.indexOf('?'); if (q > 0) p = p.slice(0, q);
    return p.endsWith('/') || /\.(js|mjs|cjs|css|html?|json|txt|xml|map|webmanifest|glsl|bin|svg)$/.test(p);
  } catch (e) { return false; }
}

// ---------- 两条引用抽取正则（与 WebGrab App 一致） ----------
const RE_QUOTED = /(?:import\s*\(|\bfrom\s*|\bimport\s+|\bsrc\s*=|\bhref\s*=|\burl\s*\(|sourceMappingURL\s*=)\s*["']([^"'\s>]{2,400})["']/g;
const RE_BARE = /["'](\/[^\"'\s]{2,300}\.(?:js|mjs|cjs|css|json|html|wasm|png|jpe?g|webp|gif|svg|wav|mp3|ogg|m4a|bin|txt|raw|webmanifest))["']/g;

function extractRefs(base, body) {
  const out = new Set();
  for (const re of [RE_QUOTED, RE_BARE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(body)) !== null) {
      const r = m[1];
      if (!r || r.length < 2) continue;
      const low = r.toLowerCase();
      if (low.startsWith('data:') || low.startsWith('blob:')
          || low.startsWith('javascript:') || low.startsWith('#') || low.startsWith('about:')) continue;
      const abs = resolve(base, r);
      if (abs && isHttp(abs)) out.add(abs);
    }
    if (out.size > 50000) break;
  }
  return out;
}

// ---------- HTTP 拉取（Node fetch，带 Cookie/UA/Referer） ----------
async function httpGet(u, { maxMB = MAX_FILE_MB, timeout = REQ_TIMEOUT } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const headers = { 'User-Agent': UA, 'Accept': '*/*', 'Referer': ORIGIN + '/' };
    if (cookieHeader) headers['Cookie'] = cookieHeader;
    const res = await fetch(u, { redirect: 'follow', signal: ctrl.signal, headers });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxMB * 1024 * 1024) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxMB * 1024 * 1024) return null;
    return buf;
  } catch (e) { return null; }
  finally { clearTimeout(timer); }
}

// ---------- 阶段 1：Playwright 真实浏览器 ----------
async function browserPhase() {
  try {
    ({ chromium } = await import('playwright'));
  } catch (e) {
    log('playwright 未安装，跳过浏览器阶段（将由 BFS 兜底）:', e.message);
    return;
  }
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('request', req => { try { put(req.url(), 'req'); } catch (e) {} });

    await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: REQ_TIMEOUT });
    await page.waitForTimeout(WAIT_MS);

    if (SCROLL) {
      try {
        await page.evaluate(async () => {
          const h = document.body ? document.body.scrollHeight : 0;
          for (let y = 0; y < h; y += 700) {
            window.scrollTo(0, y);
            await new Promise(r => setTimeout(r, 90));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(Math.min(1500, WAIT_MS));
      } catch (e) {}
    }

    // DOM 遍历 + Performance Timing
    try {
      const domUrls = await page.evaluate(() => {
        const out = [];
        const es = document.getElementsByTagName('*');
        for (let i = 0; i < es.length; i++) {
          const e = es[i];
          const tag = e.tagName;
          if (tag === 'SCRIPT' && e.src) out.push(e.src);
          if (tag === 'LINK' && e.href) out.push(e.href);
          if (tag === 'IMG' && e.src) out.push(e.src);
          if (tag === 'SOURCE') { if (e.src) out.push(e.src); if (e.srcset) out.push(e.srcset); }
          if (tag === 'VIDEO' || tag === 'AUDIO') { if (e.src) out.push(e.src); }
          if (e.poster) out.push(e.poster);
          if (e.getAttribute && e.getAttribute('srcset')) out.push(e.getAttribute('srcset'));
        }
        try {
          const p = performance.getEntriesByType('resource');
          for (let j = 0; j < p.length; j++) out.push(p[j].name);
        } catch (e) {}
        return out;
      });
      for (const v of domUrls) {
        String(v).split(',').forEach(part => {
          const u = part.trim().split(/\s+/)[0];
          if (u) put(u, 'dom');
        });
      }
    } catch (e) {}

    // 复用登录态 Cookie
    try {
      const cookies = await ctx.cookies();
      cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    } catch (e) {}

    log(`浏览器阶段发现 ${found.size} 个 URL`);
  } catch (e) {
    log('浏览器阶段失败:', e.message);
  } finally {
    if (browser) { try { await browser.close(); } catch (e) {} }
  }
}

// ---------- 阶段 2：原生 BFS 递归 ----------
async function bfsPhase() {
  let frontier = [...found.keys()];
  for (let depth = 1; depth <= MAX_DEPTH && frontier.length; depth++) {
    const next = [];
    for (const u of frontier) {
      if (!isTextUrl(u)) continue;
      const buf = await httpGet(u, { maxMB: 8, timeout: Math.min(REQ_TIMEOUT, 30000) }); // 文本上限 8MB
      if (!buf) continue;
      const text = buf.toString('utf8');
      for (const r of extractRefs(u, text)) {
        if (!seenDownload.has(r) && !found.has(r)) {
          found.set(r, 'bfs');
          next.push(r);
        }
      }
    }
    log(`BFS 第 ${depth} 层完成，累计 ${found.size} 个 URL`);
    frontier = next;
  }
}

// ---------- 阶段 3：并发下载落盘 ----------
async function downloadPhase() {
  const urls = [...found.keys()];
  log(`开始下载 ${urls.length} 个文件（并发 ${CONCURRENCY}）…`);
  let idx = 0;
  async function worker() {
    while (idx < urls.length) {
      const u = urls[idx++];
      if (seenDownload.has(u)) continue;
      seenDownload.add(u);
      const buf = await httpGet(u);
      if (!buf) { nFail++; continue; }
      const rel = pathOf(u);
      const dest = path.join(OUT_DIR, rel);
      try {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
        nDownload++; nBytes += buf.length;
      } catch (e) { nFail++; }
    }
  }
  const workers = [];
  for (let i = 0; i < CONCURRENCY; i++) workers.push(worker());
  await Promise.all(workers);
}

// ---------- 阶段 4：补丁（重新注入增强脚本） ----------
function patchPhase() {
  if (!MODS_FILE) return;
  const modsPath = path.join(OUT_DIR, MODS_FILE);
  if (!fs.existsSync(modsPath)) {
    log(`未发现 ${MODS_FILE}，跳过增强脚本注入`);
    return;
  }
  const indexPath = path.join(OUT_DIR, SEED_FILE);
  if (!fs.existsSync(indexPath)) return;
  let html = fs.readFileSync(indexPath, 'utf8');
  if (html.includes(MODS_TAG) || html.includes('/' + MODS_FILE)) {
    log('增强脚本引用已存在，无需重复注入');
    return;
  }
  html = html.replace(/<\/body\s*>/i, MODS_TAG + '</body>');
  fs.writeFileSync(indexPath, html);
  log(`已重新注入增强脚本 ${MODS_FILE}`);
}

// ---------- 主流程 ----------
async function main() {
  log('目标站:', TARGET);
  log(`配置: 深度=${MAX_DEPTH} 并发=${CONCURRENCY} 等待=${WAIT_MS}ms 输出=${OUT_DIR}`);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await browserPhase();
  await bfsPhase();
  await downloadPhase();
  patchPhase();

  log(`完成：下载 ${nDownload} 个，失败 ${nFail} 个，共 ${(nBytes / 1048576).toFixed(1)} MB`);
  // 供 CI 判断是否有更新
  // 不含时间戳：只有资源真正变化时才产生 git diff，避免每天空提交
  const summary = {
    target: TARGET,
    files: nDownload,
    failed: nFail,
    bytes: nBytes,
    depth: MAX_DEPTH
  };
  fs.writeFileSync(path.join(OUT_DIR, '_webgrab-summary.json'), JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error('[webgrab] 致命错误:', e); process.exit(1); });

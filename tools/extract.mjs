#!/usr/bin/env node
/**
 * WebGrab CI —— 网站前端源码自动提取器
 * 目标站、并发、层数等全部走环境变量，代码不硬编码任何站点。
 *
 * 两种采集模式（自动检测）：
 *   A) PWA 离线清单模式（优先）：当首页是 PWA 下载壳、存在 manifests/<version> 时，
 *      拉取 manifest(paths/sizes/packs)，下载 gzip packs，解包按 SHA-256 校验后
 *      还原到原始目录。这是抓取 "在 Service Worker 里分发" 的源码的正确方式。
 *   B) 通用模式：Playwright 真实浏览器请求记录 + DOM/性能计时 + 滚动 +
 *      原生 BFS 沿文本引用递归（两条正则），按 host+path 落盘。
 *
 * 补丁：抓取后若存在 MODS_FILE 则重新注入增强脚本引用（防更新覆盖后丢失）。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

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
const PACK_CONCURRENCY = intEnv('PACK_CONCURRENCY', 12, 1, 32);
const REQ_TIMEOUT = intEnv('REQ_TIMEOUT', 45, 5, 180) * 1000; // 环境变量单位：秒
const WAIT_MS = intEnv('WAIT_MS', 3000, 0, 60000);
const MAX_FILE_MB = intEnv('MAX_FILE_MB', 512, 1, 4096);
const SCROLL = boolEnv('SCROLL', true);
const PWA_MODE = boolEnv('PWA_MODE', true);
const MODS_FILE = process.env.MODS_FILE || 'mods.js';
const MODS_TAG = process.env.MODS_TAG || '<script src="/mods.js"></script>';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
         + '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 WebGrabCI/2.0';

if (!TARGET) {
  console.error('[webgrab] 缺少 TARGET_URL 环境变量，请把目标站配置为仓库 Variable。');
  process.exit(2);
}
let ORIGIN = '';
try { ORIGIN = new URL(TARGET).origin; }
catch (e) { console.error('[webgrab] TARGET_URL 非法:', TARGET); process.exit(2); }

function log(...a) { console.log('[webgrab]', ...a); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

// ---------- HTTP 拉取 ----------
async function httpGet(u, { maxMB = MAX_FILE_MB, timeout = REQ_TIMEOUT } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(u, {
      redirect: 'follow', signal: ctrl.signal,
      headers: { 'User-Agent': UA, 'Accept': '*/*', 'Referer': ORIGIN + '/' }
    });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxMB * 1024 * 1024) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxMB * 1024 * 1024) return null;
    return buf;
  } catch (e) { return null; }
  finally { clearTimeout(timer); }
}

// ====================================================================
// 模式 A：PWA 离线清单解包
// ====================================================================

/**
 * 从首页 HTML 解析 PWA 配置：
 *   const version = '...';
 *   const dataRoot = '/offline-data/';
 *   const manifestURL = dataRoot + 'manifests/' + version;
 *   const fileURL = hash => dataRoot + 'files/' + hash;
 * 返回 { manifestUrl, root } 或 null。
 */
function detectPwa(html) {
  if (!html) return null;
  const verM = html.match(/const\s+version\s*=\s*['"]([0-9a-f]{16,})['"]/i)
            || html.match(/version\s*[:=]\s*['"]([0-9a-f]{16,})['"]/i);
  const rootM = html.match(/const\s+dataRoot\s*=\s*['"]([^'"]+)['"]/i)
             || html.match(/dataRoot\s*[:=]\s*['"]([^'"]+)['"]/i);
  if (!verM || !rootM) return null;
  let root = rootM[1];
  if (root.startsWith('/')) root = ORIGIN + root;
  else root = new URL(root, ORIGIN + '/').href;
  if (!root.endsWith('/')) root += '/';
  return { manifestUrl: root + 'manifests/' + verM[1], root };
}

function localPath(logical) {
  let p = String(logical || '');
  if (p.startsWith('/')) p = p.slice(1);
  if (!p) p = 'index.html';
  p = p.replace(/\.\./g, '_').replace(/[:*?"<>|]/g, '_').replace(/\\/g, '_');
  return path.join(OUT_DIR, p);
}

function keyReady(key, sizes, key2path) {
  const p = key2path.get(key);
  if (!p) return true;
  const fp = localPath(p);
  const want = sizes[key];
  try {
    return fs.existsSync(fp) && (want === undefined || fs.statSync(fp).size === want);
  } catch (e) { return false; }
}

async function pwaMode() {
  log('检测 PWA 离线清单模式…');
  const home = await httpGet(TARGET, { maxMB: 4 });
  if (!home) { log('首页抓取失败，回退通用模式'); return false; }
  const cfg = detectPwa(home.toString('utf8'));
  if (!cfg) { log('未检测到 PWA 清单，回退通用模式'); return false; }

  log('发现 PWA 清单:', cfg.manifestUrl);
  const mBuf = await httpGet(cfg.manifestUrl, { maxMB: 16 });
  if (!mBuf) { log('manifest 拉取失败，回退通用模式'); return false; }
  let manifest;
  try { manifest = JSON.parse(mBuf.toString('utf8')); }
  catch (e) { log('manifest 解析失败，回退通用模式'); return false; }

  const paths = manifest.paths || {};
  const sizes = manifest.sizes || {};
  const packs = manifest.packs || [];
  if (!Object.keys(paths).length || !packs.length) {
    log('manifest 无 paths/packs，回退通用模式'); return false;
  }
  const key2path = new Map();
  for (const [p, h] of Object.entries(paths)) key2path.set(h, p);
  log(`清单含 ${Object.keys(paths).length} 个文件，${packs.length} 个 pack`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const todo = packs.filter(pk => !(pk[2] || []).every(k => keyReady(k, sizes, key2path)));
  log(`需要解包 ${todo.length} 个（其余已就绪，跳过下载）`);

  let idx = 0, nPack = 0, nFile = 0, nBytes = 0, nFail = 0;
  const packBase = cfg.root + 'packs/';
  async function worker() {
    while (idx < todo.length) {
      const pk = todo[idx++];
      const [packHash, packLen, keys] = pk;
      try {
        let raw = await httpGet(packBase + packHash, { maxMB: 512, timeout: Math.max(REQ_TIMEOUT, 180000) });
        if (!raw) { nFail++; continue; }
        if (sha256(raw) !== packHash) { log('pack 校验失败:', packHash.slice(0, 16)); nFail++; continue; }
        let data;
        try { data = zlib.gunzipSync(raw); }
        catch (e) { log('pack gzip 解压失败:', packHash.slice(0, 16)); nFail++; continue; }
        let off = 0, ok = true;
        for (const key of keys) {
          const n = sizes[key] || 0;
          const blob = data.subarray(off, off + n);
          off += n;
          if (sha256(blob) !== key) { ok = false; break; }
          const p = key2path.get(key);
          if (p) {
            const fp = localPath(p);
            fs.mkdirSync(path.dirname(fp), { recursive: true });
            if (!(fs.existsSync(fp) && fs.statSync(fp).size === n)) {
              fs.writeFileSync(fp, blob);
              nFile++;
            }
            nBytes += n;
          }
        }
        if (ok) nPack++; else { nFail++; log('pack 内 blob 校验失败:', packHash.slice(0, 16)); }
      } catch (e) { nFail++; }
    }
  }
  const workers = [];
  for (let i = 0; i < PACK_CONCURRENCY; i++) workers.push(worker());
  await Promise.all(workers);

  log(`PWA 解包完成：pack ${nPack} 个，写入文件 ${nFile} 个，${(nBytes / 1048576).toFixed(1)} MB，失败 ${nFail}`);
  return true;
}

// ====================================================================
// 模式 B：通用浏览器 + BFS
// ====================================================================
const found = new Map();
let cookieHeader = '';
function put(u, hint = '') {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return;
    if (!found.has(x.href) || !found.get(x.href)) found.set(x.href, hint);
  } catch (e) {}
}
function isHttp(u) { return /^https?:\/\//i.test(u || ''); }
function resolve(base, r) {
  try { if (r.startsWith('//')) return 'https:' + r; return new URL(r, base).href; }
  catch (e) { return null; }
}
function pathOf(u) {
  try {
    const x = new URL(u);
    let p = x.pathname || '';
    if (!p || p.endsWith('/')) p += 'index.html';
    if (x.search) p += '.' + crypto.createHash('sha1').update(x.search).digest('hex').slice(0, 8) + '.q';
    let rel = (x.hostname || 'unknown') + p;
    return rel.replace(/\.\./g, '_').replace(/[:*?"<>|]/g, '_').replace(/\\/g, '_');
  } catch (e) { return 'raw_' + crypto.createHash('sha1').update(String(u)).digest('hex').slice(0, 16); }
}
function isTextUrl(u) {
  try {
    let p = new URL(u).pathname.toLowerCase();
    const q = p.indexOf('?'); if (q > 0) p = p.slice(0, q);
    return p.endsWith('/') || /\.(js|mjs|cjs|css|html?|json|txt|xml|map|webmanifest|glsl|bin|svg)$/.test(p);
  } catch (e) { return false; }
}
const RE_QUOTED = /(?:import\s*\(|\bfrom\s*|\bimport\s+|\bsrc\s*=|\bhref\s*=|\burl\s*\(|sourceMappingURL\s*=)\s*["']([^"'\s>]{2,400})["']/g;
const RE_BARE = /["'](\/[^\"'\s]{2,300}\.(?:js|mjs|cjs|css|json|html|wasm|png|jpe?g|webp|gif|svg|wav|mp3|ogg|m4a|bin|txt|raw|webmanifest))["']/g;
function extractRefs(base, body) {
  const out = new Set();
  for (const re of [RE_QUOTED, RE_BARE]) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(body)) !== null) {
      const r = m[1]; if (!r || r.length < 2) continue;
      const low = r.toLowerCase();
      if (/^(data:|blob:|javascript:|#|about:)/.test(low)) continue;
      const abs = resolve(base, r);
      if (abs && isHttp(abs)) out.add(abs);
    }
    if (out.size > 50000) break;
  }
  return out;
}

async function browserPhase() {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch (e) { log('playwright 未安装，跳过浏览器阶段:', e.message); return; }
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
          for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(Math.min(1500, WAIT_MS));
      } catch (e) {}
    }
    try {
      const domUrls = await page.evaluate(() => {
        const out = []; const es = document.getElementsByTagName('*');
        for (let i = 0; i < es.length; i++) {
          const e = es[i], tag = e.tagName;
          if (tag === 'SCRIPT' && e.src) out.push(e.src);
          if (tag === 'LINK' && e.href) out.push(e.href);
          if (tag === 'IMG' && e.src) out.push(e.src);
          if (tag === 'SOURCE') { if (e.src) out.push(e.src); if (e.srcset) out.push(e.srcset); }
          if (tag === 'VIDEO' || tag === 'AUDIO') { if (e.src) out.push(e.src); }
          if (e.poster) out.push(e.poster);
          if (e.getAttribute && e.getAttribute('srcset')) out.push(e.getAttribute('srcset'));
        }
        try { const p = performance.getEntriesByType('resource'); for (let j = 0; j < p.length; j++) out.push(p[j].name); }
        catch (e) {}
        return out;
      });
      for (const v of domUrls) String(v).split(',').forEach(part => { const u = part.trim().split(/\s+/)[0]; if (u) put(u, 'dom'); });
    } catch (e) {}
    try { const cookies = await ctx.cookies(); cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; '); }
    catch (e) {}
    log(`浏览器阶段发现 ${found.size} 个 URL`);
  } catch (e) { log('浏览器阶段失败:', e.message); }
  finally { if (browser) { try { await browser.close(); } catch (e) {} } }
}

async function bfsPhase() {
  let frontier = [...found.keys()];
  for (let depth = 1; depth <= MAX_DEPTH && frontier.length; depth++) {
    const next = [];
    for (const u of frontier) {
      if (!isTextUrl(u)) continue;
      const buf = await httpGet(u, { maxMB: 8, timeout: Math.min(REQ_TIMEOUT, 30000) });
      if (!buf) continue;
      for (const r of extractRefs(u, buf.toString('utf8'))) {
        if (!found.has(r)) { found.set(r, 'bfs'); next.push(r); }
      }
    }
    log(`BFS 第 ${depth} 层完成，累计 ${found.size} 个 URL`);
    frontier = next;
  }
}

async function genericMode() {
  await browserPhase();
  await bfsPhase();
  const urls = [...found.keys()];
  log(`开始下载 ${urls.length} 个文件（并发 ${CONCURRENCY}）…`);
  let idx = 0, n = 0, fail = 0, bytes = 0;
  async function worker() {
    while (idx < urls.length) {
      const u = urls[idx++];
      const buf = await httpGet(u);
      if (!buf) { fail++; continue; }
      const dest = path.join(OUT_DIR, pathOf(u));
      try { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, buf); n++; bytes += buf.length; }
      catch (e) { fail++; }
    }
  }
  const ws = []; for (let i = 0; i < CONCURRENCY; i++) ws.push(worker());
  await Promise.all(ws);
  log(`通用模式完成：下载 ${n} 个，失败 ${fail} 个，${(bytes / 1048576).toFixed(1)} MB`);
}

// ---------- 补丁：重新注入增强脚本 ----------
function patchPhase() {
  if (!MODS_FILE) return;
  if (!fs.existsSync(path.join(OUT_DIR, MODS_FILE))) { log(`未发现 ${MODS_FILE}，跳过注入`); return; }
  const indexPath = path.join(OUT_DIR, SEED_FILE);
  if (!fs.existsSync(indexPath)) return;
  let html = fs.readFileSync(indexPath, 'utf8');
  if (html.includes(MODS_TAG) || html.includes('/' + MODS_FILE)) { log('增强脚本引用已存在'); return; }
  html = html.replace(/<\/body\s*>/i, MODS_TAG + '</body>');
  fs.writeFileSync(indexPath, html);
  log(`已重新注入增强脚本 ${MODS_FILE}`);
}

// ---------- 主流程 ----------
async function main() {
  log('目标站:', TARGET);
  log(`配置: 深度=${MAX_DEPTH} 并发=${CONCURRENCY} 输出=${OUT_DIR}`);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let mode = 'generic';
  if (PWA_MODE) {
    const ok = await pwaMode();
    if (ok) mode = 'pwa';
  }
  if (mode === 'generic') await genericMode();
  patchPhase();

  // 统计文件数/体积（不含时间戳，避免无变化时的空提交）
  let files = 0, bytes = 0;
  function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.isFile() && e.name !== '_webgrab-summary.json') { files++; bytes += fs.statSync(f).size; }
    }
  }
  walk(OUT_DIR);
  log(`完成：模式=${mode}，assets 共 ${files} 个文件，${(bytes / 1048576).toFixed(1)} MB`);
  fs.writeFileSync(path.join(OUT_DIR, '_webgrab-summary.json'), JSON.stringify({
    target: TARGET, mode, files, bytes: Math.round(bytes), depth: MAX_DEPTH
  }, null, 2));
}

main().catch(e => { console.error('[webgrab] 致命错误:', e); process.exit(1); });

# 自动同步源码 + 自动构建发布（GitHub Actions）

这套流水线每天自动从目标网站提取前端源码，提交到 `main`，然后自动构建安卓 release APK 并发布为 GitHub Release。目标站、参数全部通过仓库 Variables 配置，**代码中不硬编码任何站点**。

## 工作原理

```
每天定时 / 手动触发
   │
   ├─ 1/3 extract：Playwright 真实浏览器抓站 + 原生 BFS 递归 → 源码落盘 assets
   │                 → 与 main 对比，有变化才 commit & push
   │
   ├─ 2/3 build（仅当有变化）：JDK17 + Android SDK 35 → ./gradlew assembleRelease
   │
   └─ 3/3 release：创建 GitHub Release，上传 APK
```

采集用四通道互补：浏览器请求记录 / DOM+性能计时 / 滚动触发懒加载 / BFS 沿文本引用递归（两条正则抽引用）。抓取后自动重新注入 `mods.js` 增强脚本引用，保证 APK 的增强功能不丢。

## 首次配置（必做）

在仓库页 **Settings → Secrets and variables → Actions → Variables** 添加：

| 变量 | 必填 | 说明 |
|---|---|---|
| `TARGET_URL` | ✅ | 目标站地址，如 `https://example.com` |
| `MAX_DEPTH` | | BFS 最大层数，默认 `8` |
| `CONCURRENCY` | | 下载并发数，默认 `8` |
| `WAIT_MS` | | 页面加载后等待毫秒数（给 JS/懒加载时间），默认 `3000` |
| `REQ_TIMEOUT` | | 请求超时秒数，默认 `45` |
| `MAX_FILE_MB` | | 单文件上限 MB，默认 `512` |
| `SCROLL` | | 是否滚动触发懒加载，`true`/`false`，默认 `true` |

> 权限：Workflow 已声明 `contents: write`，可提交源码和创建 Release。若仓库启用了 "Require signed commits" 或有分支保护，需相应调整。

## 触发方式

- **自动**：每天 UTC 18:00（北京时间次日 02:00）执行 `cron: '0 18 * * *'`。
- **手动**：Actions 页面 → 选择本工作流 → **Run workflow**。

## 关键行为

1. **无变化不构建**：`extract` 阶段检测 `git diff`，只有源码真正变化才提交并触发后续构建。抓取摘要文件不含时间戳，避免每天空提交。
2. **资源防膨胀**：git 只提交内容变化的文件，稳定站点不会重复累积。
3. **增强脚本保留**：`tools/extract.mjs` 的 `patchPhase()` 会在抓取的 `index.html` 里重新注入 `<script src="/mods.js"></script>`。
4. **签名**：release 复用 debug 证书（工程内已配置），产物可直接安装。
5. **Release tag**：`auto-build-<run_number>`，每次构建独立。

## 本地测试

```bash
cd tools
npm ci
npx playwright install --with-deps chromium
TARGET_URL=https://example.com OUT_DIR=../../test-out node extract.mjs
```

## 合法使用

仅用于你有权提取与分发的站点。自动抓取他人受版权保护的内容并发布可能违法，责任由使用者承担。

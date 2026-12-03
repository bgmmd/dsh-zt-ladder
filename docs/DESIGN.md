# dsh-zt-ladder · 技术方案

> 形态：DSH bundle 插件（一个包，Host + Client 两半），无构建步骤。
> 数据全部由 Host（Node 侧）抓取并缓存，Client 只访问同源 JSON 路由。

## 1. 总体架构

```
┌──────────────────────────── DSH Web GUI（浏览器） ────────────────────────────┐
│  conversation.session.header.utilities → 「连板天梯」按钮                     │
│  conversation.input.overlay → 面板宿主（createPortal 到 body）                 │
│      Client：tabs / 表格 / 排序 / 刷新 / 悬停分时（SVG）/ 日K（KLineChart）    │
│                          │  fetch('/dsh-zt-ladder/api/...') 同源              │
└──────────────────────────┼───────────────────────────────────────────────────┘
                           ▼
┌──────────────────────── DSH Host（Node） ────────────────────────────────────┐
│  ctx.webServer.register 多条 exact 路由                                      │
│   ladder   → 今日池 + 昨日池 + 炸板池 + 灰票行情 + 原因，按 tab 组装          │
│   timeline → 单只股票当日分时                                                  │
│   meta     → 交易日、数据时间、数据源健康                                       │
│   缓存：ladder 5s / timeline 10s / 交易日历 10min；请求合并 + 超时重试         │
└──────────────────────────┬───────────────────────────────────────────────────┘
                           ▼  HTTPS（Host 侧，带 UA/Referer）
   东财 涨停池/炸板池/ulist/trends2 · 选股宝 surge_reason · 同花顺 reason_type · 腾讯交易日历
```

为什么不用 `ctx.remote`：DSH 的 typed remote 是构建期生成的，运行时 bundle 加不了自己的
namespace（`dsh-todo-list` 已踩过）；同源路由是官方 Service 支持的稳定做法。

## 2. 包结构与清单

```
dsh-zt-ladder/
  package.json          # name dsh-zt-ladder, dsh.bundle.patch, dsh.client
  cordis.patch.yml      # insert 一行 dsh-zt-ladder + config
  index.js              # Host：路由、数据抓取、缓存、晋级计算
  client.js             # Client：__ModuleLoader__.load 工厂 + 视图
  locale/zh.json        # meta.title/description + UI 文案
  locale/en.json
  icon.svg
  docs/DETAIL.md        # 插件详情页（可选）
  docs/REQUIREMENTS.md · FEASIBILITY.md · DESIGN.md
  prototype/            # 原型（本阶段产出）
  test/host.test.mjs    # 纯函数单测：分桶/排序/格式化
```

`package.json` 关键字段：

```json
{
  "name": "dsh-zt-ladder",
  "version": "0.1.0",
  "type": "module",
  "exports": { ".": "./index.js", "./client": "./client.js", "./locale/*.json": "./locale/*.json", "./icon": "./icon.svg" },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": true, "inject": ["@deepseek-ai/dsh-client-ui-conversation"] }
  }
}
```

## 3. 数据模型

```ts
// ladder 响应
{
  ok: true,
  tradeDate: '2026-11-27',        // 实际数据日
  prevTradeDate: '2026-11-26',
  fetchedAt: 1795747642000,
  marketOpen: true,
  stats: { limitUp: 68, broken: 17, prevLimitUp: 65, maxBoard: 4 },
  tabs: [
    { key: 'b1', label: '首板', candidates: 51, promoted: 51 },
    { key: 'b2', label: '二板', candidates: 51, promoted: 12 },
    { key: 'b3', label: '三板', candidates: 8,  promoted: 2 },
    { key: 'b4', label: '四板', candidates: 4,  promoted: 3 },
    { key: 'b5', label: '五板', candidates: 1,  promoted: 0 },
    { key: 'b6', label: '六板', candidates: 1,  promoted: 0 },
    { key: 'b7', label: '七板+', candidates: 0, promoted: 0 }
  ],
  rows: [{
    code: '600567', name: '山鹰国际', secid: '1.600567',
    tab: 'b2', state: 'promoted',   // promoted | failed | broken | sealed
    price: 1.11, pct: 9.90,
    lbc: 2,                         // 今日连板数（未晋级为 0）
    prevLbc: 1,                     // 昨日连板数
    fbt: '09:25:02',                // 今日首次封板时间
    fund: 109463251,                // 封单额
    amount: 0, turnover: 0,
    industry: '造纸',
    reason: '公司收到要约收购报告书…',  // 涨停原因/题材
    reasonSource: 'xuangubao',      // xuangubao | 10jqka | eastmoney-industry
    plates: ['并购重组'],
    quotesAt: 1795747642000
  } {
    code: '002713', name: '东易日盛', tab: 'b2', state: 'failed',
    price: 7.84, pct: 3.16, lbc: 0, prevLbc: 1, fbt: undefined, fund: undefined, ...
  }]
}

// timeline 响应
{ ok: true, code: '600567', preClose: 1.01, date: '2026-11-27',
  points: [['09:30', 1.11, 1.11, 1804], ...] }   // [时间, 现价, 均价, 分钟成交量(手)]
```

## 4. 晋级算法

```js
// 输入：todayPool / prevPool / todayZbPool；输出：每个 tab 的 rows
for (const tab of LADDER) {                 // b2..b7
  const candidates = prevPool.filter(p => tab.key === 'b7' ? p.lbc >= 6 : p.lbc === tab.level - 1)
  const byCode = new Map(todayPool.map(p => [p.c, p]))
  const zbByCode = new Map(todayZbPool.map(p => [p.c, p]))
  for (const cand of candidates) {
    const live = byCode.get(cand.c)
    const promoted = live !== undefined && (tab.key === 'b7' ? live.lbc >= 7 : live.lbc === tab.level)
    const state = promoted ? 'promoted' : zbByCode.has(cand.c) ? 'broken' : 'failed'
    rows.push(promoted
      ? merge(live, { tab: tab.key, state, prevLbc: cand.lbc })
      : merge(cand,  { tab: tab.key, state, prevLbc: cand.lbc, price: quoteOf(cand), pct: quoteOf(cand) }))
  }
}
// 首板：todayPool.filter(p => p.lbc === 1) → state 'sealed'
// 灰票行情：对 failed/broken 的 code 批量 ulist（60/批）
// 原因：xuangubao[code].stock_reason → 10jqka[code].reason_type → cand.hybk
```

排序（Client 侧）：
- `fbt`：晋级组按 `fbtValue` 升序，未晋级组按 `pct` 降序，两组之间晋级在前；
- `pct`：按 `pct` 降序/升序混排，缺值恒最后；
- 首板 tab：按 `fbt` 升序。

## 5. Host 路由契约

| 路由 | 方法 | 入参 | 出参 |
|---|---|---|---|
| `/dsh-zt-ladder/api/ladder` | POST | `{ tab?: 'b1'..'b7' }` | 上面的 ladder 结构（一次返回全部 tab，首屏只发一次） |
| `/dsh-zt-ladder/api/timeline` | POST | `{ code: string, secid: string }` | timeline 结构 |
| `/dsh-zt-ladder/api/meta` | POST | `{}` | `{ tradeDate, prevTradeDate, fetchedAt, sources: {em, xgb, ths} }` |
| `/dsh-zt-ladder/api/sprint` | POST | `{}` | `{ ok, tradeDate, fetchedAt, gapPct, marketOpen, rows: [{ code, name, secid, price, pct, limitPrice, gapPct, boardLevel, boardLabel, prevLbc, reason, plates, industry, state: "sprint" }] }` |
| `/dsh-zt-ladder/api/limitdown` | POST | `{}` | `{ ok, tradeDate, fetchedAt, marketStatus, marketOpen, stats: { sealed, opened, total }, rows: [{ code, name, secid, price, pct, days, openCount, sealFund, lastSeal, amount, turnover, industry, sealed, state: "limitdown" }] }` |
| `/dsh-zt-ladder/api/daily` | POST | `{ secid: string, limit?: 30..250 }` | `{ ok, secid, name, source: 'eastmoney' \| 'tencent', limit, fetchedAt, rows: [{ date, open, close, high, low, volume(手), amount, amplitude, pct, turnover }] }` |

安全与健壮性（照抄已验证插件模式）：
- 只接受同源 POST + `application/json`，body ≤ 128KB，拒绝跨站；
- 每次请求带 `AbortSignal.timeout(8s)`，失败重试 1 次，仍失败返回 `{ ok:false, error:'upstream' }`；
- 上游 Promise 复用：并发请求共享同一个 in-flight Promise，避免刷新风暴。

## 6. 缓存与刷新

| 数据 | TTL | 失效时机 |
|---|---|---|
| 今日涨停池 + 炸板池 + 灰票行情 | 5s | 用户点刷新且 TTL 已过 |
| 冲刺涨停榜（涨幅榜 + 距离排序） | 2s | 冲刺 tab 每 3s 轮询 |
| 跌停池（当前封死 + 当日 seen 累计） | 2s | 跌停池 tab 每 3s 轮询 |
| 昨日涨停池 | 10min（当日不变） | 跨交易日 |
| 分时 | 10s | 浮窗停留 15s 自动重取 |
| 日K（前复权，120 日） | 60s | 切换日K时按需拉取 |
| 交易日历 | 10min | 跨日 |

盘中 9:15–15:05 视为交易时段；收盘后 `marketOpen=false`，面板头部显示"已收盘 · 最终数据"。
打开面板时自动拉一次；`config.autoRefreshSec` 控制盘中自动刷新（默认 3s，0 = 仅手动）。
刷新是**分层**的：核心层（涨停池 + 炸板池 + 灰票行情）3s；原因/题材 60s 增量；分时 15s。
面板关闭、页面隐藏、非交易时段自动暂停；连续失败 3 次自动降级为手动，避免放大故障。

> 3s 的依据：实测 1s 轮询虽然可用（25/25 成功、p95 731ms、8 并发无 429），但一次完整刷新是
> 4–5 个上游请求，1s 会放大到约 7 万请求/4 小时；而涨停状态本身是秒级变化、分时是分钟线、
> 原因盘中不变。分层后既能把核心层压到 3s，又不会让弱接口跟着高频。

## 7. 视图规格

### 7.1 按钮
`conversation.session.header.utilities`，`order: 10`；高度 28–30px；火焰图标 + 文案 + `最高N板`
徽标；展开态高亮；`aria-expanded` 同步。

### 7.2 面板
- 定位：`position: fixed`，右对齐按钮下方（`top = header.bottom + 8`，`right = 16`），宽度
  `min(1000px, 100vw - 36px)`，高度 `min(660px, 100vh - 80px)`；`createPortal(document.body)`。
- 结构：头部（标题/日期/市场统计/关闭）→ tabs → 工具条（晋级/候选统计 + 图例 + 排序 + 刷新）
  → 表格（sticky 表头）→ 底部（数据源与时间说明）。
- 表格列宽（1000px 基准）：名称 208 / 价格 78 / 涨跌幅 84 / 连板 62 / 原因 1fr / 首封 70 / 封单 86。
- 未晋级行 `opacity: .46`；炸板标签橙、未晋级标签灰、晋级标签红；涨跌红涨绿跌。
- 空梯队显示"该梯队今日无候选股票"，不报错。

### 7.3 悬停分时 / 日K 浮窗
- 分时卡片 300px 宽、日K 卡片 600×460（随视图切换并重新夹取位置）：头部（名称/代码/状态/现价/涨跌幅）→「分时 / 日K」切换（日K 右侧带缩放提示/复位）→ 图表 → 图例 → 底部（封板信息或昨日板数）。分时仍为内联 SVG；日K 为内联打包的 KLineChart canvas（约 240KB）。
- 自选 tab：`/api/search` 代理东财 suggest（代码/名称/拼音 → code/name/secid），`/api/watch` 批量拉 ulist 报价；自选数组存 localStorage，3 秒刷新现价/涨跌幅；悬停任意自选行复用分时浮窗，头部标注「自选 · 今日涨跌幅」。
- 冲刺涨停 tab：`/api/sprint` 每 3 秒拉取涨幅榜；Host 过滤「现价 < 涨停价且距涨停 ≤4%」并排除今日已涨停；板级取昨日连板 +1（无记录为首板）；原因/题材来自当日/昨日原因表，行业兜底；表格显示名称/代码、板级标签、价格、涨跌幅、距涨停、原因题材；悬停复用分时浮窗，头部标注「冲刺涨停 · 距涨停 x%」。
- 跌停池 tab：`/api/limitdown` 每 3 秒拉取东财 `getTopicDTPool`（`sort=fund:asc`），Host 内存维护当日 `seen` 集合：当前池中的标 `sealed:true`，离开池的标 `sealed:false`（开板）并用 `/api/watch` 同类报价补最新价/涨跌幅；返回按封死、连跌天数、开板次数排序；跨交易日自动清空 seen。表格显示名称/代码、封死/开板、现价、涨跌幅、连续跌停、开板次数、封单/最后封板、行业；悬停复用分时浮窗，头部标注封死/开板与连跌。口径限制：插件启动前已开板回升的股票无法追溯。
- 题材统计（首板/二板/三板）：tab 下方按 `plates` 汇总今日涨停家数，行业兜底；点击题材筛选表格，输入框搜索题材/原因；只统计已涨停（首板 sealed / 二板以上 promoted），未晋级仅作为候选展示。
- 分时：241 分钟固定 X 轴；价格线 + 均价线 + 昨收虚线 + **每分钟成交量柱**；鼠标移入图内显示十字线，顶部读数条展示该分钟的时间 / 价格 / 均价 / 分钟成交量（单位：手）；y 轴按当日振幅自适应，
  上下 12% 留白；盘中只画到当前分钟。
- 数据：`timeline` 接口，按 code 缓存 10s；浮窗可见时 15s 轮询；`mouseleave` 即销毁并清定时器。
- 日K：浮窗顶部切到「日K」时按需请求 `/api/daily`（前复权、默认 120 日），Host 缓存 60s；东财历史接口失败自动切腾讯前复权日线兜底（腾讯源无换手，显示 —）。前端使用 KLineChart 10.1.1（Apache-2.0，随 `client.js` 内联，暴露 `globalThis.klinecharts`）渲染：红涨绿跌蜡烛图、MA5/10/20、VOL、坐标轴、十字光标与 tooltip；鼠标移动时通过 `onCrosshairChange` 同步浮窗顶部读数（日期 / 开高低收 / 涨跌幅 / 成交量 / 换手）。
- 日K 缩放：拖动左键在 canvas 上框选，`convertFromPixel` 把像素映射回日线索引，再用 `setBarSpace` + `scrollToDataIndex` 精确显示选中区间；`Ctrl+滚轮` 调用 `zoomAtCoordinate` 以指针为中心缩放；双击图表或点 ↺ 通过重挂载 `DailyChart`（`key` 递增）恢复全部 120 日。提示条显示「近 N / 共 120 日」；缩放/框选期间禁用库的平移与缩放，避免手势冲突。
- 源链路：腾讯 `ifzq.gtimg.cn` 分钟线 → 新浪分钟线 → 东财 trends2；Host 端同代码请求合并、
  最多 4 个并发，单源失败熔断 60s。客户端失败后自动重试一次，仍失败则保留旧曲线并标注"数据稍旧"。
- 科创/北交所成交量单位为股、主板为手，Host 依成交额比例自适应，保证均价正确。
- 交互细节：160ms 悬停意图延迟；不遮挡悬停行；超出视口自动翻转到左侧/上侧并夹取；日K 卡片宽度变化后按新宽度重新计算位置；拖动框选/滚轮缩放期间不关闭浮窗。

### 7.4 主题与文案
- 只用 `--dsw-alias-bg-base|bg-layer-1/2|bg-overlay|border-l1/l2|label-primary/secondary|brand-primary|state-*`。
- 红涨绿跌用固定语义色（`--zt-up/--zt-down`），明暗各一套。
- 所有可见文案走 `ctx.locale.bind('dsh-zt-ladder')`；数字用 `font-variant-numeric: tabular-nums`。

## 8. Client 资源与生命周期

- `apply(ctx)` 内用 `ctx.effect` 注册：样式注入、locale 字典、两个 slot（按钮 + 面板宿主）。
- 面板宿主放在 `conversation.input.overlay`（每会话常驻，Hero 态也挂载），模块级 store 协调
  `{ open, tab, sessionId }`；切会话关闭面板。
- 定时器 / 事件监听 / portal 全部在组件卸载或 effect cleanup 中释放；`visibilitychange` 隐藏时暂停轮询。

## 9. Host 配置（cordis.patch.yml）

```yaml
- insert:
    - id: dsh-zt-ladder
      name: dsh-zt-ladder
      config:
        tabs: [b1, b2, b3, b4, b5, b6, b7]
        includeBJ: true
        ladderCacheMs: 5000
        timelineCacheMs: 10000
        autoRefreshSec: 0        # 0 = 仅手动刷新
        reasonSources: [xuangubao, 10jqka, eastmoney]
        httpTimeoutMs: 8000
        proxy: ''                # 预留
```

配置读取遵循 DSH 习惯：`export const Config` + `apply(ctx, config)`，非法值回落默认。

## 10. 实施步骤（确认原型后）

1. 建包骨架（package.json / patch / locale / icon），Host 纯函数（分桶、排序、格式化）先写单测。
2. Host 数据层：抓取 + 缓存 + 三条路由，用 `node --test` + 本地 curl 验证 JSON 契约。
3. Client 视图：按钮 → 面板 → tabs → 表格 → 排序/刷新，最后加悬停分时。
4. 本地安装：`plugin_manager install_bundle`（或 Plugins → Add plugin），刷新页面验证；
   对照原型逐项走验收标准。
5. 明暗主题、窄窗口、错误态、非交易日各验一遍；修完再提交。
6. 提交本地 Git；验收通过后由你提供远程仓库地址再 push。

## 11. 原型与实现映射

| 原型元素 | 实现位置 |
|---|---|
| 顶部按钮 `最高4板` | `conversation.session.header.utilities` 注册组件 |
| 面板与浮窗定位 | `createPortal(document.body)` + `getBoundingClientRect()` |
| 7 个 tab / 计数 | Host `ladder.tabs` + Client 渲染 |
| 置灰 / 炸板 / 晋级 | Host `state` 字段 + Client 样式 |
| 涨跌幅 / 涨停时间排序 | Client 纯前端排序（数据已全量在手） |
| 刷新 | POST `ladder`（TTL 内走缓存） |
| 悬停分时 | POST `timeline` + 内联 SVG 绘制 |
| 明暗主题 | `data-theme` + `--dsw-alias-*` token |
| 原型里的假会话背景 | 真实 DSH 会话界面，无需实现 |

## 12. 验收与回滚

- 验收：按 `REQUIREMENTS.md` 第 5 节 7 条逐项手动验收；Host 纯函数另有单测。
- 回滚：插件为独立 bundle，`plugin_manager` 禁用/移除即可恢复，不影响 profile 其他插件；
  不写用户目录、不接管既有 slot 的渲染。

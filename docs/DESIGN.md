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
  test/host.test.mjs    # Host 纯函数单测：分桶/排序/格式化/限价/原因合并
test/client.test.mjs  # Client 纯函数单测：MACD(5,10,3) 与分时 SVG（stub window 后动态导入 client.js）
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
  // 头部：breadth 只放要展示涨跌幅的两个指数；marketBreadth 是
  // 上证指数 + 深证成指 + 北证50 的 f104/f105/f106 之和（全市场 沪+深+京）
  breadth: [
    { code: '000001', secid: '1.000001', name: '上证指数', price: 3609.42, pct: 0.24, up: 1969, down: 356, flat: 32 },
    { code: '399001', secid: '0.399001', name: '深证成指', price: 10670.33, pct: 0.67, up: 2551, down: 342, flat: 48 }
  ],
  marketBreadth: { up: 5131, down: 458, flat: 67 },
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
    cap: 2761792392.4,              // 流通市值（元）：今日池取 ltsz，灰票用 ulist f21 刷新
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
// 首板：todayPool.filter(p => p.lbc === 1) → state 'sealed'，按 fbt 升序在最前
// 首板炸板：zbPool.filter(p => !prevByCode.has(p.c) && !todayByCode.has(p.c)) → state 'broken', tab 'b1'
//   —— 昨日不在涨停池（否则属于更高梯队）、今日未封板；字段取当日炸板池（p/zdp/fbt/ltsz/zbc/hybk），
//      没有 fund；b1 tab 额外带 broken 计数，前端排在 sealed 之后并按 pct 降序
// 灰票行情：对 failed/broken 的 code 批量 ulist（60/批）；首板炸板行同样进入该报价刷新，price/pct/cap 用最新实时值（f21 缺失时保留炸板池 ltsz）
// 原因：xuangubao[code].stock_reason → 10jqka[code].reason_type → cand.hybk
```

排序（Client 侧）：
- `fbt`：晋级组按 `fbtValue` 升序，未晋级组按 `pct` 降序，两组之间晋级在前；
- `pct`：按 `pct` 降序/升序混排，缺值恒最后；
- 首板 tab：封板首板（sealed）按 `fbt` 升序在前，首板炸板（broken）按 `pct` 降序在后；行置灰规则与二板以上一致（`!isPromoted(row)` → `is-grey`），炸板行带橙色「炸板」chip、连板列显示 `—`；工具栏摘要为「今日首板 {count} 家 · 炸板 {broken} 家」。

## 5. Host 路由契约

| 路由 | 方法 | 入参 | 出参 |
|---|---|---|---|
| `/dsh-zt-ladder/api/ladder` | POST | `{ tab?: 'b1'..'b7' }` | 上面的 ladder 结构（一次返回全部 tab，首屏只发一次） |
| `/dsh-zt-ladder/api/timeline` | POST | `{ code: string, secid: string }` | timeline 结构 |
| `/dsh-zt-ladder/api/meta` | POST | `{}` | `{ tradeDate, prevTradeDate, fetchedAt, sources: {em, xgb, ths} }` |
| `/dsh-zt-ladder/api/search` | POST | `{ query: string }` | `{ ok, results: [{ code, name, secid, kind }] }`；`kind` 为 `stock` / `index` / `fund`（按 secid 代码段判定）；放行 A 股、北交所个股、全部 A 股指数与沪深场内基金（ETF/LOF/REIT），过滤场外基金与港股美股；最多 8 条 |
| `/dsh-zt-ladder/api/watch` | POST | `{ secids: string[], withReason?: boolean }` | `{ ok, marketOpen, quotes: [{ code, secid, name, price, pct, kind, industry, reason?, reasonSource?, reasonDate?, plates?, cap? }] }`；按 `secid` 匹配（`000001` 既是平安银行也是上证指数）；`cap` 取 ulist `f21`（指数不给）；`withReason` 只在自选 tab 使用（今日 + 此前 5 个交易日的涨停原因，各日带自己的日期，合并结果缓存数分钟、过期先返回旧值再后台刷新，冷启动最多等 1.5s 不阻塞行情）；置顶轮询不带它；`marketOpen` 只按上海时钟计算（`marketStatusOf`），不触发日历/涨停池请求，供置顶行情轮询在休市时降速 |
| `/dsh-zt-ladder/api/watch-source` | POST | `{}` | Host 代理 `GET {watchSourceUrl}`（默认 `http://192.168.31.3:8090/api/watchlist`，选股管理系统的自选列表 `{ items: [{ code: 'sh600185', name: '珠免集团', ... }] }`）；`parseWatchSource` 把 `sh/sz/bj` 前缀或裸 6 位代码映射为 `{ code, name, secid, kind }`，按 secid 去重、跳过无效/港股美股，上限 300；返回 `{ ok, items, source, fetchedAt }`，失败 `{ ok:false, error:'watch-source' }`；单飞、`getJson` 重试 1 次 |
| `/dsh-zt-ladder/api/sprint` | POST | `{}` | `{ ok, tradeDate, fetchedAt, gapPct, marketOpen, rows: [{ code, name, secid, price, pct, limitPrice, gapPct, boardLevel, boardLabel, prevLbc, reason, plates, industry, state: "sprint" }] }` |
| `/dsh-zt-ladder/api/limitdown` | POST | `{}` | `{ ok, tradeDate, fetchedAt, marketStatus, marketOpen, stats: { sealed, opened, total }, rows: [{ code, name, secid, price, pct, days, openCount, sealFund, lastSeal, amount, turnover, industry, sealed, state: "limitdown" }] }` |
| `/dsh-zt-ladder/api/daily` | POST | `{ secid: string, limit?: 30..250 }` | `{ ok, secid, name, source: 'eastmoney' \| 'tencent', limit, fetchedAt, rows: [{ date, open, close, high, low, volume(手), amount, amplitude, pct, turnover }] }` |

安全与健壮性（照抄已验证插件模式）：
- 只接受同源 POST + `application/json`，body ≤ 128KB，拒绝跨站；
- 每次请求带 `AbortSignal.timeout(8s)`，失败重试 1 次，仍失败返回 `{ ok:false, error:'upstream' }`；
- 上游 Promise 复用：并发请求共享同一个 in-flight Promise，避免刷新风暴。
- 东财按日期的涨停池/炸板池在服务端重建时会重复返回同一只股票（实测 59 行仅 36 只）；`assembleLadder` 入口按 secid 去重（`uniquePoolRows`，重复时保留最后封板时间较新的那行），首板、候选、计数与统计都基于去重后的池子。

## 6. 缓存与刷新

| 数据 | TTL | 失效时机 |
|---|---|---|
| 今日涨停池 + 炸板池 + 灰票行情 | 5s | 用户点刷新且 TTL 已过 |
| 冲刺涨停榜（涨幅榜 + 距离排序） | 2s | 冲刺 tab 每 3s 轮询 |
| 跌停池（当前封死 + 当日 seen 累计） | 2s | Host 交易时段每 5s 后台轮询（与面板无关）；跨交易日重置并切换持久化文件 |
| 昨日涨停池 | 10min（当日不变） | 跨交易日 |
| 分时 | 10s | 浮窗停留 15s 自动重取 |
| 日K（前复权，120 日） | 60s | 切换日K时按需拉取 |
| 交易日历 | 10min | 跨日 |
| 自选原因（今日 + 此前 5 个交易日） | max(120s, reasonRefreshSec×4) | 跨交易日；过期先返回旧值再后台重建 |
| 同花顺历史某日涨停池 | 进程内长期（平仓日不可变） | 进程重启 |
| 置顶自选股行情（面板收起时的按钮） | 无 Host 缓存 | 交易时段每 3s 轮询，休市每 30s；面板展开时不轮询 |

盘中 9:15–15:05 视为交易时段；收盘后 `marketOpen=false`，面板头部显示"已收盘 · 最终数据"。
打开面板时自动拉一次；`config.autoRefreshSec` 控制盘中自动刷新（默认 3s，0 = 仅手动）。
刷新是**分层**的：核心层（涨停池 + 炸板池 + 灰票行情）3s；原因/题材 60s 增量；分时 15s。
面板关闭、页面隐藏、非交易时段自动暂停；连续失败 3 次自动降级为手动，避免放大故障。
例外：置顶自选股的按钮行情在面板收起时仍需保持新鲜，因此单独轮询 `/api/watch`；它只读
`marketOpen`（纯时钟计算）决定 3s / 30s 节奏，页面隐藏时不发请求，多个会话标题栏按引用计数共用
一个定时器与一个 in-flight 请求。

> 3s 的依据：实测 1s 轮询虽然可用（25/25 成功、p95 731ms、8 并发无 429），但一次完整刷新是
> 4–5 个上游请求，1s 会放大到约 7 万请求/4 小时；而涨停状态本身是秒级变化、分时是分钟线、
> 原因盘中不变。分层后既能把核心层压到 3s，又不会让弱接口跟着高频。

## 7. 视图规格

### 7.1 按钮
`conversation.session.header.utilities`，`order: 20`；高度 28–30px；火焰图标 + 文案 + `最高N板`
徽标；展开态高亮；`aria-expanded` 同步。
- 面板**收起**且自选里有置顶标的时，徽标位置改为展示该标的「名称（超长省略）/ 现价 / 涨跌幅」，
  涨红跌绿；悬停提示带代码与完整数值，休市时追加「已收盘」。面板展开时仍显示 `最高N板`
  （面板内已有自选行情）。行情段限宽 200px，视口 ≤1100px 时隐藏名称，只留现价与涨跌幅。
- 置顶状态存在 localStorage（`dsh-zt-ladder:pinned`，存 secid；旧版本的 6 位代码在读取时升级为
  secid），刷新页面后仍然生效；标的被移出或存储里的 secid 已不在自选中时自动取消置顶；任一时刻
  只有一只置顶标的（指数也可以）。
- 隐藏/显示：`HeaderTrigger` 根节点是 `.dsh-zt-trigger-wrap`（inline-flex），内含主按钮 `.dsh-zt-trigger` 与紧邻的 20×22 小眼睛切换按钮 `.dsh-zt-trigger__toggle`（可见时显示斜线闭眼图标、`data-state="shown"`、`title/aria-label` = `trigger.hide`；隐藏时主按钮不渲染，只保留睁眼图标 `.is-restore`、`data-state="hidden"`、标签 = `trigger.show`）。模块级 `triggerHidden`（默认 `false`，`readTriggerHidden()` 只把 localStorage `dsh-zt-ladder:trigger-hidden === '1'` 视为隐藏）通过 `useSyncExternalStore(subscribeTriggerHidden, snapshotTriggerHidden)` 广播给所有会话的 `HeaderTrigger`，因此是全局统一偏好、跨刷新保留。`setTriggerHidden(true/false)` 写/删该键并通知；隐藏时顺手 `closePanel()`。隐藏期间 `HeaderTrigger` 跳过初始 `loadLadder` 且不调用 `startPinPolling()`（effect 依赖 `hidden`，切到隐藏时 ref-count 清理定时器，置顶轮询停止；重新显示时立即恢复并刷新置顶报价）。未隐藏时按钮行为、aria 与布局保持不变；harness 通过 `texts(trigger)` 与按钮 aria-label 验证。

### 7.2 面板
- 定位：`position: fixed`，右对齐按钮下方（`top = header.bottom + 8`），宽度
  `max(420, min(1000, 100vw - 32))`，高度 `min(660, 100vh - top - 16)`（最小 240）；`createPortal(document.body)`。
- 结构：头部（标题/日期/市场统计/大盘指数与涨跌家数/关闭）→ tabs → 工具条（晋级/候选统计 + 图例 + 排序 + 刷新）
  → 表格（sticky 表头）→ 底部（数据源与时间说明）。
- 头部右侧大盘区：上证指数、深证成指各显示短名 + 涨跌幅；其后是**全市场（沪深京）**的 `涨N` / `跌N`
  （涨红跌绿），悬停（`title` 与 `aria-label`）提示点位与平盘家数。家数取东财三个指数行情的
  `f104`/`f105`/`f106` 之和（上证指数 + 深证成指 + 北证50，各自代表对应交易所全市场），
  不是指数成分股口径。数据随整梯刷新（默认 3s），取数失败时沿用同一交易日内的上一次读数。
  头部允许换行（窄窗口时大盘区整体落到第二行），视口 ≤980px 先隐藏指数涨跌幅、保留全市场家数，≤700px 隐藏整块大盘区。
- 表格列宽（1000px 基准，最小 900px 横向滚动）：名称 208 / 价格 78 / 涨跌幅 84 / 连板 62 / **流通市值 78** / 原因 1fr（最小 200）/ 首封 70 / 封单 86。
- 流通市值列：涨跌停池行取东财池子的 `ltsz`（元）；昨日候选（灰票/炸板）先带昨日池的 `ltsz`，再由灰票批量报价的 `f21`（实时流通市值）覆盖；缺值显示 `—`。前端 `capText()` 按 `≥1亿 → 27.62亿`、`≥1万 → 8660万` 格式化，右对齐、等宽数字。
- 未晋级行 `opacity: .46`；炸板标签橙、未晋级标签灰、晋级标签红；涨跌红涨绿跌。
- 空梯队显示"该梯队今日无候选股票"，不报错。

### 7.3 悬停分时 / 日K 浮窗
- 分时卡片 300px 宽（分时视图含 MACD 副图约 320–340px，选区栏出现时再加约 24px；浮窗夹取高度常量 `FLOAT_HEIGHT = 372`）、日K 卡片 600×460（随视图切换并重新夹取位置）：头部（名称/代码/状态/现价/涨跌幅）→「分时 / 日K」切换（日K 右侧带缩放提示/复位，分时右侧带「按住拖动框选时段 · 统计区间成交量」提示）→ 主读数条 →（分时）MACD 副图读数条 → 图表 →（分时且有选区）选区统计栏 → 图例 → 底部（封板信息或昨日板数）。选区栏放在图表下方，出现/消失时图表不会在指针下跳动；`dsh-zt-float` 的直接子节点都带稳定 key（`head/views/readout/macd/chart/pick/legend/meta`），条件节点增减不会让 React 按索引错配复用到图表 DOM 或 `chartRef`。分时仍为内联 SVG；日K 为内联打包的 KLineChart（约 240KB）。
- 自选 tab：`/api/search` 代理东财 suggest（代码/名称/拼音 → `code/name/secid/kind`），`/api/watch` 批量拉 ulist 报价；自选条目按分组存 localStorage（`dsh-zt-ladder:watchlist`，每条带 `group`，旧数据无 `group` 迁移到 `default`；`n` 组远程同步来的条目带 `source:'remote'`），3 秒刷新现价/涨跌幅；列：名称/代码、价格、涨跌幅、**流通市值**（`/api/watch` 的 `cap`，来自 ulist `f21`，指数不给）、置顶、删除；悬停任意自选行复用分时浮窗，头部标注「自选 · 今日涨跌幅」。
- 自选分组：`dsh-zt-ladder:watch-groups` 存分组数组 `[{ id, name, builtin? , source?:'remote', syncedAt? }]`（默认/旧数据无该键时种子为「自选」内置组 + 「N」远程同步组；显式存过则尊重用户删除，不自动补回 N），`dsh-zt-ladder:watch-group` 存当前分组 id。内置组不可重命名/删除；自定义组 `g…` 通过 `normalizeWatchGroups` 校验 id `[a-z0-9_-]{1,24}`、名称去首尾空白/合并空格/截断 16 字、按名称（忽略大小写）去重、最多 12 个。`WatchView` 内联新建/重命名（Enter 提交、Esc 取消），空/超长/重名显示错误。`addWatch`/搜索建议过滤/`removeWatch` 都只作用于当前分组：同一 secid 可同时属于多个分组；置顶仍全局唯一（按 secid），只要该标的存在于任一分组就保留置顶，全部移除时自动 unpin。删除分组会同时移除该组条目并把当前分组切回「自选」。分组条每个 chip 显示组内数量。
- 分组内涨跌幅排序（点表头）：没有独立排序按钮。「涨跌幅」列头本身是按钮（`dsh-zt-watch__sort-head`，`data-sort` = `none` / `desc` / `asc`，箭头 `↕` / `↓` / `↑`，激活态品牌色），点击调用 `toggleWatchSort`：该分组未排序时先降序，此后在 `desc` ↔ `asc` 间切换。排序状态是 **按分组独立的 map**：`dsh-zt-ladder:watch-sort` 存 `{ [groupId]: 'desc' | 'asc' }`（`normalizeWatchSorts` 校验分组 id 与方向；旧版全局 `pct-desc`/`pct-asc` 迁移到 `default` 组；map 为空时移除该键）。`WatchView` 只取 `watchSorts[activeGroup]`，因此自选与 N 分组各自记住自己的方向和顺序，切换分组互不影响；新建分组默认不排序，删除分组时同步清掉对应排序项。`orderWatchEntries(entries, quotes, pinned, direction)` 纯函数：置顶行固定第一，其余按 `quote.pct` 降序 / 升序（方向为 `undefined` 保持自然顺序；无行情恒沉底，稳定排序），不改变存储顺序。
- 远程自选同步：`/api/watch-source` 拉取远程选股管理系统的自选列表；首次挂载面板时若存在 `source:'remote'` 分组且无 `syncedAt` 就自动同步（即使当前不在自选 tab），之后进入自选 tab 且距上次同步超过 `WATCH_SYNC_STALE_MS = 60s` 时后台刷新，分组栏「同步」按钮随时手动触发；同步中按钮禁用并显示「同步中…」，成功更新 `syncedAt` 显示「已同步 HH:MM」，失败保留原数据并显示「同步失败」。合并规则：远端条目以 `source:'remote'` 镜像替换（远端删掉的会移除），该组里手动添加的条目保留且优先（同 secid 不重复）；`syncInflight` ref 防并发，`groupsRef` 防分组在请求期间被删后写回孤儿条目。**代理失败退化**：`fetchRemoteWatchlist()` 先 POST Host `/api/watch-source`；若 Host 仍是旧进程（路由未注册，DSH 对未知路径返回 404/405，`post()` 归类为 `routes-missing`）、返回 `ok:false` 或网络/401 失败，则 Client 直接 `GET http://192.168.31.3:8090/api/watchlist`（远端响应带 `Access-Control-Allow-Origin: *` 与 `GET/POST/OPTIONS`，浏览器可跨域读取；`parseRemoteWatchlist` 与 Host 同一映射规则；用 `Promise.race` 做 8s 超时，不依赖 `AbortController`）。因此仅刷新页面（旧 Host 未重启）也能同步；两条路都失败且 Host 路由缺失时同步状态为 `error(reason:'restart')`，显示「同步失败 · 请重启 DSH」，否则显示「同步失败」。
- 自选行两行布局：第一行名称 / 代码 / 市场 / 指数·基金·置顶标签；第二行题材标签（最多 2 个，取原因里的关联题材或 `reason_type` 拆分，缺失时行业兜底）+ 近期涨停原因（单行省略，非当日原因前置 `MM-DD` 小徽标）。没有题材也没有原因的行不显示第二行。股票行固定两行高度（`is-stock`，避免首帧无行情时行高跳动），指数行保持单行；窄视口（≤720px）收窄各数值列并隐藏代码与市场徽标。
- 自选原因链路：`/api/watch` 带 `withReason: true` 时，Host 合并「今日原因」（选股宝 → 同花顺，与整梯同源）与「历史原因」（同花顺按日期查询的涨停池，回看此前 5 个交易日），最近一次涨停覆盖更早的；**今日、前一日、更早几日分别带各自日期**，前一日涨停的股票不会被标记成今日。合并结果按交易日缓存，TTL 取 `max(120s, reasonRefreshSec×4)`，同源请求单飞；缓存过期时先返回旧值、后台刷新（stale-while-revalidate），冷启动最多等 1.5s 再让下一次轮询补上，避免拖慢行情返回。置顶轮询不带该参数；自选里全是指数时也不触发。
- 自选唯一键是 `secid`（`市场.代码`），不是 6 位代码：`000001` 同时是平安银行（`0.000001`）和上证指数（`1.000001`）。批量报价按 `f13.f12` 建 Map，分时/日K 的市场前缀取 `secid` 第 1 位（`1`→沪、`0`→深/北），不再按代码首位猜。旧数据的自选（只有 code / 旧 secid）在读取时迁移，置顶键从 6 位代码升级为 secid。
- 指数 / 场内基金：`kind` 由 secid 的代码段判定（沪 `1.000xxx`、深 `0.399xxx`、北 `0.899xxx` 为指数；沪 `1.5xxxxx`、深 `0.15/16/18xxxx` 为场内基金；其余为个股），不信东财 suggest 的 `Classify`——它对沪/深指数返回 `Index`、北证指数返回 `34`、北交所个股返回 `NEEQ`，用代码段更稳；行情 `kind` 只作兜底修正。搜索接受 A 股 + 全部 A 股指数 + 北交所个股 + 场内基金，过滤场外基金（`OTCFUND` / `150.xxx`）与港股美股。指数行带「指数」标签、基金行带「基金」标签（标题按钮只显示名称/价格/涨跌幅，不带标签）；同一只都可置顶。基金价格按 3 位小数显示（ETF 报价 4.071），个股/指数仍 2 位；`/api/watch` 的报价精度相应保留 3 位，自选行、置顶按钮、分时/日K 读数与坐标轴统一用 `priceTextOf(value, kind)`。基金/指数不参与涨停原因链路。
- 兜底：直接输入 6 位代码时若同时匹配股票和指数（如 `000001`），不自作主张添加，而是保留候选并提示「同时匹配股票和指数，请从上方列表选择」；显式写法 `1.000001` / `sh000001` 直接添加。
- 指数分时：源顺序为东财 trends2 → 腾讯 → 新浪。指数的均价没有标准语义——腾讯/新浪的成交额是市场总量，除以指数成交量换算不出价格，故优先东财；`clampAverage(points, kind)` 只对指数生效，把落在当日分钟收盘区间（±1%）之外的均价回退为现价，避免 y 轴被拉平；个股均价是真实 VWAP，可能合法地落在分钟收盘区间之外，不做任何改写。任一源返回空分时（盘前 `trends: []`）都视为无数据、继续降级，不画空图。
- 自选置顶：每行一个置顶按钮（表头「置顶」列，`aria-pressed` 表达状态、`aria-label` 固定为「置顶 + 名称」，`title` 说明效果），点击即选中并置顶——该行排到列表最前、整行高亮并带「置顶」标签，再点一次取消；同一时刻只有一只置顶标的，secid 存 localStorage（`dsh-zt-ladder:pinned`）。置顶状态放在模块级 store（`pinState` + `useSyncExternalStore`），标题栏按钮与面板共用：面板收起时按钮展示该标的现价/涨跌幅并独立轮询（见 6 / 7.1）；面板打开时自选 tab 的 3 秒报价顺带刷新 store，关闭面板的瞬间即有最新值；标的被移出自选时自动取消置顶；重排后用 `requestAnimationFrame` 恢复按钮焦点（DOM 节点移动会丢焦点）。
- 自选行的悬停浮窗不得挡住操作列：面板右对齐，浮窗右侧放不下时固定落在行内右侧，因此对 `state: 'watch'` 的行再左移 76px（置顶 + 删除两列及间距），整列按钮始终可点；鼠标移到置顶/删除按钮上时直接关闭浮窗并取消悬停定时器。
- 冲刺涨停 tab：`/api/sprint` 每 3 秒拉取涨幅榜；Host 过滤「现价 < 涨停价且距涨停 ≤4%」并排除今日已涨停；板级取昨日连板 +1（无记录为首板）；原因/题材来自当日/昨日原因表，行业兜底；表格列：名称/代码、价格、涨跌幅、**流通市值**（涨幅榜 `f21`）、距涨停、原因题材；悬停复用分时浮窗，头部标注「冲刺涨停 · 距涨停 x%」。
- 跌停池 tab：`/api/limitdown` 读取 Host 维护的当日 `seen` 集合：当前在 `getTopicDTPool`（`sort=fund:asc`）里的标 `sealed:true`，离开池的标 `sealed:false`（开板）并用 `/api/watch` 同类报价补最新价/涨跌幅；返回按封死、连跌天数、开板次数排序；跨交易日自动清空 seen。表格列：名称/代码、封死/开板、现价、涨跌幅、**流通市值**（池子 `ltsz`；回溯行取涨幅榜 `f21`）、连续跌停、开板次数、封单/最后封板、行业；悬停复用分时浮窗，头部标注封死/开板与连跌。
- 跌停池的「累积」不再只靠面板轮询：Host `apply()` 里注册一个 `ctx.effect` 定时器，交易时段每 5s 调一次 `limitDownOf()`（页面/当前 tab 无关），跨日重置；`seen` 以 `limitdown-YYYYMMDD.json` 持久化到 `DSH_HOME/cache/dsh-zt-ladder/`（无 DSH_HOME 时用临时目录），写盘按「集合大小 + 封死数量」签名节流（变化才写，最长 30s 一次价格刷新），保留最近 3 个交易日，重启后先恢复再合并新快照。重启/首启的缺口由 `backfillLimitDownSeen()` 补齐：按涨跌幅升序翻最多 10 页（每页 100 只），用 `昨收 × (1 - 板块限价比例)` 算出跌停价，仅当当日最低价 ≤ 跌停价才收进集合；页面尾部跌幅 > -1% 时提前停止。已大幅反弹的个股不在扫描窗口内，仍无法回溯。
- 题材统计（首板/二板/三板）：tab 下方按 `plates` 汇总今日涨停家数，行业兜底；点击题材筛选表格，输入框搜索题材/原因；只统计已涨停（首板 sealed / 二板以上 promoted），未晋级仅作为候选展示。
- 分时：241 分钟固定 X 轴；SVG 纵向分三段——价格区（价格线 + 均价线 + 昨收虚线，高 82）+ 成交量区（每分钟柱，高 16）+ **MACD(5,10,3) 副图**（高 40，DIF 橙线 `--dsh-zt-warn`、DEA 蓝线 `#4d6bfe`、红绿柱、零轴虚线，左上角标注参数）。鼠标移入图内显示贯穿三段的十字线，顶部读数条展示该分钟的时间 / 价格 / **涨跌幅（相对昨收，`changePctOf`）** / 均价 / 分钟成交量（单位：手；5 项在 300px 卡片内自动换行），其下 MACD 读数条展示 DIF / DEA / 柱值（柱值涨红跌绿）；y 轴按当日振幅自适应，
  上下 12% 留白；盘中只画到当前分钟。MACD 在前端由分钟收盘价计算：EMA 递归 `ema = ema + (v - ema) × 2/(n+1)`，DIF = EMA5 − EMA10，DEA = EMA3(DIF)，柱 = 2×(DIF − DEA)，参数固定 5/10/3（`emaOf`/`macdOf` 为纯函数，由 `test/client.test.mjs` 校验）。
- 分时框选区间与成交量统计：`selectRange` 为 `{ from, to }`（含首尾的分钟下标，基于 `points` 数组；翻转时归一为 `from ≤ to`），`dragRef` 记录 `{ anchor, startX, last, moved }`，`selectionCleanupRef` 存 window 监听清理函数。`minuteIndexFromX(clientX, left, width, total)` 把像素映射为 0..240 分钟槽再夹到 `total-1`（与悬停十字线同一映射：`ratio=(clientX-left-6)/(width-12)`，`slot=round(((ratio×288)-6)/276×240)`）。`chart` 上 `onMouseDown`（仅左键）记下锚点、立即可视选区并挂 `window` 的 `mousemove/mouseup`（指针拖出卡片也继续），`onMouseMove` 与 window `mousemove` 都调用 `updateMinuteDrag`（幂等），`onMouseUp`/window `mouseup` 调用 `finishMinuteDrag` 并移除监听；未移动（`moved:false`）按单击处理 → 清除选区。`onDoubleClick`（分时）也清除；切到日K、换股票（`row.secid` 变化）或卸载时 `cancelDrag()` + 清空 `selectRange`。拖拽期间浮窗根 `onMouseLeave` 不关闭浮窗（`dragRef.current !== null` 时忽略），松手后恢复正常；同时 `TimelineFloat` 通过 `onDragChange(true/false)` 通知 `LadderPanel` 的 `timelineDragRef`，拖动期间（含指针滑出到浮窗下方行上）`onRowHover`/`onSprintHover`/`onLimitDownHover`/`onWatchHover` 与 `onRowLeave` 及悬停定时器回调全部忽略，避免底层行抢占/关闭浮窗，松手后恢复行悬停预览。`minuteSelectionStats(points, range)` 纯函数：夹取下标、反转归一，累加 `points[i][3]`（各分钟成交量，与分钟读数同口径，单位手；非数值/负值忽略，结果保留 2 位小数），返回 `{ from, to, startTime, endTime, minutes: to-from+1, volume }`；无点/无效区间返回 `undefined`。选区栏（`dsh-zt-float__pick`，拖动中加 `is-dragging`）显示 `pick.range`（`已选 09:40–09:50`）、`pick.minutes`（`11 分钟`）、`pick.volume` + `formatLots(volume) 手`，含 `✕` 清除按钮（`pick.clear`）。`chartSvg(timeline, row, hoverIndex, macd, selection)` 第 5 参：在网格之后、曲线/柱之前绘制 `rect.dsh-zt-svg__pick`（`data-from`/`data-to`，x 从 `x(from)-2.4` 到 `x(to)+2.4` 并夹在 6..282，y 从 `padTop` 到底部 `macdTop+macdHeight`，品牌色填充 opacity .13）与两条 `line.dsh-zt-svg__pick-edge` 边界线，选区内成交量柱/MACD 柱透明度提高（.9），其余保持 .55/.5；无选区时输出与原来一致。辅助纯函数 `minuteIndexFromX`/`minuteSelectionStats` 暴露在 `__test` 并有单测；`test/client.test.mjs` 另断言选区带宽度随区间增大、反转等价、越界夹取。**面板外点关闭的修正（`isOutsidePanelDown(event, root)`）**：React 在 mousedown 内同步提交状态后，会重绘图表的内联 SVG（`dangerouslySetInnerHTML`），原生事件目标被替换为脱离 DOM 的旧节点；React 根监听先于 document 上的 `onDown` 执行，此时 `root.contains(event.target)` 与 `event.target.closest('.dsh-zt-float')` 都会是 false（已用真实 Chromium 验证：`targetConnected=false rootContains=false pathHasRoot=true pathHasFloat=true`），导致误调用 `closePanel()`、按住图表浮窗就消失。现 `onDown` 改用 `isOutsidePanelDown`：先查 `root.contains(target)`，再查 `event.composedPath()` 是否包含 `root` 或任一祖先 `.dsh-zt-float`（事件路径在派发时固定，不受后续 DOM 替换影响），最后才回退到 `target.closest`；仅当三处都不在才关闭面板。
- 数据：`timeline` 接口，按 secid 缓存 10s；浮窗可见时 15s 轮询；`mouseleave` 即销毁并清定时器（分时拖动期间除外，松手后恢复）。
- 日K：浮窗顶部切到「日K」时按需请求 `/api/daily`（前复权、默认 120 日），Host 缓存 60s；东财历史接口失败自动切腾讯前复权日线兜底（腾讯源无换手，显示 —）。前端使用 KLineChart 10.1.1（Apache-2.0，随 `client.js` 内联，暴露 `globalThis.klinecharts`）渲染：红涨绿跌蜡烛图、MA5/10/20、VOL、坐标轴、十字光标与 tooltip；鼠标移动时通过 `onCrosshairChange` 同步浮窗顶部读数（日期 / 开高低收 / 涨跌幅 / 成交量 / 换手）。
- 日K 缩放：拖动左键在 canvas 上框选，`convertFromPixel` 把像素映射回日线索引，再用 `setBarSpace` + `scrollToDataIndex` 精确显示选中区间；`Ctrl+滚轮` 调用 `zoomAtCoordinate` 以指针为中心缩放；双击图表或点 ↺ 通过重挂载 `DailyChart`（`key` 递增）恢复全部 120 日。提示条显示「近 N / 共 120 日」；缩放/框选期间禁用库的平移与缩放，避免手势冲突。
- 源链路（个股）：腾讯 `ifzq.gtimg.cn` 分钟线 → 新浪分钟线 → 东财 trends2；Host 端同 secid 请求合并、
  最多 4 个并发，单源失败熔断 60s。客户端失败后自动重试一次，仍失败则保留旧曲线并标注"数据稍旧"。
  指数走 7.3 的「指数分时」顺序。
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
        watchSourceUrl: 'http://192.168.31.3:8090/api/watchlist'  # 远程自选列表，同步到 N 分组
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
| 悬停分时 | POST `timeline` + 内联 SVG 绘制（价格/均价/量/MACD 副图） |
| 明暗主题 | `data-theme` + `--dsw-alias-*` token |
| 原型里的假会话背景 | 真实 DSH 会话界面，无需实现 |

## 12. 验收与回滚

- 验收：按 `REQUIREMENTS.md` 第 5 节 7 条逐项手动验收；Host 纯函数另有单测。
- 回滚：插件为独立 bundle，`plugin_manager` 禁用/移除即可恢复，不影响 profile 其他插件；
  不写用户目录、不接管既有 slot 的渲染。

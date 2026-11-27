# dsh-zt-ladder · 技术可行性分析

> 结论：**可行。** 公开、免 key 的行情接口已实测可用，DSH 插件的 Host/Client 扩展点也已用运行时
> Inspect 核实；原型用真实快照数据跑通了"昨日候选 → 今日晋级/未晋级/炸板"的完整映射。
> 主要风险不在"能不能做"，而在"免费接口的稳定性和延迟"，文档末尾给出缓解方案。

## 1. 验证方法

- 环境：Windows，DeepSeek Harness 桌面版（Web GUI `http://127.0.0.1:63428`），Node 24.19。
- 时间：2026-11-27 盘中（10:34–10:56，交易日）。
- 数据 POC：`prototype/tools/fetch-poc.mjs`，直接调用公开接口并生成 `prototype/data.js`。
- 插件能力：`cordis_inspect_list` / `cordis_inspect_query` 查询 Host Service、Client Slot、
  Theme；对照工作区已验证插件 `dsh-todo-list` 的 Host↔Client 通信实现。

## 2. 数据源实测结果

| 用途 | 接口 | 实测结果（2026-11-27 10:47） | 关键字段 | 稳定性 |
|---|---|---|---|---|
| 今日涨停池 | 东财 `push2ex.eastmoney.com/getTopicZTPool` | 200，**68 家**，含连板数、首封/末封时间、封单额、行业、涨停统计 | `c,n,p,zdp,lbc,fbt,lbt,fund,zbc,hybk,zttj` | 高（免 key） |
| 昨日涨停池 | 同上 + `date=上一交易日` | 200，**65 家**；实测 `date` 参数生效（不同日期返回不同家数/名单） | 同上 | 高 |
| 炸板池 | 东财 `getTopicZBPool` | 200，**17 家**，含首次炸板时间、炸板次数 | `c,n,p,ztp,zdp,zbc,fbt` | 高 |
| 批量实时价 | 东财 `push2.eastmoney.com/api/qt/ulist.np/get` | 200，60 只/批，灰票现价与涨跌幅 100% 命中 | `f2,f3,f12,f14` | 高 |
| 当日分时 | 东财 `push2his.eastmoney.com/api/qt/stock/trends2/get` | 200，241 点/天（分钟线含均价、成交量），盘中只返回到当前分钟 | `trends[]`、`preClose` | 高 |
| 涨停原因/题材① | 选股宝 `flash-api.xuangubao.cn/api/pool/detail?pool_name=limit_up` | 200，**72 条**，含 `stock_reason` 长文本 + `related_plates` 题材名 + `limit_up_days` | `surge_reason` | 中（免费接口限流未知） |
| 涨停原因② | 同花顺 `data.10jqka.com.cn/dataapi/limit_up/limit_up_pool` | 200，67 条，`reason_type` 非空 **约 76%**（样本 47/62），`high_days` 为"4天4板" | `reason_type, high_days, first_limit_up_time` | 中（有反爬，需 Referer） |
| 涨停原因③（兜底） | 东财涨停池 `hybk` | 全部有行业字段 | `hybk` | 高 |
| 交易日历 | 腾讯 `web.ifzq.gtimg.cn/appstock/app/fqkline/get` | 200，返回最近 10 个交易日；东财 kline 可作备用 | 日期数组 | 高 |

**原因覆盖率（原型 116 行候选）**：选股宝 65 行 + 同花顺 49 行 + 东财行业 2 行 = **100% 有"原因或题材"**。

**晋级映射实测**（昨日 65 家 → 今日 68 家）：
首板 51、二板候选 51 晋级 12、三板候选 8 晋级 2、四板候选 4 晋级 3、五板候选 1 晋级 0、
六板候选 1 晋级 0、七板+ 0。合计与今日涨停池 68 家吻合，说明分桶口径正确。

### 关键口径验证

- `date` 参数确实按交易日返回历史涨停池；响应里的 `qdate` 恒为服务器当天，**不可用于判断日期**。
- 昨日"已封住"的涨停股用昨日涨停池即可；昨日炸板股不在池内，不会污染候选集。
- 灰票"今日是否晋级"用"今日涨停池 ∩ 昨日候选"，炸板状态用今日炸板池补充。
- 涨跌幅直接取接口值（20cm/30cm/ST 各自正确），不自行按 10% 推算。
- 新股/停牌无行情时 ulist 缺失，按 `—` 展示，不影响其他行。

## 3. DSH 插件能力验证

| 能力 | 结论 | 依据 |
|---|---|---|
| Host 注册同源 HTTP 路由 | ✅ `ctx.webServer.register({ kind:'exact', path, handler })` | Host Service `webServer` 目录；`dsh-todo-list` 已验证 |
| Client 顶部右侧插槽 | ✅ `conversation.session.header.utilities`（list，右对齐工具区） | Client `Slots.listSubTree` 实测 |
| 浮窗挂载 | ✅ 面板/浮窗用 `ReactDOM.createPortal(document.body)`，宿主注册在 `conversation.input.overlay`（每会话常驻） | `dsh-todo-list` 同款做法 + Slot 用途说明 |
| 主题 token | ✅ `bg-base/layer-1/layer-2/overlay/border/label/brand/state-*` | Client `Theme.listTokens` 实测 |
| Client 语言包 | ✅ `ctx.locale.register(NS, 'zh'/'en', dict)` | Client Service `locale` |
| 无构建的 Client 代码 | ✅ `window.__ModuleLoader__.load({ id, factory(require) })`，React 来自浏览器模块表 | 模板 `templates/decoration/client.js` |
| 安装方式 | `plugin_manager install_bundle`（本地目录），或用户手动 Plugins → Add plugin | 插件开发文档 |
| HMR | 客户端改动通常需刷新页面；开发期除非 `pnpm run dev:web` 正在跑 | 运行时说明 |

**架构判断**：数据抓取必须放 Host（Node）侧——浏览器端直连东财/同花顺会被 CORS 和
Referer 校验拦截，且无法统一做缓存/限流/重试。Client 只访问同源 `/dsh-zt-ladder/api/*`，
这条路径已有成熟先例，风险低。

## 4. 风险与缓解

| # | 风险 | 影响 | 缓解 |
|---|---|---|---|
| R1 | 免费接口非官方，字段/路径可能变更 | 数据为空或解析错 | 解析层做字段容错；多源兜底（原因三源、日历两源）；错误码透传到面板 |
| R2 | 反爬/限流（同花顺、选股宝、腾讯） | 原因字段缺失、分时失败 | 原因降级（选股宝→同花顺→东财行业）；分时三源（腾讯 ifzq → 新浪 → 东财）并熔断坏源；Host 端缓存、并发上限 4、请求合并 |
| R3 | 行情延迟（免费源约 3–15s，非 Level-2） | 用户误判"实时" | 面板标注数据时间与"非 Level-2"；刷新按钮显示最近更新时间 |
| R4 | 盘中状态剧烈变化（炸板/回封） | 列表与直觉不一致 | 每次刷新重算状态；炸板单独标橙；不做本地乐观更新 |
| R5 | 跨节假日"昨日"算错 | 候选集错 | 交易日历取真实交易日；日历失败时回退"最近有涨停池的日期" |
| R6 | 面板遮挡/裁剪 | 浮窗被 header/输入框裁掉 | 浮窗 portal 到 `document.body`，按视口夹取；面板随窗口宽度收缩 |
| R7 | 客户端无构建工具 | 不能写 TSX/引入图表库 | 纯 ESM + `React.createElement`，分时手写 SVG |
| R8 | 接口仅在中国大陆网络稳定 | 海外/代理环境失败 | 超时 + 明确错误提示；预留 `proxy` 配置项 |

## 5. 未验证 / 待验证项

1. 选股宝、同花顺在**长时间高频**调用下的限流阈值（本次只测了十余次请求）。
2. 同花顺接口在无 Cookie 情况下的稳定性是否有 IP 维度限制。
3. 插件安装到 profile 后，Client bundle 的加载与 HMR 行为需在真实 GUI 里验证一次。
4. 收盘后（15:00 后）分时接口返回完整 241 点，需下次收盘后复核一次。
5. 北交所股票在 ulist/trends 的 secid 前缀（本次样本未覆盖），实现时用接口返回的 `m` 字段。

## 6. 结论

- 数据层：**已验证**，可用真实数据完整构建 7 级天梯与晋级状态。
- 插件层：**已验证**扩展点，沿用 `dsh-todo-list` 的 Host 路由 + Client 插槽模式即可。
- 性能：116 行候选、18 只分时样本的 POC 数据仅 92KB；实际运行按需拉取，首屏 < 1s 可达。
- 建议进入实现阶段，按 `DESIGN.md` 的架构拆分 Host 数据层 / Client 视图层。

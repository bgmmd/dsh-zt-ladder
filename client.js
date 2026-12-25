/**
 * Client half of the `dsh-zt-ladder` bundle.
 *
 * Registers one compact trigger in the Session header utilities and a portal
 * host in the composer overlay. The panel is anchored under the trigger, reads
 * everything from the Host's same-origin `ladder` route, and refreshes on the
 * configured cadence while it is open and the page is visible.
 *
 * @module dsh-zt-ladder/client
 */
window.__ModuleLoader__.load({
  id: 'dsh-zt-ladder',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const PACKAGE = 'dsh-zt-ladder'
    const NS = 'dshZtLadder'
    const API = '/dsh-zt-ladder/api'
    const PANEL_WIDTH = 1000
    const PANEL_HEIGHT = 660
    const FLOAT_WIDTH = 300
    const FLOAT_HEIGHT = 372
    const DAILY_FLOAT_WIDTH = 600
    const DAILY_FLOAT_HEIGHT = 460
    const DAILY_CHART_HEIGHT = 250
    const HOVER_DELAY_MS = 160
    const WATCH_KEY = `${PACKAGE}:watchlist`
    const WATCH_GROUPS_KEY = `${PACKAGE}:watch-groups`
    const WATCH_GROUP_KEY = `${PACKAGE}:watch-group`
    const WATCH_SORT_KEY = `${PACKAGE}:watch-sort`
    const DEFAULT_GROUP_ID = 'default'
    const REMOTE_GROUP_ID = 'n'
    const MAX_WATCH_GROUPS = 12
    const MAX_WATCH_ROWS = 300
    /** How long a remote-group sync stays fresh before switching to it refetches. */
    const WATCH_SYNC_STALE_MS = 60000
    /** Remote picker watchlist (选股管理系统); mirrors the Host default `watchSourceUrl`. */
    const REMOTE_WATCHLIST_URL = 'http://192.168.31.3:8090/api/watchlist'
    const REMOTE_SYNC_TIMEOUT_MS = 8000
    const WATCH_REFRESH_MS = 3000
    const PIN_KEY = `${PACKAGE}:pinned`
    /** User preference: whether the header trigger button is hidden. */
    const TRIGGER_HIDDEN_KEY = `${PACKAGE}:trigger-hidden`
    /** Pinned quote cadence in the header trigger: live during the session, slow otherwise. */
    const PIN_REFRESH_MS = 3000
    const PIN_IDLE_REFRESH_MS = 30000
    /** Pin + remove columns of a watchlist row with gaps and padding: 28+28+8+8+4. */
    const WATCH_ACTIONS_WIDTH = 76

    const zh = {
      'trigger': '连板天梯',
      'trigger.aria': '连板天梯',
      'trigger.hide': '隐藏连板天梯按钮',
      'trigger.show': '显示连板天梯按钮',
      'badge.max': '最高{n}板',
      'panel.title': '连板天梯',
      'panel.close': '关闭',
      'stat.limitUp': '涨停',
      'stat.broken': '炸板',
      'stat.max': '最高',
      'stat.prev': '昨日涨停',
      'breadth.sh': '上证',
      'breadth.sz': '深成',
      'breadth.market': '全市场',
      'breadth.up': '涨{n}',
      'breadth.down': '跌{n}',
      'breadth.indexTitle': '{name} {price} {pct}',
      'breadth.marketTitle': '沪深京全市场 · 上涨 {up} · 下跌 {down} · 平盘 {flat}',
      'breadth.aria': '大盘指数与全市场涨跌家数',
      'tab.b1': '首板',
      'tab.b2': '二板',
      'tab.b3': '三板',
      'tab.b4': '四板',
      'tab.b5': '五板',
      'tab.b6': '六板',
      'tab.b7': '七板+',
      'tab.watch': '自选',
      'tab.sprint': '冲刺涨停',
      'tab.limitdown': '跌停池',
      'status.sprint': '冲刺',
      'status.watch': '自选',
      'status.limitdown': '跌停',
      'status.sealed': '封死',
      'status.opened': '开板',
      'limitdown.note': '今日盘中触及跌停 · 持续累积（含已开板）',
      'limitdown.count': '共 {count} 只',
      'limitdown.stats': '封死 {sealed} · 开板 {opened}',
      'limitdown.empty': '今日暂未出现跌停股',
      'limitdown.error': '跌停池加载失败',
      'limitdown.days': '{n} 天',
      'limitdown.daysHead': '连续跌停',
      'limitdown.openHead': '开板',
      'limitdown.openCount': '{n} 次',
      'limitdown.seal': '封单',
      'limitdown.lastSeal': '最后封板',
      'limitdown.industry': '行业',
      'sprint.note': '距涨停 ≤ {gap}% · 每 3 秒刷新',
      'sprint.empty': '暂无接近涨停的股票',
      'sprint.error': '冲刺列表加载失败',
      'sprint.limit': '距涨停',
      'sprint.noReason': '暂未涨停',
      'sprint.count': '共 {count} 只',
      'float.toLimit': '距涨停 {gap}%',
      'watch.placeholder': '输入代码/名称/指数/ETF，如 上证指数、510300',
      'watch.add': '添加',
      'watch.empty': '暂无自选，输入代码、名称、指数或 ETF 添加',
      'watch.remove': '删除自选',
      'watch.pin': '置顶',
      'watch.unpin': '取消置顶',
      'watch.pinHint': '置顶：收起面板后，标题栏按钮显示该标的实时行情',
      'watch.pinned': '置顶',
      'watch.index': '指数',
      'watch.fund': '基金',
      'watch.ambiguous': '「{code}」同时匹配股票和指数，请从上方列表选择',
      'watch.hint': '点行右侧 ↑ 置顶一只；收起面板后，标题栏按钮显示它的实时现价与涨跌幅。',
      'watch.noResult': '未找到匹配股票',
      'watch.name': '名称',
      'watch.stock': '名称 / 代码',
      'watch.price': '现价',
      'watch.pct': '涨跌幅',
      'watch.groupsAria': '自选分组',
      'watch.groupDefault': '自选',
      'watch.groupNew': '+ 新建分组',
      'watch.groupNamePh': '分组名称（最多 16 字）',
      'watch.groupCreate': '创建',
      'watch.groupRename': '重命名',
      'watch.groupDelete': '删除分组',
      'watch.groupSave': '保存',
      'watch.groupCancel': '取消',
      'watch.groupInvalid': '分组名称为空、超过 16 字或已存在',
      'watch.groupMax': '最多 {n} 个分组',
      'watch.emptyGroup': '该分组暂无自选，输入代码、名称、指数或 ETF 添加',
      'watch.sortTitle': '点击「涨跌幅」切换本组升降序（各分组独立）',
      'watch.sync': '同步',
      'watch.syncing': '同步中…',
      'watch.syncNever': '未同步',
      'watch.synced': '已同步 {time}',
      'watch.syncFailed': '同步失败',
      'watch.syncNeedRestart': '同步失败 · 请重启 DSH',
      'watch.syncTitle': '从远程选股系统的自选列表同步到该分组（远端删除的会移除，手动加入的保留）',
      'watch.groupRemoteTitle': '远程同步分组',
      'tabs.aria': '连板梯队',
      'col.name': '名称 / 代码',
      'col.price': '价格',
      'col.pct': '涨跌幅',
      'col.board': '连板',
      'col.cap': '流通市值',
      'col.reason': '涨停原因 / 题材',
      'col.fbt': '首封',
      'col.fund': '封单',
      'summary.first': '今日首板 {count} 家 · 炸板 {broken} 家',
      'summary.ladder': '晋级 {promoted} / 候选 {candidates} · 未晋级 {failed}',
      'legend.promoted': '晋级',
      'legend.failed': '未晋级',
      'legend.broken': '炸板',
      'theme.title': '题材统计',
      'theme.all': '全部',
      'theme.search': '搜索题材/原因',
      'theme.empty': '今日暂无涨停题材',
      'theme.filter': '题材：{tag} · 涨停 {count} 只',
      'theme.searchResult': '搜索：{query} · 涨停 {count} 只',
      'theme.clear': '清除',
      'theme.noMatch': '该题材下暂无股票',
      'theme.total': '共 {count} 只',
      'theme.filterSummary': '筛选 {visible} / 共 {total} 只',
      'sort.pct': '涨跌幅',
      'sort.fbt': '涨停时间',
      'refresh': '刷新',
      'refreshing': '刷新中',
      'auto.on': '自动 {sec}s',
      'auto.off': '自动刷新已关',
      'auto.title': '点击暂停 / 恢复自动刷新',
      'updated': '更新 {time}',
      'market.open': '盘中',
      'market.closed': '已收盘',
      'market.preopen': '未开盘',
      'head.previous': '上一交易日',
      'previous.openHint': '今日 {today} 暂无涨停数据，下面显示上一交易日 {date} 的完整梯队；出现涨停后自动切换。',
      'previous.preopenHint': '今日 {today} 未开盘，下面先显示上一交易日 {date} 的完整梯队。',
      'previous.closedHint': '今日 {today} 休市，下面显示上一交易日 {date} 的完整梯队。',
      'empty': '该梯队今日无候选股票',
      'loading': '正在加载连板数据…',
      'error': '数据加载失败，检查网络后重试',
      'retry': '重试',
      'foot.sources': '数据：东方财富 · 选股宝 · 同花顺 · 免费行情（非 Level-2），仅供观察',
      'float.loading': '分时加载中…',
      'float.error': '分时获取失败',
      'float.avg': '均价',
      'float.preClose': '昨收',
      'float.stale': '数据稍旧',
      'float.seal': '首封',
      'float.fund': '封单',
      'float.today': '今日',
      'float.live': '实时分时',
      'float.minute': '分时',
      'float.daily': '日K',
      'float.dailyMeta': '前复权 · 近 {n} 日',
      'float.dailyHint': '拖动框选放大 · Ctrl+滚轮缩放 · 双击复位',
      'float.pickHint': '按住拖动框选时段 · 统计区间成交量',
      'pick.range': '已选 {from}–{to}',
      'pick.minutes': '{n} 分钟',
      'pick.volume': '区间成交量',
      'pick.clear': '清除选区',
      'float.dailyRange': '近 {n} / 共 {total} 日',
      'float.dailyReset': '复位',
      'float.dailyLoading': '日K加载中…',
      'float.dailyError': '日K获取失败',
      'float.yesterday': '昨日{n}板',
      'status.promoted': '晋级',
      'status.failed': '未晋级',
      'status.broken': '炸板',
      'status.auction': '竞价',
      'status.auctionTip': '集合竞价（09:25 前）封板',
      'board.first': '首板',
      'board.n': '{n}板',
      'code.yesterday': '昨日{n}板',
      'reason.none': '—',
      'chart.intraday': '分时',
      'chart.volume': '成交量',
      'readout.time': '时间',
      'readout.price': '价格',
      'readout.avg': '均价',
      'readout.volume': '成交量',
      'readout.dif': 'DIF',
      'readout.dea': 'DEA',
      'readout.macd': 'MACD',
      'readout.date': '日期',
      'readout.open': '开盘',
      'readout.high': '最高',
      'readout.low': '最低',
      'readout.close': '收盘',
      'readout.change': '涨跌幅',
      'readout.turnover': '换手',
      'unit.lots': '手',
      'unit.yuan': '元',
    }

    const en = {
      'trigger': 'Ladder',
      'trigger.aria': 'Limit-up ladder',
      'trigger.hide': 'Hide the limit-up ladder button',
      'trigger.show': 'Show the limit-up ladder button',
      'badge.max': 'max {n}',
      'panel.title': 'Limit-up ladder',
      'panel.close': 'Close',
      'stat.limitUp': 'sealed',
      'stat.broken': 'broken',
      'stat.max': 'max',
      'stat.prev': 'yesterday',
      'breadth.sh': 'SH',
      'breadth.sz': 'SZ',
      'breadth.market': 'All A',
      'breadth.up': '↑{n}',
      'breadth.down': '↓{n}',
      'breadth.indexTitle': '{name} {price} {pct}',
      'breadth.marketTitle': 'All A-shares (SH+SZ+BJ) · up {up} · down {down} · flat {flat}',
      'breadth.aria': 'Market index and whole-market advancers/decliners',
      'tab.b1': 'First',
      'tab.b2': '2nd',
      'tab.b3': '3rd',
      'tab.b4': '4th',
      'tab.b5': '5th',
      'tab.b6': '6th',
      'tab.b7': '7th+',
      'tab.watch': 'Watchlist',
      'tab.sprint': 'Sprint',
      'tab.limitdown': 'Limit-down',
      'status.sprint': 'sprint',
      'status.watch': 'watch',
      'status.limitdown': 'limit-down',
      'status.sealed': 'sealed',
      'status.opened': 'opened',
      'limitdown.note': 'Touched limit-down today · accumulated (incl. opened)',
      'limitdown.count': '{count} stocks',
      'limitdown.stats': 'sealed {sealed} · opened {opened}',
      'limitdown.empty': 'No limit-down stock yet today',
      'limitdown.error': 'Failed to load the limit-down pool',
      'limitdown.days': '{n}d',
      'limitdown.daysHead': 'Streak',
      'limitdown.openHead': 'Opened',
      'limitdown.openCount': '{n}x',
      'limitdown.seal': 'Queue',
      'limitdown.lastSeal': 'Last seal',
      'limitdown.industry': 'Industry',
      'sprint.note': 'Within {gap}% of limit · refreshed every 3s',
      'sprint.empty': 'No stock is near the limit price',
      'sprint.error': 'Failed to load the sprint list',
      'sprint.limit': 'To limit',
      'sprint.noReason': 'not sealed yet',
      'sprint.count': '{count} stocks',
      'float.toLimit': '{gap}% to limit',
      'watch.placeholder': 'Add by code, name, index or ETF',
      'watch.add': 'Add',
      'watch.empty': 'No watchlist entries yet. Add one by code, name, index or ETF.',
      'watch.remove': 'Remove from watchlist',
      'watch.pin': 'Pin',
      'watch.unpin': 'Unpin',
      'watch.pinHint': 'Pin: the header button shows this security while the panel is collapsed',
      'watch.pinned': 'pinned',
      'watch.index': 'Index',
      'watch.fund': 'Fund',
      'watch.ambiguous': '"{code}" matches both a stock and an index; pick one above',
      'watch.hint': 'Use ↑ on a row to pin one entry; while the panel is collapsed the header button shows its live price and change.',
      'watch.noResult': 'No matching stock',
      'watch.name': 'Name',
      'watch.stock': 'Name / code',
      'watch.price': 'Price',
      'watch.pct': 'Change',
      'watch.groupsAria': 'Watchlist groups',
      'watch.groupDefault': 'Watchlist',
      'watch.groupNew': '+ New group',
      'watch.groupNamePh': 'Group name (max 16 chars)',
      'watch.groupCreate': 'Create',
      'watch.groupRename': 'Rename',
      'watch.groupDelete': 'Delete group',
      'watch.groupSave': 'Save',
      'watch.groupCancel': 'Cancel',
      'watch.groupInvalid': 'Group name is empty, too long or already exists',
      'watch.groupMax': 'At most {n} groups',
      'watch.emptyGroup': 'This group is empty. Add by code, name, index or ETF.',
      'watch.sortTitle': 'Click the change column to sort this group (each group keeps its own order)',
      'watch.sync': 'Sync',
      'watch.syncing': 'Syncing…',
      'watch.syncNever': 'Not synced',
      'watch.synced': 'Synced {time}',
      'watch.syncFailed': 'Sync failed',
      'watch.syncNeedRestart': 'Sync failed · restart DSH',
      'watch.syncTitle': 'Sync the remote stock-picker watchlist into this group (removed remotely → removed here; manually added rows are kept)',
      'watch.groupRemoteTitle': 'Remotely synced group',
      'tabs.aria': 'Limit-up ladder',
      'col.name': 'Name / code',
      'col.price': 'Price',
      'col.pct': 'Change',
      'col.board': 'Board',
      'col.cap': 'Float cap',
      'col.reason': 'Reason / theme',
      'col.fbt': 'First seal',
      'col.fund': 'Queue',
      'summary.first': '{count} first boards today · broken {broken}',
      'summary.ladder': 'promoted {promoted} / candidates {candidates} · failed {failed}',
      'legend.promoted': 'promoted',
      'legend.failed': 'failed',
      'legend.broken': 'broken',
      'theme.title': 'Theme stats',
      'theme.all': 'All',
      'theme.search': 'Search theme or reason',
      'theme.empty': 'No limit-up themes today',
      'theme.filter': 'Theme: {tag} · {count} limit-up',
      'theme.searchResult': 'Search: {query} · {count} limit-up',
      'theme.clear': 'Clear',
      'theme.noMatch': 'No matching stocks',
      'theme.total': '{count} stocks',
      'theme.filterSummary': 'Filtered {visible} / {total}',
      'sort.pct': 'Change',
      'sort.fbt': 'Seal time',
      'refresh': 'Refresh',
      'refreshing': 'Refreshing',
      'auto.on': 'Auto {sec}s',
      'auto.off': 'Auto off',
      'auto.title': 'Pause / resume auto refresh',
      'updated': 'updated {time}',
      'market.open': 'open',
      'market.closed': 'closed',
      'market.preopen': 'pre-open',
      'head.previous': 'Previous session',
      'previous.openHint': 'No limit-ups today ({today}) yet; showing the complete previous session ({date}). It switches automatically after the first limit-up.',
      'previous.preopenHint': 'The market has not opened today ({today}); showing the previous session ({date}) first.',
      'previous.closedHint': 'The market is closed today ({today}); showing the previous session ({date}).',
      'empty': 'No candidates at this level today',
      'loading': 'Loading the ladder…',
      'error': 'Could not load data. Check the network and retry.',
      'retry': 'Retry',
      'foot.sources': 'Data: Eastmoney · XuanGuBao · 10jqka · free quotes (not Level-2), for observation only',
      'float.loading': 'Loading intraday…',
      'float.error': 'Intraday data unavailable',
      'float.avg': 'avg',
      'float.preClose': 'prev',
      'float.stale': 'stale',
      'float.seal': 'seal',
      'float.fund': 'queue',
      'float.today': 'today',
      'float.live': 'live',
      'float.minute': 'Intraday',
      'float.daily': 'Daily',
      'float.dailyMeta': 'qfq · last {n} days',
      'float.dailyHint': 'Drag to zoom · Ctrl+wheel · dbl-click reset',
      'float.pickHint': 'Drag to select minutes · sums volume',
      'pick.range': 'Picked {from}–{to}',
      'pick.minutes': '{n} min',
      'pick.volume': 'Range volume',
      'pick.clear': 'Clear selection',
      'float.dailyRange': '{n} / {total} days',
      'float.dailyReset': 'Reset',
      'float.dailyLoading': 'Loading daily…',
      'float.dailyError': 'Daily data unavailable',
      'float.yesterday': '{n} boards yesterday',
      'status.promoted': 'promoted',
      'status.failed': 'failed',
      'status.broken': 'broken',
      'status.auction': 'auction',
      'status.auctionTip': 'Sealed in the opening call auction (before 09:25)',
      'board.first': 'first',
      'board.n': '{n}',
      'code.yesterday': '{n} yesterday',
      'reason.none': '—',
      'chart.intraday': 'intraday',
      'chart.volume': 'volume',
      'readout.time': 'Time',
      'readout.price': 'Price',
      'readout.avg': 'Avg',
      'readout.volume': 'Volume',
      'readout.dif': 'DIF',
      'readout.dea': 'DEA',
      'readout.macd': 'MACD',
      'readout.date': 'Date',
      'readout.open': 'Open',
      'readout.high': 'High',
      'readout.low': 'Low',
      'readout.close': 'Close',
      'readout.change': 'Change',
      'readout.turnover': 'Turn',
      'unit.lots': 'lots',
      'unit.yuan': 'CNY',
    }

    /** Flat lookup plus `{token}` interpolation (DSH locale has no params). */
    function fill(template, params) {
      if (template === undefined || template === null) return ''
      return String(template).replace(/\{([a-zA-Z]+)\}/g, (match, key) => (
        params !== undefined && Object.prototype.hasOwnProperty.call(params, key)
          ? String(params[key])
          : match
      ))
    }
    function tx(t, key, params) {
      let value
      try {
        value = t(key)
      } catch {
        value = key
      }
      return fill(value, params)
    }

    /** `20261130` → `2026-11-30` for human-facing hints. */
    function dashDate(value) {
      const text = String(value ?? '')
      return /^\d{8}$/.test(text) ? `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}` : text
    }

    // -----------------------------------------------------------------------
    // Shared state (immutable snapshots for useSyncExternalStore)
    // -----------------------------------------------------------------------

    let uiState = { open: false, sessionId: undefined, anchor: undefined }
    let dataState = { ladder: undefined, at: 0, loading: false, error: undefined }
    const uiListeners = new Set()
    const dataListeners = new Set()
    let inflight

    const emitUi = () => { for (const listener of uiListeners) listener() }
    const emitData = () => { for (const listener of dataListeners) listener() }
    const subscribeUi = (listener) => { uiListeners.add(listener); return () => uiListeners.delete(listener) }
    const subscribeData = (listener) => { dataListeners.add(listener); return () => dataListeners.delete(listener) }
    const snapshotUi = () => uiState
    const snapshotData = () => dataState

    function setUi(next) {
      uiState = { ...uiState, ...next }
      emitUi()
    }
    function setData(next) {
      dataState = { ...dataState, ...next }
      emitData()
    }
    function openPanel(sessionId, anchor) {
      setUi({ open: true, sessionId, anchor })
    }
    function closePanel() {
      if (!uiState.open) return
      setUi({ open: false })
    }

    // Header trigger visibility (global preference, default visible).
    let triggerHidden = readTriggerHidden()
    const triggerHiddenListeners = new Set()
    const subscribeTriggerHidden = (listener) => { triggerHiddenListeners.add(listener); return () => triggerHiddenListeners.delete(listener) }
    const snapshotTriggerHidden = () => triggerHidden
    function readTriggerHidden() {
      try {
        return window.localStorage?.getItem(TRIGGER_HIDDEN_KEY) === '1'
      } catch {
        return false
      }
    }
    function setTriggerHidden(hidden) {
      const next = hidden === true
      try {
        if (next) window.localStorage?.setItem(TRIGGER_HIDDEN_KEY, '1')
        else window.localStorage?.removeItem(TRIGGER_HIDDEN_KEY)
      } catch { /* storage is optional */ }
      if (triggerHidden === next) return
      triggerHidden = next
      for (const listener of triggerHiddenListeners) listener()
    }

    async function post(action, payload) {
      let response
      try {
        response = await fetch(`${API}/${action}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload ?? {}),
          credentials: 'same-origin',
        })
      } catch (error) {
        throw Object.assign(new Error('network'), { code: 'network', cause: error })
      }
      if (response.status === 404 || response.status === 405) throw Object.assign(new Error('routes-missing'), { code: 'routes-missing' })
      if (!response.ok) throw Object.assign(new Error(`http-${response.status}`), { code: 'http' })
      try {
        return await response.json()
      } catch (error) {
        throw Object.assign(new Error('bad-response'), { code: 'network', cause: error })
      }
    }

    /** Load the ladder once; concurrent callers share one request. */
    function loadLadder(force, silent) {
      if (inflight !== undefined) return inflight
      inflight = (async () => {
        if (silent !== true) setData({ loading: true })
        try {
          const response = await post('ladder', { force: force === true })
          if (response?.ok === true) {
            setData({ ladder: response, at: Date.now(), error: undefined })
          } else {
            setData({ error: response?.error ?? 'invalid-response' })
          }
        } catch (error) {
          setData({ error: error?.code ?? 'network' })
        } finally {
          inflight = undefined
          setData({ loading: false })
        }
        return dataState
      })()
      return inflight
    }

    const timelineClientCache = new Map()
    async function requestTimeline(row) {
      try {
        const response = await post('timeline', { code: row.code, secid: row.secid })
        return response?.ok === true ? response : undefined
      } catch {
        return undefined
      }
    }
    /** Client cache plus one quick retry for transient upstream failures. */
    async function loadTimeline(row) {
      const cached = timelineClientCache.get(row.secid)
      if (cached !== undefined && Date.now() - cached.at < 10000) return cached.data
      let result = await requestTimeline(row)
      if (result === undefined) {
        await new Promise((resolve) => setTimeout(resolve, 450))
        result = await requestTimeline(row)
      }
      if (result !== undefined) timelineClientCache.set(row.secid, { at: Date.now(), data: result })
      return result
    }

    // -----------------------------------------------------------------------
    // Pinned watchlist entry
    //
    // One watchlist entry can be pinned to the top of the list. While the panel
    // is collapsed the header trigger shows that security's live price and
    // change, so the quote has to stay fresh outside the panel's own polling.
    // Everything here is keyed by secid: `000001` is both 平安银行 (`0.000001`)
    // and 上证指数 (`1.000001`).
    // -----------------------------------------------------------------------

    let pinState = { entry: readPinnedEntry(), quote: undefined, marketOpen: undefined }
    const pinListeners = new Set()
    const subscribePin = (listener) => { pinListeners.add(listener); return () => pinListeners.delete(listener) }
    const snapshotPin = () => pinState
    function setPin(next) {
      pinState = { ...pinState, ...next }
      for (const listener of pinListeners) listener()
    }

    function storePinned(secid) {
      try {
        if (secid === undefined) window.localStorage?.removeItem(PIN_KEY)
        else window.localStorage?.setItem(PIN_KEY, secid)
      } catch { /* storage is optional */ }
    }

    /** Pin one entry (only one at a time); pinning it again unpins it. */
    function togglePinned(entry, quote) {
      if (entry === undefined || !/^\d\.\d{6}$/.test(String(entry.secid ?? ''))) return
      if (pinState.entry?.secid === entry.secid) {
        unpin()
        return
      }
      storePinned(entry.secid)
      setPin({
        entry: {
          code: entry.secid.slice(2),
          name: typeof entry.name === 'string' && entry.name !== '' ? entry.name : (typeof quote?.name === 'string' ? quote.name : ''),
          secid: entry.secid,
          kind: (entry.kind === 'index' || entry.kind === 'stock' || entry.kind === 'fund') ? entry.kind : kindFromSecid(entry.secid),
        },
        quote: undefined,
      })
      void loadPinnedQuote()
    }

    function unpin() {
      if (pinState.entry === undefined) return
      storePinned(undefined)
      setPin({ entry: undefined, quote: undefined })
    }

    /** Drop the pin when its security leaves the watchlist; follow name / kind edits. */
    function syncPinnedEntry(list) {
      const entry = pinState.entry
      if (entry === undefined) return
      const hit = list.find((item) => item.secid === entry.secid)
      if (hit === undefined) {
        unpin()
        return
      }
      if (hit.name !== entry.name || hit.kind !== entry.kind) setPin({ entry: { ...hit } })
    }

    let pinInflight
    /** One quote request at a time; a pin change during the request reloads. */
    function loadPinnedQuote() {
      if (pinInflight !== undefined) return pinInflight
      const entry = pinState.entry
      if (entry === undefined) return Promise.resolve()
      pinInflight = (async () => {
        try {
          const result = await post('watch', { secids: [entry.secid] })
          // The phase flag is applied even when the quote request failed, so an
          // upstream outage after the close still slows the retry cadence down.
          const quote = result?.ok === true
            ? (result.quotes ?? []).find((item) => item.secid === entry.secid)
            : pinState.quote
          const marketOpen = typeof result?.marketOpen === 'boolean' ? result.marketOpen : pinState.marketOpen
          if (pinState.entry?.secid === entry.secid && (quote !== pinState.quote || marketOpen !== pinState.marketOpen)) {
            setPin({ quote, marketOpen })
          }
        } catch {
          // Keep the last quote; the next tick retries.
        } finally {
          pinInflight = undefined
        }
        if (pinState.entry !== undefined && pinState.entry.secid !== entry.secid) return loadPinnedQuote()
        return undefined
      })()
      return pinInflight
    }

    let pinPollers = 0
    let pinTimer = 0
    function schedulePinTick() {
      pinTimer = window.setTimeout(() => {
        pinTimer = 0
        if (document.visibilityState === 'visible') void loadPinnedQuote()
        if (pinPollers > 0) schedulePinTick()
      }, pinState.marketOpen === false ? PIN_IDLE_REFRESH_MS : PIN_REFRESH_MS)
    }

    /**
     * Keep the pinned quote fresh while at least one trigger needs it. Callers
     * are ref-counted so several session headers share one timer and one request.
     */
    function startPinPolling() {
      pinPollers += 1
      if (pinPollers === 1) {
        if (document.visibilityState === 'visible') void loadPinnedQuote()
        schedulePinTick()
      }
      return () => {
        pinPollers = Math.max(0, pinPollers - 1)
        if (pinPollers === 0 && pinTimer !== 0) {
          window.clearTimeout(pinTimer)
          pinTimer = 0
        }
      }
    }

    // -----------------------------------------------------------------------
    // Formatting
    // -----------------------------------------------------------------------

    const money = (value) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      if (Math.abs(value) >= 1e8) return (value / 1e8).toFixed(2) + '亿'
      if (Math.abs(value) >= 1e4) return (value / 1e4).toFixed(0) + '万'
      return String(Math.round(value))
    }
    /** ETF/LOF funds quote three decimals; stocks and indices quote two. */
    const priceDigitsOf = (kind) => (kind === 'fund' ? 3 : 2)
    const priceTextOf = (value, kind) => (
      typeof value === 'number' && Number.isFinite(value) ? value.toFixed(priceDigitsOf(kind)) : '—'
    )
    /** Percent change of a price against the previous close (e.g. a hovered minute). */
    function changePctOf(price, preClose) {
      const value = Number(price)
      const base = Number(preClose)
      if (!Number.isFinite(value) || !Number.isFinite(base) || base <= 0) return undefined
      return (value / base - 1) * 100
    }

    /** Float market cap in yuan → `27.62亿` / `5320万`; missing → em dash. */
    function capText(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—'
      if (value >= 1e8) return `${(value / 1e8).toFixed(2)}亿`
      if (value >= 1e4) return `${(value / 1e4).toFixed(0)}万`
      return String(Math.round(value))
    }
    const pctText = (value) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      return (value >= 0 ? '+' : '') + value.toFixed(2) + '%'
    }
    const pctClass = (value) => (typeof value !== 'number' ? 'flat' : value > 0 ? 'up' : value < 0 ? 'down' : 'flat')
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
    const clockOf = (value) => {
      const at = new Date(typeof value === 'number' ? value : Date.now())
      if (Number.isNaN(at.getTime())) return '—'
      return [at.getHours(), at.getMinutes(), at.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')
    }
    const isPromoted = (row) => row.state === 'promoted' || row.state === 'sealed'

    /** Theme tags of one row: related plates first, industry as the fallback. */
    function themeTagsOf(row) {
      const tags = []
      for (const plate of row.plates ?? []) {
        const tag = String(plate ?? '').trim()
        if (tag !== '' && tag !== '其他' && !tags.includes(tag)) tags.push(tag)
      }
      if (tags.length === 0) {
        const industry = String(row.industry ?? '').trim()
        if (industry !== '' && industry !== '其他') tags.push(industry)
      }
      return tags
    }

    /** Theme heat for one tab: only stocks that are limit-up today are counted. */
    function themeStatsOf(rows) {
      const map = new Map()
      for (const row of rows) {
        if (!isPromoted(row)) continue
        for (const tag of themeTagsOf(row)) {
          const entry = map.get(tag) ?? { tag, count: 0, stocks: [] }
          entry.count += 1
          if (entry.stocks.length < 12) entry.stocks.push(row.name)
          map.set(tag, entry)
        }
      }
      return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'))
    }

    /** Does a row belong to the active theme filter / text query? */
    function themeMatchesRow(row, filter, query) {
      if (filter !== undefined && !themeTagsOf(row).includes(filter)) return false
      if (query !== '') {
        const haystack = [row.name, row.industry, row.reason, ...(row.plates ?? [])].join(' ').toLowerCase()
        if (!haystack.includes(query.toLowerCase())) return false
      }
      return true
    }

    // -----------------------------------------------------------------------
    // Trigger
    // -----------------------------------------------------------------------

    /** Eye / crossed-eye icon for the trigger's hide-show toggle. */
    function EyeIcon({ off }) {
      const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', 'aria-hidden': true, ...stroke },
        off
          ? [
            h('path', { key: 'slash', d: 'M3 3l18 18' }),
            h('path', { key: 'top', d: 'M10.6 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3.2 4.1' }),
            h('path', { key: 'bottom', d: 'M6.6 6.7C3.7 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1' }),
            h('path', { key: 'arc', d: 'M9.9 9.9a3 3 0 0 0 4.2 4.2' }),
          ]
          : [
            h('path', { key: 'outline', d: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z' }),
            h('circle', { key: 'pupil', cx: 12, cy: 12, r: 3 }),
          ])
    }

    function HeaderTrigger(props) {
      const t = props.t
      const snapshot = React.useSyncExternalStore(subscribeUi, snapshotUi)
      const dataSnapshot = React.useSyncExternalStore(subscribeData, snapshotData)
      const pin = React.useSyncExternalStore(subscribePin, snapshotPin)
      const hidden = React.useSyncExternalStore(subscribeTriggerHidden, snapshotTriggerHidden)
      const buttonRef = React.useRef(null)
      const sessionId = props.sessionId
      const isOpen = snapshot.open && snapshot.sessionId === sessionId
      const stats = dataSnapshot.ladder?.stats
      // Collapsed only: the open panel already shows the watchlist with quotes.
      const pinned = !isOpen && pin.entry !== undefined ? pin.entry : undefined
      const pinName = pinned !== undefined ? (pinned.name || pin.quote?.name || pinned.code) : ''
      const pinPrice = priceTextOf(pin.quote?.price, pin.entry?.kind)
      const pinPct = pctText(pin.quote?.pct)

      React.useEffect(() => {
        // While hidden there is no button to label; fetch stats once shown.
        if (hidden || dataState.ladder !== undefined) return
        void loadLadder(false, true)
      }, [hidden])

      React.useEffect(() => {
        // No live quote polling for a hidden trigger (and none needed while the panel is open).
        if (hidden || isOpen || pin.entry === undefined) return undefined
        return startPinPolling()
      }, [hidden, isOpen, pin.entry])

      const toggleLabel = tx(t, hidden ? 'trigger.show' : 'trigger.hide')
      return h('span', { className: `dsh-zt-trigger-wrap${hidden ? ' is-hidden' : ''}` },
        hidden
          ? null
          : h('button', {
            ref: buttonRef,
            type: 'button',
            className: `dsh-zt-trigger${isOpen ? ' is-open' : ''}`,
            title: tx(t, 'trigger.aria'),
            'aria-haspopup': 'dialog',
            'aria-expanded': isOpen,
            onClick: () => {
              if (isOpen) {
                closePanel()
                return
              }
              const rect = buttonRef.current !== null ? buttonRef.current.getBoundingClientRect() : undefined
              openPanel(sessionId, rect)
            },
          },
          h(FlameIcon),
          h('span', { className: 'dsh-zt-trigger__label' }, tx(t, 'trigger')),
          pinned !== undefined
            ? h('span', {
              className: 'dsh-zt-trigger__pin',
              title: `${pinName} ${pinned.code} · ${pinPrice} ${pinPct}${pin.marketOpen === false ? ` · ${tx(t, 'market.closed')}` : ''}`,
            },
            h('span', { className: 'dsh-zt-trigger__pin-name' }, pinName),
            h('span', { className: 'dsh-zt-trigger__pin-price num' }, pinPrice),
            h('span', { className: `dsh-zt-trigger__pin-pct num is-${pctClass(pin.quote?.pct)}` }, pinPct))
            : stats !== undefined ? h('span', { className: 'dsh-zt-trigger__badge num' }, tx(t, 'badge.max', { n: stats.maxBoard })) : null,
          h('span', { className: 'dsh-zt-trigger__chev' },
            h('svg', { width: 10, height: 10, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
              h('path', { d: 'm6 9 6 6 6-6' })))),
        h('button', {
          type: 'button',
          className: `dsh-zt-trigger__toggle${hidden ? ' is-restore' : ''}`,
          title: toggleLabel,
          'aria-label': toggleLabel,
          'data-state': hidden ? 'hidden' : 'shown',
          onClick: (event) => {
            if (event !== null && event !== undefined && typeof event.stopPropagation === 'function') event.stopPropagation()
            if (hidden) {
              setTriggerHidden(false)
              return
            }
            setTriggerHidden(true)
            closePanel()
          },
        }, h(EyeIcon, { off: !hidden })))
    }

    // -----------------------------------------------------------------------
    // Panel host
    // -----------------------------------------------------------------------

    function PanelHost(props) {
      const snapshot = React.useSyncExternalStore(subscribeUi, snapshotUi)
      const sessionId = props.sessionId

      React.useEffect(() => () => {
        if (uiState.open && uiState.sessionId === sessionId) closePanel()
      }, [sessionId])

      if (!snapshot.open || snapshot.sessionId !== sessionId) return null
      if (typeof document === 'undefined') return null
      return ReactDOM.createPortal(
        h(LadderPanel, { t: props.t, anchor: snapshot.anchor }),
        document.body,
      )
    }

    // -----------------------------------------------------------------------
    // Panel
    // -----------------------------------------------------------------------

    /**
     * Whether a document-level mousedown lands outside the panel and its hover
     * float. A React mousedown handler may re-render and detach `event.target`
     * before this native listener runs (starting an intraday chart drag swaps
     * the inline SVG), which makes `root.contains(target)` false even though
     * the press began inside the panel. `composedPath()` still lists the
     * original ancestors, so the press is recognised as inside. Pure: tested.
     */
    function isOutsidePanelDown(event, root) {
      if (root === null || root === undefined || event === null || event === undefined) return false
      const target = event.target
      if (typeof root.contains === 'function' && root.contains(target)) return false
      const path = typeof event.composedPath === 'function' ? event.composedPath() : []
      if (Array.isArray(path)) {
        if (path.includes(root)) return false
        if (path.some((node) => node !== null && typeof node === 'object'
          && typeof node.closest === 'function' && node.closest('.dsh-zt-float') !== null)) return false
      }
      if (target !== null && typeof target === 'object'
        && typeof target.closest === 'function' && target.closest('.dsh-zt-float') !== null) return false
      return true
    }

    function LadderPanel(props) {
      const t = props.t
      const dataSnapshot = React.useSyncExternalStore(subscribeData, snapshotData)
      const pin = React.useSyncExternalStore(subscribePin, snapshotPin)
      const ladder = dataSnapshot.ladder
      const [tab, setTab] = React.useState(readStoredTab)
      const [sort, setSort] = React.useState('fbt')
      const [dir, setDir] = React.useState(-1)
      const [auto, setAuto] = React.useState(true)
      const [hover, setHover] = React.useState(undefined)
      const [themeFilter, setThemeFilter] = React.useState(undefined)
      const [themeQuery, setThemeQuery] = React.useState('')
      const [watch, setWatch] = React.useState(readWatchlist)
      const [groups, setGroups] = React.useState(readWatchGroups)
      const [activeGroup, setActiveGroup] = React.useState(readStoredActiveGroup)
      const [watchSorts, setWatchSorts] = React.useState(readStoredWatchSorts)
      const [syncState, setSyncState] = React.useState({ status: 'idle' })
      const [watchQuotes, setWatchQuotes] = React.useState({})
      const [watchQuery, setWatchQuery] = React.useState('')
      const [watchResults, setWatchResults] = React.useState([])
      const [watchNotice, setWatchNotice] = React.useState(undefined)
      const [sprintRows, setSprintRows] = React.useState([])
      const [sprintGap, setSprintGap] = React.useState(4)
      const [sprintError, setSprintError] = React.useState(undefined)
      const [limitDownRows, setLimitDownRows] = React.useState([])
      const [limitDownStats, setLimitDownStats] = React.useState({ sealed: 0, opened: 0, total: 0 })
      const [limitDownError, setLimitDownError] = React.useState(undefined)
      const hoverTimer = React.useRef(0)
      // True while the intraday chart is being dragged: row hover previews must
      // not replace or close the float until the drag ends.
      const timelineDragRef = React.useRef(false)
      const failures = React.useRef(0)
      const panelRef = React.useRef(null)
      const syncInflight = React.useRef(false)
      const groupsRef = React.useRef(groups)
      groupsRef.current = groups
      const autoSec = ladder?.autoRefreshSec ?? 3
      const marketOpen = ladder?.marketOpen === true

      React.useEffect(() => {
        void loadLadder(false, ladder !== undefined)
      }, [])

      React.useEffect(() => {
        if (!marketOpen || !auto || !(autoSec > 0)) return undefined
        const timer = setInterval(() => {
          if (document.visibilityState !== 'visible') return
          void loadLadder(false, true).then((next) => {
            if (next.error !== undefined) {
              failures.current += 1
              if (failures.current >= 3) setAuto(false)
            } else {
              failures.current = 0
            }
          })
        }, Math.max(1, autoSec) * 1000)
        return () => clearInterval(timer)
      }, [auto, autoSec, marketOpen])

      React.useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') closePanel() }
        const onDown = (event) => {
          if (isOutsidePanelDown(event, panelRef.current)) closePanel()
        }
        document.addEventListener('keydown', onKey)
        document.addEventListener('mousedown', onDown)
        return () => {
          document.removeEventListener('keydown', onKey)
          document.removeEventListener('mousedown', onDown)
        }
      }, [])

      React.useEffect(() => () => window.clearTimeout(hoverTimer.current), [])

      React.useEffect(() => {
        storeWatchlist(watch)
        syncPinnedEntry(watch)
      }, [watch])

      React.useEffect(() => { storeWatchGroups(groups) }, [groups])
      React.useEffect(() => { storeActiveGroup(activeGroup) }, [activeGroup])
      React.useEffect(() => { storeWatchSorts(watchSorts) }, [watchSorts])
      React.useEffect(() => {
        if (!groups.some((group) => group.id === activeGroup)) setActiveGroup(DEFAULT_GROUP_ID)
      }, [groups, activeGroup])
      React.useEffect(() => {
        const ids = new Set(groups.map((group) => group.id))
        setWatch((current) => {
          const next = current.filter((entry) => ids.has(entry.group))
          return next.length === current.length ? current : next
        })
        setWatchSorts((current) => {
          const keys = Object.keys(current)
          if (keys.every((key) => ids.has(key))) return current
          const next = {}
          for (const key of keys) if (ids.has(key)) next[key] = current[key]
          return next
        })
      }, [groups])

      /**
       * Pull the remote picker watchlist into the synced group: remote-sourced
       * rows mirror the remote list, rows added by hand in that group stay.
       */
      async function syncRemoteWatchlist(groupId) {
        if (groupsRef.current.find((group) => group.id === groupId)?.source !== 'remote') return
        if (syncInflight.current) return
        syncInflight.current = true
        setSyncState({ status: 'syncing' })
        try {
          const result = await fetchRemoteWatchlist()
          if (result?.ok !== true || !Array.isArray(result.items)) throw new Error('watch-source')
          if (!groupsRef.current.some((group) => group.id === groupId)) return
          const incoming = []
          const seen = new Set()
          for (const item of result.items) {
            const code = String(item?.code ?? '')
            const secid = String(item?.secid ?? '')
            if (!/^\d{6}$/.test(code) || !/^\d\.\d{6}$/.test(secid) || secid.slice(2) !== code || seen.has(secid)) continue
            seen.add(secid)
            incoming.push({
              code,
              name: typeof item?.name === 'string' ? item.name : '',
              secid,
              kind: (item?.kind === 'index' || item?.kind === 'stock' || item?.kind === 'fund') ? item.kind : kindFromSecid(secid),
              group: groupId,
              source: 'remote',
            })
          }
          setWatch((current) => {
            const manual = current.filter((entry) => !(entry.group === groupId && entry.source === 'remote'))
            const manualInGroup = new Set(manual.filter((entry) => entry.group === groupId).map((entry) => entry.secid))
            return [...incoming.filter((entry) => !manualInGroup.has(entry.secid)), ...manual]
          })
          const at = Date.now()
          setGroups((current) => current.map((group) => (group.id === groupId ? { ...group, syncedAt: at } : group)))
          setSyncState({ status: 'ok', at })
        } catch (error) {
          setSyncState({ status: 'error', reason: error?.code === 'routes-missing' ? 'restart' : 'failed' })
        } finally {
          syncInflight.current = false
        }
      }

      // First run fills the remote group even before the 自选 tab is opened, so
      // N already carries the remote stocks; afterwards a stale remote group is
      // refreshed when the 自选 tab is shown (or via its 同步 button).
      React.useEffect(() => {
        const remote = groups.find((group) => group.source === 'remote')
        if (remote === undefined) return
        if (typeof remote.syncedAt !== 'number') {
          void syncRemoteWatchlist(remote.id)
        } else if (tab === 'watch' && Date.now() - remote.syncedAt > WATCH_SYNC_STALE_MS) {
          void syncRemoteWatchlist(remote.id)
        }
      }, [tab, activeGroup])

      React.useEffect(() => {
        if (tab !== 'watch') {
          setWatchResults([])
          return undefined
        }
        const query = watchQuery.trim()
        if (query === '') {
          setWatchResults([])
          return undefined
        }
        let cancelled = false
        const timer = window.setTimeout(async () => {
          try {
            const result = await post('search', { query })
            if (cancelled || result?.ok !== true) return
            setWatchResults((result.results ?? []).filter((item) => !watch.some((entry) => entry.group === activeGroup && entry.secid === item.secid)))
          } catch {
            if (!cancelled) setWatchResults([])
          }
        }, 220)
        return () => {
          cancelled = true
          window.clearTimeout(timer)
        }
      }, [tab, watch, watchQuery, activeGroup])

      React.useEffect(() => {
        if (tab !== 'watch' || watch.length === 0) {
          setWatchQuotes({})
          return undefined
        }
        let cancelled = false
        const load = async () => {
          try {
            const result = await post('watch', {
              secids: watch.map((entry) => entry.secid),
              // Only stocks carry themes/reasons; index- and fund-only lists skip the fan-out.
              withReason: watch.some((entry) => entry.kind !== 'index' && entry.kind !== 'fund'),
            })
            if (cancelled || result?.ok !== true) return
            const next = {}
            for (const quote of result.quotes ?? []) next[quote.secid] = quote
            setWatchQuotes(next)
            // Keep the header trigger's pinned quote fresh for when the panel closes.
            const entry = pinState.entry
            if (entry !== undefined) {
              setPin({
                quote: next[entry.secid],
                marketOpen: typeof result.marketOpen === 'boolean' ? result.marketOpen : pinState.marketOpen,
              })
            }
          } catch {
            // Keep the previous quotes; the next tick retries.
          }
        }
        void load()
        const timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') void load()
        }, WATCH_REFRESH_MS)
        return () => {
          cancelled = true
          window.clearInterval(timer)
        }
      }, [tab, watch])

      React.useEffect(() => {
        setWatch((current) => {
          let changed = false
          const next = current.map((entry) => {
            const quote = watchQuotes[entry.secid]
            const name = entry.name === '' && typeof quote?.name === 'string' && quote.name !== '' ? quote.name : entry.name
            // A direct code add cannot know the kind; the Host classifies it.
            const kind = (quote?.kind === 'index' || quote?.kind === 'stock' || quote?.kind === 'fund') ? quote.kind : entry.kind
            if (name === entry.name && kind === entry.kind) return entry
            changed = true
            return { ...entry, name, kind }
          })
          return changed ? next : current
        })
      }, [watchQuotes])

      const loadSprint = React.useCallback(async () => {
        try {
          const result = await post('sprint', {})
          if (result?.ok === true) {
            setSprintRows(Array.isArray(result.rows) ? result.rows : [])
            setSprintGap(Number(result.gapPct) > 0 ? Number(result.gapPct) : 4)
            setSprintError(undefined)
          } else {
            setSprintError(result?.error ?? 'sprint')
          }
        } catch {
          setSprintError('network')
        }
      }, [])

      React.useEffect(() => {
        void loadSprint()
      }, [loadSprint])

      React.useEffect(() => {
        if (tab !== 'sprint') return undefined
        void loadSprint()
        const timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') void loadSprint()
        }, 3000)
        return () => window.clearInterval(timer)
      }, [tab, loadSprint])

      const loadLimitDown = React.useCallback(async () => {
        try {
          const result = await post('limitdown', {})
          if (result?.ok === true) {
            setLimitDownRows(Array.isArray(result.rows) ? result.rows : [])
            setLimitDownStats(result.stats ?? { sealed: 0, opened: 0, total: 0 })
            setLimitDownError(undefined)
          } else {
            setLimitDownError(result?.error ?? 'limitdown')
          }
        } catch {
          setLimitDownError('network')
        }
      }, [])

      React.useEffect(() => {
        void loadLimitDown()
      }, [loadLimitDown])

      React.useEffect(() => {
        if (tab !== 'limitdown') return undefined
        void loadLimitDown()
        const timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') void loadLimitDown()
        }, 3000)
        return () => window.clearInterval(timer)
      }, [tab, loadLimitDown])

      const position = React.useMemo(() => {
        const anchor = props.anchor
        const viewport = window.innerWidth
        const width = Math.max(420, Math.min(PANEL_WIDTH, viewport - 32))
        const preferredLeft = anchor !== undefined ? anchor.right - width : viewport - width - 16
        const left = Math.min(Math.max(8, preferredLeft), Math.max(8, viewport - width - 8))
        const top = anchor !== undefined ? anchor.bottom + 8 : 58
        const height = Math.max(240, Math.min(PANEL_HEIGHT, window.innerHeight - top - 16))
        return { left, top, width, height }
      }, [props.anchor])

      const tabs = ladder?.tabs ?? []
      const activeTab = tabs.find((item) => item.key === tab) ?? tabs[0]
      const rows = React.useMemo(() => {
        if (ladder === undefined) return []
        // The Host dedupes its pools, but a stale Host (before a restart) or a
        // transient upstream repeat must never render the same stock twice.
        const seen = new Set()
        const list = []
        for (const row of ladder.rows) {
          if (row.tab !== tab) continue
          const key = row.secid ?? row.code
          if (seen.has(key)) continue
          seen.add(key)
          list.push(row)
        }
        return sortRows(list, sort, dir)
      }, [ladder, tab, sort, dir])
      const showThemeStats = tab === 'b1' || tab === 'b2' || tab === 'b3'
      const themeStats = React.useMemo(() => (showThemeStats ? themeStatsOf(rows) : []), [rows, showThemeStats])
      const themeTotal = React.useMemo(() => rows.filter(isPromoted).length, [rows])
      const visibleRows = React.useMemo(() => {
        if (!showThemeStats) return rows
        return rows.filter((row) => themeMatchesRow(row, themeFilter, themeQuery))
      }, [rows, showThemeStats, themeFilter, themeQuery])
      const filtering = showThemeStats && (themeFilter !== undefined || themeQuery !== '')
      const matchedLimitUp = filtering ? visibleRows.filter(isPromoted).length : 0
      const clearThemeFilter = () => {
        setThemeFilter(undefined)
        setThemeQuery('')
      }
      const selectTheme = (tag) => {
        setThemeQuery('')
        setThemeFilter((current) => (current === tag ? undefined : tag))
      }
      const queryTheme = (value) => {
        setThemeFilter(undefined)
        setThemeQuery(value)
      }
      const displayTabs = [
        ...tabs,
        { key: 'limitdown', count: limitDownRows.length },
        { key: 'sprint', count: sprintRows.length },
        { key: 'watch', count: watch.length },
      ]

      function addWatch(item) {
        const code = String(item?.code ?? '')
        if (!/^\d{6}$/.test(code)) return
        const name = typeof item?.name === 'string' ? item.name : ''
        const secid = typeof item?.secid === 'string' && /^\d\.\d{6}$/.test(item.secid)
          ? item.secid
          : secidForCode(code)
        if (secid.slice(2) !== code) return
        // The Host classifies search results; a direct code add is classified locally.
        const kind = (item?.kind === 'index' || item?.kind === 'stock' || item?.kind === 'fund') ? item.kind : kindFromSecid(secid)
        // One stock can sit in several groups; only the active group is deduped.
        setWatch((current) => (current.some((entry) => entry.group === activeGroup && entry.secid === secid)
          ? current
          : [...current, { code, name, secid, kind, group: activeGroup }]))
        setWatchQuery('')
        setWatchResults([])
        setWatchNotice(undefined)
      }
      function removeWatch(secid) {
        setWatch((current) => current.filter((entry) => !(entry.group === activeGroup && entry.secid === secid)))
      }
      /** Create a custom group and switch to it; false on invalid/duplicate name. */
      function createGroup(rawName) {
        const name = cleanWatchGroupName(rawName)
        if (name === '' || groups.length >= MAX_WATCH_GROUPS) return false
        if (groups.some((group) => group.name.toLowerCase() === name.toLowerCase())) return false
        let id
        do {
          id = `g${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`
        } while (groups.some((group) => group.id === id))
        setGroups((current) => [...current, { id, name }])
        setActiveGroup(id)
        return true
      }
      function renameGroup(id, rawName) {
        const name = cleanWatchGroupName(rawName)
        if (name === '') return false
        const target = groups.find((group) => group.id === id)
        if (target === undefined || target.builtin === true) return false
        if (groups.some((group) => group.id !== id && group.name.toLowerCase() === name.toLowerCase())) return false
        setGroups((current) => current.map((group) => (group.id === id ? { ...group, name } : group)))
        return true
      }
      function deleteGroup(id) {
        const target = groups.find((group) => group.id === id)
        if (target === undefined || target.builtin === true) return
        setGroups((current) => current.filter((group) => group.id !== id))
        setWatch((current) => current.filter((entry) => entry.group !== id))
        // Each group owns its sort direction; drop it together with the group.
        setWatchSorts((current) => {
          if (!(id in current)) return current
          const next = { ...current }
          delete next[id]
          return next
        })
        setActiveGroup((current) => (current === id ? DEFAULT_GROUP_ID : current))
        setSyncState({ status: 'idle' })
      }
      /** Header click: first sorts descending, then toggles ascending/descending for this group only. */
      function toggleWatchSort() {
        setWatchSorts((current) => {
          const direction = current[activeGroup]
          return { ...current, [activeGroup]: direction === 'desc' ? 'asc' : 'desc' }
        })
      }
      /** Pin / unpin one watchlist entry; the pin survives in storage. */
      function togglePin(entry) {
        const active = document.activeElement
        window.clearTimeout(hoverTimer.current)
        setHover(undefined)
        togglePinned(entry, watchQuotes[entry.secid])
        // Reordering moves the row's DOM node, which drops keyboard focus.
        if (active instanceof HTMLElement && active.classList.contains('dsh-zt-watch__pin')) {
          window.requestAnimationFrame(() => { if (document.contains(active)) active.focus() })
        }
      }
      async function submitWatchQuery() {
        const query = watchQuery.trim()
        if (query === '') return
        // An explicit symbol (`1.000001`, `sh000001`) is unambiguous.
        const explicit = secidFromInput(query)
        if (explicit !== undefined) {
          addWatch({ code: explicit.slice(2), secid: explicit })
          return
        }
        let candidates = watchResults
        const bareCode = /^\d{6}$/.test(query)
        // A bare code can match a stock and an index with the same digits
        // (`000001` is 平安银行 and 上证指数), so resolve it through the Host
        // before adding anything; text queries reuse the debounced suggestions.
        if (bareCode || candidates.length === 0) {
          try {
            const result = await post('search', { query })
            if (result?.ok === true) candidates = result.results ?? []
          } catch {
            // Keep the suggestions already loaded.
          }
        }
        candidates = candidates.filter((item) => !watch.some((entry) => entry.group === activeGroup && entry.secid === item.secid))
        if (bareCode) {
          const exact = candidates.filter((item) => item.code === query)
          if (exact.length > 1) {
            setWatchResults(candidates)
            setWatchNotice({ kind: 'ambiguous', code: query })
            return
          }
          const pick = exact[0] ?? candidates[0]
          if (pick !== undefined) addWatch(pick)
          else addWatch({ code: query })
          return
        }
        const first = candidates[0]
        if (first !== undefined) addWatch(first)
        else setWatchNotice({ kind: 'none' })
      }

      if (ladder === undefined) {
        return ReactDOM.createPortal(
          h(PanelShell, { t, position, onClose: closePanel }, h(Status, { t, error: dataSnapshot.error })),
          document.body,
        )
      }

      const marketLabel = tx(t, `market.${ladder.marketStatus ?? 'closed'}`)
      const previousHint = ladder.previousSession === true
        ? tx(t, ladder.marketOpen === true
          ? 'previous.openHint'
          : (ladder.marketStatus === 'preopen' ? 'previous.preopenHint' : 'previous.closedHint'), {
          today: dashDate(ladder.todayDate),
          date: dashDate(ladder.tradeDate),
        })
        : null

      const watchView = h(WatchView, {
        t,
        watch,
        quotes: watchQuotes,
        pinned: pin.entry?.secid,
        // Badge a reason only when it is not from the wall-clock day: before the
        // auction (and on holidays) `tradeDate` is the previous session, which
        // must still show its date next to the header's 上一交易日 marker.
        today: dashDate(ladder.todayDate),
        query: watchQuery,
        results: watchResults,
        notice: watchNotice,
        groups,
        activeGroup,
        sortDir: watchSorts[activeGroup],
        syncState,
        onQuery: (value) => { setWatchQuery(value); setWatchNotice(undefined) },
        onAdd: addWatch,
        onRemove: removeWatch,
        onTogglePin: togglePin,
        onSubmit: submitWatchQuery,
        onHover: onWatchHover,
        onLeave: onRowLeave,
        onSelectGroup: (id) => {
          if (id === activeGroup || !groups.some((group) => group.id === id)) return
          setActiveGroup(id)
          setWatchQuery('')
          setWatchResults([])
          setWatchNotice(undefined)
        },
        onCreateGroup: createGroup,
        onRenameGroup: renameGroup,
        onDeleteGroup: deleteGroup,
        onToggleSort: toggleWatchSort,
        onSync: () => { void syncRemoteWatchlist(activeGroup) },
      })

      const limitDownView = h(LimitDownView, {
        t,
        rows: limitDownRows,
        stats: limitDownStats,
        error: limitDownError,
        onHover: onLimitDownHover,
        onLeave: onRowLeave,
      })

      return ReactDOM.createPortal(
        h(PanelShell, { t, position, onClose: closePanel, panelRef },
          h(PanelHead, { t, ladder, marketLabel, stats: ladder.stats, onClose: closePanel }),
          previousHint === null ? null : h('div', { className: 'dsh-zt-prevnotice' }, previousHint),
          h(TabBar, { t, tabs: displayTabs, active: tab, onSelect: (key) => { setTab(key); storeTab(key); setHover(undefined); clearThemeFilter() } }),
          tab === 'watch'
            ? watchView
            : tab === 'sprint'
              ? h(SprintView, {
                t,
                rows: sprintRows,
                error: sprintError,
                gap: sprintGap,
                onHover: onSprintHover,
                onLeave: onRowLeave,
              })
              : tab === 'limitdown'
                ? limitDownView
                : h(React.Fragment, null,
              showThemeStats
                ? h(ThemeStats, {
                  t,
                  stats: themeStats,
                  active: themeFilter,
                  query: themeQuery,
                  total: themeTotal,
                  onSelect: selectTheme,
                  onQuery: queryTheme,
                  onClear: clearThemeFilter,
                })
                : null,
              filtering
                ? h('div', { className: 'dsh-zt-themefilter' },
                  h('span', null, themeFilter !== undefined
                    ? tx(t, 'theme.filter', { tag: themeFilter, count: matchedLimitUp })
                    : tx(t, 'theme.searchResult', { query: themeQuery, count: matchedLimitUp })),
                  h('span', { className: 'dsh-zt-themefilter__cand' }, tx(t, 'theme.total', { count: visibleRows.length })),
                  h('button', { type: 'button', className: 'dsh-zt-themefilter__clear', onClick: clearThemeFilter }, tx(t, 'theme.clear')))
                : null,
              h(Toolbar, {
                t,
                tab: activeTab,
                sort,
                dir,
                auto,
                autoSec,
                marketOpen,
                filtering,
                visibleCount: visibleRows.length,
                totalCount: rows.length,
                loading: dataSnapshot.loading,
                onSortPct: () => {
                  if (sort === 'pct') setDir(dir === -1 ? 1 : -1)
                  else { setSort('pct'); setDir(-1) }
                },
                onSortFbt: () => { setSort('fbt'); setDir(-1) },
                onRefresh: () => { failures.current = 0; void loadLadder(true, false) },
                onToggleAuto: () => setAuto((value) => !value),
              }),
              dataSnapshot.error !== undefined
                ? h('div', { className: 'dsh-zt-notice' },
                  h('span', null, tx(t, 'error')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-zt-notice__retry',
                    onClick: () => { failures.current = 0; void loadLadder(true, false) },
                  }, tx(t, 'retry')))
                : null,
              h('div', {
                className: 'dsh-zt-body',
                onMouseOver: onRowHover,
                onMouseLeave: onRowLeave,
              },
              h('div', { className: 'dsh-zt-grid dsh-zt-thead' },
                h('span', null, tx(t, 'col.name')),
                h('span', { className: 'r' }, tx(t, 'col.price')),
                h('span', { className: 'r' }, tx(t, 'col.pct')),
                h('span', null, tx(t, 'col.board')),
                h('span', { className: 'r' }, tx(t, 'col.cap')),
                h('span', null, tx(t, 'col.reason')),
                h('span', null, tx(t, 'col.fbt')),
                h('span', { className: 'r' }, tx(t, 'col.fund'))),
              visibleRows.length === 0
                ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'theme.noMatch'))
                : h('div', { className: 'dsh-zt-rows', dangerouslySetInnerHTML: { __html: rowsHtml(visibleRows, t, tab) } }))),
          h('footer', { className: 'dsh-zt-foot' },
            h('span', { className: 'dsh-zt-foot__dot' }),
            h('span', { className: 'dsh-zt-foot__text' }, `${tx(t, 'foot.sources')} · ${ladder.tradeDate} ${marketLabel}`)),
          hover !== undefined
            ? h(TimelineFloat, {
              t,
              row: hover.row,
              rect: hover.rect,
              onLeave: () => setHover(undefined),
              onDragChange: (active) => { timelineDragRef.current = active },
            })
            : null),
        document.body,
      )

      /** Hover intent, then hand the row to the floating card. */
      function onRowHover(event) {
        if (timelineDragRef.current) return
        const rowEl = event.target instanceof Element ? event.target.closest('.dsh-zt-row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const row = ladder.rows.find((item) => item.code === code && item.tab === tab)
          if (row !== undefined && !timelineDragRef.current) setHover({ row, rect })
        }, HOVER_DELAY_MS)
      }

      function onRowLeave(event) {
        if (timelineDragRef.current) return
        window.clearTimeout(hoverTimer.current)
        const next = event.relatedTarget
        if (next instanceof Element && next.closest('.dsh-zt-float') !== null) return
        setHover(undefined)
      }

      /** Hover intent for the sprint table; its rows are not part of ladder.rows. */
      function onSprintHover(event) {
        if (timelineDragRef.current) return
        const rowEl = event.target instanceof Element ? event.target.closest('.dsh-zt-sprint__row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const row = sprintRows.find((item) => item.code === code)
          if (row !== undefined && !timelineDragRef.current) setHover({ row, rect })
        }, HOVER_DELAY_MS)
      }

      /** Hover intent for the limit-down pool. */
      function onLimitDownHover(event) {
        if (timelineDragRef.current) return
        const rowEl = event.target instanceof Element ? event.target.closest('.dsh-zt-limitdown__row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const row = limitDownRows.find((item) => item.code === code)
          if (row !== undefined && !timelineDragRef.current) setHover({ row, rect })
        }, HOVER_DELAY_MS)
      }

      /** Hover intent for the self-maintained watchlist; build a row from the quote. */
      function onWatchHover(event) {
        if (timelineDragRef.current) return
        const target = event.target
        if (target instanceof Element && target.closest('.dsh-zt-watch__remove, .dsh-zt-watch__pin') !== null) {
          // The row is about to be acted on: never let the card sit next to the buttons.
          window.clearTimeout(hoverTimer.current)
          setHover(undefined)
          return
        }
        const rowEl = target instanceof Element ? target.closest('.dsh-zt-watch__row') : null
        if (rowEl === null) return
        const secid = rowEl.getAttribute('data-secid')
        if (secid === null) return
        if (hover !== undefined && hover.row.secid === secid) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const entry = watch.find((item) => item.secid === secid)
          if (entry === undefined || timelineDragRef.current) return
          const quote = watchQuotes[secid]
          setHover({
            row: {
              code: entry.code,
              name: entry.name || quote?.name || entry.code,
              secid: entry.secid,
              kind: entry.kind,
              state: 'watch',
              price: typeof quote?.price === 'number' ? quote.price : undefined,
              pct: typeof quote?.pct === 'number' ? quote.pct : undefined,
            },
            rect,
          })
        }, HOVER_DELAY_MS)
      }
    }

    /** Theme heat strip above the table for the first three tabs. */
    function ThemeStats({ t, stats, active, query, total, onSelect, onQuery, onClear }) {
      const visible = query === ''
        ? stats
        : stats.filter((item) => item.tag.toLowerCase().includes(query.toLowerCase()))
      return h('div', { className: 'dsh-zt-themes' },
        h('span', { className: 'dsh-zt-themes__label' }, tx(t, 'theme.title')),
        h('div', { className: 'dsh-zt-themes__chips' },
          h('button', {
            type: 'button',
            className: `dsh-zt-theme${active === undefined && query === '' ? ' is-active' : ''}`,
            onClick: onClear,
          }, h('span', null, tx(t, 'theme.all')), h('b', null, String(total))),
          visible.map((item) => h('button', {
            key: item.tag,
            type: 'button',
            className: `dsh-zt-theme${active === item.tag ? ' is-active' : ''}`,
            title: item.stocks.join('、'),
            onClick: () => onSelect(item.tag),
          }, h('span', null, item.tag), h('b', null, String(item.count)))),
          visible.length === 0
            ? h('span', { className: 'dsh-zt-themes__empty' }, query === '' ? tx(t, 'theme.empty') : tx(t, 'theme.noMatch'))
            : null),
        h('input', {
          className: 'dsh-zt-themes__search',
          value: query,
          placeholder: tx(t, 'theme.search'),
          'aria-label': tx(t, 'theme.search'),
          onChange: (event) => onQuery(event.target.value),
        }))
    }

    /** Self-maintained watchlist tab: custom groups, per-group change sort, remote sync. */
    function WatchView({
      t, watch, quotes, pinned, today, query, results, notice,
      groups, activeGroup, sortDir, syncState,
      onQuery, onAdd, onRemove, onTogglePin, onSubmit, onHover, onLeave,
      onSelectGroup, onCreateGroup, onRenameGroup, onDeleteGroup, onToggleSort, onSync,
    }) {
      const [editing, setEditing] = React.useState(undefined)
      const [groupError, setGroupError] = React.useState('')
      const active = groups.find((group) => group.id === activeGroup) ?? groups[0]
      const groupEntries = watch.filter((entry) => entry.group === activeGroup)
      // Entries are identified by secid: `000001` is both 平安银行 and 上证指数.
      // `sortDir` belongs to the active group only (undefined = natural order).
      const ordered = orderWatchEntries(groupEntries, quotes, pinned, sortDir)
      const counts = {}
      for (const entry of watch) counts[entry.group] = (counts[entry.group] ?? 0) + 1
      const syncing = syncState?.status === 'syncing'
      const syncLabel = syncing
        ? tx(t, 'watch.syncing')
        : syncState?.status === 'error'
          ? tx(t, syncState.reason === 'restart' ? 'watch.syncNeedRestart' : 'watch.syncFailed')
          : typeof active?.syncedAt === 'number'
            ? tx(t, 'watch.synced', { time: clockText(active.syncedAt) })
            : tx(t, 'watch.syncNever')
      const beginEdit = (next) => { setGroupError(''); setEditing(next) }
      const cancelEdit = () => { setGroupError(''); setEditing(undefined) }
      const submitEdit = () => {
        if (editing === undefined) return
        const ok = editing.mode === 'create'
          ? onCreateGroup(editing.value)
          : onRenameGroup(editing.id, editing.value)
        if (ok === false) {
          setGroupError('watch.groupInvalid')
          return
        }
        setGroupError('')
        setEditing(undefined)
      }
      const editInput = (next) => h('input', {
        className: 'dsh-zt-watch__group-input',
        value: editing.value,
        placeholder: tx(t, 'watch.groupNamePh'),
        'aria-label': tx(t, 'watch.groupNamePh'),
        onChange: (event) => setEditing(next(event.target.value)),
        onKeyDown: (event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            submitEdit()
          } else if (event.key === 'Escape') {
            event.stopPropagation()
            cancelEdit()
          }
        },
      })
      return h('div', {
        className: 'dsh-zt-watch',
        onMouseOver: onHover,
        onMouseLeave: onLeave,
      },
        h('div', { className: 'dsh-zt-watch__groups', role: 'tablist', 'aria-label': tx(t, 'watch.groupsAria') },
          h('div', { className: 'dsh-zt-watch__group-chips' },
            groups.map((group) => h('button', {
              key: group.id,
              type: 'button',
              role: 'tab',
              'aria-selected': group.id === activeGroup,
              'data-group': group.id,
              className: `dsh-zt-watch__group-chip${group.id === activeGroup ? ' is-active' : ''}${group.source === 'remote' ? ' is-remote' : ''}`,
              title: group.source === 'remote' ? tx(t, 'watch.groupRemoteTitle') : undefined,
              onClick: () => onSelectGroup(group.id),
            },
            h('span', { className: 'dsh-zt-watch__group-name' }, group.builtin ? tx(t, 'watch.groupDefault') : group.name),
            h('b', { className: 'dsh-zt-watch__group-count num' }, String(counts[group.id] ?? 0)))),
            editing?.mode === 'create'
              ? h('span', { className: 'dsh-zt-watch__group-edit' },
                editInput((value) => ({ mode: 'create', value })),
                h('button', { type: 'button', className: 'dsh-zt-watch__button dsh-zt-watch__group-ok', onClick: submitEdit }, tx(t, 'watch.groupCreate')),
                h('button', { type: 'button', className: 'dsh-zt-watch__group-action', onClick: cancelEdit }, tx(t, 'watch.groupCancel')))
              : h('button', {
                type: 'button',
                className: 'dsh-zt-watch__group-add',
                disabled: groups.length >= MAX_WATCH_GROUPS,
                title: groups.length >= MAX_WATCH_GROUPS ? tx(t, 'watch.groupMax', { n: MAX_WATCH_GROUPS }) : undefined,
                onClick: () => beginEdit({ mode: 'create', value: '' }),
              }, tx(t, 'watch.groupNew')),
            active?.builtin !== true && editing?.mode !== 'rename'
              ? h('button', { type: 'button', className: 'dsh-zt-watch__group-action', onClick: () => beginEdit({ mode: 'rename', id: activeGroup, value: active?.name ?? '' }) }, tx(t, 'watch.groupRename'))
              : null,
            active?.builtin !== true && editing?.mode !== 'rename'
              ? h('button', { type: 'button', className: 'dsh-zt-watch__group-action is-danger', onClick: () => { onDeleteGroup(activeGroup); cancelEdit() } }, tx(t, 'watch.groupDelete'))
              : null),
          editing?.mode === 'rename'
            ? h('div', { className: 'dsh-zt-watch__group-edit is-rename' },
              editInput((value) => ({ mode: 'rename', id: editing.id, value })),
              h('button', { type: 'button', className: 'dsh-zt-watch__button dsh-zt-watch__group-ok', onClick: submitEdit }, tx(t, 'watch.groupSave')),
              h('button', { type: 'button', className: 'dsh-zt-watch__group-action', onClick: cancelEdit }, tx(t, 'watch.groupCancel')))
            : null,
          groupError !== '' ? h('div', { className: 'dsh-zt-watch__group-error' }, tx(t, groupError)) : null,
          active?.source === 'remote'
            ? h('div', { className: 'dsh-zt-watch__group-tools' },
              h('span', { className: 'dsh-zt-watch__sync', title: tx(t, 'watch.syncTitle') },
                h('span', { className: 'dsh-zt-watch__sync-state num' }, syncLabel),
                h('button', { type: 'button', className: 'dsh-zt-watch__group-action is-sync', disabled: syncing, onClick: () => onSync(activeGroup) }, tx(t, 'watch.sync'))))
            : null),
        h('div', { className: 'dsh-zt-watch__add' },
          h('input', {
            className: 'dsh-zt-watch__input',
            value: query,
            placeholder: tx(t, 'watch.placeholder'),
            'aria-label': tx(t, 'watch.placeholder'),
            onChange: (event) => onQuery(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onSubmit()
              }
            },
          }),
          h('button', { type: 'button', className: 'dsh-zt-watch__button', onClick: onSubmit }, tx(t, 'watch.add'))),
        notice !== undefined
          ? h('div', { className: 'dsh-zt-watch__ambiguous' },
            notice.kind === 'ambiguous'
              ? tx(t, 'watch.ambiguous', { code: notice.code })
              : tx(t, 'watch.noResult'))
          : null,
        results.length > 0
          ? h('div', { className: 'dsh-zt-watch__suggest' },
            results.map((item) => h('button', {
              key: item.secid,
              type: 'button',
              className: 'dsh-zt-watch__suggestion',
              onClick: () => onAdd(item),
            },
            h('span', { className: 'dsh-zt-watch__suggestion-main' },
              h('span', { className: 'dsh-zt-watch__suggestion-name' }, item.name || item.code),
              item.kind === 'index' ? h('span', { className: 'dsh-zt-watch__tag is-index' }, tx(t, 'watch.index')) : null,
              item.kind === 'fund' ? h('span', { className: 'dsh-zt-watch__tag is-fund' }, tx(t, 'watch.fund')) : null),
            h('span', { className: 'dsh-zt-watch__suggestion-code num' }, item.secid))))
          : null,
        groupEntries.length > 0 ? h('div', { className: 'dsh-zt-watch__hint' }, tx(t, 'watch.hint')) : null,
        groupEntries.length === 0
          ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, watch.length === 0 ? 'watch.empty' : 'watch.emptyGroup'))
          : h('div', { className: 'dsh-zt-watch__table' },
            h('div', { className: 'dsh-zt-watch__row dsh-zt-watch__head' },
              h('span', null, tx(t, 'watch.stock')),
              h('span', { className: 'r' }, tx(t, 'watch.price')),
              // Clicking the change column toggles this group's asc/desc sort.
              h('button', {
                type: 'button',
                className: `dsh-zt-watch__sort-head${sortDir === undefined ? '' : ' is-active'}`,
                'data-sort': sortDir ?? 'none',
                title: tx(t, 'watch.sortTitle'),
                'aria-label': tx(t, 'watch.sortTitle'),
                onClick: onToggleSort,
              },
              h('span', null, tx(t, 'watch.pct')),
              h('span', { className: 'dsh-zt-watch__sort-arrow', 'aria-hidden': 'true' }, sortDir === 'desc' ? '↓' : sortDir === 'asc' ? '↑' : '↕')),
              h('span', { className: 'r' }, tx(t, 'col.cap')),
              h('span', { className: 'dsh-zt-watch__pin-head' }, tx(t, 'watch.pin')),
              h('span', null, '')),
            ordered.map((entry) => {
              const quote = quotes[entry.secid]
              const name = entry.name || quote?.name || '—'
              const price = priceTextOf(quote?.price, entry.kind)
              const isPinned = entry.secid === pinned
              const isIndex = entry.kind === 'index'
              const isFund = entry.kind === 'fund'
              const pinTitle = isPinned ? tx(t, 'watch.unpin') : tx(t, 'watch.pinHint')
              // The quote carries the stock's themes and its most recent limit-up
              // reason (today or one of the previous trading days).
              let themeTags = []
              if (!isIndex && !isFund) {
                const plates = Array.isArray(quote?.plates)
                  ? quote.plates.filter((tag) => typeof tag === 'string' && tag !== '').slice(0, 2)
                  : []
                themeTags = plates.length > 0
                  ? plates
                  : (typeof quote?.industry === 'string' && quote.industry !== '' ? [quote.industry] : [])
              }
              const reason = !isIndex && !isFund && typeof quote?.reason === 'string' ? quote.reason : ''
              const reasonDate = typeof quote?.reasonDate === 'string' ? quote.reasonDate : undefined
              const oldReason = reasonDate !== undefined && today !== undefined && reasonDate !== today
              const meta = themeTags.length > 0 || reason !== ''
                ? h('div', { className: 'dsh-zt-watch__meta' },
                  themeTags.map((tag) => h('span', { key: tag, className: 'dsh-zt-watch__theme' }, tag)),
                  reason !== ''
                    ? h('span', {
                      className: 'dsh-zt-watch__reason',
                      title: `${reasonDate ?? ''} ${reason}`.trim(),
                    },
                    oldReason ? h('i', { className: 'dsh-zt-watch__reason-date num' }, reasonDate.slice(5)) : null,
                    h('span', { className: 'dsh-zt-watch__reason-text' }, reason))
                    : null)
                : null
              return h('div', {
                key: entry.secid,
                className: `dsh-zt-watch__row${isIndex || isFund ? '' : ' is-stock'}${isPinned ? ' is-pinned' : ''}`,
                'data-secid': entry.secid,
              },
                h('div', { className: 'dsh-zt-watch__stock' },
                  h('div', { className: 'dsh-zt-watch__line' },
                    h('span', { className: 'dsh-zt-watch__name' }, name),
                    h('span', { className: 'dsh-zt-watch__code num' }, entry.code),
                    // The 指数/基金 tag already carries the market for those rows.
                    !isIndex && !isFund && entry.secid.startsWith('1.') ? h('span', { className: 'dsh-zt-watch__market' }, 'SH') : null,
                    isIndex ? h('span', { className: 'dsh-zt-watch__tag is-index' }, tx(t, 'watch.index')) : null,
                    isFund ? h('span', { className: 'dsh-zt-watch__tag is-fund' }, tx(t, 'watch.fund')) : null,
                    isPinned ? h('span', { className: 'dsh-zt-watch__tag' }, tx(t, 'watch.pinned')) : null),
                  meta),
                h('span', { className: 'dsh-zt-watch__price num' }, price),
                h('span', { className: `dsh-zt-watch__pct dsh-zt-pct num is-${pctClass(quote?.pct)}` }, pctText(quote?.pct)),
                h('span', { className: 'dsh-zt-watch__cap num' }, capText(quote?.cap)),
                h('button', {
                  type: 'button',
                  className: `dsh-zt-watch__pin${isPinned ? ' is-on' : ''}`,
                  title: pinTitle,
                  // Stable name; `aria-pressed` carries the on/off state.
                  'aria-label': `${tx(t, 'watch.pin')} ${name}`,
                  'aria-pressed': isPinned,
                  onClick: () => onTogglePin(entry),
                }, h(PinIcon)),
                h('button', {
                  type: 'button',
                  className: 'dsh-zt-watch__remove',
                  title: tx(t, 'watch.remove'),
                  'aria-label': `${tx(t, 'watch.remove')} ${name}`,
                  onClick: () => onRemove(entry.secid),
                }, '✕'))
            })))
    }

    function SprintView({ t, rows, error, gap, onHover, onLeave }) {
      return h('div', {
        className: 'dsh-zt-sprintview',
        onMouseOver: onHover,
        onMouseLeave: onLeave,
      },
      h('div', { className: 'dsh-zt-sprint__bar' },
        h('span', { className: 'dsh-zt-sprint__note' }, tx(t, 'sprint.note', { gap: Number(gap ?? 1) })),
        h('span', { className: 'dsh-zt-sprint__spacer' }),
        h('span', { className: 'dsh-zt-sprint__count num' }, tx(t, 'sprint.count', { count: rows.length }))),
      error !== undefined && rows.length === 0
        ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'sprint.error'))
        : null,
      rows.length === 0
        ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'sprint.empty'))
        : h('div', { className: 'dsh-zt-sprint' },
          h('div', { className: 'dsh-zt-sprint__row dsh-zt-sprint__head' },
            h('span', null, tx(t, 'col.name')),
            h('span', { className: 'r' }, tx(t, 'col.price')),
            h('span', { className: 'r' }, tx(t, 'col.pct')),
            h('span', { className: 'r' }, tx(t, 'col.cap')),
            h('span', { className: 'r' }, tx(t, 'sprint.limit')),
            h('span', null, tx(t, 'col.reason'))),
          rows.map((row) => {
            const themes = Array.isArray(row.plates) ? row.plates.slice(0, 2) : []
            if (themes.length === 0 && row.industry) themes.push(row.industry)
            const reasonText = row.reason || tx(t, 'sprint.noReason')
            return h('div', {
              key: row.code,
              className: 'dsh-zt-sprint__row',
              'data-code': row.code,
            },
            h('div', { className: 'dsh-zt-sprint__stock' },
              h('span', { className: 'dsh-zt-sprint__name' }, row.name),
              h('span', { className: 'dsh-zt-sprint__code num' }, row.code),
              h('span', { className: 'dsh-zt-sprint__board' }, row.boardLabel)),
            h('span', { className: 'dsh-zt-sprint__price num' }, Number(row.price).toFixed(2)),
            h('span', { className: `dsh-zt-sprint__pct dsh-zt-pct num is-${pctClass(row.pct)}` }, pctText(row.pct)),
            h('span', { className: 'dsh-zt-sprint__cap num' }, capText(row.cap)),
            h('span', {
              className: 'dsh-zt-sprint__gap num',
              title: Number.isFinite(Number(row.limitPrice)) ? `涨停价 ${Number(row.limitPrice).toFixed(2)}` : undefined,
            }, `${Number(row.gapPct).toFixed(2)}%`),
            h('div', { className: 'dsh-zt-sprint__reason' },
              themes.map((theme) => h('span', { key: theme, className: 'dsh-zt-tag' }, theme)),
              h('span', {
                className: `dsh-zt-sprint__reason-text${row.reason ? '' : ' is-muted'}`,
                title: row.reason || undefined,
              }, reasonText)))
          })))
    }

    /** Today's limit-down pool: current seals plus names that opened later. */
    function LimitDownView({ t, rows, stats, error, onHover, onLeave }) {
      const sealed = Number(stats?.sealed) || rows.filter((row) => row.sealed).length
      const opened = Number.isFinite(Number(stats?.opened)) ? Number(stats.opened) : rows.length - sealed
      return h('div', {
        className: 'dsh-zt-limitdownview',
        onMouseOver: onHover,
        onMouseLeave: onLeave,
      },
      h('div', { className: 'dsh-zt-limitdown__bar' },
        h('span', { className: 'dsh-zt-limitdown__note' }, tx(t, 'limitdown.note')),
        h('span', { className: 'dsh-zt-limitdown__spacer' }),
        h('span', { className: 'dsh-zt-limitdown__stats num' }, tx(t, 'limitdown.stats', { sealed, opened })),
        h('span', { className: 'dsh-zt-limitdown__count num' }, tx(t, 'limitdown.count', { count: rows.length }))),
      error !== undefined && rows.length === 0
        ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'limitdown.error'))
        : null,
      rows.length === 0
        ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'limitdown.empty'))
        : h('div', { className: 'dsh-zt-limitdown' },
          h('div', { className: 'dsh-zt-limitdown__row dsh-zt-limitdown__head' },
            h('span', null, tx(t, 'col.name')),
            h('span', { className: 'r' }, tx(t, 'col.price')),
            h('span', { className: 'r' }, tx(t, 'col.pct')),
            h('span', { className: 'r' }, tx(t, 'col.cap')),
            h('span', { className: 'r' }, tx(t, 'limitdown.daysHead')),
            h('span', { className: 'r' }, tx(t, 'limitdown.openHead')),
            h('span', null, tx(t, 'limitdown.seal')),
            h('span', null, tx(t, 'limitdown.industry'))),
          rows.map((row) => h('div', {
            key: row.code,
            className: `dsh-zt-limitdown__row${row.sealed ? ' is-sealed' : ' is-opened'}`,
            'data-code': row.code,
          },
          h('div', { className: 'dsh-zt-limitdown__stock' },
            h('span', { className: 'dsh-zt-limitdown__name' }, row.name),
            h('span', { className: 'dsh-zt-limitdown__code num' }, row.code),
            h('span', {
              className: `dsh-zt-limitdown__state ${row.sealed ? 'is-sealed' : 'is-opened'}`,
            }, row.sealed ? tx(t, 'status.sealed') : tx(t, 'status.opened'))),
          h('span', { className: 'dsh-zt-limitdown__price num' },
            Number.isFinite(Number(row.price)) ? Number(row.price).toFixed(2) : '—'),
          h('span', { className: `dsh-zt-limitdown__pct dsh-zt-pct num is-${pctClass(row.pct)}` }, pctText(row.pct)),
          h('span', { className: 'dsh-zt-limitdown__cap num' }, capText(row.cap)),
          h('span', { className: 'dsh-zt-limitdown__days num' },
            row.days > 0 ? tx(t, 'limitdown.days', { n: row.days }) : '—'),
          h('span', { className: 'dsh-zt-limitdown__opens num' },
            row.openCount > 0 ? tx(t, 'limitdown.openCount', { n: row.openCount }) : '—'),
          h('div', { className: 'dsh-zt-limitdown__seal' },
            h('b', { className: 'num', title: row.sealFund ? `${money(row.sealFund)} ${tx(t, 'unit.yuan')}` : undefined },
              row.sealFund ? money(row.sealFund) : '—'),
            h('span', { className: 'num' }, row.lastSeal ?? '—')),
          h('span', { className: 'dsh-zt-limitdown__industry', title: row.industry || undefined },
            row.industry || '—')))))
    }

    /** Panel shell with the anchor geometry. */
    const PanelShell = React.forwardRef(function PanelShell(props, ref) {
      const setRef = (node) => {
        if (typeof ref === 'function') ref(node)
        else if (ref !== null && typeof ref === 'object') ref.current = node
        if (props.panelRef !== undefined) props.panelRef.current = node
      }
      return h('section', {
        ref: setRef,
        className: 'dsh-zt-panel',
        role: 'dialog',
        'aria-label': tx(props.t, 'panel.title'),
        style: {
          top: props.position.top,
          left: props.position.left,
          width: props.position.width,
          maxHeight: props.position.height,
        },
      }, props.children)
    })

    function PanelHead({ t, ladder, marketLabel, stats, onClose }) {
      return h('header', { className: 'dsh-zt-head' },
        h('span', { className: 'dsh-zt-head__mark' }, h(FlameIcon, { size: 15 })),
        h('span', { className: 'dsh-zt-head__title' }, tx(t, 'panel.title')),
        h('span', { className: 'dsh-zt-head__date num' }, ladder.tradeDate),
        ladder.previousSession === true ? h('span', { className: 'dsh-zt-head__prev' }, tx(t, 'head.previous')) : null,
        h('span', { className: `dsh-zt-head__market is-${ladder.marketStatus}` }, marketLabel),
        h('div', { className: 'dsh-zt-head__stats' },
          h(Stat, { label: tx(t, 'stat.limitUp'), value: stats.limitUp, tone: 'up' }),
          h(Stat, { label: tx(t, 'stat.broken'), value: stats.broken, tone: 'warn' }),
          h(Stat, { label: tx(t, 'stat.max'), value: stats.maxBoard }),
          h(Stat, { label: tx(t, 'stat.prev'), value: stats.prevLimitUp })),
        h('span', { className: 'dsh-zt-head__spacer' }),
        h(Breadth, { t, list: ladder.breadth, market: ladder.marketBreadth }),
        h('button', { type: 'button', className: 'dsh-zt-close', 'aria-label': tx(t, 'panel.close'), onClick: onClose }, '✕'))
    }

    /**
     * Index changes plus the whole-market advancers/decliners at the right of
     * the header. The counts are the sum of the 沪 / 深 / 京 markets (the Host
     * aggregates the three index quotes); the index items only carry changes.
     */
    function Breadth({ t, list, market }) {
      const indices = Array.isArray(list) ? list : []
      const hasMarket = market !== undefined && (market.up !== undefined || market.down !== undefined)
      if (indices.length === 0 && !hasMarket) return null
      return h('div', { className: 'dsh-zt-breadth', role: 'group', 'aria-label': tx(t, 'breadth.aria') },
        indices.map((item) => {
          const pct = pctText(item.pct)
          const label = item.secid === '0.399001' ? tx(t, 'breadth.sz') : tx(t, 'breadth.sh')
          const title = tx(t, 'breadth.indexTitle', {
            name: label,
            price: Number.isFinite(Number(item.price)) ? Number(item.price).toFixed(2) : '—',
            pct,
          })
          return h('span', {
            key: item.secid ?? item.code,
            className: 'dsh-zt-breadth__item',
            title,
            'aria-label': title,
          },
          h('span', { className: 'dsh-zt-breadth__name' }, label),
          h('b', { className: `dsh-zt-breadth__pct num is-${pctClass(item.pct)}` }, pct))
        }),
        hasMarket
          ? h('span', {
            className: 'dsh-zt-breadth__market',
            title: tx(t, 'breadth.marketTitle', { up: market.up ?? 0, down: market.down ?? 0, flat: market.flat ?? 0 }),
            'aria-label': tx(t, 'breadth.marketTitle', { up: market.up ?? 0, down: market.down ?? 0, flat: market.flat ?? 0 }),
          },
          h('span', { className: 'dsh-zt-breadth__name' }, tx(t, 'breadth.market')),
          h('span', { className: 'dsh-zt-breadth__counts' },
            h('i', { className: 'is-up num' }, tx(t, 'breadth.up', { n: market.up ?? 0 })),
            h('i', { className: 'is-down num' }, tx(t, 'breadth.down', { n: market.down ?? 0 }))))
          : null)
    }

    function Stat({ label, value, tone }) {
      return h('span', { className: 'dsh-zt-stat' },
        h('span', null, label),
        h('b', { className: `dsh-zt-stat__value num${tone !== undefined ? ` is-${tone}` : ''}` }, String(value)))
    }

    function TabBar({ t, tabs, active, onSelect }) {
      return h('nav', { className: 'dsh-zt-tabs', role: 'tablist', 'aria-label': tx(t, 'tabs.aria') },
        tabs.map((tab) => {
          const isActive = tab.key === active
          const isWatch = tab.key === 'watch'
          const isSprint = tab.key === 'sprint'
          const isLimitDown = tab.key === 'limitdown'
          const isSynthetic = isWatch || isSprint || isLimitDown
          const zero = isSynthetic ? (tab.count ?? 0) === 0 : tab.key !== 'b1' && tab.promoted === 0
          return h('button', {
            key: tab.key,
            type: 'button',
            role: 'tab',
            'aria-selected': isActive,
            className: `dsh-zt-tab${isActive ? ' is-active' : ''}`,
            onClick: () => onSelect(tab.key),
          },
          h('span', null, tx(t, isWatch ? 'tab.watch' : isSprint ? 'tab.sprint' : isLimitDown ? 'tab.limitdown' : `tab.${tab.key}`)),
          h('span', { className: `dsh-zt-tab__count num${zero ? ' is-zero' : ''}` },
            isSynthetic
              ? String(tab.count ?? 0)
              : tab.key === 'b1'
                ? String(tab.candidates)
                : h('span', null, String(tab.promoted), h('i', null, `/${tab.candidates}`))))
        }))
    }

    function Toolbar({ t, tab, sort, dir, auto, autoSec, marketOpen, filtering, visibleCount, totalCount, loading, onSortPct, onSortFbt, onRefresh, onToggleAuto }) {
      const led = tab !== undefined && tab.key !== 'b1'
      const summary = filtering === true
        ? tx(t, 'theme.filterSummary', { visible: visibleCount ?? 0, total: totalCount ?? 0 })
        : tab === undefined || tab.key === 'b1'
          ? tx(t, 'summary.first', { count: tab?.candidates ?? 0, broken: tab?.broken ?? 0 })
          : tx(t, 'summary.ladder', {
            promoted: tab.promoted,
            candidates: tab.candidates,
            failed: Math.max(0, tab.candidates - tab.promoted),
          })
      return h('div', { className: 'dsh-zt-toolbar' },
        h('div', { className: 'dsh-zt-toolbar__summary' },
          h('span', null, summary),
          led ? h('span', { className: 'dsh-zt-legend' },
            h('i', { className: 'lg-up' }), tx(t, 'legend.promoted'),
            h('i', { className: 'lg-grey' }), tx(t, 'legend.failed'),
            h('i', { className: 'lg-broken' }), tx(t, 'legend.broken')) : null),
        h('span', { className: 'dsh-zt-toolbar__spacer' }),
        h('div', { className: 'dsh-zt-sortgroup', role: 'group' },
          h('button', {
            type: 'button',
            className: `dsh-zt-sort${sort === 'pct' ? ' is-on' : ''}`,
            onClick: onSortPct,
          }, tx(t, 'sort.pct'), h('span', { className: 'dsh-zt-sort__dir' }, sort === 'pct' ? (dir === -1 ? '↓' : '↑') : '↓')),
          h('button', {
            type: 'button',
            className: `dsh-zt-sort${sort === 'fbt' ? ' is-on' : ''}`,
            onClick: onSortFbt,
          }, tx(t, 'sort.fbt'), h('span', { className: 'dsh-zt-sort__dir' }, '↑'))),
        h('button', { type: 'button', className: 'dsh-zt-refresh', onClick: onRefresh, disabled: loading },
          h('svg', {
            width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
            strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
            className: loading ? 'dsh-zt-spin' : undefined, 'aria-hidden': true,
          }, h('path', { d: 'M20 11a8 8 0 1 0-2.3 5.7' }), h('path', { d: 'M20 5v6h-6' })),
          h('span', null, loading ? tx(t, 'refreshing') : tx(t, 'refresh'))),
        autoSec > 0 && marketOpen
          ? h('button', {
            type: 'button',
            className: `dsh-zt-auto${auto ? ' is-on' : ''}`,
            title: tx(t, 'auto.title'),
            onClick: onToggleAuto,
          }, auto ? tx(t, 'auto.on', { sec: autoSec }) : tx(t, 'auto.off'))
          : h('span', { className: 'dsh-zt-auto is-off' }, marketOpen ? tx(t, 'auto.off') : tx(t, 'market.closed')))
    }

    function Status({ t, error }) {
      if (error !== undefined) {
        return h('div', { className: 'dsh-zt-status' },
          h('p', null, tx(t, 'error')),
          h('button', {
            type: 'button',
            className: 'dsh-zt-notice__retry',
            onClick: () => { void loadLadder(true, false) },
          }, tx(t, 'retry')))
      }
      return h('div', { className: 'dsh-zt-status' },
        h('span', { className: 'dsh-zt-spinner' }),
        h('p', null, tx(t, 'loading')))
    }

    // -----------------------------------------------------------------------
    // Rows
    // -----------------------------------------------------------------------

    function sortRows(rows, sort, dir) {
      const list = [...rows]
      if (sort === 'pct') {
        list.sort((a, b) => {
          const pa = typeof a.pct === 'number' ? a.pct : -999
          const pb = typeof b.pct === 'number' ? b.pct : -999
          return dir === -1 ? pb - pa : pa - pb
        })
        return list
      }
      const promoted = list.filter(isPromoted).sort((a, b) => (a.fbtValue ?? 999999) - (b.fbtValue ?? 999999))
      const rest = list.filter((row) => !isPromoted(row)).sort((a, b) => (b.pct ?? -999) - (a.pct ?? -999))
      return [...promoted, ...rest]
    }

    function rowsHtml(rows, t, tab) {
      if (rows.length === 0) return `<div class="dsh-zt-empty">${esc(tx(t, 'empty'))}</div>`
      return rows.map((row) => {
        const grey = !isPromoted(row)
        const chip = row.state === 'promoted'
          ? `<span class="dsh-zt-chip is-promoted">${esc(tx(t, 'status.promoted'))}</span>`
          : row.state === 'broken'
            ? `<span class="dsh-zt-chip is-broken">${esc(tx(t, 'status.broken'))}</span>`
            : row.state === 'failed'
              ? `<span class="dsh-zt-chip is-failed">${esc(tx(t, 'status.failed'))}</span>`
              : ''
        const auction = row.auction === true
          ? `<span class="dsh-zt-chip is-auction" title="${esc(tx(t, 'status.auctionTip'))}">${esc(tx(t, 'status.auction'))}</span>`
          : ''
        const sub = tab === 'b1'
          ? esc(row.code)
          : `${esc(row.code)} · ${esc(tx(t, 'code.yesterday', { n: row.prevLbc ?? 0 }))}`
        const tags = (row.plates ?? []).slice(0, 2)
          .map((plate) => `<span class="dsh-zt-tag">${esc(plate)}</span>`)
          .join('')
        const reasonText = row.reason !== undefined && row.reason !== '' ? row.reason : tx(t, 'reason.none')
        const board = row.state === 'sealed'
          ? `<span class="dsh-zt-board is-muted">${esc(tx(t, 'board.first'))}</span>`
          : row.state === 'promoted'
            ? `<span class="dsh-zt-board"><b>${esc(tx(t, 'board.n', { n: row.lbc }))}</b></span>`
            : '<span class="dsh-zt-board">—</span>'
        return `<div class="dsh-zt-grid dsh-zt-row${grey ? ' is-grey' : ''}" data-code="${esc(row.code)}">
          <div class="dsh-zt-name">${chip}${auction}<span class="dsh-zt-name__main"><span class="dsh-zt-name__title">${esc(row.name)}</span><span class="dsh-zt-name__sub num">${sub}</span></span></div>
          <div class="dsh-zt-price num">${row.price === undefined ? '—' : row.price.toFixed(2)}</div>
          <div class="dsh-zt-pct num is-${pctClass(row.pct)}">${pctText(row.pct)}</div>
          ${board}
          <div class="dsh-zt-cap num">${esc(capText(row.cap))}</div>
          <div class="dsh-zt-reason" title="${esc(reasonText)}">${tags}<span class="dsh-zt-reason__text">${esc(reasonText)}</span></div>
          <div class="dsh-zt-time num">${row.fbt ?? '—'}</div>
          <div class="dsh-zt-fund num">${money(row.fund)}</div>
        </div>`
      }).join('')
    }

    // -----------------------------------------------------------------------
    // Intraday float
    // -----------------------------------------------------------------------

    function formatLots(value) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      if (number >= 1000) return Math.round(number).toLocaleString()
      return number >= 10 ? String(Math.round(number)) : number.toFixed(1)
    }

    /** Minimal light theme for the canvas K-line: the app shell supplies the card. */
    const DAILY_CHART_STYLES = {
      grid: {
        horizontal: { color: '#eef0f3', size: 1, style: 'dashed' },
        vertical: { color: '#f3f4f6', size: 1, style: 'dashed' },
      },
      candle: {
        bar: {
          upColor: '#e5484d', downColor: '#18a06b', noChangeColor: '#98a2b3',
          upBorderColor: '#e5484d', downBorderColor: '#18a06b', noChangeBorderColor: '#98a2b3',
        },
        priceMark: {
          last: { show: true, upColor: '#e5484d', downColor: '#18a06b', noChangeColor: '#98a2b3' },
        },
        tooltip: { showRule: 'none' },
      },
      indicator: {
        tooltip: { showRule: 'none' },
      },
    }

    /** Map Host daily rows to KLineChart's timestamp/open/high/low/close/volume shape. */
    function toKlineData(rows) {
      const result = []
      for (const row of rows) {
        const timestamp = Date.parse(`${row.date}T00:00:00+08:00`)
        if (!Number.isFinite(timestamp)) continue
        result.push({
          timestamp,
          open: Number(row.open),
          high: Number(row.high),
          low: Number(row.low),
          close: Number(row.close),
          volume: Number(row.volume),
        })
      }
      return result
    }

    /** Fit every daily bar into the candle pane, without the right-edge gap. */
    function dailyShowAll(chart) {
      const total = chart.getDataList().length
      if (total === 0) return
      const size = chart.getSize('candle_pane')
      const width = size !== null && size !== undefined ? size.width : 520
      let space = Math.max(1, width / total)
      for (let attempt = 0; attempt < 24; attempt += 1) {
        chart.setBarSpace(space)
        const range = chart.getVisibleRange()
        if (range.from <= 0 && range.to >= total) break
        space *= 0.96
      }
      chart.scrollToRealTime()
    }

    /**
     * Canvas K-line powered by the bundled KLineChart runtime.
     *
     * KLineChart owns its own crosshair, wheel zoom and pan. This wrapper only
     * adds the box-selection gesture (drag → exact visible range) because the
     * library does not ship one.
     */
    function DailyChart({ rows, onHover, onLeave, onRangeChange, precision = 2 }) {
      const hostRef = React.useRef(null)
      const chartRef = React.useRef(null)
      const rowsRef = React.useRef(rows)
      const hoverRef = React.useRef(onHover)
      const leaveRef = React.useRef(onLeave)
      const rangeRef = React.useRef(onRangeChange)
      const [selection, setSelection] = React.useState(undefined)
      const [failed, setFailed] = React.useState(false)
      rowsRef.current = rows
      hoverRef.current = onHover
      leaveRef.current = onLeave
      rangeRef.current = onRangeChange

      React.useEffect(() => {
        const kc = window.klinecharts
        const host = hostRef.current
        if (kc === undefined || host === null) {
          setFailed(true)
          return undefined
        }
        let chart
        try {
          chart = kc.init(host, {
            locale: 'zh-CN',
            timezone: 'Asia/Shanghai',
            styles: DAILY_CHART_STYLES,
          })
        } catch {
          setFailed(true)
          return undefined
        }
        if (chart === null) {
          setFailed(true)
          return undefined
        }
        chartRef.current = chart
        chart.setSymbol({ ticker: 'daily', pricePrecision: precision, volumePrecision: 0 })
        chart.setPeriod({ span: 1, type: 'day' })
        chart.setDataLoader({
          getBars: ({ callback }) => {
            callback(toKlineData(rowsRef.current))
          },
        })
        chart.createIndicator({ name: 'MA', paneId: 'candle_pane', calcParams: [5, 10, 20] })
        chart.createIndicator({ name: 'VOL', paneId: 'vol_pane' })
        chart.setPaneOptions({ id: 'vol_pane', height: 58, minHeight: 40 })
        chart.subscribeAction('onCrosshairChange', (data) => {
          let index = data?.dataIndex
          if (!Number.isInteger(index) && Number.isFinite(data?.x)) {
            const converted = chart.convertFromPixel([{ x: data.x, y: 0 }])
            index = (Array.isArray(converted) ? converted[0] : converted)?.dataIndex
          }
          if (Number.isInteger(index)) hoverRef.current?.(index)
          else leaveRef.current?.()
        })
        chart.subscribeAction('onVisibleRangeChange', (data) => {
          const range = data?.range ?? data
          if (range !== undefined && Number.isFinite(range.from) && Number.isFinite(range.to)) {
            rangeRef.current?.({ from: range.from, to: range.to })
          }
        })
        const resetSpace = () => dailyShowAll(chart)
        resetSpace()
        const timer = setTimeout(() => {
          chart.resize()
          resetSpace()
        }, 30)
        const observer = typeof ResizeObserver === 'function'
          ? new ResizeObserver(() => chart.resize())
          : undefined
        observer?.observe(host)
        return () => {
          clearTimeout(timer)
          observer?.disconnect()
          chart.unsubscribeAction('onCrosshairChange')
          kc.dispose(host)
          chartRef.current = null
        }
      }, [precision])

      React.useEffect(() => {
        const chart = chartRef.current
        if (chart === null) return
        chart.setDataLoader({
          getBars: ({ callback }) => {
            callback(toKlineData(rows))
          },
        })
      }, [rows])

      React.useEffect(() => {
        const host = hostRef.current
        const chart = chartRef.current
        if (host === null || chart === null) return undefined
        let drag
        const point = (event) => {
          const bounds = host.getBoundingClientRect()
          return {
            x: Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)),
            y: Math.max(0, Math.min(bounds.height, event.clientY - bounds.top)),
          }
        }
        const onDown = (event) => {
          if (event.button !== 0) return
          const p = point(event)
          drag = { x0: p.x, x1: p.x, moved: false }
          chart.setScrollEnabled(false)
          chart.setZoomEnabled(false)
        }
        const onMove = (event) => {
          if (drag === undefined) return
          const p = point(event)
          drag.x1 = p.x
          if (Math.abs(drag.x1 - drag.x0) > 4) drag.moved = true
          if (drag.moved) {
            event.preventDefault()
            setSelection({ left: Math.min(drag.x0, drag.x1), width: Math.abs(drag.x1 - drag.x0) })
          }
        }
        const onUp = () => {
          chart.setScrollEnabled(true)
          chart.setZoomEnabled(true)
          const current = drag
          drag = undefined
          setSelection(undefined)
          if (current === undefined || !current.moved || Math.abs(current.x1 - current.x0) < 4) return
          const all = rowsRef.current
          if (all.length < 2) return
          const points = chart.convertFromPixel([
            { x: current.x0, y: 8 },
            { x: current.x1, y: 8 },
          ])
          const left = points?.[0]?.timestamp
          const right = points?.[1]?.timestamp
          if (!Number.isFinite(left) || !Number.isFinite(right)) return
          const times = all.map((row) => Date.parse(`${row.date}T00:00:00+08:00`))
          const nearest = (timestamp) => {
            let best = 0
            for (let index = 1; index < times.length; index += 1) {
              if (Math.abs(times[index] - timestamp) < Math.abs(times[best] - timestamp)) best = index
            }
            return best
          }
          const from = Math.min(nearest(left), nearest(right))
          const to = Math.max(nearest(left), nearest(right))
          const count = to - from + 1
          if (count < 2) return
          if (count >= all.length) {
            dailyShowAll(chart)
            return
          }
          const size = chart.getSize('candle_pane')
          const width = size !== null && size !== undefined ? size.width : 520
          chart.setBarSpace(Math.max(0.8, width / count))
          chart.scrollToDataIndex(to)
        }
        const onWheel = (event) => {
          if (!event.ctrlKey) return
          event.preventDefault()
          event.stopPropagation()
          const bounds = host.getBoundingClientRect()
          chart.zoomAtCoordinate(event.deltaY < 0 ? 0.8 : 1.25, {
            x: Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)),
            y: bounds.height / 2,
          })
        }
        host.addEventListener('pointerdown', onDown, true)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        host.addEventListener('wheel', onWheel, { passive: false, capture: true })
        return () => {
          host.removeEventListener('pointerdown', onDown, true)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          host.removeEventListener('wheel', onWheel, true)
        }
      }, [])

      return h('div', { className: 'dsh-zt-daily__wrap' },
        h('div', { ref: hostRef, className: 'dsh-zt-daily__host' }),
        selection === undefined
          ? null
          : h('div', {
            className: 'dsh-zt-daily__selection',
            style: { left: selection.left, width: selection.width },
          }),
        failed ? h('div', { className: 'dsh-zt-float__placeholder' }, '—') : null)
    }

    function TimelineFloat({ t, row, rect, onLeave, onDragChange }) {
      const [state, setState] = React.useState({ loading: true, data: undefined, stale: false })
      const [hoverIndex, setHoverIndex] = React.useState(undefined)
      const [selectRange, setSelectRange] = React.useState(undefined)
      const [view, setView] = React.useState('minute')
      const [daily, setDaily] = React.useState({ loading: false, data: undefined })
      const [dailyHover, setDailyHover] = React.useState(undefined)
      const [dailyZoomed, setDailyZoomed] = React.useState(false)
      const [dailySpan, setDailySpan] = React.useState(0)
      const [dailyResetKey, setDailyResetKey] = React.useState(0)
      const lastRef = React.useRef(undefined)
      const chartRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const selectionCleanupRef = React.useRef(null)
      const refreshSec = 15

      /** Stop listening for the active minute-chart drag, if any. */
      const cancelDrag = () => {
        const wasDragging = dragRef.current !== null
        const cleanup = selectionCleanupRef.current
        if (cleanup !== null) cleanup()
        selectionCleanupRef.current = null
        dragRef.current = null
        // Tell the panel a drag is over so row hover previews may resume.
        if (wasDragging && typeof onDragChange === 'function') onDragChange(false)
      }
      React.useEffect(() => () => cancelDrag(), [])

      React.useEffect(() => {
        let cancelled = false
        let last = lastRef.current !== undefined && lastRef.current.secid === row.secid ? lastRef.current : undefined
        if (last === undefined) setState({ loading: true, data: undefined, stale: false })
        const load = async () => {
          const result = await loadTimeline(row)
          if (cancelled) return
          if (result !== undefined) {
            lastRef.current = result
            setState({ loading: false, data: result, stale: false })
          } else if (last !== undefined) {
            setState({ loading: false, data: last, stale: true })
          } else {
            setState({ loading: false, data: undefined, stale: false })
          }
        }
        void load()
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') void load()
        }, refreshSec * 1000)
        return () => {
          cancelled = true
          clearInterval(timer)
        }
      }, [row.secid])

      React.useEffect(() => {
        setView('minute')
        setHoverIndex(undefined)
        setSelectRange(undefined)
        cancelDrag()
        setDailyHover(undefined)
        setDailyZoomed(false)
        setDailySpan(0)
      }, [row.secid])

      React.useEffect(() => {
        if (view !== 'daily') return undefined
        let cancelled = false
        setDaily({ loading: true, data: undefined })
        setDailyHover(undefined)
        setDailyZoomed(false)
        setDailySpan(0)
        const load = async () => {
          try {
            const result = await post('daily', { secid: row.secid, limit: 120 })
            if (cancelled) return
            if (result?.ok === true && Array.isArray(result.rows)) {
              setDaily({ loading: false, data: result })
            } else {
              setDaily({ loading: false, data: undefined })
            }
          } catch {
            if (!cancelled) setDaily({ loading: false, data: undefined })
          }
        }
        void load()
        return () => {
          cancelled = true
        }
      }, [view, row.secid])

      const points = state.data?.points ?? []
      // MACD(5,10,3) over the minute closes; it shares this series with the SVG.
      const macd = React.useMemo(() => macdOf(points), [points])
      const boundedHover = hoverIndex !== undefined && hoverIndex >= 0 && hoverIndex < points.length ? hoverIndex : undefined
      const shownIndex = boundedHover !== undefined ? boundedHover : points.length - 1
      const shown = shownIndex >= 0 ? points[shownIndex] : undefined
      const dailyRows = daily.data?.rows ?? []
      const dailyTotal = dailyRows.length
      const dailyBounded = dailyHover !== undefined && dailyHover >= 0 && dailyHover < dailyTotal
        ? dailyHover
        : undefined
      const dailyShown = dailyRows[dailyBounded !== undefined ? dailyBounded : dailyTotal - 1]
      const dailyTone = dailyShown === undefined ? 'flat' : (Number(dailyShown.pct) >= 0 ? 'up' : 'down')
      const floatWidth = view === 'daily' ? DAILY_FLOAT_WIDTH : FLOAT_WIDTH
      const floatHeight = view === 'daily' ? DAILY_FLOAT_HEIGHT : FLOAT_HEIGHT
      const position = React.useMemo(() => {
        let left = rect.right + 14
        if (left + floatWidth > window.innerWidth - 12) {
          // No room to the right: keep the card inside the panel's right edge
          // instead of jumping across the row into the sidebar.
          left = rect.right - floatWidth - 14
          // A watchlist row ends with its pin and remove buttons. The card must
          // stay clear of that strip, or the pointer lands on the card (which
          // stays open) instead of the button underneath it.
          if (row.state === 'watch') left -= WATCH_ACTIONS_WIDTH
          if (left < 12) left = Math.max(12, window.innerWidth - floatWidth - 12)
        }
        let top = rect.top - 6
        if (top + floatHeight > window.innerHeight - 12) top = window.innerHeight - floatHeight - 12
        if (top < 12) top = 12
        return { left, top }
      }, [rect, view, floatWidth, floatHeight, row.state])

      const preClose = Number(state.data?.preClose) || (
        row.price !== undefined && typeof row.pct === 'number' && row.pct > -99
          ? row.price / (1 + row.pct / 100)
          : undefined
      )
      const priceTone = shown !== undefined && Number.isFinite(preClose)
        ? (Number(shown[1]) >= preClose ? 'up' : 'down')
        : 'flat'
      // The hovered minute's change against the previous close, like the price line.
      const hoverPct = shown === undefined ? undefined : changePctOf(shown[1], preClose)
      const hoverTone = hoverPct === undefined ? 'flat' : hoverPct > 0 ? 'up' : hoverPct < 0 ? 'down' : 'flat'
      // Minute-chart drag selection { from, to } (inclusive point indexes).
      const selection = view === 'minute' ? selectRange : undefined
      const pickStats = minuteSelectionStats(points, selection)
      const dragging = dragRef.current !== null
      const switchView = (next) => {
        if (next === view) return
        setHoverIndex(undefined)
        cancelDrag()
        setSelectRange(undefined)
        setDailyHover(undefined)
        setView(next)
      }

      /** Minute index under a clientX position on the intraday SVG (clamped to 0..total-1). */
      const minuteIndexAt = (clientX) => {
        const box = chartRef.current
        if (box === null || view === 'daily') return undefined
        const bounds = box.getBoundingClientRect()
        return minuteIndexFromX(clientX, bounds.left, bounds.width, points.length)
      }
      /** While dragging: extend the range from the anchor to the minute under clientX. */
      const updateMinuteDrag = (clientX) => {
        const drag = dragRef.current
        if (drag === null) return
        const next = minuteIndexAt(clientX)
        if (next === undefined) return
        if (next !== drag.anchor || Math.abs(clientX - drag.startX) > 2) drag.moved = true
        drag.last = next
        const from = Math.min(drag.anchor, next)
        const to = Math.max(drag.anchor, next)
        setSelectRange((previous) => (previous !== undefined && previous.from === from && previous.to === to ? previous : { from, to }))
        setHoverIndex((previous) => (previous === next ? previous : next))
      }
      /** End a drag: a real drag keeps the inclusive range; a plain click clears it. */
      const finishMinuteDrag = (clientX) => {
        const drag = dragRef.current
        if (drag === null) return
        const at = typeof clientX === 'number' ? minuteIndexAt(clientX) : undefined
        const endIndex = at !== undefined ? at : drag.last
        cancelDrag()
        if (!drag.moved) {
          setSelectRange(undefined)
          return
        }
        setSelectRange({ from: Math.min(drag.anchor, endIndex), to: Math.max(drag.anchor, endIndex) })
        setHoverIndex(endIndex)
      }
      const clearMinuteSelection = () => {
        cancelDrag()
        setSelectRange(undefined)
      }
      const onChartMove = (event) => {
        if (dragRef.current !== null) {
          updateMinuteDrag(event.clientX)
          return
        }
        const next = minuteIndexAt(event.clientX)
        if (next === undefined) return
        setHoverIndex((previous) => (previous === next ? previous : next))
      }
      const onChartLeave = () => {
        if (view === 'minute' && dragRef.current === null) setHoverIndex(undefined)
      }
      const onChartMouseDown = (event) => {
        if (view !== 'minute' || (typeof event.button === 'number' && event.button !== 0)) return
        const index = minuteIndexAt(event.clientX)
        if (index === undefined) return
        if (typeof event.preventDefault === 'function') event.preventDefault()
        cancelDrag()
        dragRef.current = { anchor: index, startX: event.clientX, last: index, moved: false }
        setSelectRange({ from: index, to: index })
        setHoverIndex(index)
        // Rows underneath must not steal the hover preview while dragging.
        if (typeof onDragChange === 'function') onDragChange(true)
        // Window listeners keep the drag alive when the pointer leaves the SVG.
        if (typeof window.addEventListener === 'function') {
          const onMove = (moveEvent) => { updateMinuteDrag(moveEvent.clientX) }
          const onUp = (upEvent) => { finishMinuteDrag(upEvent.clientX) }
          window.addEventListener('mousemove', onMove)
          window.addEventListener('mouseup', onUp)
          selectionCleanupRef.current = () => {
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
          }
        }
      }
      const onChartMouseUp = (event) => {
        if (dragRef.current !== null) finishMinuteDrag(event.clientX)
      }

      const isSprint = row.state === 'sprint'
      const isWatch = row.state === 'watch'
      const isLimitDown = row.state === 'limitdown'
      const chip = isWatch
        ? tx(t, 'status.watch')
        : isSprint
          ? tx(t, 'status.sprint')
          : isLimitDown
            ? tx(t, 'status.limitdown')
            : row.state === 'promoted'
              ? tx(t, 'status.promoted')
              : row.state === 'broken' ? tx(t, 'status.broken') : tx(t, 'status.failed')
      const chipClass = isWatch
        ? 'is-watch'
        : isSprint
          ? 'is-sprint'
          : isLimitDown
            ? 'is-limitdown'
            : row.state === 'promoted' ? 'is-promoted' : row.state === 'broken' ? 'is-broken' : 'is-failed'
      const limitDownMeta = [
        row.sealed === true ? tx(t, 'status.sealed') : tx(t, 'status.opened'),
        row.days > 0 ? tx(t, 'limitdown.days', { n: row.days }) : '',
        row.openCount > 0 ? tx(t, 'limitdown.openCount', { n: row.openCount }) : '',
      ].filter((part) => part !== '').join(' · ')
      const meta = isWatch
        ? `${tx(t, 'float.today')} ${pctText(row.pct)}`
        : isSprint
          ? `${row.boardLabel ?? tx(t, 'col.board')} · ${tx(t, 'float.toLimit', { gap: Number(row.gapPct ?? 0).toFixed(2) })}`
          : isLimitDown
            ? limitDownMeta
            : isPromoted(row)
              ? `${tx(t, 'float.seal')} ${row.fbt ?? '—'} · ${tx(t, 'float.fund')} ${money(row.fund)}`
              : row.prevLbc > 0
              ? `${tx(t, 'float.yesterday', { n: row.prevLbc })} · ${tx(t, 'float.today')} ${pctText(row.pct)}`
              : `${tx(t, 'float.today')} ${pctText(row.pct)}`

      const ro = (label, value, className, labelClass) => h('span', { className: 'dsh-zt-float__ro' },
        h('span', { className: `dsh-zt-float__ro-label${labelClass !== undefined ? ` ${labelClass}` : ''}` }, label),
        h('b', { className: `num${className !== undefined ? ` ${className}` : ''}` }, value))
      const resetDailyView = () => {
        setDailyHover(undefined)
        setDailyZoomed(false)
        setDailySpan(0)
        setDailyResetKey((previous) => previous + 1)
      }
      const onDailyRange = ({ from, to }) => {
        if (!Number.isFinite(from) || !Number.isFinite(to)) return
        setDailySpan(Math.max(0, to - from + 1))
        setDailyZoomed(from > 0 || to < dailyTotal - 1)
      }

      return h('div', {
        className: 'dsh-zt-float',
        style: { left: position.left, top: position.top, width: floatWidth },
        // A minute-chart drag may sweep outside the card; keep the float (and
        // its window mouse listeners) mounted until the button is released.
        onMouseLeave: (event) => { if (dragRef.current === null) onLeave(event) },
      },
      h('div', { key: 'head', className: 'dsh-zt-float__head' },
        h('span', { className: 'dsh-zt-float__name' }, row.name),
        h('span', { className: 'dsh-zt-float__code num' }, row.code),
        h('span', { className: `dsh-zt-chip ${chipClass}` }, chip),
        row.auction === true
          ? h('span', { className: 'dsh-zt-chip is-auction', title: tx(t, 'status.auctionTip') }, tx(t, 'status.auction'))
          : null,
        h('span', { className: 'dsh-zt-float__spacer' }),
        h('span', { className: `dsh-zt-float__price is-${pctClass(row.pct)}` },
          h('b', { className: 'num' }, priceTextOf(row.price, row.kind)),
          h('span', { className: 'num' }, pctText(row.pct)))),
      h('div', { key: 'views', className: 'dsh-zt-float__views' },
        h('div', { className: 'dsh-zt-float__seg', role: 'group' },
          h('button', {
            type: 'button',
            className: `dsh-zt-float__seg-btn${view === 'minute' ? ' is-on' : ''}`,
            onClick: () => switchView('minute'),
          }, tx(t, 'float.minute')),
          h('button', {
            type: 'button',
            className: `dsh-zt-float__seg-btn${view === 'daily' ? ' is-on' : ''}`,
            onClick: () => switchView('daily'),
          }, tx(t, 'float.daily'))),
        view === 'daily'
          ? h(React.Fragment, null,
            h('span', {
              className: 'dsh-zt-float__views-hint',
              title: `${tx(t, 'float.dailyMeta', { n: dailyRows.length || 120 })} · ${tx(t, 'float.dailyHint')}`,
            }, dailyZoomed
              ? tx(t, 'float.dailyRange', { n: dailySpan || dailyTotal, total: dailyTotal })
              : tx(t, 'float.dailyHint')),
            dailyZoomed
              ? h('button', {
                type: 'button',
                className: 'dsh-zt-float__reset',
                title: tx(t, 'float.dailyReset'),
                onClick: resetDailyView,
              }, '↺')
              : null)
          : h('span', {
            className: 'dsh-zt-float__views-hint',
            title: tx(t, 'float.pickHint'),
          }, tx(t, 'float.pickHint'))),
      view === 'daily'
        ? h('div', { key: 'readout', className: `dsh-zt-float__readout is-daily${dailyBounded !== undefined ? ' is-hover' : ''}` },
          ro(tx(t, 'readout.date'), dailyShown?.date ?? '—'),
          ro(tx(t, 'readout.open'), priceTextOf(dailyShown?.open, row.kind)),
          ro(tx(t, 'readout.high'), priceTextOf(dailyShown?.high, row.kind)),
          ro(tx(t, 'readout.low'), priceTextOf(dailyShown?.low, row.kind)),
          ro(tx(t, 'readout.close'), priceTextOf(dailyShown?.close, row.kind),
            dailyTone === 'up' ? 'is-up' : dailyTone === 'down' ? 'is-down' : undefined),
          ro(tx(t, 'readout.change'), dailyShown === undefined
            ? '—'
            : `${Number(dailyShown.pct) >= 0 ? '+' : ''}${Number(dailyShown.pct).toFixed(2)}%`,
          dailyTone === 'up' ? 'is-up' : dailyTone === 'down' ? 'is-down' : undefined),
          ro(tx(t, 'readout.volume'), dailyShown === undefined
            ? '—'
            : `${formatLots(dailyShown.volume)} ${tx(t, 'unit.lots')}`),
          ro(tx(t, 'readout.turnover'), dailyShown === undefined || !(Number(dailyShown.turnover) > 0)
            ? '—'
            : `${Number(dailyShown.turnover).toFixed(2)}%`))
        : h('div', { key: 'readout', className: `dsh-zt-float__readout is-minute${boundedHover !== undefined ? ' is-hover' : ''}` },
          ro(tx(t, 'readout.time'), shown?.[0] ?? '—'),
          ro(tx(t, 'readout.price'), priceTextOf(shown === undefined ? undefined : Number(shown[1]), row.kind), priceTone === 'up' ? 'is-up' : priceTone === 'down' ? 'is-down' : undefined),
          ro(tx(t, 'readout.change'), hoverPct === undefined ? '—' : pctText(hoverPct),
            hoverTone === 'up' ? 'is-up' : hoverTone === 'down' ? 'is-down' : undefined),
          ro(tx(t, 'readout.avg'), priceTextOf(shown === undefined ? undefined : Number(shown[2]), row.kind)),
          ro(tx(t, 'readout.volume'), shown === undefined ? '—' : `${formatLots(shown[3])} ${tx(t, 'unit.lots')}`)),
      view === 'daily' ? null : h('div', {
        key: 'macd',
        className: `dsh-zt-float__readout is-macd${boundedHover !== undefined ? ' is-hover' : ''}`,
      },
      ro(tx(t, 'readout.dif'), macdText(macd.dif[shownIndex]), undefined, 'is-dif'),
      ro(tx(t, 'readout.dea'), macdText(macd.dea[shownIndex]), undefined, 'is-dea'),
      ro(tx(t, 'readout.macd'), macdText(macd.histogram[shownIndex]),
        Number(macd.histogram[shownIndex]) >= 0 ? 'is-up' : Number(macd.histogram[shownIndex]) < 0 ? 'is-down' : undefined)),
      h('div', {
        key: 'chart',
        className: `dsh-zt-float__chart${view === 'daily' ? ' is-daily' : ''}`,
        ref: chartRef,
        onMouseDown: onChartMouseDown,
        onMouseMove: onChartMove,
        onMouseUp: onChartMouseUp,
        onMouseLeave: onChartLeave,
        onDoubleClick: view === 'daily' ? resetDailyView : clearMinuteSelection,
      },
      view === 'daily'
        ? daily.loading
          ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.dailyLoading'))
          : daily.data === undefined || dailyRows.length === 0
            ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.dailyError'))
            : h(DailyChart, {
              key: dailyResetKey,
              rows: dailyRows,
              precision: row.kind === 'fund' ? 3 : 2,
              onHover: (index) => setDailyHover((previous) => (previous === index ? previous : index)),
              onLeave: () => setDailyHover(undefined),
              onRangeChange: onDailyRange,
            })
        : state.loading
          ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.loading'))
          : state.data === undefined
            ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.error'))
            : h('div', { dangerouslySetInnerHTML: { __html: chartSvg(state.data, row, boundedHover, macd, selection) } })),
      // Selection bar belongs below the chart: showing it must not shift the
      // chart under the pointer while the drag is in progress. Keyed children
      // keep the chart DOM node stable when this row appears / disappears.
      view === 'minute' && pickStats !== undefined
        ? h('div', {
          key: 'pick',
          className: `dsh-zt-float__pick${dragging ? ' is-dragging' : ''}`,
          'data-from': pickStats.from,
          'data-to': pickStats.to,
        },
        h('span', { className: 'dsh-zt-float__pick-range num' }, tx(t, 'pick.range', { from: pickStats.startTime, to: pickStats.endTime })),
        h('span', { className: 'dsh-zt-float__pick-minutes num' }, tx(t, 'pick.minutes', { n: pickStats.minutes })),
        h('span', { className: 'dsh-zt-float__pick-volume' },
          h('span', { className: 'dsh-zt-float__pick-label' }, tx(t, 'pick.volume')),
          h('b', { className: 'num' }, `${formatLots(pickStats.volume)} ${tx(t, 'unit.lots')}`)),
        h('button', {
          type: 'button',
          className: 'dsh-zt-float__pick-clear',
          title: tx(t, 'pick.clear'),
          'aria-label': tx(t, 'pick.clear'),
          onClick: clearMinuteSelection,
        }, '✕'))
        : null,

      view === 'daily'
        ? h('div', { key: 'legend', className: 'dsh-zt-float__legend is-daily' },
          h('span', null, h('i', { className: 'lg-ma5' }), 'MA5'),
          h('span', null, h('i', { className: 'lg-ma10' }), 'MA10'),
          h('span', null, h('i', { className: 'lg-ma20' }), 'MA20'),
          h('span', null, h('i', { className: 'lg-vol' }), tx(t, 'chart.volume')))
        : h('div', { key: 'legend', className: 'dsh-zt-float__legend' },
          h('span', null, h('i', { className: 'lg-price' }), tx(t, 'chart.intraday')),
          h('span', null, h('i', { className: 'lg-avg' }), tx(t, 'float.avg')),
          h('span', null, h('i', { className: 'lg-prev' }), tx(t, 'float.preClose')),
          h('span', null, h('i', { className: 'lg-vol' }), tx(t, 'chart.volume'))),
      h('div', { key: 'meta', className: 'dsh-zt-float__meta' },
        h('span', null, meta, view === 'minute' && state.stale ? h('span', { className: 'dsh-zt-float__stale' }, ` · ${tx(t, 'float.stale')}`) : null),
        h('span', { className: 'dsh-zt-float__live' }, h('i'), tx(t, view === 'daily' ? 'float.daily' : 'float.live'))))
    }

    /** Exponential moving average over one price series. */
    function emaOf(values, period) {
      const length = Math.max(1, Math.round(period))
      const k = 2 / (length + 1)
      const out = new Array(values.length)
      let previous
      for (let i = 0; i < values.length; i += 1) {
        const value = Number(values[i])
        if (!Number.isFinite(value)) {
          out[i] = previous
          continue
        }
        previous = previous === undefined ? value : previous + (value - previous) * k
        out[i] = previous
      }
      return out
    }

    /**
     * MACD(5,10,3) over the minute closes: DIF = EMA5 − EMA10,
     * DEA = EMA3(DIF), histogram = 2 × (DIF − DEA) as A-share charting does.
     */
    function macdOf(points, fast = 5, slow = 10, signal = 3) {
      const closes = (Array.isArray(points) ? points : []).map((point) => {
        const value = Number(point?.[1])
        return Number.isFinite(value) ? value : undefined
      })
      const emaFast = emaOf(closes, fast)
      const emaSlow = emaOf(closes, slow)
      const dif = closes.map((unused, index) => (
        Number.isFinite(emaFast[index]) && Number.isFinite(emaSlow[index])
          ? emaFast[index] - emaSlow[index]
          : undefined
      ))
      const dea = emaOf(dif, signal)
      const histogram = dif.map((value, index) => (
        Number.isFinite(value) && Number.isFinite(dea[index]) ? (value - dea[index]) * 2 : undefined
      ))
      return { dif, dea, histogram }
    }

    /** MACD numbers are small for cheap stocks and large for indices. */
    function macdText(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      const abs = Math.abs(value)
      return value.toFixed(abs >= 100 ? 2 : abs >= 1 ? 3 : 4)
    }

    /**
     * Map a clientX coordinate on the intraday chart box to the nearest minute
     * slot (`0..240` = 09:30..15:00), clamped to the available points. Pure.
     */
    function minuteIndexFromX(clientX, left, width, total) {
      if (!(total > 0) || !(width > 12)) return undefined
      const inner = width - 12
      const ratio = Math.max(0, Math.min(1, (clientX - left - 6) / inner))
      const slot = Math.round((((ratio * 288) - 6) / 276) * 240)
      return Math.max(0, Math.min(total - 1, slot))
    }

    /**
     * Total volume (same 手 units as each minute point's `[3]`) for the
     * selected inclusive minute range, plus its time labels and minute count.
     * The range is clamped to the available points and accepts reversed
     * `{ from, to }` input. Pure: exported for tests.
     */
    function minuteSelectionStats(points, range) {
      if (!Array.isArray(points) || points.length === 0 || range === undefined || range === null) return undefined
      const a = Number(range.from)
      const b = Number(range.to)
      if (!Number.isFinite(a) || !Number.isFinite(b)) return undefined
      const last = points.length - 1
      let from = Math.max(0, Math.min(last, Math.round(a)))
      let to = Math.max(0, Math.min(last, Math.round(b)))
      if (from > to) {
        const swap = from
        from = to
        to = swap
      }
      let volume = 0
      for (let index = from; index <= to; index += 1) {
        const value = Number(points[index]?.[3])
        if (Number.isFinite(value) && value > 0) volume += value
      }
      return {
        from,
        to,
        startTime: String(points[from]?.[0] ?? ''),
        endTime: String(points[to]?.[0] ?? ''),
        minutes: to - from + 1,
        volume: Math.round(volume * 100) / 100,
      }
    }

    /** Minute line + average + previous close + volume + MACD, drawn as plain SVG. */
    function chartSvg(timeline, row, hoverIndex, macd, selection) {
      const points = timeline?.points ?? []
      const derivedPreClose = row !== undefined && typeof row.price === 'number' && typeof row.pct === 'number' && row.pct > -99
        ? row.price / (1 + row.pct / 100)
        : 0
      const preClose = Number(timeline?.preClose) || derivedPreClose
      const width = 288
      const height = 172
      const padTop = 8
      const priceHeight = 82
      const volTop = padTop + priceHeight + 4
      const volHeight = 16
      const macdTop = volTop + volHeight + 4
      const macdHeight = 40
      const macdCenter = macdTop + macdHeight / 2
      const closes = points.map((point) => Number(point[1])).filter((value) => Number.isFinite(value))
      const avgs = points.map((point) => Number(point[2])).filter((value) => Number.isFinite(value))
      if (closes.length === 0) return '<div class="dsh-zt-float__placeholder">—</div>'
      const all = [preClose, ...closes, ...avgs].filter((value) => Number.isFinite(value) && value > 0)
      let min = Math.min(...all)
      let max = Math.max(...all)
      if (!(max > min)) {
        min = Math.min(...all) * 0.995
        max = Math.max(...all) * 1.005
      }
      const pad = (max - min) * 0.12
      min -= pad
      max += pad
      const totalSlots = 241
      const x = (index) => 6 + (index / (totalSlots - 1)) * (width - 12)
      const y = (value) => padTop + (1 - (value - min) / (max - min)) * priceHeight
      const pathOf = (values) => values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
      const pricePath = pathOf(closes)
      const avgPath = pathOf(avgs)
      const last = closes[closes.length - 1]
      const up = preClose > 0
        ? last >= preClose
        : (typeof row?.pct === 'number' ? row.pct >= 0 : true)
      const color = up ? 'var(--dsh-zt-up)' : 'var(--dsh-zt-down)'
      const areaPath = `${pricePath} L${x(closes.length - 1).toFixed(1)},${(padTop + priceHeight).toFixed(1)} L${x(0).toFixed(1)},${(padTop + priceHeight).toFixed(1)} Z`
      const maxVolume = Math.max(...points.map((point) => Number(point[3]) || 0), 1)
      const boundedHover = typeof hoverIndex === 'number' && hoverIndex >= 0 && hoverIndex < points.length
        ? hoverIndex
        : -1
      // Drag-selected time range: translucent band across price/volume/MACD.
      const pick = (() => {
        if (selection === undefined || selection === null) return undefined
        const a = Number(selection.from)
        const b = Number(selection.to)
        if (!Number.isFinite(a) || !Number.isFinite(b)) return undefined
        const last = points.length - 1
        const from = Math.max(0, Math.min(last, Math.round(a)))
        const to = Math.max(0, Math.min(last, Math.round(b)))
        return { from: Math.min(from, to), to: Math.max(from, to) }
      })()
      const inPick = (index) => pick !== undefined && index >= pick.from && index <= pick.to
      const bars = points.map((point, index) => {
        const volume = Number(point[3]) || 0
        const barHeight = Math.max(1, (volume / maxVolume) * volHeight)
        const previous = index === 0 ? preClose : Number(points[index - 1][1])
        const fill = Number(point[1]) >= previous ? 'var(--dsh-zt-up)' : 'var(--dsh-zt-down)'
        const opacity = index === boundedHover ? '.95' : inPick(index) ? '.9' : '.55'
        return `<rect x="${(x(index) - 0.9).toFixed(1)}" y="${(volTop + volHeight - barHeight).toFixed(1)}" width="1.8" height="${barHeight.toFixed(1)}" rx="0.6" fill="${fill}" opacity="${opacity}"/>`
      }).join('')
      const series = macd ?? macdOf(points)
      const finiteMacd = [...series.dif, ...series.dea, ...series.histogram].filter((value) => Number.isFinite(value))
      const macdMax = Math.max(0.0001, ...finiteMacd.map((value) => Math.abs(value)))
      const macdScale = (macdHeight / 2 - 2) / macdMax
      const mi = (value) => macdCenter - value * macdScale
      const macdBars = points.map((point, index) => {
        const value = series.histogram[index]
        if (!Number.isFinite(value)) return ''
        const vy = mi(value)
        const top = Math.min(macdCenter, vy)
        const barHeight = Math.max(0.6, Math.abs(macdCenter - vy))
        const fill = value >= 0 ? 'var(--dsh-zt-up)' : 'var(--dsh-zt-down)'
        const opacity = index === boundedHover ? '.95' : inPick(index) ? '.9' : '.5'
        return `<rect x="${(x(index) - 0.9).toFixed(1)}" y="${top.toFixed(1)}" width="1.8" height="${barHeight.toFixed(1)}" rx="0.5" fill="${fill}" opacity="${opacity}"/>`
      }).join('')
      const macdLine = (values, stroke, opacity) => {
        const segments = []
        let started = false
        for (let index = 0; index < values.length; index += 1) {
          const value = values[index]
          if (!Number.isFinite(value)) {
            started = false
            continue
          }
          segments.push(`${started ? 'L' : 'M'}${x(index).toFixed(1)},${mi(value).toFixed(1)}`)
          started = true
        }
        return segments.length === 0 ? '' : `<path d="${segments.join(' ')}" fill="none" stroke="${stroke}" stroke-width="1" opacity="${opacity}" stroke-linejoin="round"/>`
      }
      const pickOverlay = pick === undefined ? '' : (() => {
        const left = Math.max(6, x(pick.from) - 2.4)
        const right = Math.min(width - 6, x(pick.to) + 2.4)
        const plotBottom = macdTop + macdHeight
        const top = padTop
        return `<rect class="dsh-zt-svg__pick" data-from="${pick.from}" data-to="${pick.to}" x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${Math.max(2, right - left).toFixed(1)}" height="${(plotBottom - top).toFixed(1)}" rx="1.5" fill="var(--dsw-alias-brand-primary, #4d6bfe)" opacity=".13"/>`
          + `<line class="dsh-zt-svg__pick-edge" x1="${left.toFixed(1)}" y1="${top.toFixed(1)}" x2="${left.toFixed(1)}" y2="${plotBottom.toFixed(1)}" stroke="var(--dsw-alias-brand-primary, #4d6bfe)" stroke-width=".9" opacity=".75"/>`
          + `<line class="dsh-zt-svg__pick-edge" x1="${right.toFixed(1)}" y1="${top.toFixed(1)}" x2="${right.toFixed(1)}" y2="${plotBottom.toFixed(1)}" stroke="var(--dsw-alias-brand-primary, #4d6bfe)" stroke-width=".9" opacity=".75"/>`
      })()
      const crosshair = boundedHover < 0 ? '' : (() => {
        const point = points[boundedHover]
        const cx = x(boundedHover).toFixed(1)
        const price = Number(point[1])
        const avg = Number(point[2])
        const tone = Number.isFinite(preClose) && preClose > 0
          ? (price >= preClose ? 'var(--dsh-zt-up)' : 'var(--dsh-zt-down)')
          : color
        const dotPrice = Number.isFinite(price)
          ? `<circle cx="${cx}" cy="${y(price).toFixed(1)}" r="2.6" fill="${tone}" stroke="var(--dsw-alias-bg-layer-1)" stroke-width="1"/>`
          : ''
        const dotAvg = Number.isFinite(avg)
          ? `<circle cx="${cx}" cy="${y(avg).toFixed(1)}" r="2" fill="var(--dsh-zt-warn)" stroke="var(--dsw-alias-bg-layer-1)" stroke-width=".8"/>`
          : ''
        const dif = series.dif[boundedHover]
        const dea = series.dea[boundedHover]
        const dotDif = Number.isFinite(dif)
          ? `<circle cx="${cx}" cy="${mi(dif).toFixed(1)}" r="2" fill="var(--dsh-zt-warn)" stroke="var(--dsw-alias-bg-layer-1)" stroke-width=".8"/>`
          : ''
        const dotDea = Number.isFinite(dea)
          ? `<circle cx="${cx}" cy="${mi(dea).toFixed(1)}" r="2" fill="#4d6bfe" stroke="var(--dsw-alias-bg-layer-1)" stroke-width=".8"/>`
          : ''
        return `<line x1="${cx}" y1="${padTop}" x2="${cx}" y2="${(macdTop + macdHeight).toFixed(1)}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.8" stroke-dasharray="2 2" opacity=".6"/>${dotPrice}${dotAvg}${dotDif}${dotDea}`
      })()
      const grid = [0.25, 0.5, 0.75].map((ratio) => {
        const gy = (padTop + ratio * priceHeight).toFixed(1)
        return `<line x1="6" y1="${gy}" x2="${width - 6}" y2="${gy}" stroke="var(--dsw-alias-border-l1)" stroke-width="1"/>`
      }).join('')
      const label = (text, lx, ly, anchor) => `<text x="${lx}" y="${ly}" fill="var(--dsw-alias-label-secondary)" font-size="8.5" text-anchor="${anchor ?? 'start'}">${text}</text>`
      const axisPrice = (value) => Number(value).toFixed(row?.kind === 'fund' ? 3 : 2)
      return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="intraday">
        ${grid}
        ${pickOverlay}
        <line x1="6" y1="${y(preClose).toFixed(1)}" x2="${width - 6}" y2="${y(preClose).toFixed(1)}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.8" stroke-dasharray="3 3" opacity=".55"/>
        <path d="${areaPath}" fill="${color}" opacity=".1"/>
        <path d="${avgPath}" fill="none" stroke="var(--dsh-zt-warn)" stroke-width="1" opacity=".9"/>
        <path d="${pricePath}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${x(closes.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="2.2" fill="${color}"/>
        ${bars}
        <line x1="6" y1="${macdCenter.toFixed(1)}" x2="${width - 6}" y2="${macdCenter.toFixed(1)}" stroke="var(--dsw-alias-border-l1)" stroke-width="1" stroke-dasharray="2 2"/>
        ${macdBars}
        ${macdLine(series.dif, 'var(--dsh-zt-warn)', '.95')}
        ${macdLine(series.dea, '#4d6bfe', '.9')}
        ${crosshair}
        ${label(axisPrice(max), 7, 14)}
        ${label(axisPrice(min), 7, padTop + priceHeight - 2)}
        ${label('MACD(5,10,3)', 7, macdTop + 9)}
        ${label('09:30', 6, height - 4)}
        ${label('11:30/13:00', width / 2, height - 4, 'middle')}
        ${label('15:00', width - 6, height - 4, 'end')}
      </svg>`
    }

    function FlameIcon(props) {
      const size = props?.size ?? 13
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true },
        h('path', { d: 'M13.5 2c.3 3.6-1.8 5.9-3.6 7.9-1.5 1.7-2.9 3.4-2.9 5.6 0 2.6 2 4.5 4.5 4.5S16 18 16 15.5c0-1.2-.4-2.3-1.1-3.3.2 1-.1 1.9-.7 2.6.2-3.2-1.1-5.6-2.6-7.3-.2 1.9-1 3.3-2 4.5.5-2.7.9-5.6 1.9-7.8C12.2 2.9 12.9 2.3 13.5 2Z' }),
        h('path', { d: 'M9 15.2c0-1.9 1.1-3.2 2.2-4.5.6 1.2 1 2.3 1 3.5 0 1.4-1 2.4-2.3 2.4-1 0-1.9-.6-1.9-1.4Z', opacity: 0.55 }))
    }

    /** Arrow up to a bar: pin one watchlist row to the top. */
    function PinIcon(props) {
      const size = props?.size ?? 13
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M5 4h14' }),
      h('path', { d: 'M12 20V9' }),
      h('path', { d: 'm7.5 13 4.5-4.5 4.5 4.5' }))
    }

    function readStoredTab() {
      try {
        const value = window.localStorage?.getItem(`${PACKAGE}:tab`)
        return typeof value === 'string' && /^(b[1-7]|watch|sprint|limitdown)$/.test(value) ? value : 'b2'
      } catch {
        return 'b2'
      }
    }
    function storeTab(key) {
      try { window.localStorage?.setItem(`${PACKAGE}:tab`, key) } catch { /* storage is optional */ }
    }

    /** Direct-code market guess; the search result's QuoteID is preferred. */
    function secidForCode(code) {
      const value = String(code ?? '')
      // Shanghai ETFs/LOFs/REITs are 5xxxxx; Shenzhen funds are 15/16/18xxxx.
      if (/^5/.test(value)) return `1.${value}`
      if (/^1[568]/.test(value)) return `0.${value}`
      return /^6/.test(value) ? `1.${value}` : `0.${value}`
    }

    /**
     * An explicit symbol typed into the add box: `1.000001`, `sh000001`,
     * `sz399001`, `bj899050`. A bare six-digit code is ambiguous (`000001` is
     * both 平安银行 and 上证指数), so it is not resolved here.
     */
    function secidFromInput(text) {
      const value = String(text ?? '').trim()
      const direct = /^([01])\.(\d{6})$/.exec(value)
      if (direct !== null) return `${direct[1]}.${direct[2]}`
      const prefixed = /^(sh|sz|bj)(\d{6})$/i.exec(value)
      if (prefixed === null) return undefined
      // Shanghai is market 1; Shenzhen and Beijing are both market 0.
      return `${prefixed[1].toLowerCase() === 'sh' ? '1' : '0'}.${prefixed[2]}`
    }

    /**
     * Index / stock / fund from the code range, mirroring the Host: Shanghai
     * indices `1.000xxx`, Shenzhen `0.399xxx`, Beijing `0.899xxx`; exchange
     * funds `1.5xxxxx` and `0.15xxxx`/`0.16xxxx`/`0.18xxxx`.
     */
    function kindFromSecid(secid) {
      const match = /^([01])\.(\d{6})$/.exec(String(secid ?? ''))
      if (match === null) return 'stock'
      const [, market, code] = match
      if (market === '1' && code.startsWith('000')) return 'index'
      if (market === '0' && (code.startsWith('399') || code.startsWith('899'))) return 'index'
      if (market === '1' && code.startsWith('5')) return 'fund'
      if (market === '0' && /^1[568]/.test(code)) return 'fund'
      return 'stock'
    }

    /**
     * Map the remote picker watchlist payload (`{ items: [{ code: 'sh600185', name }] }`)
     * to this plugin's watchlist entries. Mirrors the Host's `parseWatchSource`;
     * used by the browser-direct fallback when the Host route is not loaded yet.
     * Pure: exported for tests.
     */
    function parseRemoteWatchlist(payload) {
      const items = Array.isArray(payload?.items) ? payload.items : []
      const seen = new Set()
      const list = []
      for (const item of items) {
        const raw = String(item?.code ?? '').trim().toLowerCase()
        const prefixed = /^(sh|sz|bj)(\d{6})$/.exec(raw)
        let code
        let market
        if (prefixed !== null) {
          code = prefixed[2]
          // Shanghai is market 1; Shenzhen and Beijing are both market 0.
          market = prefixed[1] === 'sh' ? '1' : '0'
        } else if (/^\d{6}$/.test(raw)) {
          code = raw
          market = /^[56]/.test(code) ? '1' : '0'
        } else {
          continue
        }
        const secid = `${market}.${code}`
        if (seen.has(secid)) continue
        seen.add(secid)
        list.push({
          code,
          name: typeof item?.name === 'string' ? item.name : '',
          secid,
          kind: kindFromSecid(secid),
        })
        if (list.length >= MAX_WATCH_ROWS) break
      }
      return list
    }

    /**
     * Remote watchlist via the Host proxy, falling back to a direct GET from the
     * page. The picker API answers with `Access-Control-Allow-Origin: *`, so a
     * refreshed page can still sync while an older Host (without the
     * `watch-source` route) is running; that only needs a DSH restart for the
     * proxy path itself.
     */
    async function fetchRemoteWatchlist() {
      let hostError
      try {
        const result = await post('watch-source', {})
        if (result?.ok === true && Array.isArray(result.items)) return result
        hostError = Object.assign(new Error(result?.error ?? 'watch-source'), { code: 'host-sync' })
      } catch (error) {
        hostError = error
      }
      // No AbortController dependency: race the GET against a manual timeout.
      let timer
      try {
        const response = await Promise.race([
          fetch(REMOTE_WATCHLIST_URL, { method: 'GET', cache: 'no-store' }),
          new Promise((resolvePromise, rejectPromise) => {
            timer = window.setTimeout(() => rejectPromise(new Error('timeout')), REMOTE_SYNC_TIMEOUT_MS)
          }),
        ])
        if (!response.ok) throw new Error(`http-${response.status}`)
        const payload = await response.json()
        if (!Array.isArray(payload?.items)) throw new Error('bad-source')
        return { ok: true, items: parseRemoteWatchlist(payload), source: REMOTE_WATCHLIST_URL, fetchedAt: Date.now(), fallback: true }
      } catch {
        const missingRoute = hostError?.code === 'routes-missing' || hostError?.message === 'http-405'
        throw missingRoute ? Object.assign(new Error('routes-missing'), { code: 'routes-missing' }) : hostError
      } finally {
        window.clearTimeout(timer)
      }
    }

    /** Fresh default groups: the builtin 自选 plus the remote-synced N group. */
    function defaultWatchGroups() {
      return [
        { id: DEFAULT_GROUP_ID, name: '自选', builtin: true },
        { id: REMOTE_GROUP_ID, name: 'N', source: 'remote' },
      ]
    }
    /** Trim and bound a user-entered group name. */
    function cleanWatchGroupName(value) {
      return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 16)
    }
    /**
     * Validate stored groups. The builtin group always exists and stays first;
     * an explicitly stored list is respected, so a deleted N group is not
     * recreated. Pure: exported for tests.
     */
    function normalizeWatchGroups(value) {
      const list = []
      const seen = new Set()
      for (const raw of Array.isArray(value) ? value : []) {
        const id = typeof raw?.id === 'string' ? raw.id : ''
        if (!/^[a-z0-9_-]{1,24}$/.test(id) || seen.has(id)) continue
        if (id === DEFAULT_GROUP_ID) {
          seen.add(id)
          list.push({ id, name: '自选', builtin: true })
          continue
        }
        const name = cleanWatchGroupName(raw?.name)
        if (name === '') continue
        seen.add(id)
        const group = { id, name }
        if (raw?.source === 'remote') {
          group.source = 'remote'
          if (typeof raw?.syncedAt === 'number' && Number.isFinite(raw.syncedAt) && raw.syncedAt > 0) group.syncedAt = raw.syncedAt
        }
        list.push(group)
      }
      const builtin = list.find((group) => group.id === DEFAULT_GROUP_ID)
      if (builtin === undefined) list.unshift({ id: DEFAULT_GROUP_ID, name: '自选', builtin: true })
      else if (list[0] !== builtin) {
        list.splice(list.indexOf(builtin), 1)
        list.unshift(builtin)
      }
      // Dedupe names case-insensitively so the chips stay distinguishable.
      const names = new Set()
      const unique = []
      for (const group of list) {
        const key = group.name.toLowerCase()
        if (names.has(key)) continue
        names.add(key)
        unique.push(group)
        if (unique.length >= MAX_WATCH_GROUPS) break
      }
      return unique
    }
    function readWatchGroups() {
      try {
        const raw = window.localStorage?.getItem(WATCH_GROUPS_KEY)
        if (raw === null || raw === undefined) return defaultWatchGroups()
        return normalizeWatchGroups(JSON.parse(raw))
      } catch {
        return defaultWatchGroups()
      }
    }
    function storeWatchGroups(groups) {
      try { window.localStorage?.setItem(WATCH_GROUPS_KEY, JSON.stringify(groups)) } catch { /* storage is optional */ }
    }
    function readStoredActiveGroup() {
      try {
        const stored = window.localStorage?.getItem(WATCH_GROUP_KEY)
        return typeof stored === 'string' && stored !== '' ? stored : DEFAULT_GROUP_ID
      } catch {
        return DEFAULT_GROUP_ID
      }
    }
    function storeActiveGroup(id) {
      try { window.localStorage?.setItem(WATCH_GROUP_KEY, id) } catch { /* storage is optional */ }
    }
    /**
     * Per-group watchlist sort directions: `{ [groupId]: 'desc' | 'asc' }`.
     * Groups without an entry keep their natural order. The earlier single
     * global value (`pct-desc` / `pct-asc`) migrates onto the default group.
     * Pure: exported for tests.
     */
    function normalizeWatchSorts(value) {
      const map = {}
      if (value === 'pct-desc' || value === 'pct-asc') return { [DEFAULT_GROUP_ID]: value === 'pct-desc' ? 'desc' : 'asc' }
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return map
      for (const [id, direction] of Object.entries(value)) {
        if (/^[a-z0-9_-]{1,24}$/.test(id) && (direction === 'desc' || direction === 'asc')) map[id] = direction
      }
      return map
    }
    function readStoredWatchSorts() {
      try {
        const raw = window.localStorage?.getItem(WATCH_SORT_KEY)
        if (raw === null || raw === undefined || raw === '') return {}
        return normalizeWatchSorts(JSON.parse(raw))
      } catch {
        return {}
      }
    }
    function storeWatchSorts(map) {
      try {
        if (map === null || typeof map !== 'object' || Object.keys(map).length === 0) window.localStorage?.removeItem(WATCH_SORT_KEY)
        else window.localStorage?.setItem(WATCH_SORT_KEY, JSON.stringify(map))
      } catch { /* storage is optional */ }
    }
    /** `HH:MM` in local time for a sync timestamp. */
    function clockText(at) {
      const date = new Date(at)
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }

    /**
     * Visible rows of one group: the pinned entry stays first, the rest follow
     * the group's own sort (`desc` / `asc` by live change; entries without a
     * quote always sink to the bottom; `undefined` keeps the natural order).
     * Pure: exported for tests.
     */
    function orderWatchEntries(entries, quotes, pinned, direction) {
      const list = Array.isArray(entries) ? entries : []
      const pinnedEntry = pinned === undefined ? undefined : list.find((entry) => entry.secid === pinned)
      const rest = pinnedEntry === undefined ? [...list] : list.filter((entry) => entry !== pinnedEntry)
      if (direction === 'desc' || direction === 'asc') {
        const sign = direction === 'desc' ? -1 : 1
        rest.sort((a, b) => {
          const pa = quotes?.[a.secid]?.pct
          const pb = quotes?.[b.secid]?.pct
          const ha = typeof pa === 'number' && Number.isFinite(pa)
          const hb = typeof pb === 'number' && Number.isFinite(pb)
          if (!ha && !hb) return 0
          if (!ha) return 1
          if (!hb) return -1
          return (pa - pb) * sign
        })
      }
      return pinnedEntry === undefined ? rest : [pinnedEntry, ...rest]
    }

    /** Stored watchlist entries across groups; older rows migrate into the builtin group. */
    function readWatchlist() {
      try {
        const raw = window.localStorage?.getItem(WATCH_KEY)
        const parsed = raw === null || raw === undefined ? [] : JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        const seen = new Set()
        const list = []
        for (const item of parsed) {
          const code = String(item?.code ?? '')
          if (!/^\d{6}$/.test(code)) continue
          const secid = typeof item?.secid === 'string' && /^\d\.\d{6}$/.test(item.secid) && item.secid.slice(2) === code
            ? item.secid
            : secidForCode(code)
          const group = typeof item?.group === 'string' && /^[a-z0-9_-]{1,24}$/.test(item.group) ? item.group : DEFAULT_GROUP_ID
          const key = `${group}\u0000${secid}`
          if (seen.has(key)) continue
          seen.add(key)
          const entry = {
            code,
            name: typeof item?.name === 'string' ? item.name : '',
            secid,
            kind: (item?.kind === 'index' || item?.kind === 'stock' || item?.kind === 'fund') ? item.kind : kindFromSecid(secid),
            group,
          }
          if (item?.source === 'remote') entry.source = 'remote'
          list.push(entry)
          if (list.length >= MAX_WATCH_ROWS) break
        }
        return list
      } catch {
        return []
      }
    }
    function storeWatchlist(list) {
      try { window.localStorage?.setItem(WATCH_KEY, JSON.stringify(list)) } catch { /* storage is optional */ }
    }

    /**
     * The pinned watchlist entry restored from storage. The key holds a secid;
     * a six-digit code written by an earlier version resolves to the first
     * watchlist entry with that code (stocks come first in the old data).
     */
    function readPinnedEntry() {
      try {
        const stored = window.localStorage?.getItem(PIN_KEY)
        if (typeof stored !== 'string' || stored === '') return undefined
        const list = readWatchlist()
        const hit = /^\d\.\d{6}$/.test(stored)
          ? list.find((entry) => entry.secid === stored)
          : /^\d{6}$/.test(stored)
            ? list.find((entry) => entry.code === stored && entry.kind !== 'index') ?? list.find((entry) => entry.code === stored)
            : undefined
        if (hit === undefined) {
          storePinned(undefined)
          return undefined
        }
        // Upgrade the stored key so the next load is unambiguous.
        storePinned(hit.secid)
        return hit
      } catch {
        return undefined
      }
    }

    // -----------------------------------------------------------------------
    // Styles
    // -----------------------------------------------------------------------

    const CSS = `
.dsh-zt-trigger, .dsh-zt-panel, .dsh-zt-float {
  --dsh-zt-up: var(--dsw-alias-state-error-primary, #e5484d);
  --dsh-zt-down: var(--dsw-alias-state-success-primary, #0d9f74);
  --dsh-zt-warn: var(--dsw-alias-state-warn-primary, #d97706);
}
.dsh-zt-trigger {
  display: inline-flex; align-items: center; gap: 6px; flex: none; height: 28px; padding: 0 8px; margin-right: 2px;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); border-radius: 8px; background: transparent;
  color: var(--dsw-alias-label-primary, #1d2129); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap;
}
.dsh-zt-trigger:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-trigger.is-open { background: var(--dsw-alias-bg-layer-2, #eef0f4); border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dsh-zt-trigger svg { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-trigger-wrap { display: inline-flex; align-items: center; gap: 1px; flex: none; position: relative; }
.dsh-zt-trigger-wrap .dsh-zt-trigger { margin-right: 0; }
.dsh-zt-trigger__toggle {
  appearance: none; display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 22px; height: 26px; padding: 0; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); cursor: pointer; opacity: .55;
  transition: opacity .12s ease, background .12s ease, color .12s ease;
}
.dsh-zt-trigger__toggle:hover { opacity: 1; color: var(--dsw-alias-label-primary, #1d2129); background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-trigger__toggle:focus-visible { opacity: 1; outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 1px; }
.dsh-zt-trigger__toggle.is-restore { opacity: .6; }
.dsh-zt-trigger__toggle.is-restore:hover { opacity: 1; }
.dsh-zt-trigger__badge {
  font-size: 10px; line-height: 1; padding: 3px 5px; border-radius: 5px; font-weight: 600;
  color: var(--dsw-alias-state-error-primary, #e5484d);
  background: rgba(229,72,77,.1);
}
.dsh-zt-trigger__chev { display: inline-flex; color: var(--dsw-alias-label-secondary, #6b7280); transition: transform .15s ease; }
.dsh-zt-trigger.is-open .dsh-zt-trigger__chev { transform: rotate(180deg); }
.dsh-zt-trigger__pin { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 200px; overflow: hidden; }
.dsh-zt-trigger__pin-name {
  max-width: 78px; overflow: hidden; text-overflow: ellipsis; font-weight: 600;
  color: var(--dsw-alias-label-primary, #1d2129);
}
@media (max-width: 1100px) { .dsh-zt-trigger__pin-name { display: none; } }
.dsh-zt-trigger__pin-price { font-variant-numeric: tabular-nums; }
.dsh-zt-trigger__pin-pct { font-variant-numeric: tabular-nums; font-weight: 600; }
.dsh-zt-trigger__pin-pct.is-up { color: var(--dsh-zt-up); }
.dsh-zt-trigger__pin-pct.is-down { color: var(--dsh-zt-down); }
.dsh-zt-trigger__pin-pct.is-flat { color: var(--dsw-alias-label-secondary, #6b7280); }

.dsh-zt-panel {
  position: fixed; z-index: 120; display: flex; flex-direction: column; overflow: hidden;
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 14px;
  box-shadow: 0 24px 64px rgba(15,23,42,.18), 0 3px 10px rgba(15,23,42,.08);
  animation: dsh-zt-drop .16s cubic-bezier(.2,.8,.3,1);
}
@keyframes dsh-zt-drop { from { opacity: 0; transform: translateY(-6px) scale(.995); } to { opacity: 1; transform: none; } }

.dsh-zt-head { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; row-gap: 6px; padding: 10px 14px 8px; flex: none; }
.dsh-zt-head__mark {
  width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; flex: none; color: #fff;
  background: var(--dsw-alias-state-error-primary, #e5484d);
}
.dsh-zt-head__title { font-size: 13.5px; font-weight: 650; white-space: nowrap; }
.dsh-zt-head__date {
  font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); padding: 3px 7px; border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-head__market {
  font-size: 10px; padding: 3px 6px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2, #eef0f4);
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-head__market.is-open { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-head__prev {
  font-size: 9.5px; line-height: 1; padding: 4px 6px; border-radius: 5px;
  color: var(--dsw-alias-state-warn-primary, #d97706);
  background: rgba(217, 119, 6, .1);
  border: 1px solid rgba(217, 119, 6, .22);
  white-space: nowrap;
}
.dsh-zt-prevnotice {
  flex: none; display: flex; align-items: center; gap: 8px;
  padding: 7px 14px; font-size: 10.5px; line-height: 1.45;
  color: var(--dsw-alias-state-warn-primary, #d97706);
  background: rgba(217, 119, 6, .07);
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-head__stats { display: flex; align-items: center; gap: 14px; margin-left: 6px; }
.dsh-zt-stat { display: inline-flex; align-items: baseline; gap: 5px; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-stat__value { font-size: 12.5px; font-weight: 650; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-stat__value.is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-stat__value.is-warn { color: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-head__spacer { flex: 1; }
.dsh-zt-breadth { display: flex; align-items: center; gap: 10px; flex: none; margin-right: 4px; }
.dsh-zt-breadth__item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; font-size: 10.5px; }
.dsh-zt-breadth__market { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; font-size: 10.5px; }
.dsh-zt-breadth__name { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-breadth__pct { font-size: 11.5px; font-weight: 650; }
.dsh-zt-breadth__pct.is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-breadth__pct.is-down { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-breadth__pct.is-flat { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-breadth__counts { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; }
.dsh-zt-breadth__counts i { font-style: normal; font-variant-numeric: tabular-nums; }
.dsh-zt-breadth__counts .is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-breadth__counts .is-down { color: var(--dsw-alias-state-success-primary, #0d9f74); }
/* The whole-market counts are the point of this block, so they stay; the index
   changes are the first thing to go when the header gets tight. */
@media (max-width: 980px) { .dsh-zt-breadth__item { display: none; } }
@media (max-width: 700px) { .dsh-zt-breadth { display: none; } }
.dsh-zt-close {
  width: 26px; height: 26px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary, #6b7280);
  cursor: pointer; display: grid; place-items: center; font-size: 14px;
}
.dsh-zt-close:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }

.dsh-zt-tabs {
  display: flex; align-items: stretch; gap: 2px; padding: 0 12px; flex: none; overflow-x: auto; scrollbar-width: none;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-tabs::-webkit-scrollbar { display: none; }
.dsh-zt-tab {
  position: relative; display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px;
  border: 0; background: transparent; cursor: pointer; color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit; font-size: 12.5px; white-space: nowrap; border-radius: 7px 7px 0 0;
}
.dsh-zt-tab:hover { color: var(--dsw-alias-label-primary, #1d2129); background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-tab.is-active { color: var(--dsw-alias-state-error-primary, #e5484d); font-weight: 650; }
.dsh-zt-tab.is-active::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px; background: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-tab__count {
  font-size: 10px; line-height: 1; padding: 3px 5px; border-radius: 5px; font-weight: 500;
  background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-tab.is-active .dsh-zt-tab__count { color: var(--dsw-alias-state-error-primary, #e5484d); background: rgba(229,72,77,.1); }
.dsh-zt-tab__count i { font-style: normal; opacity: .6; }
.dsh-zt-tab__count.is-zero { opacity: .55; }

.dsh-zt-themes {
  display: flex; align-items: center; gap: 8px; padding: 5px 14px; flex: none;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  background: var(--dsw-alias-bg-layer-1, #fff);
}
.dsh-zt-themes__label { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; flex: none; }
.dsh-zt-themes__chips { display: flex; align-items: center; gap: 5px; flex: 1; min-width: 0; overflow-x: auto; scrollbar-width: thin; }
.dsh-zt-themes__empty { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); opacity: .75; white-space: nowrap; flex: none; }
.dsh-zt-theme {
  display: inline-flex; align-items: center; gap: 4px; flex: none;
  height: 23px; padding: 0 8px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); font: inherit; font-size: 10.5px;
  white-space: nowrap; cursor: pointer;
}
.dsh-zt-theme b { font-size: 10px; font-weight: 650; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-theme:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-theme.is-active {
  background: rgba(229, 72, 77, .1);
  border-color: var(--dsw-alias-state-error-primary, #e5484d);
  color: var(--dsw-alias-state-error-primary, #e5484d);
}
.dsh-zt-theme.is-active b { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-themes__search {
  width: 132px; height: 24px; padding: 0 8px; flex: none;
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 10.5px; outline: none;
}
.dsh-zt-themes__search::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: .75; }
.dsh-zt-themes__search:focus { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dsh-zt-themefilter {
  display: flex; align-items: center; gap: 8px; flex: none;
  padding: 5px 14px; font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280);
  background: rgba(229, 72, 77, .05);
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-themefilter__cand { opacity: .8; }
.dsh-zt-themefilter__clear {
  margin-left: auto; height: 20px; padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); border-radius: 5px;
  background: transparent; color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 10px; cursor: pointer;
}
.dsh-zt-emptyfilter { padding: 28px 14px; text-align: center; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11.5px; }

.dsh-zt-watch { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; padding: 10px 14px 0; }
.dsh-zt-watch__groups { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.dsh-zt-watch__group-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.dsh-zt-watch__group-chip {
  display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); border-radius: 7px;
  background: transparent; color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 11px; cursor: pointer; white-space: nowrap;
}
.dsh-zt-watch__group-chip:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-watch__group-chip.is-active {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent);
  font-weight: 600;
}
.dsh-zt-watch__group-chip.is-remote::before {
  content: ''; width: 5px; height: 5px; border-radius: 50%; flex: none;
  background: var(--dsw-alias-state-success-primary, #0d9f74);
}
.dsh-zt-watch__group-count { font-weight: 500; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); font-variant-numeric: tabular-nums; }
.dsh-zt-watch__group-chip.is-active .dsh-zt-watch__group-count { color: inherit; }
.dsh-zt-watch__group-edit { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.dsh-zt-watch__group-edit.is-rename { flex: 1 1 100%; }
.dsh-zt-watch__group-input {
  height: 26px; width: 150px; padding: 0 8px; outline: none; box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 11px;
}
.dsh-zt-watch__group-input:focus { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dsh-zt-watch__button.dsh-zt-watch__group-ok { height: 26px; padding: 0 10px; font-size: 11px; }
.dsh-zt-watch__group-add, .dsh-zt-watch__group-action {
  height: 26px; padding: 0 8px; flex: none; border: 1px dashed var(--dsw-alias-border-l2, #d4d8df); border-radius: 7px;
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit; font-size: 10.5px; cursor: pointer; white-space: nowrap;
}
.dsh-zt-watch__group-add:hover, .dsh-zt-watch__group-action:hover { color: var(--dsw-alias-label-primary, #1d2129); background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-watch__group-add[disabled], .dsh-zt-watch__group-action[disabled] { opacity: .5; cursor: default; }
.dsh-zt-watch__group-action { border-style: solid; border-color: transparent; }
.dsh-zt-watch__group-action.is-danger:hover { color: var(--dsw-alias-state-error-primary, #e5484d); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 10%, transparent); }
.dsh-zt-watch__group-action.is-sync { border: 1px solid var(--dsw-alias-border-l2, #d4d8df); color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dsh-zt-watch__group-error { flex: 0 1 auto; font-size: 10.5px; color: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-watch__group-tools { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; flex: none; }
.dsh-zt-watch__sync { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }
.dsh-zt-watch__sync-state { font-variant-numeric: tabular-nums; }
.dsh-zt-watch__sort-head {
  display: inline-flex; align-items: center; justify-content: flex-end; gap: 2px;
  height: 100%; min-width: 0; padding: 0; border: 0; border-radius: 0;
  background: transparent; color: inherit; font: inherit; font-size: 10px; cursor: pointer; white-space: nowrap;
}
.dsh-zt-watch__sort-head:hover { color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-watch__sort-head.is-active { color: var(--dsw-alias-brand-primary, #4d6bfe); font-weight: 600; }
.dsh-zt-watch__sort-head:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: -2px; }
.dsh-zt-watch__sort-arrow { font-size: 9.5px; opacity: .65; line-height: 1; }
.dsh-zt-watch__sort-head.is-active .dsh-zt-watch__sort-arrow { opacity: 1; }
.dsh-zt-watch__add { display: flex; gap: 8px; flex: none; }
.dsh-zt-watch__input {
  flex: 1; height: 30px; padding: 0 10px; outline: none;
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 7px;
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 11.5px;
}
.dsh-zt-watch__input:focus { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dsh-zt-watch__input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: .75; }
.dsh-zt-watch__button {
  height: 30px; padding: 0 14px; flex: none;
  border: 1px solid var(--dsw-alias-brand-primary, #4d6bfe); border-radius: 7px;
  background: var(--dsw-alias-brand-primary, #4d6bfe); color: #fff;
  font: inherit; font-size: 11.5px; cursor: pointer;
}
.dsh-zt-watch__button:hover { opacity: .9; }
.dsh-zt-watch__suggest {
  display: flex; flex-direction: column; gap: 2px; flex: none;
  max-height: 140px; overflow: auto; padding: 4px;
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, #fff);
}
.dsh-zt-watch__suggestion {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  height: 28px; padding: 0 8px; border: 0; border-radius: 5px;
  background: transparent; color: var(--dsw-alias-label-primary, #1d2129);
  font: inherit; font-size: 11px; cursor: pointer; text-align: left;
}
.dsh-zt-watch__suggestion:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-watch__suggestion-main { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-zt-watch__suggestion-name {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dsh-zt-watch__suggestion-code { flex: none; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 10px; }
.dsh-zt-watch__ambiguous {
  flex: none; font-size: 10.5px; line-height: 1.4;
  color: var(--dsw-alias-state-warn-primary, #d97706);
}
.dsh-zt-watch__table { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; }
.dsh-zt-watch__row {
  display: grid; grid-template-columns: minmax(0, 1fr) 84px 84px 84px 28px 28px;
  align-items: center; gap: 8px; min-height: 40px; padding: 4px 4px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-watch__row.is-stock { min-height: 54px; padding-top: 5px; padding-bottom: 5px; }
.dsh-zt-watch__row.is-pinned { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 6%, transparent); }
.dsh-zt-watch__head {
  height: 30px; min-height: 30px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
  position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1, #fff);
}
.dsh-zt-watch__head .r { text-align: right; }
.dsh-zt-watch__stock { display: flex; flex-direction: column; justify-content: center; gap: 3px; min-width: 0; overflow: hidden; }
.dsh-zt-watch__line { display: flex; align-items: center; gap: 7px; min-width: 0; overflow: hidden; }
.dsh-zt-watch__meta { display: flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden; }
.dsh-zt-watch__theme {
  flex: none; font-size: 9px; line-height: 1; padding: 2px 4px; border-radius: 3px; white-space: nowrap;
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent);
}
.dsh-zt-watch__reason {
  display: flex; align-items: center; gap: 4px;
  min-width: 0; flex: 0 1 auto; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-watch__reason-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-zt-watch__reason-date {
  flex: none; font-style: normal; font-size: 9px; padding: 1px 3px; border-radius: 3px;
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
@media (max-width: 720px) {
  .dsh-zt-watch__row { grid-template-columns: minmax(0, 1fr) 58px 64px 64px 26px 26px; gap: 6px; }
  .dsh-zt-watch__code, .dsh-zt-watch__market { display: none; }
}
.dsh-zt-watch__name {
  font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dsh-zt-watch__code { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-watch__market {
  flex: none; font-size: 8.5px; line-height: 1; padding: 2px 4px; border-radius: 3px;
  color: var(--dsw-alias-label-secondary, #6b7280); background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-watch__tag {
  flex: none; font-size: 8.5px; line-height: 1; padding: 2px 4px; border-radius: 3px; white-space: nowrap;
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 12%, transparent);
}
.dsh-zt-watch__tag.is-index {
  color: var(--dsw-alias-state-warn-primary, #d97706);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 12%, transparent);
}
.dsh-zt-watch__tag.is-fund {
  color: var(--dsw-alias-state-success-primary, #0d9f74);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #0d9f74) 12%, transparent);
}
.dsh-zt-watch__hint { flex: none; font-size: 10.5px; line-height: 1.4; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-watch__pin-head { text-align: center; white-space: nowrap; }
.dsh-zt-watch__price { text-align: right; font-size: 12px; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-watch__pct { text-align: right; font-size: 12px; }
.dsh-zt-watch__cap { text-align: right; font-size: 11.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-watch__pin {
  width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); cursor: pointer; display: grid; place-items: center;
}
.dsh-zt-watch__pin:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-watch__pin.is-on {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 12%, transparent);
}
.dsh-zt-watch__pin:focus-visible, .dsh-zt-watch__remove:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 1px;
}
.dsh-zt-watch__remove {
  width: 24px; height: 24px; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; cursor: pointer;
}
.dsh-zt-watch__remove:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }

.dsh-zt-sprintview { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 6px; padding: 10px 14px 0; }
.dsh-zt-sprint__bar { display: flex; align-items: center; gap: 8px; flex: none; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-sprint__note { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-zt-sprint__spacer { flex: 1; }
.dsh-zt-sprint__count { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }
.dsh-zt-sprint { flex: 1; min-height: 0; overflow-y: auto; overflow-x: auto; scrollbar-width: thin; border-top: 1px solid var(--dsw-alias-border-l1, #e4e6eb); }
.dsh-zt-sprint__row {
  display: grid; grid-template-columns: 200px 64px 72px 76px 72px minmax(0, 1fr);
  align-items: center; gap: 8px; height: 42px; padding: 0 4px; min-width: 760px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-sprint__row > * { min-width: 0; }
.dsh-zt-sprint__row:not(.dsh-zt-sprint__head):hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-sprint__head {
  height: 30px; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
  position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1, #fff);
}
.dsh-zt-sprint__head .r { text-align: right; }
.dsh-zt-sprint__stock { display: flex; align-items: center; gap: 7px; min-width: 0; }
.dsh-zt-sprint__name {
  font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dsh-zt-sprint__code { font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-sprint__board {
  flex: none; font-size: 9px; line-height: 1; padding: 2px 5px; border-radius: 3px;
  color: var(--dsw-alias-state-warn-primary, #d97706); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 12%, transparent);
}
.dsh-zt-sprint__price { text-align: right; font-size: 12px; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-sprint__pct { text-align: right; font-size: 12px; }
.dsh-zt-sprint__cap { text-align: right; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); font-variant-numeric: tabular-nums; }
.dsh-zt-sprint__gap { text-align: right; font-size: 11.5px; color: var(--dsw-alias-state-warn-primary, #d97706); font-variant-numeric: tabular-nums; }
.dsh-zt-sprint__reason { display: flex; align-items: center; gap: 5px; min-width: 0; overflow: hidden; }
.dsh-zt-sprint__reason .dsh-zt-tag { flex: none; }
.dsh-zt-sprint__reason-text {
  flex: 1; min-width: 0; font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dsh-zt-sprint__reason-text.is-muted { opacity: .55; }
.dsh-zt-chip.is-sprint {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 14%, transparent);
}
.dsh-zt-chip.is-watch {
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-chip.is-limitdown {
  color: var(--dsw-alias-state-success-primary, #0d9f74);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #0d9f74) 14%, transparent);
}

.dsh-zt-limitdownview { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 6px; padding: 10px 14px 0; }
.dsh-zt-limitdown__bar { display: flex; align-items: center; gap: 8px; flex: none; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-limitdown__note { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-zt-limitdown__spacer { flex: 1; }
.dsh-zt-limitdown__stats,
.dsh-zt-limitdown__count { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }
.dsh-zt-limitdown__count { color: var(--dsw-alias-label-primary, #1d2129); font-weight: 600; }
.dsh-zt-limitdown { flex: 1; min-height: 0; overflow-y: auto; overflow-x: auto; scrollbar-width: thin; border-top: 1px solid var(--dsw-alias-border-l1, #e4e6eb); }
.dsh-zt-limitdown__row {
  display: grid; grid-template-columns: 180px 64px 72px 76px 58px 50px 124px minmax(0, 1fr);
  align-items: center; gap: 8px; height: 42px; padding: 0 4px; min-width: 820px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-limitdown__row > * { min-width: 0; }
.dsh-zt-limitdown__row:not(.dsh-zt-limitdown__head):hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-limitdown__head {
  height: 30px; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
  position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1, #fff);
}
.dsh-zt-limitdown__head .r { text-align: right; }
.dsh-zt-limitdown__stock { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-zt-limitdown__name {
  font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dsh-zt-limitdown__code { font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-limitdown__state {
  flex: none; font-size: 9px; line-height: 1; padding: 2px 5px; border-radius: 3px;
}
.dsh-zt-limitdown__state.is-sealed {
  color: var(--dsw-alias-state-success-primary, #0d9f74);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #0d9f74) 12%, transparent);
}
.dsh-zt-limitdown__state.is-opened {
  color: var(--dsw-alias-state-warn-primary, #d97706);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 12%, transparent);
}
.dsh-zt-limitdown__price { text-align: right; font-size: 12px; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-limitdown__pct { text-align: right; font-size: 12px; }
.dsh-zt-limitdown__cap { text-align: right; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); font-variant-numeric: tabular-nums; }
.dsh-zt-limitdown__days,
.dsh-zt-limitdown__opens { text-align: right; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); font-variant-numeric: tabular-nums; }
.dsh-zt-limitdown__seal { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; font-size: 10px; line-height: 1.25; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-limitdown__seal b { font-size: 11px; font-weight: 600; color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-limitdown__industry {
  font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.dsh-zt-toolbar {
  display: flex; align-items: center; gap: 8px; padding: 7px 14px; flex: none;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb); background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-toolbar__summary { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); display: flex; align-items: center; gap: 8px; white-space: nowrap; overflow: hidden; }
.dsh-zt-legend { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-legend i { width: 7px; height: 7px; border-radius: 2px; display: inline-block; margin-left: 4px; }
.dsh-zt-legend .lg-up { background: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-legend .lg-grey { background: var(--dsw-alias-label-secondary, #6b7280); opacity: .5; }
.dsh-zt-legend .lg-broken { background: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-toolbar__spacer { flex: 1; }
.dsh-zt-sortgroup { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1, #fff); gap: 2px; }
.dsh-zt-sort {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px; border: 0; border-radius: 6px;
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280); font: inherit; font-size: 11px; cursor: pointer; white-space: nowrap;
}
.dsh-zt-sort:hover { color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-sort.is-on { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-sort.is-on .dsh-zt-sort__dir { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-refresh {
  display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); background: var(--dsw-alias-bg-layer-1, #fff);
  color: var(--dsw-alias-label-primary, #1d2129); font: inherit; font-size: 11px; cursor: pointer;
}
.dsh-zt-refresh:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-refresh[disabled] { opacity: .65; cursor: default; }
.dsh-zt-auto {
  height: 26px; padding: 0 8px; border-radius: 7px; border: 1px dashed var(--dsw-alias-border-l2, #d4d8df);
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280); font: inherit; font-size: 10.5px; cursor: pointer;
}
.dsh-zt-auto.is-on { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-auto.is-off { display: inline-flex; align-items: center; cursor: default; opacity: .7; }
.dsh-zt-spin { animation: dsh-zt-spin .7s linear infinite; }
@keyframes dsh-zt-spin { to { transform: rotate(360deg); } }

.dsh-zt-body { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; }
.dsh-zt-rows { min-width: 900px; }
.dsh-zt-grid { display: grid; grid-template-columns: 208px 78px 84px 62px 78px minmax(200px, 1fr) 70px 86px; align-items: center; min-width: 900px; }
.dsh-zt-thead {
  position: sticky; top: 0; z-index: 2; height: 32px; padding: 0 14px;
  background: var(--dsw-alias-bg-layer-1, #fff); border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); font-weight: 500;
}
.dsh-zt-thead > span { padding-right: 8px; }
.dsh-zt-thead .r { text-align: right; }
.dsh-zt-row {
  height: 41px; padding: 0 14px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  cursor: default; transition: background .1s ease;
}
.dsh-zt-row:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-row.is-grey { opacity: .46; }
.dsh-zt-row.is-grey:hover { opacity: .62; }
.dsh-zt-name { display: flex; align-items: center; gap: 7px; min-width: 0; padding-right: 8px; }
.dsh-zt-name__main { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.dsh-zt-name__title { font-size: 12.5px; font-weight: 600; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-zt-name__sub { font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); line-height: 1.2; white-space: nowrap; }
.dsh-zt-chip { font-size: 9.5px; line-height: 1; padding: 3px 5px; border-radius: 4px; flex: none; font-weight: 500; background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-chip.is-promoted { color: var(--dsw-alias-state-error-primary, #e5484d); background: rgba(229,72,77,.1); }
.dsh-zt-chip.is-failed { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-chip.is-broken { color: var(--dsw-alias-state-warn-primary, #d97706); background: rgba(217,119,6,.12); }
.dsh-zt-chip.is-auction {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df);
}
.dsh-zt-price { text-align: right; font-size: 12px; padding-right: 8px; }
.dsh-zt-pct { text-align: right; font-size: 12px; font-weight: 600; padding-right: 8px; }
.dsh-zt-pct.is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-pct.is-down { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-pct.is-flat { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-board { font-size: 11.5px; color: var(--dsw-alias-label-secondary, #6b7280); padding-right: 8px; }
.dsh-zt-board b { color: var(--dsw-alias-state-error-primary, #e5484d); font-weight: 650; }
.dsh-zt-board.is-muted { font-size: 11px; }
.dsh-zt-cap { text-align: right; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); padding-right: 8px; }
.dsh-zt-reason { display: flex; align-items: center; gap: 5px; min-width: 0; padding-right: 10px; }
.dsh-zt-tag {
  flex: none; font-size: 9.5px; line-height: 1; padding: 3px 5px; border-radius: 4px; white-space: nowrap;
  color: var(--dsw-alias-state-error-primary, #e5484d); background: rgba(229,72,77,.09);
}
.dsh-zt-reason__text { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-zt-time { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); padding-right: 8px; }
.dsh-zt-fund { text-align: right; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-empty { padding: 56px 16px; text-align: center; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; }

.dsh-zt-foot {
  flex: none; display: flex; align-items: center; gap: 7px; padding: 6px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, #e4e6eb); background: var(--dsw-alias-bg-layer-2, #eef0f4);
  font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-foot__dot { width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-state-success-primary, #0d9f74); flex: none; }
.dsh-zt-foot__text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-zt-notice {
  flex: none; display: flex; align-items: center; gap: 8px; padding: 6px 14px; font-size: 10.5px;
  color: var(--dsw-alias-state-warn-primary, #d97706); background: rgba(217,119,6,.08);
}
.dsh-zt-notice__retry { border: 1px solid currentColor; background: transparent; color: inherit; border-radius: 5px; font: inherit; font-size: 10px; height: 20px; padding: 0 7px; cursor: pointer; }
.dsh-zt-status { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; padding: 40px; }
.dsh-zt-spinner { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2, #d4d8df); border-top-color: var(--dsw-alias-label-secondary, #6b7280); animation: dsh-zt-spin .8s linear infinite; }

.dsh-zt-float {
  position: fixed; z-index: 140; border-radius: 12px; overflow: hidden;
  max-width: calc(100vw - 24px);
  background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  box-shadow: 0 16px 40px rgba(15,23,42,.2), 0 2px 6px rgba(15,23,42,.1);
  animation: dsh-zt-pop .12s ease-out;
}
@keyframes dsh-zt-pop { from { opacity: 0; transform: translateY(3px) scale(.985); } to { opacity: 1; transform: none; } }
.dsh-zt-float__head { display: flex; align-items: center; gap: 7px; padding: 9px 11px 5px; }
.dsh-zt-float__name { font-size: 12.5px; font-weight: 650; }
.dsh-zt-float__code { font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-float__spacer { flex: 1; }
.dsh-zt-float__price { text-align: right; }
.dsh-zt-float__price b { font-size: 15px; font-weight: 650; }
.dsh-zt-float__price span { display: block; font-size: 10.5px; font-weight: 600; }
.dsh-zt-float__price.is-up b, .dsh-zt-float__price.is-up span { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-float__price.is-down b, .dsh-zt-float__price.is-down span { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-float__views { display: flex; align-items: center; gap: 8px; padding: 1px 11px 2px; }
.dsh-zt-float__seg {
  display: inline-flex; align-items: center; gap: 1px; padding: 1px;
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-float__seg-btn {
  appearance: none; border: 0; background: transparent; cursor: pointer;
  font: inherit; font-size: 9.5px; line-height: 1.25; color: var(--dsw-alias-label-secondary, #6b7280);
  padding: 2px 7px; border-radius: 4px;
}
.dsh-zt-float__seg-btn:hover:not(.is-on) { color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-float__seg-btn.is-on {
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  font-weight: 600; box-shadow: 0 1px 2px rgba(15,23,42,.1);
}
.dsh-zt-float__views-hint {
  min-width: 0; margin-left: auto; overflow: hidden; text-overflow: ellipsis;
  font-size: 9px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap;
}
.dsh-zt-float__reset {
  appearance: none; flex: none; width: 18px; height: 16px; padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, #d4d8df); border-radius: 4px;
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit; font-size: 11px; line-height: 1; cursor: pointer;
}
.dsh-zt-float__reset:hover { color: var(--dsw-alias-label-primary, #1d2129); border-color: currentColor; }
.dsh-zt-float__readout {
  display: flex; align-items: baseline; gap: 10px; padding: 3px 12px 1px;
  font-size: 9.5px; color: var(--dsw-alias-label-secondary, #6b7280);
  white-space: nowrap; overflow: hidden;
}
.dsh-zt-float__readout.is-daily {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px 8px;
  padding: 3px 11px 2px; white-space: normal; overflow: visible;
}
.dsh-zt-float__readout.is-daily .dsh-zt-float__ro { display: flex; flex-direction: column; gap: 0; min-width: 0; }
.dsh-zt-float__readout.is-daily .dsh-zt-float__ro-label { font-size: 8.5px; line-height: 1.25; }
.dsh-zt-float__readout.is-daily .dsh-zt-float__ro b { font-size: 10px; line-height: 1.3; white-space: nowrap; }
.dsh-zt-float__readout.is-hover { color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-float__readout.is-macd {
  gap: 12px; padding-top: 0; padding-bottom: 0;
}
.dsh-zt-float__readout.is-minute { flex-wrap: wrap; row-gap: 2px; }
.dsh-zt-float__ro-label.is-dif { color: var(--dsh-zt-warn); }
.dsh-zt-float__ro-label.is-dea { color: #4d6bfe; }
.dsh-zt-float__ro { display: inline-flex; align-items: baseline; gap: 3px; min-width: 0; }
.dsh-zt-float__ro-label { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-float__ro b { font-size: 10.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-float__ro b.is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-float__ro b.is-down { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-float__chart { position: relative; padding: 2px 6px 0; min-height: 172px; cursor: crosshair; user-select: none; -webkit-user-select: none; }
.dsh-zt-float__chart.is-daily { min-height: 0; height: 250px; padding: 0 6px; user-select: none; }
.dsh-zt-float__chart svg { display: block; width: 100%; height: auto; }
.dsh-zt-daily__wrap { position: relative; width: 100%; height: 250px; }
.dsh-zt-daily__host { width: 100%; height: 250px; }
.dsh-zt-daily__host canvas { display: block; }
.dsh-zt-daily__selection {
  position: absolute; top: 0; bottom: 0; pointer-events: none; border-radius: 2px;
  border: 1px solid rgba(77,107,254,.85); background: rgba(77,107,254,.16);
}
.dsh-zt-float__placeholder { display: grid; place-items: center; height: 120px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; }
.dsh-zt-float__pick {
  display: flex; align-items: center; flex-wrap: wrap; gap: 2px 7px;
  margin: 3px 11px 3px; padding: 3px 6px 3px 8px; border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 28%, transparent);
  font-size: 9.5px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap;
}
.dsh-zt-float__pick.is-dragging { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 14%, transparent); }
.dsh-zt-float__pick-range { font-weight: 600; color: var(--dsw-alias-brand-primary, #4d6bfe); font-variant-numeric: tabular-nums; }
.dsh-zt-float__pick-minutes { font-variant-numeric: tabular-nums; }
.dsh-zt-float__pick-volume { margin-left: auto; display: inline-flex; align-items: baseline; gap: 4px; }
.dsh-zt-float__pick-label { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-float__pick-volume b { font-size: 10.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129); font-variant-numeric: tabular-nums; }
.dsh-zt-float__pick-clear {
  appearance: none; flex: none; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 4px;
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit; font-size: 10px; line-height: 1; cursor: pointer;
}
.dsh-zt-float__pick-clear:hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-float__pick-clear:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 1px; }
.dsh-zt-float__legend { display: flex; align-items: center; gap: 12px; padding: 3px 12px 7px; font-size: 9.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-float__legend i { display: inline-block; width: 10px; height: 2px; border-radius: 1px; margin-right: 4px; vertical-align: middle; }
.dsh-zt-float__legend .lg-price { background: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-float__legend .lg-avg { background: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-float__legend .lg-prev { background: var(--dsw-alias-label-secondary, #6b7280); opacity: .6; }
.dsh-zt-float__legend .lg-ma5 { background: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-float__legend .lg-ma10 { background: #4d6bfe; }
.dsh-zt-float__legend .lg-ma20 { background: #a855f7; }
.dsh-zt-float__legend .lg-vol { width: 6px; height: 6px; border-radius: 1px; background: var(--dsw-alias-label-secondary, #6b7280); opacity: .55; }
.dsh-zt-float__meta {
  display: flex; align-items: center; gap: 6px; padding: 7px 11px; font-size: 10px; white-space: nowrap;
  border-top: 1px solid var(--dsw-alias-border-l1, #e4e6eb); background: var(--dsw-alias-bg-layer-2, #eef0f4);
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-float__stale { color: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-zt-float__live { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: 9.5px; color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-float__live i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: dsh-zt-pulse 1.6s ease-in-out infinite; }
@keyframes dsh-zt-pulse { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
`

    // -----------------------------------------------------------------------
    // Registration
    // -----------------------------------------------------------------------

    return {
      inject: ['slots', 'locale'],
      // Pure helpers exposed for the Host-side client tests (loaded without a page).
      __test: {
        emaOf, macdOf, macdText, chartSvg, minuteIndexFromX, minuteSelectionStats, kindFromSecid, secidForCode, priceTextOf, changePctOf, capText, rowsHtml,
        orderWatchEntries, normalizeWatchGroups, defaultWatchGroups, cleanWatchGroupName, parseRemoteWatchlist, normalizeWatchSorts,
        isOutsidePanelDown, TimelineFloat,
      },
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshPlugin = PACKAGE
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, `${PACKAGE}: styles`)

        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), `${PACKAGE}: zh dictionary`)
        ctx.effect(() => ctx.locale.register(NS, 'en', en), `${PACKAGE}: en dictionary`)

        const t = ctx.locale.bind(NS)
        const localeFace = {
          t,
          subscribe: (listener) => ctx.locale.subscribe(listener),
          getSnapshot: () => ctx.locale.getSnapshot(),
        }

        ctx.effect(() => ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: PACKAGE,
          order: 20,
          locale: NS,
          inject: (sessionId) => ({ sessionId, ...localeFace }),
        }, HeaderTrigger)), `${PACKAGE}: header trigger`)

        ctx.effect(() => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay',
          id: `${PACKAGE}-panel`,
          order: 20,
          locale: NS,
          inject: (sessionId) => ({ sessionId, ...localeFace }),
        }, PanelHost)), `${PACKAGE}: panel host`)
      },
    }
  },
})

// ---- Bundled KLineChart v10.1.1 (Apache-2.0) ----
;(function(){
/**
     * @license
     * KLineChart v10.1.1
     * Copyright (c) 2019 lihu.
     * Licensed under Apache License 2.0 https://www.apache.org/licenses/LICENSE-2.0
     */
!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?e(exports):"function"==typeof define&&define.amd?define(["exports"],e):e((t="undefined"!=typeof globalThis?globalThis:t||self).klinecharts={})}(this,function(t){"use strict";var e=function(t,i){return e=Object.setPrototypeOf||{__proto__:[]}instanceof Array&&function(t,e){t.__proto__=e}||function(t,e){for(var i in e)Object.prototype.hasOwnProperty.call(e,i)&&(t[i]=e[i])},e(t,i)};function i(t,i){if("function"!=typeof i&&null!==i)throw new TypeError("Class extends value "+String(i)+" is not a constructor or null");function r(){this.constructor=t}e(t,i),t.prototype=null===i?Object.create(i):(r.prototype=i.prototype,new r)}var r=function(){return r=Object.assign||function(t){for(var e,i=1,r=arguments.length;i<r;i++)for(var n in e=arguments[i])Object.prototype.hasOwnProperty.call(e,n)&&(t[n]=e[n]);return t},r.apply(this,arguments)};function n(t,e){var i={};for(var r in t)Object.prototype.hasOwnProperty.call(t,r)&&e.indexOf(r)<0&&(i[r]=t[r]);if(null!=t&&"function"==typeof Object.getOwnPropertySymbols){var n=0;for(r=Object.getOwnPropertySymbols(t);n<r.length;n++)e.indexOf(r[n])<0&&Object.prototype.propertyIsEnumerable.call(t,r[n])&&(i[r[n]]=t[r[n]])}return i}function o(t,e,i,r){return new(i||(i=Promise))(function(n,o){function a(t){try{l(r.next(t))}catch(t){o(t)}}function s(t){try{l(r.throw(t))}catch(t){o(t)}}function l(t){var e;t.done?n(t.value):(e=t.value,e instanceof i?e:new i(function(t){t(e)})).then(a,s)}l((r=r.apply(t,e||[])).next())})}function a(t,e){var i,r,n,o={label:0,sent:function(){if(1&n[0])throw n[1];return n[1]},trys:[],ops:[]},a=Object.create(("function"==typeof Iterator?Iterator:Object).prototype);return a.next=s(0),a.throw=s(1),a.return=s(2),"function"==typeof Symbol&&(a[Symbol.iterator]=function(){return this}),a;function s(s){return function(l){return function(s){if(i)throw new TypeError("Generator is already executing.");for(;a&&(a=0,s[0]&&(o=0)),o;)try{if(i=1,r&&(n=2&s[0]?r.return:s[0]?r.throw||((n=r.return)&&n.call(r),0):r.next)&&!(n=n.call(r,s[1])).done)return n;switch(r=0,n&&(s=[2&s[0],n.value]),s[0]){case 0:case 1:n=s;break;case 4:return o.label++,{value:s[1],done:!1};case 5:o.label++,r=s[1],s=[0];continue;case 7:s=o.ops.pop(),o.trys.pop();continue;default:if(!(n=o.trys,(n=n.length>0&&n[n.length-1])||6!==s[0]&&2!==s[0])){o=0;continue}if(3===s[0]&&(!n||s[1]>n[0]&&s[1]<n[3])){o.label=s[1];break}if(6===s[0]&&o.label<n[1]){o.label=n[1],n=s;break}if(n&&o.label<n[2]){o.label=n[2],o.ops.push(s);break}n[2]&&o.ops.pop(),o.trys.pop();continue}s=e.call(t,o)}catch(t){s=[6,t],r=0}finally{i=n=0}if(5&s[0])throw s[1];return{value:s[0]?s[1]:void 0,done:!0}}([s,l])}}}function s(t){var e="function"==typeof Symbol&&Symbol.iterator,i=e&&t[e],r=0;if(i)return i.call(t);if(t&&"number"==typeof t.length)return{next:function(){return t&&r>=t.length&&(t=void 0),{value:t&&t[r++],done:!t}}};throw new TypeError(e?"Object is not iterable.":"Symbol.iterator is not defined.")}function l(t,e){var i="function"==typeof Symbol&&t[Symbol.iterator];if(!i)return t;var r,n,o=i.call(t),a=[];try{for(;(void 0===e||e-- >0)&&!(r=o.next()).done;)a.push(r.value)}catch(t){n={error:t}}finally{try{r&&!r.done&&(i=o.return)&&i.call(o)}finally{if(n)throw n.error}}return a}function u(t,e,i){if(i||2===arguments.length)for(var r,n=0,o=e.length;n<o;n++)!r&&n in e||(r||(r=Array.prototype.slice.call(e,0,n)),r[n]=e[n]);return t.concat(r||Array.prototype.slice.call(e))}function c(t,e){if(v(t)||v(e))for(var i in e)if(Object.prototype.hasOwnProperty.call(e,i)){var r=t[i],n=e[i];v(n)&&v(r)?c(r,n):t[i]=d(n)}}function h(t){if(!v(t)||p(t))return t;var e={};for(var i in t)if(Object.prototype.hasOwnProperty.call(t,i)){var r=t[i];void 0!==r&&(e[i]=h(r))}return e}function d(t){if(!v(t))return t;var e=null;for(var i in e=p(t)?[]:{},t)if(Object.prototype.hasOwnProperty.call(t,i)){var r=t[i];v(r)?e[i]=d(r):e[i]=r}return e}function p(t){return"[object Array]"===Object.prototype.toString.call(t)}function g(t){return"function"==typeof t}function v(t){return"object"==typeof t&&y(t)}function f(t){return"number"==typeof t&&Number.isFinite(t)}function y(t){return null!=t}function m(t){return"boolean"==typeof t}function _(t){return"string"==typeof t}"function"==typeof SuppressedError&&SuppressedError;var x=-1;function b(t){return g(window.requestAnimationFrame)?window.requestAnimationFrame(t):window.setTimeout(t,20)}function w(t){g(window.cancelAnimationFrame)?window.cancelAnimationFrame(t):window.clearTimeout(t)}var C=function(){function t(t){this._options={duration:500,iterationCount:1},this._currentIterationCount=0,this._running=!1,this._requestAnimationId=x,this._time=0,c(this._options,t)}return t.prototype._loop=function(){var t=this;this._running=!0,this._time=performance.now();var e=function(i){var r;if(t._requestAnimationId=x,t._running){var n="number"==typeof i?i:performance.now(),o=Math.max(0,n-t._time);o<t._options.duration?(null===(r=t._doFrameCallback)||void 0===r||r.call(t,o),t._running&&t._requestAnimationId===x&&(t._requestAnimationId=b(e))):(t.stop(),t._currentIterationCount++,t._currentIterationCount<t._options.iterationCount&&t._loop())}};this._requestAnimationId=b(e)},t.prototype.doFrame=function(t){return this._doFrameCallback=t,this},t.prototype.setDuration=function(t){return this._options.duration=t,this},t.prototype.setIterationCount=function(t){return this._options.iterationCount=t,this},t.prototype.start=function(){this._running||(this._currentIterationCount=0,this._loop())},t.prototype.stop=function(){var t;this._running&&(this.cancel(),null===(t=this._doFrameCallback)||void 0===t||t.call(this,this._options.duration)),this._running=!1},t.prototype.cancel=function(){this._requestAnimationId!==x&&(w(this._requestAnimationId),this._requestAnimationId=x),this._running=!1},t}();function E(t){var e={width:0,height:0,left:0,right:0,top:0,bottom:0};return y(t)&&c(e,t),e}var T=null;function I(t){var e,i;return null!==(i=null===(e=t.ownerDocument.defaultView)||void 0===e?void 0:e.devicePixelRatio)&&void 0!==i?i:1}function S(t,e,i){return"".concat(null!=e?e:"normal"," ").concat(null!=t?t:12,"px ").concat(null!=i?i:"Helvetica Neue")}function A(t,e,i,r){if(!y(T)){var n=document.createElement("canvas"),o=I(n);(T=n.getContext("2d")).scale(o,o)}return T.font=S(e,i,r),Math.round(T.measureText(t).width)}function M(t,e){var i,r=document.createElement(t),n=null!=e?e:{};for(var o in n)r.style[o]=null!==(i=n[o])&&void 0!==i?i:"";return r}var P=1,D=Date.now();function k(t){var e=Date.now();return e===D?++P:P=1,D=e,"".concat(null!=t?t:"").concat(e,"_").concat(P)}function B(t,e,i){var r=0,n=0;for(n=t.length-1;r!==n;){var o=Math.floor((n+r)/2),a=n-r,s=t[o][e];if(i===t[r][e])return r;if(i===t[n][e])return n;if(i===s)return o;if(i>s?r=o:n=o,a<=2)break}return r}function F(t,e){e=Math.max(0,null!=e?e:0);var i=Math.pow(10,e);return Math.round(t*i)/i}function L(t,e,i){for(var r,n,o=[Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER],a=t.length,s=0;s<a;){var l=t[s];o[0]=Math.max(null!==(r=l[e])&&void 0!==r?r:Number.MIN_SAFE_INTEGER,o[0]),o[1]=Math.min(null!==(n=l[i])&&void 0!==n?n:Number.MAX_SAFE_INTEGER,o[1]),++s}return o}function R(t){return 0===t?0:Math.log10(t)}function O(t){return Math.pow(10,t)}var Y=2,W=0,z=/\\(\\)?/g,V=new RegExp("[^.[\\]]+|\\[(?:([^\"'][^[]*)|([\"'])((?:(?!\\2)[^\\\\]|\\\\.)*?)\\2)\\]|(?=(?:\\.|\\[\\])(?:\\.|\\[\\]|$))","g");function N(t,e,i){if(e.length>0&&!e.includes(".")&&!e.includes("[")&&!e.includes("]"))return y(t)&&y(n=t[e])?n:null!=i?i:"--";if(y(t)){var r=[];e.replace(V,function(t){for(var e=[],i=1;i<arguments.length;i++)e[i-1]=arguments[i];var n=t;return y(e[1])?n=e[2].replace(z,"$1"):y(e[0])&&(n=e[0].trim()),r.push(n),""});for(var n=t,o=0,a=r.length;y(n)&&o<a;)n=null==n?void 0:n[r[o++]];return y(n)?n:null!=i?i:"--"}return null!=i?i:"--"}function H(t,e){var i={};return t.formatToParts(new Date(e)).forEach(function(t){var e=t.type,r=t.value;switch(e){case"year":i.YYYY=r;break;case"month":i.MM=r;break;case"day":i.DD=r;break;case"hour":i.HH="24"===r?"00":r;break;case"minute":i.mm=r;break;case"second":i.ss=r}}),i}function X(t,e,i){var r=H(t,e);return i.replace(/YYYY|MM|DD|HH|mm|ss/g,function(t){return r[t]})}function U(t,e){var i=+t;return""!==t&&f(i)?i.toFixed(null!=e?e:2):"".concat(t)}function G(t){var e=+t;if(f(e)){var i=e<0?"-":"",r=Math.abs(e);if(r>=1e12)return"".concat(i).concat(+(r/1e12).toFixed(3),"T");if(r>=1e9)return"".concat(i).concat(+(r/1e9).toFixed(3),"B");if(r>=1e6)return"".concat(i).concat(+(r/1e6).toFixed(3),"M");if(r>=1e3)return"".concat(i).concat(+(r/1e3).toFixed(3),"K")}return"".concat(t)}function Z(t,e){var i="".concat(t);if(0===e.length)return i;if(i.includes(".")){var r=i.split(".");return"".concat(r[0].replace(/(\d)(?=(\d{3})+$)/g,function(t){return"".concat(t).concat(e)}),".").concat(r[1])}return i.replace(/(\d)(?=(\d{3})+$)/g,function(t){return"".concat(t).concat(e)})}function j(t,e){var i="".concat(t);if(new RegExp("\\.0{"+e+",}[1-9][0-9]*$").test(i)){var r=i.split("."),n=r.length-1,o=r[n],a=/0*/.exec(o);if(y(a)){var s=a[0].length;return r[n]=o.replace(/0*/,"0{".concat(s,"}")),r.join(".")}}return i}function q(t,e){return t.replace(/\{(\w+)\}/g,function(t,i){var r=e[i];return y(r)?r:"{".concat(i,"}")})}var K="candle_pane",Q="indicator_pane_",$="x_axis_pane";var J=function(){function t(t){this.scrollZoomEnabled=!0,this._range={from:0,to:0,range:0,realFrom:0,realTo:0,realRange:0,displayFrom:0,displayTo:0,displayRange:0},this._prevRange={from:0,to:0,range:0,realFrom:0,realTo:0,realRange:0,displayFrom:0,displayTo:0,displayRange:0},this._ticks=[],this._autoCalcTickFlag=!0,this._parent=t}return t.prototype.getParent=function(){return this._parent},t.prototype.buildTicks=function(t){return this._autoCalcTickFlag&&(this._range=this.createRangeImp()),!(this._prevRange.from===this._range.from&&this._prevRange.to===this._range.to&&!t)&&(this._prevRange=this._range,this._ticks=this.createTicksImp(),!0)},t.prototype.getTicks=function(){return this._ticks},t.prototype.setRange=function(t){this._autoCalcTickFlag=!1,this._range=t},t.prototype.getRange=function(){return this._range},t.prototype.setAutoCalcTickFlag=function(t){this._autoCalcTickFlag=t},t.prototype.getAutoCalcTickFlag=function(){return this._autoCalcTickFlag},t}(),tt="yAxis_";function et(t,e){var i=t.replace(/[0-9]/g,"8");return e&&!i.includes("-")?"-".concat(i):i}var it=function(t){function e(e,i){var r=t.call(this,e)||this;r.id="",r.paneId="",r.reverse=!1,r.inside=!1,r.position="right",r.gap={top:.2,bottom:.1},r._settledWidth=null,r._settledWidthLastNeededAt=0,r.createRange=function(t){return t.defaultRange},r.minSpan=function(t){return O(-t)},r.valueToRealValue=function(t){return t},r.realValueToDisplayValue=function(t){return t},r.displayValueToRealValue=function(t){return t},r.realValueToValue=function(t){return t},r.displayValueToText=function(t,e){return U(t,e)};var o=i.minSpan,a=i.valueToRealValue,s=i.realValueToDisplayValue,l=i.displayValueToRealValue,u=i.realValueToValue,c=i.displayValueToText,h=n(i,["minSpan","valueToRealValue","realValueToDisplayValue","displayValueToRealValue","realValueToValue","displayValueToText"]);return g(o)&&(r.minSpan=o),g(a)&&(r.valueToRealValue=a),g(s)&&(r.realValueToDisplayValue=s),g(l)&&(r.displayValueToRealValue=l),g(u)&&(r.realValueToValue=u),g(c)&&(r.displayValueToText=c),r.override(h),r}return i(e,t),e.prototype.override=function(t){var e=t.id,i=t.name,r=t.gap,o=n(t,["id","name","gap"]);y(e)&&0===this.id.length&&(this.id=e),!_(this.name)&&_(i)&&(this.name=i),c(this.gap,r),c(this,o)},e.prototype._getIndicatorsByYAxisIds=function(){var t=this.getParent(),e=new Set([this.id]);if(t.isManualYAxis(this.id)){var i=t.getDefaultYAxisId();y(i)&&e.add(i)}return t.getChart().getChartStore().getIndicatorsByPaneId(t.getId()).filter(function(t){return e.has(t.yAxisId)})},e.prototype._shouldUseCandleData=function(){var t=this.getParent();return this.isInCandle()&&(t.isDefaultYAxis(this.id)||t.isManualYAxis(this.id))},e.prototype.createRangeImp=function(){var t,e,i=this.getParent(),r=i.getChart(),n=r.getChartStore(),o=i.getId(),a=Number.MAX_SAFE_INTEGER,s=Number.MIN_SAFE_INTEGER,l=!1,u=Number.MAX_SAFE_INTEGER,c=Number.MIN_SAFE_INTEGER,h=Number.MAX_SAFE_INTEGER,d=this._getIndicatorsByYAxisIds();d.forEach(function(t){l||(l=t.shouldOhlc),h=Math.min(h,t.precision),f(t.minValue)&&(u=Math.min(u,t.minValue)),f(t.maxValue)&&(c=Math.max(c,t.maxValue))});var p=4,g=this.isInCandle();if(g){var v=null!==(e=null===(t=n.getSymbol())||void 0===t?void 0:t.pricePrecision)&&void 0!==e?e:Y;p=h!==Number.MAX_SAFE_INTEGER?Math.min(h,v):v}else h!==Number.MAX_SAFE_INTEGER&&(p=h);var m=n.getVisibleRangeDataList(),_=r.getStyles().candle,x="area"===_.type,b=_.area.value,w=this._shouldUseCandleData(),C=w&&!x||!g&&l;m.forEach(function(t){var e=t.dataIndex,i=t.data.current;if(y(i)&&(C&&(a=Math.min(a,i.low),s=Math.max(s,i.high)),w&&x)){var r=i[b];f(r)&&(a=Math.min(a,r),s=Math.max(s,r))}d.forEach(function(t){var i,r=t.result,n=t.figures,o=null!==(i=r[e])&&void 0!==i?i:{};n.forEach(function(t){var e=o[t.key];f(e)&&(a=Math.min(a,e),s=Math.max(s,e))})})}),a!==Number.MAX_SAFE_INTEGER&&s!==Number.MIN_SAFE_INTEGER?(a=Math.min(u,a),s=Math.max(c,s)):(a=0,s=10);var E=s-a,T={from:a,to:s,range:E,realFrom:a,realTo:s,realRange:E,displayFrom:a,displayTo:s,displayRange:E},I=this.createRange({chart:r,paneId:o,defaultRange:T}),S=I.realFrom,A=I.realTo,M=I.realRange,P=this.minSpan(p);if(S===A||M<P){var D=u===S,k=c===A;S=D?S:k?S-8*P:S-4*P,A=k?A:D?A+8*P:A+4*P}var B=this.getBounding().height,F=this.gap,L=F.top;L>=1&&(L/=B);var R=F.bottom;R>=1&&(R/=B),S-=(M=A-S)*R,A+=M*L;var O=this.realValueToValue(S,{range:I}),W=this.realValueToValue(A,{range:I}),z=this.realValueToDisplayValue(S,{range:I}),V=this.realValueToDisplayValue(A,{range:I});return{from:O,to:W,range:W-O,realFrom:S,realTo:A,realRange:A-S,displayFrom:z,displayTo:V,displayRange:V-z}},e.prototype.isInCandle=function(){return this.getParent().getId()===K},e.prototype.isFromZero=function(){return"left"===this.position&&this.inside||"right"===this.position&&!this.inside},e.prototype.createTicksImp=function(){var t,e,i=this,r=this.getRange(),n=r.displayFrom,o=r.displayTo,a=r.displayRange,s=[];if(a>=0){var l=function(t){var e=Math.floor(R(t)),i=O(e),r=t/i;return+(t=(r<1.5?1:r<2.5?2:r<3.5?3:r<4.5?4:r<5.5?5:r<6.5?6:8)*i).toFixed(Math.abs(e))}(a/8),u=function(t){var e=t.toString(),i=e.indexOf("e");if(i>0){var r=+e.slice(i+1);return r<0?-r:0}var n=e.indexOf(".");return n<0?0:e.length-1-n}(l),c=F(Math.ceil(n/l)*l,u),h=F(Math.floor(o/l)*l,u),d=0,p=c;if(0!==l)for(;p<=h;){var v=p.toFixed(u);s[d]={text:v,coord:0,value:v},++d;var y=p+l;if(y===p)break;p=y}}var m=this.getParent(),_=this.getBounding().height,x=m.getChart().getChartStore(),b=[],w=this._getIndicatorsByYAxisIds(),C=x.getStyles(),E=0,T=!1;this._shouldUseCandleData()?E=null!==(e=null===(t=x.getSymbol())||void 0===t?void 0:t.pricePrecision)&&void 0!==e?e:Y:w.forEach(function(t){E=Math.max(E,t.precision),T||(T=t.shouldFormatBigNumber)});var I=x.getInnerFormatter(),S=x.getThousandsSeparator(),A=x.getDecimalFold(),M=C.yAxis.tickText.size,P=NaN;return s.forEach(function(t){var e=t.value,n=i.displayValueToText(+e,E),o=i.convertToPixel(i.realValueToValue(i.displayValueToRealValue(+e,{range:r}),{range:r}));T&&(n=I.formatBigNumber(e)),n=A.format(S.format(n));var a=f(P);o>M&&o<_-M&&(a&&Math.abs(P-o)>2*M||!a)&&(b.push({text:n,coord:o,value:e}),P=o)}),g(this.createTicks)?this.createTicks({range:this.getRange(),bounding:this.getBounding(),defaultTicks:b}):b},e.prototype.getAutoSize=function(){var t,e,i=this.getParent().getChart().getChartStore(),r=i.getStyles(),n=r.yAxis,o=n.size;if("auto"!==o)return o;var a=0;if(n.show&&(n.axisLine.show&&(a+=n.axisLine.size),n.tickLine.show&&(a+=n.tickLine.length),n.tickText.show)){var s=0;this.getTicks().forEach(function(t){s=Math.max(s,A(t.text,n.tickText.size,n.tickText.weight,n.tickText.family))}),a+=n.tickText.marginStart+n.tickText.marginEnd+s}var l=r.candle.priceMark,u=l.show&&l.last.show&&l.last.text.show,c=0,h=r.crosshair,d=h.show&&h.horizontal.show&&h.horizontal.text.show,p=0;if(u||d){var g=null!==(e=null===(t=i.getSymbol())||void 0===t?void 0:t.pricePrecision)&&void 0!==e?e:Y,v=function(t){var e=t.displayFrom,i=t.displayTo,r=Math.max(Math.abs(e),Math.abs(i));if(!Number.isFinite(r)||0===r)return i;var n=9.99*O(Math.floor(R(r)));return e<0||i<0?-n:n}(this.getRange());if(u){var f=i.getDataList(),m=f[f.length-1];if(y(m)){var _=l.last.text,x=_.paddingLeft,b=_.paddingRight,w=_.size,C=_.family,E=_.weight;c=x+A(et(U(m.close,g),!1),w,E,C)+b;var T=i.getInnerFormatter().formatExtendText;l.last.extendTexts.forEach(function(t,e){var i=T({type:"last_price",data:m,index:e});i.length>0&&t.show&&(c=Math.max(c,t.paddingLeft+A(i,t.size,t.weight,t.family)+t.paddingRight))})}}if(d){var I=this._getIndicatorsByYAxisIds(),S=0,M=!1;I.forEach(function(t){S=Math.max(t.precision,S),M||(M=t.shouldFormatBigNumber)});var P=2;if(this._shouldUseCandleData()){var D=r.indicator.lastValueMark;P=D.show&&D.text.show?Math.max(S,g):g}else P=S;var k=U(v,P);M&&(k=i.getInnerFormatter().formatBigNumber(k)),k=et(k=i.getDecimalFold().format(k),this.getRange().displayFrom<0||this.getRange().displayTo<0),p+=h.horizontal.text.paddingLeft+h.horizontal.text.paddingRight+2*h.horizontal.text.borderSize+A(k,h.horizontal.text.size,h.horizontal.text.weight,h.horizontal.text.family)}}return this._settleWidth(Math.max(a,c,p))},e.prototype._settleWidth=function(t){if(!Number.isFinite(t)||t<=0)return t;var e=4*Math.ceil(t/4),i=Date.now(),r=this._settledWidth;return null===r||e>r?(this._settledWidth=e,this._settledWidthLastNeededAt=i,e):e===r?(this._settledWidthLastNeededAt=i,r):i-this._settledWidthLastNeededAt>=400?(this._settledWidth=e,this._settledWidthLastNeededAt=i,e):r},e.prototype.getBounding=function(){var t,e;return null!==(e=null===(t=this.getParent().getYAxisWidgetById(this.id))||void 0===t?void 0:t.getBounding())&&void 0!==e?e:this.getParent().getMainWidget().getBounding()},e.prototype.convertFromPixel=function(t){var e=this.getBounding().height,i=this.getRange(),r=i.realFrom,n=i.realRange,o=(this.reverse?t/e:1-t/e)*n+r;return this.realValueToValue(o,{range:i})},e.prototype.convertToPixel=function(t){var e=this.getRange(),i=this.valueToRealValue(t,{range:e}),r=this.getBounding().height,n=(i-e.realFrom)/e.realRange;return this.reverse?Math.round(n*r):Math.round((1-n)*r)},e.prototype.convertToNicePixel=function(t){var e=this.getBounding().height,i=this.convertToPixel(t);return Math.round(Math.max(.05*e,Math.min(i,.98*e)))},e.extend=function(t){var r=function(e){function r(i){return e.call(this,i,t)||this}return i(r,e),r}(e);return r},e}(J);function rt(){return"undefined"!=typeof window&&window.navigator.userAgent.toLowerCase().includes("firefox")}function nt(){return"undefined"!=typeof window&&/iPhone|iPad|iPod|iOS/.test(window.navigator.userAgent)}var ot,at=500,st=500,lt=500,ut=5,ct=5,ht=5,dt=30,pt=0,gt=1,vt=2,ft=function(){function t(t,e,i){var r=this;this._clickCount=0,this._clickTimeoutId=null,this._clickCoordinate={x:Number.NEGATIVE_INFINITY,y:Number.POSITIVE_INFINITY},this._tapCount=0,this._tapTimeoutId=null,this._tapCoordinate={x:Number.NEGATIVE_INFINITY,y:Number.POSITIVE_INFINITY},this._longTapTimeoutId=null,this._longTapActive=!1,this._mouseMoveStartCoordinate=null,this._touchMoveStartCoordinate=null,this._touchMoveExceededManhattanDistance=!1,this._cancelClick=!1,this._cancelTap=!1,this._unsubscribeOutsideMouseEvents=null,this._unsubscribeOutsideTouchEvents=null,this._unsubscribeMobileSafariEvents=null,this._unsubscribeMousemove=null,this._unsubscribeMouseWheel=null,this._unsubscribeContextMenu=null,this._unsubscribeRootMouseEvents=null,this._unsubscribeRootTouchEvents=null,this._startPinchMiddleCoordinate=null,this._startPinchDistance=0,this._pinchPrevented=!1,this._preventTouchDragProcess=!1,this._mousePressed=!1,this._lastTouchEventTimeStamp=0,this._activeTouchId=null,this._acceptMouseLeave=!nt(),this._onFirefoxOutsideMouseUp=function(t){r._mouseUpHandler(t)},this._onMobileSafariDoubleClick=function(t){r._firesTouchEvents(t)?(++r._tapCount,null!==r._tapTimeoutId&&r._tapCount>1&&(r._mouseTouchMoveWithDownInfo(r._getCoordinate(t),r._tapCoordinate).manhattanDistance<dt&&!r._cancelTap&&r._processEvent(r._makeCompatEvent(t),r._handler.doubleTapEvent),r._resetTapTimeout())):(++r._clickCount,null!==r._clickTimeoutId&&r._clickCount>1&&(r._mouseTouchMoveWithDownInfo(r._getCoordinate(t),r._clickCoordinate).manhattanDistance<ht&&!r._cancelClick&&r._processEvent(r._makeCompatEvent(t),r._handler.mouseDoubleClickEvent),r._resetClickTimeout()))},this._target=t,this._handler=e,this._options=i,this._init()}return t.prototype.destroy=function(){null!==this._unsubscribeOutsideMouseEvents&&(this._unsubscribeOutsideMouseEvents(),this._unsubscribeOutsideMouseEvents=null),null!==this._unsubscribeOutsideTouchEvents&&(this._unsubscribeOutsideTouchEvents(),this._unsubscribeOutsideTouchEvents=null),null!==this._unsubscribeMousemove&&(this._unsubscribeMousemove(),this._unsubscribeMousemove=null),null!==this._unsubscribeMouseWheel&&(this._unsubscribeMouseWheel(),this._unsubscribeMouseWheel=null),null!==this._unsubscribeContextMenu&&(this._unsubscribeContextMenu(),this._unsubscribeContextMenu=null),null!==this._unsubscribeRootMouseEvents&&(this._unsubscribeRootMouseEvents(),this._unsubscribeRootMouseEvents=null),null!==this._unsubscribeRootTouchEvents&&(this._unsubscribeRootTouchEvents(),this._unsubscribeRootTouchEvents=null),null!==this._unsubscribeMobileSafariEvents&&(this._unsubscribeMobileSafariEvents(),this._unsubscribeMobileSafariEvents=null),this._clearLongTapTimeout(),this._resetClickTimeout()},t.prototype._mouseEnterHandler=function(t){var e,i,r,n=this;null===(e=this._unsubscribeMousemove)||void 0===e||e.call(this),null===(i=this._unsubscribeMouseWheel)||void 0===i||i.call(this),null===(r=this._unsubscribeContextMenu)||void 0===r||r.call(this);var o=this._mouseMoveHandler.bind(this);this._unsubscribeMousemove=function(){n._target.removeEventListener("mousemove",o)},this._target.addEventListener("mousemove",o);var a=this._mouseWheelHandler.bind(this);this._unsubscribeMouseWheel=function(){n._target.removeEventListener("wheel",a)},this._target.addEventListener("wheel",a,{passive:!1});var s=this._contextMenuHandler.bind(this);this._unsubscribeContextMenu=function(){n._target.removeEventListener("contextmenu",s)},this._target.addEventListener("contextmenu",s,{passive:!1}),this._firesTouchEvents(t)||(this._processEvent(this._makeCompatEvent(t),this._handler.mouseEnterEvent),this._acceptMouseLeave=!0)},t.prototype._resetClickTimeout=function(){null!==this._clickTimeoutId&&clearTimeout(this._clickTimeoutId),this._clickCount=0,this._clickTimeoutId=null,this._clickCoordinate={x:Number.NEGATIVE_INFINITY,y:Number.POSITIVE_INFINITY}},t.prototype._resetTapTimeout=function(){null!==this._tapTimeoutId&&clearTimeout(this._tapTimeoutId),this._tapCount=0,this._tapTimeoutId=null,this._tapCoordinate={x:Number.NEGATIVE_INFINITY,y:Number.POSITIVE_INFINITY}},t.prototype._mouseMoveHandler=function(t){this._mousePressed||null!==this._touchMoveStartCoordinate||this._firesTouchEvents(t)||(this._processEvent(this._makeCompatEvent(t),this._handler.mouseMoveEvent),this._acceptMouseLeave=!0)},t.prototype._mouseWheelHandler=function(t){if(Math.abs(t.deltaX)>Math.abs(t.deltaY)){if(!y(this._handler.mouseWheelHortEvent))return;if(this._preventDefault(t),0===Math.abs(t.deltaX))return;this._handler.mouseWheelHortEvent(this._makeCompatEvent(t),-t.deltaX)}else{if(!y(this._handler.mouseWheelVertEvent))return;var e=-t.deltaY/100;if(0===e)return;switch(this._preventDefault(t),t.deltaMode){case t.DOM_DELTA_PAGE:e*=120;break;case t.DOM_DELTA_LINE:e*=32}if(0!==e){var i=Math.sign(e)*Math.min(1,Math.abs(e));this._handler.mouseWheelVertEvent(this._makeCompatEvent(t),i)}}},t.prototype._contextMenuHandler=function(t){this._preventDefault(t)},t.prototype._touchMoveHandler=function(t){var e=this._touchWithId(t.changedTouches,this._activeTouchId);if(null!==e&&(this._lastTouchEventTimeStamp=this._eventTimeStamp(t),null===this._startPinchMiddleCoordinate&&!this._preventTouchDragProcess)){this._pinchPrevented=!0;var i=this._mouseTouchMoveWithDownInfo(this._getCoordinate(e),this._touchMoveStartCoordinate),r=i.xOffset,n=i.yOffset,o=i.manhattanDistance;if(this._touchMoveExceededManhattanDistance||!(o<ct)){if(!this._touchMoveExceededManhattanDistance){var a=.5*r,s=n>=a&&!this._options.treatVertDragAsPageScroll(),l=a>n&&!this._options.treatHorzDragAsPageScroll();s||l||(this._preventTouchDragProcess=!0),this._touchMoveExceededManhattanDistance=!0,this._cancelTap=!0,this._clearLongTapTimeout(),this._resetTapTimeout()}this._preventTouchDragProcess||(this._processEvent(this._makeCompatEvent(t,e),this._handler.touchMoveEvent),this._preventDefault(t))}}},t.prototype._mouseMoveWithDownHandler=function(t){t.button===pt&&(this._mouseTouchMoveWithDownInfo(this._getCoordinate(t),this._mouseMoveStartCoordinate).manhattanDistance>=ut&&(this._cancelClick=!0,this._resetClickTimeout()),this._cancelClick&&this._processEvent(this._makeCompatEvent(t),this._handler.pressedMouseMoveEvent))},t.prototype._mouseTouchMoveWithDownInfo=function(t,e){var i=Math.abs(e.x-t.x),r=Math.abs(e.y-t.y);return{xOffset:i,yOffset:r,manhattanDistance:i+r}},t.prototype._touchEndHandler=function(t){var e=this._touchWithId(t.changedTouches,this._activeTouchId);if(null===e&&0===t.touches.length&&(e=t.changedTouches[0]),null!==e){this._activeTouchId=null,this._lastTouchEventTimeStamp=this._eventTimeStamp(t),this._clearLongTapTimeout(),this._touchMoveStartCoordinate=null,null!==this._unsubscribeRootTouchEvents&&(this._unsubscribeRootTouchEvents(),this._unsubscribeRootTouchEvents=null);var i=this._makeCompatEvent(t,e);if(this._processEvent(i,this._handler.touchEndEvent),++this._tapCount,null!==this._tapTimeoutId&&this._tapCount>1)this._mouseTouchMoveWithDownInfo(this._getCoordinate(e),this._tapCoordinate).manhattanDistance<dt&&!this._cancelTap&&this._processEvent(i,this._handler.doubleTapEvent),this._resetTapTimeout();else this._cancelTap||(this._processEvent(i,this._handler.tapEvent),y(this._handler.tapEvent)&&this._preventDefault(t));0===this._tapCount&&this._preventDefault(t),0===t.touches.length&&this._longTapActive&&(this._longTapActive=!1,this._preventDefault(t))}},t.prototype._touchCancelHandler=function(t){var e=this._touchWithId(t.changedTouches,this._activeTouchId);this._activeTouchId=null,this._lastTouchEventTimeStamp=this._eventTimeStamp(t),this._clearLongTapTimeout(),this._touchMoveStartCoordinate=null,this._cancelTap=!0,this._resetTapTimeout(),null!==this._unsubscribeRootTouchEvents&&(this._unsubscribeRootTouchEvents(),this._unsubscribeRootTouchEvents=null),null!==e&&this._processEvent(this._makeCompatEvent(t,e),this._handler.touchCancelEvent)},t.prototype._mouseUpHandler=function(t){if(t.button===pt){var e=this._makeCompatEvent(t);if(this._mouseMoveStartCoordinate=null,this._mousePressed=!1,null!==this._unsubscribeRootMouseEvents&&(this._unsubscribeRootMouseEvents(),this._unsubscribeRootMouseEvents=null),rt())this._target.ownerDocument.documentElement.removeEventListener("mouseleave",this._onFirefoxOutsideMouseUp);if(!this._firesTouchEvents(t))if(this._processEvent(e,this._handler.mouseUpEvent),++this._clickCount,null!==this._clickTimeoutId&&this._clickCount>1)this._mouseTouchMoveWithDownInfo(this._getCoordinate(t),this._clickCoordinate).manhattanDistance<ht&&!this._cancelClick&&this._processEvent(e,this._handler.mouseDoubleClickEvent),this._resetClickTimeout();else this._cancelClick||this._processEvent(e,this._handler.mouseClickEvent)}},t.prototype._clearLongTapTimeout=function(){null!==this._longTapTimeoutId&&(clearTimeout(this._longTapTimeoutId),this._longTapTimeoutId=null)},t.prototype._touchStartHandler=function(t){if(null===this._activeTouchId){var e=t.changedTouches[0];this._activeTouchId=e.identifier,this._lastTouchEventTimeStamp=this._eventTimeStamp(t);var i=this._target.ownerDocument.documentElement;this._cancelTap=!1,this._touchMoveExceededManhattanDistance=!1,this._preventTouchDragProcess=!1,this._touchMoveStartCoordinate=this._getCoordinate(e),null!==this._unsubscribeRootTouchEvents&&(this._unsubscribeRootTouchEvents(),this._unsubscribeRootTouchEvents=null);var r=this._touchMoveHandler.bind(this),n=this._touchEndHandler.bind(this),o=this._touchCancelHandler.bind(this);this._unsubscribeRootTouchEvents=function(){i.removeEventListener("touchmove",r),i.removeEventListener("touchend",n),i.removeEventListener("touchcancel",o)},i.addEventListener("touchmove",r,{passive:!1}),i.addEventListener("touchend",n,{passive:!1}),i.addEventListener("touchcancel",o,{passive:!1}),this._clearLongTapTimeout(),this._longTapTimeoutId=setTimeout(this._longTapHandler.bind(this,t),st),this._processEvent(this._makeCompatEvent(t,e),this._handler.touchStartEvent),null!==this._tapTimeoutId&&this._mouseTouchMoveWithDownInfo(this._getCoordinate(e),this._tapCoordinate).manhattanDistance>=dt&&this._resetTapTimeout(),null===this._tapTimeoutId&&(this._tapCount=0,this._tapTimeoutId=setTimeout(this._resetTapTimeout.bind(this),at),this._tapCoordinate=this._getCoordinate(e))}},t.prototype._mouseDownHandler=function(t){if(t.button===vt)return this._preventDefault(t),void this._processEvent(this._makeCompatEvent(t),this._handler.mouseRightClickEvent);if(t.button===pt){var e=this._target.ownerDocument.documentElement;rt()&&e.addEventListener("mouseleave",this._onFirefoxOutsideMouseUp),this._cancelClick=!1,this._mouseMoveStartCoordinate=this._getCoordinate(t),null!==this._unsubscribeRootMouseEvents&&(this._unsubscribeRootMouseEvents(),this._unsubscribeRootMouseEvents=null);var i=this._mouseMoveWithDownHandler.bind(this),r=this._mouseUpHandler.bind(this);this._unsubscribeRootMouseEvents=function(){e.removeEventListener("mousemove",i),e.removeEventListener("mouseup",r)},e.addEventListener("mousemove",i),e.addEventListener("mouseup",r),this._mousePressed=!0,this._firesTouchEvents(t)||(this._processEvent(this._makeCompatEvent(t),this._handler.mouseDownEvent),null!==this._clickTimeoutId&&this._mouseTouchMoveWithDownInfo(this._getCoordinate(t),this._clickCoordinate).manhattanDistance>=ht&&this._resetClickTimeout(),null===this._clickTimeoutId&&(this._clickCount=0,this._clickTimeoutId=setTimeout(this._resetClickTimeout.bind(this),at),this._clickCoordinate=this._getCoordinate(t)))}},t.prototype._init=function(){var t=this;this._target.addEventListener("mouseenter",this._mouseEnterHandler.bind(this)),this._target.addEventListener("touchcancel",this._clearLongTapTimeout.bind(this));var e=this._target.ownerDocument,i=function(e){null!=t._handler.mouseDownOutsideEvent&&(e.composed&&t._target.contains(e.composedPath()[0])||null!==e.target&&t._target.contains(e.target)||t._handler.mouseDownOutsideEvent({x:0,y:0,pageX:0,pageY:0}))};this._unsubscribeOutsideTouchEvents=function(){e.removeEventListener("touchstart",i)},this._unsubscribeOutsideMouseEvents=function(){e.removeEventListener("mousedown",i)},e.addEventListener("mousedown",i),e.addEventListener("touchstart",i,{passive:!0}),nt()&&(this._unsubscribeMobileSafariEvents=function(){t._target.removeEventListener("dblclick",t._onMobileSafariDoubleClick)},this._target.addEventListener("dblclick",this._onMobileSafariDoubleClick)),this._target.addEventListener("mouseleave",this._mouseLeaveHandler.bind(this)),this._target.addEventListener("touchstart",this._touchStartHandler.bind(this),{passive:!0}),this._target.addEventListener("mousedown",function(t){if(t.button===gt)return t.preventDefault(),!1}),this._target.addEventListener("mousedown",this._mouseDownHandler.bind(this)),this._initPinch(),this._target.addEventListener("touchmove",function(){},{passive:!1})},t.prototype._initPinch=function(){var t=this;(y(this._handler.pinchStartEvent)||y(this._handler.pinchEvent)||y(this._handler.pinchEndEvent))&&(this._target.addEventListener("touchstart",function(e){t._checkPinchState(e.touches)},{passive:!0}),this._target.addEventListener("touchmove",function(e){if(2===e.touches.length&&null!==t._startPinchMiddleCoordinate&&y(t._handler.pinchEvent)){var i=t._getTouchDistance(e.touches[0],e.touches[1])/t._startPinchDistance;t._handler.pinchEvent(r(r({},t._startPinchMiddleCoordinate),{pageX:0,pageY:0}),i),t._preventDefault(e)}},{passive:!1}),this._target.addEventListener("touchend",function(e){t._checkPinchState(e.touches)}))},t.prototype._checkPinchState=function(t){1===t.length&&(this._pinchPrevented=!1),2!==t.length||this._pinchPrevented||this._longTapActive?this._stopPinch():this._startPinch(t)},t.prototype._startPinch=function(t){var e=this._target.getBoundingClientRect();this._startPinchMiddleCoordinate={x:(t[0].clientX-e.left+(t[1].clientX-e.left))/2,y:(t[0].clientY-e.top+(t[1].clientY-e.top))/2},this._startPinchDistance=this._getTouchDistance(t[0],t[1]),y(this._handler.pinchStartEvent)&&this._handler.pinchStartEvent({x:0,y:0,pageX:0,pageY:0}),this._clearLongTapTimeout()},t.prototype._stopPinch=function(){null!==this._startPinchMiddleCoordinate&&(this._startPinchMiddleCoordinate=null,y(this._handler.pinchEndEvent)&&this._handler.pinchEndEvent({x:0,y:0,pageX:0,pageY:0}))},t.prototype._mouseLeaveHandler=function(t){var e,i,r;null===(e=this._unsubscribeMousemove)||void 0===e||e.call(this),null===(i=this._unsubscribeMouseWheel)||void 0===i||i.call(this),null===(r=this._unsubscribeContextMenu)||void 0===r||r.call(this),this._firesTouchEvents(t)||this._acceptMouseLeave&&(this._processEvent(this._makeCompatEvent(t),this._handler.mouseLeaveEvent),this._acceptMouseLeave=!nt())},t.prototype._longTapHandler=function(t){var e=this._touchWithId(t.touches,this._activeTouchId);null!==e&&(this._processEvent(this._makeCompatEvent(t,e),this._handler.longTapEvent),this._cancelTap=!0,this._longTapActive=!0)},t.prototype._firesTouchEvents=function(t){var e;return y(null===(e=t.sourceCapabilities)||void 0===e?void 0:e.firesTouchEvents)?t.sourceCapabilities.firesTouchEvents:this._eventTimeStamp(t)<this._lastTouchEventTimeStamp+lt},t.prototype._processEvent=function(t,e){null==e||e.call(this._handler,t)},t.prototype._makeCompatEvent=function(t,e){var i=this,r=null!=e?e:t,n=this._target.getBoundingClientRect();return{x:r.clientX-n.left,y:r.clientY-n.top,pageX:r.pageX,pageY:r.pageY,isTouch:!t.type.startsWith("mouse")&&"contextmenu"!==t.type&&"click"!==t.type&&"wheel"!==t.type,preventDefault:function(){"touchstart"!==t.type&&i._preventDefault(t)}}},t.prototype._getTouchDistance=function(t,e){var i=t.clientX-e.clientX,r=t.clientY-e.clientY;return Math.sqrt(i*i+r*r)},t.prototype._preventDefault=function(t){t.cancelable&&t.preventDefault()},t.prototype._getCoordinate=function(t){return{x:t.pageX,y:t.pageY}},t.prototype._eventTimeStamp=function(t){var e;return null!==(e=t.timeStamp)&&void 0!==e?e:performance.now()},t.prototype._touchWithId=function(t,e){for(var i=0;i<t.length;++i)if(t[i].identifier===e)return t[i];return null},t}(),yt={name:"scrollLeft",keys:"Shift+ArrowLeft",action:function(t){var e=t.chart;e.scrollByDistance(-3*e.getBarSpace().bar)}},mt={name:"scrollRight",keys:"Shift+ArrowRight",action:function(t){var e=t.chart;e.scrollByDistance(3*e.getBarSpace().bar)}},_t={name:"zoomIn",keys:["Shift+Equal","Shift+NumpadAdd"],action:function(t){t.chart.zoomAtCoordinate(1.05)}},xt={name:"zoomOut",keys:["Shift+Minus","Shift+NumpadSubtract"],action:function(t){t.chart.zoomAtCoordinate(.95)}},bt=((ot={})[yt.name]=yt,ot[mt.name]=mt,ot[_t.name]=_t,ot[xt.name]=xt,ot);function wt(t){var e;return null!==(e=bt[t])&&void 0!==e?e:null}function Ct(){return Object.keys(bt)}var Et="main",Tt="xAxis",It="yAxis",St="separator",At=.975,Mt=1e3/60,Pt={command:"meta",cmd:"meta",control:"ctrl",option:"alt",mod:/Mac|iPhone|iPad|iPod|iOS/.test(window.navigator.userAgent)?"meta":"ctrl"},Dt={"+":"equal",plus:"equal",add:"equal",numpadadd:"equal","-":"minus",subtract:"minus",numpadsubtract:"minus",esc:"escape",del:"delete",left:"arrowleft",right:"arrowright",up:"arrowup",down:"arrowdown"},kt=["ctrl","alt","shift","meta"],Bt=function(){function t(t,e){var i=this;this._flingStartTime=performance.now(),this._flingScrollAnimation=null,this._startScrollCoordinate=null,this._touchCoordinate=null,this._touchCancelCrosshair=!1,this._touchZoomed=!1,this._pinchScale=1,this._mouseDownWidget=null,this._prevYAxisRanges=new Map,this._xAxisStartScaleCoordinate=null,this._xAxisStartScaleDistance=0,this._xAxisScale=1,this._yAxisStartScaleDistance=0,this._mouseMoveTriggerWidgetInfo={pane:null,widget:null},this._boundKeyBoardDownEvent=function(t){var e,r,n,o=t.target,a=null==o?void 0:o.tagName.toLowerCase();if("input"!==a&&"textarea"!==a&&!0!==(null==o?void 0:o.isContentEditable)){var s=i._chart.getHotKey(),c=s.enabled,h=s.exclude;if(c){var d=[];t.ctrlKey&&d.push("ctrl"),t.altKey&&d.push("alt"),t.shiftKey&&d.push("shift"),t.metaKey&&d.push("meta");var v=t.code.trim().toLowerCase();/^key[a-z]$/.test(v)?d.push(v.slice(3)):/^digit[0-9]$/.test(v)?d.push(v.slice(5)):d.push(null!==(e=Dt[v])&&void 0!==e?e:v);for(var f=d.join("+"),m=Ct(),_=m.length-1;_>=0;_--){var x=m[_],b=wt(x);if(!h.includes(x)&&y(b)){var w=(p(b.keys)?b.keys:[b.keys]).some(function(t){var e=[],i="";return t.replace(/\+\+$/,"+Plus").replace(/\+=$/,"+Equal").split("+").forEach(function(t){var r,n,o=(null!==(r=Pt[t.trim().toLowerCase()])&&void 0!==r?r:t).trim().toLowerCase(),a="";a=/^key[a-z]$/.test(o)?o.slice(3):/^digit[0-9]$/.test(o)?o.slice(5):null!==(n=Dt[o])&&void 0!==n?n:o,kt.includes(a)?e.includes(a)||e.push(a):a.length>0&&(i=a)}),e.sort(function(t,e){return kt.indexOf(t)-kt.indexOf(e)}),u(u([],l(e),!1),[i],!1).filter(function(t){return t.length>0}).join("+")===f});if(w){var C={chart:i._chart,event:t,key:f,hotkey:b};if(!g(b.check)||b.check(C))return(null===(r=b.preventDefault)||void 0===r||r)&&t.preventDefault(),null!==(n=b.stopPropagation)&&void 0!==n&&n&&t.stopPropagation(),void b.action(C)}}}}}},this._chart=e,this._event=new ft(t,this,{treatVertDragAsPageScroll:function(){return!1},treatHorzDragAsPageScroll:function(){return!1}}),document.addEventListener("keydown",this._boundKeyBoardDownEvent)}return t.prototype._getYAxisByWidget=function(t){return t.getName()===It?t.getAxisComponent():t.getPane().getYAxisComponentById()},t.prototype._getYAxisScaleTargetByWidget=function(t){var e=this._getYAxisByWidget(t),i=t.getPane();return i.isManualYAxis(e.id)?i.getYAxisComponentById():e},t.prototype._syncYAxisValueRange=function(t,e){var i=t.getRange(),r=e.from,n=e.to,o=t.valueToRealValue(r,{range:i}),a=t.valueToRealValue(n,{range:i}),s=t.realValueToDisplayValue(o,{range:i}),l=t.realValueToDisplayValue(a,{range:i});t.setRange({from:r,to:n,range:n-r,realFrom:o,realTo:a,realRange:a-o,displayFrom:s,displayTo:l,displayRange:l-s})},t.prototype._syncManualYAxesValueRange=function(t,e){var i=this,r=e.getRange();t.getPane().getYAxisComponents().forEach(function(n){var o=n;o!==e&&t.getPane().isManualYAxis(o.id)&&i._syncYAxisValueRange(o,r)})},t.prototype._resetYAxisAndManualYAxes=function(t,e){e.setAutoCalcTickFlag(!0),t.getPane().getYAxisComponents().forEach(function(e){var i=e;t.getPane().isManualYAxis(i.id)&&i.setAutoCalcTickFlag(!0)}),this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0})},t.prototype.pinchStartEvent=function(){return this._touchZoomed=!0,this._pinchScale=1,!0},t.prototype.pinchEvent=function(t,e){void 0===e&&(e=1);var i=this._findWidgetByEvent(t),r=i.pane,n=i.widget;if((null==r?void 0:r.getId())!==$&&(null==n?void 0:n.getName())===Et){var o=this._makeWidgetEvent(t,n),a=5*(e-this._pinchScale);return this._pinchScale=e,this._chart.getChartStore().zoom(a,{x:o.x,y:o.y},"main"),!0}return!1},t.prototype.mouseWheelHortEvent=function(t,e){void 0===e&&(e=0);var i=this._chart.getChartStore();return i.startScroll(),i.scroll(e),!0},t.prototype.mouseWheelVertEvent=function(t,e){void 0===e&&(e=0);var i=this._findWidgetByEvent(t).widget,r=this._makeWidgetEvent(t,i),n=null==i?void 0:i.getName();if(n===Et)return this._chart.getChartStore().zoom(e,{x:r.x,y:r.y},"main"),!0;if(n===It){var o=i;if(this._getYAxisByWidget(o).scrollZoomEnabled){var a=1+.05*e,s=this._getYAxisScaleTargetByWidget(o);return this._zoomYAxis(s,a),this._syncManualYAxesValueRange(o,s),!0}}return!1},t.prototype.mouseDownEvent=function(t){var e,i,n=this._findWidgetByEvent(t),o=n.pane,a=n.widget;if(this._mouseDownWidget=a,null!==a){var l=this._makeWidgetEvent(t,a);switch(a.getName()){case St:return a.dispatchEvent("mouseDownEvent",l);case Et:var u=a.dispatchEvent("mouseDownEvent",l);if(!u){var c=o.getYAxisComponents();try{for(var h=s(c),d=h.next();!d.done;d=h.next()){var p=d.value;if(!p.getAutoCalcTickFlag()){var g=p.getRange();this._prevYAxisRanges.set(p,r({},g))}}}catch(t){e={error:t}}finally{try{d&&!d.done&&(i=h.return)&&i.call(h)}finally{if(e)throw e.error}}this._startScrollCoordinate={x:l.x,y:l.y},this._chart.getChartStore().startScroll()}return u;case Tt:return this._processXAxisScrollStartEvent(a,l);case It:return this._processYAxisScaleStartEvent(a,l)}}return!1},t.prototype.mouseMoveEvent=function(t){var e,i,r,n=this._findWidgetByEvent(t),o=n.pane,a=n.widget,s=this._makeWidgetEvent(t,a);if((null===(e=this._mouseMoveTriggerWidgetInfo.pane)||void 0===e?void 0:e.getId())===(null==o?void 0:o.getId())&&(null===(i=this._mouseMoveTriggerWidgetInfo.widget)||void 0===i?void 0:i.getName())===(null==a?void 0:a.getName())||(null==a||a.dispatchEvent("mouseEnterEvent",s),null===(r=this._mouseMoveTriggerWidgetInfo.widget)||void 0===r||r.dispatchEvent("mouseLeaveEvent",s),this._mouseMoveTriggerWidgetInfo={pane:o,widget:a}),null!==a)switch(a.getName()){case Et:var l=a.dispatchEvent("mouseMoveEvent",s),u={x:s.x,y:s.y,paneId:null==o?void 0:o.getId()};return l?("pointer"!==a.getForceCursor()&&(u=void 0),a.setCursor("pointer")):a.setCursor("crosshair"),this._chart.getChartStore().setCrosshair(u),l;case St:case Tt:case It:l=a.dispatchEvent("mouseMoveEvent",s);return this._chart.getChartStore().setCrosshair(),l}return!1},t.prototype.pressedMouseMoveEvent=function(t){var e,i;if(null!==this._mouseDownWidget&&this._mouseDownWidget.getName()===St)return this._mouseDownWidget.dispatchEvent("pressedMouseMoveEvent",t);var r=this._mouseDownWidget;if(null!==r)switch(r.getName()){case Tt:return this._processXAxisScrollingEvent(r,this._makeWidgetEvent(t,r));case It:return this._processYAxisScalingEvent(r,this._makeWidgetEvent(t,r))}var n=this._findWidgetByEvent(t),o=n.pane,a=n.widget;if(null!==a&&(null===(e=this._mouseDownWidget)||void 0===e?void 0:e.getPane().getId())===(null==o?void 0:o.getId())&&(null===(i=this._mouseDownWidget)||void 0===i?void 0:i.getName())===a.getName()){var s=this._makeWidgetEvent(t,a);if(a.getName()===Et){var l=void 0,u=a.dispatchEvent("pressedMouseMoveEvent",s);return u?this._chart.updatePane(1):this._processMainScrollingEvent(a,s),u&&"pointer"!==a.getForceCursor()||(l={x:s.x,y:s.y,paneId:null==o?void 0:o.getId()}),this._chart.getChartStore().setCrosshair(l,{forceInvalidate:!0}),u}}return!1},t.prototype.mouseUpEvent=function(t){var e,i=null!==(e=this._mouseDownWidget)&&void 0!==e?e:this._findWidgetByEvent(t).widget,r=!1;if(null!==i){var n=this._makeWidgetEvent(t,i);switch(i.getName()){case Et:case St:case Tt:case It:r=i.dispatchEvent("mouseUpEvent",n)}r&&this._chart.updatePane(1)}return this._mouseDownWidget=null,this._startScrollCoordinate=null,this._prevYAxisRanges.clear(),this._xAxisStartScaleCoordinate=null,this._xAxisStartScaleDistance=0,this._xAxisScale=1,this._yAxisStartScaleDistance=0,r},t.prototype.mouseClickEvent=function(t){var e=this._findWidgetByEvent(t).widget;if(null!==e){var i=this._makeWidgetEvent(t,e);return e.dispatchEvent("mouseClickEvent",i)}return!1},t.prototype.mouseRightClickEvent=function(t){var e=this._findWidgetByEvent(t).widget,i=!1;if(null!==e){var r=this._makeWidgetEvent(t,e);switch(e.getName()){case Et:case Tt:case It:i=e.dispatchEvent("mouseRightClickEvent",r)}i&&this._chart.updatePane(1)}return!1},t.prototype.mouseDoubleClickEvent=function(t){var e=this._findWidgetByEvent(t).widget;if(null!==e)switch(e.getName()){case Et:var i=this._makeWidgetEvent(t,e);return e.dispatchEvent("mouseDoubleClickEvent",i);case It:var r=e,n=this._getYAxisByWidget(r),o=this._getYAxisScaleTargetByWidget(r);if(!o.getAutoCalcTickFlag()||!n.getAutoCalcTickFlag())return this._resetYAxisAndManualYAxes(r,o),!0}return!1},t.prototype.mouseLeaveEvent=function(t){var e=this._mouseMoveTriggerWidgetInfo.widget;return null!==e&&(e.dispatchEvent("mouseLeaveEvent",this._makeWidgetEvent(t,e)),this._mouseMoveTriggerWidgetInfo={pane:null,widget:null}),this._chart.getChartStore().setCrosshair(),!0},t.prototype.touchStartEvent=function(t){var e,i,n,o=this._findWidgetByEvent(t),a=o.pane,l=o.widget;if(null!==l){var u=this._makeWidgetEvent(t,l);switch(null===(n=u.preventDefault)||void 0===n||n.call(u),l.getName()){case Et:var c=this._chart.getChartStore();if(l.dispatchEvent("mouseDownEvent",u))return this._touchCancelCrosshair=!0,this._touchCoordinate=null,c.setCrosshair(void 0,{notInvalidate:!0}),this._chart.updatePane(1),!0;this.stopFlingScroll(),this._flingStartTime=performance.now();var h=a.getYAxisComponents();try{for(var d=s(h),p=d.next();!p.done;p=d.next()){var g=p.value;if(!g.getAutoCalcTickFlag()){var v=g.getRange();this._prevYAxisRanges.set(g,r({},v))}}}catch(t){e={error:t}}finally{try{p&&!p.done&&(i=d.return)&&i.call(d)}finally{if(e)throw e.error}}if(this._startScrollCoordinate={x:u.x,y:u.y},c.startScroll(),this._touchZoomed=!1,null!==this._touchCoordinate){var f=u.x-this._touchCoordinate.x,y=u.y-this._touchCoordinate.y;Math.sqrt(f*f+y*y)<10?(this._touchCoordinate={x:u.x,y:u.y},c.setCrosshair({x:u.x,y:u.y,paneId:null==a?void 0:a.getId()})):(this._touchCoordinate=null,this._touchCancelCrosshair=!0,c.setCrosshair())}return!0;case Tt:return this._processXAxisScrollStartEvent(l,u);case It:return this._processYAxisScaleStartEvent(l,u)}}return!1},t.prototype.touchMoveEvent=function(t){var e,i,r,n=this._findWidgetByEvent(t),o=n.pane,a=n.widget;if(null!==a){var s=this._makeWidgetEvent(t,a),l=a.getName(),u=this._chart.getChartStore();switch(l){case Et:return a.dispatchEvent("pressedMouseMoveEvent",s)?(null===(e=s.preventDefault)||void 0===e||e.call(s),u.setCrosshair(void 0,{notInvalidate:!0}),this._chart.updatePane(1),!0):(null!==this._touchCoordinate?(null===(i=s.preventDefault)||void 0===i||i.call(s),u.setCrosshair({x:s.x,y:s.y,paneId:null==o?void 0:o.getId()})):this._processMainScrollingEvent(a,s),!0);case Tt:return null===(r=s.preventDefault)||void 0===r||r.call(s),this._processXAxisScrollingEvent(a,s);case It:return this._processYAxisScalingEvent(a,s)}}return!1},t.prototype.touchEndEvent=function(t){var e=this,i=this._findWidgetByEvent(t).widget;if(null!==i){var r=this._makeWidgetEvent(t,i);switch(i.getName()){case Et:if(i.dispatchEvent("mouseUpEvent",r),null!==this._startScrollCoordinate){var n=performance.now()-this._flingStartTime,o=(r.x-this._startScrollCoordinate.x)/(n>0?n:1)*20;if(n<200&&Math.abs(o)>1){var a=this._chart.getChartStore(),s=Math.log(1/Math.abs(o))/Math.log(At)*Mt,l=new C({duration:s}).doFrame(function(t){var i=t/Mt,r=o*(1-Math.pow(At,i))/(1-At);a.scroll(r),t>=s&&e._flingScrollAnimation===l&&(e._flingScrollAnimation=null)});a.startScroll(),this._flingScrollAnimation=l,l.start()}}return!0;case Tt:case It:i.dispatchEvent("mouseUpEvent",r)&&this._chart.updatePane(1)}this._startScrollCoordinate=null,this._prevYAxisRanges.clear(),this._xAxisStartScaleCoordinate=null,this._xAxisStartScaleDistance=0,this._xAxisScale=1,this._yAxisStartScaleDistance=0}return!1},t.prototype.touchCancelEvent=function(t){var e=this._findWidgetByEvent(t).widget;if(null!==e){var i=this._makeWidgetEvent(t,e);e.dispatchEvent("mouseUpEvent",i)}return this._startScrollCoordinate=null,this._prevYAxisRanges.clear(),this._xAxisStartScaleCoordinate=null,this._xAxisStartScaleDistance=0,this._xAxisScale=1,this._yAxisStartScaleDistance=0,this._touchCoordinate=null,this._touchCancelCrosshair=!1,this._touchZoomed=!1,this._chart.getChartStore().setCrosshair(),!0},t.prototype.tapEvent=function(t){var e=this._findWidgetByEvent(t),i=e.pane,r=e.widget,n=!1;if(null!==r){var o=this._makeWidgetEvent(t,r),a=r.dispatchEvent("mouseClickEvent",o);if(r.getName()===Et){var s=this._makeWidgetEvent(t,r),l=this._chart.getChartStore();a?(this._touchCancelCrosshair=!0,this._touchCoordinate=null,l.setCrosshair(void 0,{notInvalidate:!0}),n=!0):(this._touchCancelCrosshair||this._touchZoomed||(this._touchCoordinate={x:s.x,y:s.y},l.setCrosshair({x:s.x,y:s.y,paneId:null==i?void 0:i.getId()},{notInvalidate:!0}),n=!0),this._touchCancelCrosshair=!1)}(n||a)&&this._chart.updatePane(1)}return n},t.prototype.doubleTapEvent=function(t){return this.mouseDoubleClickEvent(t)},t.prototype.longTapEvent=function(t){var e=this._findWidgetByEvent(t),i=e.pane,r=e.widget;if(null!==r&&r.getName()===Et){var n=this._makeWidgetEvent(t,r);return this._touchCoordinate={x:n.x,y:n.y},this._chart.getChartStore().setCrosshair({x:n.x,y:n.y,paneId:null==i?void 0:i.getId()}),!0}return!1},t.prototype._processMainScrollingEvent=function(t,e){var i,r,n;if(null!==this._startScrollCoordinate){var o=t.getPane().getYAxisComponents();try{for(var a=s(o),l=a.next();!l.done;l=a.next()){var u=l.value,c=this._prevYAxisRanges.get(u);if(y(c)&&!u.getAutoCalcTickFlag()&&u.scrollZoomEnabled){null===(n=e.preventDefault)||void 0===n||n.call(e);var h=c.from,d=c.to,p=c.range,g=p*((u.reverse?this._startScrollCoordinate.y-e.y:e.y-this._startScrollCoordinate.y)/t.getBounding().height),v=h+g,f=d+g,m=u.valueToRealValue(v,{range:c}),_=u.valueToRealValue(f,{range:c}),x=u.realValueToDisplayValue(m,{range:c}),b=u.realValueToDisplayValue(_,{range:c});u.setRange({from:v,to:f,range:f-v,realFrom:m,realTo:_,realRange:_-m,displayFrom:x,displayTo:b,displayRange:b-x})}}}catch(t){i={error:t}}finally{try{l&&!l.done&&(r=a.return)&&r.call(a)}finally{if(i)throw i.error}}var w=e.x-this._startScrollCoordinate.x;this._chart.getChartStore().scroll(w)}},t.prototype._processXAxisScrollStartEvent=function(t,e){var i=t.dispatchEvent("mouseDownEvent",e);return i&&this._chart.updatePane(1),this._xAxisStartScaleCoordinate={x:e.x,y:e.y},this._xAxisStartScaleDistance=e.pageX,i},t.prototype._processXAxisScrollingEvent=function(t,e){var i=t.dispatchEvent("pressedMouseMoveEvent",e);if(i)this._chart.updatePane(1);else if(t.getPane().getXAxisComponent().scrollZoomEnabled&&0!==this._xAxisStartScaleDistance){var r=this._xAxisStartScaleDistance/e.pageX;if(Number.isFinite(r)){var n=10*(r-this._xAxisScale);this._xAxisScale=r,this._chart.getChartStore().zoom(n,this._xAxisStartScaleCoordinate,"xAxis")}}return i},t.prototype._processYAxisScaleStartEvent=function(t,e){var i=t.dispatchEvent("mouseDownEvent",e);i&&this._chart.updatePane(1);var n=this._getYAxisScaleTargetByWidget(t),o=n.getRange();return this._prevYAxisRanges.set(n,r({},o)),this._yAxisStartScaleDistance=e.pageY,i},t.prototype._processYAxisScalingEvent=function(t,e){var i,r=t.dispatchEvent("pressedMouseMoveEvent",e);if(r)this._chart.updatePane(1);else{var n=this._getYAxisByWidget(t),o=this._getYAxisScaleTargetByWidget(t),a=this._prevYAxisRanges.get(o);if(y(a)&&n.scrollZoomEnabled&&0!==this._yAxisStartScaleDistance){null===(i=e.preventDefault)||void 0===i||i.call(e);var s=e.pageY/this._yAxisStartScaleDistance;this._zoomYAxis(o,s,a),this._syncManualYAxesValueRange(t,o)}}return r},t.prototype._zoomYAxis=function(t,e,i){var r=null!=i?i:t.getRange(),n=r.from,o=r.to,a=r.range,s=a*e,l=(s-a)/2,u=n-l,c=o+l,h=t.valueToRealValue(u,{range:r}),d=t.valueToRealValue(c,{range:r}),p=t.realValueToDisplayValue(h,{range:r}),g=t.realValueToDisplayValue(d,{range:r});t.setRange({from:u,to:c,range:s,realFrom:h,realTo:d,realRange:d-h,displayFrom:p,displayTo:g,displayRange:g-p}),this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0})},t.prototype._findWidgetByEvent=function(t){var e,i,r,n,o,a,l=t.x,u=t.y,c=this._chart.getSeparatorPanes(),h=this._chart.getStyles().separator.size;try{for(var d=s(c),p=d.next();!p.done;p=d.next()){var g=p.value[1],v=(b=g.getBounding()).top-Math.round((7-h)/2);if(l>=b.left&&l<=b.left+b.width&&u>=v&&u<=v+7)return{pane:g,widget:g.getWidget()}}}catch(t){e={error:t}}finally{try{p&&!p.done&&(i=d.return)&&i.call(d)}finally{if(e)throw e.error}}var f=this._chart.getDrawPanes(),m=null;try{for(var _=s(f),x=_.next();!x.done;x=_.next()){var b,w=x.value;if(l>=(b=w.getBounding()).left&&l<=b.left+b.width&&u>=b.top&&u<=b.top+b.height){m=w;break}}}catch(t){r={error:t}}finally{try{x&&!x.done&&(n=_.return)&&n.call(_)}finally{if(r)throw r.error}}var C=null;if(null!==m){if(!y(C)){var E=m.getMainWidget(),T=E.getBounding();l>=T.left&&l<=T.left+T.width&&u>=T.top&&u<=T.top+T.height&&(C=E)}if(!y(C))try{for(var I=s(m.getYAxisWidgets()),S=I.next();!S.done;S=I.next()){var A=S.value,M=A.getBounding();if(l>=M.left&&l<=M.left+M.width&&u>=M.top&&u<=M.top+M.height){C=A;break}}}catch(t){o={error:t}}finally{try{S&&!S.done&&(a=I.return)&&a.call(I)}finally{if(o)throw o.error}}}return{pane:m,widget:C}},t.prototype._makeWidgetEvent=function(t,e){var i,n,o,a=null!==(i=null==e?void 0:e.getBounding())&&void 0!==i?i:null;return r(r({},t),{x:t.x-(null!==(n=null==a?void 0:a.left)&&void 0!==n?n:0),y:t.y-(null!==(o=null==a?void 0:a.top)&&void 0!==o?o:0)})},t.prototype.stopFlingScroll=function(){var t;null===(t=this._flingScrollAnimation)||void 0===t||t.cancel(),this._flingScrollAnimation=null},t.prototype.destroy=function(){this.stopFlingScroll(),document.removeEventListener("keydown",this._boundKeyBoardDownEvent),this._event.destroy()},t}();function Ft(t,e){var i,n=t.figures,o=t.styles,a=N(o,"texts",e.texts),s=a.length,l=N(o,"circles",e.circles),u=l.length,c=N(o,"bars",e.bars),h=c.length,d=N(o,"lines",e.lines),p=d.length,g=0,v=0,f=0,m=0,_=[],x=0;return n.forEach(function(t){switch(t.type){case"text":x=g,i=a[g%s],g++;break;case"circle":x=v;var e=l[v%u];i=r(r({},e),{color:e.noChangeColor}),v++;break;case"bar":x=f;var n=c[f%h];i=r(r({},n),{color:n.noChangeColor}),f++;break;case"line":x=m,i=d[m%p],m++}y(t.type)&&_.push({figure:t,defaultStyles:r({},i),index:x})}),_}function Lt(t,e,i,n,o,a){void 0===a&&(a=Ft(t,n));var s=t.result;a.forEach(function(a){var l,u=a.figure,c=a.defaultStyles,h=a.index,d=null===(l=u.styles)||void 0===l?void 0:l.call(u,{data:{prev:s[e-1],current:s[e],next:s[e+1]},indicator:t,barSpace:i,defaultStyles:n}),p=y(d)?r(r({},c),d):c;o(u,p,h)})}var Rt=function(){function t(t){this.precision=4,this.calcParams=[],this.shouldOhlc=!1,this.shouldFormatBigNumber=!1,this.visible=!0,this.zLevel=0,this.series="normal",this.figures=[],this.minValue=null,this.maxValue=null,this.styles=null,this.shouldUpdate=function(t,e){var i=JSON.stringify(t.calcParams)!==JSON.stringify(e.calcParams)||JSON.stringify(t.figures)!==JSON.stringify(e.figures)||t.calc!==e.calc;return{calc:i,draw:i||t.shortName!==e.shortName||t.paneId!==e.paneId||t.yAxisId!==e.yAxisId||t.series!==e.series||t.minValue!==e.minValue||t.maxValue!==e.maxValue||t.precision!==e.precision||t.shouldOhlc!==e.shouldOhlc||t.shouldFormatBigNumber!==e.shouldFormatBigNumber||t.visible!==e.visible||t.zLevel!==e.zLevel||t.extendData!==e.extendData||t.regenerateFigures!==e.regenerateFigures||t.createTooltipDataSource!==e.createTooltipDataSource||t.draw!==e.draw}},this.calc=function(){return[]},this.regenerateFigures=null,this.createTooltipDataSource=null,this.draw=null,this.result=[],this._lockSeriesPrecision=!1,this.override(t),this._lockSeriesPrecision=!1}return t.prototype.override=function(t){var e,i,o=this,a=o.result;o._prevIndicator;var s=n(o,["result","_prevIndicator"]);this._prevIndicator=r(r({},d(s)),{result:a});var l=t.id,u=t.name,p=t.shortName,v=t.precision,m=t.styles,x=t.figures,b=t.calcParams,w=n(t,["id","name","shortName","precision","styles","figures","calcParams"]);!_(this.id)&&_(l)&&(this.id=l),_(this.name)||(this.name=null!=u?u:""),this.shortName=null!==(e=null!=p?p:this.shortName)&&void 0!==e?e:this.name,f(v)&&(this.precision=v,this._lockSeriesPrecision=!0),y(m)&&(null!==(i=this.styles)&&void 0!==i||(this.styles={}),c(this.styles,h(m))),c(this,h(w)),y(b)&&(this.calcParams=d(b),g(this.regenerateFigures)&&(this.figures=this.regenerateFigures(this.calcParams))),y(x)&&(this.figures=d(x))},t.prototype.setSeriesPrecision=function(t){this._lockSeriesPrecision||(this.precision=t)},t.prototype.shouldUpdateImp=function(){var t=this._prevIndicator.zLevel!==this.zLevel,e=this.shouldUpdate(this._prevIndicator,this);return m(e)?{calc:e,draw:e,sort:t}:r(r({},e),{sort:t})},t.prototype.calcImp=function(t){return o(this,void 0,void 0,function(){var e;return a(this,function(i){switch(i.label){case 0:return i.trys.push([0,2,,3]),[4,this.calc(t,this)];case 1:return e=i.sent(),this.result=e,[2,!0];case 2:return i.sent(),[2,!1];case 3:return[2]}})})},t.extend=function(e){return function(t){function r(){return t.call(this,e)||this}return i(r,t),r}(t)},t}(),Ot={name:"AO",shortName:"AO",calcParams:[5,34],figures:[{key:"ao",title:"AO: ",type:"bar",baseValue:0,styles:function(t){var e,i,r=t.data,n=t.indicator,o=t.defaultStyles,a=r.prev,s=r.current,l=null!==(e=null==a?void 0:a.ao)&&void 0!==e?e:Number.MIN_SAFE_INTEGER,u=null!==(i=null==s?void 0:s.ao)&&void 0!==i?i:Number.MIN_SAFE_INTEGER,c="";return{color:c=u>l?N(n.styles,"bars[0].upColor",o.bars[0].upColor):N(n.styles,"bars[0].downColor",o.bars[0].downColor),style:u>l?"stroke":"fill",borderColor:c}}}],calc:function(t,e){var i=e.calcParams,r=Math.max(i[0],i[1]),n=0,o=0,a=0,s=0;return t.map(function(e,l){var u={},c=(e.low+e.high)/2;if(n+=c,o+=c,l>=i[0]-1){a=n/i[0];var h=t[l-(i[0]-1)];n-=(h.low+h.high)/2}if(l>=i[1]-1){s=o/i[1];h=t[l-(i[1]-1)];o-=(h.low+h.high)/2}return l>=r-1&&(u.ao=a-s),u})}};var Yt={name:"BOLL",shortName:"BOLL",series:"price",calcParams:[20,2],precision:2,shouldOhlc:!0,figures:[{key:"up",title:"UP: ",type:"line"},{key:"mid",title:"MID: ",type:"line"},{key:"dn",title:"DN: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=i[0]-1,n=0;return t.map(function(e,o){var a=e.close,s={};if(n+=a,o>=r){s.mid=n/i[0];var l=function(t,e){var i=t.length,r=0;return t.forEach(function(t){var i=t.close-e;r+=i*i}),r=Math.abs(r),Math.sqrt(r/i)}(t.slice(o-r,o+1),s.mid);s.up=s.mid+i[1]*l,s.dn=s.mid-i[1]*l,n-=t[o-r].close}return s})}},Wt={name:"BBI",shortName:"BBI",series:"price",precision:2,calcParams:[3,6,12,24],shouldOhlc:!0,figures:[{key:"bbi",title:"BBI: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=Math.max.apply(Math,u([],l(i),!1)),n=[],o=[];return t.map(function(e,a){var s={},l=e.close;if(i.forEach(function(e,i){var r;n[i]=(null!==(r=n[i])&&void 0!==r?r:0)+l,a>=e-1&&(o[i]=n[i]/e,n[i]-=t[a-(e-1)].close)}),a>=r-1){var u=0;o.forEach(function(t){u+=t}),s.bbi=i.length>0?u/i.length:0}return s})}},zt={name:"CCI",shortName:"CCI",calcParams:[20],figures:[{key:"cci",title:"CCI: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=i[0]-1,n=0,o=[];return t.map(function(e,a){var s={},l=(e.high+e.low+e.close)/3;if(n+=l,o.push(l),a>=r){var u=n/i[0],c=o.slice(a-r,a+1),h=0;c.forEach(function(t){h+=Math.abs(t-u)});var d=h/i[0];s.cci=0!==d?(l-u)/d/.015:0;var p=(t[a-r].high+t[a-r].low+t[a-r].close)/3;n-=p}return s})}},Vt={name:"CR",shortName:"CR",calcParams:[26,10,20,40,60],figures:[{key:"cr",title:"CR: ",type:"line"},{key:"ma1",title:"MA1: ",type:"line"},{key:"ma2",title:"MA2: ",type:"line"},{key:"ma3",title:"MA3: ",type:"line"},{key:"ma4",title:"MA4: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=Math.ceil(i[1]/2.5+1),n=Math.ceil(i[2]/2.5+1),o=Math.ceil(i[3]/2.5+1),a=Math.ceil(i[4]/2.5+1),s=0,l=[],u=0,c=[],h=0,d=[],p=0,g=[],v=0,f=0,y=[];return t.forEach(function(e,m){var _,x,b,w,C,E,T={},I=null!==(_=t[m-1])&&void 0!==_?_:e,S=(I.high+I.low)/2,A=Math.max(0,e.high-S),M=Math.max(0,S-e.low);if(v+=A,f+=M,m>=i[0]){var P=t[m-i[0]],D=null!==(x=t[m-i[0]-1])&&void 0!==x?x:P,k=(D.high+D.low)/2;v-=Math.max(0,P.high-k),f-=Math.max(0,k-P.low)}m>=i[0]-1&&(T.cr=0!==f?v/f*100:0,s+=T.cr,u+=T.cr,h+=T.cr,p+=T.cr,m>=i[0]+i[1]-2&&(l.push(s/i[1]),m>=i[0]+i[1]+r-3&&(T.ma1=l[l.length-1-r]),s-=null!==(b=y[m-(i[1]-1)].cr)&&void 0!==b?b:0),m>=i[0]+i[2]-2&&(c.push(u/i[2]),m>=i[0]+i[2]+n-3&&(T.ma2=c[c.length-1-n]),u-=null!==(w=y[m-(i[2]-1)].cr)&&void 0!==w?w:0),m>=i[0]+i[3]-2&&(d.push(h/i[3]),m>=i[0]+i[3]+o-3&&(T.ma3=d[d.length-1-o]),h-=null!==(C=y[m-(i[3]-1)].cr)&&void 0!==C?C:0),m>=i[0]+i[4]-2&&(g.push(p/i[4]),m>=i[0]+i[4]+a-3&&(T.ma4=g[g.length-1-a]),p-=null!==(E=y[m-(i[4]-1)].cr)&&void 0!==E?E:0)),y.push(T)}),y}},Nt={name:"DMA",shortName:"DMA",calcParams:[10,50,10],figures:[{key:"dma",title:"DMA: ",type:"line"},{key:"ama",title:"AMA: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=Math.max(i[0],i[1]),n=0,o=0,a=0,s=[];return t.forEach(function(e,l){var u,c={},h=e.close;n+=h,o+=h;var d=0,p=0;if(l>=i[0]-1&&(d=n/i[0],n-=t[l-(i[0]-1)].close),l>=i[1]-1&&(p=o/i[1],o-=t[l-(i[1]-1)].close),l>=r-1){var g=d-p;c.dma=g,a+=g,l>=r+i[2]-2&&(c.ama=a/i[2],a-=null!==(u=s[l-(i[2]-1)].dma)&&void 0!==u?u:0)}s.push(c)}),s}},Ht={name:"DMI",shortName:"DMI",calcParams:[14,6],figures:[{key:"pdi",title:"PDI: ",type:"line"},{key:"mdi",title:"MDI: ",type:"line"},{key:"adx",title:"ADX: ",type:"line"},{key:"adxr",title:"ADXR: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=0,a=0,s=0,l=0,u=0,c=0,h=[];return t.forEach(function(e,d){var p,g,v={},f=null!==(p=t[d-1])&&void 0!==p?p:e,y=f.close,m=e.high,_=e.low,x=m-_,b=Math.abs(m-y),w=Math.abs(y-_),C=m-f.high,E=f.low-_,T=Math.max(Math.max(x,b),w),I=C>0&&C>E?C:0,S=E>0&&E>C?E:0;if(r+=T,n+=I,o+=S,d>=i[0]-1){d>i[0]-1?(a=a-a/i[0]+T,s=s-s/i[0]+I,l=l-l/i[0]+S):(a=r,s=n,l=o);var A=0,M=0;0!==a&&(A=100*s/a,M=100*l/a),v.pdi=A,v.mdi=M;var P=0;M+A!==0&&(P=Math.abs(M-A)/(M+A)*100),u+=P,d>=2*i[0]-2&&(c=d>2*i[0]-2?(c*(i[0]-1)+P)/i[0]:u/i[0],v.adx=c,d>=2*i[0]+i[1]-3&&(v.adxr=((null!==(g=h[d-(i[1]-1)].adx)&&void 0!==g?g:0)+c)/2))}h.push(v)}),h}},Xt={name:"MACD",shortName:"MACD",calcParams:[12,26,9],figures:[{key:"dif",title:"DIF: ",type:"line"},{key:"dea",title:"DEA: ",type:"line"},{key:"macd",title:"MACD: ",type:"bar",baseValue:0,styles:function(t){var e,i,r=t.data,n=t.indicator,o=t.defaultStyles,a=r.prev,s=r.current,l=null!==(e=null==a?void 0:a.macd)&&void 0!==e?e:Number.MIN_SAFE_INTEGER,u=null!==(i=null==s?void 0:s.macd)&&void 0!==i?i:Number.MIN_SAFE_INTEGER,c="";return{style:l<u?"stroke":"fill",color:c=u>0?N(n.styles,"bars[0].upColor",o.bars[0].upColor):u<0?N(n.styles,"bars[0].downColor",o.bars[0].downColor):N(n.styles,"bars[0].noChangeColor",o.bars[0].noChangeColor),borderColor:c}}}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=0,a=0,s=0,l=0,u=Math.max(i[0],i[1]);return t.map(function(t,e){var c={},h=t.close;return r+=h,e>=i[0]-1&&(n=e>i[0]-1?(2*h+(i[0]-1)*n)/(i[0]+1):r/i[0]),e>=i[1]-1&&(o=e>i[1]-1?(2*h+(i[1]-1)*o)/(i[1]+1):r/i[1]),e>=u-1&&(a=n-o,c.dif=a,s+=a,e>=u+i[2]-2&&(l=e>u+i[2]-2?(2*a+l*(i[2]-1))/(i[2]+1):s/i[2],c.macd=2*(a-l),c.dea=l)),c})}},Ut={name:"RSI",shortName:"RSI",calcParams:[6,12,24],figures:[{key:"rsi1",title:"RSI1: ",type:"line"},{key:"rsi2",title:"RSI2: ",type:"line"},{key:"rsi3",title:"RSI3: ",type:"line"}],regenerateFigures:function(t){return t.map(function(t,e){var i=e+1;return{key:"rsi".concat(i),title:"RSI".concat(i,": "),type:"line"}})},calc:function(t,e){var i=e.calcParams,r=e.figures,n=[],o=[],a=[],s=[];return t.map(function(e,l){var u={},c=0===l?0:e.close-t[l-1].close,h=Math.max(c,0),d=Math.max(-c,0);return i.forEach(function(t,e){var i,c;n[e]=(null!==(i=n[e])&&void 0!==i?i:0)+h,o[e]=(null!==(c=o[e])&&void 0!==c?c:0)+d,l<t||(void 0===a[e]||void 0===s[e]?(a[e]=n[e]/t,s[e]=o[e]/t):(a[e]=(a[e]*(t-1)+h)/t,s[e]=(s[e]*(t-1)+d)/t),0===s[e]?u[r[e].key]=100:0===a[e]?u[r[e].key]=0:u[r[e].key]=100-100/(1+a[e]/s[e]))}),u})}},Gt={name:"KDJ",shortName:"KDJ",calcParams:[9,3,3],figures:[{key:"k",title:"K: ",type:"line"},{key:"d",title:"D: ",type:"line"},{key:"j",title:"J: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=[];return t.forEach(function(e,n){var o,a,s,l,u={},c=e.close;if(n>=i[0]-1){var h=L(t.slice(n-(i[0]-1),n+1),"high","low"),d=h[0],p=h[1],g=d-p,v=(c-p)/(0===g?1:g)*100;u.k=((i[1]-1)*(null!==(a=null===(o=r[n-1])||void 0===o?void 0:o.k)&&void 0!==a?a:50)+v)/i[1],u.d=((i[2]-1)*(null!==(l=null===(s=r[n-1])||void 0===s?void 0:s.d)&&void 0!==l?l:50)+u.k)/i[2],u.j=3*u.k-2*u.d}r.push(u)}),r}},Zt={name:"SAR",shortName:"SAR",series:"price",calcParams:[2,2,20],precision:2,shouldOhlc:!0,figures:[{key:"sar",title:"SAR: ",type:"circle",styles:function(t){var e,i,r,n=t.data,o=t.indicator,a=t.defaultStyles,s=n.current;return{color:(null!==(e=null==s?void 0:s.sar)&&void 0!==e?e:Number.MIN_SAFE_INTEGER)<((null!==(i=null==s?void 0:s.high)&&void 0!==i?i:0)+(null!==(r=null==s?void 0:s.low)&&void 0!==r?r:0))/2?N(o.styles,"circles[0].upColor",a.circles[0].upColor):N(o.styles,"circles[0].downColor",a.circles[0].downColor)}}}],calc:function(t,e){var i=e.calcParams,r=i[0]/100,n=i[1]/100,o=i[2]/100,a=r,s=-100,l=!1,u=0;return t.map(function(e,i){var c=u,h=e.high,d=e.low;if(l){(-100===s||s<h)&&(s=h,a=Math.min(a+n,o)),u=c+a*(s-c);var p=Math.min(t[Math.max(1,i)-1].low,d);u>e.low?(u=s,a=r,s=-100,l=!l):u>p&&(u=p)}else{(-100===s||s>d)&&(s=d,a=Math.min(a+n,o)),u=c+a*(s-c);var g=Math.max(t[Math.max(1,i)-1].high,h);u<e.high?(u=s,a=r,s=-100,l=!l):u<g&&(u=g)}return{high:h,low:d,sar:u}})}};function jt(){return{key:"volume",title:"VOLUME: ",type:"bar",baseValue:0,styles:function(t){var e=t.data,i=t.indicator,r=t.defaultStyles,n=e.current,o=N(i.styles,"bars[0].noChangeColor",r.bars[0].noChangeColor);return y(n)&&(n.close>n.open?o=N(i.styles,"bars[0].upColor",r.bars[0].upColor):n.close<n.open&&(o=N(i.styles,"bars[0].downColor",r.bars[0].downColor))),{color:o}}}}var qt={name:"VOL",shortName:"VOL",series:"volume",calcParams:[5,10,20],shouldFormatBigNumber:!0,precision:0,minValue:0,figures:[{key:"ma1",title:"MA5: ",type:"line"},{key:"ma2",title:"MA10: ",type:"line"},{key:"ma3",title:"MA20: ",type:"line"},jt()],regenerateFigures:function(t){var e=t.map(function(t,e){return{key:"ma".concat(e+1),title:"MA".concat(t,": "),type:"line"}});return e.push(jt()),e},calc:function(t,e){var i=e.calcParams,r=e.figures,n=[];return t.map(function(e,o){var a,s=null!==(a=e.volume)&&void 0!==a?a:0,l={volume:s,open:e.open,close:e.close};return i.forEach(function(e,i){var a,u;n[i]=(null!==(a=n[i])&&void 0!==a?a:0)+s,o>=e-1&&(l[r[i].key]=n[i]/e,n[i]-=null!==(u=t[o-(e-1)].volume)&&void 0!==u?u:0)}),l})}},Kt={name:"WR",shortName:"WR",calcParams:[6,10,14],figures:[{key:"wr1",title:"WR1: ",type:"line"},{key:"wr2",title:"WR2: ",type:"line"},{key:"wr3",title:"WR3: ",type:"line"}],regenerateFigures:function(t){return t.map(function(t,e){return{key:"wr".concat(e+1),title:"WR".concat(e+1,": "),type:"line"}})},calc:function(t,e){var i=e.calcParams,r=e.figures;return t.map(function(e,n){var o={},a=e.close;return i.forEach(function(e,i){var s=e-1;if(n>=s){var l=L(t.slice(n-s,n+1),"high","low"),u=l[0],c=u-l[1];o[r[i].key]=0===c?0:(a-u)/c*100}}),o})}},Qt={},$t=[{name:"AVP",shortName:"AVP",series:"price",precision:2,figures:[{key:"avp",title:"AVP: ",type:"line"}],calc:function(t){var e=0,i=0;return t.map(function(t){var r,n,o={},a=null!==(r=t.turnover)&&void 0!==r?r:0,s=null!==(n=t.volume)&&void 0!==n?n:0;return e+=a,0!==(i+=s)&&(o.avp=e/i),o})}},Ot,{name:"BIAS",shortName:"BIAS",calcParams:[6,12,24],figures:[{key:"bias1",title:"BIAS6: ",type:"line"},{key:"bias2",title:"BIAS12: ",type:"line"},{key:"bias3",title:"BIAS24: ",type:"line"}],regenerateFigures:function(t){return t.map(function(t,e){return{key:"bias".concat(e+1),title:"BIAS".concat(t,": "),type:"line"}})},calc:function(t,e){var i=e.calcParams,r=e.figures,n=[];return t.map(function(e,o){var a={},s=e.close;return i.forEach(function(e,l){var u;if(n[l]=(null!==(u=n[l])&&void 0!==u?u:0)+s,o>=e-1){var c=n[l]/i[l];a[r[l].key]=(s-c)/c*100,n[l]-=t[o-(e-1)].close}}),a})}},Yt,{name:"BRAR",shortName:"BRAR",calcParams:[26],figures:[{key:"br",title:"BR: ",type:"line"},{key:"ar",title:"AR: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=0,a=0;return t.map(function(e,s){var l,u,c={},h=e.high,d=e.low,p=e.open,g=(null!==(l=t[s-1])&&void 0!==l?l:e).close;if(o+=h-p,a+=p-d,r+=h-g,n+=g-d,s>=i[0]-1){c.ar=0!==a?o/a*100:0,c.br=0!==n?r/n*100:0;var v=t[s-(i[0]-1)],f=v.high,y=v.low,m=v.open,_=(null!==(u=t[s-i[0]])&&void 0!==u?u:t[s-(i[0]-1)]).close;r-=f-_,n-=_-y,o-=f-m,a-=m-y}return c})}},Wt,zt,Vt,Nt,Ht,{name:"EMV",shortName:"EMV",calcParams:[14,9],figures:[{key:"emv",title:"EMV: ",type:"line"},{key:"maEmv",title:"MAEMV: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=[];return t.map(function(e,o){var a,s={};if(o>0){var l=t[o-1],u=e.high,c=e.low,h=null!==(a=e.volume)&&void 0!==a?a:0,d=(u+c)/2-(l.high+l.low)/2;if(0===h||u-c===0)s.emv=0;else{var p=h/1e8/(u-c);s.emv=d/p}r+=s.emv,n.push(s.emv),o>=i[0]&&(s.maEmv=r/i[0],r-=n[o-i[0]])}return s})}},{name:"EMA",shortName:"EMA",series:"price",calcParams:[6,12,20],precision:2,shouldOhlc:!0,figures:[{key:"ema1",title:"EMA6: ",type:"line"},{key:"ema2",title:"EMA12: ",type:"line"},{key:"ema3",title:"EMA20: ",type:"line"}],regenerateFigures:function(t){return t.map(function(t,e){return{key:"ema".concat(e+1),title:"EMA".concat(t,": "),type:"line"}})},calc:function(t,e){var i=e.calcParams,r=e.figures,n=0,o=[];return t.map(function(t,e){var a={},s=t.close;return n+=s,i.forEach(function(t,i){e>=t-1&&(o[i]=e>t-1?(2*s+(t-1)*o[i])/(t+1):n/t,a[r[i].key]=o[i])}),a})}},{name:"MTM",shortName:"MTM",calcParams:[12,6],figures:[{key:"mtm",title:"MTM: ",type:"line"},{key:"maMtm",title:"MAMTM: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=[];return t.forEach(function(e,o){var a,s={};if(o>=i[0]){var l=e.close,u=t[o-i[0]].close;s.mtm=l-u,r+=s.mtm,o>=i[0]+i[1]-1&&(s.maMtm=r/i[1],r-=null!==(a=n[o-(i[1]-1)].mtm)&&void 0!==a?a:0)}n.push(s)}),n}},{name:"MA",shortName:"MA",series:"price",calcParams:[5,10,30,60],precision:2,shouldOhlc:!0,figures:[{key:"ma1",title:"MA5: ",type:"line"},{key:"ma2",title:"MA10: ",type:"line"},{key:"ma3",title:"MA30: ",type:"line"},{key:"ma4",title:"MA60: ",type:"line"}],regenerateFigures:function(t){return t.map(function(t,e){return{key:"ma".concat(e+1),title:"MA".concat(t,": "),type:"line"}})},calc:function(t,e){var i=e.calcParams,r=e.figures,n=[];return t.map(function(e,o){var a={},s=e.close;return i.forEach(function(e,i){var l;n[i]=(null!==(l=n[i])&&void 0!==l?l:0)+s,o>=e-1&&(a[r[i].key]=n[i]/e,n[i]-=t[o-(e-1)].close)}),a})}},Xt,{name:"OBV",shortName:"OBV",calcParams:[30],figures:[{key:"obv",title:"OBV: ",type:"line"},{key:"maObv",title:"MAOBV: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=[];return t.forEach(function(e,a){var s,l,u,c,h=null!==(s=t[a-1])&&void 0!==s?s:e;e.close<h.close?n-=null!==(l=e.volume)&&void 0!==l?l:0:e.close>h.close&&(n+=null!==(u=e.volume)&&void 0!==u?u:0);var d={obv:n};r+=n,a>=i[0]-1&&(d.maObv=r/i[0],r-=null!==(c=o[a-(i[0]-1)].obv)&&void 0!==c?c:0),o.push(d)}),o}},{name:"PVT",shortName:"PVT",figures:[{key:"pvt",title:"PVT: ",type:"line"}],calc:function(t){var e=0;return t.map(function(i,r){var n,o,a={},s=i.close,l=null!==(n=i.volume)&&void 0!==n?n:1,u=(null!==(o=t[r-1])&&void 0!==o?o:i).close,c=0;return 0!==u&&(c=(s-u)/u*l),e+=c,a.pvt=e,a})}},{name:"PSY",shortName:"PSY",calcParams:[12,6],figures:[{key:"psy",title:"PSY: ",type:"line"},{key:"maPsy",title:"MAPSY: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=[],a=[];return t.forEach(function(e,s){var l,u,c={},h=(null!==(l=t[s-1])&&void 0!==l?l:e).close,d=e.close-h>0?1:0;o.push(d),r+=d,s>=i[0]-1&&(c.psy=r/i[0]*100,n+=c.psy,s>=i[0]+i[1]-2&&(c.maPsy=n/i[1],n-=null!==(u=a[s-(i[1]-1)].psy)&&void 0!==u?u:0),r-=o[s-(i[0]-1)]),a.push(c)}),a}},{name:"ROC",shortName:"ROC",calcParams:[12,6],figures:[{key:"roc",title:"ROC: ",type:"line"},{key:"maRoc",title:"MAROC: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=[],n=0;return t.forEach(function(e,o){var a,s={};if(o>=i[0]){var l=e.close,u=t[o-i[0]].close;s.roc=0!==u?(l-u)/u*100:0,n+=s.roc,o>=i[0]+i[1]-1&&(s.maRoc=n/i[1],n-=null!==(a=r[o-(i[1]-1)].roc)&&void 0!==a?a:0)}r.push(s)}),r}},Ut,{name:"SMA",shortName:"SMA",series:"price",calcParams:[12,2],precision:2,figures:[{key:"sma",title:"SMA: ",type:"line"}],shouldOhlc:!0,calc:function(t,e){var i=e.calcParams,r=0,n=0;return t.map(function(t,e){var o={},a=t.close;return r+=a,e>=i[0]-1&&(n=e>i[0]-1?(a*i[1]+n*(i[0]-i[1]+1))/(i[0]+1):r/i[0],o.sma=n),o})}},Gt,Zt,{name:"TRIX",shortName:"TRIX",calcParams:[12,9],figures:[{key:"trix",title:"TRIX: ",type:"line"},{key:"maTrix",title:"MATRIX: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=0,a=0,s=0,l=0,u=0,c=[];return t.forEach(function(t,e){var h,d={},p=t.close;if(r+=p,e>=i[0]-1&&(n=e>i[0]-1?(2*p+(i[0]-1)*n)/(i[0]+1):r/i[0],s+=n,e>=2*i[0]-2&&(o=e>2*i[0]-2?(2*n+(i[0]-1)*o)/(i[0]+1):s/i[0],l+=o,e>=3*i[0]-3))){var g=0,v=0;e>3*i[0]-3?v=((g=(2*o+(i[0]-1)*a)/(i[0]+1))-a)/a*100:g=l/i[0],a=g,d.trix=v,u+=v,e>=3*i[0]+i[1]-4&&(d.maTrix=u/i[1],u-=null!==(h=c[e-(i[1]-1)].trix)&&void 0!==h?h:0)}c.push(d)}),c}},qt,{name:"VR",shortName:"VR",calcParams:[26,6],figures:[{key:"vr",title:"VR: ",type:"line"},{key:"maVr",title:"MAVR: ",type:"line"}],calc:function(t,e){var i=e.calcParams,r=0,n=0,o=0,a=0,s=[];return t.forEach(function(e,l){var u,c,h,d,p,g={},v=e.close,f=(null!==(u=t[l-1])&&void 0!==u?u:e).close,y=null!==(c=e.volume)&&void 0!==c?c:0;if(v>f?r+=y:v<f?n+=y:o+=y,l>=i[0]-1){var m=o/2;g.vr=n+m===0?0:(r+m)/(n+m)*100,a+=g.vr,l>=i[0]+i[1]-2&&(g.maVr=a/i[1],a-=null!==(h=s[l-(i[1]-1)].vr)&&void 0!==h?h:0);var _=t[l-(i[0]-1)],x=null!==(d=t[l-i[0]])&&void 0!==d?d:_,b=_.close,w=null!==(p=_.volume)&&void 0!==p?p:0;b>x.close?r-=w:b<x.close?n-=w:o-=w}s.push(g)}),s}},Kt];function Jt(t){var e;return null!==(e=Qt[t])&&void 0!==e?e:null}$t.forEach(function(t){Qt[t.name]=Rt.extend(t)});var te=function(){function t(){this._children=[],this._callbacks=new Map}return t.prototype.registerEvent=function(t,e){return this._callbacks.set(t,e),this},t.prototype.onEvent=function(t,e){var i=this._callbacks.get(t);return!(!y(i)||!this.checkEventOn(e))&&i(e)},t.prototype.dispatchEventToChildren=function(t,e){var i=this._children.length-1;if(i>-1)for(var r=i;r>-1;r--)if(this._children[r].dispatchEvent(t,e))return!0;return!1},t.prototype.dispatchEvent=function(t,e){return!!this.dispatchEventToChildren(t,e)||this.onEvent(t,e)},t.prototype.addChild=function(t){return this._children.push(t),this},t.prototype.clear=function(){this._children=[]},t}(),ee=function(t){function e(e){var i=t.call(this)||this;return i.attrs=e.attrs,i.styles=e.styles,i}return i(e,t),e.prototype.checkEventOn=function(t){return this.checkEventOnImp(t,this.attrs,this.styles)},e.prototype.setAttrs=function(t){return this.attrs=t,this},e.prototype.setStyles=function(t){return this.styles=t,this},e.prototype.draw=function(t){this.drawImp(t,this.attrs,this.styles)},e.extend=function(t){var r=function(e){function r(){return null!==e&&e.apply(this,arguments)||this}return i(r,e),r.prototype.checkEventOnImp=function(e,i,r){return t.checkEventOn(e,i,r)},r.prototype.drawImp=function(e,i,r){t.draw(e,i,r)},r}(e);return r},e}(te);function ie(t,e){var i,r,n=[];n=n.concat(e);try{for(var o=s(n),a=o.next();!a.done;a=o.next()){var l=a.value.coordinates;if(l.length>1)for(var u=1;u<l.length;u++){var c=l[u-1],h=l[u];if(c.x===h.x){if(Math.abs(c.y-t.y)+Math.abs(h.y-t.y)-Math.abs(c.y-h.y)<4&&Math.abs(t.x-c.x)<2)return!0}else{var d=oe(c,h),p=re(d,t),g=Math.abs(p-t.y);if(Math.abs(c.x-t.x)+Math.abs(h.x-t.x)-Math.abs(c.x-h.x)<4&&g*g/(d[0]*d[0]+1)<4)return!0}}}}catch(t){i={error:t}}finally{try{a&&!a.done&&(r=o.return)&&r.call(o)}finally{if(i)throw i.error}}return!1}function re(t,e){return null!==t?e.x*t[0]+t[1]:e.y}function ne(t,e,i){return re(oe(t,e),i)}function oe(t,e){var i=t.x-e.x;if(0!==i){var r=(t.y-e.y)/i;return[r,t.y-r*t.x]}return null}function ae(t,e,i){var r=e.length,n=f(i)?i>0&&i<1?i:0:i?.5:0;if(n>0&&r>2){for(var o=e[0].x,a=e[0].y,s=1;s<r-1;s++){var l=e[s-1],u=e[s],c=e[s+1],h=u.x-l.x,d=u.y-l.y,p=c.x-u.x,g=c.y-u.y,v=c.x-l.x,y=c.y-l.y,m=Math.sqrt(h*h+d*d),_=Math.sqrt(p*p+g*g),x=_/(_+m),b=u.x+v*n*x,w=u.y+y*n*x;b=Math.min(b,Math.max(c.x,u.x)),w=Math.min(w,Math.max(c.y,u.y)),b=Math.max(b,Math.min(c.x,u.x)),w=Math.max(w,Math.min(c.y,u.y)),v=b-u.x,y=w-u.y;var C=u.x-v*m/_,E=u.y-y*m/_;C=Math.min(C,Math.max(l.x,u.x)),E=Math.min(E,Math.max(l.y,u.y)),C=Math.max(C,Math.min(l.x,u.x)),E=Math.max(E,Math.min(l.y,u.y)),v=u.x-C,y=u.y-E,b=u.x+v*_/m,w=u.y+y*_/m,t.bezierCurveTo(o,a,C,E,u.x,u.y),o=b,a=w}var T=e[r-1];t.bezierCurveTo(o,a,T.x,T.y,T.x,T.y)}else for(s=1;s<r;s++)t.lineTo(e[s].x,e[s].y)}var se={name:"line",checkEventOn:ie,draw:function(t,e,i){!function(t,e,i){var r=[];r=r.concat(e);var n=i.style,o=void 0===n?"solid":n,a=i.smooth,s=void 0!==a&&a,l=i.size,u=void 0===l?1:l,c=i.color,h=void 0===c?"currentColor":c,d=i.dashedValue,p=void 0===d?[2,2]:d,g=i.lineCap,v=i.lineJoin,y=f(s)?s>0:s;t.lineWidth=u,t.strokeStyle=h,_(g)?t.lineCap=g:t.lineCap=y?"round":"butt",_(v)?t.lineJoin=v:t.lineJoin=y?"round":"miter","dashed"===o?t.setLineDash(p):t.setLineDash([]);var m=u%2==1?.5:0;r.forEach(function(e){var i=e.coordinates;i.length>1&&(2!==i.length||i[0].x!==i[1].x&&i[0].y!==i[1].y?(t.save(),u%2==1&&t.translate(.5,.5),t.beginPath(),t.moveTo(i[0].x,i[0].y),ae(t,i,s),t.stroke(),t.closePath(),t.restore()):(t.beginPath(),i[0].x===i[1].x?(t.moveTo(i[0].x+m,i[0].y),t.lineTo(i[1].x+m,i[1].y)):(t.moveTo(i[0].x,i[0].y+m),t.lineTo(i[1].x,i[1].y+m)),t.stroke(),t.closePath()))})}(t,e,i)}};function le(t,e){var i=t.x-e.x,r=t.y-e.y;return Math.sqrt(i*i+r*r)}function ue(t,e){var i,r,n=[];n=n.concat(e);try{for(var o=s(n),a=o.next();!a.done;a=o.next()){var l=a.value;if(Math.abs(le(t,l)-l.r)<2){var u=l.r,c=l.startAngle,h=l.endAngle,d=2*Math.PI,p=h-c;if(Math.abs(p)>=d)return!0;if(((Math.atan2(t.y-l.y,t.x-l.x)-c)%d+d)%d<=(p%d+d)%d)return!0;var g={x:u*Math.cos(c)+l.x,y:u*Math.sin(c)+l.y},v={x:u*Math.cos(h)+l.x,y:u*Math.sin(h)+l.y};if(le(t,g)<2||le(t,v)<2)return!0}}}catch(t){i={error:t}}finally{try{a&&!a.done&&(r=o.return)&&r.call(o)}finally{if(i)throw i.error}}return!1}var ce={name:"arc",checkEventOn:ue,draw:function(t,e,i){!function(t,e,i){var r=[];r=r.concat(e);var n=i.style,o=void 0===n?"solid":n,a=i.size,s=void 0===a?1:a,l=i.color,u=void 0===l?"currentColor":l,c=i.dashedValue,h=void 0===c?[2,2]:c;t.lineWidth=s,t.strokeStyle=u,"dashed"===o?t.setLineDash(h):t.setLineDash([]),r.forEach(function(e){var i=e.x,r=e.y,n=e.r,o=e.startAngle,a=e.endAngle;t.beginPath(),t.arc(i,r,n,o,a),t.stroke(),t.closePath()})}(t,e,i)}};function he(t){return"transparent"===t||"none"===t||/^[rR][gG][Bb][Aa]\(([\s]*(2[0-4][0-9]|25[0-5]|[01]?[0-9][0-9]?)[\s]*,){3}[\s]*0(?:\.0+)?[\s]*\)$/.test(t)||/^[rR][gG][Bb][Aa]\([\s]*(2[0-4][0-9]|25[0-5]|[01]?[0-9][0-9]?)[\s]+(2[0-4][0-9]|25[0-5]|[01]?[0-9][0-9]?)[\s]+(2[0-4][0-9]|25[0-5]|[01]?[0-9][0-9]?)[\s]*\/[\s]*0(?:\.0+)?%?[\s]*\)$/.test(t)||/^[hH][Ss][Ll][Aa]\(([\s]*(360|3[0-5][0-9]|[012]?[0-9][0-9]?)[\s]*,)([\s]*((100|[0-9][0-9]?)%|0)[\s]*,){2}[\s]*0(?:\.0+)?[\s]*\)$/.test(t)||/^#(?:[0-9A-Fa-f]{6}00|[0-9A-Fa-f]{3}0)$/.test(t)}function de(t,e){var i=t.replace(/^#/,""),r=e;8===i.length?(null!=r||(r=parseInt(i.slice(6,8),16)/255),i=i.slice(0,6)):4===i.length&&(null!=r||(r=parseInt(i.slice(3,4),16)/15),i=i.slice(0,3)),3===i.length&&(i="".concat(i[0]).concat(i[0]).concat(i[1]).concat(i[1]).concat(i[2]).concat(i[2]));var n=parseInt(i,16),o=n>>8&255,a=255&n;return"rgba(".concat(n>>16&255,", ").concat(o,", ").concat(a,", ").concat(null!=r?r:1,")")}function pe(t,e){var i,r,n=[];n=n.concat(e);try{for(var o=s(n),a=o.next();!a.done;a=o.next()){var l=a.value,u=l.x,c=l.y,h=l.r,d=t.x-u,p=t.y-c;if(!(d*d+p*p>h*h))return!0}}catch(t){i={error:t}}finally{try{a&&!a.done&&(r=o.return)&&r.call(o)}finally{if(i)throw i.error}}return!1}var ge={name:"circle",checkEventOn:pe,draw:function(t,e,i){!function(t,e,i){var r=[];r=r.concat(e);var n=i.style,o=void 0===n?"fill":n,a=i.color,s=void 0===a?"currentColor":a,l=i.borderSize,u=void 0===l?1:l,c=i.borderColor,h=void 0===c?"currentColor":c,d=i.borderStyle,p=void 0===d?"solid":d,g=i.borderDashedValue,v=void 0===g?[2,2]:g,f=!("fill"!==o&&"stroke_fill"!==i.style||_(s)&&he(s));f&&(t.fillStyle=s,r.forEach(function(e){var i=e.x,r=e.y,n=e.r;t.beginPath(),t.arc(i,r,n,0,2*Math.PI),t.closePath(),t.fill()})),("stroke"===o||"stroke_fill"===i.style)&&u>0&&!he(h)&&(t.strokeStyle=h,t.lineWidth=u,"dashed"===p?t.setLineDash(v):t.setLineDash([]),r.forEach(function(e){var i=e.x,r=e.y,n=e.r;(!f||n>u)&&(t.beginPath(),t.arc(i,r,n,0,2*Math.PI),t.closePath(),t.stroke())}))}(t,e,i)}};function ve(t,e){var i,r,n=[];n=n.concat(e);try{for(var o=s(n),a=o.next();!a.done;a=o.next()){var l=a.value,u=l.x,c=l.width;c<4&&(u-=2,c=4);var h=l.y,d=l.height;if(d<4&&(h-=2,d=4),t.x>=u&&t.x<=u+c&&t.y>=h&&t.y<=h+d)return!0}}catch(t){i={error:t}}finally{try{a&&!a.done&&(r=o.return)&&r.call(o)}finally{if(i)throw i.error}}return!1}function fe(t,e,i){var r,n=[];n=n.concat(e);var o=i.style,a=void 0===o?"fill":o,s=i.color,l=void 0===s?"transparent":s,u=i.borderSize,c=void 0===u?1:u,h=i.borderColor,d=void 0===h?"transparent":h,p=i.borderStyle,g=void 0===p?"solid":p,v=i.borderRadius,f=void 0===v?0:v,y=i.borderDashedValue,m=void 0===y?[2,2]:y,x=null!==(r=t.roundRect)&&void 0!==r?r:t.rect,b=!("fill"!==a&&"stroke_fill"!==i.style||_(l)&&he(l));if(b&&(t.fillStyle=l,n.forEach(function(e){var i=e.x,r=e.y,n=e.width,o=e.height;t.beginPath(),x.call(t,i,r,n,o,f),t.closePath(),t.fill()})),("stroke"===a||"stroke_fill"===i.style)&&c>0&&!he(d)){t.strokeStyle=d,t.fillStyle=d,t.lineWidth=c,"dashed"===g?t.setLineDash(m):t.setLineDash([]);var w=c%2==1?.5:0,C=Math.round(2*w);n.forEach(function(e){var i=e.x,r=e.y,n=e.width,o=e.height;n>2*c&&o>2*c?(t.beginPath(),x.call(t,i+w,r+w,n-C,o-C,f),t.closePath(),t.stroke()):b||t.fillRect(i,r,n,o)})}}var ye={name:"rect",checkEventOn:ve,draw:function(t,e,i){fe(t,e,i)}},me={A:7,C:6,H:1,L:2,M:2,Q:4,S:4,T:2,V:1,Z:0},_e=[],xe=new Map,be=/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;function we(t,e,i){return t+(i?e:0)}function Ce(t,e,i,r,n,o,a,s,l){var u=Math.abs(i),c=Math.abs(r);if(t===s&&e===l)return[];if(0===u||0===c)return[];var h=n%360*Math.PI/180,d=Math.cos(h),p=Math.sin(h),g=(t-s)/2,v=(e-l)/2,f=d*g+p*v,y=-p*g+d*v,m=Math.pow(f,2)/Math.pow(u,2)+Math.pow(y,2)/Math.pow(c,2);if(m>1){var _=Math.sqrt(m);u*=_,c*=_}var x=Math.pow(u,2),b=Math.pow(c,2),w=Math.pow(f,2),C=x*Math.pow(y,2)+b*w,E=Math.max(0,x*b-C),T=0===C?0:(o===a?-1:1)*Math.sqrt(E/C),I=T*(u*y/c),S=T*(-c*f/u),A=d*I-p*S+(t+s)/2,M=p*I+d*S+(e+l)/2,P=Math.atan2((y-S)/c,(f-I)/u),D=Math.atan2((-y-S)/c,(-f-I)/u)-P;D<0&&1===a?D+=2*Math.PI:D>0&&0===a&&(D-=2*Math.PI);for(var k=Math.ceil(Math.abs(D)/(Math.PI/2)),B=D/k,F=[],L=0;L<k;L++){var R=P+L*B,O=R+B,Y=4/3*Math.tan((O-R)/4),W=Math.cos(R),z=Math.sin(R),V=Math.cos(O),N=Math.sin(O),H=A+u*W*d-c*z*p,X=M+u*W*p+c*z*d,U=A+u*V*d-c*N*p,G=M+u*V*p+c*N*d,Z=-u*z*d-c*W*p,j=-u*z*p+c*W*d,q=-u*N*d-c*V*p,K=-u*N*p+c*V*d;F.push({type:"C",cp1X:H+Y*Z,cp1Y:X+Y*j,cp2X:U-Y*q,cp2Y:G-Y*K,x:U,y:G})}return F}function Ee(t){var e=function(t){var e=[],i=0;be.lastIndex=0;for(var r=be.exec(t);null!==r;){if(!/^[\s,]*$/.test(t.slice(i,r.index)))return null;var n=r[0];if(/^[a-zA-Z]$/.test(n))e.push(n);else{var o=Number(n);if(!isFinite(o))return null;e.push(o)}i=be.lastIndex,r=be.exec(t)}return/^[\s,]*$/.test(t.slice(i))?e:null}(t);if(null===e)return _e;for(var i=[],r=0,n="",o=0,a=0,s=0,c=0,h=0,d=0,p=0,g=0,v="",f=!1;r<e.length;){if("string"==typeof e[r]){var y=(n=e[r++]).toUpperCase();if(void 0===me[y])return _e;if("Z"===y){i.push({type:"Z"}),o=s,a=c,v="Z",n="";continue}f="M"===y}else if(""===n)return _e;var m=n.toUpperCase(),_=me[m];if(r+_>e.length)return _e;for(var x=[],b=0;b<_;b++){var w=e[r+b];if("number"!=typeof w)return _e;x.push(w)}r+=_;var C=n===n.toLowerCase();switch(m){case"M":var E=we(x[0],o,C),T=we(x[1],a,C);f?(i.push({type:"M",x:E,y:T}),s=E,c=T,f=!1):i.push({type:"L",x:E,y:T}),o=E,a=T;break;case"L":o=we(x[0],o,C),a=we(x[1],a,C),i.push({type:"L",x:o,y:a});break;case"H":o=we(x[0],o,C),i.push({type:"L",x:o,y:a});break;case"V":a=we(x[0],a,C),i.push({type:"L",x:o,y:a});break;case"C":var I=we(x[0],o,C),S=we(x[1],a,C),A=we(x[2],o,C),M=we(x[3],a,C);E=we(x[4],o,C),T=we(x[5],a,C);i.push({type:"C",cp1X:I,cp1Y:S,cp2X:A,cp2Y:M,x:E,y:T}),h=A,d=M,o=E,a=T;break;case"S":I="C"===v||"S"===v?2*o-h:o,S="C"===v||"S"===v?2*a-d:a,A=we(x[0],o,C),M=we(x[1],a,C),E=we(x[2],o,C),T=we(x[3],a,C);i.push({type:"C",cp1X:I,cp1Y:S,cp2X:A,cp2Y:M,x:E,y:T}),h=A,d=M,o=E,a=T;break;case"Q":var P=we(x[0],o,C),D=we(x[1],a,C);E=we(x[2],o,C),T=we(x[3],a,C);i.push({type:"Q",cpX:P,cpY:D,x:E,y:T}),p=P,g=D,o=E,a=T;break;case"T":P="Q"===v||"T"===v?2*o-p:o,D="Q"===v||"T"===v?2*a-g:a,E=we(x[0],o,C),T=we(x[1],a,C);i.push({type:"Q",cpX:P,cpY:D,x:E,y:T}),p=P,g=D,o=E,a=T;break;case"A":if(0!==x[3]&&1!==x[3]||0!==x[4]&&1!==x[4])return _e;E=we(x[5],o,C),T=we(x[6],a,C);0===x[0]||0===x[1]?i.push({type:"L",x:E,y:T}):i.push.apply(i,u([],l(Ce(o,a,x[0],x[1],x[2],x[3],x[4],E,T)),!1)),o=E,a=T;break;default:return _e}v=m}return i}function Te(t,e,i){var r=Array.isArray(e)?e:[e],n=i.style,o=void 0===n?"stroke":n,a=i.lineWidth,s=void 0===a?1:a,l=i.color,u=void 0===l?"currentColor":l;t.lineWidth=s,t.setLineDash([]),"fill"===o?t.fillStyle=u:t.strokeStyle=u,r.forEach(function(e){var i=e.x,r=e.y,n=function(t){var e=xe.get(t);if(void 0!==e)return e;var i=Ee(t);if(xe.size>=256){var r=xe.keys().next().value;void 0!==r&&xe.delete(r)}return xe.set(t,i),i}(e.path);n.length>0&&(!function(t,e,i,r){t.beginPath(),e.forEach(function(e){switch(e.type){case"M":t.moveTo(e.x+i,e.y+r);break;case"L":t.lineTo(e.x+i,e.y+r);break;case"C":t.bezierCurveTo(e.cp1X+i,e.cp1Y+r,e.cp2X+i,e.cp2Y+r,e.x+i,e.y+r);break;case"Q":t.quadraticCurveTo(e.cpX+i,e.cpY+r,e.x+i,e.y+r);break;case"Z":t.closePath()}})}(t,n,i,r),"fill"===o?t.fill():t.stroke())})}var Ie={name:"path",checkEventOn:ve,draw:function(t,e,i){Te(t,e,i)}};function Se(t,e){var i,r,n=[];n=n.concat(e);try{for(var o=s(n),a=o.next();!a.done;a=o.next()){for(var l=a.value,u=!1,c=l.coordinates,h=0,d=c.length-1;h<c.length;d=h++)c[h].y>t.y!=c[d].y>t.y&&t.x<(c[d].x-c[h].x)*(t.y-c[h].y)/(c[d].y-c[h].y)+c[h].x&&(u=!u);if(u)return!0}}catch(t){i={error:t}}finally{try{a&&!a.done&&(r=o.return)&&r.call(o)}finally{if(i)throw i.error}}return!1}var Ae={name:"polygon",checkEventOn:Se,draw:function(t,e,i){!function(t,e,i){var r=[];r=r.concat(e);var n=i.style,o=void 0===n?"fill":n,a=i.color,s=void 0===a?"currentColor":a,l=i.borderSize,u=void 0===l?1:l,c=i.borderColor,h=void 0===c?"currentColor":c,d=i.borderStyle,p=void 0===d?"solid":d,g=i.borderDashedValue,v=void 0===g?[2,2]:g;"fill"!==o&&"stroke_fill"!==i.style||_(s)&&he(s)||(t.fillStyle=s,r.forEach(function(e){var i=e.coordinates;t.beginPath(),t.moveTo(i[0].x,i[0].y);for(var r=1;r<i.length;r++)t.lineTo(i[r].x,i[r].y);t.closePath(),t.fill()})),("stroke"===o||"stroke_fill"===i.style)&&u>0&&!he(h)&&(t.strokeStyle=h,t.lineWidth=u,"dashed"===p?t.setLineDash(v):t.setLineDash([]),r.forEach(function(e){var i=e.coordinates;t.beginPath(),t.moveTo(i[0].x,i[0].y);for(var r=1;r<i.length;r++)t.lineTo(i[r].x,i[r].y);t.closePath(),t.stroke()}))}(t,e,i)}};function Me(t,e){var i=e.size,r=void 0===i?12:i,n=e.paddingLeft,o=void 0===n?0:n,a=e.paddingTop,s=void 0===a?0:a,l=e.paddingRight,u=void 0===l?0:l,c=e.paddingBottom,h=void 0===c?0:c,d=e.weight,p=void 0===d?"normal":d,g=e.family,v=t.x,f=t.y,y=t.text,m=t.align,_=void 0===m?"left":m,x=t.baseline,b=void 0===x?"top":x,w=t.width,C=t.height,E=null!=w?w:o+A(y,r,p,g)+u,T=null!=C?C:s+r+h,I=0;switch(_){case"left":case"start":I=v;break;case"right":case"end":I=v-E;break;default:I=v-E/2}var S=0;switch(b){case"top":case"hanging":S=f;break;case"bottom":case"ideographic":case"alphabetic":S=f-T;break;default:S=f-T/2}return{x:I,y:S,width:E,height:T}}function Pe(t,e,i){var r,n,o=[];o=o.concat(e);try{for(var a=s(o),l=a.next();!l.done;l=a.next()){var u=Me(l.value,i),c=u.x,h=u.y,d=u.width,p=u.height;if(t.x>=c&&t.x<=c+d&&t.y>=h&&t.y<=h+p)return!0}}catch(t){r={error:t}}finally{try{l&&!l.done&&(n=a.return)&&n.call(a)}finally{if(r)throw r.error}}return!1}var De={name:"text",checkEventOn:Pe,draw:function(t,e,i){!function(t,e,i){var n=[];n=n.concat(e);var o=i.color,a=void 0===o?"currentColor":o,s=i.size,l=void 0===s?12:s,u=i.family,c=i.weight,h=i.paddingLeft,d=void 0===h?0:h,p=i.paddingTop,g=void 0===p?0:p,v=i.paddingRight,f=void 0===v?0:v,y=n.map(function(t){return Me(t,i)});fe(t,y,r(r({},i),{color:i.backgroundColor})),t.textAlign="left",t.textBaseline="top",t.font=S(l,c,u),t.fillStyle=a,n.forEach(function(e,i){var r=y[i];t.fillText(e.text,r.x+d,r.y+g,r.width-d-f)})}(t,e,i)}},ke={};[ge,se,Ae,ye,De,ce,Ie].forEach(function(t){ke[t.name]=ee.extend(t)});var Be=function(t){function e(e){var i=t.call(this)||this;return i._widget=e,i}return i(e,t),e.prototype.getWidget=function(){return this._widget},e.prototype.createFigure=function(t,e){var i=function(t){var e;return null!==(e=ke[t])&&void 0!==e?e:null}(t.name);if(null!==i){var r=new i(t);if(y(e)){for(var n in e)e.hasOwnProperty(n)&&r.registerEvent(n,e[n]);this.addChild(r)}return r}return null},e.prototype.draw=function(t){this.clear(),this.drawImp(t)},e.prototype.checkEventOn=function(t){return!0},e}(te),Fe=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.eachChildren=function(t){for(var e=this.getWidget().getPane().getChart().getChartStore(),i=e.getVisibleRangeDataList(),r=e.getBarSpace(),n=i.length,o=0;o<n;)t(i[o],r,o),++o},e}(Be),Le=function(t){function e(){var e=t.apply(this,u([],l(arguments),!1))||this;return e._ripplePoint=e.createFigure({name:"circle",attrs:{x:0,y:0,r:0},styles:{style:"fill"}}),e._animationFrameTime=0,e._animation=new C({iterationCount:1/0}).doFrame(function(t){e._animationFrameTime=t;var i=e.getWidget().getPane();i.getChart().updatePane(0,i.getId())}),e}return i(e,t),e.prototype.drawImp=function(t){var e,i,r,n=this.getWidget(),o=n.getPane(),a=o.getChart(),s=a.getDataList().length-1,l=n.getBounding(),u=o.getYAxisComponentById(),c=a.getStyles().candle.area,h=[],d=Number.MAX_SAFE_INTEGER,g=Number.MIN_SAFE_INTEGER,v=null;if(this.eachChildren(function(t){var e=t.x,i=t.data.current,r=null==i?void 0:i[c.value];if(f(r)){var n=u.convertToPixel(r);g===Number.MIN_SAFE_INTEGER&&(g=e),h.push({x:e,y:n}),d=Math.min(d,n),t.dataIndex===s&&(v={x:e,y:n})}}),h.length>0){null===(e=this.createFigure({name:"line",attrs:{coordinates:h},styles:{color:c.lineColor,size:c.lineSize,smooth:c.smooth}}))||void 0===e||e.draw(t);var m=c.backgroundColor,_="";if(p(m)){var x=t.createLinearGradient(0,l.height,0,d);try{m.forEach(function(t){var e=t.offset,i=t.color;x.addColorStop(e,i)})}catch(t){}_=x}else _=m;t.fillStyle=_,t.beginPath(),t.moveTo(g,l.height),t.lineTo(h[0].x,h[0].y),ae(t,h,c.smooth),t.lineTo(h[h.length-1].x,l.height),t.closePath(),t.fill()}var b=c.point;if(b.show&&y(v)){null===(i=this.createFigure({name:"circle",attrs:{x:v.x,y:v.y,r:b.radius},styles:{style:"fill",color:b.color}}))||void 0===i||i.draw(t);var w=b.rippleRadius;if(b.animation&&f(b.animationDuration)&&b.animationDuration>0){var C=Math.min(this._animationFrameTime/b.animationDuration,1);w=b.radius+C*(b.rippleRadius-b.radius),this._animation.setDuration(b.animationDuration).start()}else this.stopAnimation();null===(r=this._ripplePoint)||void 0===r||r.setAttrs({x:v.x,y:v.y,r:w}).setStyles({style:"fill",color:b.rippleColor}).draw(t)}else this.stopAnimation()},e.prototype.stopAnimation=function(){this._animationFrameTime=0,this._animation.cancel()},e}(Fe),Re=function(t){function e(){var e=t.apply(this,u([],l(arguments),!1))||this;return e._boundCandleBarClickEvent=function(t){return function(){return e.getWidget().getPane().getChart().getChartStore().executeAction("onCandleBarClick",t),!1}},e}return i(e,t),e.prototype.drawImp=function(t){var e=this,i=this.getWidget().getPane(),r=i.getId()===K,n=i.getChart().getChartStore(),o=this.getCandleBarOptions();if(null!==o){var a=o.type,s=o.styles,l=0,u=0;if("ohlc"===o.type){var c=n.getBarSpace().gapBar;(l=Math.min(Math.max(Math.round(.2*c),1),8))>2&&l%2==1&&l--,u=Math.floor(l/2)}var h=i.getYAxisComponentById(o.yAxisId);this.eachChildren(function(i,n){var o,c=i.x,d=i.data,p=d.current,v=d.prev;if(y(p)){var f=p.open,m=p.high,_=p.low,x=p.close,b=[];if(g(s)){var w=s(i.data);b[0]=w.color,b[1]=w.borderColor,b[2]=w.wickColor}else{var C="current_open"===s.compareRule?f:null!==(o=null==v?void 0:v.close)&&void 0!==o?o:x;x>C?(b[0]=s.upColor,b[1]=s.upBorderColor,b[2]=s.upWickColor):x<C?(b[0]=s.downColor,b[1]=s.downBorderColor,b[2]=s.downWickColor):(b[0]=s.noChangeColor,b[1]=s.noChangeBorderColor,b[2]=s.noChangeWickColor)}var E=h.convertToPixel(f),T=h.convertToPixel(x),I=[E,T,h.convertToPixel(m),h.convertToPixel(_)];I.sort(function(t,e){return t-e});var S=n.gapBar%2==0?1:0,A=[];switch(a){case"candle_solid":A=e._createSolidBar(c,I,n,b,S);break;case"candle_stroke":A=e._createStrokeBar(c,I,n,b,S);break;case"candle_up_stroke":A=x>f?e._createStrokeBar(c,I,n,b,S):e._createSolidBar(c,I,n,b,S);break;case"candle_down_stroke":A=f>x?e._createStrokeBar(c,I,n,b,S):e._createSolidBar(c,I,n,b,S);break;case"ohlc":A=[{name:"rect",attrs:[{x:c-u,y:I[0],width:l,height:I[3]-I[0]},{x:c-n.halfGapBar,y:E+l>I[3]?I[3]-l:E,width:n.halfGapBar-u,height:l},{x:c+u,y:T+l>I[3]?I[3]-l:T,width:n.halfGapBar-u,height:l}],styles:{color:b[0]}}]}A.forEach(function(n){var o,a=null;r&&(a={mouseClickEvent:e._boundCandleBarClickEvent(i)}),null===(o=e.createFigure(n,null!=a?a:void 0))||void 0===o||o.draw(t)})}})}},e.prototype.getCandleBarOptions=function(){var t=this.getWidget().getPane(),e=t.getDefaultYAxisId();if(!y(e))return null;var i=t.getChart().getStyles().candle;return{yAxisId:e,type:i.type,styles:i.bar}},e.prototype._createSolidBar=function(t,e,i,r,n){return[{name:"rect",attrs:{x:t,y:e[0],width:1,height:e[3]-e[0]},styles:{color:r[2]}},{name:"rect",attrs:{x:t-i.halfGapBar,y:e[1],width:i.gapBar+n,height:Math.max(1,e[2]-e[1])},styles:{style:"stroke_fill",color:r[0],borderColor:r[1]}}]},e.prototype._createStrokeBar=function(t,e,i,r,n){return[{name:"rect",attrs:[{x:t,y:e[0],width:1,height:e[1]-e[0]},{x:t,y:e[2],width:1,height:e[3]-e[2]}],styles:{color:r[2]}},{name:"rect",attrs:{x:t-i.halfGapBar,y:e[1],width:i.gapBar+n,height:Math.max(1,e[2]-e[1])},styles:{style:"stroke",borderColor:r[1]}}]},e}(Fe),Oe=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i,r=this.getWidget().getPane(),n=r.getChart().getChartStore(),o=n.getStyles().candle.priceMark,a=o.high,s=o.low;if(o.show&&(a.show||s.show)){var l=n.getVisibleRangeHighLowPrice(),u=null!==(i=null===(e=n.getSymbol())||void 0===e?void 0:e.pricePrecision)&&void 0!==i?i:Y,c=r.getYAxisComponentById(),h=l[0],d=h.price,p=h.x,g=l[1],v=g.price,f=g.x,y=c.convertToPixel(d),m=c.convertToPixel(v),_=n.getDecimalFold(),x=n.getThousandsSeparator();a.show&&d!==Number.MIN_SAFE_INTEGER&&this._drawMark(t,_.format(x.format(U(d,u))),{x:p,y:y},y<m?[-2,-5]:[2,5],a),s.show&&v!==Number.MAX_SAFE_INTEGER&&this._drawMark(t,_.format(x.format(U(v,u))),{x:f,y:m},y<m?[2,5]:[-2,-5],s)}},e.prototype._drawMark=function(t,e,i,r,n){var o,a,s,l=i.x,u=i.y+r[0];null===(o=this.createFigure({name:"line",attrs:{coordinates:[{x:l-2,y:u+r[0]},{x:l,y:u},{x:l+2,y:u+r[0]}]},styles:{color:n.color}}))||void 0===o||o.draw(t);var c=0,h=0,d="left";l>this.getWidget().getBounding().width/2?(h=(c=l-5)-n.textOffset,d="right"):(d="left",h=(c=l+5)+n.textOffset);var p=u+r[1];null===(a=this.createFigure({name:"line",attrs:{coordinates:[{x:l,y:u},{x:l,y:p},{x:c,y:p}]},styles:{color:n.color}}))||void 0===a||a.draw(t),null===(s=this.createFigure({name:"text",attrs:{x:h,y:p,text:e,align:d,baseline:"middle"},styles:{color:n.color,size:n.textSize,family:n.textFamily,weight:n.textWeight}}))||void 0===s||s.draw(t)},e}(Be);function Ye(t,e,i){var r,n;if(g(i))return i(t);if(_(i))return i;var o=t.current;if(!y(o))return e.noChangeColor;var a="current_open"===e.compareRule?o.open:null!==(n=null===(r=t.prev)||void 0===r?void 0:r.close)&&void 0!==n?n:o.close;return o.close>a?e.upColor:o.close<a?e.downColor:e.noChangeColor}var We=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i,r=this.getWidget(),n=r.getPane(),o=r.getBounding(),a=n.getChart().getChartStore(),s=a.getStyles().candle.priceMark,l=s.last,u=l.line;if(s.show&&l.show&&u.show){var c=n.getYAxisComponentById(),h=a.getDataList(),d=h[h.length-1];if(y(d)){var p=d.close,g=c.convertToNicePixel(p),v=Ye({prev:null!==(e=h[h.length-2])&&void 0!==e?e:null,current:d,next:null},l,u.color);null===(i=this.createFigure({name:"line",attrs:{coordinates:[{x:0,y:g},{x:o.width,y:g}]},styles:{style:u.style,color:v,size:u.size,dashedValue:u.dashedValue}}))||void 0===i||i.draw(t)}}},e}(Be),ze={second:"HH:mm:ss",minute:"HH:mm",hour:"MM-DD HH:mm",day:"YYYY-MM-DD",week:"YYYY-MM-DD",month:"YYYY-MM",year:"YYYY"},Ve={second:"HH:mm:ss",minute:"YYYY-MM-DD HH:mm",hour:"YYYY-MM-DD HH:mm",day:"YYYY-MM-DD",week:"YYYY-MM-DD",month:"YYYY-MM",year:"YYYY"},Ne={"zh-CN":{time:"时间：",open:"开：",high:"高：",low:"低：",close:"收：",volume:"成交量：",turnover:"成交额：",change:"涨幅：",second:"秒",minute:"",hour:"小时",day:"天",week:"周",month:"月",year:"年"},"en-US":{time:"Time: ",open:"Open: ",high:"High: ",low:"Low: ",close:"Close: ",volume:"Volume: ",turnover:"Turnover: ",change:"Change: ",second:"S",minute:"",hour:"H",day:"D",week:"W",month:"M",year:"Y"}};function He(){return Object.keys(Ne)}function Xe(t,e){var i,r;return null!==(r=null===(i=Ne[e])||void 0===i?void 0:i[t])&&void 0!==r?r:t}var Ue=function(t){function e(e){var i=t.call(this,e)||this;return i._activeFeatureInfo=null,i._featureClickEvent=function(t,e){return function(){return i.getWidget().getPane().getChart().getChartStore().executeAction(t,e),!0}},i._featureMouseMoveEvent=function(t){return function(){return i._activeFeatureInfo=t,!0}},i.registerEvent("mouseMoveEvent",function(t){return i._activeFeatureInfo=null,!1}),i}return i(e,t),e.prototype.drawImp=function(t){var e=this.getWidget(),i=e.getPane().getChart().getChartStore();if(y(i.getCrosshair().kLineData)){var r=e.getBounding(),n=i.getStyles().indicator.tooltip,o=n.offsetLeft,a=n.offsetTop,s=n.offsetRight;this.drawIndicatorTooltip(t,o,a,r.width-s)}},e.prototype.drawIndicatorTooltip=function(t,e,i,r){var n=this,o=this.getWidget().getPane(),a=o.getChart().getChartStore(),s=a.getStyles().indicator.tooltip;if(this.isDrawTooltip(a.getCrosshair(),s)){var l=a.getIndicatorsByPaneId(o.getId()),u=s.title,c=s.legend;l.forEach(function(o){var a=0,s={x:e,y:i},l=n.getIndicatorTooltipData(o),h=l.name,d=l.calcParamsText,p=l.legends,g=l.features,v=h.length>0,f=p.length>0;if(v||f){var y=n.classifyTooltipFeatures(g);if(a=n.drawStandardTooltipFeatures(t,y[0],s,o,e,a,r),v){var m=h;d.length>0&&(m="".concat(m).concat(d));var _=u.color;a=n.drawStandardTooltipLegends(t,[{title:{text:"",color:_},value:{text:m,color:_}}],s,e,a,r,u)}a=n.drawStandardTooltipFeatures(t,y[1],s,o,e,a,r),f&&(a=n.drawStandardTooltipLegends(t,p,s,e,a,r,c)),a=n.drawStandardTooltipFeatures(t,y[2],s,o,e,a,r),i=s.y+a}})}return i},e.prototype.drawStandardTooltipFeatures=function(t,e,i,r,n,o,a){var s=this;if(e.length>0){var l=0,u=0;e.forEach(function(e){var i=e.marginLeft,r=void 0===i?0:i,n=e.marginTop,o=void 0===n?0:n,a=e.marginRight,s=void 0===a?0:a,c=e.marginBottom,h=void 0===c?0:c,d=e.paddingLeft,p=void 0===d?0:d,g=e.paddingTop,v=void 0===g?0:g,f=e.paddingRight,y=void 0===f?0:f,m=e.paddingBottom,_=void 0===m?0:m,x=e.size,b=void 0===x?0:x,w=e.type,C=e.content,E=0;if("icon_font"===w){var T=C;t.font=S(b,"normal",T.family),E=t.measureText(T.code).width}else E=b;l+=r+p+E+y+s,u=Math.max(u,o+v+b+_+h)}),i.x+l>a?(i.x=n,i.y+=o,o=u):o=Math.max(o,u);var c=this.getWidget().getPane().getId();e.forEach(function(e){var n,o,a,l,u,h=e.marginLeft,d=void 0===h?0:h,p=e.marginTop,g=void 0===p?0:p,v=e.marginRight,f=void 0===v?0:v,m=e.paddingLeft,_=void 0===m?0:m,x=e.paddingTop,b=void 0===x?0:x,w=e.paddingRight,C=void 0===w?0:w,E=e.paddingBottom,T=void 0===E?0:E,I=e.backgroundColor,S=e.activeBackgroundColor,A=e.borderRadius,M=e.size,P=void 0===M?0:M,D=e.color,k=e.activeColor,B=e.type,F=e.content,L=D,R=I;(null===(n=s._activeFeatureInfo)||void 0===n?void 0:n.paneId)===c&&(null===(o=s._activeFeatureInfo.indicator)||void 0===o?void 0:o.id)===(null==r?void 0:r.id)&&s._activeFeatureInfo.feature.id===e.id&&(L=null!=k?k:D,R=null!=S?S:I);var O="onCandleTooltipFeatureClick",Y={paneId:c,feature:e};y(r)&&(O="onIndicatorTooltipFeatureClick",Y.indicator=r);var W={mouseDownEvent:s._featureClickEvent(O,Y),mouseMoveEvent:s._featureMouseMoveEvent(Y)},z=0;if("icon_font"===B){var V=F;null===(a=s.createFigure({name:"text",attrs:{text:V.code,x:i.x+d,y:i.y+g},styles:{paddingLeft:_,paddingTop:b,paddingRight:C,paddingBottom:T,borderRadius:A,size:P,family:V.family,color:L,backgroundColor:R}},W))||void 0===a||a.draw(t),z=t.measureText(V.code).width}else{null===(l=s.createFigure({name:"rect",attrs:{x:i.x+d,y:i.y+g,width:P,height:P},styles:{paddingLeft:_,paddingTop:b,paddingRight:C,paddingBottom:T,color:R}},W))||void 0===l||l.draw(t);var N=F;null===(u=s.createFigure({name:"path",attrs:{path:N.path,x:i.x+d+_,y:i.y+g+b,width:P,height:P},styles:{style:N.style,lineWidth:N.lineWidth,color:L}}))||void 0===u||u.draw(t),z=P}i.x+=d+_+z+C+f})}return o},e.prototype.drawStandardTooltipLegends=function(t,e,i,r,n,o,a){var s=this;if(e.length>0){var l=a.marginLeft,u=a.marginTop,c=a.marginRight,h=a.marginBottom,d=a.size,p=a.family,g=a.weight;t.font=S(d,g,p),e.forEach(function(e){var a,v,f=e.title,y=e.value,m=t.measureText(f.text).width,_=m+t.measureText(y.text).width,x=u+d+h;i.x+l+_+c>o?(i.x=r,i.y+=n,n=x):n=Math.max(n,x),f.text.length>0&&(null===(a=s.createFigure({name:"text",attrs:{x:i.x+l,y:i.y+u,text:f.text},styles:{color:f.color,size:d,family:p,weight:g}}))||void 0===a||a.draw(t)),null===(v=s.createFigure({name:"text",attrs:{x:i.x+l+m,y:i.y+u,text:y.text},styles:{color:y.color,size:d,family:p,weight:g}}))||void 0===v||v.draw(t),i.x+=l+_+c})}return n},e.prototype.isDrawTooltip=function(t,e){var i=e.showRule;return"always"===i||"follow_cross"===i&&_(t.paneId)},e.prototype.getIndicatorTooltipData=function(t){var e,i=this.getWidget().getPane().getChart().getChartStore(),r=i.getStyles().indicator,n=r.tooltip,o=n.title,a="",s="";if(o.show&&(o.showName&&(a=t.shortName),o.showParams)){var l=t.calcParams;l.length>0&&(s="(".concat(l.join(","),")"))}var u={name:a,calcParamsText:s,legends:[],features:n.features},c=i.getCrosshair().dataIndex,h=t.result,d=i.getInnerFormatter(),p=i.getDecimalFold(),m=i.getThousandsSeparator(),x=[];if(t.visible){var b=i.getBarSpace(),w=null!==(e=h[c])&&void 0!==e?e:{},C=n.legend.defaultValue;Lt(t,c,b,r,function(e,i){if(_(e.title)){var r=i.color,n=w[e.key];f(n)&&(n=U(n,t.precision),t.shouldFormatBigNumber&&(n=d.formatBigNumber(n)),n=p.format(m.format(n))),x.push({title:{text:e.title,color:r},value:{text:null!=n?n:C,color:r}})}}),u.legends=x}if(g(t.createTooltipDataSource)){var E=this.getWidget(),T=E.getPane(),I=T.getChart(),S=t.createTooltipDataSource({chart:I,indicator:t,crosshair:i.getCrosshair(),bounding:E.getBounding(),xAxis:T.getChart().getXAxisPane().getXAxisComponent(),yAxis:T.getYAxisComponentById(t.yAxisId)}),A=S.name,M=S.calcParamsText,P=S.legends,D=S.features;if(o.show&&(_(A)&&o.showName&&(u.name=A),_(M)&&o.showParams&&(u.calcParamsText=M)),y(D)&&(u.features=D),y(P)&&t.visible){var k=[],B=r.tooltip.legend.color;P.forEach(function(t){var e={text:"",color:B};v(t.title)?e=t.title:e.text=t.title;var i={text:"",color:B};v(t.value)?i=t.value:i.text=t.value,f(Number(i.text))&&(i.text=p.format(m.format(i.text))),k.push({title:e,value:i})}),u.legends=k}}return u},e.prototype.classifyTooltipFeatures=function(t){var e=[],i=[],r=[];return t.forEach(function(t){switch(t.position){case"left":e.push(t);break;case"middle":i.push(t);break;case"right":r.push(t)}}),[e,i,r]},e}(Be),Ge=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e=this.getWidget(),i=e.getPane().getChart().getChartStore(),r=i.getCrosshair();if(y(r.kLineData)){var n=e.getBounding(),o=i.getStyles(),a=o.candle,s=o.indicator;if("rect"===a.tooltip.showType&&"rect"===s.tooltip.showType){var l=this.isDrawTooltip(r,a.tooltip),u=this.isDrawTooltip(r,s.tooltip);this._drawRectTooltip(t,l,u,a.tooltip.offsetTop)}else if("standard"===a.tooltip.showType&&"standard"===s.tooltip.showType){var c=a.tooltip,h=c.offsetLeft,d=c.offsetTop,p=c.offsetRight,g=n.width-p,v=this._drawCandleStandardTooltip(t,h,d,g);this.drawIndicatorTooltip(t,h,v,g)}else if("rect"===a.tooltip.showType&&"standard"===s.tooltip.showType){var f=a.tooltip,m=(h=f.offsetLeft,d=f.offsetTop,p=f.offsetRight,g=n.width-p,this.drawIndicatorTooltip(t,h,d,g));l=this.isDrawTooltip(r,a.tooltip);this._drawRectTooltip(t,l,!1,m)}else{var _=a.tooltip,x=(h=_.offsetLeft,d=_.offsetTop,p=_.offsetRight,g=n.width-p,this._drawCandleStandardTooltip(t,h,d,g));u=this.isDrawTooltip(r,s.tooltip);this._drawRectTooltip(t,!1,u,x)}}},e.prototype._drawCandleStandardTooltip=function(t,e,i,n){var o,a=this.getWidget().getPane().getChart().getChartStore(),s=a.getStyles().candle.tooltip,l=s.legend,u=0,c={x:e,y:i},h=a.getCrosshair();if(this.isDrawTooltip(h,s)){var d=s.title;if(d.show){var p=null!==(o=a.getPeriod())&&void 0!==o?o:{},g=p.type,v=void 0===g?"":g,f=p.span,y=void 0===f?"":f,m=q(d.template,r(r({},a.getSymbol()),{period:"".concat(y).concat(Xe(v,a.getLocale()))})),_=d.color,x=this.drawStandardTooltipLegends(t,[{title:{text:"",color:_},value:{text:m,color:_}}],{x:e,y:i},e,0,n,d);c.y=c.y+x}var b=this._getCandleTooltipLegends(),w=this.classifyTooltipFeatures(s.features);u=this.drawStandardTooltipFeatures(t,w[0],c,null,e,u,n),u=this.drawStandardTooltipFeatures(t,w[1],c,null,e,u,n),b.length>0&&(u=this.drawStandardTooltipLegends(t,b,c,e,u,n,l)),u=this.drawStandardTooltipFeatures(t,w[2],c,null,e,u,n)}return c.y+u},e.prototype._drawRectTooltip=function(t,e,i,r){var n,o,a=this,s=this.getWidget(),l=s.getPane(),u=l.getChart().getChartStore(),c=u.getStyles(),h=c.candle,d=c.indicator,p=h.tooltip,g=d.tooltip;if(e||i){var v=this._getCandleTooltipLegends(),f=p.offsetLeft,y=p.offsetTop,m=p.offsetRight,_=p.offsetBottom,x=p.legend,b=x.marginLeft,w=x.marginRight,C=x.marginTop,E=x.marginBottom,T=x.size,I=x.weight,A=x.family,M=p.rect,P=M.position,D=M.paddingLeft,k=M.paddingRight,B=M.paddingTop,F=M.paddingBottom,L=M.offsetLeft,R=M.offsetRight,O=M.offsetTop,Y=M.offsetBottom,W=M.borderSize,z=M.borderRadius,V=M.borderColor,N=M.color,H=0,X=0,U=0;e&&(t.font=S(T,I,A),v.forEach(function(e){var i=e.title,r=e.value,n="".concat(i.text).concat(r.text),o=t.measureText(n).width+b+w;H=Math.max(H,o)}),U+=(E+C+T)*v.length);var G=g.legend,Z=G.marginLeft,j=G.marginRight,q=G.marginTop,Q=G.marginBottom,$=G.size,J=G.weight,tt=G.family,et=[];if(i){var it=u.getIndicatorsByPaneId(l.getId());t.font=S($,J,tt),it.forEach(function(e){var i=a.getIndicatorTooltipData(e).legends;et.push(i),i.forEach(function(e){var i=e.title,r=e.value,n="".concat(i.text).concat(r.text),o=t.measureText(n).width+Z+j;H=Math.max(H,o),U+=q+Q+$})})}if(0!==(X+=H)&&0!==U){var rt=u.getCrosshair(),nt=s.getBounding(),ot=l.getYAxisWidget().getBounding();X+=2*W+D+k,U+=2*W+B+F;var at=nt.width/2,st="pointer"===P&&rt.paneId===K,lt=(null!==(n=rt.realX)&&void 0!==n?n:0)>at,ut=0;if(st){var ct=rt.realX;ut=lt?ct-R-X:ct+L}else{var ht=this.getWidget().getPane().getYAxisComponentById();lt?(ut=L+f,ht.inside&&"left"===ht.position&&(ut+=ot.width)):(ut=nt.width-R-X-m,ht.inside&&"right"===ht.position&&(ut-=ot.width))}var dt=r+O;if(st)(dt=rt.y-U/2)+U>nt.height-Y-_&&(dt=nt.height-Y-U-_),dt<r+O&&(dt=r+O+y);null===(o=this.createFigure({name:"rect",attrs:{x:ut,y:dt,width:X,height:U},styles:{style:"stroke_fill",color:N,borderColor:V,borderSize:W,borderRadius:z}}))||void 0===o||o.draw(t);var pt=ut+W+D+b,gt=dt+W+B;if(e&&v.forEach(function(e){var i,r;gt+=C;var n=e.title;null===(i=a.createFigure({name:"text",attrs:{x:pt,y:gt,text:n.text},styles:{color:n.color,size:T,family:A,weight:I}}))||void 0===i||i.draw(t);var o=e.value;null===(r=a.createFigure({name:"text",attrs:{x:ut+X-W-w-k,y:gt,text:o.text,align:"right"},styles:{color:o.color,size:T,family:A,weight:I}}))||void 0===r||r.draw(t),gt+=T+E}),i){var vt=ut+W+D+Z;et.forEach(function(e){e.forEach(function(e){var i,r;gt+=q;var n=e.title,o=e.value;null===(i=a.createFigure({name:"text",attrs:{x:vt,y:gt,text:n.text},styles:{color:n.color,size:$,family:tt,weight:J}}))||void 0===i||i.draw(t),null===(r=a.createFigure({name:"text",attrs:{x:ut+X-W-j-k,y:gt,text:o.text,align:"right"},styles:{color:o.color,size:$,family:tt,weight:J}}))||void 0===r||r.draw(t),gt+=$+Q})})}}}},e.prototype._getCandleTooltipLegends=function(){var t,e,i,n,o,a,s,l,u=this.getWidget().getPane().getChart().getChartStore(),c=u.getStyles().candle,h=u.getDataList(),d=u.getInnerFormatter(),p=u.getDecimalFold(),f=u.getThousandsSeparator(),m=u.getLocale(),_=null!==(t=u.getSymbol())&&void 0!==t?t:{},x=_.pricePrecision,b=void 0===x?Y:x,w=_.volumePrecision,C=void 0===w?W:w,E=u.getPeriod(),T=null!==(e=u.getCrosshair().dataIndex)&&void 0!==e?e:0,I=c.tooltip.legend,S=I.color,A=I.defaultValue,M=I.template,P=null!==(i=h[T-1])&&void 0!==i?i:null,D=h[T],k=null!==(n=null==P?void 0:P.close)&&void 0!==n?n:D.close,B=D.close-k,F=r(r({},D),{time:d.formatDate(D.timestamp,Ve[null!==(o=null==E?void 0:E.type)&&void 0!==o?o:"day"],"tooltip"),open:p.format(f.format(U(D.open,b))),high:p.format(f.format(U(D.high,b))),low:p.format(f.format(U(D.low,b))),close:p.format(f.format(U(D.close,b))),volume:p.format(f.format(d.formatBigNumber(U(null!==(a=D.volume)&&void 0!==a?a:A,C)))),turnover:p.format(f.format(U(null!==(s=D.turnover)&&void 0!==s?s:A,b))),change:0===k?A:"".concat(f.format(U(B/k*100)),"%")});return(g(M)?M({prev:P,current:D,next:null!==(l=h[T+1])&&void 0!==l?l:null},c):M).map(function(t){var e=t.title,i=t.value,n={text:"",color:S};v(e)?n=r({},e):n.text=e,n.text=Xe(n.text,m);var o={text:A,color:S};return v(i)?o=r({},i):o.text=i,y(/{change}/.exec(o.text))&&(o.color=0===B?c.priceMark.last.noChangeColor:B>0?c.priceMark.last.upColor:c.priceMark.last.downColor),o.text=q(o.text,F),{title:n,value:o}})},e}(Ue),Ze=function(t){function e(e){var i=t.call(this,e)||this;return i._activeFeatureInfo=null,i._featureClickEvent=function(t){return function(){return i.getWidget().getPane().getChart().getChartStore().executeAction("onCrosshairFeatureClick",t),!0}},i._featureMouseMoveEvent=function(t){return function(){return i._activeFeatureInfo=t,i.getWidget().setForceCursor("pointer"),!0}},i.registerEvent("mouseMoveEvent",function(t){return i._activeFeatureInfo=null,i.getWidget().setForceCursor(null),!1}),i}return i(e,t),e.prototype.drawImp=function(t){var e,i,r=this,n=this.getWidget(),o=n.getPane(),a=n.getPane().getChart().getChartStore(),s=a.getCrosshair(),l=this.getWidget(),u=l.getPane().getYAxisComponentById();if(_(s.paneId)&&s.paneId===o.getId()&&u.isInCandle()){var c=a.getStyles().crosshair,h=c.horizontal.features;if(c.show&&c.horizontal.show&&h.length>0){var d="right"===u.position,p=l.getBounding(),g=0,v=c.horizontal.text;if(u.inside&&v.show){var f=u.convertFromPixel(s.y),y=u.getRange(),m=u.displayValueToText(u.realValueToDisplayValue(u.valueToRealValue(f,{range:y}),{range:y}),null!==(i=null===(e=a.getSymbol())||void 0===e?void 0:e.pricePrecision)&&void 0!==i?i:Y);m=a.getDecimalFold().format(a.getThousandsSeparator().format(m)),g=v.paddingLeft+A(m,v.size,v.weight,v.family)+v.paddingRight}var x=g;d&&(x=p.width-g);var b=s.y;h.forEach(function(e){var i,n,o,a,l=e.marginLeft,u=void 0===l?0:l,c=e.marginTop,h=void 0===c?0:c,p=e.marginRight,g=void 0===p?0:p,v=e.paddingLeft,f=void 0===v?0:v,y=e.paddingTop,m=void 0===y?0:y,_=e.paddingRight,w=void 0===_?0:_,C=e.paddingBottom,E=void 0===C?0:C,T=e.color,I=e.activeColor,S=e.backgroundColor,M=e.activeBackgroundColor,P=e.borderRadius,D=e.size,k=void 0===D?0:D,B=e.type,F=e.content,L=k;"icon_font"===B&&(L=f+A((W=F).code,k,"normal",W.family)+w);d?x-=L+g:x+=u;var R=T,O=S;(null===(i=r._activeFeatureInfo)||void 0===i?void 0:i.feature.id)===e.id&&(R=null!=I?I:T,O=null!=M?M:S);var Y={mouseDownEvent:r._featureClickEvent({crosshair:s,feature:e}),mouseMoveEvent:r._featureMouseMoveEvent({crosshair:s,feature:e})};if("icon_font"===B){var W=F;null===(n=r.createFigure({name:"text",attrs:{text:W.code,x:x,y:b+h,baseline:"middle"},styles:{paddingLeft:f,paddingTop:m,paddingRight:w,paddingBottom:E,borderRadius:P,size:k,family:W.family,color:R,backgroundColor:O}},Y))||void 0===n||n.draw(t)}else{null===(o=r.createFigure({name:"rect",attrs:{x:x,y:b+h-k/2,width:k,height:k},styles:{paddingLeft:f,paddingTop:m,paddingRight:w,paddingBottom:E,color:O}},Y))||void 0===o||o.draw(t);var z=F;null===(a=r.createFigure({name:"path",attrs:{path:z.path,x:x+f,y:b+h+m-k/2,width:k,height:k},styles:{style:z.style,lineWidth:z.lineWidth,color:R}}))||void 0===a||a.draw(t)}d?x-=u:x+=L+g})}}},e}(Be),je=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e=this.getWidget(),i=e.getPane(),r=e.getBounding(),n=e.getPane().getChart().getChartStore(),o=n.getCrosshair(),a=n.getStyles().crosshair;if(_(o.paneId)&&a.show){if(o.paneId===i.getId()){var s=o.y;this._drawLine(t,[{x:0,y:s},{x:r.width,y:s}],a.horizontal)}var l=o.realX;this._drawLine(t,[{x:l,y:0},{x:l,y:r.height}],a.vertical)}},e.prototype._drawLine=function(t,e,i){var r;if(i.show){var n=i.line;n.show&&(null===(r=this.createFigure({name:"line",attrs:{coordinates:e},styles:n}))||void 0===r||r.draw(t))}},e}(Be),qe=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i,r=this.getWidget(),n=this.getWidget().getPane(),o=n.getChart(),a=r.getBounding(),s=o.getStyles().grid;if(s.show){t.save(),t.globalCompositeOperation="destination-over";var l=s.horizontal;if(l.show){var u=n.getYAxisComponentById().getTicks().map(function(t){return{coordinates:[{x:0,y:t.coord},{x:a.width,y:t.coord}]}});null===(e=this.createFigure({name:"line",attrs:u,styles:l}))||void 0===e||e.draw(t)}var c=s.vertical;if(c.show){u=o.getXAxisPane().getXAxisComponent().getTicks().map(function(t){return{coordinates:[{x:t.coord,y:0},{x:t.coord,y:a.height}]}});null===(i=this.createFigure({name:"line",attrs:u,styles:c}))||void 0===i||i.draw(t)}t.restore()}},e}(Be),Ke=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.getCandleBarOptions=function(){var t,e,i=this.getWidget().getPane(),r=i.getChart().getChartStore(),n=r.getIndicatorsByPaneId(i.getId()),o=function(t){var e=i.getYAxisComponentById(t.yAxisId);if(t.shouldOhlc&&t.visible&&!e.isInCandle()){var n=t.styles,o=r.getStyles().indicator,a=null==n?void 0:n.ohlc,s=y(a)?a:o.ohlc,l=void 0;if(g(s))l=function(t){var e=s(t);return{color:e,borderColor:e,wickColor:e}};else{var u=g(o.ohlc)?null:o.ohlc,c=N(s,"compareRule",null==u?void 0:u.compareRule),h=N(s,"upColor",null==u?void 0:u.upColor),d=N(s,"downColor",null==u?void 0:u.downColor),p=N(s,"noChangeColor",null==u?void 0:u.noChangeColor);l={compareRule:c,upColor:h,downColor:d,noChangeColor:p,upBorderColor:h,downBorderColor:d,noChangeBorderColor:p,upWickColor:h,downWickColor:d,noChangeWickColor:p}}return{value:{yAxisId:t.yAxisId,type:"ohlc",styles:l}}}};try{for(var a=s(n),l=a.next();!l.done;l=a.next()){var u=o(l.value);if("object"==typeof u)return u.value}}catch(e){t={error:e}}finally{try{l&&!l.done&&(e=a.return)&&e.call(a)}finally{if(t)throw t.error}}return null},e.prototype.drawImp=function(e){var i=this;t.prototype.drawImp.call(this,e);var n=this.getWidget(),o=n.getPane(),a=o.getChart(),s=n.getBounding(),l=a.getXAxisPane().getXAxisComponent(),u=a.getChartStore(),c=u.getIndicatorsByPaneId(o.getId()),h=u.getStyles().indicator;e.save(),c.forEach(function(t){var n=o.getYAxisComponentById(t.yAxisId);if(t.visible){t.zLevel<0?e.globalCompositeOperation="destination-over":e.globalCompositeOperation="source-over";var u=!1;if(null!==t.draw&&(e.save(),u=t.draw({ctx:e,chart:a,indicator:t,bounding:s,xAxis:l,yAxis:n}),e.restore()),!u){var c=t.result,d=Ft(t,h),p=[];i.eachChildren(function(o,a){var u,g,v,m=a.halfGapBar,_=o.dataIndex,x=o.x,b=l.convertToPixel(_-1),w=l.convertToPixel(_+1),C=null!==(u=c[_-1])&&void 0!==u?u:null,E=null!==(g=c[_])&&void 0!==g?g:null,T=null!==(v=c[_+1])&&void 0!==v?v:null,I={x:b},S={x:x},A={x:w};t.figures.forEach(function(t){var e=t.key,i=null==C?void 0:C[e];f(i)&&(I[e]=n.convertToPixel(i));var r=null==E?void 0:E[e];f(r)&&(S[e]=n.convertToPixel(r));var o=null==T?void 0:T[e];f(o)&&(A[e]=n.convertToPixel(o))}),Lt(t,_,a,h,function(t,o,u){var c,h,d,g,v;if(y(null==E?void 0:E[t.key])){var _=S[t.key],b=null===(c=t.attrs)||void 0===c?void 0:c.call(t,{data:{prev:C,current:E,next:T},coordinate:{prev:I,current:S,next:A},bounding:s,barSpace:a,xAxis:l,yAxis:n});switch(t.type){case"text":b=r({x:x,y:_,text:null==E?void 0:E[t.key],align:"center",baseline:"middle"},b);break;case"circle":b=r({x:x,y:_,r:Math.max(1,m)},b);break;case"rect":case"bar":var w=null!==(h=t.baseValue)&&void 0!==h?h:n.getRange().from,M=n.convertToPixel(w),P=Math.abs(M-_);w!==(null==E?void 0:E[t.key])&&(P=Math.max(1,P));var D=0;D=_>M?M:_;var k=null!==(d=null==b?void 0:b.width)&&void 0!==d?d:2*m;b=r({x:x-k/2,y:D,width:Math.max(1,k),height:P},b);break;case"line":y(p[u])||(p[u]=[]),f(S[t.key])&&f(A[t.key])&&p[u].push({coordinates:null!==(g=null==b?void 0:b.coordinates)&&void 0!==g?g:[{x:S.x,y:S[t.key]},{x:A.x,y:A[t.key]}],styles:o})}var B=t.type;y(b)&&"line"!==B&&(null===(v=i.createFigure({name:"bar"===B?"rect":B,attrs:b,styles:o}))||void 0===v||v.draw(e))}},d)}),p.forEach(function(t){var r,n,o,a;if(t.length>1){for(var s=[{coordinates:[t[0].coordinates[0],t[0].coordinates[1]],styles:t[0].styles}],l=1;l<t.length;l++){var u=s[s.length-1],c=t[l],h=u.coordinates[u.coordinates.length-1];h.x===c.coordinates[0].x&&h.y===c.coordinates[0].y&&u.styles.style===c.styles.style&&u.styles.color===c.styles.color&&u.styles.size===c.styles.size&&u.styles.smooth===c.styles.smooth&&(null===(r=u.styles.dashedValue)||void 0===r?void 0:r[0])===(null===(n=c.styles.dashedValue)||void 0===n?void 0:n[0])&&(null===(o=u.styles.dashedValue)||void 0===o?void 0:o[1])===(null===(a=c.styles.dashedValue)||void 0===a?void 0:a[1])?u.coordinates.push(c.coordinates[1]):s.push({coordinates:[c.coordinates[0],c.coordinates[1]],styles:c.styles})}s.forEach(function(t){var r,n=t.coordinates,o=t.styles;null===(r=i.createFigure({name:"line",attrs:{coordinates:n},styles:o}))||void 0===r||r.draw(e)})}})}}}),e.restore()},e}(Re);function Qe(t,e){var i,r=null!==(i=null==e?void 0:e.ignoreEvent)&&void 0!==i&&i;return m(r)?!r:!r.includes(t)}var $e="overlay_figure_",Je=function(){function t(t){this.groupId="",this.totalStep=1,this.currentStep=1,this.drawingMode="step",this.lock=!1,this.visible=!0,this.zLevel=0,this.fixedZLevel=!1,this.needDefaultPointFigure=!1,this.needDefaultXAxisFigure=!1,this.needDefaultYAxisFigure=!1,this.mode="normal",this.modeSensitivity=8,this.points=[],this.styles=null,this.createPointFigures=null,this.createXAxisFigures=null,this.createYAxisFigures=null,this.performEventPressedMove=null,this.performEventMoveForDrawing=null,this.onDrawStart=null,this.onDrawing=null,this.onDrawEnd=null,this.onClick=null,this.onDoubleClick=null,this.onRightClick=null,this.onPressedMoveStart=null,this.onPressedMoving=null,this.onPressedMoveEnd=null,this.onMouseMove=null,this.onMouseEnter=null,this.onMouseLeave=null,this.onRemoved=null,this.onSelected=null,this.onDeselected=null,this._prevZLevel=0,this._prevPressedPoint=null,this._prevPressedPoints=[],this.override(t)}return t.prototype.override=function(t){var e,i;this._prevOverlay=d(r(r({},this),{_prevOverlay:null}));var o=t.id,a=t.name;t.currentStep;var s=t.points,h=t.styles;if(c(this,n(t,["id","name","currentStep","points","styles"])),_(this.name)||(this.name=null!=a?a:""),!_(this.id)&&_(o)&&(this.id=o),y(h)&&(null!==(e=this.styles)&&void 0!==e||(this.styles={}),c(this.styles,h)),p(s)&&s.length>0){this.points=u([],l(s),!1),this.currentStep=-1;var g=this.points.length-1,v=this.points[g];g>0&&y(v)&&(null===(i=this.performEventPressedMove)||void 0===i||i.call(this,{currentStep:this.currentStep,mode:this.mode,points:this.points,performPointIndex:g,performPoint:v}))}},t.prototype.getPrevZLevel=function(){return this._prevZLevel},t.prototype.setPrevZLevel=function(t){this._prevZLevel=t},t.prototype.shouldUpdate=function(){var t=this._prevOverlay.zLevel!==this.zLevel;return{sort:t,draw:t||JSON.stringify(this._prevOverlay.points)!==JSON.stringify(this.points)||this._prevOverlay.visible!==this.visible||this._prevOverlay.extendData!==this.extendData||this._prevOverlay.styles!==this.styles}},t.prototype.nextStep=function(){this.currentStep===this.totalStep-1?this.currentStep=-1:this.currentStep++},t.prototype.forceComplete=function(){this.currentStep=-1},t.prototype.isDrawing=function(){return-1!==this.currentStep},t.prototype.isStart=function(){return 1===this.currentStep},t.prototype.isContinuousDrawingMode=function(){return"continuous"===this.drawingMode},t.prototype.startContinuousDrawing=function(t){this.points=[],this.continuousDrawingModeEventMoveForDrawing(t),this.currentStep=2},t.prototype.continuousDrawingModeEventMoveForDrawing=function(t){var e={};return f(t.timestamp)&&(e.timestamp=t.timestamp),f(t.dataIndex)&&(e.dataIndex=t.dataIndex),f(t.value)&&(e.value=t.value),this.points.push(e),!0},t.prototype.stepDrawingModeEventMoveForDrawing=function(t){var e,i=this.currentStep-1,r={};f(t.timestamp)&&(r.timestamp=t.timestamp),f(t.dataIndex)&&(r.dataIndex=t.dataIndex),f(t.value)&&(r.value=t.value),this.points[i]=r,null===(e=this.performEventMoveForDrawing)||void 0===e||e.call(this,{currentStep:this.currentStep,mode:this.mode,points:this.points,performPointIndex:i,performPoint:r})},t.prototype.eventPressedPointMove=function(t,e){var i;f(t.timestamp)&&(this.points[e].timestamp=t.timestamp),f(t.dataIndex)&&(this.points[e].dataIndex=t.dataIndex),f(t.value)&&(this.points[e].value=t.value),null===(i=this.performEventPressedMove)||void 0===i||i.call(this,{currentStep:this.currentStep,points:this.points,mode:this.mode,performPointIndex:e,performPoint:this.points[e]})},t.prototype.startPressedMove=function(t){this._prevPressedPoint=r({},t),this._prevPressedPoints=d(this.points)},t.prototype.eventPressedOtherMove=function(t,e){var i=this;if(null!==this._prevPressedPoint){var n=null;f(t.dataIndex)&&f(this._prevPressedPoint.dataIndex)&&(n=t.dataIndex-this._prevPressedPoint.dataIndex);var o=null;f(t.value)&&f(this._prevPressedPoint.value)&&(o=t.value-this._prevPressedPoint.value),this.points=this._prevPressedPoints.map(function(t){var a,s,l=r({},t);if(f(n)&&(f(t.dataIndex)||f(t.timestamp))){var u=f(t.timestamp)?i.isContinuousDrawingMode()?e.timestampToFloatIndex(t.timestamp):e.timestampToDataIndex(t.timestamp):t.dataIndex;l.dataIndex=u+n,l.timestamp=i.isContinuousDrawingMode()?null!==(a=e.floatIndexToTimestamp(l.dataIndex))&&void 0!==a?a:void 0:null!==(s=e.dataIndexToTimestamp(l.dataIndex))&&void 0!==s?s:void 0}return f(o)&&f(t.value)&&(l.value=t.value+o),l})}},t.extend=function(e){return function(t){function r(){return t.call(this,e)||this}return i(r,t),r}(t)},t}(),ti=function(t){function e(e){var i=t.call(this,e)||this;return i._initEvent(),i}return i(e,t),e.prototype._initEvent=function(){var t=this,e=this.getWidget(),i=e.getPane(),n=i.getId(),o=i.getChart(),a=o.getChartStore();this.registerEvent("mouseMoveEvent",function(i){var s,l=a.getProgressOverlayInfo();if(null!==l){var u=l.overlay,c=l.paneId;u.isStart()&&(a.updateProgressOverlayInfo(n),c=n);var h=u.points.length-1;return u.isDrawing()&&c===n&&(u.stepDrawingModeEventMoveForDrawing(t._coordinateToPoint(u,i)),null===(s=u.onDrawing)||void 0===s||s.call(u,r({chart:o,overlay:u},i))),t._figureMouseMoveEvent(u,"point",h,{key:"".concat($e,"point_").concat(h),type:"circle",attrs:{}})(i)}return a.setHoverOverlayInfo({paneId:n,overlay:null,figureType:"none",figureIndex:-1,figure:null},function(e,r){return t._processOverlayMouseEnterEvent(e,r,i)},function(e,r){return t._processOverlayMouseLeaveEvent(e,r,i)}),e.setForceCursor(null),!1}).registerEvent("mouseClickEvent",function(e){var i,s,l=a.getProgressOverlayInfo();if(null!==l){var u=l.overlay,c=l.paneId;u.isStart()&&(a.updateProgressOverlayInfo(n,!0),c=n);var h=u.points.length-1;return u.isDrawing()&&c===n&&(u.stepDrawingModeEventMoveForDrawing(t._coordinateToPoint(u,e)),null===(i=u.onDrawing)||void 0===i||i.call(u,r({chart:o,overlay:u},e)),u.nextStep(),u.isDrawing()||(a.progressOverlayComplete(),null===(s=u.onDrawEnd)||void 0===s||s.call(u,r({chart:o,overlay:u},e)))),t._figureMouseClickEvent(u,"point",h,{key:"".concat($e,"point_").concat(h),type:"circle",attrs:{}})(e)}return a.setClickOverlayInfo({paneId:n,overlay:null,figureType:"none",figureIndex:-1,figure:null},function(i,r){return t._processOverlaySelectedEvent(i,r,e)},function(i,r){return t._processOverlayDeselectedEvent(i,r,e)}),!1}).registerEvent("mouseDoubleClickEvent",function(e){var i,s=a.getProgressOverlayInfo();if(null!==s){var l=s.overlay,u=s.paneId;l.isDrawing()&&u===n&&(l.forceComplete(),l.isDrawing()||(a.progressOverlayComplete(),null===(i=l.onDrawEnd)||void 0===i||i.call(l,r({chart:o,overlay:l},e))));var c=l.points.length-1;return t._figureMouseClickEvent(l,"point",c,{key:"".concat($e,"point_").concat(c),type:"circle",attrs:{}})(e)}return!1}).registerEvent("mouseRightClickEvent",function(e){var i=a.getProgressOverlayInfo();if(null!==i){var r=i.overlay;if(r.isDrawing()){var n=r.points.length-1;return t._figureMouseRightClickEvent(r,"point",n,{key:"".concat($e,"point_").concat(n),type:"circle",attrs:{}})(e)}}return!1}).registerEvent("mouseDownEvent",function(e){var i,s=a.getProgressOverlayInfo();if(null!==s){var l=s.overlay;if(l.isContinuousDrawingMode()&&l.isStart()){a.updateProgressOverlayInfo(n,!0);var u=t._coordinateToPoint(l,e);return l.startContinuousDrawing(u),null===(i=l.onDrawStart)||void 0===i||i.call(l,r({chart:o,overlay:l},e)),!0}}return!1}).registerEvent("mouseUpEvent",function(t){var e,i,s=a.getProgressOverlayInfo();if(null!==s){var l=s.overlay;if(l.isContinuousDrawingMode()&&l.isDrawing()&&!l.isStart())return l.forceComplete(),a.progressOverlayComplete(),null===(e=l.onDrawEnd)||void 0===e||e.call(l,r({chart:o,overlay:l},t)),!0}var u=a.getPressedOverlayInfo(),c=u.overlay,h=u.figure;return null!==c&&Qe("onPressedMoveEnd",h)&&(null===(i=c.onPressedMoveEnd)||void 0===i||i.call(c,r({chart:o,overlay:c,figure:null!=h?h:void 0},t))),a.setPressedOverlayInfo({paneId:n,overlay:null,figureType:"none",figureIndex:-1,figure:null}),!1}).registerEvent("pressedMouseMoveEvent",function(e){var i,n,s=a.getProgressOverlayInfo();if(null!==s){var l=s.overlay;if(l.isContinuousDrawingMode()&&l.isDrawing()&&!l.isStart()){var u=t._coordinateToPoint(l,e);return l.continuousDrawingModeEventMoveForDrawing(u),null===(i=l.onDrawing)||void 0===i||i.call(l,r({chart:o,overlay:l},e)),t.getWidget().setForceCursor("pointer"),!0}}var c=a.getPressedOverlayInfo(),h=c.overlay,d=c.figureType,p=c.figureIndex,g=c.figure;if(null!==h&&Qe("onPressedMoving",g)&&!h.lock){u=t._coordinateToPoint(h,e);"point"===d?h.eventPressedPointMove(u,p):h.eventPressedOtherMove(u,t.getWidget().getPane().getChart().getChartStore());var v=!1;return null===(n=h.onPressedMoving)||void 0===n||n.call(h,r(r({chart:o,overlay:h,figure:null!=g?g:void 0},e),{preventDefault:function(){v=!0}})),v?t.getWidget().setForceCursor(null):t.getWidget().setForceCursor("pointer"),!0}return t.getWidget().setForceCursor(null),!1})},e.prototype._createFigureEvents=function(t,e,i,r){return t.isDrawing()?null:{mouseMoveEvent:this._figureMouseMoveEvent(t,e,i,r),mouseDownEvent:this._figureMouseDownEvent(t,e,i,r),mouseClickEvent:this._figureMouseClickEvent(t,e,i,r),mouseRightClickEvent:this._figureMouseRightClickEvent(t,e,i,r),mouseDoubleClickEvent:this._figureMouseDoubleClickEvent(t,e,i,r)}},e.prototype._processOverlayMouseEnterEvent=function(t,e,i){return!(!g(t.onMouseEnter)||!Qe("onMouseEnter",e))&&(t.onMouseEnter(r({chart:this.getWidget().getPane().getChart(),overlay:t,figure:null!=e?e:void 0},i)),!0)},e.prototype._processOverlayMouseLeaveEvent=function(t,e,i){return!(!g(t.onMouseLeave)||!Qe("onMouseLeave",e))&&(t.onMouseLeave(r({chart:this.getWidget().getPane().getChart(),overlay:t,figure:null!=e?e:void 0},i)),!0)},e.prototype._processOverlaySelectedEvent=function(t,e,i){var n;return!!Qe("onSelected",e)&&(null===(n=t.onSelected)||void 0===n||n.call(t,r({chart:this.getWidget().getPane().getChart(),overlay:t,figure:null!=e?e:void 0},i)),!0)},e.prototype._processOverlayDeselectedEvent=function(t,e,i){var n;return!!Qe("onDeselected",e)&&(null===(n=t.onDeselected)||void 0===n||n.call(t,r({chart:this.getWidget().getPane().getChart(),overlay:t,figure:null!=e?e:void 0},i)),!0)},e.prototype._figureMouseMoveEvent=function(t,e,i,n){var o=this;return function(a){var s,l=o.getWidget().getPane(),u=!t.isDrawing()&&Qe("onMouseMove",n);if(u){var c=!1;null===(s=t.onMouseMove)||void 0===s||s.call(t,r(r({chart:l.getChart(),overlay:t,figure:n},a),{preventDefault:function(){c=!0}})),c?o.getWidget().setForceCursor(null):o.getWidget().setForceCursor("pointer")}return l.getChart().getChartStore().setHoverOverlayInfo({paneId:l.getId(),overlay:t,figureType:e,figure:n,figureIndex:i},function(t,e){return o._processOverlayMouseEnterEvent(t,e,a)},function(t,e){return o._processOverlayMouseLeaveEvent(t,e,a)}),u}},e.prototype._figureMouseDownEvent=function(t,e,i,n){var o=this;return function(a){var s;if(t.lock)return!1;var l=o.getWidget().getPane(),u=l.getId();return t.startPressedMove(o._coordinateToPoint(t,a)),!!Qe("onPressedMoveStart",n)&&(null===(s=t.onPressedMoveStart)||void 0===s||s.call(t,r({chart:l.getChart(),overlay:t,figure:n},a)),l.getChart().getChartStore().setPressedOverlayInfo({paneId:u,overlay:t,figureType:e,figureIndex:i,figure:n}),!t.isDrawing())}},e.prototype._figureMouseClickEvent=function(t,e,i,n){var o=this;return function(a){var s,l=o.getWidget().getPane(),u=l.getId(),c=!t.isDrawing()&&Qe("onClick",n);return c&&(null===(s=t.onClick)||void 0===s||s.call(t,r({chart:o.getWidget().getPane().getChart(),overlay:t,figure:n},a))),l.getChart().getChartStore().setClickOverlayInfo({paneId:u,overlay:t,figureType:e,figureIndex:i,figure:n},function(t,e){return o._processOverlaySelectedEvent(t,e,a)},function(t,e){return o._processOverlayDeselectedEvent(t,e,a)}),c}},e.prototype._figureMouseDoubleClickEvent=function(t,e,i,n){var o=this;return function(e){var i;return!!Qe("onDoubleClick",n)&&(null===(i=t.onDoubleClick)||void 0===i||i.call(t,r(r({},e),{chart:o.getWidget().getPane().getChart(),figure:n,overlay:t})),!t.isDrawing())}},e.prototype._figureMouseRightClickEvent=function(t,e,i,n){var o=this;return function(e){var i;if(Qe("onRightClick",n)){var a=!1;return null===(i=t.onRightClick)||void 0===i||i.call(t,r(r({chart:o.getWidget().getPane().getChart(),overlay:t,figure:n},e),{preventDefault:function(){a=!0}})),a||o.getWidget().getPane().getChart().getChartStore().removeOverlay(t),!t.isDrawing()}return!1}},e.prototype._coordinateToPoint=function(t,e){var i,r,n={},o=this.getWidget().getPane(),a=o.getChart(),s=o.getId(),l=a.getChartStore();if(this.coordinateToPointTimestampDataIndexFlag())if(t.isContinuousDrawingMode()){var u=l.coordinateToFloatIndex(e.x);n.dataIndex=u,n.timestamp=null!==(i=l.floatIndexToTimestamp(u))&&void 0!==i?i:void 0}else{var c=a.getXAxisPane().getXAxisComponent().convertFromPixel(e.x);n.dataIndex=c,n.timestamp=null!==(r=l.dataIndexToTimestamp(c))&&void 0!==r?r:void 0}if(this.coordinateToPointValueFlag()){var h=o.getYAxisComponentById(),d=h.convertFromPixel(e.y);if("normal"!==t.mode&&s===K&&f(n.dataIndex)){var p=l.getDataByDataIndex(n.dataIndex);if(null!==p){var g=t.modeSensitivity;if(d>p.high)if("weak_magnet"===t.mode){var v=h.convertToPixel(p.high),y=h.reverse?v+g:v-g;d<h.convertFromPixel(y)&&(d=p.high)}else d=p.high;else if(d<p.low)if("weak_magnet"===t.mode){var m=h.convertToPixel(p.low);y=h.reverse?m-g:m+g;d>h.convertFromPixel(y)&&(d=p.low)}else d=p.low;else{var _=Math.max(p.open,p.close),x=Math.min(p.open,p.close);d=d>_?d-_<p.high-d?_:p.high:d<x?d-p.low<x-d?p.low:x:_-d<d-x?_:x}}}n.value=d}return n},e.prototype.coordinateToPointValueFlag=function(){return!0},e.prototype.coordinateToPointTimestampDataIndexFlag=function(){return!0},e.prototype.dispatchEvent=function(e,i){return this.getWidget().getPane().getChart().getChartStore().isOverlayDrawing()?this.onEvent(e,i):t.prototype.dispatchEvent.call(this,e,i)},e.prototype.drawImp=function(t){var e=this;this.getCompleteOverlays().forEach(function(i){i.visible&&e._drawOverlay(t,i)});var i=this.getProgressOverlay();y(i)&&i.visible&&this._drawOverlay(t,i)},e.prototype._drawOverlay=function(t,e){var i=e.points,r=this.getWidget().getPane(),n=r.getChart().getChartStore(),o=r.getYAxisComponentById(),a=e.isContinuousDrawingMode(),s=i.map(function(t){var e,i=null;a&&f(t.timestamp)?i=n.timestampToFloatIndex(t.timestamp):f(t.timestamp)?i=n.timestampToDataIndex(t.timestamp):f(t.dataIndex)&&(i=t.dataIndex);var r={x:0,y:0};return f(i)&&(r.x=n.dataIndexToCoordinate(i)),f(t.value)&&(r.y=null!==(e=null==o?void 0:o.convertToPixel(t.value))&&void 0!==e?e:0),r});if(s.length>0){var l=[].concat(this.getFigures(e,s));this.drawFigures(t,e,l)}this.drawDefaultFigures(t,e,s)},e.prototype.drawFigures=function(t,e,i){var n=this,o=this.getWidget().getPane().getChart().getStyles().overlay;i.forEach(function(i,a){var s,l=i.type,u=i.styles,c=i.attrs,h=n._createFigureEvents(e,"other",a,i),d=r(r(r({},o[l]),null===(s=e.styles)||void 0===s?void 0:s[l]),u);[].concat(c).forEach(function(e){var i;null===(i=n.createFigure({name:l,attrs:e,styles:d},null!=h?h:void 0))||void 0===i||i.draw(t)})})},e.prototype.getCompleteOverlays=function(){var t=this.getWidget().getPane();return t.getChart().getChartStore().getOverlaysByPaneId(t.getId())},e.prototype.getProgressOverlay=function(){var t=this.getWidget().getPane(),e=t.getChart().getChartStore().getProgressOverlayInfo();return y(e)&&e.paneId===t.getId()?e.overlay:null},e.prototype.getFigures=function(t,e){var i,r,n=this.getWidget(),o=n.getPane(),a=o.getChart(),s=o.getYAxisComponentById(),l=a.getXAxisPane().getXAxisComponent(),u=n.getBounding();return null!==(r=null===(i=t.createPointFigures)||void 0===i?void 0:i.call(t,{chart:a,overlay:t,coordinates:e,bounding:u,xAxis:l,yAxis:s}))&&void 0!==r?r:[]},e.prototype.drawDefaultFigures=function(t,e,i){var n,o,a=this;if(e.needDefaultPointFigure){var s=this.getWidget().getPane().getChart().getChartStore(),l=s.getHoverOverlayInfo(),u=s.getClickOverlayInfo();if((null===(n=l.overlay)||void 0===n?void 0:n.id)===e.id&&"none"!==l.figureType||(null===(o=u.overlay)||void 0===o?void 0:o.id)===e.id&&"none"!==u.figureType){var c=s.getStyles().overlay,h=e.styles,d=r(r({},c.point),null==h?void 0:h.point);i.forEach(function(i,r){var n,o,s,u,c,h=i.x,p=i.y,g=d.radius,v=d.color,f=d.borderColor,y=d.borderSize;(null===(n=l.overlay)||void 0===n?void 0:n.id)===e.id&&"point"===l.figureType&&(null===(o=l.figure)||void 0===o?void 0:o.key)==="".concat($e,"point_").concat(r)&&(g=d.activeRadius,v=d.activeColor,f=d.activeBorderColor,y=d.activeBorderSize);var m={x:h,y:p,r:g+y},_={color:f};null===(u=a.createFigure({name:"circle",attrs:m,styles:_},null!==(s=a._createFigureEvents(e,"point",r,{key:"".concat($e,"point_").concat(r),type:"circle",attrs:m,styles:_}))&&void 0!==s?s:void 0))||void 0===u||u.draw(t),null===(c=a.createFigure({name:"circle",attrs:{x:h,y:p,r:g},styles:{color:v}}))||void 0===c||c.draw(t)})}}},e}(Be),ei=null;var ii=function(){function t(t,e){var i=this;this._resizeObserver=null,this._mediaQueryList=null,this._destroyed=!1,this._resizePending=!1,this._sizeInitialized=!1,this._width=0,this._height=0,this._pixelWidth=0,this._pixelHeight=0,this._nextPixelWidth=0,this._nextPixelHeight=0,this._requestAnimationId=x,this._mediaQueryListener=function(){i._destroyed||(i._observePixelRatio(),i._resize(I(i._element)))},this._listener=e,this._element=M("canvas",t),this._ctx=this._element.getContext("2d"),function(){return o(this,void 0,void 0,function(){return a(this,function(t){switch(t.label){case 0:return null!=ei||(ei=new Promise(function(t){var e=new ResizeObserver(function(i){t(i.every(function(t){var e;return y(null===(e=t.devicePixelContentBoxSize)||void 0===e?void 0:e[0])})),e.disconnect()});e.observe(document.body,{box:"device-pixel-content-box"})}).catch(function(){return!1})),[4,ei];case 1:return[2,t.sent()]}})})}().then(function(t){i._destroyed||(t?(i._resizeObserver=new ResizeObserver(function(t){var e=t.find(function(t){return t.target===i._element}),r=null==e?void 0:e.devicePixelContentBoxSize[0];i._sizeInitialized&&y(r)&&(i._nextPixelWidth=r.inlineSize,i._nextPixelHeight=r.blockSize,i._pixelWidth===i._nextPixelWidth&&i._pixelHeight===i._nextPixelHeight||i._scheduleDraw(!0))}),i._resizeObserver.observe(i._element,{box:"device-pixel-content-box"})):i._observePixelRatio())}).catch(function(t){return!1})}return t.prototype._observePixelRatio=function(){var t,e;y(this._mediaQueryList)&&this._mediaQueryList.removeListener(this._mediaQueryListener);var i=this._element.ownerDocument.defaultView;this._mediaQueryList=null!==(t=null==i?void 0:i.matchMedia("(resolution: ".concat(I(this._element),"dppx)")))&&void 0!==t?t:null,null===(e=this._mediaQueryList)||void 0===e||e.addListener(this._mediaQueryListener)},t.prototype._resize=function(t){this._nextPixelWidth=Math.round(this._width*t),this._nextPixelHeight=Math.round(this._height*t),this._scheduleDraw(!0)},t.prototype._scheduleDraw=function(t){var e=this;void 0===t&&(t=!1),this._resizePending||(this._resizePending=t),this._requestAnimationId===x&&(this._requestAnimationId=b(function(){if(e._requestAnimationId=x,!e._destroyed){e._resizePending&&(e._resizePending=!1,e._pixelWidth=e._nextPixelWidth,e._pixelHeight=e._nextPixelHeight,e._element.width=e._pixelWidth,e._element.height=e._pixelHeight),e._ctx.setTransform(1,0,0,1,0,0),e._ctx.clearRect(0,0,e._pixelWidth,e._pixelHeight),e._ctx.save(),e._width>0&&e._height>0&&e._ctx.scale(e._pixelWidth/e._width,e._pixelHeight/e._height);try{e._listener()}finally{e._ctx.restore()}}}))},t.prototype.update=function(t,e){this._sizeInitialized&&this._width===t&&this._height===e?this._scheduleDraw():(this._sizeInitialized=!0,this._width=t,this._height=e,this._element.style.width="".concat(t,"px"),this._element.style.height="".concat(e,"px"),this._resize(I(this._element)))},t.prototype.getElement=function(){return this._element},t.prototype.getContext=function(){return this._ctx},t.prototype.destroy=function(){this._destroyed=!0,this._requestAnimationId!==x&&(w(this._requestAnimationId),this._requestAnimationId=x),y(this._resizeObserver)&&(this._resizeObserver.disconnect(),this._resizeObserver=null),y(this._mediaQueryList)&&(this._mediaQueryList.removeListener(this._mediaQueryListener),this._mediaQueryList=null)},t}(),ri=function(t){function e(e,i){var r=t.call(this)||this;return r._bounding=E(),r._cursor="crosshair",r._forceCursor=null,r._pane=i,r._rootContainer=e,r._container=r.createContainer(),e.appendChild(r._container),r}return i(e,t),e.prototype.setBounding=function(t){return c(this._bounding,t),this},e.prototype.getContainer=function(){return this._container},e.prototype.getBounding=function(){return this._bounding},e.prototype.getPane=function(){return this._pane},e.prototype.checkEventOn=function(t){return!0},e.prototype.setCursor=function(t){_(this._forceCursor)||t!==this._cursor&&(this._cursor=t,this._container.style.cursor=this._cursor)},e.prototype.setForceCursor=function(t){var e;t!==this._forceCursor&&(this._forceCursor=t,this._container.style.cursor=null!==(e=this._forceCursor)&&void 0!==e?e:this._cursor)},e.prototype.getForceCursor=function(){return this._forceCursor},e.prototype.update=function(t){this.updateImp(this._container,this._bounding,null!=t?t:3)},e.prototype.destroy=function(){this._rootContainer.removeChild(this._container)},e}(te),ni=function(t){function e(e,i){var r=t.call(this,e,i)||this;r._mainCanvas=new ii({position:"absolute",top:"0",left:"0",zIndex:"2",boxSizing:"border-box"},function(){r.updateMain(r._mainCanvas.getContext())}),r._overlayCanvas=new ii({position:"absolute",top:"0",left:"0",zIndex:"2",boxSizing:"border-box"},function(){r.updateOverlay(r._overlayCanvas.getContext())});var n=r.getContainer();return n.appendChild(r._mainCanvas.getElement()),n.appendChild(r._overlayCanvas.getElement()),r}return i(e,t),e.prototype.createContainer=function(){return M("div",{margin:"0",padding:"0",position:"absolute",top:"0",overflow:"hidden",boxSizing:"border-box",zIndex:"1"})},e.prototype.updateImp=function(t,e,i){var r=e.width,n=e.height,o=e.left;t.style.left="".concat(o,"px");var a=i,s=t.clientWidth,l=t.clientHeight;switch(r===s&&n===l||(t.style.width="".concat(r,"px"),t.style.height="".concat(n,"px"),a=3),a){case 0:this._mainCanvas.update(r,n);break;case 1:this._overlayCanvas.update(r,n);break;case 3:case 4:this._mainCanvas.update(r,n),this._overlayCanvas.update(r,n)}},e.prototype.destroy=function(){this._mainCanvas.destroy(),this._overlayCanvas.destroy(),t.prototype.destroy.call(this)},e.prototype.getImage=function(t){var e=this.getBounding(),i=e.width,r=e.height,n=M("canvas",{width:"".concat(i,"px"),height:"".concat(r,"px"),boxSizing:"border-box"}),o=n.getContext("2d"),a=I(n);return n.width=i*a,n.height=r*a,o.scale(a,a),o.drawImage(this._mainCanvas.getElement(),0,0,i,r),t&&o.drawImage(this._overlayCanvas.getElement(),0,0,i,r),n},e}(ri),oi=function(t){function e(e,i){var r=t.call(this,e,i)||this;return r._gridView=new qe(r),r._indicatorView=new Ke(r),r._crosshairLineView=new je(r),r._tooltipView=r.createTooltipView(),r._overlayView=new ti(r),r.addChild(r._tooltipView),r.addChild(r._overlayView),r}return i(e,t),e.prototype.getName=function(){return Et},e.prototype.updateMain=function(t){this.updateMainContent(t),this._indicatorView.draw(t),this._gridView.draw(t)},e.prototype.createTooltipView=function(){return new Ue(this)},e.prototype.updateMainContent=function(t){},e.prototype.updateOverlayContent=function(t){},e.prototype.updateOverlay=function(t){this._overlayView.draw(t),this._crosshairLineView.draw(t),this.updateOverlayContent(t),this._tooltipView.draw(t)},e}(ni),ai=function(t){function e(e,i){var r=t.call(this,e,i)||this;return r._candleBarView=new Re(r),r._candleAreaView=new Le(r),r._candleHighLowPriceView=new Oe(r),r._candleLastPriceLineView=new We(r),r._crosshairFeatureView=new Ze(r),r.addChild(r._candleBarView),r.addChild(r._crosshairFeatureView),r}return i(e,t),e.prototype.updateMainContent=function(t){"area"!==this.getPane().getChart().getStyles().candle.type?(this._candleBarView.draw(t),this._candleHighLowPriceView.draw(t),this._candleAreaView.stopAnimation()):this._candleAreaView.draw(t),this._candleLastPriceLineView.draw(t)},e.prototype.updateOverlayContent=function(t){this._crosshairFeatureView.draw(t)},e.prototype.createTooltipView=function(){return new Ge(this)},e.prototype.destroy=function(){this._candleAreaView.stopAnimation(),t.prototype.destroy.call(this)},e}(oi);function si(t){return t<0?-R(1-t):R(1+t)}function li(t){return t<0?1-O(-t):O(t)-1}var ui={name:"logarithm",minSpan:function(t){return.05*O(-t)},valueToRealValue:function(t){return si(t)},realValueToDisplayValue:function(t){return li(t)},displayValueToRealValue:function(t){return si(t)},realValueToValue:function(t){return li(t)},createRange:function(t){var e=t.defaultRange,i=e.from,r=e.to,n=e.range,o=si(i),a=si(r);return{from:i,to:r,range:n,realFrom:o,realTo:a,realRange:a-o,displayFrom:i,displayTo:r,displayRange:n}}},ci={name:"percentage",minSpan:function(){return Math.pow(10,-2)},displayValueToText:function(t){return"".concat(U(t,2),"%")},valueToRealValue:function(t,e){var i=e.range;return 0===i.range?i.realFrom:(t-i.from)/i.range*i.realRange+i.realFrom},realValueToValue:function(t,e){var i=e.range;return 0===i.realRange?i.from:(t-i.realFrom)/i.realRange*i.range+i.from},createRange:function(t){var e=t.chart,i=t.defaultRange,r=e.getDataList()[e.getVisibleRange().from];if(y(r)){var n=i.from,o=i.to,a=i.range,s=r.close,l=0===s?0:(i.from-s)/s*100,u=0===s?0:(i.to-s)/s*100,c=u-l;return{from:n,to:o,range:a,realFrom:l,realTo:u,realRange:c,displayFrom:l,displayTo:u,displayRange:c}}return i}},hi={normal:it.extend({name:"normal"}),percentage:it.extend(ci),logarithm:it.extend(ui)};var di=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i,n,o=this,a=this.getWidget(),s=a.getPane(),l=a.getBounding(),u=s.getChart().getChartStore(),c=u.getStyles().candle.priceMark,h=c.last,d=h.text;if(c.show&&h.show&&d.show){var p=null!==(i=null===(e=u.getSymbol())||void 0===e?void 0:e.pricePrecision)&&void 0!==i?i:Y,g=a.getAxisComponent(),v=u.getDataList(),f=v[v.length-1];if(y(f)){var m=f.close,_=g.convertToNicePixel(m),x={prev:null!==(n=v[v.length-2])&&void 0!==n?n:null,current:f,next:null},b=Ye(x,h,d.backgroundColor),w=0,C="left";g.isFromZero()?(w=0,C="left"):(w=l.width,C="right");var E=[],T=g.getRange(),I=g.displayValueToText(g.realValueToDisplayValue(g.valueToRealValue(m,{range:T}),{range:T}),p);I=u.getDecimalFold().format(u.getThousandsSeparator().format(I));var S=d.paddingLeft,M=d.paddingRight,P=d.paddingTop,D=d.paddingBottom,k=d.size,B=d.family,F=S+A(I,k,d.weight,B)+M,L=P+k+D;E.push({name:"text",attrs:{x:w,y:_,width:F,height:L,text:I,align:C,baseline:"middle"},styles:r(r({},d),{backgroundColor:b})});var R=u.getInnerFormatter().formatExtendText,O=k/2,W=_-O-P,z=_+O+D;h.extendTexts.forEach(function(t,e){var i=R({type:"last_price",data:f,index:e});if(i.length>0&&t.show){var n=Ye(x,h,t.backgroundColor),o=t.size/2,a=0;"above_price"===t.position?(a=W-=t.paddingBottom+o,W-=o+t.paddingTop):(a=z+=t.paddingTop+o,z+=o+t.paddingBottom),F=Math.max(F,t.paddingLeft+A(i,t.size,t.weight,t.family)+t.paddingRight),E.push({name:"text",attrs:{x:w,y:a,width:F,height:t.paddingTop+t.size+t.paddingBottom,text:i,align:C,baseline:"middle"},styles:r(r({},t),{backgroundColor:n})})}}),E.forEach(function(e){var i;e.attrs.width=F,null===(i=o.createFigure(e))||void 0===i||i.draw(t)})}}},e}(Be),pi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i=this.getWidget(),r=i.getPane(),n=i.getPane().getChart().getChartStore(),o=n.getCrosshair();if(_(o.paneId)&&this.compare(o,r.getId())){var a=n.getStyles().crosshair;if(a.show){var s=this.getDirectionStyles(a),l=s.text;if(s.show&&l.show){var u=i.getBounding(),c="getAxisComponent"in i?i.getAxisComponent():r.getYAxisComponentById(),h=this.getText(o,n,c);t.font=S(l.size,l.weight,l.family),null===(e=this.createFigure({name:"text",attrs:this.getTextAttrs(h,t.measureText(h).width,o,u,c,l),styles:l}))||void 0===e||e.draw(t)}}}},e.prototype.compare=function(t,e){return t.paneId===e},e.prototype.getDirectionStyles=function(t){return t.horizontal},e.prototype.getText=function(t,e,i){var r,n,o,a=i,s=i.convertFromPixel(t.y),l=0,u=!1;if(a.isInCandle())l=null!==(n=null===(r=e.getSymbol())||void 0===r?void 0:r.pricePrecision)&&void 0!==n?n:Y;else{var c=a.id,h=this.getWidget().getPane();h.isManualYAxis(c)&&(c=null!==(o=h.getDefaultYAxisId())&&void 0!==o?o:c),e.getIndicatorsByPaneId(t.paneId).filter(function(t){return t.yAxisId===c}).forEach(function(t){l=Math.max(t.precision,l),u||(u=t.shouldFormatBigNumber)})}var d=a.getRange(),p=a.displayValueToText(a.realValueToDisplayValue(a.valueToRealValue(s,{range:d}),{range:d}),l);return u&&(p=e.getInnerFormatter().formatBigNumber(p)),e.getDecimalFold().format(e.getThousandsSeparator().format(p))},e.prototype.getTextAttrs=function(t,e,i,r,n,o){var a=0,s="left";return n.isFromZero()?(a=0,s="left"):(a=r.width,s="right"),{x:a,y:i.y,text:t,align:s,baseline:"middle"}},e}(Be),gi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e=this,i=this.getWidget(),n=i.getPane(),o=i.getBounding(),a=n.getChart().getChartStore(),s=a.getStyles().indicator,l=s.lastValueMark,u=l.text;if(l.show&&u.show){var c=i.getAxisComponent(),h=c.getRange(),d=a.getDataList(),p=a.getBarSpace(),g=d.length-1,v=new Set([c.id]),m=n.getDefaultYAxisId();n.isManualYAxis(c.id)&&y(m)&&v.add(m);var _=a.getIndicatorsByPaneId(n.getId()).filter(function(t){return v.has(t.yAxisId)}),x=a.getInnerFormatter(),b=a.getDecimalFold(),w=a.getThousandsSeparator();_.forEach(function(i){var n,a=null!==(n=i.result[g])&&void 0!==n?n:{};if(y(a)&&i.visible){var l=i.precision;Lt(i,g,p,s,function(n,s){var d,p=a[n.key];if(f(p)){var g=c.convertToNicePixel(p),v=c.displayValueToText(c.realValueToDisplayValue(c.valueToRealValue(p,{range:h}),{range:h}),l);i.shouldFormatBigNumber&&(v=x.formatBigNumber(v)),v=b.format(w.format(v));var y=0,m="left";c.isFromZero()?(y=0,m="left"):(y=o.width,m="right"),null===(d=e.createFigure({name:"text",attrs:{x:y,y:g,text:v,align:m,baseline:"middle"},styles:r(r({},u),{backgroundColor:s.color})}))||void 0===d||d.draw(t)}})}})}},e}(Be),vi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.coordinateToPointTimestampDataIndexFlag=function(){return!1},e.prototype.drawDefaultFigures=function(t,e,i){this.drawFigures(t,e,this.getDefaultFigures(e,i))},e.prototype.getDefaultFigures=function(t,e){var i,r=this.getWidget(),n=r.getPane(),o=n.getChart().getChartStore(),a=o.getClickOverlayInfo(),s=[];if(t.needDefaultYAxisFigure&&t.id===(null===(i=a.overlay)||void 0===i?void 0:i.id)&&a.paneId===n.getId()){var l=n.getYAxisComponentById(),u=r.getBounding(),c=Number.MAX_SAFE_INTEGER,h=Number.MIN_SAFE_INTEGER,d=l.isFromZero(),p="left",g=0;d?(p="left",g=0):(p="right",g=u.width);var v=o.getDecimalFold(),y=o.getThousandsSeparator();e.forEach(function(e,i){var r,n,a=t.points[i];if(f(a.value)){c=Math.min(c,e.y),h=Math.max(h,e.y);var l=v.format(y.format(U(a.value,null!==(n=null===(r=o.getSymbol())||void 0===r?void 0:r.pricePrecision)&&void 0!==n?n:Y)));s.push({type:"text",attrs:{x:g,y:e.y,text:l,align:p,baseline:"middle"},ignoreEvent:!0})}}),e.length>1&&c<=h&&s.unshift({type:"rect",attrs:{x:0,y:c,width:u.width,height:h-c},ignoreEvent:!0})}return s},e.prototype.getFigures=function(t,e){var i,r,n=this.getWidget(),o=n.getPane(),a=o.getChart(),s=o.getYAxisComponentById(),l=a.getXAxisPane().getXAxisComponent(),u=n.getBounding();return null!==(r=null===(i=t.createYAxisFigures)||void 0===i?void 0:i.call(t,{chart:a,overlay:t,coordinates:e,bounding:u,xAxis:l,yAxis:s}))&&void 0!==r?r:[]},e}(ti),fi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.drawImp=function(t){var e,i,r=this,n=this.getWidget(),o=n.getPane(),a=n.getBounding(),s=this.getAxis(),l=this.getAxisStyles(o.getChart().getStyles());if(l.show){l.axisLine.show&&(null===(e=this.createFigure({name:"line",attrs:this.createAxisLine(a,l),styles:l.axisLine}))||void 0===e||e.draw(t));var u=s.getTicks();if(l.tickLine.show)this.createTickLines(u,a,l).forEach(function(e){var i;null===(i=r.createFigure({name:"line",attrs:e,styles:l.tickLine}))||void 0===i||i.draw(t)});if(l.tickText.show){var c=this.createTickTexts(u,a,l);null===(i=this.createFigure({name:"text",attrs:c,styles:l.tickText}))||void 0===i||i.draw(t)}}},e}(Be),yi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.getAxis=function(){return this.getWidget().getAxisComponent()},e.prototype.getAxisStyles=function(t){return t.yAxis},e.prototype.createAxisLine=function(t,e){var i=this.getAxis(),r=e.axisLine.size,n=0;return{coordinates:[{x:n=i.isFromZero()?0:t.width-r,y:0},{x:n,y:t.height}]}},e.prototype.createTickLines=function(t,e,i){var r=this.getAxis(),n=i.axisLine,o=i.tickLine,a=0,s=0;return r.isFromZero()?(a=0,n.show&&(a+=n.size),s=a+o.length):(a=e.width,n.show&&(a-=n.size),s=a-o.length),t.map(function(t){return{coordinates:[{x:a,y:t.coord},{x:s,y:t.coord}]}})},e.prototype.createTickTexts=function(t,e,i){var r=this.getAxis(),n=i.axisLine,o=i.tickLine,a=i.tickText,s=0;r.isFromZero()?(s=a.marginStart,n.show&&(s+=n.size),o.show&&(s+=o.length)):(s=e.width-a.marginEnd,n.show&&(s-=n.size),o.show&&(s-=o.length));var l=this.getAxis().isFromZero()?"left":"right";return t.map(function(t){return{x:s,y:t.coord,text:t.text,align:l,baseline:"middle"}})},e}(fi),mi=function(t){function e(e,i,r){var n=t.call(this,e,i)||this;return n._yAxisView=new yi(n),n._candleLastPriceLabelView=new di(n),n._indicatorLastValueView=new gi(n),n._overlayYAxisView=new vi(n),n._crosshairHorizontalLabelView=new pi(n),n._yAxis=r,n.setCursor("ns-resize"),n.addChild(n._overlayYAxisView),n}return i(e,t),e.prototype.getAxisComponent=function(){return this._yAxis},e.prototype.getName=function(){return It},e.prototype.updateMain=function(t){this._yAxisView.draw(t);var e=this.getPane();(e.isDefaultYAxis(this._yAxis.id)||e.isManualYAxis(this._yAxis.id))&&this.getAxisComponent().isInCandle()&&this._candleLastPriceLabelView.draw(t),this._indicatorLastValueView.draw(t)},e.prototype.updateOverlay=function(t){this.getPane().isDefaultYAxis(this._yAxis.id)&&this._overlayYAxisView.draw(t),this._crosshairHorizontalLabelView.draw(t)},e}(ni),_i=function(){function t(t,e){this._bounding=E(),this._chart=t,this._id=e,this._container=M("div",{width:"100%",margin:"0",padding:"0",position:"relative",overflow:"hidden",boxSizing:"border-box"})}return t.prototype.getContainer=function(){return this._container},t.prototype.getId=function(){return this._id},t.prototype.getChart=function(){return this._chart},t.prototype.getBounding=function(){return this._bounding},t.prototype.update=function(t){this._bounding.height!==this._container.clientHeight&&(this._container.style.height="".concat(this._bounding.height,"px")),this.updateImp(null!=t?t:3,this._container,this._bounding)},t}(),xi=function(t){function e(e,i){var r=t.call(this,e,i.id)||this;r._yAxisWidgets=new Map,r._yAxisComponents=new Map,r._manualYAxisIds=new Set,r._defaultYAxisId=null,r._yAxesBounding={};var n=r.getContainer();return r._mainWidget=r.createMainWidget(n),r._options=i,r}return i(e,t),e.prototype.setOptions=function(t){return c(this._options,t),f(t.height)&&t.height>0&&this.setBounding({height:this._options.height}),this},e.prototype.setAxisCursor=function(t,e){var i,r,n=null,o="default";this.getId()===$?(n=this.getMainWidget().getContainer(),o="ew-resize"):(n=null!==(r=null===(i=this.getYAxisWidgetById(e))||void 0===i?void 0:i.getContainer())&&void 0!==r?r:null,o="ns-resize"),y(n)&&m(t)&&(n.style.cursor=t?o:"default")},e.prototype.createOrOverrideYAxis=function(t){var e,i,n,o,a,s=r(r({},t),{paneId:this.getId()}),l=s.id,u=null!==(e=s.name)&&void 0!==e?e:"normal",c=null===(i=s.needWidget)||void 0===i||i,h=this._yAxisComponents.get(l);if(!y(h)||y(s.name)&&h.name!==s.name)null===(n=this._yAxisWidgets.get(l))||void 0===n||n.destroy(),this._yAxisWidgets.delete(l),(h=this.createYAxisComponent(u)).id=l,h.paneId=this.getId(),this._yAxisComponents.set(l,h),null!==(o=this._defaultYAxisId)&&void 0!==o||(this._defaultYAxisId=l),c&&y(d=this.createYAxisWidget(this.getContainer(),h))&&this._yAxisWidgets.set(l,d);else if(m(s.needWidget)&&y(h)){var d=this._yAxisWidgets.get(l);if(s.needWidget&&!y(d)){var p=this.createYAxisWidget(this.getContainer(),h);y(p)&&this._yAxisWidgets.set(l,p)}else!s.needWidget&&y(d)&&(d.destroy(),this._yAxisWidgets.delete(l))}if(!y(h))throw new Error("create yAxis failed.");h.setAutoCalcTickFlag(!0),h.override(r(r({},s),{name:u})),this.setAxisCursor(h.scrollZoomEnabled,l);var g=this.getBounding();return null===(a=this._yAxisWidgets.get(l))||void 0===a||a.setBounding({height:g.height,top:g.top}),h},e.prototype.getOptions=function(){return this._options},e.prototype.getYAxisComponents=function(){return Array.from(this._yAxisComponents.values())},e.prototype.getWidgetYAxisComponents=function(){var t=this;return Array.from(this._yAxisWidgets.keys()).map(function(e){return t._yAxisComponents.get(e)})},e.prototype.hasYAxisComponent=function(t){return this._yAxisComponents.has(t)},e.prototype.setManualYAxis=function(t,e){e?this._manualYAxisIds.add(t):this._manualYAxisIds.delete(t)},e.prototype.isManualYAxis=function(t){return this._manualYAxisIds.has(t)},e.prototype.removeYAxis=function(t){var e,i=this;if(!y(this._yAxisComponents.get(t)))return!1;this._yAxisComponents.delete(t),this._manualYAxisIds.delete(t),this._defaultYAxisId===t&&(this._defaultYAxisId=null!==(e=this._yAxisComponents.keys().next().value)&&void 0!==e?e:null);var r=this._yAxisWidgets.get(t);return y(r)&&(r.destroy(),this._yAxisWidgets.delete(t)),this._yAxesBounding=Object.keys(this._yAxesBounding).reduce(function(e,r){return r!==t&&(e[r]=i._yAxesBounding[r]),e},{}),!0},e.prototype.getDefaultYAxisId=function(){return this._defaultYAxisId},e.prototype.isDefaultYAxis=function(t){return this._defaultYAxisId===t},e.prototype.getYAxisComponentById=function(t){var e=null!=t?t:this.getDefaultYAxisId();return this._yAxisComponents.get(e)},e.prototype.getYAxisWidgetById=function(t){var e,i=null!=t?t:this.getDefaultYAxisId();return y(i)&&null!==(e=this._yAxisWidgets.get(i))&&void 0!==e?e:null},e.prototype.setYAxesBounding=function(t){this._yAxesBounding=t},e.prototype.setBounding=function(t,e,i,n){var o=this;c(this.getBounding(),t);var a={};y(t.height)&&(a.height=t.height),y(t.top)&&(a.top=t.top),this._mainWidget.setBounding(a);var s=y(e);return s&&this._mainWidget.setBounding(e),this._yAxisWidgets.size>0&&this._yAxisWidgets.forEach(function(t,l){var u,c,h,d;(t.setBounding(a),y(o._yAxesBounding[l]))?t.setBounding(o._yAxesBounding[l]):"left"===o.getYAxisComponentById(l).position?y(i)&&t.setBounding(r(r({},i),{left:0})):y(n)&&(t.setBounding(n),s&&t.setBounding({left:(null!==(u=e.left)&&void 0!==u?u:0)+(null!==(c=e.width)&&void 0!==c?c:0)+(null!==(h=e.right)&&void 0!==h?h:0)-(null!==(d=n.width)&&void 0!==d?d:0)}))}),this},e.prototype.getMainWidget=function(){return this._mainWidget},e.prototype.getYAxisWidget=function(){return this.getYAxisWidgetById()},e.prototype.getYAxisWidgets=function(){return Array.from(this._yAxisWidgets.values())},e.prototype.updateImp=function(t){this._mainWidget.update(t),this._yAxisWidgets.forEach(function(e){e.update(t)})},e.prototype.destroy=function(){this._mainWidget.destroy(),this._yAxisWidgets.forEach(function(t){t.destroy()})},e.prototype.getImage=function(t){var e=this.getBounding(),i=e.width,r=e.height,n=M("canvas",{width:"".concat(i,"px"),height:"".concat(r,"px"),boxSizing:"border-box"}),o=n.getContext("2d"),a=I(n);n.width=i*a,n.height=r*a,o.scale(a,a);var s=this._mainWidget.getBounding();return o.drawImage(this._mainWidget.getImage(t),s.left,0,s.width,s.height),this._yAxisWidgets.forEach(function(e){var i=e.getBounding();o.drawImage(e.getImage(t),i.left,0,i.width,i.height)}),n},e.prototype.createYAxisComponent=function(t){throw new Error("createYAxisComponent is not implemented.")},e.prototype.createYAxisWidget=function(t,e){return null},e}(_i),bi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.createYAxisComponent=function(t){var e=function(t){var e;return null!==(e=hi[t])&&void 0!==e?e:hi.normal}(null!=t?t:"default");return new e(this)},e.prototype.createMainWidget=function(t){return new oi(t,this)},e.prototype.createYAxisWidget=function(t,e){return new mi(t,this,e)},e}(xi),wi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.createMainWidget=function(t){return new ai(t,this)},e}(bi);var Ci=function(t){function e(e,i){var r,n,o,a=t.call(this,e,i)||this;return a._dragFlag=!1,a._dragStartY=0,a._topPaneHeight=0,a._bottomPaneHeight=0,a._topPane=null,a._bottomPane=null,a._pressedMouseMoveEvent=(r=a._pressedTouchMouseMoveEvent,n=20,o=0,function(){for(var t=[],e=0;e<arguments.length;e++)t[e]=arguments[e];var i=Date.now();i-o>n&&(r.apply(this,t),o=i)}),a.registerEvent("touchStartEvent",a._mouseDownEvent.bind(a)).registerEvent("touchMoveEvent",a._pressedMouseMoveEvent.bind(a)).registerEvent("touchEndEvent",a._mouseUpEvent.bind(a)).registerEvent("mouseDownEvent",a._mouseDownEvent.bind(a)).registerEvent("mouseUpEvent",a._mouseUpEvent.bind(a)).registerEvent("pressedMouseMoveEvent",a._pressedMouseMoveEvent.bind(a)).registerEvent("mouseEnterEvent",a._mouseEnterEvent.bind(a)).registerEvent("mouseLeaveEvent",a._mouseLeaveEvent.bind(a)),a}return i(e,t),e.prototype.getName=function(){return St},e.prototype._dragEnabled=function(t,e){return"normal"===t.getOptions().state&&"normal"===e.getOptions().state&&e.getOptions().dragEnabled},e.prototype._findAdjustablePane=function(t,e){for(var i=this.getPane().getChart().getDrawPanes(),r=t;r>=0&&r<i.length;r+=e){var n=i[r];if(n.getId()!==$&&"normal"===n.getOptions().state)return n}return null},e.prototype._findDragPanes=function(){var t=this.getPane(),e=t.getChart().getDrawPanes(),i=e.indexOf(t.getTopPane()),r=e.indexOf(t.getBottomPane());if(-1===i||-1===r)return null;var n=this._findAdjustablePane(i,-1),o=this._findAdjustablePane(r,1);return y(n)&&y(o)&&this._dragEnabled(n,o)?{topPane:n,bottomPane:o}:null},e.prototype._mouseDownEvent=function(t){var e=this._findDragPanes();return y(e)?(this._topPane=e.topPane,this._bottomPane=e.bottomPane,this._dragFlag=!0,this._dragStartY=t.pageY,this._topPaneHeight=this._topPane.getBounding().height,this._bottomPaneHeight=this._bottomPane.getBounding().height,!0):(this._topPane=null,this._bottomPane=null,!1)},e.prototype._mouseUpEvent=function(){return this._dragFlag=!1,this._topPane=null,this._bottomPane=null,this._topPaneHeight=0,this._bottomPaneHeight=0,this._mouseLeaveEvent()},e.prototype._pressedTouchMouseMoveEvent=function(t){var e=t.pageY-this._dragStartY,i=e<0;if(y(this._topPane)&&y(this._bottomPane)&&this._dragEnabled(this._topPane,this._bottomPane)){var r=null,n=null,o=0,a=0;i?(r=this._topPane,n=this._bottomPane,o=this._topPaneHeight,a=this._bottomPaneHeight):(r=this._bottomPane,n=this._topPane,o=this._bottomPaneHeight,a=this._topPaneHeight);var s=r.getOptions().minHeight;if(o>s){var l=Math.round(Math.max(o-Math.abs(e),s)),u=o-l;r.setBounding({height:l});var c=Math.round(a+u);n.setBounding({height:c}),r.setOptions({height:l}),n.setOptions({height:c});var h=this.getPane(),d=h.getChart();d.getChartStore().executeAction("onPaneDrag",{paneId:h.getId()}),d.layout({measureHeight:!0,measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})}}return!0},e.prototype._mouseEnterEvent=function(){if(y(this._findDragPanes())){var t=this.getPane().getChart().getStyles().separator;return this.getContainer().style.background=t.activeBackgroundColor,!0}return!1},e.prototype._mouseLeaveEvent=function(){return!this._dragFlag&&(this.getContainer().style.background="transparent",!0)},e.prototype.createContainer=function(){return M("div",{width:"100%",height:"".concat(7,"px"),margin:"0",padding:"0",position:"absolute",top:"-3px",zIndex:"20",boxSizing:"border-box",cursor:"ns-resize"})},e.prototype.updateImp=function(t,e,i){if(4===i||2===i){var r=this.getPane().getChart().getStyles().separator;t.style.top="".concat(-Math.floor((7-r.size)/2),"px"),t.style.height="".concat(7,"px")}},e}(ri),Ei=function(t){function e(e,i,r,n){var o=t.call(this,e,i)||this;return o.getContainer().style.overflow="",o._topPane=r,o._bottomPane=n,o._separatorWidget=new Ci(o.getContainer(),o),o}return i(e,t),e.prototype.setBounding=function(t){return c(this.getBounding(),t),this},e.prototype.getTopPane=function(){return this._topPane},e.prototype.setTopPane=function(t){return this._topPane=t,this},e.prototype.getBottomPane=function(){return this._bottomPane},e.prototype.setBottomPane=function(t){return this._bottomPane=t,this},e.prototype.getWidget=function(){return this._separatorWidget},e.prototype.getImage=function(t){var e=this.getBounding(),i=e.width,r=e.height,n=this.getChart().getStyles().separator,o=M("canvas",{width:"".concat(i,"px"),height:"".concat(r,"px"),boxSizing:"border-box"}),a=o.getContext("2d"),s=I(o);return o.width=i*s,o.height=r*s,a.scale(s,s),a.fillStyle=n.color,a.fillRect(0,0,i,r),o},e.prototype.updateImp=function(t,e,i){if(4===t||2===t){var r=this.getChart().getStyles().separator;e.style.backgroundColor=r.color,e.style.height="".concat(i.height,"px"),e.style.marginLeft="".concat(i.left,"px"),e.style.width="".concat(i.width,"px"),this._separatorWidget.update(t)}},e}(_i),Ti=6,Ii=5,Si=4,Ai=3,Mi=2,Pi=1,Di=0;function ki(t,e){return t.YYYY!==e.YYYY?Ti:t.MM!==e.MM?Ii:t.DD!==e.DD?Si:t.HH!==e.HH?Ai:t.mm!==e.mm?Mi:Pi}function Bi(t,e){for(var i,r,n=[],o=Ti;o>=Di;o--){var a=n;n=[];var l=0,u=-1/0,c=1/0,h=t[o];try{for(var d=(i=void 0,s(h)),p=d.next();!p.done;p=d.next()){for(var g=p.value;l<a.length;){var v=a[l];if(!(v.dataIndex<g.dataIndex)){c=v.dataIndex;break}n.push(v),l++,u=v.dataIndex,c=1/0}g.dataIndex-u>=e&&c-g.dataIndex>=e&&(n.push(g),u=g.dataIndex)}}catch(t){i={error:t}}finally{try{p&&!p.done&&(r=d.return)&&r.call(d)}finally{if(i)throw i.error}}for(;l<a.length;l++)n.push(a[l])}return n}var Fi=function(t){function e(e,i){var r=t.call(this,e)||this;return r._timeTickSourceCache=null,r._timeTickCache=null,r.override(i),r}return i(e,t),e.prototype.override=function(t){var e=t.name,i=t.scrollZoomEnabled,r=t.createTicks;!_(this.name)&&_(e)&&(this.name=e),this.scrollZoomEnabled=null!=i?i:this.scrollZoomEnabled,this.createTicks=null!=r?r:this.createTicks},e.prototype.createRangeImp=function(){var t=this.getParent().getChart().getChartStore().getVisibleRange(),e=t.realFrom,i=t.realTo,r=i-e+1;return{from:e,to:i,range:r,realFrom:e,realTo:i,realRange:r,displayFrom:e,displayTo:i,displayRange:r}},e.prototype.createTicksImp=function(){var t,e,i,r=this.getRange(),n=r.realTo,o=r.from,a=this.getParent().getChart().getChartStore(),s=a.getInnerFormatter().formatDate,l=a.getDateTimeFormat(),u=a.getPeriod(),c=a.getBarSpace().bar,h=a.getStyles().xAxis.tickText,d=Math.max(A("YYYY-MM-DD HH:mm:ss",h.size,h.weight,h.family),this.getBounding().width/8),p=Math.ceil(d/c),v=a.getDataList(),m=v.length,_=null===(t=v[0])||void 0===t?void 0:t.timestamp,x=null===(e=v[m-1])||void 0===e?void 0:e.timestamp,b=Math.ceil(n)+p,w=this._timeTickSourceCache;if(!y(w)||w.dataList!==v||w.dataCount!==m||w.firstTimestamp!==_||w.lastTimestamp!==x||w.dateTimeFormat!==l||w.endDataIndex<b){for(var C=Math.ceil(this.getBounding().width/c),E=Math.max(m+C,b+C),T=Array.from({length:Ti+1},function(){return[]}),I=null,S=0;S<E;S++){if(f(O=a.dataIndexToTimestamp(S))){var M=H(l,O);T[Y=null===I?Di:ki(M,I)].push({dataIndex:S,timestamp:O,weight:Y}),I=M}}this._timeTickSourceCache={dataList:v,dataCount:m,firstTimestamp:_,lastTimestamp:x,dateTimeFormat:l,endDataIndex:E,ticksByWeight:T}}var P=this._timeTickSourceCache,D=this._timeTickCache;null!==D&&D.source===P&&D.tickBetweenBarCount===p||(this._timeTickCache={source:P,tickBetweenBarCount:p,ticks:Bi(P.ticksByWeight,p)});for(var k=this._timeTickCache.ticks,B=[],F=function(t,e){for(var i=0,r=t.length;i<r;){var n=Math.floor((i+r)/2);t[n].dataIndex<e?i=n+1:r=n}return i}(k,o),L=F;L<k.length;L++){var R=k[L],O=(S=R.dataIndex,R.timestamp),Y=R.weight;if(S>=n)break;var W=ze[null!==(i=null==u?void 0:u.type)&&void 0!==i?i:"day"];switch(Y){case Ti:W="YYYY";break;case Ii:W="YYYY-MM";break;case Si:W="MM-DD";break;case Ai:case Mi:W="HH:mm";break;case Pi:W="HH:mm:ss"}B.push({coord:this.convertToPixel(S),value:O,text:s(O,W,"xAxis")})}return g(this.createTicks)?this.createTicks({range:this.getRange(),bounding:this.getBounding(),defaultTicks:B}):B},e.prototype.getAutoSize=function(){var t=this.getParent().getChart().getStyles(),e=t.xAxis,i=e.size;if("auto"!==i)return i;var r=t.crosshair,n=0;e.show&&(e.axisLine.show&&(n+=e.axisLine.size),e.tickLine.show&&(n+=e.tickLine.length),e.tickText.show&&(n+=e.tickText.marginStart+e.tickText.marginEnd+e.tickText.size));var o=0;return r.show&&r.vertical.show&&r.vertical.text.show&&(o+=r.vertical.text.paddingTop+r.vertical.text.paddingBottom+2*r.vertical.text.borderSize+r.vertical.text.size),Math.max(n,o)},e.prototype.getBounding=function(){return this.getParent().getMainWidget().getBounding()},e.prototype.convertTimestampFromPixel=function(t){var e=this.getParent().getChart().getChartStore(),i=e.coordinateToDataIndex(t);return e.dataIndexToTimestamp(i)},e.prototype.convertTimestampToPixel=function(t){var e=this.getParent().getChart().getChartStore(),i=e.timestampToDataIndex(t);return e.dataIndexToCoordinate(i)},e.prototype.convertFromPixel=function(t){return this.getParent().getChart().getChartStore().coordinateToDataIndex(t)},e.prototype.convertToPixel=function(t){return this.getParent().getChart().getChartStore().dataIndexToCoordinate(t)},e.extend=function(t){var r=function(e){function r(i){return e.call(this,i,t)||this}return i(r,e),r}(e);return r},e}(J),Li={normal:Fi.extend({name:"normal"})};var Ri=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.compare=function(t){return y(t.timestamp)},e.prototype.getDirectionStyles=function(t){return t.vertical},e.prototype.getText=function(t,e){var i,r,n=t.timestamp;return e.getInnerFormatter().formatDate(n,Ve[null!==(r=null===(i=e.getPeriod())||void 0===i?void 0:i.type)&&void 0!==r?r:"day"],"crosshair")},e.prototype.getTextAttrs=function(t,e,i,r,n,o){var a=i.realX,s=0,l="center";return a-e/2-o.paddingLeft<0?(s=0,l="left"):a+e/2+o.paddingRight>r.width?(s=r.width,l="right"):s=a,{x:s,y:0,text:t,align:l,baseline:"top"}},e}(pi),Oi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.coordinateToPointTimestampDataIndexFlag=function(){return!0},e.prototype.coordinateToPointValueFlag=function(){return!1},e.prototype.getCompleteOverlays=function(){return this.getWidget().getPane().getChart().getChartStore().getOverlaysByPaneId()},e.prototype.getProgressOverlay=function(){var t,e;return null!==(e=null===(t=this.getWidget().getPane().getChart().getChartStore().getProgressOverlayInfo())||void 0===t?void 0:t.overlay)&&void 0!==e?e:null},e.prototype.getDefaultFigures=function(t,e){var i,r=[],n=this.getWidget(),o=n.getPane().getChart().getChartStore(),a=o.getClickOverlayInfo();if(t.needDefaultXAxisFigure&&t.id===(null===(i=a.overlay)||void 0===i?void 0:i.id)){var s=Number.MAX_SAFE_INTEGER,l=Number.MIN_SAFE_INTEGER;e.forEach(function(e,i){s=Math.min(s,e.x),l=Math.max(l,e.x);var n=t.points[i];if(f(n.timestamp)){var a=o.getInnerFormatter().formatDate(n.timestamp,"YYYY-MM-DD HH:mm","crosshair");r.push({type:"text",attrs:{x:e.x,y:0,text:a,align:"center"},ignoreEvent:!0})}}),e.length>1&&r.unshift({type:"rect",attrs:{x:s,y:0,width:l-s,height:n.getBounding().height},ignoreEvent:!0})}return r},e.prototype.getFigures=function(t,e){var i,r,n=this.getWidget(),o=n.getPane(),a=o.getChart(),s=o.getYAxisComponentById(),l=a.getXAxisPane().getXAxisComponent(),u=n.getBounding();return null!==(r=null===(i=t.createXAxisFigures)||void 0===i?void 0:i.call(t,{chart:a,overlay:t,coordinates:e,bounding:u,xAxis:l,yAxis:s}))&&void 0!==r?r:[]},e}(vi),Yi=function(t){function e(){return null!==t&&t.apply(this,arguments)||this}return i(e,t),e.prototype.getAxis=function(){return this.getWidget().getPane().getXAxisComponent()},e.prototype.getAxisStyles=function(t){return t.xAxis},e.prototype.createAxisLine=function(t){return{coordinates:[{x:0,y:0},{x:t.width,y:0}]}},e.prototype.createTickLines=function(t,e,i){var r=i.tickLine,n=i.axisLine.size;return t.map(function(t){return{coordinates:[{x:t.coord,y:0},{x:t.coord,y:n+r.length}]}})},e.prototype.createTickTexts=function(t,e,i){var r=i.tickText,n=i.axisLine.size,o=i.tickLine.length;return t.map(function(t){return{x:t.coord,y:n+o+r.marginStart,text:t.text,align:"center",baseline:"top"}})},e}(fi),Wi=function(t){function e(e,i){var r=t.call(this,e,i)||this;return r._xAxisView=new Yi(r),r._overlayXAxisView=new Oi(r),r._crosshairVerticalLabelView=new Ri(r),r.setCursor("ew-resize"),r.addChild(r._overlayXAxisView),r}return i(e,t),e.prototype.getName=function(){return Tt},e.prototype.updateMain=function(t){this._xAxisView.draw(t)},e.prototype.updateOverlay=function(t){this._overlayXAxisView.draw(t),this._crosshairVerticalLabelView.draw(t)},e}(ni),zi=function(t){function e(e,i){var r=t.call(this,e,i)||this;return r.overrideXAxis({name:"normal",scrollZoomEnabled:!0}),r}return i(e,t),e.prototype.setOptions=function(e){return t.prototype.setOptions.call(this,e)},e.prototype.overrideXAxis=function(t){var e=t.name;return(!y(this._xAxis)||y(e)&&this._xAxis.name!==e)&&(this._xAxis=this.createXAxisComponent(null!=e?e:"normal")),this._xAxis.override(t),this.setAxisCursor(this._xAxis.scrollZoomEnabled),this},e.prototype.getXAxisComponent=function(){return this._xAxis},e.prototype.createXAxisComponent=function(t){var e=function(t){var e;return null!==(e=Li[t])&&void 0!==e?e:Li.normal}(t);return new e(this)},e.prototype.createMainWidget=function(t){return new Wi(t,this)},e}(xi),Vi=function(){function t(){this._callbacks=[]}return t.prototype.subscribe=function(t){this._callbacks.indexOf(t)<0&&this._callbacks.push(t)},t.prototype.unsubscribe=function(t){if(g(t)){var e=this._callbacks.indexOf(t);e>-1&&this._callbacks.splice(e,1)}else this._callbacks=[]},t.prototype.execute=function(t){this._callbacks.forEach(function(e){e(t)})},t.prototype.isEmpty=function(){return 0===this._callbacks.length},t}(),Ni={RED:"#F92855",GREEN:"#2DC08E",WHITE:"#FFFFFF",GREY:"#76808F",BLUE:"#1677FF"};function Hi(){return{show:!0,size:"auto",axisLine:{show:!0,color:"#DDDDDD",size:1},tickText:{show:!0,color:Ni.GREY,size:12,family:"Helvetica Neue",weight:"normal",marginStart:4,marginEnd:6},tickLine:{show:!0,size:1,length:3,color:"#DDDDDD"}}}var Xi=function(){function t(t){this._holdingTasks=null,this._running=!1,this._callback=t}return t.prototype.add=function(t){this._running?y(this._holdingTasks)?this._holdingTasks=r(r({},this._holdingTasks),t):this._holdingTasks=t:this._runTask(t)},t.prototype._runTask=function(t){return o(this,void 0,void 0,function(){var e,i;return a(this,function(r){switch(r.label){case 0:this._running=!0,r.label=1;case 1:return r.trys.push([1,,3,4]),[4,Promise.all(Object.values(t))];case 2:return r.sent(),[3,4];case 3:return this._running=!1,null===(i=this._callback)||void 0===i||i.call(this),y(this._holdingTasks)&&(e=this._holdingTasks,this._runTask(e),this._holdingTasks=null),[7];case 4:return[2]}})})},t.prototype.clear=function(){this._holdingTasks=null},t}();var Ui={name:"fibonacciLine",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e,i,r,n=t.chart,o=t.coordinates,a=t.bounding,s=t.overlay,l=t.yAxis,u=s.points;if(o.length>0){var c=0;if(null===(e=null==l?void 0:l.isInCandle())||void 0===e||e)c=null!==(r=null===(i=n.getSymbol())||void 0===i?void 0:i.pricePrecision)&&void 0!==r?r:Y;else n.getIndicators({paneId:s.paneId}).forEach(function(t){c=Math.max(c,t.precision)});var h=[],d=[],p=a.width;if(o.length>1&&f(u[0].value)&&f(u[1].value)){var g=o[0].y-o[1].y,v=u[0].value-u[1].value;[1,.786,.618,.5,.382,.236,0].forEach(function(t){var e,i=o[1].y+g*t,r=n.getDecimalFold().format(n.getThousandsSeparator().format(((null!==(e=u[1].value)&&void 0!==e?e:0)+v*t).toFixed(c)));h.push({coordinates:[{x:0,y:i},{x:p,y:i}]}),d.push({x:0,y:i,text:"".concat(r," (").concat((100*t).toFixed(1),"%)"),baseline:"bottom"})})}return[{type:"line",attrs:h},{type:"text",isCheckEvent:!1,attrs:d}]}return[]}},Gi={name:"horizontalRayLine",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=t.bounding,r={x:0,y:e[0].y};return y(e[1])&&e[0].x<e[1].x&&(r.x=i.width),[{type:"line",attrs:{coordinates:[e[0],r]}}]},performEventPressedMove:function(t){var e=t.points,i=t.performPoint;e[0].value=i.value,e[1].value=i.value},performEventMoveForDrawing:function(t){var e=t.currentStep,i=t.points,r=t.performPoint;2===e&&(i[0].value=r.value)}};function Zi(t,e,i){var r=null!=i?i:0,n=[];if(t.length>1)if(t[0].x===t[1].x){var o=e.height;if(n.push({coordinates:[{x:t[0].x,y:0},{x:t[0].x,y:o}]}),t.length>2){n.push({coordinates:[{x:t[2].x,y:0},{x:t[2].x,y:o}]});for(var a=t[0].x-t[2].x,s=0;s<r;s++){var l=a*(s+1);n.push({coordinates:[{x:t[0].x+l,y:0},{x:t[0].x+l,y:o}]})}}}else{var u=e.width,c=oe(t[0],t[1]),h=c[0],d=c[1];if(n.push({coordinates:[{x:0,y:0*h+d},{x:u,y:u*h+d}]}),t.length>2){var p=t[2].y-h*t[2].x;n.push({coordinates:[{x:0,y:0*h+p},{x:u,y:u*h+p}]});for(a=d-p,s=0;s<r;s++){var g=d+a*(s+1);n.push({coordinates:[{x:0,y:0*h+g},{x:u,y:u*h+g}]})}}}return n}var ji={name:"parallelStraightLine",totalStep:4,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){return[{type:"line",attrs:Zi(t.coordinates,t.bounding)}]}},qi={name:"priceChannelLine",totalStep:4,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){return[{type:"line",attrs:Zi(t.coordinates,t.bounding,1)}]}},Ki={name:"priceLine",totalStep:2,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e,i,r,n=t.chart,o=t.coordinates,a=t.bounding,s=t.overlay,l=t.yAxis,u=0;null===(e=null==l?void 0:l.isInCandle())||void 0===e||e?u=null!==(r=null===(i=n.getSymbol())||void 0===i?void 0:i.pricePrecision)&&void 0!==r?r:Y:n.getIndicators({paneId:s.paneId}).forEach(function(t){u=Math.max(u,t.precision)});var c=s.points[0].value,h=void 0===c?0:c;return[{type:"line",attrs:{coordinates:[o[0],{x:a.width,y:o[0].y}]}},{type:"text",ignoreEvent:!0,attrs:{x:o[0].x,y:o[0].y,text:n.getDecimalFold().format(n.getThousandsSeparator().format(h.toFixed(u))),baseline:"bottom"}}]}};function Qi(t,e){if(t.length>1){var i={x:0,y:0};return i=t[0].x===t[1].x&&t[0].y!==t[1].y?t[0].y<t[1].y?{x:t[0].x,y:e.height}:{x:t[0].x,y:0}:t[0].x>t[1].x?{x:0,y:ne(t[0],t[1],{x:0,y:t[0].y})}:{x:e.width,y:ne(t[0],t[1],{x:e.width,y:t[0].y})},{coordinates:[t[0],i]}}return[]}var $i={name:"rayLine",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){return[{type:"line",attrs:Qi(t.coordinates,t.bounding)}]}},Ji={name:"simpleAnnotation",totalStep:2,styles:{line:{style:"dashed"}},createPointFigures:function(t){var e,i=t.overlay,r=t.coordinates,n="";y(i.extendData)&&(n=g(i.extendData)?i.extendData(i):null!==(e=i.extendData)&&void 0!==e?e:"");var o=r[0].x,a=r[0].y-6,s=a-50,l=s-5;return[{type:"line",attrs:{coordinates:[{x:o,y:a},{x:o,y:s}]},ignoreEvent:!0},{type:"polygon",attrs:{coordinates:[{x:o,y:s},{x:o-4,y:l},{x:o+4,y:l}]},ignoreEvent:!0},{type:"text",attrs:{x:o,y:l,text:n,align:"center",baseline:"bottom"},ignoreEvent:!0}]}},tr={name:"simpleTag",totalStep:2,styles:{line:{style:"dashed"}},createPointFigures:function(t){var e=t.bounding,i=t.coordinates;return{type:"line",attrs:{coordinates:[{x:0,y:i[0].y},{x:e.width,y:i[0].y}]},ignoreEvent:!0}},createYAxisFigures:function(t){var e,i,r,n,o=t.chart,a=t.overlay,s=t.coordinates,l=t.bounding,u=t.yAxis,c="left",h=0;null!==(e=null==u?void 0:u.isFromZero())&&void 0!==e&&e?(c="left",h=0):(c="right",h=l.width);var d="";return y(a.extendData)&&(d=g(a.extendData)?a.extendData(a):null!==(i=a.extendData)&&void 0!==i?i:""),!y(d)&&f(a.points[0].value)&&(d=U(a.points[0].value,null!==(n=null===(r=o.getSymbol())||void 0===r?void 0:r.pricePrecision)&&void 0!==n?n:Y)),{type:"text",attrs:{x:h,y:s[0].y,text:d,align:c,baseline:"middle"}}}},er={name:"straightLine",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=t.bounding;return 2===e.length?e[0].x===e[1].x?[{type:"line",attrs:{coordinates:[{x:e[0].x,y:0},{x:e[0].x,y:i.height}]}}]:[{type:"line",attrs:{coordinates:[{x:0,y:ne(e[0],e[1],{x:0,y:e[0].y})},{x:i.width,y:ne(e[0],e[1],{x:i.width,y:e[0].y})}]}}]:[]}},ir={},rr=[Ui,Gi,{name:"horizontalSegment",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=[];return 2===e.length&&i.push({coordinates:e}),[{type:"line",attrs:i}]},performEventPressedMove:function(t){var e=t.points,i=t.performPoint;e[0].value=i.value,e[1].value=i.value},performEventMoveForDrawing:function(t){var e=t.currentStep,i=t.points,r=t.performPoint;2===e&&(i[0].value=r.value)}},{name:"horizontalStraightLine",totalStep:2,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=t.bounding;return[{type:"line",attrs:{coordinates:[{x:0,y:e[0].y},{x:i.width,y:e[0].y}]}}]}},ji,qi,Ki,$i,{name:"segment",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates;return 2===e.length?[{type:"line",attrs:{coordinates:e}}]:[]}},er,{name:"verticalRayLine",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=t.bounding;if(2===e.length){var r={x:e[0].x,y:0};return e[0].y<e[1].y&&(r.y=i.height),[{type:"line",attrs:{coordinates:[e[0],r]}}]}return[]},performEventPressedMove:function(t){var e=t.points,i=t.performPoint;e[0].timestamp=i.timestamp,e[0].dataIndex=i.dataIndex,e[1].timestamp=i.timestamp,e[1].dataIndex=i.dataIndex},performEventMoveForDrawing:function(t){var e=t.currentStep,i=t.points,r=t.performPoint;2===e&&(i[0].timestamp=r.timestamp,i[0].dataIndex=r.dataIndex)}},{name:"verticalSegment",totalStep:3,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates;return 2===e.length?[{type:"line",attrs:{coordinates:e}}]:[]},performEventPressedMove:function(t){var e=t.points,i=t.performPoint;e[0].timestamp=i.timestamp,e[0].dataIndex=i.dataIndex,e[1].timestamp=i.timestamp,e[1].dataIndex=i.dataIndex},performEventMoveForDrawing:function(t){var e=t.currentStep,i=t.points,r=t.performPoint;2===e&&(i[0].timestamp=r.timestamp,i[0].dataIndex=r.dataIndex)}},{name:"verticalStraightLine",totalStep:2,needDefaultPointFigure:!0,needDefaultXAxisFigure:!0,needDefaultYAxisFigure:!0,createPointFigures:function(t){var e=t.coordinates,i=t.bounding;return[{type:"line",attrs:{coordinates:[{x:e[0].x,y:0},{x:e[0].x,y:i.height}]}}]}},Ji,tr,{name:"brush",totalStep:2,drawingMode:"continuous",needDefaultPointFigure:!1,needDefaultXAxisFigure:!1,needDefaultYAxisFigure:!1,createPointFigures:function(t){var e=t.coordinates;return e.length<2?[]:[{type:"line",attrs:{coordinates:e},styles:{smooth:!1,lineCap:"round",lineJoin:"round"}}]}}];function nr(t){var e;return null!==(e=ir[t])&&void 0!==e?e:null}rr.forEach(function(t){ir[t.name]=Je.extend(t)});var or={light:{grid:{horizontal:{color:"#EDEDED"},vertical:{color:"#EDEDED"}},candle:{priceMark:{high:{color:"#76808F"},low:{color:"#76808F"}},tooltip:{rect:{color:"#FEFEFE",borderColor:"#F2F3F5"},title:{color:"#76808F"},legend:{color:"#76808F"}}},indicator:{tooltip:{title:{color:"#76808F"},legend:{color:"#76808F"}}},xAxis:{axisLine:{color:"#DDDDDD"},tickText:{color:"#76808F"},tickLine:{color:"#DDDDDD"}},yAxis:{axisLine:{color:"#DDDDDD"},tickText:{color:"#76808F"},tickLine:{color:"#DDDDDD"}},separator:{color:"#DDDDDD"},crosshair:{horizontal:{line:{color:"#76808F"},text:{borderColor:"#686D76",backgroundColor:"#686D76"}},vertical:{line:{color:"#76808F"},text:{borderColor:"#686D76",backgroundColor:"#686D76"}}}},dark:{grid:{horizontal:{color:"#292929"},vertical:{color:"#292929"}},candle:{priceMark:{high:{color:"#929AA5"},low:{color:"#929AA5"}},tooltip:{rect:{color:"rgba(10, 10, 10, .6)",borderColor:"rgba(10, 10, 10, .6)"},title:{color:"#929AA5"},legend:{color:"#929AA5"}}},indicator:{tooltip:{title:{color:"#929AA5"},legend:{color:"#929AA5"}}},xAxis:{axisLine:{color:"#333333"},tickText:{color:"#929AA5"},tickLine:{color:"#333333"}},yAxis:{axisLine:{color:"#333333"},tickText:{color:"#929AA5"},tickLine:{color:"#333333"}},separator:{color:"#333333"},crosshair:{horizontal:{line:{color:"#929AA5"},text:{borderColor:"#373a40",backgroundColor:"#373a40"}},vertical:{line:{color:"#929AA5"},text:{borderColor:"#373a40",backgroundColor:"#373a40"}}}}};function ar(t){var e;return null!==(e=or[t])&&void 0!==e?e:null}var sr=function(){function t(t,e){var i,n,o,a,s,l=this;this._styles={grid:{show:!0,horizontal:{show:!0,size:1,color:"#EDEDED",style:"dashed",dashedValue:[2,2]},vertical:{show:!0,size:1,color:"#EDEDED",style:"dashed",dashedValue:[2,2]}},candle:(s={show:!0,color:Ni.GREY,textOffset:5,textSize:10,textFamily:"Helvetica Neue",textWeight:"normal"},{type:"candle_solid",bar:{compareRule:"current_open",upColor:Ni.GREEN,downColor:Ni.RED,noChangeColor:Ni.GREY,upBorderColor:Ni.GREEN,downBorderColor:Ni.RED,noChangeBorderColor:Ni.GREY,upWickColor:Ni.GREEN,downWickColor:Ni.RED,noChangeWickColor:Ni.GREY},area:{lineSize:2,lineColor:Ni.BLUE,smooth:!1,value:"close",backgroundColor:[{offset:0,color:de(Ni.BLUE,.01)},{offset:1,color:de(Ni.BLUE,.2)}],point:{show:!0,color:Ni.BLUE,radius:4,rippleColor:de(Ni.BLUE,.3),rippleRadius:8,animation:!0,animationDuration:1e3}},priceMark:{show:!0,high:r({},s),low:r({},s),last:{show:!0,compareRule:"current_open",upColor:Ni.GREEN,downColor:Ni.RED,noChangeColor:Ni.GREY,line:{show:!0,style:"dashed",dashedValue:[4,4],size:1,color:null},text:{show:!0,style:"fill",size:12,paddingLeft:4,paddingTop:4,paddingRight:4,paddingBottom:4,borderColor:"transparent",borderStyle:"solid",borderSize:0,borderDashedValue:[2,2],color:Ni.WHITE,family:"Helvetica Neue",weight:"normal",borderRadius:2,backgroundColor:null},extendTexts:[]}},tooltip:{offsetLeft:4,offsetTop:6,offsetRight:4,offsetBottom:6,showRule:"always",showType:"standard",rect:{position:"fixed",paddingLeft:4,paddingRight:4,paddingTop:4,paddingBottom:4,offsetLeft:4,offsetTop:4,offsetRight:4,offsetBottom:4,borderRadius:4,borderSize:1,borderColor:"#F2F3F5",color:"#FEFEFE"},title:{show:!0,size:14,family:"Helvetica Neue",weight:"normal",color:Ni.GREY,marginLeft:8,marginTop:4,marginRight:8,marginBottom:4,template:"{ticker} · {period}"},legend:{size:12,family:"Helvetica Neue",weight:"normal",color:Ni.GREY,marginLeft:8,marginTop:4,marginRight:8,marginBottom:4,defaultValue:"n/a",template:[{title:"time",value:"{time}"},{title:"open",value:"{open}"},{title:"high",value:"{high}"},{title:"low",value:"{low}"},{title:"close",value:"{close}"},{title:"volume",value:"{volume}"}]},features:[]}}),indicator:(o=de(Ni.GREEN,.7),a=de(Ni.RED,.7),{ohlc:{compareRule:"current_open",upColor:o,downColor:a,noChangeColor:Ni.GREY},bars:[{style:"fill",borderStyle:"solid",borderSize:1,borderDashedValue:[2,2],upColor:o,downColor:a,noChangeColor:Ni.GREY}],lines:["#FF9600","#935EBD",Ni.BLUE,"#E11D74","#01C5C4"].map(function(t){return{style:"solid",smooth:!1,size:1,dashedValue:[2,2],color:t}}),circles:[{style:"fill",borderStyle:"solid",borderSize:1,borderDashedValue:[2,2],upColor:o,downColor:a,noChangeColor:Ni.GREY}],texts:[{paddingLeft:0,paddingTop:0,paddingRight:0,paddingBottom:0,style:"fill",size:12,color:Ni.BLUE,family:"Helvetica Neue",weight:"normal",borderStyle:"solid",borderDashedValue:[2,2],borderSize:0,borderColor:"transparent",borderRadius:0,backgroundColor:"transparent"}],lastValueMark:{show:!1,text:{show:!1,style:"fill",color:Ni.WHITE,size:12,family:"Helvetica Neue",weight:"normal",borderStyle:"solid",borderColor:"transparent",borderSize:0,borderDashedValue:[2,2],paddingLeft:4,paddingTop:4,paddingRight:4,paddingBottom:4,borderRadius:2}},tooltip:{offsetLeft:4,offsetTop:6,offsetRight:4,offsetBottom:6,showRule:"always",showType:"standard",title:{show:!0,showName:!0,showParams:!0,size:12,family:"Helvetica Neue",weight:"normal",color:Ni.GREY,marginLeft:8,marginTop:4,marginRight:8,marginBottom:4},legend:{size:12,family:"Helvetica Neue",weight:"normal",color:Ni.GREY,marginLeft:8,marginTop:4,marginRight:8,marginBottom:4,defaultValue:"n/a"},features:[]}}),xAxis:Hi(),yAxis:Hi(),separator:{size:1,color:"#DDDDDD",fill:!0,activeBackgroundColor:de(Ni.BLUE,.08)},crosshair:{show:!0,horizontal:{show:!0,line:{show:!0,style:"dashed",dashedValue:[4,2],size:1,color:Ni.GREY},text:{show:!0,style:"fill",color:Ni.WHITE,size:12,family:"Helvetica Neue",weight:"normal",borderStyle:"solid",borderDashedValue:[2,2],borderSize:1,borderColor:Ni.GREY,borderRadius:2,paddingLeft:4,paddingRight:4,paddingTop:4,paddingBottom:4,backgroundColor:Ni.GREY},features:[]},vertical:{show:!0,line:{show:!0,style:"dashed",dashedValue:[4,2],size:1,color:Ni.GREY},text:{show:!0,style:"fill",color:Ni.WHITE,size:12,family:"Helvetica Neue",weight:"normal",borderStyle:"solid",borderDashedValue:[2,2],borderSize:1,borderColor:Ni.GREY,borderRadius:2,paddingLeft:4,paddingRight:4,paddingTop:4,paddingBottom:4,backgroundColor:Ni.GREY}}},overlay:(i=de(Ni.BLUE,.35),n=de(Ni.BLUE,.25),{point:{color:Ni.BLUE,borderColor:i,borderSize:1,radius:5,activeColor:Ni.BLUE,activeBorderColor:i,activeBorderSize:3,activeRadius:5},line:{style:"solid",smooth:!1,color:Ni.BLUE,size:1,dashedValue:[2,2]},rect:{style:"fill",color:n,borderColor:Ni.BLUE,borderSize:1,borderRadius:0,borderStyle:"solid",borderDashedValue:[2,2]},polygon:{style:"fill",color:Ni.BLUE,borderColor:Ni.BLUE,borderSize:1,borderStyle:"solid",borderDashedValue:[2,2]},circle:{style:"fill",color:n,borderColor:Ni.BLUE,borderSize:1,borderStyle:"solid",borderDashedValue:[2,2]},arc:{style:"solid",color:Ni.BLUE,size:1,dashedValue:[2,2]},text:{style:"fill",color:Ni.WHITE,size:12,family:"Helvetica Neue",weight:"normal",borderStyle:"solid",borderDashedValue:[2,2],borderSize:1,borderRadius:2,borderColor:Ni.BLUE,paddingLeft:4,paddingRight:4,paddingTop:4,paddingBottom:4,backgroundColor:Ni.BLUE}})},this._formatter={formatDate:function(t){return X(t.dateTimeFormat,t.timestamp,t.template)},formatBigNumber:G,formatExtendText:function(t){return""}},this._innerFormatter={formatDate:function(t,e,i){return l._formatter.formatDate({dateTimeFormat:l._dateTimeFormat,timestamp:t,template:e,type:i})},formatBigNumber:function(t){return l._formatter.formatBigNumber(t)},formatExtendText:function(t){return l._formatter.formatExtendText(t)}},this._locale="en-US",this._thousandsSeparator={sign:",",format:function(t){return Z(t,l._thousandsSeparator.sign)}},this._decimalFold={threshold:3,format:function(t){return j(t,l._decimalFold.threshold)}},this._hotKey={enabled:!0,exclude:[]},this._symbol=null,this._period=null,this._dataList=[],this._dataLoader=null,this._loading=!1,this._dataLoadMore={forward:!1,backward:!1},this._zoomEnabled=!0,this._zoomAnchor={main:"cursor",xAxis:"cursor"},this._scrollEnabled=!0,this._totalBarSpace=0,this._barSpace=10,this._offsetRightDistance=80,this._startLastBarRightSideDiffBarCount=0,this._scrollLimitRole="bar_count",this._minVisibleBarCount={left:2,right:2},this._maxOffsetDistance={left:50,right:50},this._visibleRange={from:0,to:0,realFrom:0,realTo:0},this._visibleRangeDataList=[],this._visibleRangeHighLowPrice=[{x:0,price:Number.MIN_SAFE_INTEGER},{x:0,price:Number.MAX_SAFE_INTEGER}],this._crosshair={},this._actions=new Map,this._indicators=new Map,this._pendingCalcIndicators=new Map,this._calcFlushScheduled=!1,this._overlays=new Map,this._progressOverlayInfo=null,this._lastPriceMarkExtendTextUpdateTimers=[],this._pressedOverlayInfo={paneId:"",overlay:null,figureType:"none",figureIndex:-1,figure:null},this._hoverOverlayInfo={paneId:"",overlay:null,figureType:"none",figureIndex:-1,figure:null},this._clickOverlayInfo={paneId:"",overlay:null,figureType:"none",figureIndex:-1,figure:null},this._layoutOptions={barSpaceLimit:{min:1,max:50},pane:{minHeight:30,dragEnabled:!0,order:0,height:100,state:"normal"},yAxis:{reverse:!1,inside:!1,position:"right",scrollZoomEnabled:!0,needWidget:!0,gap:{top:.2,bottom:.1}}},this._chart=t;var u=null!=e?e:{},h=u.styles,d=u.locale,p=u.timezone,g=u.formatter,v=u.thousandsSeparator,f=u.decimalFold,m=u.zoomAnchor,x=u.hotkey,b=u.layout;y(b)&&c(this._layoutOptions,b),this._calcOptimalBarSpace(),this._lastBarRightSideDiffBarCount=this._offsetRightDistance/this._barSpace,y(h)&&this.setStyles(h),_(d)&&this.setLocale(d),this.setTimezone(null!=p?p:""),y(g)&&this.setFormatter(g),y(v)&&this.setThousandsSeparator(v),y(f)&&this.setDecimalFold(f),y(m)&&this.setZoomAnchor(m),y(x)&&this.setHotkey(x),this._taskScheduler=new Xi(function(){l._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0})})}return t.prototype.setStyles=function(t){var e,i,r,n,o,a,s=this,l=null;if(l=_(t)?ar(t):t,c(this._styles,l),p(null===(r=null===(i=null===(e=null==l?void 0:l.candle)||void 0===e?void 0:e.tooltip)||void 0===i?void 0:i.legend)||void 0===r?void 0:r.template)&&(this._styles.candle.tooltip.legend.template=l.candle.tooltip.legend.template),y(null===(a=null===(o=null===(n=null==l?void 0:l.candle)||void 0===n?void 0:n.priceMark)||void 0===o?void 0:o.last)||void 0===a?void 0:a.extendTexts)){this._clearLastPriceMarkExtendTextUpdateTimer();var u=[];this._styles.candle.priceMark.last.extendTexts.forEach(function(t){var e=t.updateInterval;if(t.show&&e>0&&!u.includes(e)){u.push(e);var i=setInterval(function(){s._chart.updatePane(0,K)},e);s._lastPriceMarkExtendTextUpdateTimers.push(i)}})}},t.prototype.getStyles=function(){return this._styles},t.prototype.setLayoutOptions=function(t){c(this._layoutOptions,t)},t.prototype.setFormatter=function(t){c(this._formatter,t)},t.prototype.getFormatter=function(){return this._formatter},t.prototype.getInnerFormatter=function(){return this._innerFormatter},t.prototype.setLocale=function(t){He().includes(t)?this._locale=t:this._locale="en-US"},t.prototype.getLocale=function(){return this._locale},t.prototype.setTimezone=function(t){if(!y(this._dateTimeFormat)||this.getTimezone()!==t){var e={hour12:!1,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"};t.length>0&&(e.timeZone=t);var i=null;try{i=new Intl.DateTimeFormat("en",e)}catch(t){}null!==i&&(this._dateTimeFormat=i)}},t.prototype.getTimezone=function(){return this._dateTimeFormat.resolvedOptions().timeZone},t.prototype.getDateTimeFormat=function(){return this._dateTimeFormat},t.prototype.setThousandsSeparator=function(t){c(this._thousandsSeparator,t)},t.prototype.getThousandsSeparator=function(){return this._thousandsSeparator},t.prototype.setDecimalFold=function(t){c(this._decimalFold,t)},t.prototype.getDecimalFold=function(){return this._decimalFold},t.prototype.setHotkey=function(t){c(this._hotKey,t)},t.prototype.getHotkey=function(){return this._hotKey},t.prototype.getHotKey=function(){return this._hotKey},t.prototype.setSymbol=function(t){var e=this;this.resetData(function(){e._symbol=r(r({pricePrecision:Y,volumePrecision:W},e._symbol),t),e._synchronizeIndicatorSeriesPrecision()})},t.prototype.getSymbol=function(){return this._symbol},t.prototype.setPeriod=function(t){var e=this;this.resetData(function(){e._period=t})},t.prototype.getPeriod=function(){return this._period},t.prototype.getDataList=function(){return this._dataList},t.prototype.getVisibleRangeDataList=function(){return this._visibleRangeDataList},t.prototype.getVisibleRangeHighLowPrice=function(){return this._visibleRangeHighLowPrice},t.prototype._addData=function(t,e,i){var r,n,o=!1,a=!1;if(p(t)){var s={backward:!1,forward:!1};switch(m(i)?(s.backward=i,s.forward=i):(s.backward=null!==(r=null==i?void 0:i.backward)&&void 0!==r&&r,s.forward=null!==(n=null==i?void 0:i.forward)&&void 0!==n&&n),e){case"init":this._clearData(),this._dataList=t,this._dataLoadMore.backward=s.backward,this._dataLoadMore.forward=s.forward,this.setOffsetRightDistance(this._offsetRightDistance),a=!0;break;case"backward":this._dataList=this._dataList.concat(t),this._dataLoadMore.backward=s.backward,this._lastBarRightSideDiffBarCount-=t.length,this._startLastBarRightSideDiffBarCount-=t.length,a=t.length>0;break;case"forward":this._dataList=t.concat(this._dataList),this._dataLoadMore.forward=s.forward,a=t.length>0}o=!0}else{var l=this._dataList.length,u=t.timestamp,c=N(this._dataList[l-1],"timestamp",0);if(u>c){this._dataList.push(t);var h=this.getLastBarRightSideDiffBarCount();h<0&&this.setLastBarRightSideDiffBarCount(--h),o=!0,a=!0}else u===c&&(this._dataList[l-1]=t,o=!0,a=!0)}if(o&&a){this._adjustVisibleRange(),this.setCrosshair(this._crosshair,{notInvalidate:!0});var d=this.getIndicatorsByFilter({});d.length>0?this._calcIndicator(d):this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0})}},t.prototype.setDataLoader=function(t){var e=this;this.resetData(function(){e._dataLoader=t})},t.prototype._calcOptimalBarSpace=function(){var t=1-.2*Math.atan(Math.max(4,this._barSpace)-4)/(.5*Math.PI),e=Math.min(Math.floor(this._barSpace*t),Math.floor(this._barSpace));e%2==0&&e+2>=this._barSpace&&--e,this._gapBarSpace=Math.max(1,e)},t.prototype._adjustVisibleRange=function(){var t,e,i=this._dataList.length,r=this._totalBarSpace/this._barSpace,n=0,o=0;"distance"===this._scrollLimitRole?(n=(this._totalBarSpace-this._maxOffsetDistance.right)/this._barSpace,o=(this._totalBarSpace-this._maxOffsetDistance.left)/this._barSpace):(n=this._minVisibleBarCount.left,o=this._minVisibleBarCount.right),n=Math.max(0,n),o=Math.max(0,o);var a=r-Math.min(n,i);this._lastBarRightSideDiffBarCount>a&&(this._lastBarRightSideDiffBarCount=a);var s=-i+Math.min(o,i);this._lastBarRightSideDiffBarCount<s&&(this._lastBarRightSideDiffBarCount=s);var l=Math.round(this._lastBarRightSideDiffBarCount+i+.5),u=l;l>i&&(l=i);var c=Math.round(l-r)-1;c<0&&(c=0);var h=this._lastBarRightSideDiffBarCount>0?Math.round(i+this._lastBarRightSideDiffBarCount-r)-1:c,d=this._visibleRange;d.from===c&&d.to===l&&d.realFrom===h&&d.realTo===u||(this._visibleRange={from:c,to:l,realFrom:h,realTo:u},this.executeAction("onVisibleRangeChange",this._visibleRange)),this._visibleRangeDataList=[],this._visibleRangeHighLowPrice=[{x:0,price:Number.MIN_SAFE_INTEGER},{x:0,price:Number.MAX_SAFE_INTEGER}];for(var p=h;p<u;p++){var g=this._dataList[p],v=this.dataIndexToCoordinate(p);this._visibleRangeDataList.push({dataIndex:p,x:v,data:{prev:null!==(t=this._dataList[p-1])&&void 0!==t?t:g,current:g,next:null!==(e=this._dataList[p+1])&&void 0!==e?e:g}}),y(g)&&(this._visibleRangeHighLowPrice[0].price<g.high&&(this._visibleRangeHighLowPrice[0].price=g.high,this._visibleRangeHighLowPrice[0].x=v),this._visibleRangeHighLowPrice[1].price>g.low&&(this._visibleRangeHighLowPrice[1].price=g.low,this._visibleRangeHighLowPrice[1].x=v))}0===c&&this._dataLoadMore.forward?this._processDataLoad("forward"):l===i&&this._dataLoadMore.backward&&this._processDataLoad("backward")},t.prototype._processDataLoad=function(t){var e,i,r,n,o=this;if(!this._loading&&y(this._dataLoader)&&y(this._symbol)&&y(this._period)){this._loading=!0;var a={type:t,symbol:this._symbol,period:this._period,timestamp:null,callback:function(e,i){var r,n;o._loading=!1,o._addData(e,t,i),"init"===t&&(null===(n=null===(r=o._dataLoader)||void 0===r?void 0:r.subscribeBar)||void 0===n||n.call(r,{symbol:o._symbol,period:o._period,callback:function(t){o._addData(t,"update")}}))}};switch(t){case"backward":a.timestamp=null!==(i=null===(e=this._dataList[this._dataList.length-1])||void 0===e?void 0:e.timestamp)&&void 0!==i?i:null;break;case"forward":a.timestamp=null!==(n=null===(r=this._dataList[0])||void 0===r?void 0:r.timestamp)&&void 0!==n?n:null}this._dataLoader.getBars(a)}},t.prototype._processDataUnsubscribe=function(){var t,e;y(this._dataLoader)&&y(this._symbol)&&y(this._period)&&(null===(e=(t=this._dataLoader).unsubscribeBar)||void 0===e||e.call(t,{symbol:this._symbol,period:this._period}))},t.prototype.resetData=function(t){this._processDataUnsubscribe(),null==t||t(),this._loading=!1,this._processDataLoad("init")},t.prototype.getBarSpace=function(){return{bar:this._barSpace,halfBar:this._barSpace/2,gapBar:this._gapBarSpace,halfGapBar:Math.floor(this._gapBarSpace/2)}},t.prototype.setBarSpace=function(t,e){t<this._layoutOptions.barSpaceLimit.min||t>this._layoutOptions.barSpaceLimit.max||this._barSpace===t||(this._barSpace=t,this._calcOptimalBarSpace(),null==e||e(),this._adjustVisibleRange(),this.setCrosshair(this._crosshair,{notInvalidate:!0}),this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0}))},t.prototype.getLayoutOptions=function(){return this._layoutOptions},t.prototype.setTotalBarSpace=function(t){this._totalBarSpace!==t&&(this._totalBarSpace=t,this._adjustVisibleRange(),this.setCrosshair(this._crosshair,{notInvalidate:!0}))},t.prototype.setOffsetRightDistance=function(t,e){return this._offsetRightDistance="distance"===this._scrollLimitRole?Math.min(this._maxOffsetDistance.right,t):t,this._lastBarRightSideDiffBarCount=this._offsetRightDistance/this._barSpace,null!=e&&e&&(this._adjustVisibleRange(),this.setCrosshair(this._crosshair,{notInvalidate:!0}),this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0})),this},t.prototype.getInitialOffsetRightDistance=function(){return this._offsetRightDistance},t.prototype.getOffsetRightDistance=function(){return Math.max(0,this._lastBarRightSideDiffBarCount*this._barSpace)},t.prototype.getLastBarRightSideDiffBarCount=function(){return this._lastBarRightSideDiffBarCount},t.prototype.setLastBarRightSideDiffBarCount=function(t){this._lastBarRightSideDiffBarCount=t},t.prototype.setMaxOffsetLeftDistance=function(t){this._scrollLimitRole="distance",this._maxOffsetDistance.left=t},t.prototype.setMaxOffsetRightDistance=function(t){this._scrollLimitRole="distance",this._maxOffsetDistance.right=t},t.prototype.setLeftMinVisibleBarCount=function(t){this._scrollLimitRole="bar_count",this._minVisibleBarCount.left=t},t.prototype.setRightMinVisibleBarCount=function(t){this._scrollLimitRole="bar_count",this._minVisibleBarCount.right=t},t.prototype.getVisibleRange=function(){return this._visibleRange},t.prototype.startScroll=function(){this._startLastBarRightSideDiffBarCount=this._lastBarRightSideDiffBarCount},t.prototype.scroll=function(t){if(this._scrollEnabled){var e=t/this._barSpace,i=this._lastBarRightSideDiffBarCount*this._barSpace;this._lastBarRightSideDiffBarCount=this._startLastBarRightSideDiffBarCount-e,this._adjustVisibleRange(),this.setCrosshair(this._crosshair,{notInvalidate:!0}),this._chart.layout({measureWidth:!0,update:!0,buildYAxisTick:!0});var r=Math.round(i-this._lastBarRightSideDiffBarCount*this._barSpace);0!==r&&this.executeAction("onScroll",{distance:r})}},t.prototype.getDataByDataIndex=function(t){var e;return null!==(e=this._dataList[t])&&void 0!==e?e:null},t.prototype.coordinateToFloatIndex=function(t){var e=this._dataList.length,i=(this._totalBarSpace-t)/this._barSpace,r=e+this._lastBarRightSideDiffBarCount-i;return Math.round(1e6*r)/1e6},t.prototype.dataIndexToTimestamp=function(t){var e=this._dataList.length;if(0===e)return null;var i=this.getDataByDataIndex(t);if(y(i))return i.timestamp;if(y(this._period)){var r=e-1,n=null,o=0;if(t>r?(n=this._dataList[r].timestamp,o=t-r):t<0&&(n=this._dataList[0].timestamp,o=t),f(n)){var a=this._period,s=a.type,l=a.span;switch(s){case"second":return n+1e3*l*o;case"minute":return n+60*l*1e3*o;case"hour":return n+60*l*60*1e3*o;case"day":return n+24*l*60*60*1e3*o;case"week":return n+7*l*24*60*60*1e3*o;case"month":var u=(h=new Date(n)).getDate();h.setDate(1),h.setMonth(h.getMonth()+l*o);var c=new Date(h.getFullYear(),h.getMonth()+1,0).getDate();return h.setDate(Math.min(u,c)),h.getTime();case"year":var h;return(h=new Date(n)).setFullYear(h.getFullYear()+l*o),h.getTime()}}}return null},t.prototype.timestampToDataIndex=function(t){var e=this._dataList.length;if(0===e)return 0;if(y(this._period)){var i=null,r=0,n=e-1,o=this._dataList[n].timestamp;t>o&&(i=o,r=n);var a=this._dataList[0].timestamp;if(t<a&&(i=a,r=0),f(i)){var s=this._period,l=s.type,u=s.span;switch(l){case"second":return r+Math.floor((t-i)/(1e3*u));case"minute":return r+Math.floor((t-i)/(60*u*1e3));case"hour":return r+Math.floor((t-i)/(60*u*60*1e3));case"day":return r+Math.floor((t-i)/(24*u*60*60*1e3));case"week":return r+Math.floor((t-i)/(7*u*24*60*60*1e3));case"month":var c=new Date(i),h=new Date(t),d=c.getFullYear(),p=h.getFullYear(),g=c.getMonth(),v=h.getMonth();return r+Math.floor((12*(p-d)+(v-g))/u);case"year":d=new Date(i).getFullYear(),p=new Date(t).getFullYear();return r+Math.floor((p-d)/u)}}}return B(this._dataList,"timestamp",t)},t.prototype.dataIndexToCoordinate=function(t){var e=this._dataList.length+this._lastBarRightSideDiffBarCount-t;return Math.floor(this._totalBarSpace-(e-.5)*this._barSpace+.5)},t.prototype.coordinateToDataIndex=function(t){return Math.ceil(this.coordinateToFloatIndex(t))-1},t.prototype.floatIndexToTimestamp=function(t){var e=this._dataList.length;if(0===e)return null;var i=e-1;if(t>i&&e>=2){var r=this._dataList[i].timestamp;if((o=r-this._dataList[i-1].timestamp)>0){var n=t-i;return Math.round(r+n*o)}}if(t<0&&e>=2){var o,a=this._dataList[0].timestamp;if((o=this._dataList[1].timestamp-a)>0)return Math.round(a+t*o)}var s=Math.floor(t),l=t-s,u=this.dataIndexToTimestamp(s);if(0===l||!f(u))return u;var c=this.dataIndexToTimestamp(s+1);return f(c)?Math.round(u+(c-u)*l):u},t.prototype.timestampToFloatIndex=function(t){var e=this._dataList.length;if(0===e)return 0;var i,r=this._dataList[0].timestamp,n=this._dataList[e-1].timestamp;if(t>n&&e>=2&&(i=n-this._dataList[e-2].timestamp)>0)return e-1+(t-n)/i;if(t<r&&e>=2&&(i=this._dataList[1].timestamp-r)>0)return-((r-t)/i);for(var o=0,a=e-1,s=0;o<=a;){var l=Math.floor((o+a)/2);this._dataList[l].timestamp<=t?(s=l,o=l+1):a=l-1}var u=this._dataList[s],c=s+1<e?this._dataList[s+1]:null;if(y(u)&&y(c)){var h=u.timestamp,d=c.timestamp;if(t>=h&&d>h){var p=(t-h)/(d-h);return s+Math.min(p,1)}}return s},t.prototype.zoom=function(t,e,i){var r,n=this;if(this._zoomEnabled){var o=null!=e?e:{x:null!==(r=this._crosshair.x)&&void 0!==r?r:this._totalBarSpace/2};"xAxis"===i?"last_bar"===this._zoomAnchor.xAxis&&(o.x=this.dataIndexToCoordinate(this._dataList.length-1)):"last_bar"===this._zoomAnchor.main&&(o.x=this.dataIndexToCoordinate(this._dataList.length-1));var a=o.x,s=this.coordinateToFloatIndex(a),l=this._barSpace,u=this._barSpace+t*(this._barSpace/10);this.setBarSpace(u,function(){n._lastBarRightSideDiffBarCount+=s-n.coordinateToFloatIndex(a)});var c=this._barSpace/l;1!==c&&this.executeAction("onZoom",{scale:c})}},t.prototype.setZoomEnabled=function(t){this._zoomEnabled=t},t.prototype.isZoomEnabled=function(){return this._zoomEnabled},t.prototype.setZoomAnchor=function(t){_(t)?(this._zoomAnchor.main=t,this._zoomAnchor.xAxis=t):(_(t.main)&&(this._zoomAnchor.main=t.main),_(t.xAxis)&&(this._zoomAnchor.xAxis=t.xAxis))},t.prototype.getZoomAnchor=function(){return r({},this._zoomAnchor)},t.prototype.setScrollEnabled=function(t){this._scrollEnabled=t},t.prototype.isScrollEnabled=function(){return this._scrollEnabled},t.prototype.setCrosshair=function(t,e){var i,n=null!=e?e:{},o=n.notInvalidate,a=n.notExecuteAction,s=n.forceInvalidate,l=null!=t?t:{},u=0,c=0;c=f(l.x)?(u=this.coordinateToDataIndex(l.x))<0?0:u>this._dataList.length-1?this._dataList.length-1:u:u=this._dataList.length-1;var h=this._dataList[c],d=this.dataIndexToCoordinate(u),p=this._crosshair.x,g=this._crosshair.y,v=this._crosshair.paneId;this._crosshair=r(r({},l),{realX:d,kLineData:h,realDataIndex:u,dataIndex:c,timestamp:null!==(i=this.dataIndexToTimestamp(u))&&void 0!==i?i:void 0}),(p!==l.x||g!==l.y||v!==l.paneId||null!=s&&s)&&(y(h)&&(null==a||!a)&&this.hasAction("onCrosshairChange")&&_(this._crosshair.paneId)&&this.executeAction("onCrosshairChange",t),null!=o&&o||this._chart.updatePane(1))},t.prototype.getCrosshair=function(){return this._crosshair},t.prototype.executeAction=function(t,e){var i;null===(i=this._actions.get(t))||void 0===i||i.execute(e)},t.prototype.subscribeAction=function(t,e){var i;this._actions.has(t)||this._actions.set(t,new Vi),null===(i=this._actions.get(t))||void 0===i||i.subscribe(e)},t.prototype.unsubscribeAction=function(t,e){var i=this._actions.get(t);y(i)&&(i.unsubscribe(e),i.isEmpty()&&this._actions.delete(t))},t.prototype.hasAction=function(t){var e=this._actions.get(t);return y(e)&&!e.isEmpty()},t.prototype._sortIndicators=function(t){var e;_(t)?null===(e=this._indicators.get(t))||void 0===e||e.sort(function(t,e){return t.zLevel-e.zLevel}):this._indicators.forEach(function(t){t.sort(function(t,e){return t.zLevel-e.zLevel})})},t.prototype._calcIndicator=function(t){var e=this,i=[];(i=i.concat(t)).length>0&&(i.forEach(function(t){e._pendingCalcIndicators.set(t.id,t)}),this._calcFlushScheduled||(this._calcFlushScheduled=!0,Promise.resolve().then(function(){if(e._calcFlushScheduled=!1,0!==e._pendingCalcIndicators.size){var t={};e._pendingCalcIndicators.forEach(function(i){t[i.id]=i.calcImp(e._dataList)}),e._pendingCalcIndicators.clear(),e._taskScheduler.add(t)}})))},t.prototype.addIndicator=function(t,e){var i=t.name;if(this.getIndicatorsByFilter(t).length>0)return!1;var r=t.paneId,n=this.getIndicatorsByPaneId(r),o=new(Jt(i));return this._synchronizeIndicatorSeriesPrecision(o),o.override(t),e||(this.removeIndicator({paneId:r}),n=[]),n.push(o),this._indicators.set(r,n),this._sortIndicators(r),this._calcIndicator(o),!0},t.prototype.getIndicatorsByPaneId=function(t){var e;return null!==(e=this._indicators.get(t))&&void 0!==e?e:[]},t.prototype.getIndicatorsByFilter=function(t){var e=t.paneId,i=t.name,r=t.id,n=function(t){return y(r)?t.id===r:!y(i)||t.name===i},o=[];return y(e)?o=o.concat(this.getIndicatorsByPaneId(e).filter(n)):this._indicators.forEach(function(t){o=o.concat(t.filter(n))}),o},t.prototype.removeIndicator=function(t){var e=this,i=!1;return this.getIndicatorsByFilter(null!=t?t:{}).forEach(function(t){var r=e.getIndicatorsByPaneId(t.paneId),n=r.findIndex(function(e){return e.id===t.id});n>-1&&(r.splice(n,1),i=!0),0===r.length&&e._indicators.delete(t.paneId)}),i},t.prototype.hasIndicators=function(t){return this._indicators.has(t)},t.prototype._synchronizeIndicatorSeriesPrecision=function(t){if(y(this._symbol)){var e=this._symbol,i=e.pricePrecision,r=void 0===i?Y:i,n=e.volumePrecision,o=void 0===n?W:n,a=function(t){switch(t.series){case"price":t.setSeriesPrecision(r);break;case"volume":t.setSeriesPrecision(o)}};y(t)?a(t):this._indicators.forEach(function(t){t.forEach(function(t){a(t)})})}},t.prototype.overrideIndicator=function(t){var e=this,i=!1,r=!1;return this.getIndicatorsByFilter(t).forEach(function(n){var o=n.paneId;n.override(t);var a=n.paneId;if(o!==a){var s=e.getIndicatorsByPaneId(o),l=s.findIndex(function(t){return t.id===n.id});l>-1&&s.splice(l,1),0===s.length&&e._indicators.delete(o);var u=e.getIndicatorsByPaneId(a);u.some(function(t){return t.id===n.id})||(u.push(n),e._indicators.set(a,u)),r=!0}var c=n.shouldUpdateImp(),h=c.calc,d=c.draw;c.sort&&(r=!0),h?e._calcIndicator(n):d&&(i=!0)}),r&&this._sortIndicators(),i||r},t.prototype.getOverlaysByFilter=function(t){var e,i=t.id,r=t.groupId,n=t.paneId,o=t.name,a=function(t){return y(i)?t.id===i:y(r)?t.groupId===r&&(!y(o)||t.name===o):!y(o)||t.name===o},s=[];y(n)?s=s.concat(this.getOverlaysByPaneId(n).filter(a)):this._overlays.forEach(function(t){s=s.concat(t.filter(a))});var l=null===(e=this._progressOverlayInfo)||void 0===e?void 0:e.overlay;return y(l)&&a(l)&&s.push(l),s},t.prototype.getOverlaysByPaneId=function(t){var e;if(!_(t)){var i=[];return this._overlays.forEach(function(t){i=i.concat(t)}),i}return null!==(e=this._overlays.get(t))&&void 0!==e?e:[]},t.prototype._sortOverlays=function(t){var e;_(t)?null===(e=this._overlays.get(t))||void 0===e||e.sort(function(t,e){return t.zLevel-e.zLevel}):this._overlays.forEach(function(t){t.sort(function(t,e){return t.zLevel-e.zLevel})})},t.prototype.addOverlays=function(t,e){var i=this,r=[],n=t.map(function(t,n){var o,a,l,u,c,h,d,p;if(y(t.id)){var g=null;try{for(var v=s(i._overlays),f=v.next();!f.done;f=v.next()){if(y(x=f.value[1].find(function(e){return e.id===t.id}))){g=x;break}}}catch(t){o={error:t}}finally{try{f&&!f.done&&(a=v.return)&&a.call(v)}finally{if(o)throw o.error}}if(y(g))return t.id}var m=nr(t.name);if(y(m)){var _=null!==(l=t.id)&&void 0!==l?l:k("overlay_"),x=new m,b=null!==(u=t.paneId)&&void 0!==u?u:K;t.id=_,null!==(c=t.groupId)&&void 0!==c||(t.groupId=_);var w=i.getOverlaysByPaneId(b).length;return null!==(h=t.zLevel)&&void 0!==h||(t.zLevel=w),x.override(t),r.includes(b)||r.push(b),x.isDrawing()?i._progressOverlayInfo={paneId:b,overlay:x,appointPaneFlag:e[n]}:(i._overlays.has(b)||i._overlays.set(b,[]),null===(d=i._overlays.get(b))||void 0===d||d.push(x)),x.isStart()&&(null===(p=x.onDrawStart)||void 0===p||p.call(x,{overlay:x,chart:i._chart})),_}return null});return r.length>0&&(this._sortOverlays(),r.forEach(function(t){i._chart.updatePane(1,t)}),this._chart.updatePane(1,$)),n},t.prototype.getProgressOverlayInfo=function(){return this._progressOverlayInfo},t.prototype.progressOverlayComplete=function(){var t;if(null!==this._progressOverlayInfo){var e=this._progressOverlayInfo,i=e.overlay,r=e.paneId;i.isDrawing()||(this._overlays.has(r)||this._overlays.set(r,[]),null===(t=this._overlays.get(r))||void 0===t||t.push(i),this._sortOverlays(r),this._progressOverlayInfo=null)}},t.prototype.updateProgressOverlayInfo=function(t,e){null!==this._progressOverlayInfo&&(m(e)&&e&&(this._progressOverlayInfo.appointPaneFlag=e),this._progressOverlayInfo.paneId=t,this._progressOverlayInfo.overlay.override({paneId:t}))},t.prototype.overrideOverlay=function(t){var e=this,i=!1,r=[];return this.getOverlaysByFilter(t).forEach(function(e){e.override(t);var n=e.shouldUpdate(),o=n.sort,a=n.draw;o&&(i=!0),(o||a)&&(r.includes(e.paneId)||r.push(e.paneId))}),i&&this._sortOverlays(),r.length>0&&(r.forEach(function(t){e._chart.updatePane(1,t)}),this._chart.updatePane(1,$),!0)},t.prototype.removeOverlay=function(t){var e=this,i=[];return this.getOverlaysByFilter(null!=t?t:{}).forEach(function(t){var r,n=t.paneId,o=e.getOverlaysByPaneId(t.paneId);if(null===(r=t.onRemoved)||void 0===r||r.call(t,{overlay:t,chart:e._chart}),i.includes(n)||i.push(n),t.isDrawing())e._progressOverlayInfo=null;else{var a=o.findIndex(function(e){return e.id===t.id});a>-1&&o.splice(a,1)}0===o.length&&e._overlays.delete(n)}),i.length>0&&(i.forEach(function(t){e._chart.updatePane(1,t)}),this._chart.updatePane(1,$),!0)},t.prototype.setPressedOverlayInfo=function(t){this._pressedOverlayInfo=t},t.prototype.getPressedOverlayInfo=function(){return this._pressedOverlayInfo},t.prototype.setHoverOverlayInfo=function(t,e,i){var r=this._hoverOverlayInfo,n=r.overlay,o=r.figureType,a=r.figureIndex,s=r.figure,l=t.overlay;if(((null==n?void 0:n.id)!==(null==l?void 0:l.id)||o!==t.figureType||a!==t.figureIndex)&&(this._hoverOverlayInfo=t,(null==n?void 0:n.id)!==(null==l?void 0:l.id))){var u=!1,c=!1;null!==n&&(n.fixedZLevel||(n.override({zLevel:n.getPrevZLevel()}),c=!0),i(n,s)&&(u=!0)),null!==l&&(l.fixedZLevel||(l.setPrevZLevel(l.zLevel),l.override({zLevel:Number.MAX_SAFE_INTEGER}),c=!0),e(l,t.figure)&&(u=!0)),c&&this._sortOverlays(),u||this._chart.updatePane(1)}},t.prototype.getHoverOverlayInfo=function(){return this._hoverOverlayInfo},t.prototype.setClickOverlayInfo=function(t,e,i){var r=this._clickOverlayInfo,n=r.paneId,o=r.overlay,a=r.figureType,s=r.figure,l=r.figureIndex,u=t.overlay;(null==o?void 0:o.id)===(null==u?void 0:u.id)&&a===t.figureType&&l===t.figureIndex||(this._clickOverlayInfo=t,(null==o?void 0:o.id)!==(null==u?void 0:u.id)&&(y(o)&&i(o,s),y(u)&&e(u,t.figure),this._chart.updatePane(1,t.paneId),n!==t.paneId&&this._chart.updatePane(1,n),this._chart.updatePane(1,$)))},t.prototype.getClickOverlayInfo=function(){return this._clickOverlayInfo},t.prototype.isOverlayEmpty=function(){return 0===this._overlays.size&&null===this._progressOverlayInfo},t.prototype.isOverlayDrawing=function(){var t,e;return null!==(e=null===(t=this._progressOverlayInfo)||void 0===t?void 0:t.overlay.isDrawing())&&void 0!==e&&e},t.prototype._clearLastPriceMarkExtendTextUpdateTimer=function(){this._lastPriceMarkExtendTextUpdateTimers.forEach(function(t){clearInterval(t)}),this._lastPriceMarkExtendTextUpdateTimers=[]},t.prototype._clearData=function(){this._dataLoadMore.backward=!1,this._dataLoadMore.forward=!1,this._loading=!1,this._dataList=[],this._visibleRangeDataList=[],this._visibleRangeHighLowPrice=[{x:0,price:Number.MIN_SAFE_INTEGER},{x:0,price:Number.MAX_SAFE_INTEGER}],this._visibleRange={from:0,to:0,realFrom:0,realTo:0},this._crosshair={}},t.prototype.getChart=function(){return this._chart},t.prototype.destroy=function(){this._processDataUnsubscribe(),this._clearData(),this._clearLastPriceMarkExtendTextUpdateTimer(),this._calcFlushScheduled=!1,this._pendingCalcIndicators.clear(),this._taskScheduler.clear(),this._overlays.clear(),this._indicators.clear(),this._actions.clear()},t}(),lr=function(){function t(t,e){var i=this;this._chartBounding=E(),this._drawPanes=[],this._separatorPanes=new Map,this._layoutUpdateOptions={sort:!0,measureHeight:!0,measureWidth:!0,secondMeasureWidth:!1,update:!0,buildYAxisTick:!1,forceBuildYAxisTick:!1},this._layoutPending=!1,this._resizeObserver=null,this._resizeRequestAnimationId=x,this._scheduleResize=function(){i._resizeRequestAnimationId===x&&(i._resizeRequestAnimationId=b(function(){i._resizeRequestAnimationId=x,i._chartBounding.width===Math.floor(i._chartContainer.clientWidth)&&i._chartBounding.height===Math.floor(i._chartContainer.clientHeight)||i.resize()}))},this._initContainer(t),this._chartEvent=new Bt(this._chartContainer,this),this._chartStore=new sr(this,e);var n=this._chartStore.getLayoutOptions(),o=n.pane;this._candlePane=this._createPane(wi,r(r({},o),{id:K})),this._candlePane.createOrOverrideYAxis(r(r({},n.yAxis),{id:k(tt)})),this._xAxisPane=this._createPane(zi,r(r({},o),{id:$,order:Number.MAX_SAFE_INTEGER})),this._layout(),this._initResizeListener()}return t.prototype._initContainer=function(t){this._container=t,this._chartContainer=M("div",{position:"relative",width:"100%",height:"100%",outline:"none",borderStyle:"none",cursor:"crosshair",boxSizing:"border-box",userSelect:"none",webkitUserSelect:"none",overflow:"hidden",touchAction:"none",overscrollBehavior:"none",msUserSelect:"none",MozUserSelect:"none",webkitTapHighlightColor:"transparent"}),this._chartContainer.tabIndex=1,t.appendChild(this._chartContainer),this._cacheChartBounding()},t.prototype._cacheChartBounding=function(){this._chartBounding.width=Math.floor(this._chartContainer.clientWidth),this._chartBounding.height=Math.floor(this._chartContainer.clientHeight)},t.prototype._initResizeListener=function(){var t=this;y(ResizeObserver)?(this._resizeObserver=new ResizeObserver(function(){t._scheduleResize()}),this._resizeObserver.observe(this._chartContainer)):window.addEventListener("resize",this._scheduleResize)},t.prototype._createPane=function(t,e){var i=new t(this,e);return this._drawPanes.push(i),i},t.prototype.getDrawPaneById=function(t){if(t===K)return this._candlePane;if(t===$)return this._xAxisPane;var e=this._drawPanes.find(function(e){return e.getId()===t});return null!=e?e:null},t.prototype.getContainer=function(){return this._container},t.prototype.getChartStore=function(){return this._chartStore},t.prototype.getXAxisPane=function(){return this._xAxisPane},t.prototype.getDrawPanes=function(){return this._drawPanes},t.prototype.getSeparatorPanes=function(){return this._separatorPanes},t.prototype.layout=function(t){var e,i,r,n,o,a,s,l=this;null!==(e=t.sort)&&void 0!==e&&e&&(this._layoutUpdateOptions.sort=t.sort),null!==(i=t.measureHeight)&&void 0!==i&&i&&(this._layoutUpdateOptions.measureHeight=t.measureHeight),null!==(r=t.measureWidth)&&void 0!==r&&r&&(this._layoutUpdateOptions.measureWidth=t.measureWidth),null!==(n=t.secondMeasureWidth)&&void 0!==n&&n&&(this._layoutUpdateOptions.secondMeasureWidth=t.secondMeasureWidth),null!==(o=t.update)&&void 0!==o&&o&&(this._layoutUpdateOptions.update=t.update),null!==(a=t.buildYAxisTick)&&void 0!==a&&a&&(this._layoutUpdateOptions.buildYAxisTick=t.buildYAxisTick),null!==(s=t.forceBuildYAxisTick)&&void 0!==s&&s&&(this._layoutUpdateOptions.forceBuildYAxisTick=t.forceBuildYAxisTick),this._layoutPending||(this._layoutPending=!0,Promise.resolve().then(function(t){try{l._layout()}finally{l._layoutPending=!1}}).catch(function(t){}))},t.prototype._layout=function(){var t,e=this,i=this._layoutUpdateOptions,r=i.sort,n=i.measureHeight,o=i.measureWidth,a=i.secondMeasureWidth,s=i.update,l=i.buildYAxisTick,u=i.forceBuildYAxisTick;if(r){for(;y(this._chartContainer.firstChild);)this._chartContainer.removeChild(this._chartContainer.firstChild);this._separatorPanes.clear(),this._drawPanes.sort(function(t,e){return t.getOptions().order-e.getOptions().order});var c=null;this._drawPanes.forEach(function(t){if(t.getId()!==$){if(y(c)){var i=new Ei(e,"",c,t);e._chartContainer.appendChild(i.getContainer()),e._separatorPanes.set(t,i)}c=t}e._chartContainer.appendChild(t.getContainer())})}if(n){var h=this._chartBounding.height,d=this.getStyles().separator.size,p=this._xAxisPane.getXAxisComponent().getAutoSize(),g=this._drawPanes.filter(function(t){return t.getId()!==$}),v=g.find(function(t){return"maximize"===t.getOptions().state}),f=Math.max(h-p,0),m=new Map,_=d;if(y(v))_=0,g.forEach(function(t){m.set(t,t===v?f:0)});else{f=Math.max(f-this._separatorPanes.size*d,0);var x=null!==(t=g.find(function(t){return t.getId()===K&&"normal"===t.getOptions().state}))&&void 0!==t?t:g.find(function(t){return"normal"===t.getOptions().state});g.forEach(function(t){if(t!==x){var e=t.getOptions(),i=e.minHeight;if("normal"===e.state){i=Math.max(e.minHeight,e.height);var r=Math.max(f,0);i>r&&(i=r)}f-=i,m.set(t,i)}}),y(x)&&m.set(x,Math.max(f,0))}this._drawPanes.forEach(function(t){var e;t.getId()!==$&&t.setBounding({height:null!==(e=m.get(t))&&void 0!==e?e:0})}),this._xAxisPane.setBounding({height:p});var b=0;this._drawPanes.forEach(function(t){var i=e._separatorPanes.get(t);y(i)&&(i.setBounding({height:_,top:b}),b+=_),t.setBounding({top:b}),b+=t.getBounding().height})}var w=function(){var t=o;if((l||u)&&e._drawPanes.forEach(function(e){e.getYAxisComponents().forEach(function(e){var i=e.buildTicks(u);t||(t=i)})}),t){var i=e._chartBounding.width,r=e.getStyles(),n=[],a=[],s=[],c=[],h=function(t,e,i){var r;t[e]=Math.max(null!==(r=t[e])&&void 0!==r?r:0,i)};e._drawPanes.forEach(function(t){var e=[],i=[],r=[],o=[];t.getId()!==$&&t.getWidgetYAxisComponents().forEach(function(t){var n=t;"left"===n.position?n.inside?i.push(n):e.push(n):n.inside?r.push(n):o.push(n)}),e.forEach(function(t,e){h(n,e,t.getAutoSize())}),i.forEach(function(t,e){h(a,e,t.getAutoSize())}),r.forEach(function(t,e){h(s,e,t.getAutoSize())}),o.forEach(function(t,e){h(c,e,t.getAutoSize())})});var d,p,g=n.reduce(function(t,e){return t+e},0),v=c.reduce(function(t,e){return t+e},0),f=i;f-=g,d=g,f-=v,p=v,e._chartStore.setTotalBarSpace(f);var y={width:i},m={width:f,left:d,right:p},_={width:g},x={width:v},b=r.separator.fill,w={};w=b?y:m,e._drawPanes.forEach(function(t){var i,r;null===(i=e._separatorPanes.get(t))||void 0===i||i.setBounding(w);var o={},l=0,u=0,h=0,p=0,v=[],b=[],C=[],E=[];t.getId()!==$&&t.getWidgetYAxisComponents().forEach(function(t){var e=t;"left"===e.position?e.inside?b.push(e):v.push(e):e.inside?C.push(e):E.push(e)});var T=v.reduce(function(t,e,i){var r;return t+(null!==(r=n[i])&&void 0!==r?r:0)},0);l=g-T;for(var I=v.length-1;I>=0;I--){var S=v[I],A=null!==(r=n[I])&&void 0!==r?r:0;o[S.id]={width:A,left:l},l+=A}b.forEach(function(t,e){var i,r=null!==(i=a[e])&&void 0!==i?i:0;o[t.id]={width:r,left:d+u},u+=r}),C.forEach(function(t,e){var i,r=null!==(i=s[e])&&void 0!==i?i:0;h+=r,o[t.id]={width:r,left:d+f-h}}),E.forEach(function(t,e){var i,r=null!==(i=c[e])&&void 0!==i?i:0;o[t.id]={width:r,left:d+f+p},p+=r}),t.setYAxesBounding(o),t.setBounding(y,m,_,x)})}};w(),a&&w(),s&&(this._xAxisPane.getXAxisComponent().buildTicks(!0),this.updatePane(4)),this._layoutUpdateOptions={sort:!1,measureHeight:!1,measureWidth:!1,secondMeasureWidth:!1,update:!1,buildYAxisTick:!1,forceBuildYAxisTick:!1}},t.prototype.updatePane=function(t,e){var i=this;if(y(e)){var r=this.getDrawPaneById(e);null==r||r.update(t)}else this._drawPanes.forEach(function(e){var r;e.update(t),null===(r=i._separatorPanes.get(e))||void 0===r||r.update(t)})},t.prototype.getDom=function(t,e){var i,r;if(!y(t))return this._chartContainer;var n=this.getDrawPaneById(t);if(y(n))switch(null!=e?e:"root"){case"root":return n.getContainer();case"main":return n.getMainWidget().getContainer();case"yAxis":return null!==(r=null===(i=n.getYAxisWidget())||void 0===i?void 0:i.getContainer())&&void 0!==r?r:null}return null},t.prototype.getSize=function(t,e){var i,r;if(!y(t))return this._chartBounding;var n=this.getDrawPaneById(t);if(y(n))switch(null!=e?e:"root"){case"root":return n.getBounding();case"main":return n.getMainWidget().getBounding();case"yAxis":return null!==(r=null===(i=n.getYAxisWidget())||void 0===i?void 0:i.getBounding())&&void 0!==r?r:null}return null},t.prototype._resetYAxisAutoCalcTickFlag=function(){this._drawPanes.forEach(function(t){t.getYAxisComponents().forEach(function(t){t.setAutoCalcTickFlag(!0)})})},t.prototype.setSymbol=function(t){t!==this.getSymbol()&&(this._resetYAxisAutoCalcTickFlag(),this._chartStore.setSymbol(t))},t.prototype.getSymbol=function(){return this._chartStore.getSymbol()},t.prototype.setPeriod=function(t){t!==this.getPeriod()&&(this._resetYAxisAutoCalcTickFlag(),this._chartStore.setPeriod(t))},t.prototype.getPeriod=function(){return this._chartStore.getPeriod()},t.prototype.setStyles=function(t){var e=this;this._setOptions(function(){e._chartStore.setStyles(t)})},t.prototype.getStyles=function(){return this._chartStore.getStyles()},t.prototype.setLayoutOptions=function(t){this._chartStore.setLayoutOptions(t)},t.prototype.getLayoutOptions=function(){return this._chartStore.getLayoutOptions()},t.prototype.setFormatter=function(t){var e=this;this._setOptions(function(){e._chartStore.setFormatter(t)})},t.prototype.getFormatter=function(){return this._chartStore.getFormatter()},t.prototype.setLocale=function(t){var e=this;this._setOptions(function(){e._chartStore.setLocale(t)})},t.prototype.getLocale=function(){return this._chartStore.getLocale()},t.prototype.setTimezone=function(t){var e=this;this._setOptions(function(){e._chartStore.setTimezone(t)})},t.prototype.getTimezone=function(){return this._chartStore.getTimezone()},t.prototype.setThousandsSeparator=function(t){var e=this;this._setOptions(function(){e._chartStore.setThousandsSeparator(t)})},t.prototype.getThousandsSeparator=function(){return this._chartStore.getThousandsSeparator()},t.prototype.setDecimalFold=function(t){var e=this;this._setOptions(function(){e._chartStore.setDecimalFold(t)})},t.prototype.getDecimalFold=function(){return this._chartStore.getDecimalFold()},t.prototype.setHotkey=function(t){this._chartStore.setHotkey(t)},t.prototype.getHotkey=function(){return this._chartStore.getHotkey()},t.prototype.getHotKey=function(){return this._chartStore.getHotKey()},t.prototype._setOptions=function(t){t(),this.layout({measureHeight:!0,measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})},t.prototype.setOffsetRightDistance=function(t){this._chartStore.setOffsetRightDistance(t,!0)},t.prototype.getOffsetRightDistance=function(){return this._chartStore.getOffsetRightDistance()},t.prototype.setMaxOffsetLeftDistance=function(t){t<0||this._chartStore.setMaxOffsetLeftDistance(t)},t.prototype.setMaxOffsetRightDistance=function(t){t<0||this._chartStore.setMaxOffsetRightDistance(t)},t.prototype.setLeftMinVisibleBarCount=function(t){t<0||this._chartStore.setLeftMinVisibleBarCount(Math.ceil(t))},t.prototype.setRightMinVisibleBarCount=function(t){t<0||this._chartStore.setRightMinVisibleBarCount(Math.ceil(t))},t.prototype.setBarSpace=function(t){this._chartStore.setBarSpace(t)},t.prototype.getBarSpace=function(){return this._chartStore.getBarSpace()},t.prototype.getVisibleRange=function(){return this._chartStore.getVisibleRange()},t.prototype._removeOrphanYAxes=function(){var t=this,e=!1;return this._drawPanes.forEach(function(i){var r=i.getId();if(r!==$){var n=new Set,o=i.getDefaultYAxisId();y(o)&&n.add(o),t._chartStore.getIndicatorsByPaneId(r).forEach(function(t){n.add(t.yAxisId)}),i.getYAxisComponents().forEach(function(t){n.has(t.id)||i.isManualYAxis(t.id)||(e=i.removeYAxis(t.id)||e)})}}),e},t.prototype._createOrUseIndicatorYAxis=function(t,e){var i=!1;return t.hasYAxisComponent(e)||(t.createOrOverrideYAxis(r(r({},this._chartStore.getLayoutOptions().yAxis),{id:e})),i=!0),t.isManualYAxis(e)&&(t.setManualYAxis(e,!1),i=!0),i},t.prototype.resetData=function(){this._chartStore.resetData()},t.prototype.getDataList=function(){return this._chartStore.getDataList()},t.prototype.setDataLoader=function(t){this._resetYAxisAutoCalcTickFlag(),this._chartStore.setDataLoader(t)},t.prototype.createIndicator=function(t,e){var i,n,o,a,s=_(t)?{name:t}:t;if(null===Jt(s.name))return null;null!==(i=s.id)&&void 0!==i||(s.id=k("".concat(s.name,"_"))),null!==(n=s.paneId)&&void 0!==n||(s.paneId=k(Q));var l=this.getDrawPaneById(s.paneId);if(null!==(o=s.yAxisId)&&void 0!==o||(s.yAxisId=null!==(a=null==l?void 0:l.getDefaultYAxisId())&&void 0!==a?a:k(tt)),this._chartStore.addIndicator(s,null!=e&&e)){var u=!1,c=this.getDrawPaneById(s.paneId);return y(c)||(c=this._createPane(bi,r(r({},this._chartStore.getLayoutOptions().pane),{id:s.paneId})),u=!0),this._createOrUseIndicatorYAxis(c,s.yAxisId),this._removeOrphanYAxes(),this.layout({sort:u,measureHeight:!0,measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0}),s.id}return null},t.prototype.overrideIndicator=function(t){var e=this,i=this._chartStore.getIndicatorsByFilter(t);if(0===i.length)return!1;var r=this._chartStore.overrideIndicator(t);return i.forEach(function(t){var i=e.getDrawPaneById(t.paneId);y(i)&&(r=e._createOrUseIndicatorYAxis(i,t.yAxisId)||r)}),r&&(this._removeOrphanYAxes(),this.layout({measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})),r},t.prototype.getIndicators=function(t){return this._chartStore.getIndicatorsByFilter(null!=t?t:{})},t.prototype.removeIndicator=function(t){var e=this,i=this._chartStore.removeIndicator(null!=t?t:{});if(i){this._removeOrphanYAxes();var r=!1,n=[];this._drawPanes.forEach(function(t){var i=t.getId();i!==$&&i!==K&&(0===e._chartStore.getIndicatorsByPaneId(i).length&&n.push(i))}),n.forEach(function(t){var i=e._drawPanes.findIndex(function(e){return e.getId()===t}),n=e._drawPanes[i];y(n)&&(e._drawPanes.splice(i,1),n.destroy(),r=!0)}),this.layout({sort:r,measureHeight:r,measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})}return i},t.prototype.createOverlay=function(t){var e=this,i=[],r=[],n=function(t){y(t.paneId)&&null!==e.getDrawPaneById(t.paneId)?r.push(!0):(t.paneId=K,r.push(!1)),i.push(t)};_(t)?n({name:t}):p(t)?t.forEach(function(t){var e=null;e=_(t)?{name:t}:t,n(e)}):n(t);var o=this._chartStore.addOverlays(i,r);return p(t)?o:o[0]},t.prototype.getOverlays=function(t){return this._chartStore.getOverlaysByFilter(null!=t?t:{})},t.prototype.overrideOverlay=function(t){return this._chartStore.overrideOverlay(t)},t.prototype.removeOverlay=function(t){return this._chartStore.removeOverlay(null!=t?t:{})},t.prototype.setPaneOptions=function(t){var e,i,r,n=!1,o=!1,a=!1,l=y(t.id);try{for(var u=s(this._drawPanes),c=u.next();!c.done;c=u.next()){var h=c.value,d=h.getId();if(l&&t.id===d||!l){if(d!==$){var p=h.getOptions(),g=p.state;if(f(t.height)&&t.height>0){var v=Math.max(null!==(r=t.minHeight)&&void 0!==r?r:p.minHeight,0),m=Math.max(v,t.height);o=!0,n=!0,h.setBounding({height:m})}y(t.state)&&(o=!0,n=!0,"normal"===g&&"normal"!==t.state?h.setOptions({height:h.getBounding().height}):"normal"===g||"normal"!==t.state||f(t.height)||h.setBounding({height:Math.max(p.minHeight,p.height)}))}if(f(t.order)&&(o=!0,a=!0),h.setOptions(t),d===t.id)break}}}catch(t){e={error:t}}finally{try{c&&!c.done&&(i=u.return)&&i.call(u)}finally{if(e)throw e.error}}o&&this.layout({sort:a,measureHeight:n,measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})},t.prototype.createYAxis=function(t){var e,i,n=null!==(e=t.paneId)&&void 0!==e?e:K,o=this.getDrawPaneById(n);if(!y(o)||n===$)return null;var a=null!==(i=t.id)&&void 0!==i?i:k(tt);return o.hasYAxisComponent(a)||(o.createOrOverrideYAxis(r(r(r({},this._chartStore.getLayoutOptions().yAxis),t),{id:a,paneId:n})),o.setManualYAxis(a,!0),this.layout({measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})),a},t.prototype.removeYAxis=function(t){var e,i,r=t.id,n=t.name;if(!y(r)&&!y(n))return!1;var o=!1,a=function(t){var e=l.getDrawPaneById(t.paneId);return y(e)?e.isDefaultYAxis(t.id)&&t.paneId===K||l._chartStore.getIndicatorsByPaneId(t.paneId).some(function(e){return e.yAxisId===t.id})?"continue":void(o=e.removeYAxis(t.id)||o):"continue"},l=this;try{for(var u=s(this.getYAxes(t)),c=u.next();!c.done;c=u.next()){a(c.value)}}catch(t){e={error:t}}finally{try{c&&!c.done&&(i=u.return)&&i.call(u)}finally{if(e)throw e.error}}return o&&this.layout({measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0}),o},t.prototype.getYAxes=function(t){var e,i,r=t.paneId,n=t.id,o=t.name,a=function(t){return y(n)?t.id===n:!y(o)||t.name===o},s=[];return y(r)?s=s.concat(null!==(i=null===(e=this.getDrawPaneById(r))||void 0===e?void 0:e.getYAxisComponents().filter(a))&&void 0!==i?i:[]):this._drawPanes.forEach(function(t){t.getId()!==$&&(s=s.concat(t.getYAxisComponents().filter(a)))}),s},t.prototype.overrideYAxis=function(t){var e=this,i=this.getYAxes({paneId:t.paneId,id:t.id});0!==i.length&&(i.forEach(function(i){var n;null===(n=e.getDrawPaneById(i.paneId))||void 0===n||n.createOrOverrideYAxis(r(r({},t),{id:i.id}))}),this.layout({measureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0}))},t.prototype.overrideXAxis=function(t){this._xAxisPane.overrideXAxis(t),this.layout({measureHeight:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})},t.prototype.getPaneOptions=function(t){var e;if(y(t)){var i=this.getDrawPaneById(t);return null!==(e=null==i?void 0:i.getOptions())&&void 0!==e?e:null}return this._drawPanes.map(function(t){return t.getOptions()})},t.prototype.setZoomEnabled=function(t){this._chartStore.setZoomEnabled(t)},t.prototype.isZoomEnabled=function(){return this._chartStore.isZoomEnabled()},t.prototype.setZoomAnchor=function(t){this._chartStore.setZoomAnchor(t)},t.prototype.getZoomAnchor=function(){return this._chartStore.getZoomAnchor()},t.prototype.setScrollEnabled=function(t){this._chartStore.setScrollEnabled(t)},t.prototype.isScrollEnabled=function(){return this._chartStore.isScrollEnabled()},t.prototype.scrollByDistance=function(t,e){var i=this;this._chartEvent.stopFlingScroll();var r=f(e)&&e>0?e:0;if(this._chartStore.startScroll(),r>0){var n=new C({duration:r});n.doFrame(function(e){var n=t*(e/r);i._chartStore.scroll(n)}),n.start()}else this._chartStore.scroll(t)},t.prototype.scrollToRealTime=function(t){var e=this._chartStore.getBarSpace().bar,i=(this._chartStore.getLastBarRightSideDiffBarCount()-this._chartStore.getInitialOffsetRightDistance()/e)*e;this.scrollByDistance(i,t)},t.prototype.scrollToDataIndex=function(t,e){var i=(this._chartStore.getLastBarRightSideDiffBarCount()+(this.getDataList().length-1-t))*this._chartStore.getBarSpace().bar;this.scrollByDistance(i,e)},t.prototype.scrollToTimestamp=function(t,e){var i=B(this.getDataList(),"timestamp",t);this.scrollToDataIndex(i,e)},t.prototype.zoomAtCoordinate=function(t,e,i){var r=this,n=f(i)&&i>0?i:0,o=this._chartStore.getBarSpace().bar,a=o*t-o;if(n>0){var s=0,l=new C({duration:n});l.doFrame(function(t){var i=a*(t/n),o=(i-s)/r._chartStore.getBarSpace().bar*10;r._chartStore.zoom(o,null!=e?e:null,"main"),s=i}),l.start()}else this._chartStore.zoom(a/o*10,null!=e?e:null,"main")},t.prototype.zoomAtDataIndex=function(t,e,i){var r=this._chartStore.dataIndexToCoordinate(e);this.zoomAtCoordinate(t,{x:r,y:0},i)},t.prototype.zoomAtTimestamp=function(t,e,i){var r=B(this.getDataList(),"timestamp",e);this.zoomAtDataIndex(t,r,i)},t.prototype.convertToPixel=function(t,e){var i,r=this,n=null!=e?e:{},o=n.paneId,a=void 0===o?K:o,s=n.yAxisId,l=n.absolute,u=void 0!==l&&l,c=[];if(a!==$){var h=this.getDrawPaneById(a);if(null!==h){var d=h.getBounding(),g=[];g=g.concat(t);var v=this._xAxisPane.getXAxisComponent(),y=h.getYAxisComponentById(s);c=g.map(function(t){var e={},i=t.dataIndex;if(f(t.timestamp)&&(i=r._chartStore.timestampToDataIndex(t.timestamp)),f(i)&&(e.x=v.convertToPixel(i)),f(t.value)){var n=y.convertToPixel(t.value);e.y=u?d.top+n:n}return e})}}return p(t)?c:null!==(i=c[0])&&void 0!==i?i:{}},t.prototype.convertFromPixel=function(t,e){var i,r=this,n=null!=e?e:{},o=n.paneId,a=void 0===o?K:o,s=n.yAxisId,l=n.absolute,u=void 0!==l&&l,c=[];if(a!==$){var h=this.getDrawPaneById(a);if(null!==h){var d=h.getBounding(),g=[];g=g.concat(t);var v=this._xAxisPane.getXAxisComponent(),y=h.getYAxisComponentById(s);c=g.map(function(t){var e,i={};if(f(t.x)){var n=v.convertFromPixel(t.x);i.dataIndex=n,i.timestamp=null!==(e=r._chartStore.dataIndexToTimestamp(n))&&void 0!==e?e:void 0}if(f(t.y)){var o=u?t.y-d.top:t.y;i.value=y.convertFromPixel(o)}return i})}}return p(t)?c:null!==(i=c[0])&&void 0!==i?i:{}},t.prototype.executeAction=function(t,e){var i;if("onCrosshairChange"===t){var n=null;y(e)&&(null!==(i=(n=r({},e)).paneId)&&void 0!==i||(n.paneId=K)),this._chartStore.setCrosshair(n,{notExecuteAction:!0})}},t.prototype.subscribeAction=function(t,e){this._chartStore.subscribeAction(t,e)},t.prototype.unsubscribeAction=function(t,e){this._chartStore.unsubscribeAction(t,e)},t.prototype.getConvertPictureUrl=function(t,e,i){var r=this,n=this._chartBounding,o=n.width,a=n.height,s=M("canvas",{width:"".concat(o,"px"),height:"".concat(a,"px"),boxSizing:"border-box"}),l=s.getContext("2d"),u=I(s);s.width=o*u,s.height=a*u,l.scale(u,u),l.fillStyle=null!=i?i:"#FFFFFF",l.fillRect(0,0,o,a);var c=null!=t&&t;return this._drawPanes.forEach(function(t){var e=r._separatorPanes.get(t);if(y(e)){var i=e.getBounding();l.drawImage(e.getImage(c),i.left,i.top,i.width,i.height)}var n=t.getBounding();l.drawImage(t.getImage(c),0,n.top,o,n.height)}),s.toDataURL("image/".concat(null!=e?e:"jpeg"))},t.prototype.resize=function(){this._cacheChartBounding(),this.layout({measureHeight:!0,measureWidth:!0,secondMeasureWidth:!0,update:!0,buildYAxisTick:!0,forceBuildYAxisTick:!0})},t.prototype.destroy=function(){this._resizeRequestAnimationId!==x&&(w(this._resizeRequestAnimationId),this._resizeRequestAnimationId=x),y(this._resizeObserver)?(this._resizeObserver.disconnect(),this._resizeObserver=null):window.removeEventListener("resize",this._scheduleResize),this._chartEvent.destroy(),this._drawPanes.forEach(function(t){t.destroy()}),this._drawPanes=[],this._separatorPanes.clear(),this._chartStore.destroy(),this._container.removeChild(this._chartContainer)},t}(),ur=new Map,cr=1;var hr={clone:d,merge:c,isString:_,isNumber:f,isValid:y,isObject:v,isArray:p,isFunction:g,isBoolean:m,formatValue:N,formatPrecision:U,formatBigNumber:G,formatDate:X,formatThousands:Z,formatFoldDecimal:j,calcTextWidth:A,getLinearSlopeIntercept:oe,getLinearYFromSlopeIntercept:re,getLinearYFromCoordinates:ne,checkCoordinateOnArc:ue,checkCoordinateOnCircle:pe,checkCoordinateOnLine:ie,checkCoordinateOnPolygon:Se,checkCoordinateOnRect:ve,checkCoordinateOnText:Pe};t.dispose=function(t){var e,i,r=null;if(t instanceof lr)r=t.id;else{var n=null;r=null!==(e=null==(n=_(t)?document.getElementById(t):t)?void 0:n.getAttribute("k-line-chart-id"))&&void 0!==e?e:null}null!==r&&(null===(i=ur.get(r))||void 0===i||i.destroy(),ur.delete(r))},t.getFigureClass=function(t){var e;return null!==(e=ke[t])&&void 0!==e?e:null},t.getHotkey=wt,t.getOverlayClass=function(t){var e;return null!==(e=ir[t])&&void 0!==e?e:null},t.getSupportedFigures=function(){return Object.keys(ke)},t.getSupportedHotkeys=Ct,t.getSupportedIndicators=function(){return Object.keys(Qt)},t.getSupportedLocales=He,t.getSupportedOverlays=function(){return Object.keys(ir)},t.init=function(t,e){var i,r=null;if(null===(r=_(t)?document.getElementById(t):t))return null;var n=ur.get(null!==(i=r.getAttribute("k-line-chart-id"))&&void 0!==i?i:"");if(y(n))return n;var o="k_line_chart_".concat(cr++);return(n=new lr(r,e)).id=o,r.setAttribute("k-line-chart-id",o),ur.set(o,n),n},t.registerFigure=function(t){ke[t.name]=ee.extend(t)},t.registerHotkey=function(t){bt[t.name]=t},t.registerIndicator=function(t){Qt[t.name]=Rt.extend(t)},t.registerLocale=function(t,e){Ne[t]=r(r({},Ne[t]),e)},t.registerOverlay=function(t){ir[t.name]=Je.extend(t)},t.registerStyles=function(t,e){or[t]=e},t.registerXAxis=function(t){Li[t.name]=Fi.extend(t)},t.registerYAxis=function(t){hi[t.name]=it.extend(t)},t.utils=hr,t.version=function(){return"10.1.1"}});

}).call(globalThis);

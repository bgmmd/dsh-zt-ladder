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
    const FLOAT_HEIGHT = 292
    const HOVER_DELAY_MS = 160
    const WATCH_KEY = `${PACKAGE}:watchlist`
    const WATCH_REFRESH_MS = 3000

    const zh = {
      'trigger': '连板天梯',
      'trigger.aria': '连板天梯',
      'badge.max': '最高{n}板',
      'panel.title': '连板天梯',
      'panel.close': '关闭',
      'stat.limitUp': '涨停',
      'stat.broken': '炸板',
      'stat.max': '最高',
      'stat.prev': '昨日涨停',
      'tab.b1': '首板',
      'tab.b2': '二板',
      'tab.b3': '三板',
      'tab.b4': '四板',
      'tab.b5': '五板',
      'tab.b6': '六板',
      'tab.b7': '七板+',
      'tab.watch': '自选',
      'tab.sprint': '冲刺涨停',
      'status.sprint': '冲刺',
      'status.watch': '自选',
      'sprint.note': '距涨停 ≤ {gap}% · 每 3 秒刷新',
      'sprint.empty': '暂无接近涨停的股票',
      'sprint.error': '冲刺列表加载失败',
      'sprint.limit': '距涨停',
      'sprint.noReason': '暂未涨停',
      'sprint.count': '共 {count} 只',
      'float.toLimit': '距涨停 {gap}%',
      'watch.placeholder': '输入代码/名称添加自选',
      'watch.add': '添加',
      'watch.empty': '暂无自选股票，输入代码或名称添加',
      'watch.remove': '删除自选',
      'watch.noResult': '未找到匹配股票',
      'watch.name': '名称',
      'watch.stock': '名称 / 代码',
      'watch.price': '现价',
      'watch.pct': '涨跌幅',
      'tabs.aria': '连板梯队',
      'col.name': '名称 / 代码',
      'col.price': '价格',
      'col.pct': '涨跌幅',
      'col.board': '连板',
      'col.reason': '涨停原因 / 题材',
      'col.fbt': '首封',
      'col.fund': '封单',
      'summary.first': '今日首板 {count} 家 · 全部封板',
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
      'readout.date': '日期',
      'readout.open': '开盘',
      'readout.high': '最高',
      'readout.low': '最低',
      'readout.close': '收盘',
      'readout.change': '涨跌',
      'readout.turnover': '换手',
      'unit.lots': '手',
    }

    const en = {
      'trigger': 'Ladder',
      'trigger.aria': 'Limit-up ladder',
      'badge.max': 'max {n}',
      'panel.title': 'Limit-up ladder',
      'panel.close': 'Close',
      'stat.limitUp': 'sealed',
      'stat.broken': 'broken',
      'stat.max': 'max',
      'stat.prev': 'yesterday',
      'tab.b1': 'First',
      'tab.b2': '2nd',
      'tab.b3': '3rd',
      'tab.b4': '4th',
      'tab.b5': '5th',
      'tab.b6': '6th',
      'tab.b7': '7th+',
      'tab.watch': 'Watchlist',
      'tab.sprint': 'Sprint',
      'status.sprint': 'sprint',
      'status.watch': 'watch',
      'sprint.note': 'Within {gap}% of limit · refreshed every 3s',
      'sprint.empty': 'No stock is near the limit price',
      'sprint.error': 'Failed to load the sprint list',
      'sprint.limit': 'To limit',
      'sprint.noReason': 'not sealed yet',
      'sprint.count': '{count} stocks',
      'float.toLimit': '{gap}% to limit',
      'watch.placeholder': 'Add by code or name',
      'watch.add': 'Add',
      'watch.empty': 'No watchlist stocks yet. Add one by code or name.',
      'watch.remove': 'Remove from watchlist',
      'watch.noResult': 'No matching stock',
      'watch.name': 'Name',
      'watch.stock': 'Name / code',
      'watch.price': 'Price',
      'watch.pct': 'Change',
      'tabs.aria': 'Limit-up ladder',
      'col.name': 'Name / code',
      'col.price': 'Price',
      'col.pct': 'Change',
      'col.board': 'Board',
      'col.reason': 'Reason / theme',
      'col.fbt': 'First seal',
      'col.fund': 'Queue',
      'summary.first': '{count} first boards today · all sealed',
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
      'readout.date': 'Date',
      'readout.open': 'Open',
      'readout.high': 'High',
      'readout.low': 'Low',
      'readout.close': 'Close',
      'readout.change': 'Chg',
      'readout.turnover': 'Turn',
      'unit.lots': 'lots',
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
      if (response.status === 404) throw Object.assign(new Error('routes-missing'), { code: 'routes-missing' })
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
    // Formatting
    // -----------------------------------------------------------------------

    const money = (value) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      if (Math.abs(value) >= 1e8) return (value / 1e8).toFixed(2) + '亿'
      if (Math.abs(value) >= 1e4) return (value / 1e4).toFixed(0) + '万'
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

    function HeaderTrigger(props) {
      const t = props.t
      const snapshot = React.useSyncExternalStore(subscribeUi, snapshotUi)
      const dataSnapshot = React.useSyncExternalStore(subscribeData, snapshotData)
      const buttonRef = React.useRef(null)
      const sessionId = props.sessionId
      const isOpen = snapshot.open && snapshot.sessionId === sessionId
      const stats = dataSnapshot.ladder?.stats

      React.useEffect(() => {
        if (dataState.ladder === undefined) void loadLadder(false, true)
      }, [])

      return h('button', {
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
      stats !== undefined ? h('span', { className: 'dsh-zt-trigger__badge num' }, tx(t, 'badge.max', { n: stats.maxBoard })) : null,
      h('span', { className: 'dsh-zt-trigger__chev' },
        h('svg', { width: 10, height: 10, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
          h('path', { d: 'm6 9 6 6 6-6' }))))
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

    function LadderPanel(props) {
      const t = props.t
      const dataSnapshot = React.useSyncExternalStore(subscribeData, snapshotData)
      const ladder = dataSnapshot.ladder
      const [tab, setTab] = React.useState(readStoredTab)
      const [sort, setSort] = React.useState('fbt')
      const [dir, setDir] = React.useState(-1)
      const [auto, setAuto] = React.useState(true)
      const [hover, setHover] = React.useState(undefined)
      const [themeFilter, setThemeFilter] = React.useState(undefined)
      const [themeQuery, setThemeQuery] = React.useState('')
      const [watch, setWatch] = React.useState(readWatchlist)
      const [watchQuotes, setWatchQuotes] = React.useState({})
      const [watchQuery, setWatchQuery] = React.useState('')
      const [watchResults, setWatchResults] = React.useState([])
      const [sprintRows, setSprintRows] = React.useState([])
      const [sprintGap, setSprintGap] = React.useState(4)
      const [sprintError, setSprintError] = React.useState(undefined)
      const hoverTimer = React.useRef(0)
      const failures = React.useRef(0)
      const panelRef = React.useRef(null)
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
          const root = panelRef.current
          if (root === null) return
          if (root.contains(event.target)) return
          if (event.target instanceof Element && event.target.closest('.dsh-zt-float') !== null) return
          closePanel()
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
      }, [watch])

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
            setWatchResults((result.results ?? []).filter((item) => !watch.some((entry) => entry.code === item.code)))
          } catch {
            if (!cancelled) setWatchResults([])
          }
        }, 220)
        return () => {
          cancelled = true
          window.clearTimeout(timer)
        }
      }, [tab, watch, watchQuery])

      React.useEffect(() => {
        if (tab !== 'watch' || watch.length === 0) {
          setWatchQuotes({})
          return undefined
        }
        let cancelled = false
        const load = async () => {
          try {
            const result = await post('watch', { secids: watch.map((entry) => entry.secid) })
            if (cancelled || result?.ok !== true) return
            const next = {}
            for (const quote of result.quotes ?? []) next[quote.code] = quote
            setWatchQuotes(next)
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
            const quote = watchQuotes[entry.code]
            if (entry.name === '' && typeof quote?.name === 'string' && quote.name !== '') {
              changed = true
              return { ...entry, name: quote.name }
            }
            return entry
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
        return sortRows(ladder.rows.filter((row) => row.tab === tab), sort, dir)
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
        setWatch((current) => (current.some((entry) => entry.code === code)
          ? current
          : [...current, { code, name, secid }]))
        setWatchQuery('')
        setWatchResults([])
      }
      function removeWatch(code) {
        setWatch((current) => current.filter((entry) => entry.code !== code))
      }
      async function submitWatchQuery() {
        const query = watchQuery.trim()
        if (query === '') return
        let first = watchResults[0]
        if (first === undefined && !/^\d{6}$/.test(query)) {
          try {
            const result = await post('search', { query })
            if (result?.ok === true) {
              first = (result.results ?? []).find((item) => !watch.some((entry) => entry.code === item.code))
            }
          } catch {
            // The input stays so the user can retry.
          }
        }
        if (first !== undefined) {
          addWatch(first)
          return
        }
        if (/^\d{6}$/.test(query)) addWatch({ code: query })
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
        query: watchQuery,
        results: watchResults,
        onQuery: setWatchQuery,
        onAdd: addWatch,
        onRemove: removeWatch,
        onSubmit: submitWatchQuery,
        onHover: onWatchHover,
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
            })
            : null),
        document.body,
      )

      /** Hover intent, then hand the row to the floating card. */
      function onRowHover(event) {
        const rowEl = event.target instanceof Element ? event.target.closest('.dsh-zt-row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const row = ladder.rows.find((item) => item.code === code && item.tab === tab)
          if (row !== undefined) setHover({ row, rect })
        }, HOVER_DELAY_MS)
      }

      function onRowLeave(event) {
        window.clearTimeout(hoverTimer.current)
        const next = event.relatedTarget
        if (next instanceof Element && next.closest('.dsh-zt-float') !== null) return
        setHover(undefined)
      }

      /** Hover intent for the sprint table; its rows are not part of ladder.rows. */
      function onSprintHover(event) {
        const rowEl = event.target instanceof Element ? event.target.closest('.dsh-zt-sprint__row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const row = sprintRows.find((item) => item.code === code)
          if (row !== undefined) setHover({ row, rect })
        }, HOVER_DELAY_MS)
      }

      /** Hover intent for the self-maintained watchlist; build a row from the quote. */
      function onWatchHover(event) {
        const target = event.target
        if (target instanceof Element && target.closest('.dsh-zt-watch__remove') !== null) return
        const rowEl = target instanceof Element ? target.closest('.dsh-zt-watch__row') : null
        if (rowEl === null) return
        const code = rowEl.getAttribute('data-code')
        if (code === null) return
        if (hover !== undefined && hover.row.code === code) return
        window.clearTimeout(hoverTimer.current)
        const rect = rowEl.getBoundingClientRect()
        hoverTimer.current = window.setTimeout(() => {
          const entry = watch.find((item) => item.code === code)
          if (entry === undefined) return
          const quote = watchQuotes[code]
          setHover({
            row: {
              code: entry.code,
              name: entry.name || quote?.name || entry.code,
              secid: entry.secid,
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

    /** Self-maintained watchlist tab; codes and names both resolve through the Host. */
    function WatchView({ t, watch, quotes, query, results, onQuery, onAdd, onRemove, onSubmit, onHover, onLeave }) {
      return h('div', {
        className: 'dsh-zt-watch',
        onMouseOver: onHover,
        onMouseLeave: onLeave,
      },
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
        results.length > 0
          ? h('div', { className: 'dsh-zt-watch__suggest' },
            results.map((item) => h('button', {
              key: `${item.code}:${item.secid}`,
              type: 'button',
              className: 'dsh-zt-watch__suggestion',
              onClick: () => onAdd(item),
            },
            h('span', { className: 'dsh-zt-watch__suggestion-name' }, item.name || item.code),
            h('span', { className: 'dsh-zt-watch__suggestion-code num' }, item.code))))
          : null,
        watch.length === 0
          ? h('div', { className: 'dsh-zt-emptyfilter' }, tx(t, 'watch.empty'))
          : h('div', { className: 'dsh-zt-watch__table' },
            h('div', { className: 'dsh-zt-watch__row dsh-zt-watch__head' },
              h('span', null, tx(t, 'watch.stock')),
              h('span', { className: 'r' }, tx(t, 'watch.price')),
              h('span', { className: 'r' }, tx(t, 'watch.pct')),
              h('span', null, '')),
            watch.map((entry) => {
              const quote = quotes[entry.code]
              const name = entry.name || quote?.name || '—'
              const price = typeof quote?.price === 'number' && Number.isFinite(quote.price)
                ? quote.price.toFixed(2)
                : '—'
              return h('div', {
                key: entry.code,
                className: 'dsh-zt-watch__row',
                'data-code': entry.code,
              },
                h('div', { className: 'dsh-zt-watch__stock' },
                  h('span', { className: 'dsh-zt-watch__name' }, name),
                  h('span', { className: 'dsh-zt-watch__code num' }, entry.code),
                  entry.secid.startsWith('1.') ? h('span', { className: 'dsh-zt-watch__market' }, 'SH') : null),
                h('span', { className: 'dsh-zt-watch__price num' }, price),
                h('span', { className: `dsh-zt-watch__pct dsh-zt-pct num is-${pctClass(quote?.pct)}` }, pctText(quote?.pct)),
                h('button', {
                  type: 'button',
                  className: 'dsh-zt-watch__remove',
                  title: tx(t, 'watch.remove'),
                  'aria-label': `${tx(t, 'watch.remove')} ${name}`,
                  onClick: () => onRemove(entry.code),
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
        h('button', { type: 'button', className: 'dsh-zt-close', 'aria-label': tx(t, 'panel.close'), onClick: onClose }, '✕'))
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
          const isSynthetic = isWatch || isSprint
          const zero = isSynthetic ? (tab.count ?? 0) === 0 : tab.key !== 'b1' && tab.promoted === 0
          return h('button', {
            key: tab.key,
            type: 'button',
            role: 'tab',
            'aria-selected': isActive,
            className: `dsh-zt-tab${isActive ? ' is-active' : ''}`,
            onClick: () => onSelect(tab.key),
          },
          h('span', null, tx(t, isWatch ? 'tab.watch' : isSprint ? 'tab.sprint' : `tab.${tab.key}`)),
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
          ? tx(t, 'summary.first', { count: tab?.candidates ?? 0 })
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
        const board = tab === 'b1' || row.state === 'sealed'
          ? `<span class="dsh-zt-board is-muted">${esc(tx(t, 'board.first'))}</span>`
          : row.state === 'promoted'
            ? `<span class="dsh-zt-board"><b>${esc(tx(t, 'board.n', { n: row.lbc }))}</b></span>`
            : '<span class="dsh-zt-board">—</span>'
        return `<div class="dsh-zt-grid dsh-zt-row${grey ? ' is-grey' : ''}" data-code="${esc(row.code)}">
          <div class="dsh-zt-name">${chip}${auction}<span class="dsh-zt-name__main"><span class="dsh-zt-name__title">${esc(row.name)}</span><span class="dsh-zt-name__sub num">${sub}</span></span></div>
          <div class="dsh-zt-price num">${row.price === undefined ? '—' : row.price.toFixed(2)}</div>
          <div class="dsh-zt-pct num is-${pctClass(row.pct)}">${pctText(row.pct)}</div>
          ${board}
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

    function TimelineFloat({ t, row, rect, onLeave }) {
      const [state, setState] = React.useState({ loading: true, data: undefined, stale: false })
      const [hoverIndex, setHoverIndex] = React.useState(undefined)
      const [view, setView] = React.useState('minute')
      const [daily, setDaily] = React.useState({ loading: false, data: undefined })
      const lastRef = React.useRef(undefined)
      const chartRef = React.useRef(null)
      const refreshSec = 15

      React.useEffect(() => {
        let cancelled = false
        let last = lastRef.current !== undefined && lastRef.current.code === row.code ? lastRef.current : undefined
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
      }, [row.secid])

      React.useEffect(() => {
        if (view !== 'daily') return undefined
        let cancelled = false
        setDaily({ loading: true, data: undefined })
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

      const position = React.useMemo(() => {
        let left = rect.right + 14
        if (left + FLOAT_WIDTH > window.innerWidth - 12) {
          // No room to the right: keep the card inside the panel's right edge
          // instead of jumping across the row into the sidebar.
          left = rect.right - FLOAT_WIDTH - 14
          if (left < 12) left = Math.max(12, window.innerWidth - FLOAT_WIDTH - 12)
        }
        let top = rect.top - 6
        if (top + FLOAT_HEIGHT > window.innerHeight - 12) top = window.innerHeight - FLOAT_HEIGHT - 12
        if (top < 12) top = 12
        return { left, top }
      }, [rect])

      const points = state.data?.points ?? []
      const boundedHover = hoverIndex !== undefined && hoverIndex >= 0 && hoverIndex < points.length ? hoverIndex : undefined
      const shownIndex = boundedHover !== undefined ? boundedHover : points.length - 1
      const shown = shownIndex >= 0 ? points[shownIndex] : undefined
      const dailyRows = daily.data?.rows ?? []
      const dailyBounded = hoverIndex !== undefined && hoverIndex >= 0 && hoverIndex < dailyRows.length ? hoverIndex : undefined
      const dailyShown = dailyRows[dailyBounded !== undefined ? dailyBounded : dailyRows.length - 1]
      const dailyTone = dailyShown === undefined ? 'flat' : (Number(dailyShown.pct) >= 0 ? 'up' : 'down')
      const preClose = Number(state.data?.preClose) || (
        row.price !== undefined && typeof row.pct === 'number' && row.pct > -99
          ? row.price / (1 + row.pct / 100)
          : undefined
      )
      const priceTone = shown !== undefined && Number.isFinite(preClose)
        ? (Number(shown[1]) >= preClose ? 'up' : 'down')
        : 'flat'
      const switchView = (next) => {
        if (next === view) return
        setHoverIndex(undefined)
        setView(next)
      }

      const onChartMove = (event) => {
        const box = chartRef.current
        if (box === null) return
        const total = view === 'daily' ? dailyRows.length : points.length
        if (total === 0) return
        const bounds = box.getBoundingClientRect()
        const inner = bounds.width - 12
        if (inner <= 0) return
        const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left - 6) / inner))
        let next
        if (view === 'daily') {
          next = Math.round(ratio * (total - 1))
        } else {
          const slot = Math.round((((ratio * 288) - 6) / 276) * 240)
          next = slot
        }
        next = Math.max(0, Math.min(total - 1, next))
        setHoverIndex((previous) => (previous === next ? previous : next))
      }
      const onChartLeave = () => setHoverIndex(undefined)

      const isSprint = row.state === 'sprint'
      const isWatch = row.state === 'watch'
      const chip = isWatch
        ? tx(t, 'status.watch')
        : isSprint
          ? tx(t, 'status.sprint')
          : row.state === 'promoted'
            ? tx(t, 'status.promoted')
            : row.state === 'broken' ? tx(t, 'status.broken') : tx(t, 'status.failed')
      const chipClass = isWatch
        ? 'is-watch'
        : isSprint
          ? 'is-sprint'
          : row.state === 'promoted' ? 'is-promoted' : row.state === 'broken' ? 'is-broken' : 'is-failed'
      const meta = isWatch
        ? `${tx(t, 'float.today')} ${pctText(row.pct)}`
        : isSprint
          ? `${row.boardLabel ?? tx(t, 'col.board')} · ${tx(t, 'float.toLimit', { gap: Number(row.gapPct ?? 0).toFixed(2) })}`
          : isPromoted(row)
            ? `${tx(t, 'float.seal')} ${row.fbt ?? '—'} · ${tx(t, 'float.fund')} ${money(row.fund)}`
            : `${tx(t, 'float.yesterday', { n: row.prevLbc ?? 0 })} · ${tx(t, 'float.today')} ${pctText(row.pct)}`

      const ro = (label, value, className) => h('span', { className: 'dsh-zt-float__ro' },
        h('span', { className: 'dsh-zt-float__ro-label' }, label),
        h('b', { className: `num${className !== undefined ? ` ${className}` : ''}` }, value))

      return h('div', {
        className: 'dsh-zt-float',
        style: { left: position.left, top: position.top, width: FLOAT_WIDTH },
        onMouseLeave: onLeave,
      },
      h('div', { className: 'dsh-zt-float__head' },
        h('span', { className: 'dsh-zt-float__name' }, row.name),
        h('span', { className: 'dsh-zt-float__code num' }, row.code),
        h('span', { className: `dsh-zt-chip ${chipClass}` }, chip),
        row.auction === true
          ? h('span', { className: 'dsh-zt-chip is-auction', title: tx(t, 'status.auctionTip') }, tx(t, 'status.auction'))
          : null,
        h('span', { className: 'dsh-zt-float__spacer' }),
        h('span', { className: `dsh-zt-float__price is-${pctClass(row.pct)}` },
          h('b', { className: 'num' }, row.price === undefined ? '—' : row.price.toFixed(2)),
          h('span', { className: 'num' }, pctText(row.pct)))),
      h('div', { className: 'dsh-zt-float__views' },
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
          ? h('span', { className: 'dsh-zt-float__views-hint' }, tx(t, 'float.dailyMeta', { n: dailyRows.length || 120 }))
          : null),
      view === 'daily'
        ? h('div', { className: `dsh-zt-float__readout is-daily${dailyBounded !== undefined ? ' is-hover' : ''}` },
          ro(tx(t, 'readout.date'), dailyShown?.date ?? '—'),
          ro(tx(t, 'readout.open'), dailyShown === undefined ? '—' : Number(dailyShown.open).toFixed(2)),
          ro(tx(t, 'readout.high'), dailyShown === undefined ? '—' : Number(dailyShown.high).toFixed(2)),
          ro(tx(t, 'readout.low'), dailyShown === undefined ? '—' : Number(dailyShown.low).toFixed(2)),
          ro(tx(t, 'readout.close'), dailyShown === undefined ? '—' : Number(dailyShown.close).toFixed(2),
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
        : h('div', { className: `dsh-zt-float__readout${boundedHover !== undefined ? ' is-hover' : ''}` },
          ro(tx(t, 'readout.time'), shown?.[0] ?? '—'),
          ro(tx(t, 'readout.price'), shown === undefined ? '—' : Number(shown[1]).toFixed(2), priceTone === 'up' ? 'is-up' : priceTone === 'down' ? 'is-down' : undefined),
          ro(tx(t, 'readout.avg'), shown === undefined ? '—' : Number(shown[2]).toFixed(2)),
          ro(tx(t, 'readout.volume'), shown === undefined ? '—' : `${formatLots(shown[3])} ${tx(t, 'unit.lots')}`)),
      h('div', {
        className: 'dsh-zt-float__chart',
        ref: chartRef,
        onMouseMove: onChartMove,
        onMouseLeave: onChartLeave,
      },
      view === 'daily'
        ? daily.loading
          ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.dailyLoading'))
          : daily.data === undefined || dailyRows.length === 0
            ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.dailyError'))
            : h('div', { dangerouslySetInnerHTML: { __html: dailyChartSvg(daily.data, dailyBounded) } })
        : state.loading
          ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.loading'))
          : state.data === undefined
            ? h('div', { className: 'dsh-zt-float__placeholder' }, tx(t, 'float.error'))
            : h('div', { dangerouslySetInnerHTML: { __html: chartSvg(state.data, row, boundedHover) } })),
      view === 'daily'
        ? h('div', { className: 'dsh-zt-float__legend is-daily' },
          h('span', null, h('i', { className: 'lg-ma5' }), 'MA5'),
          h('span', null, h('i', { className: 'lg-ma10' }), 'MA10'),
          h('span', null, h('i', { className: 'lg-ma20' }), 'MA20'),
          h('span', null, h('i', { className: 'lg-vol' }), tx(t, 'chart.volume')))
        : h('div', { className: 'dsh-zt-float__legend' },
          h('span', null, h('i', { className: 'lg-price' }), tx(t, 'chart.intraday')),
          h('span', null, h('i', { className: 'lg-avg' }), tx(t, 'float.avg')),
          h('span', null, h('i', { className: 'lg-prev' }), tx(t, 'float.preClose')),
          h('span', null, h('i', { className: 'lg-vol' }), tx(t, 'chart.volume'))),
      h('div', { className: 'dsh-zt-float__meta' },
        h('span', null, meta, view === 'minute' && state.stale ? h('span', { className: 'dsh-zt-float__stale' }, ` · ${tx(t, 'float.stale')}`) : null),
        h('span', { className: 'dsh-zt-float__live' }, h('i'), tx(t, view === 'daily' ? 'float.daily' : 'float.live'))))
    }

    /** Daily candlesticks + MA5/10/20 and volume, drawn as plain SVG. */
    function dailyChartSvg(daily, hoverIndex) {
      const rows = Array.isArray(daily?.rows) ? daily.rows : []
      const width = 288
      const height = 128
      const padTop = 8
      const priceHeight = 82
      const volTop = 94
      const volHeight = 20
      const left = 6
      const right = 6
      if (rows.length === 0) return '<div class="dsh-zt-float__placeholder">—</div>'
      const closes = rows.map((item) => Number(item.close))
      const highs = rows.map((item) => Number(item.high))
      const lows = rows.map((item) => Number(item.low))
      if (![...closes, ...highs, ...lows].every(Number.isFinite)) {
        return '<div class="dsh-zt-float__placeholder">—</div>'
      }
      let min = Math.min(...lows)
      let max = Math.max(...highs)
      if (!(max > min)) {
        min *= 0.995
        max *= 1.005
      }
      const pad = (max - min) * 0.08
      min -= pad
      max += pad
      const slot = (width - left - right) / rows.length
      const x = (index) => left + (index + 0.5) * slot
      const y = (value) => padTop + (1 - (value - min) / (max - min)) * priceHeight
      const bodyWidth = Math.max(1.2, Math.min(4.5, slot * 0.62))
      const up = 'var(--dsh-zt-up)'
      const down = 'var(--dsh-zt-down)'
      const candles = rows.map((item, index) => {
        const open = Number(item.open)
        const close = Number(item.close)
        const high = Number(item.high)
        const low = Number(item.low)
        const color = close >= open ? up : down
        const top = Math.min(y(open), y(close))
        const bodyHeight = Math.max(1, Math.abs(y(open) - y(close)))
        return `<line x1="${x(index).toFixed(1)}" y1="${y(high).toFixed(1)}" x2="${x(index).toFixed(1)}" y2="${y(low).toFixed(1)}" stroke="${color}" stroke-width="0.8"/>`
          + `<rect x="${(x(index) - bodyWidth / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bodyWidth.toFixed(1)}" height="${bodyHeight.toFixed(1)}" fill="${color}" rx="0.35"/>`
      }).join('')
      const maPath = (count) => {
        const parts = []
        let started = false
        for (let index = count - 1; index < closes.length; index += 1) {
          let sum = 0
          for (let cursor = index - count + 1; cursor <= index; cursor += 1) sum += closes[cursor]
          const value = sum / count
          parts.push(`${started ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`)
          started = true
        }
        return parts.join(' ')
      }
      const ma5 = maPath(5)
      const ma10 = maPath(10)
      const ma20 = maPath(20)
      const maxVolume = Math.max(...rows.map((item) => Number(item.volume) || 0), 1)
      const barWidth = Math.max(1, slot * 0.5)
      const bars = rows.map((item, index) => {
        const volume = Number(item.volume) || 0
        const barHeight = Math.max(1, (volume / maxVolume) * volHeight)
        const color = Number(item.close) >= Number(item.open) ? up : down
        const opacity = index === hoverIndex ? '.9' : '.5'
        return `<rect x="${(x(index) - barWidth / 2).toFixed(1)}" y="${(volTop + volHeight - barHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="0.5" fill="${color}" opacity="${opacity}"/>`
      }).join('')
      const boundedHover = typeof hoverIndex === 'number' && hoverIndex >= 0 && hoverIndex < rows.length ? hoverIndex : -1
      const crosshair = boundedHover < 0 ? '' : (() => {
        const item = rows[boundedHover]
        const cx = x(boundedHover).toFixed(1)
        const cy = y(Number(item.close)).toFixed(1)
        const color = Number(item.close) >= Number(item.open) ? up : down
        return `<line x1="${cx}" y1="${padTop}" x2="${cx}" y2="${(volTop + volHeight).toFixed(1)}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.8" stroke-dasharray="2 2" opacity=".65"/>`
          + `<line x1="${left}" y1="${cy}" x2="${(width - right).toFixed(1)}" y2="${cy}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.7" stroke-dasharray="2 3" opacity=".35"/>`
          + `<circle cx="${cx}" cy="${cy}" r="2.4" fill="${color}" stroke="var(--dsw-alias-bg-layer-1)" stroke-width="1"/>`
      })()
      const grid = [0.25, 0.5, 0.75].map((ratio) => {
        const gy = (padTop + ratio * priceHeight).toFixed(1)
        return `<line x1="${left}" y1="${gy}" x2="${width - right}" y2="${gy}" stroke="var(--dsw-alias-border-l1)" stroke-width="1"/>`
      }).join('')
      const label = (text, lx, ly, anchor) => `<text x="${lx}" y="${ly}" fill="var(--dsw-alias-label-secondary)" font-size="7.5" text-anchor="${anchor ?? 'start'}">${text}</text>`
      const firstDate = String(rows[0].date).slice(5)
      const lastDate = String(rows[rows.length - 1].date).slice(5)
      return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="daily candlesticks">
        ${grid}
        <path d="${ma20}" fill="none" stroke="#a855f7" stroke-width="0.85" opacity=".85"/>
        <path d="${ma10}" fill="none" stroke="#4d6bfe" stroke-width="0.85" opacity=".85"/>
        <path d="${ma5}" fill="none" stroke="var(--dsh-zt-warn)" stroke-width="0.95" opacity=".95"/>
        ${candles}
        ${bars}
        ${crosshair}
        ${label(max.toFixed(2), left + 1, 12)}
        ${label(min.toFixed(2), left + 1, padTop + priceHeight - 2)}
        ${label(firstDate, left, height - 3)}
        ${label(lastDate, width - right, height - 3, 'end')}
      </svg>`
    }

    /** Minute line + average + previous close, drawn as plain SVG. */
    function chartSvg(timeline, row, hoverIndex) {
      const points = timeline?.points ?? []
      const derivedPreClose = row !== undefined && typeof row.price === 'number' && typeof row.pct === 'number' && row.pct > -99
        ? row.price / (1 + row.pct / 100)
        : 0
      const preClose = Number(timeline?.preClose) || derivedPreClose
      const width = 288
      const height = 128
      const padTop = 8
      const priceHeight = 84
      const volTop = padTop + priceHeight + 4
      const volHeight = 18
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
      const bars = points.map((point, index) => {
        const volume = Number(point[3]) || 0
        const barHeight = Math.max(1, (volume / maxVolume) * volHeight)
        const previous = index === 0 ? preClose : Number(points[index - 1][1])
        const fill = Number(point[1]) >= previous ? 'var(--dsh-zt-up)' : 'var(--dsh-zt-down)'
        const opacity = index === boundedHover ? '.9' : '.55'
        return `<rect x="${(x(index) - 0.9).toFixed(1)}" y="${(volTop + volHeight - barHeight).toFixed(1)}" width="1.8" height="${barHeight.toFixed(1)}" rx="0.6" fill="${fill}" opacity="${opacity}"/>`
      }).join('')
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
        return `<line x1="${cx}" y1="${padTop}" x2="${cx}" y2="${(volTop + volHeight).toFixed(1)}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.8" stroke-dasharray="2 2" opacity=".6"/>${dotPrice}${dotAvg}`
      })()
      const grid = [0.25, 0.5, 0.75].map((ratio) => {
        const gy = (padTop + ratio * priceHeight).toFixed(1)
        return `<line x1="6" y1="${gy}" x2="${width - 6}" y2="${gy}" stroke="var(--dsw-alias-border-l1)" stroke-width="1"/>`
      }).join('')
      const label = (text, lx, ly, anchor) => `<text x="${lx}" y="${ly}" fill="var(--dsw-alias-label-secondary)" font-size="8.5" text-anchor="${anchor ?? 'start'}">${text}</text>`
      return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="intraday">
        ${grid}
        <line x1="6" y1="${y(preClose).toFixed(1)}" x2="${width - 6}" y2="${y(preClose).toFixed(1)}" stroke="var(--dsw-alias-label-secondary)" stroke-width="0.8" stroke-dasharray="3 3" opacity=".55"/>
        <path d="${areaPath}" fill="${color}" opacity=".1"/>
        <path d="${avgPath}" fill="none" stroke="var(--dsh-zt-warn)" stroke-width="1" opacity=".9"/>
        <path d="${pricePath}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${x(closes.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="2.2" fill="${color}"/>
        ${bars}
        ${crosshair}
        ${label(max.toFixed(2), 7, 14)}
        ${label(min.toFixed(2), 7, padTop + priceHeight - 2)}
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

    function readStoredTab() {
      try {
        const value = window.localStorage?.getItem(`${PACKAGE}:tab`)
        return typeof value === 'string' && /^(b[1-7]|watch)$/.test(value) ? value : 'b2'
      } catch {
        return 'b2'
      }
    }
    function storeTab(key) {
      try { window.localStorage?.setItem(`${PACKAGE}:tab`, key) } catch { /* storage is optional */ }
    }

    /** Direct-code market guess; the search result's QuoteID is preferred. */
    function secidForCode(code) {
      return /^6/.test(String(code)) ? `1.${code}` : `0.${code}`
    }

    function readWatchlist() {
      try {
        const raw = window.localStorage?.getItem(WATCH_KEY)
        const parsed = raw === null || raw === undefined ? [] : JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        const seen = new Set()
        const list = []
        for (const item of parsed) {
          const code = String(item?.code ?? '')
          if (!/^\d{6}$/.test(code) || seen.has(code)) continue
          seen.add(code)
          list.push({
            code,
            name: typeof item?.name === 'string' ? item.name : '',
            secid: typeof item?.secid === 'string' && /^\d\.\d{6}$/.test(item.secid)
              ? item.secid
              : secidForCode(code),
          })
          if (list.length >= 80) break
        }
        return list
      } catch {
        return []
      }
    }
    function storeWatchlist(list) {
      try { window.localStorage?.setItem(WATCH_KEY, JSON.stringify(list)) } catch { /* storage is optional */ }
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
.dsh-zt-trigger__badge {
  font-size: 10px; line-height: 1; padding: 3px 5px; border-radius: 5px; font-weight: 600;
  color: var(--dsw-alias-state-error-primary, #e5484d);
  background: rgba(229,72,77,.1);
}
.dsh-zt-trigger__chev { display: inline-flex; color: var(--dsw-alias-label-secondary, #6b7280); transition: transform .15s ease; }
.dsh-zt-trigger.is-open .dsh-zt-trigger__chev { transform: rotate(180deg); }

.dsh-zt-panel {
  position: fixed; z-index: 120; display: flex; flex-direction: column; overflow: hidden;
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #1d2129);
  border: 1px solid var(--dsw-alias-border-l1, #e4e6eb); border-radius: 14px;
  box-shadow: 0 24px 64px rgba(15,23,42,.18), 0 3px 10px rgba(15,23,42,.08);
  animation: dsh-zt-drop .16s cubic-bezier(.2,.8,.3,1);
}
@keyframes dsh-zt-drop { from { opacity: 0; transform: translateY(-6px) scale(.995); } to { opacity: 1; transform: none; } }

.dsh-zt-head { display: flex; align-items: center; gap: 9px; padding: 10px 14px 8px; flex: none; }
.dsh-zt-head__mark {
  width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; flex: none; color: #fff;
  background: var(--dsw-alias-state-error-primary, #e5484d);
}
.dsh-zt-head__title { font-size: 13.5px; font-weight: 650; }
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
.dsh-zt-watch__suggestion-code { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 10px; }
.dsh-zt-watch__table { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; }
.dsh-zt-watch__row {
  display: grid; grid-template-columns: minmax(0, 1fr) 90px 90px 32px;
  align-items: center; gap: 8px; height: 40px; padding: 0 4px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-watch__head {
  height: 30px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
  font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
}
.dsh-zt-watch__stock { display: flex; align-items: center; gap: 7px; min-width: 0; }
.dsh-zt-watch__name {
  font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dsh-zt-watch__code { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-watch__market {
  font-size: 8.5px; line-height: 1; padding: 2px 4px; border-radius: 3px;
  color: var(--dsw-alias-label-secondary, #6b7280); background: var(--dsw-alias-bg-layer-2, #eef0f4);
}
.dsh-zt-watch__price { text-align: right; font-size: 12px; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-watch__pct { text-align: right; font-size: 12px; }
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
.dsh-zt-sprint { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; border-top: 1px solid var(--dsw-alias-border-l1, #e4e6eb); }
.dsh-zt-sprint__row {
  display: grid; grid-template-columns: 200px 64px 72px 72px minmax(0, 1fr);
  align-items: center; gap: 8px; height: 42px; padding: 0 4px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e4e6eb);
}
.dsh-zt-sprint__row > * { min-width: 0; }
.dsh-zt-sprint__row:not(.dsh-zt-sprint__head):hover { background: var(--dsw-alias-bg-layer-2, #eef0f4); }
.dsh-zt-sprint__head {
  height: 30px; font-size: 10px; color: var(--dsw-alias-label-secondary, #6b7280);
  position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1, #fff);
}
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
.dsh-zt-rows { min-width: 860px; }
.dsh-zt-grid { display: grid; grid-template-columns: 208px 78px 84px 62px minmax(240px, 1fr) 70px 86px; align-items: center; min-width: 860px; }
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
.dsh-zt-float__views-hint { margin-left: auto; font-size: 9px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }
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
.dsh-zt-float__ro { display: inline-flex; align-items: baseline; gap: 3px; min-width: 0; }
.dsh-zt-float__ro-label { color: var(--dsw-alias-label-secondary, #6b7280); }
.dsh-zt-float__ro b { font-size: 10.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2129); }
.dsh-zt-float__ro b.is-up { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-zt-float__ro b.is-down { color: var(--dsw-alias-state-success-primary, #0d9f74); }
.dsh-zt-float__chart { position: relative; padding: 2px 6px 0; min-height: 128px; cursor: crosshair; }
.dsh-zt-float__chart svg { display: block; width: 100%; height: auto; }
.dsh-zt-float__placeholder { display: grid; place-items: center; height: 120px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; }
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

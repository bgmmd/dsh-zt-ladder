/**
 * Host half of the `dsh-zt-ladder` bundle.
 *
 * Owns every outbound request and every cache; the Client only reads same-origin
 * JSON. Three routes:
 *
 * - `ladder`   — today's limit-up pool, the previous session's pool, today's
 *                broken-seal pool, live quotes for the failed candidates and the
 *                promotion reasons, assembled into the seven ladder tabs;
 * - `timeline` — one stock's intraday minute line for the hover popover;
 * - `meta`     — trading dates, market status and source health.
 *
 * Data sources are public and unofficial (Eastmoney, XuanGuBao, 10jqka,
 * Tencent). Every fetch is bounded, retried once, deduplicated and cached for
 * the interval the Loader row configures.
 *
 * @module dsh-zt-ladder
 */

/** Same-origin JSON namespace owned by this plugin. */
const ROUTE_PREFIX = '/dsh-zt-ladder/api'
/** Every accepted body is a small JSON object. */
const MAX_BODY_BYTES = 32 * 1024

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const EM_UT = '7eea3edcaed734bea9cbfc24409ed989'
const HEADERS_EM = { 'user-agent': UA, referer: 'https://quote.eastmoney.com/ztb/detail', accept: '*/*' }
const HEADERS_EM_HIS = { ...HEADERS_EM, referer: 'https://quote.eastmoney.com/' }
const HEADERS_THS = {
  'user-agent': UA,
  referer: 'https://data.10jqka.com.cn/datacenterph/limitup/limtupInfo.html',
  accept: '*/*',
}
const HEADERS_XGB = { 'user-agent': UA, accept: '*/*' }
const HEADERS_TX = { 'user-agent': UA, accept: '*/*' }
const HEADERS_SINA = { 'user-agent': UA, referer: 'https://finance.sina.com.cn/', accept: '*/*' }
const TENCENT_MINUTE = 'https://ifzq.gtimg.cn/appstock/app/minute/query'
const TENCENT_KLINE = 'https://ifzq.gtimg.cn/appstock/app/fqkline/get'
const TENCENT_KLINE_FALLBACK = 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get'
const SINA_MINUTE = 'https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketDataService.getKLineData'

/** Ladder levels; `b7` aggregates six boards and above. */
const LEVELS = [
  { key: 'b1', label: '首板', level: 0 },
  { key: 'b2', label: '二板', level: 2 },
  { key: 'b3', label: '三板', level: 3 },
  { key: 'b4', label: '四板', level: 4 },
  { key: 'b5', label: '五板', level: 5 },
  { key: 'b6', label: '六板', level: 6 },
  { key: 'b7', label: '七板+', level: 7 },
]

/** Defaults merged under the Loader row's `config`. */
const DEFAULTS = {
  autoRefreshSec: 3,
  includeBJ: true,
  tabs: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'],
  ladderCacheMs: 2500,
  timelineCacheMs: 10000,
  reasonRefreshSec: 60,
  httpTimeoutMs: 8000,
  maxReasonLength: 160,
  proxy: '',
}

/** Services this bundle needs before it activates. */
export const inject = ['webServer']

/** Module-level caches: one Host process, one user. */
const calendarCache = { at: 0, dates: [] }
const reasonCache = { at: 0, key: '', map: new Map() }
const ladderCache = { at: 0, data: undefined }
const sprintCache = { at: 0, data: undefined }
const SPRINT_GAP_PCT = 4
const SPRINT_LIMIT = 40
const limitDownCache = { date: '', at: 0, data: undefined, seen: new Map() }
let limitDownInflight
const timelineCache = new Map()
const timelineInflight = new Map()
const dailyCache = new Map()
const dailyInflight = new Map()
let timelineActive = 0
const timelineWaiters = []
let ladderInflight
let sprintInflight
/** Eastmoney's trends endpoint is skipped for a while after a socket reset. */
let emTimelineBlockedUntil = 0
/** Tencent's WAF answers 501 for a while after too many requests; back off. */
let tencentBlockedUntil = 0

/**
 * Register the plugin routes.
 * @param ctx - the plugin context.
 * @param config - the Loader row config, merged over {@link DEFAULTS}.
 */
export function apply(ctx, config) {
  const settings = resolveConfig(config)
  const handlers = {
    ladder: (body) => ladderOf(settings, body),
    timeline: (body) => timelineOf(settings, body),
    meta: () => metaOf(settings),
    search: (body) => searchOf(settings, body),
    watch: (body) => watchOf(settings, body),
    sprint: () => sprintOf(settings),
    limitdown: () => limitDownOf(settings),
    daily: (body) => dailyOf(settings, body),
  }
  for (const [action, run] of Object.entries(handlers)) {
    ctx.effect(
      () => ctx.webServer.register({
        kind: 'exact',
        path: `${ROUTE_PREFIX}/${action}`,
        handler: (request, response) => serve(ctx, action, run, request, response),
      }),
      `dsh-zt-ladder: ${action} route`,
    )
  }
}

/** Run one request: guard, parse, dispatch, reply. */
async function serve(ctx, action, run, request, response) {
  try {
    if (request.method !== 'POST') {
      return writeJson(response, 405, { ok: false, error: 'method-not-allowed' })
    }
    if (!isTrustedRequest(ctx, request)) {
      return writeJson(response, 403, { ok: false, error: 'forbidden' })
    }
    if (!String(request.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) {
      return writeJson(response, 415, { ok: false, error: 'unsupported-media-type' })
    }
    const body = await readJsonBody(request)
    if (body === undefined) {
      return writeJson(response, 400, { ok: false, error: 'invalid-body' })
    }
    const payload = await run(body)
    writeJson(response, 200, payload)
  } catch (error) {
    writeJson(response, 500, { ok: false, error: 'internal-error', action, detail: describe(error) })
  }
}

// ---------------------------------------------------------------------------
// Ladder
// ---------------------------------------------------------------------------

/** Cached, single-flight ladder load. */
async function ladderOf(settings, body) {
  const force = body !== null && typeof body === 'object' && body.force === true
  const now = Date.now()
  if (!force && ladderCache.data !== undefined && now - ladderCache.at < settings.ladderCacheMs) {
    return ladderCache.data
  }
  if (ladderInflight !== undefined) return ladderInflight
  ladderInflight = loadLadder(settings).finally(() => {
    ladderInflight = undefined
  })
  return ladderInflight
}

/** Fetch everything, assemble, patch live quotes for the grey rows. */
async function loadLadder(settings) {
  const now = Date.now()
  const dates = await resolveDates(settings, now)
  const [todayPoolRaw, prevPoolRaw, zbPoolRaw] = await Promise.all([
    fetchPool(settings, dates.dataDate),
    fetchPool(settings, dates.prevDate),
    fetchZbPool(settings, dates.dataDate),
  ])
  const todayPool = filterPools(todayPoolRaw, settings)
  const prevPool = filterPools(prevPoolRaw, settings)
  const zbPool = filterPools(zbPoolRaw, settings)

  let reasonMap = new Map()
  let reasonError
  try {
    reasonMap = await reasonMapOf(settings, dates)
  } catch (error) {
    reasonError = describe(error)
  }

  const assembled = assembleLadder({
    todayPool, prevPool, zbPool, reasonMap, settings,
    dates, now,
  })

  const greySecids = assembled.rows
    .filter((row) => row.state === 'failed' || row.state === 'broken')
    .map((row) => row.secid)
  if (greySecids.length > 0) {
    try {
      const quotes = await fetchQuotes(settings, greySecids)
      for (const row of assembled.rows) {
        const quote = quotes.get(row.code)
        if (quote !== undefined) {
          row.price = quote.price
          row.pct = quote.pct
        }
      }
    } catch {
      // Grey rows keep `undefined` price/pct; the Client renders an em dash.
    }
  }

  const data = {
    ok: true,
    tradeDate: formatYmd(dates.dataDate),
    prevTradeDate: formatYmd(dates.prevDate),
    todayDate: formatYmd(dates.todayDate),
    previousSession: dates.previousSession === true,
    fetchedAt: Date.now(),
    marketOpen: dates.marketOpen,
    marketStatus: dates.marketStatus,
    stats: assembled.stats,
    tabs: assembled.tabs,
    rows: assembled.rows,
    autoRefreshSec: settings.autoRefreshSec,
    timelineRefreshSec: settings.timelineRefreshSec,
    reasonSources: reasonMap.size,
    reasonError,
  }
  ladderCache.at = Date.now()
  ladderCache.data = data
  return data
}

/**
 * Pure assembly of the seven tabs from the three pools.
 * Exported for unit tests.
 */
export function assembleLadder({ todayPool, prevPool, zbPool, reasonMap = new Map(), settings = DEFAULTS, dates, now = Date.now() }) {
  const todayByCode = new Map((todayPool ?? []).map((item) => [String(item.c), item]))
  const zbByCode = new Map((zbPool ?? []).map((item) => [String(item.c), item]))
  const rows = []
  const tabs = []
  const wanted = new Set(Array.isArray(settings.tabs) && settings.tabs.length > 0 ? settings.tabs : DEFAULTS.tabs)

  const firstBoards = (todayPool ?? []).filter((item) => item.lbc === 1)
  if (wanted.has('b1')) {
    tabs.push({ key: 'b1', label: '首板', candidates: firstBoards.length, promoted: firstBoards.length })
    for (const item of firstBoards) {
      rows.push(todayRow(item, { tab: 'b1', state: 'sealed', prevLbc: 0, reasonMap, settings }))
    }
  }

  for (const meta of LEVELS) {
    if (meta.key === 'b1' || !wanted.has(meta.key)) continue
    const isTop = meta.key === 'b7'
    const candidates = (prevPool ?? []).filter((item) => (isTop ? item.lbc >= 6 : item.lbc === meta.level - 1))
    let promotedCount = 0
    const tabRows = []
    for (const candidate of candidates) {
      const code = String(candidate.c)
      const live = todayByCode.get(code)
      const promoted = live !== undefined && (isTop ? live.lbc >= 7 : live.lbc === meta.level)
      const broken = zbByCode.get(code)
      const state = promoted ? 'promoted' : broken !== undefined ? 'broken' : 'failed'
      if (promoted) promotedCount += 1
      tabRows.push(promoted
        ? todayRow(live, { tab: meta.key, state, prevLbc: candidate.lbc, reasonMap, settings })
        : candidateRow(candidate, { tab: meta.key, state, broken, reasonMap, settings }))
    }
    tabs.push({ key: meta.key, label: meta.label, candidates: candidates.length, promoted: promotedCount })
    rows.push(...sortTabRows(tabRows))
  }

  if (wanted.has('b1')) {
    const b1Rows = rows.filter((row) => row.tab === 'b1')
    for (let i = rows.length - 1; i >= 0; i -= 1) if (rows[i].tab === 'b1') rows.splice(i, 1)
    rows.unshift(...sortTabRows(b1Rows))
  }

  const maxBoard = (todayPool ?? []).reduce((max, item) => Math.max(max, Number(item.lbc) || 0), 0)
  return {
    tabs,
    rows,
    stats: {
      limitUp: (todayPool ?? []).length,
      broken: (zbPool ?? []).length,
      prevLimitUp: (prevPool ?? []).length,
      maxBoard,
    },
  }
}

/** Today's pool row (sealed or promoted). */
function todayRow(item, { tab, state, prevLbc, reasonMap, settings }) {
  const reason = reasonOf(item, reasonMap, settings)
  return {
    code: String(item.c),
    name: item.n,
    market: item.m,
    secid: `${item.m}.${item.c}`,
    tab,
    state,
    price: round(item.p / 1000),
    pct: round(item.zdp),
    lbc: item.lbc,
    prevLbc,
    fbt: shortTime(item.fbt),
    fbtValue: item.fbt,
    auction: isAuctionSeal(item.fbt),
    fund: item.fund,
    amount: item.amount,
    turnover: round(item.hs),
    industry: item.hybk,
    zttj: item.zttj,
    reason: reason.text,
    reasonSource: reason.source,
    plates: reason.plates,
  }
}

/** Yesterday's candidate row; price/pct are filled from the quote pass. */
function candidateRow(item, { tab, state, broken, reasonMap, settings }) {
  const reason = reasonOf(item, reasonMap, settings)
  return {
    code: String(item.c),
    name: item.n,
    market: item.m,
    secid: `${item.m}.${item.c}`,
    tab,
    state,
    price: undefined,
    pct: undefined,
    lbc: 0,
    prevLbc: item.lbc,
    fbt: undefined,
    fbtValue: undefined,
    fund: undefined,
    amount: item.amount,
    turnover: round(item.hs),
    industry: item.hybk,
    zttj: item.zttj,
    prevFbt: shortTime(item.fbt),
    todayZbc: broken?.zbc,
    reason: reason.text,
    reasonSource: reason.source,
    plates: reason.plates,
  }
}

/** Promoted first by seal time, then the rest by today's gain. */
export function sortTabRows(rows) {
  const promoted = rows.filter((row) => row.state === 'promoted' || row.state === 'sealed')
  const rest = rows.filter((row) => row.state !== 'promoted' && row.state !== 'sealed')
  promoted.sort((a, b) => (a.fbtValue ?? 999999) - (b.fbtValue ?? 999999))
  rest.sort((a, b) => (b.pct ?? -999) - (a.pct ?? -999))
  return [...promoted, ...rest]
}

/** Resolve the reason and plate tags with source fallback. */
function reasonOf(item, reasonMap, settings) {
  const hit = reasonMap.get(String(item.c))
  if (hit !== undefined && typeof hit.text === 'string' && hit.text !== '') {
    return {
      text: truncate(hit.text, settings.maxReasonLength),
      source: hit.source,
      plates: Array.isArray(hit.plates) ? hit.plates.slice(0, 6) : [],
    }
  }
  return {
    text: typeof item.hybk === 'string' ? item.hybk : '',
    source: 'eastmoney-industry',
    plates: [],
  }
}

// ---------------------------------------------------------------------------
// Reasons: XuanGuBao → 10jqka → Eastmoney industry
// ---------------------------------------------------------------------------

async function reasonMapOf(settings, dates) {
  const key = `${dates.dataDate}:${dates.prevDate}`
  const ttl = Math.max(10, settings.reasonRefreshSec) * 1000
  if (reasonCache.map.size > 0 && reasonCache.key === key && Date.now() - reasonCache.at < ttl) {
    return reasonCache.map
  }

  const [xgb, thsToday, thsPrev] = await Promise.all([
    fetchXgb(settings).catch(() => []),
    fetchThs(settings, dates.dataDate).catch(() => []),
    fetchThs(settings, dates.prevDate).catch(() => []),
  ])

  const map = new Map()
  for (const item of [...thsPrev, ...thsToday]) {
    const code = String(item?.code ?? '')
    const text = typeof item?.reason_type === 'string' ? item.reason_type.trim() : ''
    if (code !== '' && text !== '') {
      map.set(code, { text, source: '10jqka', plates: [] })
    }
  }
  for (const item of xgb) {
    const code = String(item?.symbol ?? '').split('.')[0]
    if (code === '') continue
    const reason = item?.surge_reason
    const text = typeof reason?.stock_reason === 'string' ? reason.stock_reason.trim() : ''
    const plates = Array.isArray(reason?.related_plates)
      ? reason.related_plates
        .map((plate) => (typeof plate?.plate_name === 'string' ? plate.plate_name.trim() : ''))
        .filter((name) => name !== '')
        .slice(0, 2)
      : []
    if (text !== '') map.set(code, { text, source: 'xuangubao', plates })
    else if (plates.length > 0) map.set(code, { text: plates.join(' / '), source: 'xuangubao', plates })
  }

  reasonCache.at = Date.now()
  reasonCache.key = key
  reasonCache.map = map
  return map
}

async function fetchXgb(settings) {
  const url = 'https://flash-api.xuangubao.cn/api/pool/detail?pool_name=limit_up'
  const json = await getJson(url, HEADERS_XGB, settings.httpTimeoutMs)
  return Array.isArray(json?.data) ? json.data : []
}

async function fetchThs(settings, date) {
  const fields = '199112,10,9001,330323,330324,330325,9002,330329,133971,133970,1968584,3475914,9003,9004,330339'
  const url = `https://data.10jqka.com.cn/dataapi/limit_up/limit_up_pool?page=1&limit=200&field=${fields}&filter=HS,GEM2STAR&order_field=330324&order_type=0&date=${date}`
  const json = await getJson(url, HEADERS_THS, settings.httpTimeoutMs)
  if (json?.status_code !== 0) return []
  return Array.isArray(json?.data?.info) ? json.data.info : []
}

// ---------------------------------------------------------------------------
// Trading calendar and dates
// ---------------------------------------------------------------------------

/** One trading day as `YYYYMMDD`, resolved from the index daily bars. */
async function resolveDates(settings, now) {
  const calendar = await tradingCalendar(settings)
  const parts = shanghaiParts(now)
  const today = parts.ymd
  const last = calendar[calendar.length - 1]
  let dataDate
  let prevDate
  if (last === today) {
    dataDate = today
    prevDate = calendar[calendar.length - 2]
  } else if (parts.weekday && parts.minutes >= 555 && today > last) {
    // From the opening call auction on, probe today's pool on every refresh so
    // the auction result appears as soon as the source publishes it (09:25).
    const probe = await fetchPool(settings, today).catch(() => [])
    if (probe.length > 0) {
      dataDate = today
      prevDate = last
    } else {
      dataDate = last
      prevDate = calendar[calendar.length - 2]
    }
  } else {
    dataDate = last
    prevDate = calendar[calendar.length - 2]
  }
  if (typeof dataDate !== 'string' || typeof prevDate !== 'string') {
    throw new Error('trading calendar unavailable')
  }
  const marketStatus = marketStatusOf(parts)
  return {
    dataDate,
    prevDate,
    todayDate: today,
    previousSession: dataDate !== today,
    marketStatus,
    marketOpen: marketStatus === 'open',
    minutes: parts.minutes,
  }
}

/** Market phase from the Shanghai clock only; independent of the data date. */
export function marketStatusOf(parts) {
  if (!parts.weekday) return 'closed'
  if (parts.minutes < 555) return 'preopen'
  if (parts.minutes <= 905) return 'open'
  return 'closed'
}

async function tradingCalendar(settings) {
  const now = Date.now()
  if (calendarCache.dates.length > 0 && now - calendarCache.at < 10 * 60 * 1000) {
    return calendarCache.dates
  }
  let dates = []
  try {
    dates = await tencentCalendar(settings)
  } catch {
    dates = []
  }
  if (dates.length === 0) {
    dates = await eastmoneyCalendar(settings)
  }
  if (dates.length === 0) throw new Error('cannot resolve trading days')
  dates.sort()
  calendarCache.at = now
  calendarCache.dates = dates
  return dates
}

async function tencentCalendar(settings) {
  for (const base of [TENCENT_KLINE, TENCENT_KLINE_FALLBACK]) {
    try {
      const json = await getJson(`${base}?param=sh000001,day,,,12,qfq`, HEADERS_TX, settings.httpTimeoutMs)
      const rows = json?.data?.sh000001?.day
      if (Array.isArray(rows) && rows.length > 0) {
        return rows
          .map((row) => String(row?.[0] ?? '').replaceAll('-', ''))
          .filter((date) => /^\d{8}$/.test(date))
      }
    } catch {
      // Try the other Tencent host, then the Eastmoney calendar.
    }
  }
  return []
}

async function eastmoneyCalendar(settings) {
  const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?fields1=f1%2Cf2%2Cf3%2Cf4%2Cf5%2Cf6&fields2=f51%2Cf52%2Cf53&klt=101&fqt=1&secid=1.000001&beg=20260101&end=20500101&lmt=30&ut=${EM_UT}`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  const klines = json?.data?.klines
  if (!Array.isArray(klines)) return []
  return klines
    .map((line) => String(line).split(',')[0].replaceAll('-', ''))
    .filter((date) => /^\d{8}$/.test(date))
}

function shanghaiParts(now) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  })
  const parts = {}
  for (const part of formatter.formatToParts(new Date(now))) parts[part.type] = part.value
  const weekday = parts.weekday !== 'Sat' && parts.weekday !== 'Sun'
  return {
    ymd: `${parts.year}${parts.month}${parts.day}`,
    weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

// ---------------------------------------------------------------------------
// Pool / quote / timeline fetchers
// ---------------------------------------------------------------------------

/** Full limit-up pool for one trade date. */
async function fetchPool(settings, date) {
  const url = `https://push2ex.eastmoney.com/getTopicZTPool?ut=${EM_UT}&dpt=wz.ztzt&Pageindex=0&pagesize=500&sort=fbt%3Aasc&date=${date}`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return Array.isArray(json?.data?.pool) ? json.data.pool : []
}

/** Full broken-seal pool for one trade date. */
async function fetchZbPool(settings, date) {
  const url = `https://push2ex.eastmoney.com/getTopicZBPool?ut=${EM_UT}&dpt=wz.ztzt&Pageindex=0&pagesize=500&sort=fbt%3Aasc&date=${date}`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return Array.isArray(json?.data?.pool) ? json.data.pool : []
}

/** Batch live quotes; 60 ids per request. */
async function fetchQuotes(settings, secids) {
  const map = new Map()
  const unique = [...new Set(secids)]
  for (let i = 0; i < unique.length; i += 60) {
    const chunk = unique.slice(i, i + 60)
    const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&secids=${chunk.join(',')}&fields=f2,f3,f12,f13,f14&ut=fa5fd1943c7b386f172d6893dbfba10b`
    const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
    for (const row of json?.data?.diff ?? []) {
      if (typeof row?.f2 === 'number' && Number.isFinite(row.f2)) {
        map.set(String(row.f12), {
          price: round(row.f2),
          pct: round(row.f3),
          name: typeof row.f14 === 'string' ? row.f14 : undefined,
        })
      }
    }
  }
  return map
}

/**
 * Eastmoney symbol search, used by the watchlist add box. Free-text input
 * (code, name or pinyin) is resolved to A-share `{ code, name, secid }` rows.
 */
async function searchStocks(settings, query) {
  const text = String(query ?? '').trim()
  if (text === '' || text.length > 40) return []
  const url = `https://searchapi.eastmoney.com/api/suggest/get?input=${encodeURIComponent(text)}&type=14&token=D43BF722C8E33BDC906FB84D85E326E8&count=10`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  const rows = json?.QuotationCodeTable?.Data
  if (!Array.isArray(rows)) return []
  const results = []
  for (const item of rows) {
    const code = String(item?.Code ?? '')
    const secid = String(item?.QuoteID ?? '')
    if (!/^\d{6}$/.test(code) || !/^\d\.\d{6}$/.test(secid)) continue
    if (String(item?.Classify ?? '') !== 'AStock') continue
    if (results.some((entry) => entry.code === code && entry.secid === secid)) continue
    results.push({ code, name: String(item?.Name ?? ''), secid })
    if (results.length >= 8) break
  }
  return results
}

async function searchOf(settings, body) {
  try {
    return { ok: true, results: await searchStocks(settings, body?.query) }
  } catch (error) {
    return { ok: false, error: 'search', detail: describe(error) }
  }
}

/** Batch quotes for the watchlist; names fill in after a direct code add. */
async function watchOf(settings, body) {
  const raw = Array.isArray(body?.secids) ? body.secids : []
  const secids = [...new Set(raw.map((value) => String(value)))]
    .filter((value) => /^\d\.\d{6}$/.test(value))
    .slice(0, 80)
  if (secids.length === 0) return { ok: true, quotes: [] }
  try {
    const map = await fetchQuotes(settings, secids)
    const quotes = secids.map((secid) => {
      const code = secid.slice(2)
      const hit = map.get(code)
      return {
        code,
        secid,
        name: hit?.name,
        price: hit?.price,
        pct: hit?.pct,
      }
    })
    return { ok: true, quotes }
  } catch (error) {
    return { ok: false, error: 'quotes', detail: describe(error) }
  }
}

/* ---------------------------------------------------------------------------
 * Sprint (about to seal)
 * ------------------------------------------------------------------------- */

/** Daily price limit ratio: main 10%, ChiNext/STAR 20%, BSE 30%, main ST 5%. */
export function limitRatioOf(code, name) {
  const text = String(name ?? '')
  if (/^(4|8|920)/.test(String(code))) return 0.30
  if (/^(300|301|688|689)/.test(String(code))) return 0.20
  if (/ST/i.test(text)) return 0.05
  return 0.10
}

/** Exchange limit price: previous close × (1 + ratio), rounded to a cent. */
export function limitPriceOf(prevClose, ratio) {
  return Math.round(Number(prevClose) * (1 + Number(ratio)) * 100) / 100
}

/** `1` → 首板, `2` → 二板 … `7` → 七板+. */
export function sprintBoardLabel(level) {
  const value = Number(level)
  if (!Number.isFinite(value) || value <= 1) return '首板'
  return ['首板', '二板', '三板', '四板', '五板', '六板', '七板+'][Math.min(7, Math.round(value)) - 1]
}

/** Top gainers of the whole A-share market, enough to contain every near-limit stock. */
async function fetchTopGainers(settings) {
  const url = 'https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=200&po=1&np=1&fltt=2&invt=2&fid=f3'
    + '&fs=m:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048'
    + '&fields=f2,f3,f12,f13,f14,f18,f100'
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return Array.isArray(json?.data?.diff) ? json.data.diff : []
}

/** Cached, single-flight sprint load. */
async function sprintOf(settings) {
  const now = Date.now()
  if (sprintCache.data !== undefined && now - sprintCache.at < 2000) return sprintCache.data
  if (sprintInflight !== undefined) return sprintInflight
  sprintInflight = loadSprint(settings)
    .then((data) => {
      if (data?.ok === true) {
        sprintCache.at = Date.now()
        sprintCache.data = data
      }
      return data
    })
    .catch((error) => ({ ok: false, error: 'sprint', detail: describe(error) }))
    .finally(() => {
      sprintInflight = undefined
    })
  return sprintInflight
}

async function loadSprint(settings) {
  const dates = await resolveDates(settings, Date.now())
  const [todayPool, prevPool, gainers] = await Promise.all([
    fetchPool(settings, dates.dataDate).catch(() => []),
    fetchPool(settings, dates.prevDate).catch(() => []),
    fetchTopGainers(settings),
  ])
  let reasonMap = new Map()
  try {
    reasonMap = await reasonMapOf(settings, dates)
  } catch {
    // Without reasons the list still works; reason/theme fall back to industry.
  }

  const todayCodes = new Set(todayPool.map((item) => String(item.c)))
  const prevByCode = new Map(prevPool.map((item) => [String(item.c), item]))
  const rows = []
  for (const item of gainers) {
    const code = String(item?.f12 ?? '')
    if (!/^\d{6}$/.test(code) || todayCodes.has(code)) continue
    if (!settings.includeBJ && /^(4|8|920)/.test(code)) continue
    const price = Number(item?.f2)
    const prevClose = Number(item?.f18)
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(prevClose) || prevClose <= 0) continue
    const name = String(item?.f14 ?? '')
    const ratio = limitRatioOf(code, name)
    const limitPrice = limitPriceOf(prevClose, ratio)
    if (!(price < limitPrice)) continue
    const gapPct = ((limitPrice - price) / prevClose) * 100
    if (!(gapPct > 0 && gapPct <= SPRINT_GAP_PCT)) continue

    const prev = prevByCode.get(code)
    const prevLbc = prev !== undefined ? Number(prev.lbc) : 0
    const level = Number.isFinite(prevLbc) && prevLbc > 0 ? Math.min(7, prevLbc + 1) : 1
    const hit = reasonMap.get(code)
    const reason = hit !== undefined && typeof hit.text === 'string'
      ? truncate(hit.text, settings.maxReasonLength)
      : ''
    const plates = hit !== undefined && Array.isArray(hit.plates) ? hit.plates.slice(0, 2) : []
    rows.push({
      code,
      name,
      secid: `${Number(item?.f13) || 0}.${code}`,
      price: round(price),
      pct: round((price / prevClose - 1) * 100),
      limitPrice,
      gapPct: round(gapPct),
      boardLevel: level,
      boardLabel: sprintBoardLabel(level),
      prevLbc: prevLbc > 0 ? prevLbc : undefined,
      reason,
      reasonSource: hit?.source,
      plates,
      industry: typeof item?.f100 === 'string' ? item.f100 : '',
      state: 'sprint',
      tab: 'sprint',
    })
  }
  rows.sort((a, b) => a.gapPct - b.gapPct || b.pct - a.pct)
  return {
    ok: true,
    tradeDate: formatYmd(dates.dataDate),
    fetchedAt: Date.now(),
    marketStatus: dates.marketStatus,
    marketOpen: dates.marketOpen,
    gapPct: SPRINT_GAP_PCT,
    rows: rows.slice(0, SPRINT_LIMIT),
  }
}

/* ---------------------------------------------------------------------------
 * Limit-down pool
 * ------------------------------------------------------------------------- */

/** Map one Eastmoney DT-pool row; `p` is scaled by 1000. */
export function limitDownRowOf(item) {
  const code = String(item?.c ?? '')
  if (!/^\d{6}$/.test(code)) return undefined
  const price = Number(item?.p)
  const pct = Number(item?.zdp)
  return {
    code,
    name: String(item?.n ?? ''),
    market: Number(item?.m) || 0,
    secid: `${Number(item?.m) || 0}.${code}`,
    price: Number.isFinite(price) ? round(price / 1000) : undefined,
    pct: Number.isFinite(pct) ? round(pct) : undefined,
    days: Number(item?.days) > 0 ? Number(item.days) : 0,
    openCount: Number(item?.oc) > 0 ? Number(item.oc) : 0,
    sealFund: Number(item?.fund) > 0 ? Number(item.fund) : undefined,
    lastSeal: shortTime(Number(item?.lbt)),
    amount: Number(item?.amount) > 0 ? Number(item.amount) : undefined,
    turnover: Number(item?.hs) > 0 ? round(item.hs) : undefined,
    industry: typeof item?.hybk === 'string' ? item.hybk : '',
    state: 'limitdown',
    tab: 'limitdown',
    sealed: true,
  }
}

/** Current limit-down pool snapshot for one trade date. */
async function fetchDtPool(settings, date) {
  const url = `https://push2ex.eastmoney.com/getTopicDTPool?ut=${EM_UT}&dpt=wz.ztzt&Pageindex=0&pagesize=200&sort=fund%3Aasc&date=${date}`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return Array.isArray(json?.data?.pool) ? json.data.pool : []
}

/** Cached, single-flight limit-down load with a per-day "ever seen" memory. */
async function limitDownOf(settings) {
  const now = Date.now()
  const dates = await resolveDates(settings, now)
  if (limitDownCache.date !== dates.dataDate) {
    limitDownCache.date = dates.dataDate
    limitDownCache.at = 0
    limitDownCache.data = undefined
    limitDownCache.seen = new Map()
  }
  if (limitDownCache.data !== undefined && now - limitDownCache.at < 2000) return limitDownCache.data
  if (limitDownInflight !== undefined) return limitDownInflight
  limitDownInflight = loadLimitDown(settings, dates)
    .then((data) => {
      if (data?.ok === true) {
        limitDownCache.at = Date.now()
        limitDownCache.data = data
      }
      return data
    })
    .catch((error) => ({ ok: false, error: 'limitdown', detail: describe(error) }))
    .finally(() => {
      limitDownInflight = undefined
    })
  return limitDownInflight
}

async function loadLimitDown(settings, dates) {
  const pool = await fetchDtPool(settings, dates.dataDate)
  const currentCodes = new Set()
  for (const item of pool) {
    const row = limitDownRowOf(item)
    if (row === undefined || (!settings.includeBJ && /^(4|8|920)/.test(row.code))) continue
    currentCodes.add(row.code)
    const previous = limitDownCache.seen.get(row.code)
    if (previous !== undefined) {
      limitDownCache.seen.set(row.code, { ...previous, ...row, firstSeen: previous.firstSeen })
    } else {
      limitDownCache.seen.set(row.code, { ...row, firstSeen: Date.now() })
    }
  }

  for (const row of limitDownCache.seen.values()) row.sealed = currentCodes.has(row.code)

  const opened = [...limitDownCache.seen.values()].filter((row) => !row.sealed)
  if (opened.length > 0) {
    try {
      const quotes = await fetchQuotes(settings, opened.map((row) => row.secid))
      for (const row of opened) {
        const quote = quotes.get(row.code)
        if (quote !== undefined) {
          row.price = quote.price
          row.pct = quote.pct
        }
      }
    } catch {
      // Opened rows keep their last sealed price; the next tick retries.
    }
  }

  const rows = [...limitDownCache.seen.values()]
    .sort((a, b) => Number(b.sealed) - Number(a.sealed)
      || b.days - a.days
      || a.openCount - b.openCount
      || (a.pct ?? 0) - (b.pct ?? 0))
    .slice(0, 200)
  const sealedCount = rows.filter((row) => row.sealed).length
  return {
    ok: true,
    tradeDate: formatYmd(dates.dataDate),
    fetchedAt: Date.now(),
    marketStatus: dates.marketStatus,
    marketOpen: dates.marketOpen,
    stats: { sealed: sealedCount, opened: rows.length - sealedCount, total: rows.length },
    rows,
  }
}

/**
 * One stock's intraday minute line.
 * Tencent's JSON feed is primary (fast, carries the previous close and the
 * average); Sina's minute kline and Eastmoney's trends2 are fallbacks. A source
 * that starts refusing requests (Tencent WAF 501, Eastmoney socket reset) is
 * skipped for a cool-down window so a broken source cannot stall every hover.
 */
async function fetchTimeline(settings, secid, code) {
  if (tencentBlockedUntil < Date.now()) {
    try {
      const data = await fetchTencentTimeline(settings, code)
      if (data !== undefined) return data
    } catch {
      tencentBlockedUntil = Date.now() + 60 * 1000
    }
  }
  try {
    const data = await fetchSinaTimeline(settings, code)
    if (data !== undefined) return data
  } catch {
    // Fall through to Eastmoney.
  }
  if (emTimelineBlockedUntil < Date.now()) {
    try {
      const data = await fetchEmTimeline(settings, secid)
      if (data !== undefined) return data
    } catch {
      emTimelineBlockedUntil = Date.now() + 5 * 60 * 1000
    }
  }
  return undefined
}

/** Eastmoney trends2: close + average + volume per minute; volume normalised to lots. */
async function fetchEmTimeline(settings, secid) {
  const url = `https://push2his.eastmoney.com/api/qt/stock/trends2/get?secid=${secid}&fields1=f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13&fields2=f51,f52,f53,f54,f55,f56,f57,f58&iscr=0&ndays=1&ut=${EM_UT}`
  const json = await getJson(url, HEADERS_EM, Math.min(settings.httpTimeoutMs, 5000))
  const data = json?.data
  if (data === null || data === undefined) return undefined
  const points = (data.trends ?? []).map((line) => {
    const parts = String(line).split(',')
    const [time, , close, , , volumeRaw, amountRaw, avgRaw] = parts
    const hhmm = String(time ?? '').split(' ')[1] ?? ''
    const price = Number(close)
    const volume = Number(volumeRaw)
    const amount = Number(amountRaw)
    const avg = Number(avgRaw)
    // Eastmoney reports volume in lots for A shares; the amount ratio also
    // recognises a share unit on the rare rows that use it.
    const ratio = amount > 0 && volume > 0 && price > 0 ? amount / (volume * price) : 0
    const unitFactor = ratio > 0 && ratio < 3 ? 1 : 100
    const lots = Number.isFinite(volume) ? (volume * unitFactor) / 100 : 0
    const derived = amount > 0 && volume > 0 ? amount / (volume * unitFactor) : price
    return [hhmm, price, round(Number.isFinite(avg) && avg > 0 ? avg : derived, 3), round(lots, 2)]
  })
  return { code: data.code, name: data.name, preClose: data.preClose, points, source: 'eastmoney' }
}

/**
 * Volume unit of one board on Tencent's minute feed: STAR and BSE report
 * shares, the rest report lots. Used only when no amount row is available.
 */
function tencentSharesUnit(code) {
  return /^(688|689|4|8|920)/.test(String(code ?? ''))
}

/**
 * Parse Tencent minute rows into `[hh:mm, price, avg, volume]`.
 *
 * Tencent reports the day's **cumulative** volume and amount on every minute
 * row, so each output point carries that minute's delta as its volume (in
 * lots) and the average is derived from the cumulative amount. Exported for
 * tests: the volume unit differs by board (lots vs shares), and BSE rows omit
 * the amount entirely.
 */
export function parseTencentMinute(rows, quote = []) {
  if (!Array.isArray(rows) || rows.length === 0) return undefined
  const parsed = []
  for (const line of rows) {
    const parts = String(line).split(' ')
    const hhmm = String(parts[0] ?? '')
    const price = Number(parts[1])
    const cumulative = Number(parts[2])
    const cumulativeAmount = Number(parts[3])
    // Skip after-hours rows (STAR/ChiNext trade until 15:30) so the chart keeps 09:30–15:00.
    if (!Number.isFinite(price) || hhmm.length < 4 || hhmm > '1500') continue
    if (!Number.isFinite(cumulative) || cumulative < 0) continue
    parsed.push({
      hhmm,
      price,
      cumulative,
      amount: Number.isFinite(cumulativeAmount) ? cumulativeAmount : 0,
    })
  }
  if (parsed.length === 0) return undefined

  // Board-dependent volume unit, inferred from one row whose amount is present:
  // lots produce amount / (volume * price) ≈ 100, shares produce ≈ 1.
  let unitFactor = 0
  for (const row of parsed) {
    if (row.amount > 0 && row.cumulative > 0 && row.price > 0) {
      unitFactor = row.amount / (row.cumulative * row.price) > 10 ? 100 : 1
      break
    }
  }
  if (unitFactor === 0) unitFactor = tencentSharesUnit(quote[2]) ? 1 : 100

  const points = []
  let previousCumulative = 0
  let cumulativeAmount = 0
  for (const row of parsed) {
    const delta = Math.max(0, row.cumulative - previousCumulative)
    previousCumulative = Math.max(previousCumulative, row.cumulative)
    if (row.amount > 0) cumulativeAmount = row.amount
    else cumulativeAmount += row.price * delta * unitFactor
    const avg = row.cumulative > 0 ? cumulativeAmount / (row.cumulative * unitFactor) : row.price
    points.push([
      `${row.hhmm.slice(0, 2)}:${row.hhmm.slice(2, 4)}`,
      row.price,
      round(avg, 3),
      round((delta * unitFactor) / 100, 2),
    ])
  }
  const preClose = Number(quote[4])
  return { preClose: Number.isFinite(preClose) ? preClose : undefined, points }
}

/** Tencent minute query: price/volume/amount, average derived from the cumulative amount. */
async function fetchTencentTimeline(settings, code) {
  const symbol = marketSymbol(code)
  if (symbol === undefined) return undefined
  const url = `${TENCENT_MINUTE}?code=${symbol}`
  const json = await getJson(url, HEADERS_TX, Math.min(settings.httpTimeoutMs, 6000))
  const node = json?.data?.[symbol]
  const quote = Array.isArray(node?.qt?.[symbol]) ? node.qt[symbol] : []
  const parsed = parseTencentMinute(node?.data?.data, quote)
  if (parsed === undefined) return undefined
  return {
    code,
    name: typeof quote[1] === 'string' ? quote[1] : undefined,
    preClose: parsed.preClose,
    points: parsed.points,
    source: 'tencent',
  }
}

/** Sina minute kline: last 241 minutes; keep only the latest session. */
async function fetchSinaTimeline(settings, code) {
  const symbol = marketSymbol(code)
  if (symbol === undefined) return undefined
  const url = `${SINA_MINUTE}?symbol=${symbol}&scale=1&ma=no&datalen=241`
  const json = await getJson(url, HEADERS_SINA, Math.min(settings.httpTimeoutMs, 6000))
  if (!Array.isArray(json) || json.length === 0) return undefined
  const lastDay = String(json[json.length - 1]?.day ?? '').slice(0, 10)
  if (lastDay === '') return undefined
  const points = []
  let volumeSum = 0
  let amountSum = 0
  for (const row of json) {
    const day = String(row?.day ?? '')
    if (!day.startsWith(lastDay)) continue
    const hhmm = day.slice(11, 16).replace(':', '')
    const close = Number(row.close)
    const volume = Number(row.volume)
    const amount = Number(row.amount)
    if (!Number.isFinite(close) || hhmm.length < 4) continue
    // Sina reports this minute's volume in shares; expose lots for the chart.
    volumeSum += Number.isFinite(volume) ? volume : 0
    amountSum += Number.isFinite(amount) ? amount : 0
    const avg = volumeSum > 0 ? amountSum / volumeSum : close
    points.push([
      `${hhmm.slice(0, 2)}:${hhmm.slice(2, 4)}`,
      close,
      round(avg, 3),
      round((Number.isFinite(volume) ? volume : 0) / 100, 2),
    ])
  }
  if (points.length === 0) return undefined
  return { code, preClose: undefined, points, source: 'sina' }
}

/** Eastmoney secid market prefix → quote symbol used by Tencent and Sina. */
function marketSymbol(code) {
  if (!/^\d{6}$/.test(code)) return undefined
  if (/^(4|8|920)/.test(code)) return `bj${code}`
  if (code.startsWith('6')) return `sh${code}`
  return `sz${code}`
}

/** Run one upstream timeline request, keeping at most four in flight. */
async function withTimelineSlot(task) {
  while (timelineActive >= 4) {
    await new Promise((resolve) => timelineWaiters.push(resolve))
  }
  timelineActive += 1
  try {
    return await task()
  } finally {
    timelineActive -= 1
    const next = timelineWaiters.shift()
    if (next !== undefined) next()
  }
}

/** Cached, single-flight timeline load. */
/**
 * Normalise Eastmoney daily K-line rows. f56 is already in lots (手) for every
 * A-share board, so no unit inference is needed here.
 */
export function normalizeDailyKlines(klines) {
  const rows = []
  for (const line of Array.isArray(klines) ? klines : []) {
    const parts = String(line).split(',')
    if (parts.length < 7) continue
    const [date, openRaw, closeRaw, highRaw, lowRaw, volumeRaw, amountRaw, amplitudeRaw, pctRaw, changeRaw, turnoverRaw] = parts
    const open = Number(openRaw)
    const close = Number(closeRaw)
    const high = Number(highRaw)
    const low = Number(lowRaw)
    const volume = Number(volumeRaw)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || ![open, close, high, low, volume].every(Number.isFinite)) continue
    rows.push({
      date,
      open,
      close,
      high,
      low,
      volume,
      amount: Number(amountRaw) || 0,
      amplitude: Number(amplitudeRaw) || 0,
      pct: Number(pctRaw) || 0,
      turnover: Number(turnoverRaw) || 0,
    })
  }
  return rows
}

/** Tencent's forward-adjusted daily rows: date, open, close, high, low, volume. */
export function normalizeTencentDaily(rows) {
  const result = []
  let previousClose
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(row) || row.length < 6) continue
    const [dateRaw, openRaw, closeRaw, highRaw, lowRaw, volumeRaw] = row
    const date = String(dateRaw ?? '')
    const open = Number(openRaw)
    const close = Number(closeRaw)
    const high = Number(highRaw)
    const low = Number(lowRaw)
    const volume = Number(volumeRaw)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || ![open, close, high, low, volume].every(Number.isFinite)) continue
    const pct = previousClose > 0 ? round((close / previousClose - 1) * 100) : 0
    const amplitude = previousClose > 0 ? round(((high - low) / previousClose) * 100) : 0
    result.push({ date, open, close, high, low, volume, amount: 0, amplitude, pct, turnover: 0 })
    previousClose = close
  }
  return result
}

/** Tencent fallback when Eastmoney's history endpoint resets the socket. */
async function fetchTencentDaily(settings, secid, limit) {
  const [market, code] = secid.split('.')
  const prefix = /^(4|8|920)/.test(code) ? 'bj' : market === '1' ? 'sh' : 'sz'
  const symbol = `${prefix}${code}`
  const count = Math.min(250, limit + 1)
  let lastError
  for (const base of [TENCENT_KLINE_FALLBACK, TENCENT_KLINE]) {
    try {
      const url = `${base}?param=${encodeURIComponent(`${symbol},day,,,${count},qfq`)}`
      const json = await getJson(url, HEADERS_TX, Math.min(settings.httpTimeoutMs, 6000))
      const data = json?.data?.[symbol]
      const rows = normalizeTencentDaily(data?.qfqday ?? data?.day)
      const quote = data?.qt?.[symbol]
      if (rows.length > 0) {
        return {
          secid,
          name: Array.isArray(quote) && typeof quote[1] === 'string' ? quote[1] : '',
          source: 'tencent',
          rows: rows.slice(-limit),
        }
      }
    } catch (error) {
      lastError = error
    }
  }
  if (lastError !== undefined) throw lastError
  return undefined
}

/** Eastmoney daily K-line (forward adjusted) for the hover card's daily view. */
async function fetchDaily(settings, secid, limit) {
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${encodeURIComponent(secid)}&klt=101&fqt=1&lmt=${limit}&end=20500101&iscca=1&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&ut=${EM_UT}&_=${Date.now()}`
      const json = await getJson(url, HEADERS_EM_HIS, Math.min(settings.httpTimeoutMs, 6000))
      const data = json?.data
      if (data !== null && data !== undefined) {
        const rows = normalizeDailyKlines(data.klines)
        if (rows.length > 0) {
          return { secid, name: typeof data.name === 'string' ? data.name : '', source: 'eastmoney', rows }
        }
      }
    } catch (error) {
      lastError = error
    }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 300))
  }
  try {
    return await fetchTencentDaily(settings, secid, limit)
  } catch (error) {
    if (lastError === undefined) throw error
    throw new Error(`${describe(lastError)}; tencent: ${describe(error)}`)
  }
}

async function dailyOf(settings, body) {
  const secid = typeof body?.secid === 'string' ? body.secid : ''
  if (!/^[01]\.\d{6}$/.test(secid)) return { ok: false, error: 'invalid-request' }
  const limit = Number.isFinite(body?.limit) ? Math.max(30, Math.min(250, Math.round(body.limit))) : 120
  const key = `${secid}:${limit}`
  const cached = dailyCache.get(key)
  if (cached !== undefined && Date.now() - cached.at < 60 * 1000) return cached.data
  const pending = dailyInflight.get(key)
  if (pending !== undefined) return pending
  const task = (async () => {
    try {
      const data = await fetchDaily(settings, secid, limit)
      if (data === undefined) return { ok: false, error: 'no-data' }
      const payload = { ok: true, ...data, limit, fetchedAt: Date.now() }
      dailyCache.set(key, { at: Date.now(), data: payload })
      return payload
    } catch (error) {
      return { ok: false, error: 'upstream', detail: describe(error) }
    }
  })()
  dailyInflight.set(key, task)
  try {
    return await task
  } finally {
    dailyInflight.delete(key)
  }
}

async function timelineOf(settings, body) {
  const code = typeof body?.code === 'string' ? body.code : ''
  const secid = typeof body?.secid === 'string' ? body.secid : ''
  if (!/^\d{6}$/.test(code) || !/^[01]\.\d{6}$/.test(secid) || secid.slice(2) !== code) {
    return { ok: false, error: 'invalid-request' }
  }
  const force = body?.force === true
  const cached = timelineCache.get(secid)
  if (!force && cached !== undefined && Date.now() - cached.at < settings.timelineCacheMs) {
    return cached.data
  }
  const pending = timelineInflight.get(secid)
  if (pending !== undefined) return pending

  const task = withTimelineSlot(async () => {
    const fresh = timelineCache.get(secid)
    if (!force && fresh !== undefined && Date.now() - fresh.at < settings.timelineCacheMs) {
      return fresh.data
    }
    try {
      const data = await fetchTimeline(settings, secid, code)
      if (data === undefined) return { ok: false, error: 'no-data' }
      const payload = { ok: true, ...data }
      timelineCache.set(secid, { at: Date.now(), data: payload })
      return payload
    } catch (error) {
      return { ok: false, error: 'upstream', detail: describe(error) }
    }
  })
  timelineInflight.set(secid, task)
  try {
    return await task
  } finally {
    timelineInflight.delete(secid)
  }
}

/** Dates and source health for the panel footer. */
async function metaOf(settings) {
  try {
    const dates = await resolveDates(settings, Date.now())
    return {
      ok: true,
      tradeDate: formatYmd(dates.dataDate),
      prevTradeDate: formatYmd(dates.prevDate),
      todayDate: formatYmd(dates.todayDate),
      previousSession: dates.previousSession === true,
      marketStatus: dates.marketStatus,
      autoRefreshSec: settings.autoRefreshSec,
      timelineRefreshSec: settings.timelineRefreshSec,
    }
  } catch (error) {
    return { ok: false, error: 'calendar', detail: describe(error) }
  }
}

// ---------------------------------------------------------------------------
// Wire helpers
// ---------------------------------------------------------------------------

/** GET JSON with one retry and a hard timeout. */
async function getJson(url, headers, timeoutMs) {
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs || DEFAULTS.httpTimeoutMs) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const text = await response.text()
      return JSON.parse(text)
    } catch (error) {
      lastError = error
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 180))
    }
  }
  throw lastError
}

/** Merge the row config over the defaults. */
export function resolveConfig(input) {
  const raw = input !== null && typeof input === 'object' ? input : {}
  const settings = { ...DEFAULTS, ...raw }
  const positive = (value, fallback) => (Number.isFinite(value) && value > 0 ? Math.round(value) : fallback)
  settings.autoRefreshSec = Number.isFinite(settings.autoRefreshSec) && settings.autoRefreshSec >= 0
    ? Math.min(300, Math.round(settings.autoRefreshSec))
    : DEFAULTS.autoRefreshSec
  settings.ladderCacheMs = positive(settings.ladderCacheMs, DEFAULTS.ladderCacheMs)
  settings.timelineCacheMs = positive(settings.timelineCacheMs, DEFAULTS.timelineCacheMs)
  settings.reasonRefreshSec = positive(settings.reasonRefreshSec, DEFAULTS.reasonRefreshSec)
  settings.httpTimeoutMs = positive(settings.httpTimeoutMs, DEFAULTS.httpTimeoutMs)
  settings.maxReasonLength = positive(settings.maxReasonLength, DEFAULTS.maxReasonLength)
  if (typeof settings.includeBJ !== 'boolean') settings.includeBJ = DEFAULTS.includeBJ
  if (!Array.isArray(settings.tabs) || settings.tabs.length === 0) settings.tabs = [...DEFAULTS.tabs]
  settings.tabs = settings.tabs.filter((key) => typeof key === 'string' && LEVELS.some((meta) => meta.key === key))
  if (settings.tabs.length === 0) settings.tabs = [...DEFAULTS.tabs]
  if (typeof settings.proxy !== 'string') settings.proxy = ''
  return settings
}

/** Drop BSE codes when the config excludes them. */
function filterPools(pool, settings) {
  if (settings.includeBJ) return pool
  return pool.filter((item) => !/^(4|8|920)/.test(String(item.c)))
}

/** `92500` → `09:25:00`; missing or zero → undefined. */
export function shortTime(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  const text = String(Math.trunc(value)).padStart(6, '0')
  return `${text.slice(0, 2)}:${text.slice(2, 4)}:${text.slice(4, 6)}`
}

/** Whether a seal happened in the opening call auction (by 09:25:59). */
export function isAuctionSeal(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 92559
}

/** `20261127` → `2026-11-27`. */
export function formatYmd(value) {
  const text = String(value ?? '')
  if (!/^\d{8}$/.test(text)) return text
  return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`
}

/** Trim a reason to the configured length. */
function truncate(text, max) {
  const value = typeof text === 'string' ? text : ''
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function round(value, digits = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/** Whether a request comes from the page this Host serves. */
function isTrustedRequest(ctx, request) {
  const site = request.headers['sec-fetch-site']
  if (typeof site === 'string' && site === 'cross-site') return false
  const origin = request.headers.origin
  if (typeof origin !== 'string' || origin === '' || origin === 'null') return true
  let expected
  try {
    expected = ctx.webServer.getOrigin()
  } catch {
    return true
  }
  return String(origin).replace(/\/+$/, '') === String(expected).replace(/\/+$/, '')
}

/** Read and parse one bounded JSON body. */
function readJsonBody(request) {
  return new Promise((resolvePromise) => {
    const chunks = []
    let size = 0
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      resolvePromise(value)
    }
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        finish(undefined)
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (size === 0) return finish({})
      try {
        finish(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        finish(undefined)
      }
    })
    request.on('error', () => finish(undefined))
  })
}

/** Write one JSON response. */
function writeJson(response, status, payload) {
  if (response.writableEnded) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
  })
  response.end(body)
}

function describe(error) {
  if (error instanceof Error) {
    const cause = error.cause
    const causeText = cause instanceof Error ? ` (${cause.code ?? cause.name ?? 'cause'}: ${cause.message})` : ''
    return `${error.message}${causeText}`
  }
  return String(error)
}

/** Exposed for tests: the level table, defaults and market-phase rule. */
export const __internal = { LEVELS, DEFAULTS, marketStatusOf, limitRatioOf, limitPriceOf, sprintBoardLabel, limitDownRowOf }

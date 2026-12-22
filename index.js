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

import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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
  // Remote watchlist service ("选股管理系统"): its `/api/watchlist` returns
  // `{ items: [{ code: 'sh600185', name: '珠免集团', ... }] }`. Synced into the
  // watchlist's "N" group from the Client.
  watchSourceUrl: 'http://192.168.31.3:8090/api/watchlist',
}

/** Services this bundle needs before it activates. */
export const inject = ['webServer']

/** Module-level caches: one Host process, one user. */
const calendarCache = { at: 0, dates: [] }
const reasonCache = { at: 0, key: '', loaded: false, merged: new Map(), today: new Map(), prev: new Map() }
const thsDayCache = new Map()
const ladderCache = { at: 0, data: undefined }
const sprintCache = { at: 0, data: undefined }
const SPRINT_GAP_PCT = 4
const SPRINT_LIMIT = 40
/** How many previous trading days the watchlist's "recent limit-up reason" looks at. */
const RECENT_REASON_DAYS = 5
const recentReasonCache = { key: '', at: 0, loaded: false, map: new Map() }
let recentReasonInflight
/** Index quotes used for the panel header: 上证/深成 for the change, 北证50 for the BSE breadth. */
const BREADTH_SECIDS = ['1.000001', '0.399001', '0.899050']
/** Only these two indices are displayed as quotes next to the whole-market counts. */
const BREADTH_DISPLAY = ['1.000001', '0.399001']
let lastBreadth = []
let lastBreadthDate = ''
const limitDownCache = { date: '', at: 0, data: undefined, seen: new Map(), backfilledDate: '' }
let limitDownInflight
/** How often the Host accumulates the DT pool; 0 disables the background tracker. */
const LIMIT_DOWN_TRACK_MS = 5000
/** Days of on-disk "ever seen" snapshots kept for restarts. */
const LIMIT_DOWN_KEEP_DAYS = 3
/** Cap on a day's remembered rows / on one backfill scan. */
const LIMIT_DOWN_MAX_ROWS = 300
const LIMIT_DOWN_SCAN_PAGES = 10
let limitDownPersistAt = 0
let limitDownPersistSig = ''
let limitDownBackfillInflight
const timelineCache = new Map()
const timelineInflight = new Map()
const dailyCache = new Map()
const dailyInflight = new Map()
let timelineActive = 0
const timelineWaiters = []
let ladderInflight
let watchSourceInflight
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
    'watch-source': () => watchSourceOf(settings),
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
  // The DT pool only lists stocks that are sealed *right now*, so the day's
  // "touched limit-down" list has to be accumulated while the market is open.
  // Track it in the Host (not only while the Client's tab is open) and persist
  // it, so a panel that was closed or a DSH restart does not lose the morning.
  ctx.effect(() => {
    const tick = () => {
      if (LIMIT_DOWN_TRACK_MS <= 0) return
      if (marketStatusOf(shanghaiParts(Date.now())) !== 'open') return
      void limitDownOf(settings).catch(() => {})
    }
    tick()
    const timer = setInterval(tick, LIMIT_DOWN_TRACK_MS)
    if (typeof timer.unref === 'function') timer.unref()
    return () => clearInterval(timer)
  }, 'dsh-zt-ladder: limit-down tracker')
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
  const [todayPoolRaw, prevPoolRaw, zbPoolRaw, fetchedBreadth] = await Promise.all([
    fetchPool(settings, dates.dataDate),
    fetchPool(settings, dates.prevDate),
    fetchZbPool(settings, dates.dataDate),
    // A slow index quote must not delay the ladder; the previous reading is
    // reused for another refresh instead.
    withDeadline(fetchIndexBreadth(settings).catch(() => []), 1200, []),
  ])
  if (Array.isArray(fetchedBreadth) && fetchedBreadth.length > 0) {
    lastBreadth = fetchedBreadth
    lastBreadthDate = dates.dataDate
  }
  const breadthRows = lastBreadthDate === dates.dataDate ? lastBreadth : []
  const breadth = breadthRows.filter((item) => BREADTH_DISPLAY.includes(item.secid))
  const marketBreadth = marketBreadthOf(breadthRows)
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
        const quote = quotes.get(row.secid)
        if (quote !== undefined) {
          row.price = quote.price
          row.pct = quote.pct
          // Candidates started with yesterday's float cap; today's live cap
          // replaces it whenever the quote source returned one.
          if (quote.cap !== undefined) row.cap = quote.cap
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
    breadth,
    marketBreadth,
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
 * Dedupe a pool snapshot by `secid`.
 *
 * Eastmoney's dated `getTopicZTPool` response can repeat a stock while it is
 * being refreshed (observed: 59 rows for 36 stocks), which otherwise shows up
 * as duplicate ladder rows after a refresh. When the repeated rows differ, the
 * one with the later last-seal time wins, i.e. the fresher snapshot. Exported
 * for its unit test.
 */
export function uniquePoolRows(rows) {
  const at = new Map()
  const list = []
  for (const item of Array.isArray(rows) ? rows : []) {
    const code = String(item?.c ?? '')
    const key = code === '' ? undefined : `${Number(item?.m) || 0}.${code}`
    if (key === undefined) {
      list.push(item)
      continue
    }
    const index = at.get(key)
    if (index === undefined) {
      at.set(key, list.length)
      list.push(item)
      continue
    }
    if ((Number(item?.lbt) || 0) > (Number(list[index]?.lbt) || 0)) list[index] = item
  }
  return list
}

/**
 * Pure assembly of the seven tabs from the three pools.
 * Exported for unit tests.
 */
export function assembleLadder({ todayPool, prevPool, zbPool, reasonMap = new Map(), settings = DEFAULTS, dates, now = Date.now() }) {
  const todayRows = uniquePoolRows(todayPool)
  const prevRows = uniquePoolRows(prevPool)
  const zbRows = uniquePoolRows(zbPool)
  const todayByCode = new Map(todayRows.map((item) => [String(item.c), item]))
  const prevByCode = new Map(prevRows.map((item) => [String(item.c), item]))
  const zbByCode = new Map(zbRows.map((item) => [String(item.c), item]))
  const rows = []
  const tabs = []
  const wanted = new Set(Array.isArray(settings.tabs) && settings.tabs.length > 0 ? settings.tabs : DEFAULTS.tabs)

  const firstBoards = todayRows.filter((item) => item.lbc === 1)
  // Today's broken seals whose attempted board is a first board: not in
  // yesterday's limit-up pool (otherwise the stock belongs to a higher tab as
  // yesterday's candidate) and not sealed right now.
  const firstBroken = wanted.has('b1')
    ? zbRows.filter((item) => {
        const code = String(item.c)
        return !prevByCode.has(code) && !todayByCode.has(code)
      })
    : []
  if (wanted.has('b1')) {
    tabs.push({
      key: 'b1', label: '首板',
      candidates: firstBoards.length,
      promoted: firstBoards.length,
      broken: firstBroken.length,
    })
    for (const item of firstBoards) {
      rows.push(todayRow(item, { tab: 'b1', state: 'sealed', prevLbc: 0, reasonMap, settings }))
    }
    for (const item of firstBroken) {
      rows.push(brokenFirstBoardRow(item, { reasonMap, settings }))
    }
  }

  for (const meta of LEVELS) {
    if (meta.key === 'b1' || !wanted.has(meta.key)) continue
    const isTop = meta.key === 'b7'
    const candidates = prevRows.filter((item) => (isTop ? item.lbc >= 6 : item.lbc === meta.level - 1))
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

  const maxBoard = todayRows.reduce((max, item) => Math.max(max, Number(item.lbc) || 0), 0)
  return {
    tabs,
    rows,
    stats: {
      limitUp: todayRows.length,
      broken: zbRows.length,
      prevLimitUp: prevRows.length,
      maxBoard,
    },
  }
}

/** Float market cap in yuan from an Eastmoney pool row (`ltsz`); missing → undefined. */
function floatCapOf(item) {
  const value = Number(item?.ltsz)
  return Number.isFinite(value) && value > 0 ? round(value) : undefined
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
    cap: floatCapOf(item),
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
    // Yesterday's float cap; the grey-quote pass refreshes it with today's value.
    cap: floatCapOf(item),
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

/**
 * Today's first-board attempt that broke: a row from the broken-seal pool with
 * no prior consecutive board. It is rendered greyed in the 首板 tab, with the
 * first-seal time and the day's live price/change kept from the ZB pool.
 */
function brokenFirstBoardRow(item, { reasonMap, settings }) {
  const reason = reasonOf(item, reasonMap, settings)
  const price = Number(item.p)
  const pct = Number(item.zdp)
  const zbc = Number(item.zbc)
  return {
    code: String(item.c),
    name: item.n,
    market: item.m,
    secid: `${item.m}.${item.c}`,
    tab: 'b1',
    state: 'broken',
    price: Number.isFinite(price) ? round(price / 1000) : undefined,
    pct: Number.isFinite(pct) ? round(pct) : undefined,
    lbc: 0,
    prevLbc: 0,
    fbt: shortTime(Number(item.fbt)),
    fbtValue: Number(item.fbt) || undefined,
    fund: undefined,
    cap: floatCapOf(item),
    amount: Number(item.amount) > 0 ? Number(item.amount) : undefined,
    turnover: Number(item.hs) > 0 ? round(item.hs) : undefined,
    industry: item.hybk,
    zttj: item.zttj,
    todayZbc: zbc > 0 ? zbc : undefined,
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

/** One 同花顺 day's rows → code → reason. `splitPlates` also derives theme tags. */
function thsMapOf(rows, splitPlates) {
  const map = new Map()
  for (const item of Array.isArray(rows) ? rows : []) {
    const code = String(item?.code ?? '')
    const text = typeof item?.reason_type === 'string' ? item.reason_type.trim() : ''
    // `其他` carries no information; treat it as a missing reason.
    if (!/^\d{6}$/.test(code) || text === '' || text === '其他') continue
    map.set(code, { text, source: '10jqka', plates: splitPlates ? platesOfReason(text) : [] })
  }
  return map
}

/** 选股宝 rows → code → reason (only when it still has a usable text/plates pair). */
function xgbMapOf(xgb) {
  const map = new Map()
  for (const item of Array.isArray(xgb) ? xgb : []) {
    const code = String(item?.symbol ?? '').split('.')[0]
    if (code === '') continue
    const reason = item?.surge_reason
    const text = typeof reason?.stock_reason === 'string' ? reason.stock_reason.trim() : ''
    if (text === '' || text === '其他') continue
    const plates = Array.isArray(reason?.related_plates)
      ? reason.related_plates
        .map((plate) => (typeof plate?.plate_name === 'string' ? plate.plate_name.trim() : ''))
        .filter((name) => name !== '')
        .slice(0, 2)
      : []
    map.set(code, { text, source: 'xuangubao', plates })
  }
  return map
}

/**
 * One load produces three views of the same upstream rows, so callers do not
 * have to care which day a reason belongs to:
 * - `merged`: yesterday's pool overridden by today's (the ladder's contract);
 * - `today`: today's pool only, with theme tags split out;
 * - `prev`: the previous session's pool, with theme tags split out.
 * This is what keeps a yesterday-only stock from being stamped with today's date.
 */
async function reasonMapsOf(settings, dates) {
  const key = `${dates.dataDate}:${dates.prevDate}`
  const ttl = Math.max(10, settings.reasonRefreshSec) * 1000
  if (reasonCache.loaded && reasonCache.key === key && Date.now() - reasonCache.at < ttl) {
    return reasonCache
  }
  const [xgb, thsToday, prev] = await Promise.all([
    fetchXgb(settings).catch(() => []),
    fetchThs(settings, dates.dataDate).catch(() => []),
    thsDayMapOf(settings, dates.prevDate).catch(() => new Map()),
  ])
  const today = new Map(thsMapOf(thsToday, true))
  for (const [code, hit] of xgbMapOf(xgb)) today.set(code, hit)

  // The ladder has always seen 10jqka rows without split plates (its theme
  // statistics then fall back to the industry); keep that shape for it.
  const merged = new Map()
  for (const [code, hit] of prev) merged.set(code, { ...hit, plates: [] })
  for (const [code, hit] of thsMapOf(thsToday, false)) merged.set(code, hit)
  for (const [code, hit] of today) merged.set(code, hit)

  reasonCache.at = Date.now()
  reasonCache.key = key
  reasonCache.loaded = true
  reasonCache.merged = merged
  reasonCache.today = today
  reasonCache.prev = prev
  return reasonCache
}

async function reasonMapOf(settings, dates) {
  return (await reasonMapsOf(settings, dates)).merged
}

/** Closed sessions never change: fetch 同花顺's pool for one date at most once. */
async function thsDayMapOf(settings, date) {
  const cached = thsDayCache.get(date)
  if (cached !== undefined) return cached
  const map = thsMapOf(await fetchThs(settings, date), true)
  thsDayCache.set(date, map)
  if (thsDayCache.size > 30) thsDayCache.delete(thsDayCache.keys().next().value)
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

/**
 * Theme tags out of a reason text: 同花顺 joins concepts with `+`/`、`
 * (`煤化工+化肥+控制权变更`), 选股宝 ships them separately.
 */
export function platesOfReason(text, limit = 3) {
  return String(text ?? '')
    .split(/[+＋、,，/|]/)
    .map((part) => part.trim())
    .filter((part) => part !== '' && part !== '其他')
    .slice(0, Math.max(0, Number(limit) || 0))
}

/**
 * Merge the per-day reason maps into one code → most-recent-reason map.
 * Exported for tests: the previous session must keep its own date and theme
 * tags, and a more recent day must win over an older one.
 *
 * @param {object} input
 * @param {Map} input.today code → reason for the data date.
 * @param {Map} input.prev code → reason for the previous session.
 * @param {Array<{date: string, map: Map}>} input.older older sessions, oldest first.
 * @param {string} input.dataDate `YYYY-MM-DD` stamp for today's reasons.
 * @param {string} input.prevDate `YYYY-MM-DD` stamp for the previous session.
 * @param {number} input.maxLength text truncation.
 */
export function mergeRecentReasons({ today = new Map(), prev = new Map(), older = [], dataDate, prevDate, maxLength = 160 }) {
  const map = new Map()
  const stamp = (source, date) => {
    for (const [code, hit] of source) {
      const text = truncate(hit?.text ?? '', maxLength)
      if (text === '') continue
      map.set(code, { ...hit, text, date })
    }
  }
  // Oldest first, so a more recent limit-up overwrites an older one.
  for (const day of Array.isArray(older) ? older : []) stamp(day.map, day.date)
  stamp(prev, prevDate)
  stamp(today, dataDate)
  return map
}

/** Build the merged watchlist reason map and cache it. */
async function buildRecentReasons(settings, dates) {
  const { today, prev } = await reasonMapsOf(settings, dates)
  const calendar = await tradingCalendar(settings).catch(() => [])
  const window = calendar
    .filter((date) => date <= dates.dataDate)
    .slice(-(RECENT_REASON_DAYS + 1))
    .filter((date) => date !== dates.dataDate)
  const older = window.filter((date) => date !== dates.prevDate)
  const maps = await Promise.all(older.map((date) => thsDayMapOf(settings, date).catch(() => new Map())))
  const map = mergeRecentReasons({
    today,
    prev,
    older: older.map((date, index) => ({ date: formatYmd(date), map: maps[index] })),
    dataDate: formatYmd(dates.dataDate),
    prevDate: formatYmd(dates.prevDate),
    maxLength: settings.maxReasonLength,
  })
  recentReasonCache.key = dates.dataDate
  recentReasonCache.at = Date.now()
  recentReasonCache.loaded = true
  recentReasonCache.map = map
  return map
}

/** Rebuild the watchlist reason map, sharing one in-flight build between callers. */
function refreshRecentReasons(settings, dates) {
  if (recentReasonInflight !== undefined) return recentReasonInflight
  recentReasonInflight = buildRecentReasons(settings, dates).finally(() => {
    recentReasonInflight = undefined
  })
  return recentReasonInflight
}

/**
 * Most recent limit-up reason per stock for the watchlist: today from the
 * usual reason sources, the prior trading days from 同花顺's dated limit-up
 * pool (its `reason_type` carries the themes as well).
 *
 * Stale-while-revalidate: an existing map is returned immediately and refreshed
 * in the background, so a 3-second watch poll never blocks on the reason fanout.
 */
async function recentReasonsOf(settings) {
  const now = Date.now()
  const dates = await resolveDates(settings, now)
  const ttl = Math.max(120, settings.reasonRefreshSec * 4) * 1000
  if (recentReasonCache.loaded && recentReasonCache.key === dates.dataDate) {
    if (now - recentReasonCache.at >= ttl) void refreshRecentReasons(settings, dates).catch(() => {})
    return recentReasonCache.map
  }
  return refreshRecentReasons(settings, dates)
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

/**
 * Index a batch quote response by `market.code`. A bare code is ambiguous —
 * `000001` is both 平安银行 (`0.000001`) and 上证指数 (`1.000001`) — so every
 * caller looks a quote up by secid.
 */
export function quotesBySecid(rows) {
  const map = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    const code = String(row?.f12 ?? '')
    const market = String(row?.f13 ?? '')
    if (!/^\d{6}$/.test(code) || !/^[01]$/.test(market)) continue
    if (typeof row?.f2 !== 'number' || !Number.isFinite(row.f2)) continue
    const quote = {
      // Funds quote three decimals (ETF 4.071); stocks/indices are unaffected.
      price: round(row.f2, 3),
      pct: round(row.f3),
      name: typeof row.f14 === 'string' ? row.f14 : undefined,
    }
    if (typeof row.f100 === 'string' && row.f100 !== '') quote.industry = row.f100
    // f21 is the live float market cap in yuan (f20 is total market cap).
    if (typeof row.f21 === 'number' && Number.isFinite(row.f21) && row.f21 > 0) quote.cap = round(row.f21)
    map.set(`${market}.${code}`, quote)
  }
  return map
}

/** Batch live quotes; 60 ids per request. */
async function fetchQuotes(settings, secids) {
  const map = new Map()
  const unique = [...new Set(secids)]
  for (let i = 0; i < unique.length; i += 60) {
    const chunk = unique.slice(i, i + 60)
    const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&secids=${chunk.join(',')}&fields=f2,f3,f12,f13,f14,f20,f21,f100&ut=fa5fd1943c7b386f172d6893dbfba10b`
    const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
    for (const [secid, quote] of quotesBySecid(json?.data?.diff)) map.set(secid, quote)
  }
  return map
}

/**
 * Broad-market index rows: price, change and advancers / decliners / unchanged
 * from Eastmoney `f104`/`f105`/`f106`. Those three fields are the market's
 * breadth (沪市 / 深市), not the index's own constituents: for 上证指数 and
 * 深证成指 they add up to the whole exchange, which is what the header wants.
 */
export function breadthOf(rows) {
  const list = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const code = String(row?.f12 ?? '')
    const market = String(row?.f13 ?? '')
    if (!/^\d{6}$/.test(code) || !/^[01]$/.test(market)) continue
    const price = Number(row?.f2)
    const pct = Number(row?.f3)
    if (!Number.isFinite(price) || !Number.isFinite(pct)) continue
    const count = (value) => (Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : undefined)
    list.push({
      code,
      secid: `${market}.${code}`,
      name: typeof row?.f14 === 'string' ? row.f14 : '',
      price: round(price),
      pct: round(pct),
      up: count(row?.f104),
      down: count(row?.f105),
      flat: count(row?.f106),
    })
  }
  return list
}

/**
 * Whole A-share market breadth (沪 + 深 + 京) out of the index rows. Eastmoney
 * reports each index's `f104`/`f105`/`f106` as its whole market's advancers /
 * decliners / unchanged, so summing 上证指数 + 深证成指 + 北证50 gives the
 * whole market. Rows without counts (or an unreachable index) are skipped.
 */
export function marketBreadthOf(rows) {
  let up = 0
  let down = 0
  let flat = 0
  let seen = false
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.up === undefined && row?.down === undefined) continue
    seen = true
    up += Number(row.up) || 0
    down += Number(row.down) || 0
    flat += Number(row.flat) || 0
  }
  return seen ? { up, down, flat } : undefined
}

/** Index summary for the panel header; one ulist request. */
async function fetchIndexBreadth(settings) {
  const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&secids=${BREADTH_SECIDS.join(',')}&fields=f2,f3,f12,f13,f14,f104,f105,f106&ut=fa5fd1943c7b386f172d6893dbfba10b`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return breadthOf(json?.data?.diff)
}

/** Beijing exchange stock ranges: 43/83/87/88/920, always Eastmoney market 0. */
function isBseStockCode(code) {
  return /^(4|8|920)/.test(String(code ?? '')) && !String(code ?? '').startsWith('899')
}

/**
 * A shares and A-share market indices from Eastmoney's suggest rows. The kind
 * comes from the code range rather than Eastmoney's `Classify`, which is
 * inconsistent across venues (`Index` for Shanghai/Shenzhen indices, `34` for
 * BSE indices, `NEEQ` for BSE stocks). Funds, OTC funds and overseas listings
 * are dropped, so an index and a stock that share code `000001` both stay.
 */
export function searchResultsOf(rows) {
  const results = []
  for (const item of Array.isArray(rows) ? rows : []) {
    const code = String(item?.Code ?? '')
    const secid = String(item?.QuoteID ?? '')
    if (!/^\d{6}$/.test(code) || !/^[01]\.\d{6}$/.test(secid) || secid.slice(2) !== code) continue
    const classify = String(item?.Classify ?? '')
    const kind = securityKind(secid)
    if (kind === undefined) continue
    if (kind === 'stock') {
      const tradable = classify === 'AStock' || (classify === 'NEEQ' && isBseStockCode(code))
      if (!tradable) continue
    } else if (kind === 'fund' && classify !== 'Fund') continue
    if (results.some((entry) => entry.secid === secid)) continue
    results.push({ code, name: String(item?.Name ?? ''), secid, kind })
    if (results.length >= 8) break
  }
  return results
}

/**
 * Eastmoney symbol search, used by the watchlist add box. Free-text input
 * (code, name or pinyin) is resolved to `{ code, name, secid, kind }` rows.
 */
async function searchStocks(settings, query) {
  const text = String(query ?? '').trim()
  if (text === '' || text.length > 40) return []
  const url = `https://searchapi.eastmoney.com/api/suggest/get?input=${encodeURIComponent(text)}&type=14&token=D43BF722C8E33BDC906FB84D85E326E8&count=10`
  const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
  return searchResultsOf(json?.QuotationCodeTable?.Data)
}

async function searchOf(settings, body) {
  try {
    return { ok: true, results: await searchStocks(settings, body?.query) }
  } catch (error) {
    return { ok: false, error: 'search', detail: describe(error) }
  }
}

/** Resolve to a fallback after `ms`, used to keep refresh paths non-blocking. */
function withDeadline(promise, ms, fallback) {
  return Promise.race([
    promise,
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve(fallback), ms)
      if (typeof timer.unref === 'function') timer.unref()
    }),
  ])
}

/** Batch quotes for the watchlist; names fill in after a direct code add. */
async function watchOf(settings, body) {
  const raw = Array.isArray(body?.secids) ? body.secids : []
  const secids = [...new Set(raw.map((value) => String(value)))]
    .filter((value) => /^\d\.\d{6}$/.test(value))
    .slice(0, 220)
  // Clock-only phase, so a caller that keeps polling outside trading hours
  // (the pinned quote in the header trigger) can slow down without a calendar
  // lookup or an extra pool probe on every tick.
  const marketOpen = marketStatusOf(shanghaiParts(Date.now())) === 'open'
  if (secids.length === 0) return { ok: true, quotes: [], marketOpen }
  // The watchlist tab also shows themes and the most recent limit-up reason;
  // the pinned-quote poller does not need them and must stay cheap. ETFs and
  // indices are never in a limit-up pool, so only stocks trigger the fan-out.
  const withReason = body?.withReason === true && secids.some((secid) => securityKind(secid) === 'stock')
  try {
    const reasonsPromise = withReason ? recentReasonsOf(settings).catch(() => new Map()) : Promise.resolve(new Map())
    const [map, reasons] = await Promise.all([
      fetchQuotes(settings, secids),
      // A cold reason fan-out must not hold the quote reply: the next 3s poll
      // already has the cached map.
      withDeadline(reasonsPromise, 1500, undefined),
    ])
    const reasonMap = reasons instanceof Map ? reasons : new Map()
    const quotes = secids.map((secid) => {
      const code = secid.slice(2)
      const hit = map.get(secid)
      const kind = securityKind(secid)
      const reason = kind === 'stock' ? reasonMap.get(code) : undefined
      return {
        code,
        secid,
        name: hit?.name,
        price: hit?.price,
        pct: hit?.pct,
        kind,
        // Indices report a market-wide aggregate in f21, not a float cap.
        cap: kind === 'index' ? undefined : hit?.cap,
        industry: hit?.industry,
        reason: reason?.text,
        reasonSource: reason?.source,
        reasonDate: reason?.date,
        plates: reason?.plates,
      }
    })
    return { ok: true, quotes, marketOpen }
  } catch (error) {
    return { ok: false, error: 'quotes', detail: describe(error), marketOpen }
  }
}

/* ---------------------------------------------------------------------------
 * Remote watchlist source (选股管理系统 /api/watchlist)
 * ------------------------------------------------------------------------- */

/**
 * Map one remote watchlist payload to this plugin's watchlist entries.
 * Remote codes are exchange-prefixed (`sh600185`, `sz002889`, `bj430047`);
 * bare six-digit codes fall back to the SH/SZ/Beijing prefix rules.
 * Pure: exported for tests.
 */
export function parseWatchSource(payload) {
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
      kind: securityKind(secid) ?? 'stock',
    })
    if (list.length >= 300) break
  }
  return list
}

/** Fetch and map the remote watchlist; single-flight, one retry in getJson. */
async function watchSourceOf(settings) {
  if (watchSourceInflight !== undefined) return watchSourceInflight
  watchSourceInflight = (async () => {
    try {
      const json = await getJson(
        settings.watchSourceUrl,
        { 'user-agent': UA, accept: 'application/json' },
        settings.httpTimeoutMs,
      )
      return { ok: true, items: parseWatchSource(json), source: settings.watchSourceUrl, fetchedAt: Date.now() }
    } catch (error) {
      return { ok: false, error: 'watch-source', detail: describe(error) }
    } finally {
      watchSourceInflight = undefined
    }
  })()
  return watchSourceInflight
}

/* ---------------------------------------------------------------------------
 * Sprint (about to seal)
 * ------------------------------------------------------------------------- */

/**
 * Daily price limit ratio: main board 10%, ChiNext/STAR 20%, BSE 30%.
 *
 * Risk-warning (ST) stocks used to trade with a 5% limit on the main board, but
 * they now follow their board's limit (a live sample of *ST main-board quotes
 * shows ±10%); only the board decides the ratio.
 */
export function limitRatioOf(code, name) {
  void name
  if (/^(4|8|920)/.test(String(code))) return 0.30
  if (/^(300|301|688|689)/.test(String(code))) return 0.20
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
    + '&fields=f2,f3,f12,f13,f14,f18,f20,f21,f100'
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
      cap: Number(item?.f21) > 0 ? round(Number(item.f21)) : undefined,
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
    cap: floatCapOf(item),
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

/**
 * Merge one DT-pool snapshot into a day's "ever seen" map. Pure: exported for
 * tests. Existing rows keep their first-seen time and get the pool's richer
 * fields; everything not in the snapshot is marked as opened.
 */
export function mergeLimitDownSnapshot(seen, poolItems, { includeBJ = true, now = Date.now() } = {}) {
  const currentCodes = new Set()
  for (const item of poolItems) {
    const row = limitDownRowOf(item)
    if (row === undefined) continue
    if (!includeBJ && /^(4|8|920)/.test(row.code)) continue
    currentCodes.add(row.code)
    const previous = seen.get(row.code)
    seen.set(row.code, previous !== undefined
      ? { ...previous, ...row, firstSeen: previous.firstSeen }
      : { ...row, firstSeen: now })
  }
  for (const row of seen.values()) row.sealed = currentCodes.has(row.code)
  return seen
}

// ---------------------------------------------------------------------------
// Limit-down persistence + backfill
// ---------------------------------------------------------------------------

/** Directory for the day's "ever seen" snapshot: DSH cache when available. */
function limitDownDir() {
  const home = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME : ''
  return home !== '' ? join(home, 'cache', 'dsh-zt-ladder') : join(tmpdir(), 'dsh-zt-ladder')
}

function limitDownFilePath(date) {
  return join(limitDownDir(), `limitdown-${date}.json`)
}

/** Restore a day's snapshot written before a DSH restart (best effort). */
async function readLimitDownSeen(date) {
  try {
    const parsed = JSON.parse(await readFile(limitDownFilePath(date), 'utf8'))
    if (parsed?.date !== date || !Array.isArray(parsed.rows)) return new Map()
    const seen = new Map()
    for (const row of parsed.rows) {
      if (!row || !/^\d{6}$/.test(String(row.code ?? ''))) continue
      seen.set(String(row.code), { ...row, sealed: false })
      if (seen.size >= LIMIT_DOWN_MAX_ROWS) break
    }
    return seen
  } catch {
    return new Map()
  }
}

/** Persist the day's snapshot, throttled so a 5s tracker does not hammer the disk. */
function persistLimitDownSeen(date, seen) {
  const now = Date.now()
  const sealedCount = [...seen.values()].filter((row) => row.sealed).length
  // Membership + sealed state is what a restart needs; a price refresh can wait.
  const signature = `${seen.size}:${sealedCount}`
  if (signature === limitDownPersistSig && now - limitDownPersistAt < 30000) return
  limitDownPersistSig = signature
  limitDownPersistAt = now
  const rows = [...seen.values()].slice(0, LIMIT_DOWN_MAX_ROWS)
  void (async () => {
    try {
      await mkdir(limitDownDir(), { recursive: true })
      await writeFile(limitDownFilePath(date), JSON.stringify({ date, savedAt: now, rows }), 'utf8')
      // Keep the last few days only.
      const files = (await readdir(limitDownDir())).filter((name) => /^limitdown-\d{8}\.json$/.test(name)).sort()
      for (const name of files.slice(0, Math.max(0, files.length - LIMIT_DOWN_KEEP_DAYS))) {
        await unlink(join(limitDownDir(), name)).catch(() => {})
      }
    } catch {
      // Persistence is best effort; the in-memory map still works.
    }
  })()
}

/**
 * Best-effort recovery for stocks that touched the down limit before this Host
 * process started: scan the market's lowest-change pages, and keep a stock only
 * when today's low actually reached its limit-down price. The current-pct scan
 * cannot see a stock that already rebounded far above the cut-off, so this is
 * a heuristic, never the only source.
 */
async function backfillLimitDownSeen(settings, dates) {
  const secids = new Set()
  let added = 0
  for (let page = 1; page <= LIMIT_DOWN_SCAN_PAGES; page += 1) {
    const url = `https://push2.eastmoney.com/api/qt/clist/get?pn=${page}&pz=100&po=0&np=1&fltt=2&invt=2&fid=f3`
      + '&fs=m:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048'
      + '&fields=f2,f3,f12,f13,f14,f16,f18,f20,f21,f100'
    let rows = []
    try {
      const json = await getJson(url, HEADERS_EM, settings.httpTimeoutMs)
      rows = Array.isArray(json?.data?.diff) ? json.data.diff : []
    } catch {
      break
    }
    if (rows.length === 0) break
    for (const item of rows) {
      const code = String(item?.f12 ?? '')
      if (!/^\d{6}$/.test(code) || secids.has(code)) continue
      if (!settings.includeBJ && /^(4|8|920)/.test(code)) continue
      const name = String(item?.f14 ?? '')
      // N/C prefixed listings have no (or a much wider) first-day limit, so a
      // computed board limit would misclassify them.
      if (/^[NC]/.test(name)) continue
      const low = Number(item?.f16)
      const prevClose = Number(item?.f18)
      if (!Number.isFinite(low) || !Number.isFinite(prevClose) || prevClose <= 0 || low <= 0) continue
      const limitDownPrice = Math.round(prevClose * (1 - limitRatioOf(code, name)) * 100) / 100
      // Only a stock whose intraday low reached its limit-down price qualifies.
      if (low > limitDownPrice + 0.001) continue
      if (limitDownCache.seen.has(code)) continue
      const market = Number(item?.f13) || 0
      limitDownCache.seen.set(code, {
        code,
        name,
        market,
        secid: `${market}.${code}`,
        price: Number.isFinite(Number(item?.f2)) ? round(Number(item.f2)) : undefined,
        pct: Number.isFinite(Number(item?.f3)) ? round(Number(item.f3)) : undefined,
        cap: Number(item?.f21) > 0 ? round(Number(item.f21)) : undefined,
        days: 0,
        openCount: 0,
        sealFund: undefined,
        lastSeal: undefined,
        amount: undefined,
        turnover: undefined,
        industry: typeof item?.f100 === 'string' ? item.f100 : '',
        state: 'limitdown',
        tab: 'limitdown',
        sealed: false,
        firstSeen: Date.now(),
        backfilled: true,
      })
      secids.add(code)
      added += 1
    }
    const lastPct = Number(rows[rows.length - 1]?.f3)
    // Pages are sorted by change ascending: once the page tail is near flat,
    // the remaining pages cannot have touched the down limit (except rare
    // strong reversals, which the scan knowingly cannot recover).
    if (!Number.isFinite(lastPct) || lastPct > -1) break
  }
  return added
}

/** Cached, single-flight limit-down load with a per-day "ever seen" memory. */
async function limitDownOf(settings) {
  const now = Date.now()
  const dates = await resolveDates(settings, now)
  if (limitDownCache.date !== dates.dataDate) {
    limitDownCache.date = dates.dataDate
    limitDownCache.at = 0
    limitDownCache.data = undefined
    limitDownCache.seen = await readLimitDownSeen(dates.dataDate)
    limitDownCache.backfilledDate = ''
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
  mergeLimitDownSnapshot(limitDownCache.seen, pool, { includeBJ: settings.includeBJ })

  // A fresh process (or a date rollover) can be missing the part of the day
  // before it started; recover what the market snapshot can still prove.
  if (dates.marketOpen === true && limitDownCache.backfilledDate !== dates.dataDate) {
    if (limitDownBackfillInflight === undefined) {
      limitDownBackfillInflight = backfillLimitDownSeen(settings, dates)
        .catch(() => 0)
        .finally(() => { limitDownBackfillInflight = undefined })
    }
    await limitDownBackfillInflight
    limitDownCache.backfilledDate = dates.dataDate
  }

  const opened = [...limitDownCache.seen.values()].filter((row) => !row.sealed)
  if (opened.length > 0) {
    try {
      const quotes = await fetchQuotes(settings, opened.map((row) => row.secid))
      for (const row of opened) {
        const quote = quotes.get(row.secid)
        if (quote !== undefined) {
          row.price = quote.price
          row.pct = quote.pct
          if (row.industry === '' && typeof quote.industry === 'string') row.industry = quote.industry
        }
      }
    } catch {
      // Opened rows keep their last sealed price; the next tick retries.
    }
  }

  persistLimitDownSeen(dates.dataDate, limitDownCache.seen)

  const rows = [...limitDownCache.seen.values()]
    .sort((a, b) => Number(b.sealed) - Number(a.sealed)
      || b.days - a.days
      || a.openCount - b.openCount
      || (a.pct ?? 0) - (b.pct ?? 0))
    .slice(0, LIMIT_DOWN_MAX_ROWS)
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
 *
 * Tencent's JSON feed is primary for stocks (fast, carries the previous close
 * and the average); Sina's minute kline and Eastmoney's trends2 are fallbacks.
 * Indices go the other way round: Tencent and Sina report market-wide amount
 * over index volume for an index, which is not a price, so only Eastmoney
 * carries a real average line for them. A source that starts refusing requests
 * (Tencent WAF 501, Eastmoney socket reset) is skipped for a cool-down window
 * so a broken source cannot stall every hover.
 */
async function fetchTimeline(settings, secid, code) {
  const tencent = async () => {
    if (tencentBlockedUntil >= Date.now()) return undefined
    try {
      return await fetchTencentTimeline(settings, secid, code)
    } catch {
      tencentBlockedUntil = Date.now() + 60 * 1000
      return undefined
    }
  }
  const sina = async () => {
    try {
      return await fetchSinaTimeline(settings, secid, code)
    } catch {
      // Fall through to the next source.
      return undefined
    }
  }
  const eastmoney = async () => {
    if (emTimelineBlockedUntil >= Date.now()) return undefined
    try {
      return await fetchEmTimeline(settings, secid)
    } catch {
      emTimelineBlockedUntil = Date.now() + 5 * 60 * 1000
      return undefined
    }
  }
  const kind = securityKind(secid)
  const order = kind === 'index' ? [eastmoney, tencent, sina] : [tencent, sina, eastmoney]
  for (const source of order) {
    const data = await source()
    // Before the auction a source can answer with an empty session (Eastmoney
    // returns `trends: []` for an index pre-open); that is not a usable line,
    // so fall through to the next source instead of showing a blank chart.
    if (data !== undefined && Array.isArray(data.points) && data.points.length > 0) {
      return { ...data, points: clampAverage(data.points, kind) }
    }
  }
  return undefined
}

/**
 * Replace averages that fall outside the day's price range with the price.
 * Only used for indices: Tencent and Sina report market-wide amount over index
 * volume, which is not a price, so their average lands far outside the day's
 * minute closes and would flatten the chart's y-axis. A stock's VWAP is real
 * data (and can legitimately sit outside the minute-close range after a spike),
 * so stock lines are returned untouched.
 */
export function clampAverage(points, kind = 'stock') {
  const list = Array.isArray(points) ? points : []
  if (kind !== 'index') return list
  let low = Infinity
  let high = -Infinity
  for (const point of list) {
    const price = Number(point?.[1])
    if (!Number.isFinite(price)) continue
    if (price < low) low = price
    if (price > high) high = price
  }
  if (!Number.isFinite(low) || !Number.isFinite(high)) return list
  const min = low * 0.99
  const max = high * 1.01
  return list.map((point) => {
    const avg = Number(point?.[2])
    return Number.isFinite(avg) && avg >= min && avg <= max ? point : [point[0], point[1], point[1], point[3]]
  })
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
async function fetchTencentTimeline(settings, secid, code) {
  const symbol = marketSymbol(secid)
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
async function fetchSinaTimeline(settings, secid, code) {
  const symbol = marketSymbol(secid)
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

/** Eastmoney secid → quote symbol used by Tencent and Sina. */
export function marketSymbol(secid) {
  const match = /^([01])\.(\d{6})$/.exec(String(secid ?? ''))
  if (match === null) return undefined
  const [, market, code] = match
  // Beijing exchange keeps its own prefix; its stocks and index are market 0.
  if (/^(4|8|920)/.test(code)) return `bj${code}`
  return market === '1' ? `sh${code}` : `sz${code}`
}

/**
 * Index / stock / exchange-listed fund, from the code range:
 * - indices: Shanghai `1.000xxx`, Shenzhen `0.399xxx`, Beijing `0.899xxx`;
 * - funds (ETF/LOF/REIT, all quote 3 decimals): Shanghai `1.5xxxxx`,
 *   Shenzhen `0.15xxxx` / `0.16xxxx` / `0.18xxxx`;
 * - everything else is a stock (Shenzhen main board `000xxx` included, which
 *   is why the market prefix decides).
 */
export function securityKind(secid) {
  const match = /^([01])\.(\d{6})$/.exec(String(secid ?? ''))
  if (match === null) return undefined
  const [, market, code] = match
  if (market === '1' && code.startsWith('000')) return 'index'
  if (market === '0' && (code.startsWith('399') || code.startsWith('899'))) return 'index'
  if (market === '1' && code.startsWith('5')) return 'fund'
  if (market === '0' && /^1[568]/.test(code)) return 'fund'
  return 'stock'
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
      // `secid` lets the Client tell two securities that share a code apart
      // (000001 is both 平安银行 and 上证指数) when it reuses a previous line.
      const payload = { ok: true, secid, kind: securityKind(secid), ...data }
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
  if (typeof settings.watchSourceUrl !== 'string' || !/^https?:\/\/\S+$/i.test(settings.watchSourceUrl.trim())) {
    settings.watchSourceUrl = DEFAULTS.watchSourceUrl
  } else {
    settings.watchSourceUrl = settings.watchSourceUrl.trim()
  }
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

/**
 * Feasibility POC (NOT plugin code).
 *
 * Purpose: prove that a public, key-free data path can build the 连板天梯
 * view before any plugin code is written:
 *   - 今日/昨日 涨停池  -> 东财 push2ex (连板数、首封时间、封单、行业)
 *   - 炸板池           -> 东财 push2ex (区分“未晋级”与“炸板”)
 *   - 实时价格/涨跌幅  -> 东财 push2 ulist (昨日涨停今日未涨停的灰票)
 *   - 涨停原因/题材    -> 选股宝 surge_reason / 同花顺 reason_type / 东财行业
 *   - 分时             -> 东财 trends2
 *
 * Output: prototype/data.json consumed by prototype/index.html.
 * Run:    node prototype/tools/fetch-poc.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT = join(HERE, '..', 'data.json')

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const EM_UT = '7eea3edcaed734bea9cbfc24409ed989'

const HEADERS_EM = { 'user-agent': UA, referer: 'https://quote.eastmoney.com/ztb/detail', accept: '*/*' }
const HEADERS_THS = { 'user-agent': UA, referer: 'https://data.10jqka.com.cn/datacenterph/limitup/limtupInfo.html', accept: '*/*' }
const HEADERS_XGB = { 'user-agent': UA, accept: '*/*' }

async function getJson(url, headers, timeoutMs = 15000) {
  let lastError
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const text = await response.text()
      return JSON.parse(text)
    } catch (error) {
      lastError = error
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
    }
  }
  throw lastError
}

const pad = (n) => String(n).padStart(2, '0')

/** Last trading days as ['20261126', '20261127']; Tencent kline, EM fallback. */
async function tradingDays() {
  try {
    const url = 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh000001,day,,,10,qfq'
    const json = await getJson(url, { 'user-agent': UA, accept: '*/*' })
    const days = (json?.data?.sh000001?.day ?? []).map((row) => String(row[0]).replaceAll('-', ''))
    if (days.length >= 2) return days.sort()
  } catch {
    // Fall through to Eastmoney.
  }
  const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?fields1=f1%2Cf2%2Cf3%2Cf4%2Cf5%2Cf6&fields2=f51%2Cf52%2Cf53&klt=101&fqt=1&secid=1.000001&beg=20260901&end=20500101&lmt=20&ut=${EM_UT}`
  const json = await getJson(url, HEADERS_EM)
  const klines = json?.data?.klines ?? []
  return klines.map((line) => line.split(',')[0].replaceAll('-', '')).sort()
}

/** Full 涨停池 for one trade date. */
async function ztPool(date) {
  const url = `https://push2ex.eastmoney.com/getTopicZTPool?ut=${EM_UT}&dpt=wz.ztzt&Pageindex=0&pagesize=500&sort=fbt%3Aasc&date=${date}`
  const json = await getJson(url, HEADERS_EM)
  return json?.data?.pool ?? []
}

/** 炸板池 for one trade date. */
async function zbPool(date) {
  const url = `https://push2ex.eastmoney.com/getTopicZBPool?ut=${EM_UT}&dpt=wz.ztzt&Pageindex=0&pagesize=500&sort=fbt%3Aasc&date=${date}`
  const json = await getJson(url, HEADERS_EM)
  return json?.data?.pool ?? []
}

/** 选股宝涨停池：原因 + 题材。 */
async function xgbPool() {
  try {
    const json = await getJson('https://flash-api.xuangubao.cn/api/pool/detail?pool_name=limit_up', HEADERS_XGB)
    return Array.isArray(json?.data) ? json.data : []
  } catch {
    return []
  }
}

/** 同花顺涨停池：原因类别兜底。 */
async function thsPool(date) {
  const field = '199112,10,9001,330323,330324,330325,9002,330329,133971,133970,1968584,3475914,9003,9004,330339'
  const url = `https://data.10jqka.com.cn/dataapi/limit_up/limit_up_pool?page=1&limit=200&field=${field}&filter=HS,GEM2STAR&order_field=330324&order_type=0&date=${date}`
  try {
    const json = await getJson(url, HEADERS_THS)
    return Array.isArray(json?.data?.info) ? json.data.info : []
  } catch {
    return []
  }
}

/** Batch live quotes; returns Map code -> { price, pct }. */
async function quotes(secids) {
  const map = new Map()
  for (let i = 0; i < secids.length; i += 60) {
    const chunk = secids.slice(i, i + 60)
    const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&secids=${chunk.join(',')}&fields=f2,f3,f12,f13,f14&ut=fa5fd1943c7b386f172d6893dbfba10b`
    try {
      const json = await getJson(url, HEADERS_EM)
      for (const row of json?.data?.diff ?? []) {
        map.set(String(row.f12), { price: row.f2, pct: row.f3, name: row.f14 })
      }
    } catch {
      // A missing quote only greys one row.
    }
  }
  return map
}

/** One stock's minute series (today). */
async function minutes(secid) {
  const url = `https://push2his.eastmoney.com/api/qt/stock/trends2/get?secid=${secid}&fields1=f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13&fields2=f51,f52,f53,f54,f55,f56,f57,f58&iscr=0&ndays=1&ut=${EM_UT}`
  try {
    const json = await getJson(url, HEADERS_EM)
    const data = json?.data
    if (data === null || data === undefined) return undefined
    const points = (data.trends ?? []).map((line) => {
      const [time, open, close, high, low, volume, amount, avg] = line.split(',')
      const [, hhmm] = time.split(' ')
      return [hhmm, Number(close), Number(avg), Number(volume)]
    })
    return { preClose: data.preClose, points }
  } catch {
    return undefined
  }
}

const shortTime = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return undefined
  const s = String(Math.trunc(n)).padStart(6, '0')
  return `${s.slice(0, 2)}:${s.slice(2, 4)}:${s.slice(4, 6)}`
}

const round = (value, digits = 2) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function normalizeXgb(item) {
  const reason = item?.surge_reason
  const plates = Array.isArray(reason?.related_plates)
    ? reason.related_plates.map((plate) => plate?.plate_name).filter((name) => typeof name === 'string' && name !== '')
    : []
  return {
    reason: typeof reason?.stock_reason === 'string' && reason.stock_reason.trim() !== '' ? reason.stock_reason.trim() : undefined,
    plates,
  }
}

async function main() {
  const days = await tradingDays()
  if (days.length < 2) throw new Error('cannot resolve trading days')
  const today = days[days.length - 1]
  const prev = days[days.length - 2]
  console.log(`trade dates: today=${today} prev=${prev}`)

  const [todayPool, prevPool, todayZb, xgb, thsToday, thsPrev] = await Promise.all([
    ztPool(today), ztPool(prev), zbPool(today), xgbPool(), thsPool(today), thsPool(prev),
  ])
  console.log(`today=+${todayPool.length} prev=+${prevPool.length} zb=+${todayZb.length} xgb=${xgb.length} ths=${thsToday.length}/${thsPrev.length}`)

  // Reasons: 选股宝 > 同花顺 > 东财行业
  const xgbByCode = new Map()
  for (const item of xgb) {
    const code = String(item?.symbol ?? '').split('.')[0]
    if (code !== '') xgbByCode.set(code, normalizeXgb(item))
  }
  const thsByCode = new Map()
  for (const item of [...thsToday, ...thsPrev]) {
    const code = String(item?.code ?? '')
    if (code !== '' && !thsByCode.has(code)) thsByCode.set(code, item)
  }

  const reasonOf = (code, industry) => {
    const fromXgb = xgbByCode.get(code)
    if (fromXgb?.reason !== undefined) {
      return { reason: fromXgb.reason, plates: fromXgb.plates, source: 'xuangubao' }
    }
    const fromThs = thsByCode.get(code)
    if (typeof fromThs?.reason_type === 'string' && fromThs.reason_type.trim() !== '') {
      return { reason: fromThs.reason_type.trim(), plates: [], source: '10jqka' }
    }
    return { reason: industry ?? '', plates: [], source: 'eastmoney-industry' }
  }

  const toRow = (item, tab, state, extra) => {
    const code = String(item.c)
    const reason = reasonOf(code, item.hybk)
    return {
      code,
      name: item.n,
      market: item.m,
      secid: `${item.m}.${code}`,
      price: round(item.p / 1000),
      pct: round(item.zdp),
      lbc: item.lbc,
      fbt: shortTime(item.fbt),
      fbtValue: item.fbt,
      fund: item.fund,
      amount: item.amount,
      turnover: round(item.hs),
      industry: item.hybk,
      zttj: item.zttj,
      reason: reason.reason,
      reasonSource: reason.source,
      plates: reason.plates,
      tab,
      state,
      ...extra,
    }
  }

  const todayByCode = new Map(todayPool.map((item) => [String(item.c), item]))
  const zbByCode = new Map(todayZb.map((item) => [String(item.c), item]))
  const prevByCode = new Map(prevPool.map((item) => [String(item.c), item]))

  const rows = []
  const tabs = []

  // 首板：今日连板数 = 1
  const firstBoards = todayPool.filter((item) => item.lbc === 1)
  tabs.push({ key: 'b1', label: '首板', candidates: firstBoards.length, promoted: firstBoards.length })
  for (const item of firstBoards) rows.push(toRow(item, 'b1', 'sealed', { prevLbc: 0 }))

  // 二板 ~ 七板+：昨日 (N-1) 板全部参选，今日 N 板为晋级
  const ladder = [
    { key: 'b2', label: '二板', level: 2 },
    { key: 'b3', label: '三板', level: 3 },
    { key: 'b4', label: '四板', level: 4 },
    { key: 'b5', label: '五板', level: 5 },
    { key: 'b6', label: '六板', level: 6 },
    { key: 'b7', label: '七板+', level: 7 },
  ]

  const quoteNeeded = new Set()
  for (const tab of ladder) {
    const candidates = prevPool.filter((item) => (tab.level === 7 ? item.lbc >= 6 : item.lbc === tab.level - 1))
    const promoted = candidates.filter((item) => {
      const live = todayByCode.get(String(item.c))
      return live !== undefined && (tab.level === 7 ? live.lbc >= 7 : live.lbc === tab.level)
    })
    tabs.push({ key: tab.key, label: tab.label, candidates: candidates.length, promoted: promoted.length })

    for (const item of candidates) {
      const code = String(item.c)
      const live = todayByCode.get(code)
      const broken = zbByCode.get(code)
      const isPromoted = live !== undefined && (tab.level === 7 ? live.lbc >= 7 : live.lbc === tab.level)
      const state = isPromoted ? 'promoted' : broken !== undefined ? 'broken' : 'failed'
      if (isPromoted) {
        rows.push(toRow(live, tab.key, state, { prevLbc: item.lbc, prevFbt: shortTime(item.fbt) }))
      } else {
        quoteNeeded.add(`${item.m}.${code}`)
        rows.push(toRow(item, tab.key, state, {
          price: undefined,
          pct: undefined,
          prevLbc: item.lbc,
          prevFbt: shortTime(item.fbt),
          fbt: undefined,
          fbtValue: undefined,
          todayZbc: broken?.zbc,
        }))
      }
    }
  }

  const quoteMap = await quotes([...quoteNeeded])
  for (const row of rows) {
    if (row.state !== 'failed' && row.state !== 'broken') continue
    const quote = quoteMap.get(row.code)
    if (quote !== undefined) {
      row.price = round(quote.price)
      row.pct = round(quote.pct)
    }
  }

  // 分时样本：默认首板前排 + 二板全部晋级/未晋级样本
  const minuteTargets = [
    ...rows.filter((row) => row.tab === 'b2').slice(0, 10),
    ...rows.filter((row) => row.tab === 'b1').slice(0, 8),
  ]
  const minuteByCode = {}
  for (let i = 0; i < minuteTargets.length; i += 4) {
    const chunk = minuteTargets.slice(i, i + 4)
    const results = await Promise.all(chunk.map((row) => minutes(row.secid)))
    chunk.forEach((row, index) => {
      if (results[index] !== undefined) minuteByCode[row.code] = results[index]
    })
  }
  console.log(`minute samples: ${Object.keys(minuteByCode).length}/${minuteTargets.length}`)

  const todayQuotes = await quotes([...new Set(todayPool.map((item) => `${item.m}.${item.c}`))])
  const data = {
    generatedAt: new Date().toISOString(),
    tradeDate: `${today.slice(0, 4)}-${today.slice(4, 6)}-${today.slice(6, 8)}`,
    prevTradeDate: `${prev.slice(0, 4)}-${prev.slice(4, 6)}-${prev.slice(6, 8)}`,
    stats: {
      limitUp: todayPool.length,
      broken: todayZb.length,
      prevLimitUp: prevPool.length,
      maxBoard: todayPool.reduce((max, item) => Math.max(max, item.lbc), 0),
      source: 'eastmoney/xuangubao/10jqka',
    },
    tabs,
    rows,
    minuteByCode,
    todayQuotesSample: todayQuotes.size,
  }
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, JSON.stringify(data), 'utf8')
  writeFileSync(OUT.replace(/\.json$/, '.js'), `window.__ZT_DATA__ = ${JSON.stringify(data)}\n`, 'utf8')
  console.log(`wrote ${OUT}`)
  console.log(tabs.map((tab) => `${tab.label}:${tab.promoted}/${tab.candidates}`).join('  '))
}

main().catch((error) => {
  console.error('POC failed:', error)
  process.exitCode = 1
})

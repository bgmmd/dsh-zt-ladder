import test from 'node:test'
import assert from 'node:assert/strict'
import { assembleLadder, breadthOf, clampAverage, formatYmd, isAuctionSeal, limitPriceOf, limitRatioOf, marketBreadthOf, marketStatusOf, marketSymbol, mergeLimitDownSnapshot, mergeRecentReasons, normalizeDailyKlines, normalizeTencentDaily, parseTencentMinute, parseWatchSource, platesOfReason, quotesBySecid, resolveConfig, searchResultsOf, securityKind, shortTime, sortTabRows, sprintBoardLabel, uniquePoolRows, __internal } from '../index.js'

const settings = resolveConfig({ autoRefreshSec: 3 })

const today = [
  { c: '000001', m: 0, n: '新首板A', p: 11000, zdp: 10, lbc: 1, fbt: 93000, fund: 1e8, hybk: '软件' },
  { c: '000002', m: 0, n: '新首板B', p: 5500, zdp: 9.98, lbc: 1, fbt: 93100, fund: 2e8, hybk: '硬件' },
  { c: '600001', m: 1, n: '晋级二板', p: 12000, zdp: 10, lbc: 2, fbt: 92500, fund: 3e8, hybk: '软件' },
  { c: '600002', m: 1, n: '晋级三板', p: 13000, zdp: 10, lbc: 3, fbt: 92501, fund: 4e8, hybk: '软件' },
  { c: '600003', m: 1, n: '晋级四板', p: 14000, zdp: 10, lbc: 4, fbt: 92502, fund: 5e8, hybk: '软件' },
  { c: '600004', m: 1, n: '晋级五板', p: 15000, zdp: 10, lbc: 5, fbt: 92503, fund: 6e8, hybk: '软件' },
  { c: '600005', m: 1, n: '晋级六板', p: 16000, zdp: 10, lbc: 6, fbt: 92504, fund: 7e8, hybk: '软件' },
  { c: '600006', m: 1, n: '晋级七板', p: 17000, zdp: 10, lbc: 7, fbt: 92505, fund: 8e8, hybk: '软件' },
]

const prev = [
  { c: '600001', m: 1, n: '晋级二板', lbc: 1, fbt: 93000, hybk: '软件' },
  { c: '600002', m: 1, n: '晋级三板', lbc: 2, fbt: 93001, hybk: '软件' },
  { c: '600003', m: 1, n: '晋级四板', lbc: 3, fbt: 93002, hybk: '软件' },
  { c: '600004', m: 1, n: '晋级五板', lbc: 4, fbt: 93003, hybk: '软件' },
  { c: '600005', m: 1, n: '晋级六板', lbc: 5, fbt: 93004, hybk: '软件' },
  { c: '600006', m: 1, n: '晋级七板', lbc: 6, fbt: 93005, hybk: '软件' },
  { c: '600010', m: 1, n: '掉队首板', lbc: 1, fbt: 93010, hybk: '软件' },
  { c: '600011', m: 1, n: '炸板首板', lbc: 1, fbt: 93011, hybk: '软件' },
  { c: '600012', m: 1, n: '掉队二板', lbc: 2, fbt: 93012, hybk: '软件' },
]

const zb = [{ c: '600011', m: 1, n: '炸板首板', zbc: 2 }]

test('shortTime formats the exchange time field', () => {
  assert.equal(shortTime(92500), '09:25:00')
  assert.equal(shortTime(93018), '09:30:18')
  assert.equal(shortTime(0), undefined)
  assert.equal(shortTime(undefined), undefined)
})

test('formatYmd renders an iso trade date', () => {
  assert.equal(formatYmd('20261127'), '2026-11-27')
  assert.equal(formatYmd('bad'), 'bad')
})

test('resolveConfig clamps invalid values and normalizes tabs', () => {
  const merged = resolveConfig({ autoRefreshSec: -3, tabs: ['b1', 'b2', 'nope'], maxReasonLength: 0 })
  assert.equal(merged.autoRefreshSec, 3)
  assert.deepEqual(merged.tabs, ['b1', 'b2'])
  assert.equal(merged.maxReasonLength, 160)
  assert.equal(merged.includeBJ, true)
  assert.deepEqual(__internal.DEFAULTS.tabs.length, 7)
  // Remote watchlist source: default LAN service, configurable, invalid falls back.
  assert.equal(merged.watchSourceUrl, 'http://192.168.31.3:8090/api/watchlist')
  assert.equal(resolveConfig({ watchSourceUrl: ' http://10.0.0.2:9000/api/watchlist ' }).watchSourceUrl, 'http://10.0.0.2:9000/api/watchlist')
  assert.equal(resolveConfig({ watchSourceUrl: 'javascript:alert(1)' }).watchSourceUrl, 'http://192.168.31.3:8090/api/watchlist')
})

test('parseWatchSource maps exchange-prefixed remote codes to watchlist entries', () => {
  const list = parseWatchSource({
    items: [
      { code: 'sz002889', name: '东方嘉盛' },
      { code: 'sh600185', name: '珠免集团' },
      { code: 'bj430047', name: '诺思兰德' },
      { code: '600171', name: '上海贝岭' },
      { code: '000799', name: '酒鬼酒' },
      { code: 'sh510300', name: '沪深300ETF' },
      { code: 'SZ002889', name: '东方嘉盛(重复)' },
      { code: 'hk00700', name: '腾讯控股' },
      { code: '12345', name: '无效' },
      null,
    ],
  })
  assert.deepEqual(list, [
    { code: '002889', name: '东方嘉盛', secid: '0.002889', kind: 'stock' },
    { code: '600185', name: '珠免集团', secid: '1.600185', kind: 'stock' },
    { code: '430047', name: '诺思兰德', secid: '0.430047', kind: 'stock' },
    { code: '600171', name: '上海贝岭', secid: '1.600171', kind: 'stock' },
    { code: '000799', name: '酒鬼酒', secid: '0.000799', kind: 'stock' },
    { code: '510300', name: '沪深300ETF', secid: '1.510300', kind: 'fund' },
  ])
  assert.deepEqual(parseWatchSource(null), [])
  assert.deepEqual(parseWatchSource({ items: 'nope' }), [])
  // An index code shared with a stock still maps by its exchange prefix.
  assert.deepEqual(parseWatchSource({ items: [{ code: 'sh000001', name: '上证指数' }] }), [
    { code: '000001', name: '上证指数', secid: '1.000001', kind: 'index' },
  ])
})

test('assembleLadder maps yesterday candidates to today promotion states', () => {
  const reasons = new Map([
    ['600010', { text: '算力+并购', source: 'xuangubao', plates: ['算力'] }],
  ])
  const { tabs, rows, stats } = assembleLadder({
    todayPool: today, prevPool: prev, zbPool: zb, reasonMap: reasons, settings,
  })
  const byKey = new Map(tabs.map((tab) => [tab.key, tab]))
  assert.deepEqual(
    tabs.map((tab) => [tab.key, tab.promoted, tab.candidates]),
    [['b1', 2, 2], ['b2', 1, 3], ['b3', 1, 2], ['b4', 1, 1], ['b5', 1, 1], ['b6', 1, 1], ['b7', 1, 1]],
  )
  assert.equal(byKey.get('b2').label, '二板')

  const b2 = rows.filter((row) => row.tab === 'b2')
  assert.equal(b2.length, 3)
  const promoted = b2.find((row) => row.code === '600001')
  assert.equal(promoted.state, 'promoted')
  assert.equal(promoted.auction, true)
  assert.equal(rows.find((row) => row.code === '000001').auction, false)
  assert.equal(promoted.prevLbc, 1)
  assert.equal(promoted.fbt, '09:25:00')
  const failed = b2.find((row) => row.code === '600010')
  assert.equal(failed.state, 'failed')
  assert.equal(failed.lbc, 0)
  assert.equal(failed.reasonSource, 'xuangubao')
  assert.equal(failed.plates[0], '算力')
  const broken = rows.find((row) => row.code === '600011')
  assert.equal(broken.state, 'broken')

  // f1 (yesterday 6 boards) belongs to the aggregate b7 tab only.
  assert.ok(rows.some((row) => row.tab === 'b7' && row.code === '600006' && row.state === 'promoted'))

  assert.deepEqual(stats, { limitUp: 8, broken: 1, prevLimitUp: 9, maxBoard: 7 })
})

test('first-board tab records broken first boards as grey rows', () => {
  const brokenFirst = {
    c: '600201', m: 1, n: '炸板首板', p: 5500, zdp: 4.5, zbc: 2, fbt: 93500,
    ltsz: 1.5e9, hybk: '软件', amount: 1e8, hs: 6.5,
  }
  const brokenHigher = { c: '600010', m: 1, n: '掉队首板', p: 10000, zdp: 3.2, zbc: 1, fbt: 93010, hybk: '软件' }
  const { tabs, rows, stats } = assembleLadder({
    todayPool: today, prevPool: prev, zbPool: [brokenFirst, brokenHigher], settings,
  })
  const b1 = rows.filter((row) => row.tab === 'b1')
  assert.equal(b1.filter((row) => row.state === 'sealed').length, 2)
  const broken = b1.filter((row) => row.state === 'broken')
  assert.equal(broken.length, 1, 'only the attempted first board is added to b1')
  assert.equal(broken[0].code, '600201')
  assert.equal(broken[0].price, 5.5)
  assert.equal(broken[0].pct, 4.5)
  assert.equal(broken[0].fbt, '09:35:00')
  assert.equal(broken[0].cap, 1.5e9)
  assert.equal(broken[0].todayZbc, 2)
  assert.equal(b1[b1.length - 1].state, 'broken', 'broken first boards sort after sealed ones')
  const tab = tabs.find((item) => item.key === 'b1')
  assert.deepEqual([tab.candidates, tab.promoted, tab.broken], [2, 2, 1])
  // The stock that was on a board yesterday stays in that higher tab, as broken.
  assert.ok(!b1.some((row) => row.code === '600010'))
  assert.ok(rows.some((row) => row.tab === 'b2' && row.code === '600010' && row.state === 'broken'))
  assert.equal(stats.broken, 2)
})

test('assembleLadder respects the configured tab set', () => {
  const { tabs } = assembleLadder({
    todayPool: today, prevPool: prev, zbPool: zb, settings: resolveConfig({ tabs: ['b1', 'b2'] }),
  })
  assert.deepEqual(tabs.map((tab) => tab.key), ['b1', 'b2'])
})

test('uniquePoolRows removes repeated pool rows without reordering', () => {
  const rows = uniquePoolRows([
    { c: '600001', m: 1, n: 'A', lbc: 1, lbt: 100 },
    // Repeated while Eastmoney rebuilds the snapshot: the fresher row wins,
    // but the stock keeps its original position in the list.
    { c: '600001', m: 1, n: 'A', lbc: 1, lbt: 200 },
    { c: '000001', m: 0, n: 'B', lbc: 1 },
    // A stock and an index may share digits but not the market prefix.
    { c: '000001', m: 1, n: '上证指数', lbc: 0 },
    { c: '600002', m: 1, n: 'C', lbc: 1 },
  ])
  assert.deepEqual(rows.map((item) => `${item.m}.${item.c}`), ['1.600001', '0.000001', '1.000001', '1.600002'])
  assert.equal(rows[0].lbt, 200, 'the fresher duplicate is kept in place')
  assert.deepEqual(uniquePoolRows(undefined), [])
})

test('assembleLadder dedupes a pool that repeats stocks (Eastmoney quirk)', () => {
  const duplicatedToday = [...today, today[0], today[0]]
  const duplicatedPrev = [...prev, prev[0], prev[0], prev[6]]
  const { tabs, rows, stats } = assembleLadder({
    todayPool: duplicatedToday, prevPool: duplicatedPrev, zbPool: [], settings,
  })
  assert.deepEqual(stats, { limitUp: 8, broken: 0, prevLimitUp: 9, maxBoard: 7 })
  const b1 = rows.filter((row) => row.tab === 'b1')
  assert.equal(b1.length, 2, 'first-board rows are not repeated')
  assert.equal(new Set(b1.map((row) => row.code)).size, b1.length)
  const b2 = rows.filter((row) => row.tab === 'b2')
  assert.deepEqual(b2.map((row) => row.code).sort(), ['600001', '600010', '600011'])
  assert.equal(tabs.find((tab) => tab.key === 'b2').candidates, 3)
})

test('ladder rows carry float market cap from the pools', () => {
  const { rows } = assembleLadder({
    todayPool: [
      { c: '600101', m: 1, n: '今日首板', p: 11000, zdp: 10, lbc: 1, fbt: 93000, fund: 1e8, hybk: '软件', ltsz: 2761792392.4 },
      { c: '600102', m: 1, n: '今日二板', p: 12000, zdp: 10, lbc: 2, fbt: 92500, fund: 2e8, hybk: '软件', ltsz: 5.5e8 },
    ],
    prevPool: [
      { c: '600102', m: 1, n: '今日二板', lbc: 1, fbt: 93001, hybk: '软件', ltsz: 5.1e8 },
      { c: '600103', m: 1, n: '掉队候选', lbc: 1, fbt: 93002, hybk: '软件', ltsz: 86600000 },
    ],
    zbPool: [], settings,
  })
  assert.equal(rows.find((row) => row.code === '600101' && row.tab === 'b1').cap, 2761792392.4, 'first board cap from today pool')
  assert.equal(rows.find((row) => row.code === '600102' && row.tab === 'b2').cap, 5.5e8, 'promoted row cap from today pool')
  assert.equal(rows.find((row) => row.code === '600103' && row.tab === 'b2').cap, 86600000, 'candidate cap from yesterday pool')
  // Missing ltsz stays undefined (Client renders an em dash).
  const { rows: bare } = assembleLadder({ todayPool: [{ c: '600104', m: 1, n: '无市值', p: 10000, zdp: 10, lbc: 1 }], prevPool: [], zbPool: [], settings })
  assert.equal(bare[0].cap, undefined)
})

test('sortTabRows puts promoted rows first, ordered by seal time', () => {
  const sorted = sortTabRows([
    { code: 'x', state: 'failed', pct: 7 },
    { code: 'y', state: 'promoted', fbtValue: 93001 },
    { code: 'z', state: 'promoted', fbtValue: 92500 },
    { code: 'w', state: 'failed', pct: -2 },
  ])
  assert.deepEqual(sorted.map((row) => row.code), ['z', 'y', 'x', 'w'])
})

test('rows fall back to the industry when no reason source hits', () => {
  const { rows } = assembleLadder({
    todayPool: [today[0]], prevPool: [], zbPool: [], settings,
  })
  assert.equal(rows[0].reason, '软件')
  assert.equal(rows[0].reasonSource, 'eastmoney-industry')
})

test('parseTencentMinute handles lots (main board) and derives the average', () => {
  const quote = ['51', '海宁皮城', '002344', '3.70', '3.36']
  const parsed = parseTencentMinute([
    '0930 3.70 28584 10576080.00',
    '0931 3.70 44153 16336610.00',
  ], quote)
  assert.equal(parsed.preClose, 3.36)
  assert.equal(parsed.points.length, 2)
  assert.equal(parsed.points[0][0], '09:30')
  // Tencent reports cumulative volume: each point carries that minute's delta.
  assert.deepEqual(parsed.points.map((point) => point[3]), [28584, 15569])
  assert.ok(Math.abs(parsed.points[0][2] - 3.7) < 0.01)
  assert.ok(Math.abs(parsed.points[1][2] - 3.7) < 0.01)
})

test('parseTencentMinute turns cumulative volume into per-minute volume', () => {
  const quote = ['51', 'Demo', '000001', '10.50', '10.00']
  const parsed = parseTencentMinute([
    '0930 10.00 100 100000',
    '0931 11.00 300 320000',
    '0932 10.50 350 373000',
  ], quote)
  assert.deepEqual(parsed.points.map((point) => point[3]), [100, 200, 50])
  assert.ok(Math.abs(parsed.points[1][2] - 320000 / 30000) < 0.01)
  assert.ok(Math.abs(parsed.points[2][2] - 373000 / 35000) < 0.01)
})

test('parseTencentMinute handles shares (STAR) without a 100x average error', () => {
  const quote = ['51', '腾景科技', '688195', '102.34', '85.28']
  const parsed = parseTencentMinute(['0930 86.70 28743 2492018.00'], quote)
  assert.equal(parsed.points.length, 1)
  assert.ok(Math.abs(parsed.points[0][2] - 86.7) < 0.05)
  // Shares are normalised to lots for the chart and the hover readout.
  assert.ok(Math.abs(parsed.points[0][3] - 287.43) < 0.01)
})

test('parseTencentMinute tolerates BSE rows without an amount field', () => {
  const quote = ['51', '汉鑫科技', '920092', '24.59', '18.92']
  const parsed = parseTencentMinute(['0930 19.27 28', '0931 20.22 1146'], quote)
  assert.equal(parsed.points.length, 2)
  assert.equal(parsed.points[0][2], 19.27)
  assert.ok(Math.abs(parsed.points[1][2] - (19.27 * 28 + 20.22 * 1146) / (28 + 1146)) < 0.01)
})

test('parseTencentMinute drops after-hours rows', () => {
  const parsed = parseTencentMinute(['1459 10.00 10 10000', '1500 10.10 10 10100', '1508 10.20 10 10200'], [])
  assert.deepEqual(parsed.points.map((point) => point[0]), ['14:59', '15:00'])
})

test('market phase comes from the clock, not from the data date', () => {
  assert.equal(marketStatusOf({ weekday: true, minutes: 500 }), 'preopen')
  assert.equal(marketStatusOf({ weekday: true, minutes: 556 }), 'open')
  assert.equal(marketStatusOf({ weekday: true, minutes: 905 }), 'open')
  assert.equal(marketStatusOf({ weekday: true, minutes: 906 }), 'closed')
  assert.equal(marketStatusOf({ weekday: false, minutes: 600 }), 'closed')
})

test('isAuctionSeal marks first seals up to 09:25:59', () => {
  assert.equal(isAuctionSeal(92500), true)
  assert.equal(isAuctionSeal(92559), true)
  assert.equal(isAuctionSeal(92600), false)
  assert.equal(isAuctionSeal(93000), false)
  assert.equal(isAuctionSeal(0), false)
  assert.equal(isAuctionSeal(undefined), false)
})

test('reason rows keep up to six theme tags for statistics', () => {
  const reasons = new Map([
    ['600010', { text: 'reason', source: 'test', plates: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }],
  ])
  const { rows } = assembleLadder({
    todayPool: today, prevPool: prev, zbPool: zb, reasonMap: reasons, settings,
  })
  const row = rows.find((item) => item.code === '600010')
  assert.equal(row.plates.length, 6)
})

test('normalizeDailyKlines maps Eastmoney daily rows and skips broken lines', () => {
  const rows = normalizeDailyKlines([
    '2026-11-28,10.00,10.50,10.80,9.90,12345,13000000.00,9.00,5.00,0.50,2.10',
    '2026-12-01,10.50,10.20,10.65,10.10,8000,8300000.00,5.24,-2.86,-0.30,1.40',
    'broken,row',
    '2026-12-02,-,10.30,10.40,10.00,0,0,0,0,0,0',
  ])
  assert.equal(rows.length, 2)
  assert.deepEqual(rows[0], {
    date: '2026-11-28', open: 10, close: 10.5, high: 10.8, low: 9.9,
    volume: 12345, amount: 13000000, amplitude: 9, pct: 5, turnover: 2.1,
  })
  assert.equal(rows[1].date, '2026-12-01')
  assert.equal(rows[1].volume, 8000)
})

test('normalizeTencentDaily maps qfq rows and derives change', () => {
  const rows = normalizeTencentDaily([
    ['2026-12-01', '41.730', '41.730', '43.000', '41.730', '660453.000'],
    ['2026-12-02', '41.300', '39.730', '42.660', '39.060', '538248.000'],
    ['2026-12-03', '-', '-', '-', '-', '-'],
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].pct, 0)
  assert.deepEqual(rows[1], {
    date: '2026-12-02', open: 41.3, close: 39.73, high: 42.66, low: 39.06,
    volume: 538248, amount: 0, amplitude: 8.63, pct: -4.79, turnover: 0,
  })
})

test('limit ratios follow the board; ST now shares its board limit', () => {
  assert.equal(limitRatioOf('600000', '浦发银行'), 0.10)
  assert.equal(limitRatioOf('000001', '平安银行'), 0.10)
  assert.equal(limitRatioOf('300001', '特锐德'), 0.20)
  assert.equal(limitRatioOf('688001', '华兴源创'), 0.20)
  assert.equal(limitRatioOf('920001', '北交所样例'), 0.30)
  // Main-board risk-warning stocks trade at ±10% nowadays (verified on live
  // *ST quotes: 000826 0.66→0.59, 600180 0.96→0.86).
  assert.equal(limitRatioOf('600001', '*ST样例'), 0.10)
  assert.equal(limitRatioOf('600002', 'ST样例'), 0.10)
})

test('limit price rounds to a cent and board labels cover the ladder', () => {
  assert.equal(limitPriceOf(10, 0.10), 11)
  assert.equal(limitPriceOf(10.05, 0.10), 11.06)
  assert.equal(limitPriceOf(4.2, 0.05), 4.41)
  assert.equal(sprintBoardLabel(1), '首板')
  assert.equal(sprintBoardLabel(2), '二板')
  assert.equal(sprintBoardLabel(3), '三板')
  assert.equal(sprintBoardLabel(7), '七板+')
  assert.equal(sprintBoardLabel(9), '七板+')
})

test('limitDownRowOf maps the Eastmoney DT pool row', () => {
  const row = __internal.limitDownRowOf({
    c: '002242', m: 0, n: '九阳股份', p: 36990, zdp: -10.0, days: 2, oc: 3,
    fund: 6229116, lbt: 140642, amount: 1.2e9, hs: 12.14, hybk: '小家电', ltsz: 2761792392.4,
  })
  assert.deepEqual(row, {
    code: '002242', name: '九阳股份', market: 0, secid: '0.002242',
    price: 36.99, pct: -10, cap: 2761792392.4, days: 2, openCount: 3, sealFund: 6229116,
    lastSeal: '14:06:42', amount: 1.2e9, turnover: 12.14, industry: '小家电',
    state: 'limitdown', tab: 'limitdown', sealed: true,
  })
})

test('quotesBySecid keeps an index and a stock that share a code apart', () => {
  const map = quotesBySecid([
    { f2: 3592.8, f3: -0.72, f12: '000001', f13: 1, f14: '上证指数' },
    { f2: 12.2, f3: 0.08, f12: '000001', f13: 0, f14: '平安银行' },
    { f2: '-', f3: '-', f12: '600001', f13: 1, f14: '停牌样例' },
    { f2: 1.23, f12: 'bad', f13: 0 },
    null,
  ])
  assert.deepEqual([...map.keys()], ['1.000001', '0.000001'])
  assert.deepEqual(map.get('1.000001'), { price: 3592.8, pct: -0.72, name: '上证指数' })
  assert.deepEqual(map.get('0.000001'), { price: 12.2, pct: 0.08, name: '平安银行' })
  assert.equal(quotesBySecid(undefined).size, 0)
})

test('searchResultsOf keeps A shares, indices and exchange funds, drops the rest', () => {
  const results = searchResultsOf([
    { Code: '000001', Name: '平安银行', QuoteID: '0.000001', Classify: 'AStock' },
    { Code: '000001', Name: '上证指数', QuoteID: '1.000001', Classify: 'Index' },
    { Code: '510300', Name: '沪深300ETF华泰柏瑞', QuoteID: '1.510300', Classify: 'Fund' },
    { Code: '159915', Name: '创业板ETF易方达', QuoteID: '0.159915', Classify: 'Fund' },
    { Code: '000001', Name: '华夏成长混合', QuoteID: '150.000001', Classify: 'OTCFUND' },
    { Code: 'HSI', Name: '恒生指数', QuoteID: '100.HSI', Classify: 'Index' },
    { Code: '000001', Name: '上证指数', QuoteID: '1.000001', Classify: 'Index' },
    { Code: '920092', Name: '汉鑫科技', QuoteID: '0.920092', Classify: 'AStock' },
  ])
  assert.deepEqual(results, [
    { code: '000001', name: '平安银行', secid: '0.000001', kind: 'stock' },
    { code: '000001', name: '上证指数', secid: '1.000001', kind: 'index' },
    { code: '510300', name: '沪深300ETF华泰柏瑞', secid: '1.510300', kind: 'fund' },
    { code: '159915', name: '创业板ETF易方达', secid: '0.159915', kind: 'fund' },
    { code: '920092', name: '汉鑫科技', secid: '0.920092', kind: 'stock' },
  ])
  // A `Fund` row that is not an exchange-listed fund range stays out.
  assert.deepEqual(searchResultsOf([{ Code: '017512', Name: '场外联接', QuoteID: '150.017512', Classify: 'Fund' }]), [])
  // Eastmoney classifies BSE indices as `34` and BSE stocks as `NEEQ`; the
  // code range decides the kind, so both stay reachable.
  assert.deepEqual(
    searchResultsOf([
      { Code: '899050', Name: '北证50', QuoteID: '0.899050', Classify: '34' },
      { Code: '920092', Name: '汉鑫科技', QuoteID: '0.920092', Classify: 'NEEQ' },
      { Code: '430047', Name: '诺思兰德', QuoteID: '0.430047', Classify: 'NEEQ' },
      { Code: '399001', Name: '深证成指', QuoteID: '0.399001', Classify: 'Index' },
    ]),
    [
      { code: '899050', name: '北证50', secid: '0.899050', kind: 'index' },
      { code: '920092', name: '汉鑫科技', secid: '0.920092', kind: 'stock' },
      { code: '430047', name: '诺思兰德', secid: '0.430047', kind: 'stock' },
      { code: '399001', name: '深证成指', secid: '0.399001', kind: 'index' },
    ],
  )
  const many = Array.from({ length: 12 }, (unused, i) => ({
    Code: String(600000 + i), Name: `样例${i}`, QuoteID: `1.${600000 + i}`, Classify: 'AStock',
  }))
  assert.equal(searchResultsOf(many).length, 8)
})

test('marketSymbol follows the secid market, not the code prefix', () => {
  assert.equal(marketSymbol('1.000001'), 'sh000001')
  assert.equal(marketSymbol('0.000001'), 'sz000001')
  assert.equal(marketSymbol('1.600000'), 'sh600000')
  assert.equal(marketSymbol('0.399001'), 'sz399001')
  assert.equal(marketSymbol('0.920092'), 'bj920092')
  assert.equal(marketSymbol('0.899050'), 'bj899050')
  assert.equal(marketSymbol('000001'), undefined)
  assert.equal(marketSymbol('2.000001'), undefined)
  assert.equal(marketSymbol(undefined), undefined)
})

test('securityKind separates index, exchange fund and stock code ranges', () => {
  assert.equal(securityKind('1.000001'), 'index')
  assert.equal(securityKind('1.000688'), 'index')
  assert.equal(securityKind('0.399001'), 'index')
  assert.equal(securityKind('0.899050'), 'index')
  assert.equal(securityKind('0.000001'), 'stock')
  assert.equal(securityKind('1.600000'), 'stock')
  assert.equal(securityKind('0.300750'), 'stock')
  assert.equal(securityKind('0.920092'), 'stock')
  // Exchange-listed funds: Shanghai 5xxxxx, Shenzhen 15/16/18xxxx.
  assert.equal(securityKind('1.510300'), 'fund')
  assert.equal(securityKind('1.511990'), 'fund')
  assert.equal(securityKind('0.159915'), 'fund')
  assert.equal(securityKind('0.161725'), 'fund')
  assert.equal(securityKind('0.180101'), 'fund')
  assert.equal(securityKind('bad'), undefined)
})

test('breadthOf reads an index quote into price, change and advancers/decliners', () => {
  const list = breadthOf([
    { f2: 3609.42, f3: 0.24, f12: '000001', f13: 1, f14: '上证指数', f104: 1969, f105: 356, f106: 32 },
    { f2: 10670.33, f3: 0.67, f12: '399001', f13: 0, f14: '深证成指', f104: 2551, f105: 342, f106: 48 },
    { f2: 0, f3: 0, f12: '000001', f13: 0, f14: '平安银行' },
    { f2: '-', f3: '-', f12: '600001', f13: 1, f14: '停牌样例' },
    null,
  ])
  assert.equal(list.length, 3, 'rows without a number are dropped only when price/pct are broken')
  assert.deepEqual(list[0], {
    code: '000001', secid: '1.000001', name: '上证指数', price: 3609.42, pct: 0.24,
    up: 1969, down: 356, flat: 32,
  })
  assert.deepEqual(list[1], {
    code: '399001', secid: '0.399001', name: '深证成指', price: 10670.33, pct: 0.67,
    up: 2551, down: 342, flat: 48,
  })
  assert.equal(list[2].up, undefined, 'a stock row carries no breadth counts')
})

test('platesOfReason splits 同花顺 reason types into theme tags', () => {
  assert.deepEqual(platesOfReason('煤化工+化肥+控制权变更'), ['煤化工', '化肥', '控制权变更'])
  assert.deepEqual(platesOfReason('量子科技+金融控股'), ['量子科技', '金融控股'])
  assert.deepEqual(platesOfReason('华为鸿蒙、信创'), ['华为鸿蒙', '信创'])
  assert.deepEqual(platesOfReason('其他'), [], 'the generic tag is dropped')
  assert.deepEqual(platesOfReason(''), [])
  assert.deepEqual(platesOfReason('a+b+c+d', 2), ['a', 'b'])
  assert.deepEqual(platesOfReason('a+b', 0), [])
})

test('mergeRecentReasons keeps each day\'s date and lets the newest day win', () => {
  const older = [
    {
      date: '2026-12-02',
      map: new Map([['600001', { text: '二号原因+题材B', source: '10jqka', plates: ['二号原因', '题材B'] }]]),
    },
    {
      date: '2026-12-03',
      map: new Map([['600001', { text: '三号原因', source: '10jqka', plates: ['三号原因'] }]]),
    },
  ]
  const prev = new Map([
    // Only limited up on the previous session: it must keep that date.
    ['600002', { text: '手工小笼包+中式面点', source: '10jqka', plates: ['手工小笼包', '中式面点'] }],
    // Also limited up the day before; the previous session wins.
    ['600003', { text: '昨日原因', source: '10jqka', plates: ['昨日原因'] }],
  ])
  const today = new Map([
    ['600003', { text: '今日原因', source: 'xuangubao', plates: ['今日题材'] }],
  ])
  const map = mergeRecentReasons({
    today, prev, older, dataDate: '2026-12-08', prevDate: '2026-12-07', maxLength: 160,
  })
  assert.deepEqual(map.get('600001'), {
    text: '三号原因', source: '10jqka', plates: ['三号原因'], date: '2026-12-03',
  })
  assert.deepEqual(map.get('600002'), {
    text: '手工小笼包+中式面点', source: '10jqka',
    plates: ['手工小笼包', '中式面点'], date: '2026-12-07',
  })
  assert.deepEqual(map.get('600003'), {
    text: '今日原因', source: 'xuangubao', plates: ['今日题材'], date: '2026-12-08',
  })
})

test('mergeRecentReasons truncates text and drops empty reasons', () => {
  const map = mergeRecentReasons({
    today: new Map([
      ['600001', { text: '一二三四五六七八九十', source: 'xuangubao', plates: [] }],
      ['600002', { text: '', source: 'xuangubao', plates: [] }],
    ]),
    prev: new Map(),
    older: [],
    dataDate: '2026-12-08',
    prevDate: '2026-12-07',
    maxLength: 4,
  })
  assert.equal(map.get('600001').text, '一二三四…')
  assert.equal(map.has('600002'), false)
})

test('quotesBySecid carries the Eastmoney industry, fund precision and float cap', () => {
  const map = quotesBySecid([
    { f2: 12.2, f3: 0.08, f12: '000001', f13: 0, f14: '平安银行', f100: '银行Ⅱ', f21: 2.3e11 },
    { f2: 3609.42, f3: 0.24, f12: '000001', f13: 1, f14: '上证指数' },
    // ETFs quote three decimals; the old 2-decimal rounding would lose 4.071 → 4.07.
    { f2: 4.071, f3: -0.42, f12: '510300', f13: 1, f14: '沪深300ETF华泰柏瑞' },
  ])
  assert.equal(map.get('0.000001').industry, '银行Ⅱ')
  assert.equal(map.get('0.000001').cap, 2.3e11, 'f21 → float market cap in yuan')
  assert.equal('industry' in map.get('1.000001'), false, 'an index quote carries no industry')
  assert.equal('cap' in map.get('1.000001'), false, 'no f21 → no cap')
  assert.equal(map.get('1.510300').price, 4.071)
})

test('marketBreadthOf sums the three exchanges into whole-market counts', () => {
  const rows = breadthOf([
    { f2: 3618.29, f3: 0.49, f12: '000001', f13: 1, f14: '上证指数', f104: 2079, f105: 248, f106: 30 },
    { f2: 10722.68, f3: 1.16, f12: '399001', f13: 0, f14: '深证成指', f104: 2700, f105: 204, f106: 37 },
    { f2: 824.17, f3: 3.56, f12: '899050', f13: 0, f14: '北证50', f104: 352, f105: 6, f106: 0 },
  ])
  assert.deepEqual(marketBreadthOf(rows), { up: 5131, down: 458, flat: 67 })
  // A quote without counts (a stock, or an index the source skipped) adds nothing.
  const mixed = breadthOf([
    { f2: 10, f3: 1, f12: '600001', f13: 1, f14: '停牌样例' },
    { f2: 3618.29, f3: 0.49, f12: '000001', f13: 1, f14: '上证指数', f104: 2079, f105: 248, f106: 30 },
  ])
  assert.deepEqual(marketBreadthOf(mixed), { up: 2079, down: 248, flat: 30 })
  assert.equal(marketBreadthOf([]), undefined)
  assert.equal(marketBreadthOf(undefined), undefined)
})

test('mergeLimitDownSnapshot keeps opened stocks in the day\'s list', () => {
  const seen = new Map()
  const item = { c: '600001', m: 1, n: '样例股份', p: 9000, zdp: -10, days: 1, oc: 2, fund: 100, lbt: 140000, hybk: '软件' }
  mergeLimitDownSnapshot(seen, [item], { now: 1000 })
  assert.equal(seen.get('600001').sealed, true)
  assert.equal(seen.get('600001').firstSeen, 1000)
  // The stock opens the board: it leaves the live pool but stays in the day's list.
  mergeLimitDownSnapshot(seen, [], { now: 5000 })
  assert.equal(seen.get('600001').sealed, false)
  assert.equal(seen.get('600001').firstSeen, 1000)
  assert.equal(seen.get('600001').name, '样例股份')
  // Re-sealing enriches the row without forgetting when it was first seen.
  mergeLimitDownSnapshot(seen, [
    { c: '600001', m: 1, n: '样例股份', p: 8900, zdp: -9.9, days: 2, oc: 3, fund: 200, lbt: 143000, hybk: '软件' },
  ], { now: 9000 })
  const row = seen.get('600001')
  assert.equal(row.sealed, true)
  assert.equal(row.openCount, 3)
  assert.equal(row.firstSeen, 1000)
  // BSE rows are filtered out when the config excludes them.
  const withoutBse = new Map()
  mergeLimitDownSnapshot(withoutBse, [{ c: '920092', m: 0, n: '北交样例', p: 10000, zdp: -30 }], { includeBJ: false })
  assert.equal(withoutBse.size, 0)
})

test('clampAverage keeps a real VWAP and replaces an index amount/volume figure', () => {
  const stock = [['09:30', 10, 10, 100], ['09:31', 10.5, 10.2, 200]]
  assert.deepEqual(clampAverage(stock), stock)
  // A stock's VWAP lives on the true high/low range, not the minute closes: a
  // day that spiked and closed lower can sit outside the closes and must stay.
  const spiky = [['09:30', 9.5, 9.7, 100], ['09:31', 9.4, 9.7, 10]]
  assert.deepEqual(clampAverage(spiky), spiky)
  const index = [['09:30', 3592.8, 1621.3, 10], ['09:31', 3600, 3596.5, 20]]
  assert.deepEqual(clampAverage(index, 'index'), [['09:30', 3592.8, 3592.8, 10], ['09:31', 3600, 3596.5, 20]])
  assert.deepEqual(clampAverage(index), index, 'only indices are clamped')
  assert.deepEqual(clampAverage([], 'index'), [])
  assert.deepEqual(clampAverage(undefined, 'index'), [])
})
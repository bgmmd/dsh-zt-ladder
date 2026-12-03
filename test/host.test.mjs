import test from 'node:test'
import assert from 'node:assert/strict'
import { assembleLadder, formatYmd, isAuctionSeal, limitPriceOf, limitRatioOf, marketStatusOf, normalizeDailyKlines, normalizeTencentDaily, parseTencentMinute, resolveConfig, shortTime, sortTabRows, sprintBoardLabel, __internal } from '../index.js'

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

test('assembleLadder respects the configured tab set', () => {
  const { tabs } = assembleLadder({
    todayPool: today, prevPool: prev, zbPool: zb, settings: resolveConfig({ tabs: ['b1', 'b2'] }),
  })
  assert.deepEqual(tabs.map((tab) => tab.key), ['b1', 'b2'])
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

test('limit ratios follow the board and the ST flag', () => {
  assert.equal(limitRatioOf('600000', '浦发银行'), 0.10)
  assert.equal(limitRatioOf('000001', '平安银行'), 0.10)
  assert.equal(limitRatioOf('300001', '特锐德'), 0.20)
  assert.equal(limitRatioOf('688001', '华兴源创'), 0.20)
  assert.equal(limitRatioOf('920001', '北交所样例'), 0.30)
  assert.equal(limitRatioOf('600001', '*ST样例'), 0.05)
  assert.equal(limitRatioOf('600002', 'ST样例'), 0.05)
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
    fund: 6229116, lbt: 140642, amount: 1.2e9, hs: 12.14, hybk: '小家电',
  })
  assert.deepEqual(row, {
    code: '002242', name: '九阳股份', market: 0, secid: '0.002242',
    price: 36.99, pct: -10, days: 2, openCount: 3, sealFund: 6229116,
    lastSeal: '14:06:42', amount: 1.2e9, turnover: 12.14, industry: '小家电',
    state: 'limitdown', tab: 'limitdown', sealed: true,
  })
})
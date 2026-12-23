import test from 'node:test'
import assert from 'node:assert/strict'

// The Client bundle is a browser factory: stub the loader and React, then pull
// the pure helpers out of the returned plugin object.
let definition
globalThis.window = {
  __ModuleLoader__: { load: (value) => { definition = value } },
  localStorage: undefined,
  navigator: { userAgent: 'node-test' },
  addEventListener() {},
  removeEventListener() {},
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  requestAnimationFrame: (fn) => setTimeout(fn, 0),
}
await import('../client.js')

const ReactStub = {
  createElement: () => null,
  Fragment: Symbol('Fragment'),
  useSyncExternalStore: () => undefined,
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useRef: (init) => ({ current: init }),
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  forwardRef: (fn) => fn,
}
const plugin = definition.factory((name) => (name === 'react' ? ReactStub : { createPortal: () => null }))
const { emaOf, macdOf, macdText, chartSvg, minuteIndexFromX, minuteSelectionStats, kindFromSecid, secidForCode, priceTextOf, changePctOf, capText, rowsHtml, orderWatchEntries, normalizeWatchGroups, defaultWatchGroups, cleanWatchGroupName, parseRemoteWatchlist, normalizeWatchSorts, isOutsidePanelDown } = plugin.__test

const points = (closes) => closes.map((close, index) => {
  const minute = index + 570
  const hh = String(Math.floor(minute / 60)).padStart(2, '0')
  const mm = String(minute % 60).padStart(2, '0')
  return [`${hh}:${mm}`, close, close, 100]
})
const closes = [10, 10.2, 10.1, 10.4, 10.3, 10.6, 10.5, 10.8, 10.7, 11, 10.9, 11.2]

test('emaOf follows the standard EMA recursion', () => {
  assert.deepEqual(emaOf([10, 10, 10], 5), [10, 10, 10])
  const ema = emaOf([10, 20], 5)
  // k = 2/(5+1) = 1/3 → 10 then 10 + (20-10)/3
  assert.ok(Math.abs(ema[0] - 10) < 1e-12)
  assert.ok(Math.abs(ema[1] - (10 + 10 / 3)) < 1e-12)
  // missing values carry the previous average
  const holes = emaOf([10, undefined, 20], 5)
  assert.equal(holes[1], 10)
})

test('macdOf matches a reference MACD(5,10,3) implementation', () => {
  const referenceEma = (values, period) => {
    const k = 2 / (period + 1)
    let previous
    return values.map((value) => {
      previous = previous === undefined ? value : previous + (value - previous) * k
      return previous
    })
  }
  const fast = referenceEma(closes, 5)
  const slow = referenceEma(closes, 10)
  const dif = closes.map((unused, index) => fast[index] - slow[index])
  const dea = referenceEma(dif, 3)
  const histogram = dif.map((value, index) => (value - dea[index]) * 2)

  const result = macdOf(points(closes))
  assert.equal(result.dif.length, closes.length)
  assert.equal(result.dea.length, closes.length)
  assert.equal(result.histogram.length, closes.length)
  result.dif.forEach((value, index) => assert.ok(Math.abs(value - dif[index]) < 1e-12))
  result.dea.forEach((value, index) => assert.ok(Math.abs(value - dea[index]) < 1e-12))
  result.histogram.forEach((value, index) => assert.ok(Math.abs(value - histogram[index]) < 1e-12))
})

test('macdOf is flat for a flat price and spans the minute count', () => {
  const flat = macdOf(points(new Array(30).fill(10)))
  assert.ok(flat.dif.every((value) => Math.abs(value) < 1e-12))
  assert.ok(flat.dea.every((value) => Math.abs(value) < 1e-12))
  assert.ok(flat.histogram.every((value) => Math.abs(value) < 1e-12))
  assert.equal(macdOf([]).dif.length, 0)
})

test('macdText scales decimals to the value magnitude', () => {
  assert.equal(macdText(120.456), '120.46')
  assert.equal(macdText(1.23456), '1.235')
  assert.equal(macdText(0.123456), '0.1235')
  assert.equal(macdText(undefined), '—')
  assert.equal(macdText(Number.NaN), '—')
})

test('chartSvg draws the MACD pane below price and volume', () => {
  const macd = macdOf(points(closes))
  const row = { price: 11.2, pct: 2.3 }
  const markup = chartSvg({ preClose: 10.95, points: points(closes) }, row, 3, macd)
  assert.ok(markup.includes('<svg'))
  assert.ok(markup.includes('viewBox="0 0 288 172"'))
  assert.ok(markup.includes('MACD(5,10,3)'))
  // DIF/DEA lines and the histogram bars exist.
  assert.ok(markup.includes('var(--dsh-zt-warn)'))
  assert.ok(markup.includes('#4d6bfe'))
  assert.ok((markup.match(/<rect /g) ?? []).length >= closes.length, 'volume + MACD bars')
  // No points → the placeholder, not a broken SVG.
  const empty = chartSvg({ preClose: 10, points: [] }, row, -1, macdOf([]))
  assert.ok(empty.includes('dsh-zt-float__placeholder'))
})

test('chartSvg draws the drag-selected time band across the panes', () => {
  const rows = points(closes)
  const row = { price: 11.2, pct: 2.3 }
  const macd = macdOf(rows)
  const plain = chartSvg({ preClose: 10.95, points: rows }, row, -1, macd)
  assert.ok(!plain.includes('dsh-zt-svg__pick'), 'no band without a selection')
  const picked = chartSvg({ preClose: 10.95, points: rows }, row, -1, macd, { from: 2, to: 5 })
  const band = /<rect class="dsh-zt-svg__pick"[^>]*>/.exec(picked)?.[0] ?? ''
  assert.ok(band.includes('data-from="2"') && band.includes('data-to="5"'))
  assert.equal((picked.match(/dsh-zt-svg__pick-edge/g) ?? []).length, 2, 'two edge markers')
  const bandX = (html) => Number(/<rect class="dsh-zt-svg__pick"[^>]* x="([\d.]+)"/.exec(html)?.[1])
  const bandW = (html) => Number(/<rect class="dsh-zt-svg__pick"[^>]* width="([\d.]+)"/.exec(html)?.[1])
  assert.ok(bandW(picked) > 0)
  const wider = chartSvg({ preClose: 10.95, points: rows }, row, -1, macd, { from: 2, to: 9 })
  assert.ok(bandW(wider) > bandW(picked), 'wider selection → wider band')
  assert.ok(bandW(wider) < 276, 'band stays inside the plot')
  // Reversed from/to yields the same band.
  const reversed = chartSvg({ preClose: 10.95, points: rows }, row, -1, macd, { from: 5, to: 2 })
  assert.equal(bandX(reversed), bandX(picked))
  assert.equal(bandW(reversed), bandW(picked))
  // Out-of-range selections clamp instead of throwing.
  assert.ok(chartSvg({ preClose: 10.95, points: rows }, row, -1, macd, { from: 900, to: -5 }).includes('dsh-zt-svg__pick'))
})

test('minuteSelectionStats sums minute volumes over the inclusive range', () => {
  const samples = [
    ['09:30', 10, 10, 100], ['09:31', 10.1, 10.05, 200], ['09:32', 10.2, 10.1, 300],
    ['09:33', 10.3, 10.2, 400], ['09:34', 10.4, 10.3, 500],
  ]
  assert.deepEqual(minuteSelectionStats(samples, { from: 1, to: 3 }), {
    from: 1, to: 3, startTime: '09:31', endTime: '09:33', minutes: 3, volume: 900,
  })
  assert.deepEqual(minuteSelectionStats(samples, { from: 2, to: 2 }), {
    from: 2, to: 2, startTime: '09:32', endTime: '09:32', minutes: 1, volume: 300,
  })
  // Reversed range gives the same result; out-of-range indexes clamp.
  assert.deepEqual(minuteSelectionStats(samples, { from: 3, to: 1 }), minuteSelectionStats(samples, { from: 1, to: 3 }))
  assert.deepEqual(minuteSelectionStats(samples, { from: -4, to: 90 }), {
    from: 0, to: 4, startTime: '09:30', endTime: '09:34', minutes: 5, volume: 1500,
  })
  // Non-numeric volumes count as zero instead of poisoning the sum.
  assert.equal(minuteSelectionStats([['09:30', 1, 1, 100], ['09:31', 1, 1, 'x'], ['09:32', 1, 1, NaN]], { from: 0, to: 2 }).volume, 100)
  assert.equal(minuteSelectionStats(samples, undefined), undefined)
  assert.equal(minuteSelectionStats(samples, { from: 'bad', to: 2 }), undefined)
  assert.equal(minuteSelectionStats([], { from: 0, to: 0 }), undefined)
})

test('minuteIndexFromX maps the chart box to minute slots and clamps to available points', () => {
  // Box 300px wide at left=100: interior x=106..394 spans 241 slots.
  assert.equal(minuteIndexFromX(106, 100, 300, 241), 0)
  assert.equal(minuteIndexFromX(0, 100, 300, 241), 0, 'left of plot clamps to the first minute')
  assert.equal(minuteIndexFromX(250, 100, 300, 241), 120, 'box midpoint maps to the midday slot')
  assert.equal(minuteIndexFromX(388, 100, 300, 241), 240)
  assert.equal(minuteIndexFromX(9999, 100, 300, 241), 240, 'right of plot clamps to the last minute')
  assert.equal(minuteIndexFromX(250, 100, 300, 10), 9, 'clamped to the available points')
  assert.equal(minuteIndexFromX(250, 100, 300, 0), undefined)
  assert.equal(minuteIndexFromX(250, 100, 12, 241), undefined)
})

test('kindFromSecid mirrors the Host classification', () => {
  assert.equal(kindFromSecid('1.000001'), 'index')
  assert.equal(kindFromSecid('0.399001'), 'index')
  assert.equal(kindFromSecid('0.899050'), 'index')
  assert.equal(kindFromSecid('1.510300'), 'fund')
  assert.equal(kindFromSecid('0.159915'), 'fund')
  assert.equal(kindFromSecid('0.161725'), 'fund')
  assert.equal(kindFromSecid('0.180101'), 'fund')
  assert.equal(kindFromSecid('1.600000'), 'stock')
  assert.equal(kindFromSecid('0.000001'), 'stock')
  assert.equal(kindFromSecid('0.920092'), 'stock')
})

test('secidForCode routes ETF codes to the right market', () => {
  assert.equal(secidForCode('510300'), '1.510300')
  assert.equal(secidForCode('511990'), '1.511990')
  assert.equal(secidForCode('508000'), '1.508000')
  assert.equal(secidForCode('159915'), '0.159915')
  assert.equal(secidForCode('161725'), '0.161725')
  assert.equal(secidForCode('180101'), '0.180101')
  assert.equal(secidForCode('600000'), '1.600000')
  assert.equal(secidForCode('000001'), '0.000001')
  assert.equal(secidForCode('300750'), '0.300750')
  assert.equal(secidForCode('920092'), '0.920092')
})

test('priceTextOf keeps three decimals for funds', () => {
  assert.equal(priceTextOf(4.071, 'fund'), '4.071')
  assert.equal(priceTextOf(12.2, 'stock'), '12.20')
  assert.equal(priceTextOf(3609.4, 'index'), '3609.40')
  assert.equal(priceTextOf(undefined, 'fund'), '—')
  assert.equal(priceTextOf(Number.NaN, 'stock'), '—')
})

test('changePctOf computes the hovered minute change against the previous close', () => {
  assert.ok(Math.abs(changePctOf(11, 10) - 10) < 1e-12)
  assert.ok(Math.abs(changePctOf(9, 10) + 10) < 1e-12)
  assert.equal(changePctOf(10, 10), 0)
  assert.ok(Math.abs(changePctOf(4.071, 4.088) - ((4.071 / 4.088 - 1) * 100)) < 1e-12)
  assert.equal(changePctOf(undefined, 10), undefined)
  assert.equal(changePctOf(10, undefined), undefined)
  assert.equal(changePctOf(10, 0), undefined, 'a zero base cannot produce a percentage')
  assert.equal(changePctOf(Number.NaN, 10), undefined)
})

test('rowsHtml greys out a broken first-board row with the broken chip', () => {
  const row = {
    code: '600201', name: '炸板首板', price: 5.5, pct: 4.5, state: 'broken', lbc: 0, prevLbc: 0,
    reason: '软件', plates: [], fbt: '09:35:00', fund: undefined, cap: 1.5e9,
  }
  const html = rowsHtml([row], (key) => key, 'b1')
  assert.ok(html.includes('is-grey'), 'row is greyed')
  assert.ok(html.includes('is-broken'), 'broken chip rendered')
  assert.ok(html.includes('dsh-zt-cap num">15.00亿<'), 'cap column kept')
  assert.ok(html.includes('09:35:00'), 'first-seal time kept')
  assert.ok(html.includes('<span class="dsh-zt-board">—</span>'), 'no board label on a broken row')
})

test('capText formats float market cap in 亿 / 万', () => {
  assert.equal(capText(2761792392.4), '27.62亿')
  assert.equal(capText(5.5e8), '5.50亿')
  assert.equal(capText(86600000), '8660万')
  assert.equal(capText(5000), '5000')
  assert.equal(capText(undefined), '—')
  assert.equal(capText(0), '—')
  assert.equal(capText(Number.NaN), '—')
})

test('rowsHtml renders the float-cap column between board and reason', () => {
  const row = {
    code: '600001', name: '样例股份', price: 11.11, pct: 10, state: 'promoted', lbc: 2,
    prevLbc: 1, reason: '测试原因', plates: ['题材A'], fbt: '09:25:00', fund: 1e8, cap: 2761792392.4,
  }
  const html = rowsHtml([row], (key) => key, 'b2')
  const marker = 'dsh-zt-cap num">27.62亿<'
  assert.ok(html.includes(marker), 'cap column rendered')
  assert.ok(html.includes('dsh-zt-row is-promoted') || html.includes('dsh-zt-row'), 'row markup')
  assert.ok(html.indexOf('dsh-zt-board') < html.indexOf(marker) && html.indexOf(marker) < html.indexOf('dsh-zt-reason'), 'column order board → cap → reason')
  // A missing cap still renders the column as an em dash.
  const missing = rowsHtml([{ ...row, cap: undefined }], (key) => key, 'b2')
  assert.ok(missing.includes('dsh-zt-cap num">—<'))
})

test('defaultWatchGroups seeds 自选 plus the remote-synced N group', () => {
  assert.deepEqual(defaultWatchGroups(), [
    { id: 'default', name: '自选', builtin: true },
    { id: 'n', name: 'N', source: 'remote' },
  ])
})

test('cleanWatchGroupName trims, collapses spaces and caps at 16 chars', () => {
  assert.equal(cleanWatchGroupName('  我的   分组  '), '我的 分组')
  assert.equal(cleanWatchGroupName('   '), '')
  assert.equal(cleanWatchGroupName(undefined), '')
  assert.equal(cleanWatchGroupName('一二三四五六七八九十一二三四五六七八'), '一二三四五六七八九十一二三四五六')
})

test('normalizeWatchGroups enforces the builtin first, valid ids, unique names and caps', () => {
  // Any explicit list keeps the builtin group first; it never re-adds a deleted N.
  assert.deepEqual(normalizeWatchGroups([]), [{ id: 'default', name: '自选', builtin: true }])
  const normalized = normalizeWatchGroups([
    { id: 'n', name: 'N', source: 'remote', syncedAt: 123456 },
    { id: 'g1', name: '成长' },
    { id: 'g1', name: '重复 id' },
    { id: 'bad id!', name: '非法' },
    { id: 'g2', name: '成长' },
    { id: 'default', name: '随便改' },
    { id: 'g3', name: '   ' },
    { id: 'g4', name: '周期', source: 'remote' },
  ])
  assert.deepEqual(normalized, [
    { id: 'default', name: '自选', builtin: true },
    { id: 'n', name: 'N', source: 'remote', syncedAt: 123456 },
    { id: 'g1', name: '成长' },
    { id: 'g4', name: '周期', source: 'remote' },
  ])
  const many = Array.from({ length: 20 }, (unused, i) => ({ id: `g${i}`, name: `组${i}` }))
  assert.equal(normalizeWatchGroups(many).length, 12)
  assert.equal(normalizeWatchGroups(undefined)[0].id, 'default')
})

test('orderWatchEntries sorts a group by change with the pinned entry first and missing quotes last', () => {
  const entries = [
    { secid: '1.600001', code: '600001', group: 'n' },
    { secid: '0.000002', code: '000002', group: 'n' },
    { secid: '1.600003', code: '600003', group: 'n' },
    { secid: '0.000004', code: '000004', group: 'n' },
  ]
  const quotes = {
    '1.600001': { pct: 1.5 },
    '0.000002': { pct: -0.3 },
    '1.600003': { pct: 2.2 },
  }
  const ids = (list) => list.map((entry) => entry.code)
  // Default: original order; the pinned entry is lifted to the top.
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, undefined, undefined)), ['600001', '000002', '600003', '000004'])
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, '0.000002', undefined)), ['000002', '600001', '600003', '000004'])
  // Change descending / ascending inside the group; entries without a quote sink.
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, undefined, 'desc')), ['600003', '600001', '000002', '000004'])
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, undefined, 'asc')), ['000002', '600001', '600003', '000004'])
  // Pinned stays first even when its change is the lowest.
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, '0.000002', 'desc')), ['000002', '600003', '600001', '000004'])
  assert.deepEqual(ids(orderWatchEntries(entries, quotes, '1.600003', 'asc')), ['600003', '000002', '600001', '000004'])
  assert.deepEqual(orderWatchEntries(undefined, undefined, undefined, 'desc'), [])
})

test('parseRemoteWatchlist mirrors the Host mapping for the direct fallback', () => {
  const list = parseRemoteWatchlist({
    items: [
      { code: 'sh600185', name: '珠免集团' },
      { code: 'sz002889', name: '东方嘉盛' },
      { code: 'SZ002889', name: '东方嘉盛(重复)' },
      { code: 'bj430047', name: '诺思兰德' },
      { code: '600171', name: '上海贝岭' },
      { code: 'sh510300', name: '沪深300ETF' },
      { code: 'hk00700', name: '腾讯控股' },
      null,
    ],
  })
  assert.deepEqual(list, [
    { code: '600185', name: '珠免集团', secid: '1.600185', kind: 'stock' },
    { code: '002889', name: '东方嘉盛', secid: '0.002889', kind: 'stock' },
    { code: '430047', name: '诺思兰德', secid: '0.430047', kind: 'stock' },
    { code: '600171', name: '上海贝岭', secid: '1.600171', kind: 'stock' },
    { code: '510300', name: '沪深300ETF', secid: '1.510300', kind: 'fund' },
  ])
  assert.deepEqual(parseRemoteWatchlist(null), [])
  assert.deepEqual(parseRemoteWatchlist({ items: [{ code: 'sh000001', name: '上证指数' }] }), [{ code: '000001', name: '上证指数', secid: '1.000001', kind: 'index' }])
})

test('normalizeWatchSorts keeps per-group directions and migrates the old single value', () => {
  // Previous global values migrate onto the default group only.
  assert.deepEqual(normalizeWatchSorts('pct-desc'), { default: 'desc' })
  assert.deepEqual(normalizeWatchSorts('pct-asc'), { default: 'asc' })
  // Per-group map: independent directions, invalid ids/directions dropped.
  assert.deepEqual(normalizeWatchSorts({ n: 'asc', default: 'desc', g1: 'desc', bad: 'sideways', 'bad id!': 'asc' }), {
    n: 'asc', default: 'desc', g1: 'desc',
  })
  assert.deepEqual(normalizeWatchSorts(null), {})
  assert.deepEqual(normalizeWatchSorts('weird'), {})
  assert.deepEqual(normalizeWatchSorts(['asc']), {})
})

test('isOutsidePanelDown keeps the panel open when a chart mousedown detached its target', () => {
  const bodyEl = { kind: 'body' }
  const documentEl = { kind: 'document' }
  const svgWrapper = { kind: 'wrapper' }
  const floatEl = { kind: 'float', closest: (sel) => (sel === '.dsh-zt-float' ? floatEl : null) }
  const attachedInside = { kind: 'row' }
  const floatChild = { kind: 'svg', closest: (sel) => (sel === '.dsh-zt-float' ? floatEl : null) }
  const detachedSvg = { kind: 'detached-svg', closest: () => null }
  const root = { kind: 'panel', contains: (node) => node === attachedInside || node === floatChild }
  // Native listener runs after React re-rendered the chart and detached the SVG target:
  // root.contains is false, but composedPath still carries the original ancestors.
  assert.equal(isOutsidePanelDown({ target: detachedSvg, composedPath: () => [detachedSvg, svgWrapper, floatEl, root, documentEl] }, root), false)
  assert.equal(isOutsidePanelDown({ target: detachedSvg, composedPath: () => [detachedSvg, floatEl] }, root), false, 'path touching the float is inside')
  assert.equal(isOutsidePanelDown({ target: attachedInside, composedPath: () => [attachedInside, root] }, root), false)
  assert.equal(isOutsidePanelDown({ target: floatChild }, root), false, 'attached float child is recognised without composedPath')
  assert.equal(isOutsidePanelDown({ target: detachedSvg, composedPath: () => [detachedSvg, bodyEl, documentEl] }, root), true, 'real outside press closes')
  assert.equal(isOutsidePanelDown({ target: attachedInside, composedPath: () => [detachedSvg, root, bodyEl] }, root), false, 'any path containing the root is inside')
  assert.equal(isOutsidePanelDown({ target: detachedSvg }, null), false, 'missing root never closes')
})

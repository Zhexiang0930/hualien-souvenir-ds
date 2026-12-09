/* =========================================================
 * pages4.js — 時間複雜度實測：用不同資料量實際執行，
 *             比較「原始方法」與「優化方法」的操作次數與執行時間
 * ========================================================= */
UI.register({
  id: 'perf', nav: '時間複雜度實測', title: '12. 時間複雜度實測：原始方法 vs 優化方法',
  story: '伴手禮生意做大、開放網購後，資料量會從十幾筆變成上千筆。這一頁用固定亂數種子產生 n 筆資料，實際執行兩種方法並計算基本操作次數（比較、搬移、掃描）與毫秒數，畫成曲線驗證課本的時間複雜度：資料量加倍時，O(n²) 會變成 4 倍，O(n log n) 只略多於 2 倍。',
  concepts: ['時間複雜性', '漸進分析 Big-O', '演算法優化'],
  complexity: ['操作次數 = 與硬體無關的比較基準', '毫秒數 = 實際執行時間（會受電腦影響）'],
  experiments: [
    { kind: 'sort', title: '商品排序：插入排序 vs 二分插入排序', a: '插入排序（比較次數）', b: '二分插入排序（比較次數）', ca: 'O(n²)', cb: 'O(n log n)', sizes: [100, 200, 400, 800, 1600],
      note: '二分插入排序用二元搜尋找插入位置，比較次數從 O(n²) 降到 O(n log n)；但元素仍需逐一搬移，所以整體還是 O(n²)。' },
    { kind: 'transpose', title: '訂單矩陣：一般轉置 vs 快速轉置', a: '一般轉置', b: '快速轉置', ca: 'O(cols·terms)', cb: 'O(cols+terms)', sizes: [20, 40, 80, 160, 320],
      note: 'n×n 矩陣、每列約 3 個非零項。一般轉置每一行都要掃過全部非零項；快速轉置只掃兩遍。' },
    { kind: 'search', title: '商品查詢：陣列逐筆搜尋 vs 二元搜尋樹', a: '逐筆搜尋（平均比較次數）', b: 'BST（平均比較次數）', ca: 'O(n)', cb: '平均 O(log n)', sizes: [100, 400, 1600, 6400, 25600],
      note: '每個 n 隨機查詢 200 次取平均。資料量變 4 倍，逐筆搜尋也變 4 倍，BST 只多比較約 2 次。' },
    { kind: 'pq', title: '生產排程：陣列找最小 vs Min Heap', a: '陣列逐一掃描', b: 'Min Heap', ca: 'O(n²)', cb: 'O(n log n)', sizes: [100, 200, 400, 800, 1600],
      note: '把 n 項工作依優先度全部派出。陣列每次都要掃描全部找最小；Heap 每次只要沿一條路徑調整。' },
    { kind: 'dijkstra', title: '配送路線：Dijkstra 陣列版 vs Heap 版', a: '陣列版', b: 'Min Heap 版', ca: 'O(n²)', cb: 'O((n+e) log e)', sizes: [50, 100, 200, 400, 800],
      note: '隨機產生連通的稀疏路網（e ≈ 3n）。兩種版本算出的最短距離完全相同，但邊少時 Heap 版快很多。' },
    { kind: 'mst', title: '修路計畫：Prim（陣列）vs Kruskal（稀疏圖）', a: 'Prim 陣列版（實測次數）', b: 'Kruskal（實測次數）', ca: 'O(n²)', cb: 'O(e log e)', sizes: [50, 100, 200, 400, 800],
      note: '兩者總成本相同。稀疏圖（邊少）時 Kruskal 較有利；稠密圖（邊接近 n²）時 Prim 較有利。Kruskal 的次數包含 Heap 比較與 Disjoint Set 的 find 步數。' },
    { kind: 'prim', title: '最小成本生成樹：Prim 陣列版 vs Prim Heap 版', a: 'Prim 陣列版', b: 'Prim Heap 版', ca: 'O(n²)', cb: 'O(e log e)', sizes: [50, 100, 200, 400, 800],
      note: '同一個 Prim 演算法，只把「找最近頂點」從掃描陣列改成 Min Heap。稀疏圖時差距隨 n 變大越來越明顯，總成本完全相同。' },
    { kind: 'knap', title: '貨車裝載：背包 2D 表 vs 1D 滾動陣列（記憶體）', a: '2D 表（格數）', b: '1D 陣列（格數）', ca: 'O(n·W)', cb: 'O(W)', sizes: [100, 200, 400, 800, 1600],
      note: '40 批貨、載重上限 W = 橫軸。2D 表要存 (n+1)×(W+1) 格；只保留一列、由大到小更新的 1D 陣列只要 W+1 格，算出的最佳價值完全相同。這組比的是空間，不是時間。' }
  ],
  build(root) {
    this.scale = UI.select([['lin', '線性刻度'], ['log', '對數刻度']], 'lin');
    this.scale.addEventListener('change', () => this.draw());
    this.status = UI.h('span', { class: 'note' });
    this.grid = UI.h('div', { class: 'chart-grid' });
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.btn('▶ 執行全部實驗', () => this.runAll()), UI.field('Y 軸', this.scale), this.status]),
      UI.h('p', { class: 'note' }, '橘線 = 原始方法，綠線 = 優化方法。滑鼠移到點上可以看數值。')]));
    root.appendChild(this.grid);
    this.results = {};
    this.draw();
  },
  runAll() {
    const ex = this.experiments; let i = 0; this.results = {};
    this.draw();
    const next = () => {
      if (i >= ex.length) { this.status.textContent = '全部完成'; UI.toast(ex.length + ' 組實驗完成', 'ok'); return; }
      const e = ex[i++];
      this.status.textContent = '執行中：' + e.title + '…';
      setTimeout(() => { this.results[e.kind] = DS.benchmark(e.kind, e.sizes); this.draw(); next(); }, 30);
    };
    next();
  },
  draw() {
    UI.clear(this.grid);
    this.experiments.forEach(e => {
      const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, e.title)]);
      const r = this.results[e.kind];
      const svg = UI.s('svg', { width: 440, height: 250, viewBox: '0 0 440 250' });
      card.appendChild(svg);
      this.chart(svg, e, r);
      if (r) {
        const last = r[r.length - 1], prev = r[r.length - 2];
        card.appendChild(UI.h('table', { class: 't', style: 'margin-top:6px;width:100%' }, [UI.h('tr', {}, ['n', e.a.split('（')[0], e.b.split('（')[0], '倍數', 'ms（原/優）'].map(x => UI.h('th', {}, x)))]
          .concat(r.map(x => UI.h('tr', {}, [x.n, x.a.toLocaleString(), x.b.toLocaleString(), (x.a / Math.max(1, x.b)).toFixed(1) + '×', x.ta.toFixed(2) + ' / ' + x.tb.toFixed(2)].map(v => UI.h('td', {}, v)))))));
        card.appendChild(UI.h('div', { class: 'result' }, ['n 從 ' + prev.n + ' 變成 ' + last.n + '（' + (last.n / prev.n) + ' 倍）：原始方法操作次數變 ', UI.h('b', {}, (last.a / prev.a).toFixed(1) + ' 倍'),
          '，優化方法變 ', UI.h('b', {}, (last.b / prev.b).toFixed(1) + ' 倍'), r.some(x => x.same === false) ? '（注意：結果不一致）' : (r[0].same ? '；兩種方法結果一致 ✔' : '')]));
      }
      card.appendChild(UI.h('p', { class: 'note' }, e.note));
      this.grid.appendChild(card);
    });
  },
  chart(svg, e, r) {
    const L = 64, R = 16, T = 16, B = 46, W = 440, H = 250, pw = W - L - R, ph = H - T - B;
    const log = this.scale.value === 'log';
    UI.s('line', { x1: L, y1: T + ph, x2: L + pw, y2: T + ph, stroke: '#9aa5b1' }, svg);
    UI.s('line', { x1: L, y1: T, x2: L, y2: T + ph, stroke: '#9aa5b1' }, svg);
    const xs = e.sizes, xAt = i => L + (xs.length === 1 ? pw / 2 : i * pw / (xs.length - 1));
    xs.forEach((n, i) => UI.s('text', { x: xAt(i), y: T + ph + 16, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b7280', text: n }, svg));
    UI.s('text', { x: L + pw / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b7280', text: e.kind === 'knap' ? '載重上限 W' : '資料量 n' }, svg);
    // 圖例
    [[e.a + ' ' + e.ca, '#e08a1e'], [e.b + ' ' + e.cb, '#2f7d4f']].forEach((g, k) => {
      UI.s('rect', { x: L + 8, y: T + 4 + k * 16, width: 12, height: 4, fill: g[1] }, svg);
      UI.s('text', { x: L + 24, y: T + 9 + k * 16, 'font-size': 11, fill: '#374151', text: g[0] }, svg);
    });
    if (!r) { UI.s('text', { x: L + pw / 2, y: T + ph / 2 + 10, 'text-anchor': 'middle', 'font-size': 13, fill: '#9aa5b1', text: '按「執行全部實驗」產生數據' }, svg); return; }
    let max = 1, min = Infinity; r.forEach(x => { max = Math.max(max, x.a, x.b); min = Math.min(min, x.a, x.b); });
    min = Math.max(1, min);
    const f = v => log ? Math.log10(Math.max(1, v)) : v, fmin = log ? Math.log10(min) * 0.9 : 0, fmax = f(max) * 1.08;
    const yAt = v => T + ph - (f(v) - fmin) / (fmax - fmin) * ph;
    // 刻度
    for (let k = 0; k <= 4; k++) {
      const fv = fmin + (fmax - fmin) * k / 4, v = log ? Math.pow(10, fv) : fv, y = T + ph - k * ph / 4;
      UI.s('line', { x1: L, y1: y, x2: L + pw, y2: y, stroke: '#eef1f4' }, svg);
      UI.s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#6b7280', text: v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'k' : Math.round(v) }, svg);
    }
    [['a', '#e08a1e'], ['b', '#2f7d4f']].forEach(([key, color]) => {
      UI.s('polyline', { points: r.map((x, i) => xAt(i) + ',' + yAt(x[key])).join(' '), fill: 'none', stroke: color, 'stroke-width': 2.5 }, svg);
      r.forEach((x, i) => { const c = UI.s('circle', { cx: xAt(i), cy: yAt(x[key]), r: 4, fill: color }, svg); UI.s('title', { text: 'n=' + x.n + '：' + x[key].toLocaleString() }, c); });
    });
  }
});

/* =========================================================
 * 13 自我檢測：用隨機資料把所有資料結構跑一遍，並用「最笨但一定對」的方法交叉驗證
 * ========================================================= */
UI.register({
  id: 'check', nav: '自我檢測', title: '13. 自我檢測：隨機資料自動驗證全部資料結構',
  story: '每按一次就重新產生一批亂數資料，把系統裡的資料結構與演算法全部跑一遍，再用最直接的方法對照答案：排序對照氣泡排序、背包 DP 對照暴力列舉 4096 種組合、Dijkstra 對照 Bellman-Ford、三種最小生成樹互相比對……全部通過就代表這些手寫的程式在任意資料下都正確。',
  concepts: ['正確性驗證', '隨機測試', '交叉比對'],
  complexity: ['按一次約 0.1～0.5 秒'],
  build(root) {
    this.seed = UI.h('input', { type: 'text', size: 10, placeholder: '隨機', 'aria-label': '亂數種子' });
    this.sum = UI.h('div', { class: 'check-sum', role: 'status', 'aria-live': 'polite' });
    this.list = UI.h('div', { class: 'check-list' });
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.btn('▶ 開始自我檢測', () => this.run()), UI.field('亂數種子（可留空）', this.seed)]),
      UI.h('p', { class: 'note' }, '種子相同就會產生相同的測試資料，方便老師重現；留空則每次都不一樣。'), this.sum]));
    root.appendChild(this.list);
  },
  run() {
    const t0 = performance.now();
    const r = DS.selfTest(this.seed.value.trim() || null), ms = performance.now() - t0;
    const all = r.passed === r.total;
    UI.clear(this.sum).appendChild(UI.h('div', { class: 'result' + (all ? '' : ' bad') },
      [UI.h('b', {}, (all ? '✔ 全部通過 ' : '✘ 有項目未通過 ') + r.passed + ' / ' + r.total), '（亂數種子 ' + r.seed + '，' + ms.toFixed(0) + ' ms）']));
    UI.clear(this.list);
    const groups = {}; r.results.forEach(x => (groups[x.group] = groups[x.group] || []).push(x));
    Object.keys(groups).forEach(g => this.list.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, g)].concat(groups[g].map(x =>
      UI.h('div', { class: 'check-item ' + (x.ok ? 'ok' : 'bad') }, [UI.h('span', { class: 'ck' }, x.ok ? '✔' : '✘'), UI.h('div', {}, [UI.h('b', {}, x.name), UI.h('div', { class: 'note' }, x.detail)])]))))));
    UI.toast(all ? '自我檢測全部通過' : '有項目未通過，請查看紅色項目', all ? 'ok' : 'bad');
  }
});

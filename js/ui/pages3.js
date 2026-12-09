/* =========================================================
 * pages3.js — 選擇樹、出貨裝載、配送路網、一鍵自動化流程
 * ========================================================= */

/* ---------------- 8 選擇樹：贏家樹 / 輸家樹 ---------------- */
UI.register({
  id: 'select', nav: '分揀合併（選擇樹）', title: '8. 多據點商品合併分揀：贏家樹與輸家樹',
  story: '各據點的商品先在據點內依重量排好（插入排序），送到物流中心時要合併成一條由輕到重的分揀線，裝箱時輕的放上層。k 個據點就是 k 條已排序的序列，用選擇樹每次選出「目前最輕」的一批：贏家樹的節點存比賽勝者，輸家樹的節點存輸家，重新比賽時只需和路徑上的輸家比較。',
  concepts: ['選擇樹', '贏家樹 Winner Tree', '輸家樹 Loser Tree', 'k 路合併'],
  complexity: ['建樹 O(k)', '每輸出一筆 O(log k)', '合併 n 筆 O(n log k)'],
  build(root) {
    this.runBox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '各據點已排序序列（run，依重量由輕到重）'), this.runBox]));
    this.svg = UI.s('svg', { width: 860, height: 300 }); this.outBox = UI.h('div');
    const card = UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.btn('贏家樹合併', () => this.run('win')), UI.btn('輸家樹合併', () => this.run('lose')), this.kInfo = UI.h('span', { class: 'note' })])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(this.svg); card.appendChild(UI.h('b', {}, '分揀線輸出：')); card.appendChild(this.outBox);
    this.refresh();
  },
  runs() {
    const groups = {};
    Store.products.forEach(p => { (groups[p.zone] = groups[p.zone] || []).push(p); });
    const ids = Object.keys(groups).map(Number); for (let i = 1; i < ids.length; i++) { const x = ids[i]; let j = i - 1; while (j >= 0 && ids[j] > x) { ids[j + 1] = ids[j]; j--; } ids[j + 1] = x; }
    return ids.map(z => ({ zone: z, list: DS.insertionSortSteps(groups[z], 'weight', true).sorted }));
  },
  refresh() {
    const runs = this.runs();
    const t = UI.h('table', { class: 't' }, [UI.h('tr', {}, [UI.h('th', {}, 'run'), UI.h('th', {}, '據點'), UI.h('th', {}, '已排序批次')])]);
    runs.forEach((r, i) => t.appendChild(UI.h('tr', {}, [UI.h('td', {}, i), UI.h('td', {}, Store.zoneName(r.zone)), UI.h('td', { style: 'text-align:left' }, r.list.map(p => p.name + '(' + p.weight + ')').join(' → '))])));
    UI.clear(this.runBox).appendChild(t);
    let k = 1; while (k < runs.length) k *= 2;
    this.kInfo.textContent = '共 ' + runs.length + ' 個 run，補成 k = ' + k + '（不足的以 ∞ 代替）';
    UI.clear(this.svg); UI.clear(this.outBox);
  },
  run(kind) {
    const runs = this.runs(), lists = runs.map(r => r.list);
    const r = kind === 'win' ? DS.winnerTreeSteps(lists) : DS.loserTreeSteps(lists);
    this.player.load(r.steps, st => this.draw(st, kind, runs), true);
  },
  draw(st, kind, runs) {
    const svg = UI.clear(this.svg), k = st.k, W = 860, levelH = 62;
    const depth = Math.log2(k);
    const top = kind === 'win' ? 40 : 90;
    svg.setAttribute('height', depth * levelH + top + 40);
    const posOf = idx => { const d = Math.floor(Math.log2(idx)), p = idx - Math.pow(2, d); return [(p + 0.5) * W / Math.pow(2, d), top + d * levelH]; };
    const keyTxt = v => v === Infinity ? '∞' : v;
    const runName = r => r < runs.length ? Store.zoneName(runs[r].zone).slice(0, 2) : '空';
    // 邊
    for (let i = 2; i < 2 * k; i++) { const a = posOf(i), b = posOf(i >> 1); UI.s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#9aa5b1' }, svg); }
    const box = (x, y, l1, l2, hl, leaf) => {
      UI.s('rect', { x: x - 40, y: y - 18, width: 80, height: 36, rx: 7, fill: hl ? '#fff1c2' : leaf ? '#e6f2ea' : '#fff', stroke: hl ? '#e08a1e' : '#2f7d4f', 'stroke-width': 2 }, svg);
      UI.s('text', { x: x, y: y - 3, 'text-anchor': 'middle', 'font-size': 12, text: l1 }, svg);
      UI.s('text', { x: x, y: y + 12, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b7280', text: l2 }, svg);
    };
    // 葉節點：各 run 目前的開頭
    for (let r = 0; r < k; r++) {
      const [x, y] = posOf(k + r), v = (r < runs.length && st.ptr[r] < runs[r].list.length) ? runs[r].list[st.ptr[r]] : null;
      box(x, y, 'run' + r + ' ' + runName(r), v ? v.name + ' ' + v.weight : '∞', st.path.indexOf(k + r) >= 0, true);
    }
    if (kind === 'win') {
      st.nodes.forEach(n => { if (n.idx >= k) return; const [x, y] = posOf(n.idx); box(x, y, (n.idx === 1 ? '冠軍 ' : '勝 ') + 'run' + n.run, keyTxt(n.key) + ' kg', st.path.indexOf(n.idx) >= 0); });
    } else {
      st.nodes.forEach(n => {
        if (n.idx === 0) { const [x] = posOf(1); UI.s('line', { x1: x, y1: 52, x2: x, y2: 72, stroke: '#9aa5b1' }, svg); box(x, 34, '冠軍 run' + n.run, keyTxt(n.key) + ' kg', st.path.indexOf(0) >= 0); return; }
        const [x, y] = posOf(n.idx); box(x, y + 0, '輸 run' + n.run, keyTxt(n.key) + ' kg', st.path.indexOf(n.idx) >= 0);
      });
    }
    UI.clear(this.outBox); st.output.forEach(p => this.outBox.appendChild(UI.h('span', { class: 'pill g' }, p.name + ' ' + p.weight + 'kg')));
  }
});

/* ---------------- 9 出貨裝載：佇列 + 背包 ---------------- */
UI.register({
  id: 'transport', nav: '出貨裝載', title: '9. 出貨裝載：出貨佇列與配送車載重（背包問題）',
  story: '要出貨的批次先排進「出貨佇列」，先到先服務（FIFO），用環狀佇列重複利用陣列空間。配送小貨車有載重上限，每批商品有重量與價值，每批只能整批裝或不裝（0/1 背包）。用動態規劃找出「不超重且總價值最高」的組合，並和貪婪法比較。',
  concepts: ['佇列結構（環狀佇列）', '貨車載重問題（0/1 背包）', '動態規劃'],
  complexity: ['addq / deleteq O(1)', '背包 DP O(n·W)', '貪婪法 O(n²)（含插入排序）'],
  build(root) {
    this.q = new DS.CircularQueue(8); this.loaded = [];
    this.pick = UI.h('select'); this.qBox = UI.h('div'); this.loadBox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '出貨佇列（環狀佇列，容量 8，最多存 7 筆）'),
      UI.h('div', { class: 'ctrl' }, [UI.field('批次', this.pick), UI.btn('addq 排入佇列', () => this.add()), UI.btn('deleteq 出貨', () => this.del(), 'warn'),
        UI.btn('全部排入', () => { Store.products.forEach(p => { if (!this.q.isFull() && !this.q.toArray().some(x => x.id === p.id)) this.q.addq(p); }); this.drawQ('全部排入（直到佇列滿）'); }, 'ghost'),
        UI.btn('清空', () => { this.q = new DS.CircularQueue(8); this.loaded = []; this.drawQ('已清空'); }, 'ghost')]),
      this.qBox, this.loadBox]));

    this.cap = UI.num(150, 10, 500); this.cap.step = 10;
    this.dpBox = UI.h('div', { style: 'overflow-x:auto' }); this.kRes = UI.h('div');
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, '配送車載重最佳化（0/1 背包，動態規劃）'),
      UI.h('div', { class: 'ctrl' }, [UI.field('貨車載重上限 (kg)', this.cap), UI.btn('計算最佳裝載', () => this.knap()), UI.h('span', { class: 'note' }, '物品 = 佇列中的批次（佇列空時用全部批次）')])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(this.kRes); card.appendChild(this.dpBox);
    card.appendChild(UI.h('p', { class: 'note' }, '遞迴式：dp[i][w] = max( dp[i−1][w], dp[i−1][w − wᵢ] + vᵢ )。表格欄位以 10 kg 為一單位。黃色格子是回溯路徑，綠色列是被選中的批次。'));
    this.refresh();
  },
  refresh() {
    UI.clear(this.pick); Store.products.forEach(p => this.pick.appendChild(UI.h('option', { value: p.id }, p.id + ' ' + p.name + ' ' + p.weight + 'kg')));
    const ids = Store.products.map(p => p.id);
    if (this.q.toArray().some(x => ids.indexOf(x.id) < 0)) this.q = new DS.CircularQueue(8);
    this.drawQ('');
  },
  add() {
    const p = Store.products.find(x => String(x.id) === this.pick.value);
    if (this.q.isFull()) return this.drawQ('佇列已滿！(rear+1) % 8 == front');
    if (this.q.toArray().some(x => x.id === p.id)) return this.drawQ('這批已經在佇列中');
    this.q.addq(p); this.drawQ('addq(' + p.name + ')：rear 前進到 ' + this.q.rear);
  },
  del() {
    if (this.q.isEmpty()) return this.drawQ('佇列是空的！front == rear');
    const p = this.q.deleteq(); this.loaded.push(p); this.drawQ('deleteq() → ' + p.name + ' 出貨：front 前進到 ' + this.q.front);
  },
  drawQ(msg) {
    const q = this.q, cells = [];
    for (let i = 0; i < q.capacity; i++) {
      const v = q.data[i], tags = (i === q.front ? 'front ' : '') + (i === q.rear ? 'rear' : '');
      cells.push(UI.h('div', { class: 'box' + (v ? ' ok' : '') + (tags ? ' hl' : ''), style: 'min-width:86px' }, [UI.h('div', { class: 'i' }, '[' + i + '] ' + tags), UI.h('div', { class: 'v' }, v ? v.name + ' ' + v.weight + 'kg' : ' ')]));
    }
    UI.clear(this.qBox).appendChild(UI.h('div', {}, [UI.h('div', { class: 'arr' }, cells),
      UI.h('p', { class: 'note' }, '佇列內 ' + q.size() + ' 筆（front → rear）：' + q.toArray().map(p => p.name).join(' → ') + (msg ? '　｜　' + msg : ''))]));
    UI.clear(this.loadBox).appendChild(UI.h('div', {}, [UI.h('b', {}, '已出貨：'), ...this.loaded.map(p => UI.h('span', { class: 'pill o' }, p.name))]));
  },
  knap() {
    let items = this.q.toArray(); if (items.length < 2) items = Store.products.slice(0, 10);
    const cap = Math.max(10, Math.round(+this.cap.value / 10) * 10), r = DS.knapsack01(items, cap, 10), g = DS.knapsackGreedy(items, cap);
    let gw = 0; g.chosen.forEach(i => gw += items[i].weight);
    UI.clear(this.kRes).appendChild(UI.h('div', { class: 'result' }, [UI.h('b', {}, '動態規劃最佳解：'), r.chosen.map(i => items[i].name).reverse().join('、'),
      '，總重 ' + r.totalWeight + ' kg，總價值 ', UI.h('b', {}, UI.money(r.best)), UI.h('br'),
      '貪婪法（依每公斤價值由高到低）：' + g.chosen.map(i => items[i].name).join('、') + '，總重 ' + gw + ' kg，總價值 ' + UI.money(g.best),
      g.best < r.best ? '　→ 貪婪法少了 ' + UI.money(r.best - g.best) + '，不保證最佳' : '　→ 這組資料兩者相同']));
    const steps = [];
    for (let i = 0; i <= items.length; i++) steps.push({ row: i, msg: i === 0 ? '第 0 列：沒有物品，價值都是 0' : '填第 ' + i + ' 列：考慮 ' + items[i - 1].name + '（' + items[i - 1].weight + 'kg，' + UI.money(items[i - 1].value) + '）' });
    steps.push({ row: items.length, done: true, msg: '從 dp[n][W] 往回追：值和上一列不同 → 這批有選' });
    this.player.load(steps, st => this.drawDP(items, r, st), true);
  },
  drawDP(items, r, st) {
    const t = UI.h('table', { class: 't' }), head = UI.h('tr', {}, [UI.h('th', {}, '批次＼載重')]);
    for (let w = 0; w <= r.W; w++) head.appendChild(UI.h('th', {}, w * r.unit));
    t.appendChild(head);
    const trace = {}; if (st.done) r.trace.forEach(p => trace[p[0] + ',' + p[1]] = 1);
    for (let i = 0; i <= items.length; i++) {
      const chosen = st.done && i > 0 && r.chosen.indexOf(i - 1) >= 0;
      const tr = UI.h('tr', {}, [UI.h('th', { style: chosen ? 'background:#d8f0df' : '' }, i === 0 ? '0（無）' : i + ' ' + items[i - 1].name + ' ' + items[i - 1].weight + 'kg')]);
      for (let w = 0; w <= r.W; w++) {
        const show = i <= st.row, cls = trace[i + ',' + w] ? 'hl' : (chosen ? 'ok' : (i === st.row && !st.done ? 'hl' : ''));
        tr.appendChild(UI.h('td', { class: show ? cls : 'dim' }, show ? r.dp[i][w] : ''));
      }
      t.appendChild(tr);
    }
    UI.clear(this.dpBox).appendChild(t);
  }
});

/* ---------------- 10 配送路網：圖 ---------------- */
UI.register({
  id: 'graph', nav: '配送路網', title: '10. 產銷配送路網：最短路徑、最小成本生成樹、DFS / BFS',
  story: '產地、加工廠、倉庫、門市之間的道路是具成本的網路圖（邊上數字是公里數）。點道路可以模擬地震或颱風造成的「中斷」。配送車用 Dijkstra 找最短路徑；震後修路預算有限，用最小成本生成樹（Kruskal / Prim / Sollin）找出能連通所有據點、總修復長度最短的道路；DFS / BFS 用來巡查所有據點。',
  concepts: ['具成本網路圖', '最短路徑 Dijkstra', 'Kruskal', 'Prim', 'Sollin', 'Disjoint Set', 'DFS', 'BFS', '鄰接串列'],
  complexity: ['Dijkstra O(n²)', 'Kruskal O(e log e)', 'Prim O(n²)', 'Sollin O(e log n)', 'DFS/BFS O(n+e)'],
  build(root) {
    this.alg = UI.select([['dijkstra', '最短路徑 Dijkstra（陣列版）'], ['dheap', '最短路徑 Dijkstra（Heap 優化）'], ['kruskal', 'MST - Kruskal'], ['prim', 'MST - Prim'], ['sollin', 'MST - Sollin'], ['dfs', 'DFS 深度優先'], ['bfs', 'BFS 廣度優先']], 'dijkstra');
    const zs = Store.zones.map(z => [z.id, z.id + ' ' + z.name]);
    this.src = UI.select(zs, 0); this.dst = UI.select(zs, 5);
    this.svg = UI.s('svg', { width: 760, height: 500 }); this.side = UI.h('div', { style: 'min-width:300px;flex:1' });
    const card = UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.field('演算法', this.alg), UI.field('起點', this.src), UI.field('終點', this.dst), UI.btn('執行', () => this.run()),
      UI.btn('全部 MST 比較', () => this.compare(), 'ghost'), UI.btn('恢復所有道路', () => { Store.roads.forEach(r => r.closed = false); Store.changed('roads'); this.refresh(); }, 'ghost')])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { class: 'split' }, [this.svg, this.side]));
    this.cmp = UI.h('div'); card.appendChild(this.cmp);
    this.adjBox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '鄰接串列（Adjacency List）'), this.adjBox]));

    /* Disjoint set 手動操作 */
    this.ds = new DS.DisjointSet(Store.zones.length);
    this.da = UI.select(zs, 1); this.db = UI.select(zs, 2); this.dsBox = UI.h('div'); this.dsMsg = UI.h('p', { class: 'note' });
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, 'Disjoint Set：把據點合併成配送群組（加權合併 + 路徑壓縮）'),
      UI.h('div', { class: 'ctrl' }, [this.da, this.db, UI.btn('union 合併', () => { const ok = this.ds.union(+this.da.value, +this.db.value); this.drawDS(ok ? '已合併兩個群組（小集合接到大集合下）' : '兩者已在同一群組，不需合併'); }),
        UI.btn('find 查詢 A 的群組', () => { const r = this.ds.find(+this.da.value); this.drawDS(Store.zoneName(+this.da.value) + ' 的根 = ' + r + ' ' + Store.zoneName(r) + '（查詢路徑已壓縮）'); }, 'ghost'),
        UI.btn('重設', () => { this.ds = new DS.DisjointSet(Store.zones.length); this.drawDS('已重設：每個據點自成一組'); }, 'ghost')]),
      this.dsMsg, this.dsBox]));
    this.refresh(); this.drawDS('parent[i] < 0 代表 i 是根，絕對值是群組大小');
  },
  refresh() {
    this.drawGraph({});
    UI.clear(this.side); UI.clear(this.cmp);
    const adj = DS.adjacency(Store.zones.length, Store.roads);
    const t = UI.h('table', { class: 't' });
    adj.forEach((list, i) => t.appendChild(UI.h('tr', {}, [UI.h('th', { style: 'text-align:left' }, i + ' ' + Store.zoneName(i))].concat([UI.h('td', { style: 'text-align:left' }, list.length ? list.map(a => '→ ' + a.v + '(' + a.w + ')').join('  ') : '（孤立）')]))));
    UI.clear(this.adjBox).appendChild(t);
  },
  drawGraph(st) {
    const svg = UI.clear(this.svg), Z = Store.zones;
    st = st || {};
    const tree = {}; (st.tree || st.treeEdges || []).forEach(e => tree[e] = 1);
    const pathEdges = {};
    if (st.path) for (let i = 0; i + 1 < st.path.length; i++) Store.roads.forEach((r, k) => { if ((r.u === st.path[i] && r.v === st.path[i + 1]) || (r.v === st.path[i] && r.u === st.path[i + 1])) pathEdges[k] = 1; });
    Store.roads.forEach((r, k) => {
      const a = Z[r.u], b = Z[r.v];
      let color = '#9aa5b1', w = 2.5, dash = '';
      if (r.closed) { color = '#d64541'; dash = '6,5'; w = 2; }
      if (tree[k]) { color = '#2f7d4f'; w = 6; }
      if (pathEdges[k]) { color = '#e08a1e'; w = 7; }
      if (st.consider === k) { color = st.accepted === false ? '#d64541' : '#e08a1e'; w = 7; }
      if (st.picks && st.picks.indexOf(k) >= 0 && !tree[k]) { color = '#7b4fb0'; w = 5; }
      const line = UI.s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: color, 'stroke-width': w, 'stroke-dasharray': dash, 'stroke-linecap': 'round', style: 'cursor:pointer' }, svg);
      const hit = UI.s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'transparent', 'stroke-width': 16, style: 'cursor:pointer' }, svg);
      const t = UI.s('title', { text: '點擊切換道路「中斷／通行」' }, hit);
      hit.addEventListener('click', () => { r.closed = !r.closed; Store.changed('roads'); this.refresh(); });
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      UI.s('rect', { x: mx - 13, y: my - 10, width: 26, height: 18, rx: 4, fill: '#fff', stroke: color }, svg);
      UI.s('text', { x: mx, y: my + 4, 'text-anchor': 'middle', 'font-size': 12, fill: r.closed ? '#d64541' : '#1f2933', text: r.closed ? '✕' : r.w }, svg);
    });
    Z.forEach(z => {
      let fill = '#fff', stroke = '#2f7d4f';
      if (st.visit && st.visit.indexOf(z.id) >= 0) fill = '#c7ddf5';
      if (st.found && st.found[z.id]) fill = '#d8f0df';
      if (st.inTree && st.inTree[z.id]) fill = '#d8f0df';
      if (st.cur === z.id) { fill = '#d64541'; }
      if (z.id === 0) stroke = '#2b6cb0';
      UI.s('circle', { cx: z.x, cy: z.y, r: 24, fill: fill, stroke: stroke, 'stroke-width': 3 }, svg);
      UI.s('text', { x: z.x, y: z.y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 'bold', fill: st.cur === z.id ? '#fff' : '#1f2933', text: z.id }, svg);
      UI.s('text', { x: z.x, y: z.y + 40, 'text-anchor': 'middle', 'font-size': 12, fill: '#374151', text: z.name + (st.dist && st.dist[z.id] !== undefined ? ' (' + (st.dist[z.id] === Infinity ? '∞' : st.dist[z.id]) + ')' : '') }, svg);
    });
  },
  run() {
    const n = Store.zones.length, E = Store.roads, alg = this.alg.value, s = +this.src.value, t = +this.dst.value;
    const side = UI.clear(this.side); UI.clear(this.cmp);
    let r;
    if (alg === 'dheap') {
      const h = DS.dijkstraHeap(n, E, s), a = DS.dijkstraSteps(n, E, s);
      const path = h.dist[t] === Infinity ? [] : DS.pathTo(h.prev, t);
      this.player.load([{ dist: h.dist, path: path, cur: t, msg: path.length ? 'Heap 版最短路徑：' + path.join(' → ') + '，共 ' + h.dist[t] + ' 公里' : '無法到達（道路中斷）' }], st => this.drawGraph(st), false);
      let e = 0; E.forEach(x => { if (!x.closed) e++; });
      UI.clear(side).appendChild(UI.h('div', {}, [UI.h('div', { class: 'result' }, ['陣列版每回合掃描全部頂點（實際計數）：', UI.h('b', {}, a.ops), ' 次', UI.h('br'),
        'Heap 版用 Min Heap 取最近頂點（實際計數）：', UI.h('b', {}, h.ops), ' 次', UI.h('br'), '兩者距離' + (a.dist.join() === h.dist.join() ? '完全相同 ✔' : '不同 ✘')]),
        UI.h('p', { class: 'note' }, '本路網只有 ' + n + ' 個頂點、' + e + ' 條邊，兩者差不多；頂點變多、邊相對少（稀疏）時 Heap 版 O((n+e) log e) 會快很多，見「時間複雜度實測」。')]));
      return;
    }
    if (alg === 'dijkstra') {
      r = DS.dijkstraSteps(n, E, s);
      const path = r.dist[t] === Infinity ? [] : DS.pathTo(r.prev, t);
      const steps = r.steps.concat([{ dist: r.dist, prev: r.prev, found: r.steps[r.steps.length - 1].found, path: path, msg: path.length ? Store.zoneName(s) + ' → ' + Store.zoneName(t) + ' 最短路徑：' + path.join(' → ') + '，共 ' + r.dist[t] + ' 公里' : '無法到達（道路中斷）' }]);
      this.player.load(steps, st => {
        this.drawGraph(st);
        const tb = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['頂點', 'dist', 'prev', '已確定'].map(x => UI.h('th', {}, x)))]);
        st.dist.forEach((d, i) => tb.appendChild(UI.h('tr', { class: st.cur === i ? 'hl' : '' }, [i + ' ' + Store.zoneName(i), d === Infinity ? '∞' : d, st.prev[i] === -1 || st.prev[i] === undefined ? '—' : st.prev[i], st.found[i] ? '✔' : ''].map(x => UI.h('td', {}, x)))));
        UI.clear(side).appendChild(tb);
      }, true);
      return;
    }
    if (alg === 'dfs' || alg === 'bfs') {
      r = alg === 'dfs' ? DS.dfsSteps(n, E, s) : DS.bfsSteps(n, E, s);
      this.player.load(r.steps, st => {
        this.drawGraph(st);
        UI.clear(side).appendChild(UI.h('div', {}, [UI.h('b', {}, '拜訪順序：'), UI.h('div', {}, st.visit.map(v => UI.h('span', { class: 'pill g' }, v + ' ' + Store.zoneName(v)))),
          alg === 'bfs' ? UI.h('div', {}, [UI.h('b', {}, '佇列：'), (st.queue || []).join(' ← ') || '（空）']) : UI.h('p', { class: 'note' }, 'DFS 用遞迴（系統堆疊）一路往下走，走不下去才回頭。'),
          st.visit.length === n ? null : UI.h('p', { class: 'note' }, '尚未拜訪：' + Store.zones.filter(z => st.visit.indexOf(z.id) < 0).map(z => z.name).join('、'))]));
      }, true);
      return;
    }
    r = alg === 'kruskal' ? DS.kruskalSteps(n, E) : alg === 'prim' ? DS.primSteps(n, E, s) : DS.sollinSteps(n, E);
    const steps = r.steps.concat([{ tree: r.tree, total: r.total, msg: (r.complete ? '生成樹完成！' : '圖不連通，只能得到生成森林。') + '選了 ' + r.tree.length + ' 條道路，總修復長度 ' + r.total + ' 公里' }]);
    this.player.load(steps, st => {
      this.drawGraph(st);
      const box = UI.clear(side);
      box.appendChild(UI.h('div', { class: 'result' }, ['已選道路 ' + st.tree.length + ' 條，累計成本 ', UI.h('b', {}, st.total + ' 公里')]));
      box.appendChild(UI.h('div', {}, st.tree.map(e => UI.h('span', { class: 'pill g' }, Store.roads[e].u + '-' + Store.roads[e].v + ' (' + Store.roads[e].w + ')'))));
      if (st.parent) { box.appendChild(UI.h('b', {}, 'Disjoint Set parent[ ]')); box.appendChild(UI.arrayBoxes(st.parent)); }
      box.appendChild(UI.h('p', { class: 'note' }, { kruskal: 'Kruskal：邊放進 Min Heap，每次取最小的邊；用 Disjoint Set 的 find 判斷兩端是否已連通（會成環就丟掉）。', prim: 'Prim：從起點開始，每次加入「離目前樹最近」的頂點。', sollin: 'Sollin：每回合每個元件（樹）同時選出自己最便宜的連出邊，元件數至少減半。紫色是本回合挑中的邊。' }[alg]));
    }, true);
  },
  compare() {
    const n = Store.zones.length, E = Store.roads;
    const a = DS.kruskalSteps(n, E), b = DS.primSteps(n, E, 0), c = DS.sollinSteps(n, E);
    UI.clear(this.cmp).appendChild(UI.h('table', { class: 't' }, [UI.h('tr', {}, ['演算法', '策略', '步驟數', '總成本', '時間複雜度'].map(x => UI.h('th', {}, x)))].concat(
      [['Kruskal', '由小到大選邊、避免成環', a.steps.length, a.total, 'O(e log e)'], ['Prim', '從一點逐步長大', b.steps.length, b.total, 'O(n²)'], ['Sollin', '各元件同時選最便宜邊', c.steps.length + ' 回合', c.total, 'O(e log n)']]
        .map(r => UI.h('tr', {}, r.map(x => UI.h('td', {}, x)))))));
    this.drawGraph({ tree: a.tree });
  },
  drawDS(msg) {
    this.dsMsg.textContent = msg;
    const p = this.ds.parent, groups = {};
    for (let i = 0; i < p.length; i++) { let r = i; while (p[r] >= 0) r = p[r]; (groups[r] = groups[r] || []).push(i); }
    UI.clear(this.dsBox).appendChild(UI.h('div', {}, [UI.h('b', {}, 'parent[ ]'), UI.arrayBoxes(p),
      UI.h('b', {}, '目前群組'), UI.h('div', {}, Object.keys(groups).map(r => UI.h('span', { class: 'pill ' + (groups[r].length > 1 ? 'g' : '') }, '{' + groups[r].map(i => Store.zones[i].short).join(', ') + '}')))]));
  }
});

/* ---------------- 11 一鍵自動化流程（整合） ---------------- */
UI.register({
  id: 'pipeline', nav: '一鍵自動化流程', title: '11. 整合展示：一鍵跑完整條產銷流程',
  story: '把前面所有模組串起來，用同一份產銷資料跑一次完整的「中秋出貨日」：彙整訂單 → 分析據點產值 → 生產排程 → 倉庫揀貨 → 分揀合併 → 商品建檔 → 貨車裝載 → 配送路線與修路。每一步的輸出就是下一步的輸入。',
  concepts: ['系統整合', '所有模組共用同一份資料'],
  build(root) {
    this.cap = UI.num(150, 10, 500); this.cap.step = 10;
    this.flow = UI.h('div', { class: 'flow' }); this.log = UI.h('div', { class: 'log', style: 'max-height:none' });
    this.names = ['① 訂單彙整', '② 據點分析', '③ 生產排程', '④ 倉庫揀貨', '⑤ 分揀合併', '⑥ 商品建檔', '⑦ 貨車裝載', '⑧ 配送路線', '⑨ 修路計畫'];
    this.kpiBox = UI.h('div', { class: 'kpis' });
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.field('貨車載重上限 (kg)', this.cap), UI.btn('▶ 開始一鍵自動化', () => this.run(false)),
      UI.btn('逐階段執行（按一次跑一步）', () => this.run(true), 'ghost'),
      UI.btn('⚡ 餘震事件', () => this.aftershock(), 'danger'), UI.btn('↩ 復原震前狀態', () => this.undoQuake(), 'ghost'),
      UI.h('span', { class: 'note' }, '你在其他分頁修改的資料（新增商品、改訂單、封閉道路、改倉庫地圖等）都會反映在這裡。')]), this.flow, this.kpiBox]));
    this.quakeBox = UI.h('div');
    root.appendChild(this.quakeBox);
    root.appendChild(this.log);
    this.drawFlow(-1);
    this.log.innerHTML = '<span class="h">按「開始一鍵自動化」執行。</span>';
  },
  drawFlow(cur) {
    UI.clear(this.flow);
    this.names.forEach((n, i) => {
      if (i) this.flow.appendChild(UI.h('span', { class: 'arrow' }, '→'));
      this.flow.appendChild(UI.h('div', { class: 'stepbox' + (i < cur ? ' done' : i === cur ? ' on' : '') }, n));
    });
  },
  run(stepMode) {
    if (stepMode && this.pending && this.pending.idx < this.pending.L.length) return this.stepStage();
    const R0 = this.compute();
    this.pending = { L: R0.stages, idx: 0, kpi: R0.kpi };
    this.log.innerHTML = ''; UI.clear(this.kpiBox); this.drawFlow(-1);
    clearInterval(this.timer);
    if (stepMode) { this.stepStage(); return; }
    this.timer = setInterval(() => { if (!this.stepStage()) clearInterval(this.timer); }, 900);
  },
  /* ⚡ 餘震事件：隨機封閉道路、倉庫多出倒塌貨架，再用同一套演算法重算，比較震前震後 */
  aftershock() {
    clearInterval(this.timer);
    if (!this.beforeQuake) this.beforeQuake = DS.clone({ roads: Store.roads, maze: Store.maze });
    const before = this.compute().kpi, Z = Store.zones, events = [];
    const open = Store.roads.map((r, i) => i).filter(i => !Store.roads[i].closed);
    for (let k = 0; k < 2 && open.length > 3; k++) {                       // 封閉 2 條道路
      const i = open.splice(Math.floor(Math.random() * open.length), 1)[0], r = Store.roads[i];
      r.closed = true; events.push('道路中斷：' + Z[r.u].short + '－' + Z[r.v].short + '（' + r.w + ' km）');
    }
    const m = Store.maze, H = m.length, W = m[0].length, end = [H - 1, W - 1];
    let added = 0;
    for (let tries = 0; tries < 200 && added < 4; tries++) {                // 倒下 4 個貨架，但保留一條能走的路
      const r = Math.floor(Math.random() * H), c = Math.floor(Math.random() * W);
      if (m[r][c] || (r === 0 && c === 0) || (r === end[0] && c === end[1])) continue;
      m[r][c] = 1;
      if (!DS.mazeBFS(m, [0, 0], end, 8).path.length) { m[r][c] = 0; continue; }
      added++; events.push('冷藏倉貨架倒塌：(' + r + ',' + c + ')');
    }
    Store.changed('aftershock');
    const after = this.compute().kpi;
    const rows = [['配送總里程（到各據點）', before.routeKm + ' km', after.routeKm + ' km', after.routeKm - before.routeKm, ' km'],
      ['無法到達的據點', before.unreach, after.unreach, after.unreach - before.unreach, ''],
      ['揀貨路徑（BFS）', before.nav, after.nav, parseInt(after.nav) - parseInt(before.nav), ' 步'],
      ['最少修路長度（MST）', before.repair + ' km', after.repair + ' km', after.repair - before.repair, ' km'],
      ['貨車裝載價值', UI.money(before.value), UI.money(after.value), 0, '']];
    const diff = (d, u) => isNaN(d) ? '—' : d === 0 ? '不變' : (d > 0 ? '+' : '') + d + u;
    UI.clear(this.quakeBox).appendChild(UI.h('div', { class: 'card quake' }, [UI.h('h3', {}, '⚡ 餘震影響分析'),
      UI.h('div', { class: 'row' }, [
        UI.h('ul', { class: 'quake-list' }, events.map(e => UI.h('li', {}, e))),
        UI.h('table', { class: 't' }, [UI.h('tr', {}, ['項目', '震前', '震後', '變化'].map(x => UI.h('th', {}, x)))]
          .concat(rows.map(r => UI.h('tr', {}, [UI.h('td', { style: 'text-align:left' }, r[0]), UI.h('td', {}, r[1]), UI.h('td', {}, r[2]),
            UI.h('td', { class: r[3] > 0 ? 'bad' : '' }, diff(r[3], r[4]))]))))]),
      UI.h('p', { class: 'note' }, '同一套資料結構與演算法自動重算：Dijkstra 改走其他道路、BFS 重新規劃揀貨路線、MST 重新挑選要修的路。可以連按多次模擬更大的災情，或按「復原震前狀態」。')]));
    UI.toast('餘震發生！已重新計算整條產銷流程', 'bad');
    this.run(false);
  },
  undoQuake() {
    if (!this.beforeQuake) return UI.toast('目前沒有餘震紀錄');
    Store.roads = this.beforeQuake.roads; Store.maze = this.beforeQuake.maze; this.beforeQuake = null;
    Store.changed('aftershock'); UI.clear(this.quakeBox); UI.toast('已復原震前狀態', 'ok'); this.run(false);
  },
  compute() {
    const L = [], Z = Store.zones, n = Z.length, kpi = {};
    const sec = (t, page) => L.push({ h: t, page: page }), line = s => L.push({ t: s });
    // ① 訂單稀疏矩陣
    const terms = DS.denseToTerms(Store.orders), R = Store.orders.length, C = Store.orders[0].length;
    const tr = DS.fastTransposeSteps(R, C, terms).result;
    const sums = Store.orders.map(r => { let s = 0; r.forEach(v => s += v); return s; });
    let worst = 0; for (let i = 1; i < sums.length; i++) if (sums[i] > sums[worst]) worst = i;
    kpi.orderTerms = terms.length;
    const plotCount = {}; tr.forEach(t => plotCount[t.row] = (plotCount[t.row] || 0) + 1);
    const skuBox = {}; tr.forEach(t => skuBox[t.row] = (skuBox[t.row] || 0) + t.value);
    let wp = 0; for (const k in skuBox) if (skuBox[k] > (skuBox[wp] || 0)) wp = +k;
    sec('① 訂單彙整：稀疏矩陣 + 快速轉置', 'sparse');
    line(R + ' 個通路 × ' + C + ' 種品項中只有 ' + terms.length + ' 筆訂單，三元組只需 ' + (terms.length + 1) * 12 + ' bytes（原本 ' + R * C * 4 + ' bytes）');
    line('訂購最多的通路：' + ShopData.channels[worst] + '（共 ' + sums[worst] + ' 箱）');
    line('快速轉置成揀貨單後：' + ShopData.skus[wp] + ' 總共要揀 ' + (skuBox[wp] || 0) + ' 箱（' + (plotCount[wp] || 0) + ' 個通路），列為優先備貨品項');
    // ② 據點樹
    const t = Store.zoneTree; DS.sumUp(t); const mm = DS.minMaxLeaf(t);
    sec('② 據點分析：據點管理樹', 'tree');
    line('後序走訪計算總月產值 ' + t.value + ' 萬元；層序：' + DS.levelorder(t).map(x => x.label).join(' → '));
    if (mm) line('產值最高 ' + mm.max.label + '（' + mm.max.value + ' 萬）→ 優先供貨；最低 ' + mm.min.label + '（' + mm.min.value + ' 萬）→ 列入輔導');
    line('完滿二元樹：' + (DS.isFull(t) ? '是' : '否') + '；完全二元樹：' + (DS.isComplete(t) ? '是' : '否'));
    // ③ Heap 排程
    const jobs = Store.jobsNorth.concat(Store.jobsSouth), heap = new DS.MinHeap();
    jobs.forEach(j => heap.insert(j, 'priority'));
    const first = []; while (heap.size()) first.push(heap.deleteMin('priority'));
    kpi.jobs = first.length;
    let L1 = null, L2 = null; Store.jobsNorth.forEach(j => L1 = DS.leftistInsert(L1, j)); Store.jobsSouth.forEach(j => L2 = DS.leftistInsert(L2, j));
    const merged = DS.leftistMerge(L1, L2);
    sec('③ 生產排程：Min Heap / Leftist Tree', 'schedule');
    line('派工順序：' + first.map((j, i) => (i + 1) + '.' + j.name + '(' + j.priority + ')').join('  '));
    line('加工組與包裝組以 Leftist Tree 合併，合併後最緊急工作：' + (merged ? merged.item.name : '—'));
    // ④ 迷宮 + 堆疊 + 河內塔
    const m = Store.maze, end = [m.length - 1, m[0].length - 1];
    const ms = DS.mazeStackSteps(m, [0, 0], end, 8), mb = DS.mazeBFS(m, [0, 0], end, 8);
    kpi.nav = mb.path.length ? (mb.path.length - 1) + ' 步' : '無法到達';
    sec('④ 倉庫揀貨：老鼠走迷宮（堆疊）/ BFS（佇列）', 'maze');
    line(ms.found ? '揀貨機器人找到路徑：堆疊回溯 ' + (ms.path.length - 1) + ' 步，BFS 最短 ' + (mb.path.length - 1) + ' 步 → 採用 BFS 路線' : '目前倉庫地圖無法到達出貨口，請先清除障礙');
    line('3 箱貨以河內塔方式從碾米廠棧板搬到貨車棧板：' + (Math.pow(2, 3) - 1) + ' 次搬運（遞迴）');
    // ⑤ 插入排序 + 選擇樹
    const groups = {}; Store.products.forEach(p => (groups[p.zone] = groups[p.zone] || []).push(p));
    const runs = Object.keys(groups).map(z => DS.insertionSortSteps(groups[z], 'weight', true).sorted);
    const lt = DS.loserTreeSteps(runs).output;
    sec('⑤ 分揀合併：插入排序 + 輸家樹', 'select');
    line(runs.length + ' 個據點各自插入排序後，用輸家樹 ' + runs.length + ' 路合併：');
    line('  ' + lt.map(p => p.name + '(' + p.weight + ')').join(' → '));
    // ⑥ BST
    const bst = new DS.BST(); Store.products.forEach(p => bst.insert(p.id, p));
    const q = Store.products.length ? Store.products[Store.products.length - 1].id : 0, sr = bst.search(q);
    sec('⑥ 商品建檔：二元搜尋樹', 'bst');
    line(Store.products.length + ' 批依商品編號建成 BST（高度 ' + DS.height(bst.root) + '）；查詢編號 ' + q + ' 只比較 ' + sr.path.length + ' 次');
    // ⑦ 佇列 + 背包
    const cq = new DS.CircularQueue(Store.products.length + 1); lt.forEach(p => cq.addq(p));
    const items = cq.toArray(), cap = Math.max(10, Math.round(+this.cap.value / 10) * 10);
    const ks = DS.knapsack01(items, cap, 10), gr = DS.knapsackGreedy(items, cap);
    kpi.value = ks.best; kpi.weight = ks.totalWeight; kpi.gain = ks.best - gr.best;
    sec('⑦ 貨車裝載：環狀佇列 + 0/1 背包', 'transport');
    line('分揀後 ' + items.length + ' 批依序排入出貨佇列；貨車上限 ' + cap + ' kg');
    line('動態規劃最佳裝載：' + ks.chosen.map(i => items[i].name).reverse().join('、') + '，' + ks.totalWeight + ' kg，' + UI.money(ks.best) + '（貪婪法 ' + UI.money(gr.best) + '）');
    // ⑧ Dijkstra
    const loadedZones = {}; ks.chosen.forEach(i => loadedZones[items[i].zone] = 1);
    const dj = DS.dijkstraHeap(n, Store.roads, 0);
    sec('⑧ 配送路線：Dijkstra 最短路徑（Heap 優化版，從物流中心出發）', 'graph');
    Object.keys(loadedZones).forEach(z => { z = +z; line('  到 ' + Store.zoneName(z) + '：' + (dj.dist[z] === Infinity ? '道路中斷無法到達' : DS.pathTo(dj.prev, z).map(v => Z[v].short).join('→') + '，' + dj.dist[z] + ' 公里')); });
    let routeKm = 0, unreach = 0; dj.dist.forEach(d => { if (d === Infinity) unreach++; else routeKm += d; });
    kpi.routeKm = routeKm; kpi.unreach = unreach;
    const bfs = DS.bfsSteps(n, Store.roads, 0);
    line('BFS 巡查可到達的據點：' + bfs.order.length + ' / ' + n + ' 個');
    // ⑨ MST
    const k = DS.kruskalSteps(n, Store.roads), p = DS.primSteps(n, Store.roads, 0), so = DS.sollinSteps(n, Store.roads);
    let all = 0; Store.roads.forEach(r => { if (!r.closed) all += r.w; });
    kpi.repair = k.total; kpi.saved = all - k.total;
    sec('⑨ 修路計畫：最小成本生成樹 + Disjoint Set', 'graph');
    line('Kruskal ' + k.total + ' km ／ Prim ' + p.total + ' km ／ Sollin ' + so.total + ' km（三種方法結果一致）');
    line('只要修復 ' + k.tree.length + ' 條道路（' + k.total + ' km）就能連通所有據點，比全部修復（' + all + ' km）省 ' + (all - k.total) + ' km');
    line('優先修復：' + k.tree.map(e => Z[Store.roads[e].u].short + '-' + Z[Store.roads[e].v].short).join('、'));

    // 依階段分組，可自動播放或逐階段執行
    const stages = []; L.forEach(x => { if (x.h) stages.push([x]); else stages[stages.length - 1].push(x); });
    return { stages: stages, kpi: kpi };
  },
  stepStage() {
    const P = this.pending; if (!P) return false;
    if (P.idx >= P.L.length) return false;
    const stage = P.L[P.idx++];
    this.drawFlow(P.idx - 1);
    stage.forEach(x => {
      if (x.h) this.log.appendChild(UI.h('div', { class: 'h', style: 'margin-top:8px' }, [x.h + '  ', UI.h('a', { href: '#' + x.page, style: 'color:#93c5fd', on: { click: e => { e.preventDefault(); UI.show(x.page); } } }, '[查看分頁]')]));
      else this.log.appendChild(UI.h('div', {}, x.t));
    });
    this.log.scrollTop = this.log.scrollHeight;
    if (P.idx >= P.L.length) {
      this.drawFlow(99);
      this.log.appendChild(UI.h('div', { class: 'h' }, '\n✔ 全部流程完成！今天的訂單從產地到門市都安排好了。'));
      const k = P.kpi;
      UI.clear(this.kpiBox);
      [['通路訂單', k.orderTerms + ' 筆'], ['派出工作', k.jobs + ' 項'], ['揀貨路徑', k.nav], ['貨車裝載價值', UI.money(k.value)], ['比貪婪法多賺', UI.money(k.gain)], ['修路長度', k.repair + ' km'], ['比全修節省', k.saved + ' km']]
        .forEach(x => this.kpiBox.appendChild(UI.h('div', { class: 'kpi' }, [UI.h('b', {}, x[1]), UI.h('span', {}, x[0])])));
      this.pending = null;
      return false;
    }
    return true;
  }
});

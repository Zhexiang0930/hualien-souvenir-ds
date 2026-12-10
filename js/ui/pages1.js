/* =========================================================
 * pages1.js — 系統總覽、商品管理、訂單稀疏矩陣、加工作業堆疊
 * ========================================================= */

/* ---------------- ★ 系統總覽 ---------------- */
UI.register({
  id: 'overview', nav: '系統總覽', title: '花蓮米與咖啡伴手禮產銷自動化系統',
  story: '花蓮富里、玉里產好米，瑞穗、舞鶴產咖啡與茶。2024 年 0403 強震後道路與倉庫受損，在地小農轉型把稻米和咖啡做成伴手禮，但從產地、加工、倉儲到門市配送都靠人工，訂單一多就來不及。本系統用資料結構與演算法，把「彙整訂單 → 加工排程 → 倉庫揀貨 → 分揀 → 裝載 → 配送」整條產銷流程自動化。',
  concepts: ['抽象資料型態 ADT', '時間複雜性分析', '25 項資料結構與演算法'],
  build(root) {
    const problems = [
      ['旅行團、網購、企業禮贈訂單分散，難以彙整揀貨', '訂單稀疏矩陣（三元組、快速轉置）、據點管理樹'],
      ['人力不足，碾米、烘豆、包裝排不過來', '加工作業堆疊、河內塔貨箱搬移、生產排程（Heap / Leftist Tree）'],
      ['震後冷藏倉貨架倒塌，揀貨機器人不知怎麼走', '倉庫揀貨（老鼠走迷宮、DFS / BFS）'],
      ['商品種類多，排序、分揀、查詢靠人工', '插入排序、選擇樹（贏家/輸家樹）、二元搜尋樹'],
      ['配送貨車超載或裝載效益差', '佇列管理出貨順序、背包問題（動態規劃）'],
      ['道路中斷，配送繞路成本高', '最短路徑 Dijkstra、最小成本生成樹 Kruskal / Prim / Sollin、Disjoint Set']
    ];
    /* 儀表板：產銷現況 KPI */
    this.kpi = UI.h('div', { class: 'kpis dash' });
    root.appendChild(this.kpi);
    this.refresh = () => {
      let kg = 0, val = 0; Store.products.forEach(p => { kg += p.weight; val += p.value; });
      let dmg = 0, boxes = 0; Store.orders.forEach(r => r.forEach(v => { if (v) { dmg++; boxes += v; } }));
      let harvest = 0; Store.zones.forEach(z => harvest += z.harvest);
      const closed = Store.roads.filter(r => r.closed).length;
      UI.clear(this.kpi);
      [['📍', Store.zones.length - 1 + ' 處', '產地／加工／倉庫／門市'], ['🎁', Store.products.length + ' 批', '商品批次，共 ' + kg + ' kg'], ['💰', UI.money(val), '庫存商品總值'],
        ['🧾', boxes + ' 箱', dmg + ' 筆通路訂單品項'], ['🚧', closed + ' 條', '中斷道路（共 ' + Store.roads.length + ' 條）'], ['⏰', Store.jobsNorth.length + Store.jobsSouth.length + ' 項', '待排生產工作']]
        .forEach(x => this.kpi.appendChild(UI.h('div', { class: 'kpi' }, [UI.h('i', {}, x[0]), UI.h('div', {}, [UI.h('b', {}, x[1]), UI.h('span', {}, x[2])])])));
      if (this.mapSvg) this.drawMap();
    };

    /* 開場：我們為什麼做這個題目 */
    root.appendChild(UI.h('div', { class: 'card hook' }, [UI.h('h3', {}, '為什麼是米和咖啡？'),
      UI.h('div', { class: 'hook-row' }, [
        UI.h('div', { class: 'hook-item' }, [UI.h('i', {}, '🍚'), UI.h('b', {}, '馬來西亞・吉打'), UI.h('span', {}, '被稱為「馬來西亞的米倉」')]),
        UI.h('div', { class: 'hook-item' }, [UI.h('i', {}, '☕'), UI.h('b', {}, '印尼・棉蘭'), UI.h('span', {}, '北蘇門答臘，以曼特寧咖啡聞名')]),
        UI.h('span', { class: 'arrow' }, '➜'),
        UI.h('div', { class: 'hook-item hot' }, [UI.h('i', {}, '🏔️'), UI.h('b', {}, '台灣・花蓮'), UI.h('span', {}, '富里、玉里稻米＋瑞穗、舞鶴咖啡與茶')])]),
      UI.h('p', { class: 'note' }, '組員分別來自米鄉和咖啡產地，所以我們想看看：花蓮怎麼用資料結構，把同樣的農產品從產地一路做成伴手禮送到客人手上。')]));

    /* 系統架構：Python（Pyodide）+ HTML/JavaScript */
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '系統架構：Python 負責計算，HTML／JavaScript 負責畫面'),
      UI.h('div', { class: 'arch' }, [
        UI.h('div', { class: 'box' }, [UI.h('b', {}, '🖥 前端（HTML / CSS / JavaScript）'), UI.h('span', {}, '版面、樣式；處理按鈕、表格、SVG 繪圖與逐步播放動畫。')]),
        UI.h('div', { class: 'mid' }, [UI.h('i', {}, '⇄'), 'JSON']),
        UI.h('div', { class: 'box' }, [UI.h('b', {}, '🐍 Pyodide + bridge.py'), UI.h('span', {}, 'Pyodide 是編譯成 WebAssembly 的 Python，讓 Python 直接在瀏覽器執行；bridge.py 接收前端的呼叫。')]),
        UI.h('div', { class: 'mid' }, [UI.h('i', {}, '→'), '呼叫']),
        UI.h('div', { class: 'box' }, [UI.h('b', {}, '📚 ds 套件（Python 手寫）'), UI.h('span', {}, 'structures、sorting、matrix、recursion、trees、selection、knapsack、graph、benchmark；共用資料在 data.py。')])]),
      UI.h('p', { class: 'note' }, '整個系統是靜態網站，放在 GitHub Pages 就能用網址打開，不需要安裝。右下角會顯示最近一次呼叫的 Python 函式與計算時間。')]));

    /* 問題 → 解法，旁邊放配送路網小地圖 */
    this.mapSvg = UI.s('svg', { viewBox: '20 30 720 470', class: 'minimap' });
    root.appendChild(UI.h('div', { class: 'dash-row' }, [
      UI.h('div', { class: 'card' }, [UI.h('h3', {}, '一、問題介紹：伴手禮產銷面臨的問題 → 本系統的解法'),
        UI.h('table', { class: 't full' }, [UI.h('tr', {}, [UI.h('th', {}, '問題'), UI.h('th', {}, '對應功能與資料結構')])]
          .concat(problems.map(p => UI.h('tr', {}, [UI.h('td', { class: 'l' }, p[0]), UI.h('td', { class: 'l' }, p[1])]))))]),
      UI.h('div', { class: 'card' }, [UI.h('h3', {}, '產銷據點與配送路網'), this.mapSvg,
        UI.h('p', { class: 'note' }, '紅色虛線 = 中斷道路（到「配送路網」點道路可切換）。圓圈大小 = 月產值。')])
    ]));

    /* 系統流程卡片（可點選） */
    const flow = [['① 彙整訂單', '稀疏矩陣、據點樹', 'sparse'], ['② 加工排程', '堆疊、河內塔、Heap', 'stack'], ['③ 倉庫揀貨', '老鼠走迷宮、BFS', 'maze'],
      ['④ 分揀建檔', '排序、選擇樹、BST', 'select'], ['⑤ 裝載出貨', '佇列、背包 DP', 'transport'], ['⑥ 配送路線', 'Dijkstra、MST', 'graph']];
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '系統流程（點選進入）'),
      UI.h('div', { class: 'flowcards' }, flow.map((f, i) => [i ? UI.h('span', { class: 'arrow' }, '➜') : null,
        UI.h('a', { class: 'flowcard', href: '#' + f[2], on: { click: e => { e.preventDefault(); UI.show(f[2]); } } }, [UI.h('b', {}, f[0]), UI.h('span', {}, f[1])])]).flat()
        .concat([UI.h('span', { class: 'arrow' }, '➜'), UI.h('a', { class: 'flowcard hot', href: '#pipeline', on: { click: e => { e.preventDefault(); UI.show('pipeline'); } } }, [UI.h('b', {}, '▶ 一鍵自動化'), UI.h('span', {}, '串起全部流程')])]))]));

    const items = [
      ['時間複雜性', '各分頁標示複雜度，並用不同資料量實測驗證', 'perf', '實測'],
      ['插入排序', '依重量、保存天數、價值排序商品', 'products', 'O(n²)'],
      ['抽象資料型態 ADT', '定義商品、生產工作、配送車', 'overview', '—'],
      ['陣列結構', '儲存商品批次資料', 'products', '存取 O(1)'],
      ['稀疏矩陣空間', '各通路 × 各品項的訂購箱數', 'sparse', '空間 3(t+1)'],
      ['矩陣轉置演算法', '通路×品項 ↔ 品項×通路（揀貨單）', 'sparse', 'O(c+t)'],
      ['陣列空間計算', '計算記錄大小與總空間', 'products', 'O(1)'],
      ['遞迴演算法', '河內塔、樹走訪、合併', 'stack', '—'],
      ['陣列空間表示法', 'Row/Column-major 位址公式', 'products', 'O(1)'],
      ['堆疊結構', '烘豆機操作步驟、迷宮回溯', 'stack', 'O(1)'],
      ['河內之塔', '米袋與咖啡貨箱在三個棧板間搬移', 'stack', 'O(2ⁿ)'],
      ['佇列結構', '商品出貨順序（環狀佇列）', 'transport', 'O(1)'],
      ['老鼠走迷宮', '揀貨機器人在震後倉庫的路徑', 'maze', 'O(mn)'],
      ['樹資料結構', '公司據點管理階層', 'tree', '—'],
      ['前序/中序/後序算式表示式', '利潤計算式轉換與運算式樹', 'tree', 'O(n)'],
      ['二元樹最小/最大元素', '找出產值最低與最高的據點', 'tree', 'O(n)'],
      ['完滿及完全二元樹', '判斷據點樹結構', 'tree', 'O(n)'],
      ['Pre/In/Post/Level order 追蹤', '走訪據點樹', 'tree', 'O(n)'],
      ['Inorder＋另一序列建唯一二元樹', '由紀錄重建組織結構', 'tree', 'O(n²)'],
      ['Heap / Leftist Tree 優先佇列', '生產排程、兩組工作合併', 'schedule', 'O(log n)'],
      ['二元搜尋樹', '依商品編號查詢', 'bst', '平均 O(log n)'],
      ['選擇樹（贏家/輸家樹）', '多據點商品合併分揀', 'select', 'O(n log k)'],
      ['貨車載重（背包問題）', '最佳化配送車裝載價值', 'transport', 'O(nW)'],
      ['Disjoint Set', '據點分組、Kruskal / Sollin 判斷成環', 'graph', '≈O(1)'],
      ['具成本網路圖', '最短路徑、Kruskal/Prim/Sollin、DFS/BFS', 'graph', 'O(n²)、O(e log e)']
    ];
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '二、改善方案：計畫書 25 項觀念與系統功能對照（點選可跳到該分頁）'),
      UI.h('table', { class: 't', style: 'width:100%' }, [UI.h('tr', {}, ['#', '資料結構 / 演算法', '在產銷系統中的用途', '分頁', '時間複雜度'].map(x => UI.h('th', {}, x)))]
        .concat(items.map((it, i) => UI.h('tr', {}, [UI.h('td', {}, i + 1), UI.h('td', { style: 'text-align:left' }, it[0]), UI.h('td', { style: 'text-align:left' }, it[1]),
          UI.h('td', {}, UI.h('a', { href: '#' + it[2], on: { click: e => { e.preventDefault(); UI.show(it[2]); } } }, UI.pages.find(p => p.id === it[2]).nav)),
          UI.h('td', { class: 'mono' }, it[3])]))))]));

    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '抽象資料型態（ADT）定義'),
      UI.h('div', { class: 'row' }, [
        UI.h('pre', { class: 'adt grow' }, 'ADT Product（商品批次）\n  objects: <編號 id, 品名, 據點 zone,\n            重量 weight, 保存天數 size, 售價 value>\n  functions:\n    create(id, name, zone, w, d, v) → Product\n    compare(p, q, key) → p.key − q.key\n    sortBy(list, key)   // 插入排序\n    find(id)            // 二元搜尋樹\n    merge(runs)         // 選擇樹分揀'),
        UI.h('pre', { class: 'adt grow' }, 'ADT Job（生產工作）\n  objects: <工作名, 設備, 據點, 優先度>\n  functions:\n    push(op) / pop()    // 操作堆疊\n    schedule(job)       // 插入 Heap\n    next() → job        // deleteMin\n    mergeTeam(A, B)     // Leftist merge\n    pick(map, s, t)     // 倉庫走迷宮'),
        UI.h('pre', { class: 'adt grow' }, 'ADT Van（配送車）\n  objects: <載重上限 W, 出貨佇列 Q>\n  functions:\n    enqueue(p) / dequeue() // 佇列\n    load(Q, W) → 最佳組合   // 0/1 背包\n    route(s, t) → 路徑      // Dijkstra\n    network() → 道路集合    // MST')
      ])]));
    this.refresh();
  },
  drawMap() {
    const svg = UI.clear(this.mapSvg), Z = Store.zones;
    Store.roads.forEach(r => { const a = Z[r.u], b = Z[r.v];
      UI.s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: r.closed ? '#d64541' : '#b9c2cb', 'stroke-width': r.closed ? 3 : 4, 'stroke-dasharray': r.closed ? '8,6' : '' }, svg); });
    Z.forEach(z => {
      const rad = z.id === 0 ? 24 : 16 + z.harvest / 5;
      UI.s('circle', { cx: z.x, cy: z.y, r: rad, fill: z.id === 0 ? '#2b6cb0' : '#2f7d4f', opacity: .85 }, svg);
      UI.s('text', { x: z.x, y: z.y + rad + 22, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 600, fill: '#1f2933', text: z.name }, svg);
      if (z.id) UI.s('text', { x: z.x, y: z.y + 6, 'text-anchor': 'middle', 'font-size': 16, fill: '#fff', text: z.crop.slice(0, 2) }, svg);
    });
  }
});

/* ---------------- 1 商品管理：ADT、陣列、陣列空間、插入排序 ---------------- */
UI.register({
  id: 'products', nav: '商品管理', title: '1. 商品管理與排序',
  story: '從稻穀、白米、咖啡生豆、烘焙豆到米香禮盒、掛耳包，每一批商品都存成一筆 Product 記錄放在陣列中。上架或出清時依重量、保存天數或價值，用插入排序排出順序（保存天數短的先賣）；也計算陣列需要多少記憶體、每筆資料的位址。',
  concepts: ['ADT', '陣列結構', '陣列空間計算', '陣列空間表示法 (Row/Column-major)', '插入排序'],
  complexity: ['插入排序 最差/平均 O(n²)、最佳 O(n)', '陣列存取 O(1)'],
  build(root) {
    const self = this;
    /* 商品陣列表格 */
    this.tableBox = UI.h('div');
    const fId = UI.num(55, 1, 999), fName = UI.h('input', { value: '米餅禮盒', size: 6 }),
      fZone = UI.select(Store.zones.filter(z => z.id > 0).map(z => [z.id, z.name]), 8),
      fW = UI.num(20, 10, 200), fS = UI.num(90, 1, 999), fV = UI.num(3000, 0, 99999);
    fW.step = 10;
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '商品陣列 products[ ]'),
      UI.h('div', { class: 'ctrl' }, [UI.field('編號', fId), UI.field('品名', fName), UI.field('據點', fZone), UI.field('重量kg', fW), UI.field('保存天數', fS), UI.field('售價', fV),
        UI.btn('新增一批', () => {
          const id = +fId.value;
          if (Store.products.some(p => p.id === id)) return UI.toast('商品編號重複');
          Store.products.push({ id: id, name: fName.value, zone: +fZone.value, weight: Math.max(10, Math.round(+fW.value / 10) * 10), size: +fS.value, value: +fV.value });
          Store.changed('products'); self.refresh();
        })]),
      this.tableBox]));

    /* 插入排序 */
    this.key = UI.select([['weight', '重量'], ['size', '保存天數'], ['value', '售價']], 'weight');
    this.order = UI.select([['1', '由小到大'], ['0', '由大到小']], '1');
    this.svg = UI.s('svg', { width: 900, height: 260 });
    this.arrBox = UI.h('div');
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, '插入排序（上架順序）'),
      UI.h('div', { class: 'ctrl' }, [UI.field('排序鍵', this.key), this.order, UI.btn('開始排序', () => this.runSort())]),
      this.svg]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(this.arrBox);
    this.cmpBox = UI.h('div'); card.appendChild(this.cmpBox);
    card.appendChild(UI.h('p', { class: 'note' }, '插入排序：把 a[i] 取出，和左邊已排好的元素由右往左比較，比它大的往右移一格，再把 a[i] 放進空位。資料量小（每次十幾批）且幾乎已排序時很有效率，而且是穩定排序。'));

    /* 陣列空間計算 */
    this.spaceBox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '陣列空間計算與陣列空間表示法'), this.spaceBox]));
    this.refresh();
  },
  refresh() {
    const t = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['索引', '編號', '品名', '據點', '重量(kg)', '保存(天)', '售價', ''].map(x => UI.h('th', {}, x)))]);
    Store.products.forEach((p, i) => t.appendChild(UI.h('tr', {}, [i, p.id, p.name, Store.zoneName(p.zone), p.weight, p.size, UI.money(p.value)].map(x => UI.h('td', {}, x))
      .concat([UI.h('td', {}, UI.h('button', { class: 'btn ghost', style: 'padding:1px 6px', on: { click: () => { Store.products.splice(i, 1); Store.changed('products'); this.refresh(); } } }, '刪除'))]))));
    UI.clear(this.tableBox).appendChild(t);
    this.drawBars({ arr: Store.products, i: -1, j: -1, sortedUpTo: -1 });
    this.renderSpace();
  },
  runSort() {
    const key = this.key.value, asc = this.order.value === '1', r = DS.insertionSortSteps(Store.products, key, asc);
    const b = DS.binaryInsertionSort(Store.products, key, asc);
    this.player.load(r.steps, st => this.drawBars(st), true);
    UI.clear(this.cmpBox).appendChild(UI.h('div', { class: 'result' }, ['優化比較（同一份資料）：插入排序比較 ', UI.h('b', {}, r.comparisons + ' 次'), '；二分插入排序用二元搜尋找位置，只比較 ',
      UI.h('b', {}, b.comparisons + ' 次'), '（搬移次數相同：' + b.moves + ' 次）。資料量越大差距越明顯，見「時間複雜度實測」。']));
  },
  drawBars(st) {
    const svg = UI.clear(this.svg), key = this.key.value, a = st.arr, n = a.length;
    let max = 1; a.forEach(p => { if (p[key] > max) max = p[key]; });
    const bw = Math.min(64, 860 / Math.max(n, 1));
    a.forEach((p, k) => {
      const h = 180 * p[key] / max, x = 20 + k * bw, y = 210 - h;
      let fill = k <= st.sortedUpTo ? '#8cc9a1' : '#c9d3dc';
      if (k === st.insert) fill = '#2f7d4f'; else if (k === st.shift) fill = '#e08a1e'; else if (k === st.j && !st.done) fill = '#f2c14e';
      if (st.done) fill = '#2f7d4f';
      UI.s('rect', { x: x, y: y, width: bw - 6, height: h, rx: 3, fill: fill }, svg);
      UI.s('text', { x: x + (bw - 6) / 2, y: y - 4, 'text-anchor': 'middle', 'font-size': 11, text: p[key] }, svg);
      UI.s('text', { x: x + (bw - 6) / 2, y: 226, 'text-anchor': 'middle', 'font-size': 11, text: p.name }, svg);
      UI.s('text', { x: x + (bw - 6) / 2, y: 242, 'text-anchor': 'middle', 'font-size': 10, fill: '#888', text: '[' + k + ']' }, svg);
    });
    if (this.arrBox) UI.clear(this.arrBox).appendChild(UI.arrayBoxes(a.map(p => p.name + ' ' + p[key]), { hl: st.j >= 0 ? [st.j] : [], ok: st.done ? a.map((_, i) => i) : [] }));
  },
  renderSpace() {
    const box = UI.clear(this.spaceBox), n = Store.products.length;
    const fields = [['id 編號', 'int', 4], ['name 品名', 'char[20]', 20], ['zone 據點', 'int', 4], ['weight 重量', 'int', 4], ['size 保存天數', 'int', 4], ['value 售價', 'int', 4]];
    let s = 0; fields.forEach(f => s += f[2]);
    const base = UI.num(1000, 0, 99999), m = UI.num(8, 1, 12), nn = UI.num(7, 1, 12), ii = UI.num(2, 0, 11), jj = UI.num(3, 0, 11), es = UI.num(4, 1, 64);
    const major = UI.select([['row', 'Row-major（以列為主）'], ['col', 'Column-major（以行為主）']], 'row');
    const out = UI.h('div'), grid = UI.h('div');
    const calc = () => {
      const M = +m.value, N = +nn.value, I = Math.min(+ii.value, M - 1), J = Math.min(+jj.value, N - 1), rm = major.value === 'row';
      const r = DS.arrayAddress(+base.value, +es.value, M, N, I, J, rm);
      UI.clear(out).appendChild(UI.h('div', { class: 'result' }, [UI.h('b', {}, 'sales[' + I + '][' + J + '] 的位址 = '), UI.h('span', { class: 'mono' }, r.formula + ' = ' + r.address),
        UI.h('br'), '整個陣列共 ' + M + '×' + N + '×' + es.value + ' = ' + (M * N * es.value) + ' bytes']));
      const g = UI.h('table', { class: 't' }, [UI.h('tr', {}, [UI.h('th', {}, '據點＼日')].concat(Array.from({ length: N }, (_, j) => UI.h('th', {}, '第' + j + '天'))))]);
      for (let i = 0; i < M; i++) {
        const tr = UI.h('tr', {}, [UI.h('th', {}, Store.zoneName(i + 1))]);
        for (let j = 0; j < N; j++) { const o = rm ? i * N + j : j * M + i; tr.appendChild(UI.h('td', { class: (i === I && j === J ? 'hl' : '') }, o)); }
        g.appendChild(tr);
      }
      UI.clear(grid).appendChild(g);
    };
    [base, m, nn, ii, jj, es, major].forEach(x => x.addEventListener('input', calc));
    box.appendChild(UI.h('div', { class: 'row' }, [
      UI.h('div', {}, [UI.h('b', {}, '一筆 Product 記錄的大小'),
        UI.h('table', { class: 't' }, [UI.h('tr', {}, ['欄位', '型態', 'bytes'].map(x => UI.h('th', {}, x)))].concat(fields.map(f => UI.h('tr', {}, f.map(x => UI.h('td', {}, x)))))
          .concat([UI.h('tr', {}, [UI.h('th', { colspan: 2 }, '合計 s'), UI.h('th', {}, s)])])),
        UI.h('div', { class: 'result' }, ['products[' + n + '] 共需 ', UI.h('b', {}, n + ' × ' + s + ' = ' + (n * s) + ' bytes'), UI.h('br'),
          'products[i] 的位址 = α + i × ' + s])]),
      UI.h('div', { class: 'grow' }, [UI.h('b', {}, '二維陣列 sales[據點 m][天 n]（每天的出貨箱數，int）'),
        UI.h('div', { class: 'ctrl' }, [UI.field('起始位址 α', base), UI.field('m', m), UI.field('n', nn), UI.field('元素大小 s', es), UI.field('i', ii), UI.field('j', jj), major]),
        out, UI.h('p', { class: 'note' }, '表格中的數字 = 該元素在記憶體中的順序（offset）。'), grid])
    ]));
    calc();
  }
});

/* ---------------- 2 訂單稀疏矩陣：通路 × 品項 ---------------- */
UI.register({
  id: 'sparse', nav: '訂單矩陣', title: '2. 通路訂單：稀疏矩陣與轉置',
  story: '旅行團、網購、企業禮贈、海外代購等 8 個通路，各自只訂 10 種品項中的少數幾種（訂購 1~5 箱），大部分是 0。用稀疏矩陣的三元組 <列, 行, 值> 只存非零項，省下大量空間；再用轉置，把「通路 × 品項」轉成「品項 × 通路」，倉庫就能依品項一次揀完所有通路的貨（揀貨單）。',
  concepts: ['稀疏矩陣空間', '矩陣轉置演算法', '陣列空間計算'],
  complexity: ['一般轉置 O(cols·terms)', '快速轉置 O(cols+terms)'],
  build(root) {
    this.gridBox = UI.h('div'); this.termBox = UI.h('div'); this.spaceBox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'row' }, [
      UI.h('div', { class: 'card' }, [UI.h('h3', {}, '原始矩陣 A：通路 × 品項（點格子可改箱數）'), this.gridBox,
        UI.h('div', { class: 'legend', style: 'margin-top:6px' }, [1, 2, 3, 4, 5].map(v => UI.h('span', {}, [UI.h('i', { style: 'background:' + this.color(v) }), v + ' 箱'])))]),
      UI.h('div', { class: 'card' }, [UI.h('h3', {}, '三元組表示 a[ ]'), this.termBox]),
      UI.h('div', { class: 'card' }, [UI.h('h3', {}, '空間比較'), this.spaceBox])]));
    this.bBox = UI.h('div'); this.auxBox = UI.h('div'); this.tBox = UI.h('div');
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, '矩陣轉置'),
      UI.h('div', { class: 'ctrl' }, [UI.btn('一般轉置 (Simple)', () => this.run(false)), UI.btn('快速轉置 (Fast)', () => this.run(true)), this.opsBox = UI.h('span', { class: 'note' })])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { class: 'row' }, [UI.h('div', {}, [UI.h('b', {}, '轉置結果 b[ ]'), this.bBox]), this.auxBox, UI.h('div', {}, [UI.h('b', {}, '轉置後：品項 × 通路（揀貨單）'), this.tBox])]));
    this.refresh();
  },
  color(v) { return ['#eef3ee', '#fde9b0', '#f9cf7a', '#f2a65a', '#e86f4f', '#c0392b'][v]; },
  terms() { return DS.denseToTerms(Store.orders); },
  refresh() {
    const d = Store.orders, R = d.length, C = d[0].length;
    const g = UI.h('table', { class: 't' }, [UI.h('tr', {}, [UI.h('th', {}, '通路＼品項')].concat(Array.from({ length: C }, (_, j) => UI.h('th', { title: ShopData.skus[j] }, j + ' ' + ShopData.skus[j].slice(0, 2)))))]);
    for (let i = 0; i < R; i++) {
      const tr = UI.h('tr', {}, [UI.h('th', {}, i + ' ' + ShopData.channels[i])]);
      for (let j = 0; j < C; j++) tr.appendChild(UI.h('td', { style: 'cursor:pointer;background:' + this.color(d[i][j]), on: { click: () => { d[i][j] = (d[i][j] + 1) % 6; Store.changed('orders'); this.refresh(); } } }, d[i][j] || ''));
      g.appendChild(tr);
    }
    UI.clear(this.gridBox).appendChild(g);
    this.drawTerms(-1);
    const t = this.terms().length;
    UI.clear(this.spaceBox).appendChild(UI.h('div', {}, [
      UI.h('div', { class: 'result' }, ['一般二維陣列：', UI.h('br'), R + ' × ' + C + ' × 4 bytes = ', UI.h('b', {}, R * C * 4 + ' bytes')]),
      UI.h('div', { class: 'result' }, ['三元組（含標頭 a[0]）：', UI.h('br'), '(' + t + ' + 1) × 3 × 4 bytes = ', UI.h('b', {}, (t + 1) * 12 + ' bytes')]),
      UI.h('p', { class: 'note' }, '非零項 ' + t + ' 個，佔 ' + Math.round(t / (R * C) * 100) + '%。節省 ' + Math.round((1 - (t + 1) * 12 / (R * C * 4)) * 100) + '% 空間。'),
      UI.h('p', { class: 'note' }, '各通路訂購品項數 / 總箱數（列總和）：'),
      UI.h('div', {}, d.map((row, i) => { let c = 0, s = 0; row.forEach(v => { if (v) { c++; s += v; } }); return UI.h('span', { class: 'pill ' + (s >= 6 ? 'r' : s ? 'o' : 'g') }, ShopData.channels[i] + ' ' + c + '項/' + s + '箱'); }))]));
    UI.clear(this.bBox); UI.clear(this.auxBox); UI.clear(this.tBox);
  },
  drawTerms(scan) {
    const terms = this.terms(), d = Store.orders;
    const t = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['', 'row', 'col', 'value'].map(x => UI.h('th', {}, x))),
      UI.h('tr', {}, [UI.h('th', {}, 'a[0]'), UI.h('td', {}, d.length), UI.h('td', {}, d[0].length), UI.h('td', {}, terms.length)])]);
    terms.forEach((x, i) => t.appendChild(UI.h('tr', { class: i === scan ? 'hl' : '' }, [UI.h('th', {}, 'a[' + (i + 1) + ']'), UI.h('td', {}, x.row), UI.h('td', {}, x.col), UI.h('td', {}, x.value)])));
    UI.clear(this.termBox).appendChild(t);
  },
  run(fast) {
    const d = Store.orders, R = d.length, C = d[0].length, terms = this.terms();
    const r = fast ? DS.fastTransposeSteps(R, C, terms) : DS.simpleTransposeSteps(R, C, terms);
    this.opsBox.textContent = (fast ? '快速轉置' : '一般轉置') + '共 ' + r.ops + ' 次基本操作';
    this.player.load(r.steps, st => {
      this.drawTerms(st.scan);
      const b = st.b;
      const t = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['', 'row', 'col', 'value'].map(x => UI.h('th', {}, x))),
        UI.h('tr', {}, [UI.h('th', {}, 'b[0]'), UI.h('td', {}, C), UI.h('td', {}, R), UI.h('td', {}, terms.length)])]);
      for (let i = 0; i < terms.length; i++) { const x = b[i]; t.appendChild(UI.h('tr', {}, [UI.h('th', {}, 'b[' + (i + 1) + ']')].concat(x ? [x.row, x.col, x.value].map(v => UI.h('td', {}, v)) : [UI.h('td', { colspan: 3, class: 'dim' }, '—')]))); }
      UI.clear(this.bBox).appendChild(t);
      UI.clear(this.auxBox);
      if (st.rowTerms) this.auxBox.appendChild(UI.h('div', {}, [UI.h('b', {}, 'rowTerms[ ]（每行非零項數）'), UI.arrayBoxes(st.rowTerms),
        UI.h('b', {}, 'startingPos[ ]（下一個放置位置）'), UI.arrayBoxes(st.startingPos)]));
      const tt = UI.h('table', { class: 't' }, [UI.h('tr', {}, [UI.h('th', {}, '品項＼通路')].concat(Array.from({ length: R }, (_, j) => UI.h('th', { title: ShopData.channels[j] }, j))))]);
      for (let i = 0; i < C; i++) { const tr = UI.h('tr', {}, [UI.h('th', {}, i + ' ' + ShopData.skus[i])]); for (let j = 0; j < R; j++) { const x = b.find(e => e && e.row === i && e.col === j); tr.appendChild(UI.h('td', { style: 'background:' + this.color(x ? x.value : 0) }, x ? x.value : '')); } tt.appendChild(tr); }
      UI.clear(this.tBox).appendChild(tt);
    }, true);
  }
});

/* ---------------- 3 加工作業：堆疊、遞迴、河內塔 ---------------- */
UI.register({
  id: 'stack', nav: '加工作業', title: '3. 加工作業：烘豆堆疊與河內之塔',
  story: '烘豆機的操作步驟存在堆疊中：新的步驟 push 進去，完成或撤銷時 pop，最後放入的最先處理（LIFO）。碾好的米和烘好的咖啡要從碾米廠的棧板搬到貨車棧板，重的貨箱必須在下面、一次只能搬一箱，就是河內之塔問題，用遞迴求解。',
  concepts: ['堆疊結構', '遞迴演算法', '河內之塔演算法'],
  complexity: ['push / pop O(1)', '河內塔 T(n)=2T(n−1)+1 → O(2ⁿ)'],
  build(root) {
    const ops = ['預熱烘豆機', '投入生豆', '監控一爆', '二爆前出爐', '冷卻', '挑除瑕疵豆', '裝袋封口'];
    this.stack = new DS.Stack(4); this.logs = [];
    const sel = UI.select(ops.map(o => [o, o]), ops[0]);
    this.stackView = UI.h('div', { class: 'stackv' }); this.stackLog = UI.h('div', { class: 'log', style: 'max-height:200px;min-width:320px' });
    const say = m => { this.logs.push(m); this.stackLog.textContent = this.logs.slice(-10).join('\n'); this.drawStack(); };
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '烘豆機操作堆疊'),
      UI.h('div', { class: 'ctrl' }, [UI.field('操作', sel),
        UI.btn('push 加入', () => { this.stack.push(sel.value); say('push(' + sel.value + ')  top=' + this.stack.top); }),
        UI.btn('pop 完成/撤銷', () => { if (this.stack.isEmpty()) return say('堆疊是空的，無法 pop'); say('pop() → ' + this.stack.pop() + '  top=' + this.stack.top); }, 'warn'),
        UI.btn('peek 查看下一步', () => say('peek() → ' + (this.stack.peek() || '（空）')), 'ghost'),
        UI.btn('載入標準流程', () => { this.stack = new DS.Stack(4); ops.slice().reverse().forEach(o => this.stack.push(o)); say('依相反順序 push 7 個步驟，讓「預熱烘豆機」在最上面（top）'); }, 'ghost'),
        UI.btn('自動執行全部', () => { const done = []; while (!this.stack.isEmpty()) done.push(this.stack.pop()); say('依序 pop 執行：' + done.join(' → ')); }, 'ghost')]),
      UI.h('div', { class: 'row' }, [UI.h('div', {}, [UI.h('b', {}, '堆疊（上方為 top）'), this.stackView]), this.stackLog,
        UI.h('p', { class: 'note', style: 'max-width:340px' }, '陣列實作：data[0..top]，push 時 top+1，pop 時 top−1，都是 O(1)。容量用完時把陣列加倍（初始容量 4）。迷宮導航的回溯也用同一個 Stack 類別。')])]));
    this.drawStack();

    /* 河內塔 */
    this.n = UI.select([[3, '3 箱'], [4, '4 箱'], [5, '5 箱'], [6, '6 箱']], 4);
    this.hsvg = UI.s('svg', { width: 760, height: 250 });
    this.calls = UI.h('div', { class: 'stackv', style: 'min-width:230px' });
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, '河內之塔：貨箱在三個棧板之間搬移'),
      UI.h('div', { class: 'ctrl' }, [UI.field('貨箱數 n', this.n), UI.btn('開始模擬', () => this.runHanoi()), this.hInfo = UI.h('span', { class: 'note' })]),
      UI.h('p', { class: 'note' }, '規則：一次只能搬一箱；重的貨箱不能疊在輕的上面。數字越大代表越重。中間的暫存棧板當中繼站。')]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { class: 'split' }, [this.hsvg, UI.h('div', {}, [UI.h('b', {}, '遞迴呼叫堆疊（系統 call stack）'), this.calls])]));
    this.runHanoi(false);
  },
  drawStack() {
    const a = this.stack.toArray();
    UI.clear(this.stackView);
    if (!a.length) this.stackView.appendChild(UI.h('span', { class: 'note' }, '（空堆疊 top = −1）'));
    a.forEach((x, i) => this.stackView.appendChild(UI.h('div', { class: i === a.length - 1 ? 'top' : '' }, '[' + i + '] ' + x + (i === a.length - 1 ? '  ← top' : ''))));
  },
  runHanoi(auto) {
    const n = +this.n.value, names = ['碾米廠棧板', '暫存棧板', '貨車棧板'];
    this.hInfo.textContent = '總移動次數 = 2^' + n + ' − 1 = ' + (Math.pow(2, n) - 1);
    const machines = ['', '掛耳包', '米香', '烘焙豆', '生豆袋', '白米袋', '稻穀袋'];
    this.player.load(DS.hanoiSteps(n, names), st => {
      const svg = UI.clear(this.hsvg);
      for (let p = 0; p < 3; p++) {
        const cx = 130 + p * 250;
        UI.s('rect', { x: cx - 4, y: 40, width: 8, height: 170, fill: '#8b6b4a' }, svg);
        UI.s('rect', { x: cx - 110, y: 210, width: 220, height: 8, fill: '#8b6b4a' }, svg);
        UI.s('text', { x: cx, y: 238, 'text-anchor': 'middle', 'font-size': 14, text: names[p] + (st.move && st.move.to === p ? ' ⬅' : '') }, svg);
        st.pegs[p].forEach((d, k) => {
          const w = 40 + d * 26, y = 210 - (k + 1) * 24, moved = st.move && st.move.disk === d && st.move.to === p;
          UI.s('rect', { x: cx - w / 2, y: y, width: w, height: 22, rx: 5, fill: moved ? '#e08a1e' : 'hsl(' + (150 - d * 20) + ',50%,' + (40 - d * 2) + '%)', stroke: '#1f2933' }, svg);
          UI.s('text', { x: cx, y: y + 15, 'text-anchor': 'middle', 'font-size': 11, fill: '#fff', text: d + ' ' + (machines[d] || '貨箱' + d) }, svg);
        });
      }
      UI.clear(this.calls);
      st.calls.forEach((c, i) => this.calls.appendChild(UI.h('div', { class: i === st.calls.length - 1 ? 'top' : '' }, c)));
      if (!st.calls.length) this.calls.appendChild(UI.h('span', { class: 'note' }, '（無遞迴呼叫）'));
    }, auto !== false);
  }
});

/* =========================================================
 * pages2.js — 倉庫揀貨（迷宮）、據點管理樹、商品查詢 BST、生產排程
 * ========================================================= */

/* ---------------- 4 倉庫揀貨：老鼠走迷宮 ---------------- */
UI.register({
  id: 'maze', nav: '倉庫揀貨', title: '4. 倉庫揀貨機器人：老鼠走迷宮',
  story: '地震讓富里冷藏倉的貨架和棧板倒塌（深色格子）。揀貨機器人要從入口（左上）走到出貨口（右下）。用「老鼠走迷宮」的堆疊回溯法找出一條可行路徑，再用 BFS（佇列）找出最短路徑做比較。點格子可以新增/移除障礙。',
  concepts: ['老鼠走迷宮', '堆疊結構（回溯）', '佇列（BFS）', '陣列空間表示法（二維 mark 陣列）'],
  complexity: ['堆疊回溯 O(m·n)', 'BFS 最短路徑 O(m·n)'],
  build(root) {
    this.dirs = UI.select([[8, '8 個方向（課本版）'], ['safe', '8 個方向（不可切角）'], [4, '4 個方向']], 8);
    this.grid = UI.h('div', { class: 'cells' }); this.side = UI.h('div', { style: 'min-width:260px' });
    const card = UI.h('div', { class: 'card' }, [
      UI.h('div', { class: 'ctrl' }, [UI.field('移動方向', this.dirs), UI.btn('堆疊回溯 (DFS)', () => this.run('stack')), UI.btn('BFS 最短路徑', () => this.run('bfs')),
        UI.btn('重設地圖', () => { Store.maze = ShopData.mazeMap.map(r => r.split('').map(Number)); Store.changed('maze'); this.refresh(); }, 'ghost'),
        UI.h('span', { class: 'legend' }, [['#2f7d4f', '起點'], ['#2b6cb0', '終點'], ['#6b4f3a', '障礙'], ['#c7ddf5', '已探索'], ['#ffd34d', '路徑'], ['#d64541', '目前位置']].map(x => UI.h('span', {}, [UI.h('i', { style: 'background:' + x[0] }), x[1]])))])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { class: 'row' }, [this.grid, this.side]));
    this.results = UI.h('div'); card.appendChild(this.results);
    this.refresh();
  },
  start: [0, 0],
  end() { return [Store.maze.length - 1, Store.maze[0].length - 1]; },
  refresh() { this.draw({}); UI.clear(this.side); UI.clear(this.results); },
  draw(st) {
    const m = Store.maze, g = UI.clear(this.grid), E = this.end();
    g.style.gridTemplateColumns = 'repeat(' + m[0].length + ', 30px)';
    const onPath = {}; (st.path || st.stack || []).forEach(p => onPath[p[0] + ',' + p[1]] = 1);
    for (let r = 0; r < m.length; r++) for (let c = 0; c < m[0].length; c++) {
      let cls = m[r][c] ? 'wall' : 'free', txt = '';
      if (st.visited && st.visited[r][c]) cls = 'visited';
      if (onPath[r + ',' + c]) cls = 'path';
      if (st.cur && st.cur[0] === r && st.cur[1] === c) cls = st.back ? 'back' : 'cur';
      if (r === 0 && c === 0) { cls = 'start'; txt = '起'; }
      if (r === E[0] && c === E[1]) { cls = 'end'; txt = '終'; }
      g.appendChild(UI.h('div', { class: 'cell ' + cls, title: '(' + r + ',' + c + ')', on: { click: () => {
        if ((r === 0 && c === 0) || (r === E[0] && c === E[1])) return;
        m[r][c] = m[r][c] ? 0 : 1; Store.changed('maze'); this.refresh(); } } }, txt));
    }
  },
  run(kind) {
    const dirs = this.dirs.value === 'safe' ? 'safe' : +this.dirs.value, E = this.end();
    const a = DS.mazeStackSteps(Store.maze, this.start, E, dirs), b = DS.mazeBFS(Store.maze, this.start, E, dirs);
    const r = kind === 'stack' ? a : b;
    const cnt = v => { let k = 0; v.forEach(row => row.forEach(x => k += x ? 1 : 0)); return k; };
    UI.clear(this.results).appendChild(UI.h('div', { class: a.found ? 'result' : 'result bad' }, a.found
      ? ['堆疊回溯找到的路徑：', UI.h('b', {}, (a.path.length - 1) + ' 步'), '（探索 ' + cnt(a.steps[a.steps.length - 1].visited) + ' 格）；BFS 最短路徑：', UI.h('b', {}, (b.path.length - 1) + ' 步'),
        '。堆疊法找到的是「一條」可行路徑，不保證最短；BFS 一層一層往外擴張，第一次碰到終點就是最短。']
      : ['終點無法到達，請移除部分障礙。']));
    this.player.load(r.steps, st => {
      this.draw(st);
      const side = UI.clear(this.side);
      if (kind === 'stack') {
        const s = st.stack || [];
        side.appendChild(UI.h('b', {}, '堆疊內容（共 ' + s.length + ' 格，顯示最上面 12 格）'));
        side.appendChild(UI.h('div', { class: 'stackv' }, s.slice(-12).map((p, i, arr) => UI.h('div', { class: i === arr.length - 1 ? 'top' : '' }, '(' + p[0] + ', ' + p[1] + ')'))));
      } else {
        side.appendChild(UI.h('b', {}, '佇列內容（front → rear）'));
        side.appendChild(UI.h('div', { class: 'arr' }, (st.queue || []).slice(0, 18).map(p => UI.h('div', { class: 'box' }, UI.h('div', { class: 'v' }, p[0] + ',' + p[1])))));
      }
    }, true);
  }
});

/* ---------------- 5 據點管理樹 ---------------- */
UI.register({
  id: 'tree', nav: '據點管理樹', title: '5. 公司據點管理樹（二元樹）',
  story: '公司分成「加工銷售」和「產地」兩個事業部，產地再分咖啡茶線、稻米線，最下層的葉節點是實際據點，數字是月產值（萬元）；內部節點的值是子樹產值總和（後序走訪計算）。可以走訪、判斷樹的型態、找出產值最高與最低的據點，也能用兩種走訪序列重建唯一的二元樹。',
  concepts: ['樹資料結構', 'Preorder / Inorder / Postorder / Level order', '完滿及完全二元樹', '最小及最大元素', 'Inorder＋另一序列建立唯一二元樹', '前序中序後序算式表示式'],
  complexity: ['走訪 O(n)', '最大/最小 O(n)', '重建 O(n²)', '中序轉後序 O(n)'],
  build(root) {
    this.svg = UI.s('svg', { width: 800, height: 300 });
    this.out = UI.h('div', { class: 'arr' }); this.props = UI.h('div', { class: 'props' });
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, '據點樹走訪'),
      UI.h('div', { class: 'ctrl' }, [['pre', 'Preorder 前序'], ['in', 'Inorder 中序'], ['post', 'Postorder 後序'], ['level', 'Level order 層序']].map(x => UI.btn(x[1], () => this.traverse(x[0])))
        .concat([UI.btn('找產值最高/最低據點', () => this.minmax(), 'warn')]))]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(this.props);
    card.appendChild(UI.h('div', { class: 'viz' }, this.svg));
    card.appendChild(UI.h('div', { class: 'outrow' }, [UI.h('b', {}, '走訪輸出：'), this.out]));

    /* 編輯據點樹 */
    this.parentSel = UI.h('select'); this.side = UI.select([['L', '左子節點'], ['R', '右子節點']], 'L');
    this.newName = UI.h('input', { value: '光復碾米廠', size: 8 }); this.newVal = UI.num(42, 0, 999);
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '編輯據點結構（觀察完滿/完全二元樹的變化）'),
      UI.h('div', { class: 'ctrl' }, [UI.field('在', this.parentSel), UI.field('新增', this.side), UI.field('名稱', this.newName), UI.field('月產值(萬)', this.newVal),
        UI.btn('新增據點', () => this.addNode()), UI.btn('刪除所選節點（含子樹）', () => this.delNode(), 'danger'),
        UI.btn('重設', () => { Store.zoneTree = ShopData.defaultZoneTree(); DS.assignIds(Store.zoneTree); DS.sumUp(Store.zoneTree); Store.changed('tree'); this.refresh(); }, 'ghost')])]));

    /* 重建唯一二元樹 */
    this.inIn = UI.h('input', { size: 60 }); this.otherIn = UI.h('input', { size: 60 });
    this.kind = UI.select([['pre', 'Preorder'], ['post', 'Postorder'], ['level', 'Level order']], 'pre');
    this.rsvg = UI.s('svg', { width: 600, height: 200 }); this.rmsg = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '用 Inorder ＋ 另一種走訪序列，重建唯一的二元樹'),
      UI.h('p', { class: 'note' }, '只有前序＋後序無法唯一決定一棵二元樹，必須有中序來切分左右子樹。用空白或逗號分隔節點。'),
      UI.h('div', { class: 'ctrl' }, [UI.field('Inorder', this.inIn)]),
      UI.h('div', { class: 'ctrl' }, [this.kind, this.otherIn, UI.btn('重建', () => this.rebuild()), UI.btn('帶入目前據點樹的序列', () => this.fillSeq(), 'ghost'),
        UI.btn('範例 A~I', () => { this.inIn.value = 'D B E A F C G H I'; this.kind.value = 'pre'; this.otherIn.value = 'A B D E C F G H I'; this.rebuild(); }, 'ghost')]),
      this.rmsg, this.rsvg]));

    /* 算式表示式 */
    this.expr = UI.h('input', { value: '(米價+咖啡價)*箱數-運費/車次', size: 34 });
    this.esvg = UI.s('svg', { width: 500, height: 220 }); this.ebox = UI.h('div');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '算式表示式：利潤計算式 → 運算式樹 → 前序/中序/後序'),
      UI.h('div', { class: 'ctrl' }, [UI.field('中序算式', this.expr), UI.btn('轉換', () => this.runExpr())]),
      UI.h('div', { class: 'row' }, [this.ebox, this.esvg])]));
    this.refresh(); this.fillSeq(); this.rebuild(); this.runExpr();
  },
  label(n) { return [n.label, n.value !== null && n.value !== undefined ? n.value + ' 萬' : '']; },
  refresh(hl) {
    const t = Store.zoneTree; DS.sumUp(t);
    hl = hl || {};
    UI.drawTree(this.svg, t, { label: n => this.label(n), nodeW: 78, gapX: 86, cls: n => hl[n.id] || '' });
    const h = DS.height(t), n = DS.countNodes(t), mm = DS.minMaxLeaf(t);
    const yes = (b, s) => UI.h('span', { class: 'pill ' + (b ? 'g' : 'r') }, (b ? '✔ ' : '✘ ') + s);
    UI.clear(this.props).appendChild(UI.h('div', { class: 'stats-row' }, [['節點數 n', n], ['葉節點', DS.countLeaves(t)], ['高度 k', h], ['最多節點 2^k−1', Math.pow(2, h) - 1], ['總月產值', (t && t.value) + ' 萬']]
      .map(r => UI.h('div', { class: 'mini' }, [UI.h('b', {}, r[1]), UI.h('span', {}, r[0])]))
      .concat([UI.h('div', { class: 'checks' }, [yes(DS.isFull(t), '完滿（每節點 0 或 2 子）'), yes(DS.isComplete(t), '完全二元樹'), yes(DS.isPerfect(t), '滿二元樹 n=2^k−1')])])
      .concat(mm ? [UI.h('div', { class: 'mini wide' }, [UI.h('b', {}, '▲ ' + mm.max.label + ' ' + mm.max.value + '　▼ ' + mm.min.label + ' ' + mm.min.value), UI.h('span', {}, '產值最高 / 最低（萬元）')])] : [])));
    const keep = this.parentSel.value;
    UI.clear(this.parentSel);
    DS.preorder(t, []).forEach(x => this.parentSel.appendChild(UI.h('option', { value: x.id }, x.label)));
    if (keep) this.parentSel.value = keep;
  },
  traverse(kind) {
    const t = Store.zoneTree, seq = kind === 'pre' ? DS.preorder(t, []) : kind === 'in' ? DS.inorder(t, []) : kind === 'post' ? DS.postorder(t, []) : DS.levelorder(t);
    const names = { pre: '前序：根 → 左 → 右', in: '中序：左 → 根 → 右', post: '後序：左 → 右 → 根', level: '層序：用佇列一層一層由左到右' };
    const steps = seq.map((x, i) => ({ i: i, msg: names[kind] + '｜拜訪 ' + x.label }));
    this.player.load(steps, st => {
      const hl = {}; for (let k = 0; k <= st.i; k++) hl[seq[k].id] = 'ok'; hl[seq[st.i].id] = 'cur';
      this.refresh(hl);
      UI.clear(this.out); seq.slice(0, st.i + 1).forEach(x => this.out.appendChild(UI.h('span', { class: 'pill g' }, x.label)));
    }, true);
  },
  minmax() {
    const mm = DS.minMaxLeaf(Store.zoneTree); if (!mm) return;
    const leaves = DS.inorder(Store.zoneTree, []).filter(x => !x.left && !x.right);
    let curMin = null, curMax = null;
    const steps = leaves.map(x => {
      if (!curMin || x.value < curMin.value) curMin = x; if (!curMax || x.value > curMax.value) curMax = x;
      return { node: x, min: curMin, max: curMax, msg: '遞迴到葉節點 ' + x.label + '(' + x.value + ')；目前最少 ' + curMin.label + '、最多 ' + curMax.label };
    });
    this.player.load(steps, st => {
      const hl = {}; hl[st.node.id] = 'hl'; hl[st.min.id] = 'blue'; hl[st.max.id] = 'bad';
      this.refresh(hl);
    }, true);
  },
  find(id) { return DS.preorder(Store.zoneTree, []).find(x => String(x.id) === String(id)); },
  addNode() {
    const p = this.find(this.parentSel.value); if (!p) return;
    const k = this.side.value === 'L' ? 'left' : 'right';
    if (p[k]) return UI.toast('「' + p.label + '」的' + (k === 'left' ? '左' : '右') + '子節點已經存在');
    p[k] = { label: this.newName.value || '新據點', value: +this.newVal.value, left: null, right: null }; DS.assignIds(Store.zoneTree);
    Store.changed('tree'); this.refresh();
  },
  delNode() {
    const t = Store.zoneTree, target = this.find(this.parentSel.value);
    if (target === t) return UI.toast('不能刪除根節點');
    DS.preorder(t, []).forEach(x => { if (x.left === target) x.left = null; if (x.right === target) x.right = null; });
    Store.changed('tree'); this.refresh();
  },
  fillSeq() {
    const t = Store.zoneTree, k = this.kind.value;
    const lb = x => (window.I18N ? I18N.t(x.label) : x.label);   // 切換語言時，節點名稱也要翻譯
    const sep = window.I18N && I18N.lang !== 'zh' ? ', ' : ' ';     // 英文名稱含空白，改用逗號分隔
    this.inIn.value = DS.inorder(t, []).map(lb).join(sep);
    this.otherIn.value = (k === 'pre' ? DS.preorder(t, []) : k === 'post' ? DS.postorder(t, []) : DS.levelorder(t)).map(lb).join(sep);
  },
  rebuild() {
    const sp = s => (/[,，]/.test(s) ? s.split(/\s*[,，]\s*/) : s.split(/\s+/)).map(x => x.trim()).filter(x => x);  // 有逗號就用逗號分隔，否則用空白
    try {
      const ino = sp(this.inIn.value), o = sp(this.otherIn.value), k = this.kind.value;
      const t = k === 'pre' ? DS.buildInPre(ino, o) : k === 'post' ? DS.buildInPost(ino, o) : DS.buildInLevel(ino, o);
      UI.drawTree(this.rsvg, t, { nodeW: 78, gapX: 84, label: n => [n.label] });
      UI.clear(this.rmsg).appendChild(UI.h('div', { class: 'result' }, '重建成功！驗證 Postorder：' + DS.postorder(t, []).map(x => x.label).join(' ')));
    } catch (e) { UI.clear(this.rmsg).appendChild(UI.h('div', { class: 'result bad' }, '錯誤：' + e.message)); UI.clear(this.rsvg); }
  },
  runExpr() {
    try {
      const r = DS.infixToPostfixSteps(this.expr.value), t = DS.postfixToTree(r.postfix);
      const tb = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['讀到', '運算子堆疊', '輸出（後序）'].map(x => UI.h('th', {}, x)))]
        .concat(r.steps.map(s => UI.h('tr', {}, [s.token, s.stack.join(' '), s.out.join(' ')].map(x => UI.h('td', { style: 'text-align:left' }, x))))));
      const pre = DS.preorder(t, []).map(x => x.label).join(' '), ino = DS.inorder(t, []).map(x => x.label).join(' '), post = DS.postorder(t, []).map(x => x.label).join(' ');
      UI.clear(this.ebox).appendChild(UI.h('div', {}, [UI.h('div', { class: 'result' }, [UI.h('b', {}, '前序（prefix）：'), pre, UI.h('br'), UI.h('b', {}, '中序（infix）：'), ino, UI.h('br'), UI.h('b', {}, '後序（postfix）：'), post]),
        UI.h('p', { class: 'note' }, '用堆疊把中序轉成後序（運算子優先權：* / 高於 + −），再用堆疊把後序建成運算式樹。'), tb]));
      UI.drawTree(this.esvg, t, { nodeW: 50, gapX: 56, label: n => [n.label], cls: n => (n.left ? 'hl' : '') });
    } catch (e) { UI.clear(this.ebox).appendChild(UI.h('div', { class: 'result bad' }, '算式錯誤：' + e.message)); }
  }
});

/* ---------------- 6 商品查詢：二元搜尋樹 ---------------- */
UI.register({
  id: 'bst', nav: '商品查詢 BST', title: '6. 商品查詢：二元搜尋樹',
  story: '門市店員常被問「這批咖啡豆還有沒有貨？」。把每一批商品依「編號」放進二元搜尋樹：左子樹的編號都比較小、右子樹都比較大。查詢時每次往左或往右，就能排除一半的資料，比逐筆找快很多；中序走訪會得到依編號排好的清單。新增、刪除會同步到商品陣列。',
  concepts: ['二元搜尋樹', 'Inorder 走訪 = 排序結果'],
  complexity: ['搜尋/插入/刪除 平均 O(log n)、最差 O(n)'],
  build(root) {
    this.key = UI.num(65, 1, 999);
    this.svg = UI.s('svg', { width: 800, height: 300 }); this.info = UI.h('div'); this.ino = UI.h('div', { class: 'arr' });
    const card = UI.h('div', { class: 'card' }, [UI.h('div', { class: 'ctrl' }, [UI.field('商品編號', this.key),
      UI.btn('搜尋', () => this.op('search')), UI.btn('插入（進一批貨）', () => this.op('insert')), UI.btn('刪除', () => this.op('remove'), 'danger'),
      UI.btn('依原陣列順序逐筆建樹', () => this.animateBuild(), 'ghost'), UI.btn('依編號由小到大插入（退化展示）', () => this.animateBuild(true), 'ghost')])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { style: 'overflow-x:auto' }, this.svg));
    card.appendChild(this.info);
    card.appendChild(UI.h('b', {}, 'Inorder 走訪（依編號由小到大）：')); card.appendChild(this.ino);
    this.refresh();
  },
  buildTree(list) { const t = new DS.BST(); (list || Store.products).forEach(p => t.insert(p.id, p)); return t; },
  lbl(n) { return [String(n.key), n.data ? n.data.name : '']; },
  refresh(hl) {
    this.tree = this.buildTree();
    this.draw(this.tree.root, hl || {});
    const h = DS.height(this.tree.root), n = DS.countNodes(this.tree.root);
    UI.clear(this.info).appendChild(UI.h('p', { class: 'note' }, '共 ' + n + ' 筆，樹高 ' + h + '。最壞情況搜尋需比較 ' + h + ' 次；若用陣列逐筆找，最壞需比較 ' + n + ' 次。'));
    UI.clear(this.ino); DS.inorder(this.tree.root, []).forEach(x => this.ino.appendChild(UI.h('span', { class: 'pill g' }, x.key + ' ' + x.data.name)));
  },
  draw(root, hl) { UI.drawTree(this.svg, root, { label: n => this.lbl(n), nodeW: 66, gapX: 70, cls: n => hl[n.id] || '' }); },
  op(kind) {
    const raw = String(this.key.value).trim(), key = +raw;
    if (raw === '' || !Number.isInteger(key) || key < 1 || key > 999) { UI.toast('請輸入 1～999 的整數商品編號', 'bad'); this.key.focus(); return; }
    const t = this.buildTree();
    let r, msg;
    if (kind === 'search') { r = t.search(key); msg = r.found ? '找到商品 ' + key + '：' + r.found.data.name + '（' + Store.zoneName(r.found.data.zone) + '，' + r.found.data.weight + 'kg）' : '找不到商品 ' + key; }
    if (kind === 'insert') {
      if (Store.products.some(p => p.id === key)) { r = t.search(key); msg = '編號 ' + key + ' 已存在，不可重複插入'; }
      else {
        const kinds = ['白米', '咖啡生豆', '稻穀', '米香禮盒', '蜜香紅茶', '烘焙豆', '掛耳包'], zid = [1, 2, 3, 5, 6, 7, 8][key % 7];
        const p = { id: key, name: kinds[key % 7] + '#' + key, zone: zid, weight: 10 * (1 + key % 6), size: 30 + (key * 13) % 330, value: 1000 + (key * 37) % 5000 };
        r = t.insert(key, p); Store.products.push(p); Store.changed('products'); msg = '插入商品 ' + key + '（' + p.name + '）';
      }
    }
    if (kind === 'remove') {
      r = t.remove(key);
      if (r.removed) { const i = Store.products.findIndex(p => p.id === key); Store.products.splice(i, 1); Store.changed('products'); msg = '刪除商品 ' + key + '：' + r.how; }
      else msg = '找不到商品 ' + key + '，無法刪除';
    }
    const path = r.path || [];
    const steps = path.map((n, i) => ({ i: i, msg: '比較 ' + key + ' 與 ' + n.key + '：' + (key === n.key ? '相等' : key < n.key ? '較小 → 往左' : '較大 → 往右') }));
    steps.push({ i: path.length, done: true, msg: msg + '（共比較 ' + path.length + ' 次）' });
    this.player.load(steps, st => {
      const hl = {};
      for (let k = 0; k < Math.min(st.i + 1, path.length); k++) hl[path[k].id] = 'hl';
      if (!st.done && path[st.i]) hl[path[st.i].id] = 'cur';
      if (st.done) {
        this.refresh();
        const tree = this.tree, f = tree.search(key);
        const hl2 = {}; f.path.forEach(n => hl2[n.id] = 'hl'); if (f.found) hl2[f.found.id] = 'ok';
        this.draw(tree.root, hl2);
      } else this.draw(t.root, hl);
    }, true);
  },
  animateBuild(sorted) {
    /* sorted = true：依編號由小到大插入，每個新節點都接在最右邊，BST 退化成一條鏈，搜尋變成 O(n) */
    const list = sorted ? DS.insertionSortSteps(Store.products, 'id', true).sorted : Store.products, t = new DS.BST(), steps = [];
    list.forEach(p => { const r = t.insert(p.id, p); steps.push({ root: DS.clone(t.root), key: p.id, msg: '插入 ' + p.id + '（' + p.name + '），經過 ' + r.path.length + ' 個節點' }); });
    const h = DS.height(t.root);
    steps.push({ root: DS.clone(t.root), msg: sorted
      ? '退化成一條鏈：' + list.length + ' 筆資料，樹高 ' + h + '，搜尋最壞要比較 ' + h + ' 次 = O(n)。所以實務上會用 AVL / 紅黑樹等平衡樹，讓樹高維持 O(log n)。'
      : '建樹完成：' + list.length + ' 筆資料，樹高 ' + h + '。' });
    this.player.load(steps, st => this.draw(st.root, {}), true);
  }
});

/* ---------------- 7 生產排程：Heap 與 Leftist Tree ---------------- */
UI.register({
  id: 'schedule', nav: '生產排程', title: '7. 生產排程：優先佇列（Min Heap 與 Leftist Tree）',
  story: '中秋節前訂單暴增，收割、碾米、烘豆、包裝同時要做，每項工作有優先度（數字越小越緊急）。用最小堆積（Min Heap）每次取出最緊急的工作派出去。門市包裝組人手不足、工作要併入產地加工組統一派工時，兩個優先佇列需要「合併」：Heap 合併要重建 O(n)，左傾樹（Leftist Tree）只要 O(log n)。',
  concepts: ['Heap 優先佇列', 'Leftist Tree', '排程問題', 'ADT Job'],
  complexity: ['Heap insert / deleteMin O(log n)', 'Heap 合併 O(n)', 'Leftist merge O(log n)'],
  build(root) {
    this.jobBox = UI.h('div');
    const jn = UI.h('input', { value: '冷萃包試做', size: 7 }), jm = UI.h('input', { value: '冷萃機', size: 6 }), jp = UI.num(7, 1, 99),
      jz = UI.select(Store.zones.map(z => [z.id, z.name]), 7), team = UI.select([['N', '產地加工組'], ['S', '門市包裝組']], 'S');
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, '待辦工作'),
      UI.h('div', { class: 'ctrl' }, [UI.field('工作', jn), UI.field('設備', jm), UI.field('據點', jz), UI.field('優先度', jp), team,
        UI.btn('新增工作', () => { (team.value === 'N' ? Store.jobsNorth : Store.jobsSouth).push({ name: jn.value, machine: jm.value, zone: +jz.value, priority: +jp.value }); Store.changed('jobs'); this.refresh(); })]),
      this.jobBox]));

    this.hsvg = UI.s('svg', { width: 700, height: 260 }); this.harr = UI.h('div'); this.hout = UI.h('div');
    const card = UI.h('div', { class: 'card' }, [UI.h('h3', {}, 'Min Heap（全部工作）'),
      UI.h('div', { class: 'ctrl' }, [UI.btn('逐筆插入建堆', () => this.heapBuild()), UI.btn('取出最緊急 deleteMin', () => this.heapPop(), 'warn'), UI.btn('依序派完全部工作', () => this.heapAll(), 'ghost')])]);
    root.appendChild(card);
    this.player = new Player(card);
    card.appendChild(UI.h('div', { class: 'split' }, [this.hsvg, UI.h('div', { class: 'grow' }, [UI.h('b', {}, '陣列表示（索引從 1 開始，parent = i/2，child = 2i, 2i+1）'), this.harr, UI.h('b', {}, '派工順序'), this.hout])]));

    this.lsN = UI.s('svg', { width: 420, height: 230 }); this.lsS = UI.s('svg', { width: 420, height: 230 }); this.lsM = UI.s('svg', { width: 800, height: 280 }); this.lsLog = UI.h('div', { class: 'log', style: 'max-height:220px' });
    root.appendChild(UI.h('div', { class: 'card' }, [UI.h('h3', {}, 'Leftist Tree：兩組工作合併（節點右上紫色數字 = shortest 值 s）'),
      UI.h('div', { class: 'ctrl' }, [UI.btn('包裝組人手不足 → 併入加工組', () => this.merge()), UI.btn('合併後 deleteMin', () => this.lsPop(), 'warn'), UI.btn('重新建立兩棵樹', () => this.refreshLeftist(), 'ghost')]),
      UI.h('div', { class: 'row' }, [UI.h('div', {}, [UI.h('b', {}, '產地加工組'), this.lsN]), UI.h('div', {}, [UI.h('b', {}, '門市包裝組'), this.lsS])]),
      UI.h('b', {}, '合併結果'), UI.h('div', { style: 'overflow-x:auto' }, this.lsM), this.lsLog]));
    this.refresh();
  },
  allJobs() { return Store.jobsNorth.map(j => Object.assign({ team: '加工' }, j)).concat(Store.jobsSouth.map(j => Object.assign({ team: '包裝' }, j))); },
  refresh() {
    const t = UI.h('table', { class: 't' }, [UI.h('tr', {}, ['組別', '工作', '設備', '據點', '優先度'].map(x => UI.h('th', {}, x)))]);
    this.allJobs().forEach(j => t.appendChild(UI.h('tr', {}, [j.team, j.name, j.machine, Store.zoneName(j.zone), j.priority].map(x => UI.h('td', {}, x)))));
    UI.clear(this.jobBox).appendChild(t);
    this.heap = new DS.MinHeap(); this.allJobs().forEach(j => this.heap.insert(j, 'priority'));
    this.done = []; this.drawHeap(this.heap.items(), []);
    this.refreshLeftist();
  },
  refreshLeftist() {
    this.rootN = null; this.rootS = null; this.merged = null;
    Store.jobsNorth.forEach(j => this.rootN = DS.leftistInsert(this.rootN, j));
    Store.jobsSouth.forEach(j => this.rootS = DS.leftistInsert(this.rootS, j));
    this.drawLs(this.lsN, this.rootN); this.drawLs(this.lsS, this.rootS); UI.clear(this.lsM); this.lsLog.textContent = '按「合併」觀察 Leftist Tree 的合併過程';
  },
  heapToTree(arr) {
    const nodes = arr.map((x, i) => ({ label: x.name, value: x.priority, idx: i + 1, left: null, right: null, id: 'h' + i }));
    nodes.forEach((n, i) => { n.left = nodes[2 * i + 1] || null; n.right = nodes[2 * i + 2] || null; });
    return nodes[0] || null;
  },
  drawHeap(items, hl) {
    UI.drawTree(this.hsvg, this.heapToTree(items), { nodeW: 70, gapX: 76, minW: 600, label: n => [n.label, 'p=' + n.value], cls: n => hl.indexOf(n.idx) >= 0 ? 'hl' : '', badge: n => '[' + n.idx + ']' });
    UI.clear(this.harr).appendChild(UI.arrayBoxes(items.map(x => x.name + ' ' + x.priority), { base: 1, hl: hl.map(i => i - 1) }));
    UI.clear(this.hout); this.done.forEach((j, i) => this.hout.appendChild(UI.h('span', { class: 'pill o' }, (i + 1) + '. ' + j.name + '(' + j.priority + ')')));
  },
  heapBuild() {
    const h = new DS.MinHeap(), log = []; this.done = [];
    this.allJobs().forEach(j => h.insert(j, 'priority', log));
    this.heap = h;
    this.player.load(log, st => this.drawHeap(st.heap, st.hl), true);
  },
  heapPop() {
    if (!this.heap.size()) return UI.toast('所有工作都已派出，請按「逐筆插入建堆」重來');
    const log = [], j = this.heap.deleteMin('priority', log); this.done.push(j);
    log.push({ heap: this.heap.items(), hl: [], msg: '派出工作：' + j.name + '（' + j.machine + '，' + Store.zoneName(j.zone) + '，優先度 ' + j.priority + '）' });
    this.player.load(log, st => this.drawHeap(st.heap, st.hl), true);
  },
  heapAll() {
    const log = [];
    while (this.heap.size()) { const j = this.heap.deleteMin('priority', log); this.done.push(j); log.push({ heap: this.heap.items(), hl: [], msg: '派出 ' + j.name + '（優先度 ' + j.priority + '）' }); }
    this.player.load(log, st => this.drawHeap(st.heap, st.hl), true);
  },
  drawLs(svg, root) { UI.drawTree(svg, root, { nodeW: 66, gapX: 70, minW: 300, label: n => [n.item.name, 'p=' + n.item.priority], badge: n => 's=' + n.s }); },
  merge() {
    if (!this.rootS) return UI.toast('請先按「重新建立兩棵樹」');
    const log = [];
    this.merged = DS.leftistMerge(this.rootN, this.rootS, log); this.rootN = null; this.rootS = null;
    this.drawLs(this.lsM, this.merged); UI.clear(this.lsN); UI.clear(this.lsS);
    this.lsLog.textContent = log.map((x, i) => (i + 1) + '. ' + x).join('\n') + '\n→ 合併完成，只沿著最右路徑走，O(log n)';
  },
  lsPop() {
    if (!this.merged) return UI.toast('請先合併');
    const log = [], r = DS.leftistDeleteMin(this.merged, log); this.merged = r.root;
    this.drawLs(this.lsM, this.merged);
    this.lsLog.textContent = '取出根 ' + r.min.name + '(' + r.min.priority + ')，再把左右子樹合併：\n' + log.join('\n');
  }
});

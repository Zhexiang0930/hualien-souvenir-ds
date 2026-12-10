/* =========================================================
 * core.js — 共用 GUI 元件：資料中心 Store、DOM/SVG 工具、
 *           逐步播放器 Player、二元樹繪圖、分頁註冊
 * ========================================================= */

/* ---------- 資料中心：所有分頁共用、修改後通知其他分頁 ---------- */
const Store = {
  zones: DS.clone(ShopData.zones),
  roads: DS.clone(ShopData.roads).map(r => Object.assign(r, { closed: false })),
  products: DS.clone(ShopData.products),
  jobsNorth: DS.clone(ShopData.jobsNorth),
  jobsSouth: DS.clone(ShopData.jobsSouth),
  orders: (function () {
    const d = [];
    for (let i = 0; i < ShopData.orderRows; i++) { d.push([]); for (let j = 0; j < ShopData.orderCols; j++) d[i].push(0); }
    ShopData.orderTerms.forEach(t => { d[t[0]][t[1]] = t[2]; });
    return d;
  })(),
  maze: ShopData.mazeMap.map(r => r.split('').map(Number)),
  zoneTree: (function () { const t = ShopData.defaultZoneTree(); DS.assignIds(t); DS.sumUp(t); return t; })(),
  listeners: [],
  onChange(fn) { this.listeners.push(fn); },
  changed(what) { this.save(); this.listeners.forEach(fn => fn(what)); UI.refreshHeader(); },
  /* ---- 資料保存：自動存到瀏覽器 localStorage，可匯出/匯入 JSON ---- */
  KEYS: ['products', 'roads', 'jobsNorth', 'jobsSouth', 'orders', 'maze', 'zoneTree'],
  snapshot() { const o = { version: 1 }; this.KEYS.forEach(k => o[k] = this[k]); return o; },
  apply(o) {
    if (!o || !o.products || !o.roads) throw new Error('檔案格式不正確');
    this.KEYS.forEach(k => { if (o[k] !== undefined) this[k] = DS.clone(o[k]); });
    DS.assignIds(this.zoneTree); DS.sumUp(this.zoneTree);
  },
  save() { try { localStorage.setItem('souvenirData', JSON.stringify(this.snapshot())); } catch (e) { /* 檔案模式下可能無法存 */ } },
  load() { try { const t = localStorage.getItem('souvenirData'); if (t) { this.apply(JSON.parse(t)); return true; } } catch (e) { } return false; },
  zoneName(id) { const z = this.zones.find(z => z.id === id); return z ? z.name : '?'; }
};

const UI = {
  pages: [],
  register(p) { this.pages.push(p); },

  /* DOM 建立工具：UI.h('div', {class:'x'}, [子節點或文字]) */
  h(tag, attrs, kids) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
      else if (k === 'html') e.innerHTML = attrs.html;
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    }
    (Array.isArray(kids) ? kids : (kids === undefined ? [] : [kids])).forEach(c => {
      if (c === null || c === undefined) return;
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return e;
  },
  s(tag, attrs, parent) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in (attrs || {})) if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  },
  btn(text, fn, cls) { return UI.h('button', { class: 'btn ' + (cls || ''), on: { click: fn } }, text); },
  field(label, input) { return UI.h('span', {}, [UI.h('label', {}, label + ' '), input]); },
  num(v, min, max) { return UI.h('input', { type: 'number', value: v, min: min, max: max }); },
  select(opts, val) {
    const s = UI.h('select');
    opts.forEach(o => { const op = UI.h('option', { value: o[0] }, o[1]); if (String(o[0]) === String(val)) op.selected = true; s.appendChild(op); });
    return s;
  },
  clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; },
  money(v) { return 'NT$' + v.toLocaleString(); },

  /* 頁首：標題 + 故事 + 觀念標籤 + 時間複雜度 */
  pageHead(p) {
    const story = UI.h('p', { class: 'story', title: '點一下展開/收合', on: { click: () => story.classList.toggle('open') } }, p.story);
    return UI.h('div', { class: 'page-head' }, [
      UI.h('div', { class: 'ph-top' }, [UI.h('span', { class: 'ph-icon' }, UI.icons[p.id] || '★'), UI.h('div', {}, [UI.h('div', { class: 'ph-group' }, UI.groupOf(p.id)), UI.h('h2', {}, p.title)])]),
      story,
      UI.h('div', { class: 'tags' }, (p.concepts || []).map(c => UI.h('span', { class: 'tag' }, c))
        .concat((p.complexity || []).length ? [UI.h('span', { class: 'tag-sep' }, '⏱')] : [])
        .concat((p.complexity || []).map(c => UI.h('span', { class: 'tag cx' }, c))))
    ]);
  },
  icons: { overview: '🏠', products: '🎁', sparse: '🧾', stack: '☕', maze: '🤖', tree: '🌳', bst: '🔍', schedule: '⏰', select: '🏆', transport: '🚚', graph: '🛣️', pipeline: '⚡', perf: '📈', check: '✅' },
  groups: [['首頁', ['overview']], ['陣列與矩陣', ['products', 'sparse']], ['堆疊與佇列', ['stack', 'maze']], ['樹狀結構', ['tree', 'bst', 'schedule', 'select']],
    ['物流與圖論', ['transport', 'graph']], ['整合與分析', ['pipeline', 'perf', 'check']]],
  groupOf(id) { const g = UI.groups.find(g => g[1].indexOf(id) >= 0); return g ? g[0] : ''; },
  togglePresent(on) {
    const b = document.body, v = on === undefined ? !b.classList.contains('present') : on;
    b.classList.toggle('present', v);
    const btn = document.getElementById('present-btn'); if (btn) btn.textContent = v ? '離開簡報模式 (Esc)' : '🖥 簡報模式';
  },

  /* 陣列方塊顯示 */
  arrayBoxes(arr, opts) {
    opts = opts || {};
    return UI.h('div', { class: 'arr' }, arr.map((v, i) => {
      const cls = 'box' + (opts.hl && opts.hl.indexOf(i) >= 0 ? ' hl' : '') + (opts.ok && opts.ok.indexOf(i) >= 0 ? ' ok' : '');
      return UI.h('div', { class: cls }, [UI.h('div', { class: 'i' }, '[' + (i + (opts.base || 0)) + ']'),
        UI.h('div', { class: 'v' }, v === undefined || v === null ? ' ' : String(v))]);
    }));
  },

  /* 提示訊息（取代 alert 彈窗，不會打斷 Demo） */
  toast(msg, kind) {
    let box = document.getElementById('toasts');
    if (!box) { box = UI.h('div', { id: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(box); }
    const t = UI.h('div', { class: 'toast ' + (kind || '') }, msg);
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  },
  exportData() {
    const blob = new Blob([JSON.stringify(Store.snapshot(), null, 2)], { type: 'application/json' });
    const a = UI.h('a', { href: URL.createObjectURL(blob), download: 'souvenir-data.json' });
    document.body.appendChild(a); a.click(); a.remove();
    UI.toast('已匯出 souvenir-data.json', 'ok');
  },
  importData() {
    const inp = UI.h('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', () => {
      const f = inp.files[0]; if (!f) return;
      f.text().then(t => { try { Store.apply(JSON.parse(t)); Store.changed('import'); UI.rebuildAll(); UI.toast('已匯入 ' + f.name, 'ok'); } catch (e) { UI.toast('匯入失敗：' + e.message, 'bad'); } });
    });
    inp.click();
  },
  resetData() {
    Store.apply({ products: ShopData.products, roads: ShopData.roads.map(r => Object.assign({ closed: false }, r)), jobsNorth: ShopData.jobsNorth, jobsSouth: ShopData.jobsSouth,
      orders: (() => { const d = []; for (let i = 0; i < ShopData.orderRows; i++) { d.push([]); for (let j = 0; j < ShopData.orderCols; j++) d[i].push(0); } ShopData.orderTerms.forEach(t => d[t[0]][t[1]] = t[2]); return d; })(),
      maze: ShopData.mazeMap.map(r => r.split('').map(Number)), zoneTree: ShopData.defaultZoneTree() });
    Store.changed('reset'); UI.rebuildAll(); UI.toast('已恢復成原始產銷資料', 'ok');
  },
  rebuildAll() {
    Player.all.forEach(p => p.stop()); Player.all = [];
    UI.pages.forEach(p => { if (p.built) { UI.clear(p.el); p.built = false; } });
    UI.show(UI.current || UI.pages[0].id);
  },

  refreshHeader() {
    const s = document.getElementById('hdr-stats'); if (!s) return;
    let total = 0; Store.products.forEach(p => total += p.weight);
    const closed = Store.roads.filter(r => r.closed).length;
    s.innerHTML = '';
    [['據點', Store.zones.length - 1], ['商品批次', Store.products.length], ['總重 kg', total], ['中斷道路', closed]]
      .forEach(x => s.appendChild(UI.h('div', { class: 'stat' }, [UI.h('b', {}, x[1]), x[0]])));
  }
};

/* =========================================================
 * Player：所有演算法動畫共用的逐步播放控制列
 * ========================================================= */
class Player {
  constructor(parent) {
    this.steps = []; this.i = 0; this.timer = null; this.render = () => {};
    Player.all.push(this);
    this.pos = UI.h('span', { class: 'pos' }, '0 / 0');
    this.msg = UI.h('span', { class: 'msg' }, '按「播放」或「下一步」開始');
    this.speed = UI.h('input', { type: 'range', min: 1, max: 10, value: 5, title: '速度' });
    this.el = UI.h('div', { class: 'player' }, [
      UI.h('button', { on: { click: () => this.go(0) } }, '⏮ 重來'),
      UI.h('button', { on: { click: () => this.go(this.i - 1) } }, '◀ 上一步'),
      this.playBtn = UI.h('button', { on: { click: () => this.toggle() } }, '▶ 播放'),
      UI.h('button', { on: { click: () => this.go(this.i + 1) } }, '下一步 ▶'),
      UI.h('button', { on: { click: () => this.go(this.steps.length - 1) } }, '⏭ 結果'),
      UI.h('span', {}, '速度'), this.speed, this.pos, this.msg,
      UI.h('span', { class: 'keys', title: '鍵盤快捷鍵' }, '⌨ 空白鍵 播放｜← → 逐步')]);
    parent.appendChild(this.el);
  }
  load(steps, render, autoplay) {
    this.stop(); this.used = Date.now(); this.steps = steps || []; this.render = render; this.go(0);
    if (autoplay) this.toggle();
  }
  go(i) {
    if (!this.steps.length) return;
    this.i = Math.max(0, Math.min(this.steps.length - 1, i));
    const st = this.steps[this.i];
    this.pos.textContent = (this.i + 1) + ' / ' + this.steps.length;
    this.msg.textContent = st.msg || '';
    this.render(st, this.i);
    if (this.i === this.steps.length - 1) this.stop();
  }
  toggle() {
    if (this.timer) return this.stop();
    if (this.i >= this.steps.length - 1) this.go(0);
    this.playBtn.textContent = '⏸ 暫停';
    const tick = () => { this.go(this.i + 1); if (this.timer) this.timer = setTimeout(tick, 1100 - this.speed.value * 100); };
    this.timer = setTimeout(tick, 1100 - this.speed.value * 100);
  }
  stop() { clearTimeout(this.timer); this.timer = null; if (this.playBtn) this.playBtn.textContent = '▶ 播放'; }
}

Player.all = [];

/* =========================================================
 * 二元樹繪圖：x 座標依中序順序、y 依深度
 * opts.label(node) → [第一行, 第二行]；opts.cls(node) → 'hl' | 'ok' | 'bad' | 'dim'
 * ========================================================= */
UI.drawTree = function (svg, root, opts) {
  opts = opts || {};
  UI.clear(svg);
  const pos = new Map(); let idx = 0, maxD = 0;
  (function walk(n, d) { if (!n) return; walk(n.left, d + 1); pos.set(n, { x: idx++, d: d }); if (d > maxD) maxD = d; walk(n.right, d + 1); })(root, 0);
  let nw = opts.nodeW || 64, gap = opts.gapX || 72; const gy = opts.gapY || 66;
  if (window.I18N && I18N.lang !== 'zh') {   // 其他語言的名稱較長：依翻譯後的字數加寬節點
    let mx = 0;
    pos.forEach((p, n) => (opts.label ? opts.label(n) : [n.label]).forEach(s => { const L = String(I18N.t(s == null ? '' : s)).length; if (L > mx) mx = L; }));
    nw = Math.max(nw, Math.min(124, mx * 6.6 + 12)); gap = Math.max(gap, nw + 8);
  }
  const W = Math.max(opts.minW || 400, idx * gap + 40), H = (maxD + 1) * gy + 30;
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  if (!root) { UI.s('text', { x: 20, y: 30, text: '（空樹）', fill: '#888' }, svg); return; }
  const P = n => { const p = pos.get(n); return [30 + p.x * gap + gap / 2 - 10, 30 + p.d * gy]; };
  const colors = { hl: ['#fff1c2', '#e08a1e'], ok: ['#d8f0df', '#2f7d4f'], bad: ['#fbdcdc', '#d64541'], cur: ['#d64541', '#8f1f1c'], dim: ['#f3f4f6', '#c5cad0'], blue: ['#dbe8f7', '#2b6cb0'] };
  pos.forEach((p, n) => {
    const [x, y] = P(n);
    [n.left, n.right].forEach((c, k) => { if (c) { const [cx, cy] = P(c); UI.s('line', { x1: x, y1: y, x2: cx, y2: cy, stroke: '#9aa5b1', 'stroke-width': 1.6 }, svg);
      if (opts.edgeLabel) UI.s('text', { x: (x + cx) / 2 + (k ? 6 : -14), y: (y + cy) / 2, 'font-size': 10, fill: '#999', text: k ? 'R' : 'L' }, svg); } });
  });
  pos.forEach((p, n) => {
    const [x, y] = P(n), c = colors[opts.cls ? opts.cls(n) : ''] || ['#fff', '#2f7d4f'];
    const lines = opts.label ? opts.label(n) : [n.label];
    const h = lines.length > 1 && lines[1] !== '' ? 40 : 28;
    UI.s('rect', { x: x - nw / 2, y: y - h / 2, width: nw, height: h, rx: 7, fill: c[0], stroke: c[1], 'stroke-width': 2 }, svg);
    UI.s('text', { x: x, y: y + (h > 28 ? -3 : 5), 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600, fill: c === colors.cur ? '#fff' : '#1f2933', text: lines[0] }, svg);
    if (h > 28) UI.s('text', { x: x, y: y + 14, 'text-anchor': 'middle', 'font-size': 12, fill: c === colors.cur ? '#fff' : '#6b7280', text: lines[1] }, svg);
    if (opts.badge) { const b = opts.badge(n); if (b !== undefined && b !== null) UI.s('text', { x: x + nw / 2 + 2, y: y - h / 2 + 2, 'font-size': 10, fill: '#7b4fb0', text: b }, svg); }
  });
};

/* =========================================================
 * 啟動：建立導覽列與分頁
 * ========================================================= */
UI.start = function () {
  const nav = document.getElementById('nav'), main = document.getElementById('main');
  const restored = Store.load();
  const tools = document.getElementById('hdr-tools');
  /* 手機版：左上角 ☰ 按鈕開關側邊選單（寬螢幕時用 CSS 隱藏） */
  const hdr = document.querySelector('header');
  if (hdr && !document.getElementById('menu-btn')) {
    hdr.insertBefore(UI.h('button', { id: 'menu-btn', title: '選單', 'aria-label': '選單', 'aria-controls': 'nav', on: { click: UI.toggleNav } }, '☰'), hdr.firstChild);
    document.body.appendChild(UI.h('div', { id: 'nav-mask', on: { click: () => document.body.classList.remove('nav-open') } }));
  }
  if (tools) tools.appendChild(UI.h('button', { id: 'present-btn', class: 'hl', on: { click: () => UI.togglePresent() } }, '🖥 簡報模式'));
  if (tools) [['📖 使用手冊', () => window.open('guide/', '_blank')], ['匯出資料', UI.exportData], ['匯入資料', UI.importData], ['全部重設', UI.resetData]].forEach(b => tools.appendChild(UI.h('button', { on: { click: b[1] } }, b[0])));
  document.addEventListener('keydown', UI.onKey);
  if (restored) setTimeout(() => UI.toast('已載入上次的產銷資料（可按「全部重設」恢復原始資料）'), 300);
  UI.pages.forEach((p, k) => {
    p.el = UI.h('section', { class: 'page', id: 'page-' + p.id });
    main.appendChild(p.el);
    p.navBtn = UI.h('button', { title: p.nav, on: { click: () => UI.show(p.id) } }, [UI.h('span', { class: 'ico' }, UI.icons[p.id] || '•'), UI.h('span', { class: 'no' }, k === 0 ? '' : k), p.nav]);
  });
  UI.groups.forEach(g => {
    nav.appendChild(UI.h('div', { class: 'nav-group' }, g[0]));
    g[1].forEach(id => { const p = UI.pages.find(x => x.id === id); if (p) nav.appendChild(p.navBtn); });
  });
  UI.pages.forEach(p => { if (!p.navBtn.parentNode) nav.appendChild(p.navBtn); });
  Store.onChange(() => UI.pages.forEach(p => { p.stale = true; }));
  UI.refreshHeader();
  UI.show(location.hash ? location.hash.slice(1) : UI.pages[0].id);
};
/* ☰：手機版開關抽屜選單；電腦版把側邊欄縮成只剩圖示（記在瀏覽器） */
UI.toggleNav = function () {
  if (window.matchMedia('(max-width: 760px)').matches) { document.body.classList.toggle('nav-open'); return; }
  const mini = document.body.classList.toggle('nav-mini');
  try { localStorage.setItem('souvenirNavMini', mini ? '1' : ''); } catch (e) {}
};
try { if (localStorage.getItem('souvenirNavMini')) document.body.classList.add('nav-mini'); } catch (e) {}
UI.show = function (id) {
  const p = UI.pages.find(x => x.id === id) || UI.pages[0];
  UI.pages.forEach(x => { x.el.classList.remove('active'); x.navBtn.classList.remove('active'); x.navBtn.removeAttribute('aria-current'); });
  Player.all.forEach(pl => pl.stop());
  p.el.classList.add('active'); p.navBtn.classList.add('active'); p.navBtn.setAttribute('aria-current', 'page');
  if (!p.built) { p.el.appendChild(UI.pageHead(p)); p.build(p.el); p.built = true; p.stale = false; }
  else if (p.stale && p.refresh) { p.refresh(); p.stale = false; }
  UI.current = p.id;
  document.body.classList.remove('nav-open');   // 手機版：選完分頁就收起選單
  history.replaceState(null, '', '#' + p.id);
  document.getElementById('main').scrollTop = 0;
};

/* =========================================================
 * 鍵盤快捷鍵（報告 Demo 用）：空白鍵 播放/暫停、← → 逐步、Home 重來、End 結果
 * 控制目前分頁中「最近使用」的播放器
 * ========================================================= */
UI.onKey = function (e) {
  if (e.key === 'Escape' && document.body.classList.contains('nav-open')) return document.body.classList.remove('nav-open');
  if (e.key === 'Escape' && document.body.classList.contains('present')) return UI.togglePresent(false);
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.ctrlKey || e.metaKey || e.altKey) return;
  const page = UI.pages.find(p => p.id === UI.current); if (!page) return;
  let best = null;
  Player.all.forEach(pl => { if (page.el.contains(pl.el) && pl.steps.length && (!best || pl.used > best.used)) best = pl; });
  if (!best) return;
  const k = e.key;
  if (k === ' ') best.toggle(); else if (k === 'ArrowRight') { best.stop(); best.go(best.i + 1); } else if (k === 'ArrowLeft') { best.stop(); best.go(best.i - 1); }
  else if (k === 'Home') best.go(0); else if (k === 'End') best.go(best.steps.length - 1); else return;
  e.preventDefault();
};

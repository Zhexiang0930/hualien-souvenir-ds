/* =========================================================
 * api.js — 前端與 Python 的橋樑（GitHub Pages / Pyodide 版）
 * 畫面（JavaScript）不自己計算任何資料結構或演算法：
 *   DS.xxx(...)        → Python bridge.handle('/api/call')    交給 ds 套件計算
 *   new DS.Stack(...)  → Python bridge.handle('/api/new')     之後每個方法呼叫都送到 '/api/method'
 *   ShopData           → Python bridge.handle('/api/data')    共用資料放在 data.py
 * Python 由 Pyodide 在瀏覽器裡執行（boot.js 負責載入），所以不需要安裝、也不需要伺服器。
 * 每次呼叫都會更新左下角的「🐍 Python」狀態，報告時可以指給老師看。
 * ========================================================= */
const API = (function () {
  const INF = '__INF__';
  const enc = v => JSON.stringify(v, (k, x) => (x === Infinity ? INF : x));
  const dec = t => JSON.parse(t, (k, x) => (x === INF ? Infinity : x));
  let calls = 0;

  /* 呼叫瀏覽器裡的 Python：Pyodide 的函式呼叫是同步的，畫面程式可以像呼叫一般函式一樣使用 */
  function request(method, url, body) {
    const t0 = performance.now();
    const r = dec(window.PY_HANDLE(url, enc(body === undefined ? {} : body)));
    if (r.error) throw new Error(r.error);
    calls++;
    API.status((body && (body.fn || (body.cls + '.' + (body.method || 'new')))) || url, r.ms, performance.now() - t0);
    return r;
  }

  const isObj = o => o !== null && typeof o === 'object';
  /* Python 可能會修改傳進去的參數（例如 sumUp 更新樹的值、heap.insert 往 log 陣列加步驟），
     把改過的內容寫回原本的物件，保持「同一個物件」讓畫面其他地方也看得到 */
  function syncInto(dst, src) {
    if (Array.isArray(dst)) {
      for (let i = 0; i < src.length; i++) {
        if (isObj(dst[i]) && isObj(src[i]) && Array.isArray(dst[i]) === Array.isArray(src[i])) syncInto(dst[i], src[i]); else dst[i] = src[i];
      }
      dst.length = src.length; return;
    }
    Object.keys(dst).forEach(k => { if (!(k in src)) delete dst[k]; });
    Object.keys(src).forEach(k => {
      if (isObj(dst[k]) && isObj(src[k]) && Array.isArray(dst[k]) === Array.isArray(src[k])) syncInto(dst[k], src[k]); else dst[k] = src[k];
    });
  }
  function syncArgs(args, back) {
    if (!back) return;
    args.forEach((a, i) => { if (isObj(a) && isObj(back[i]) && Array.isArray(a) === Array.isArray(back[i])) syncInto(a, back[i]); });
  }
  /* 回傳結果中的樹節點，換成參數裡「同一個 id」的原本節點（例如走訪結果直接指向資料中心的據點樹） */
  function remap(result, roots) {
    const m = new Map();
    const walk = o => { if (!isObj(o)) return; if (!Array.isArray(o) && 'left' in o && o.id !== undefined && !m.has(o.id)) m.set(o.id, o); for (const k in o) walk(o[k]); };
    roots.forEach(walk);
    if (!m.size) return result;
    const fix = o => {
      if (!isObj(o)) return o;
      if (!Array.isArray(o) && 'left' in o && m.has(o.id)) return m.get(o.id);
      for (const k in o) o[k] = fix(o[k]);
      return o;
    };
    return fix(result);
  }

  function call(fn, args) {
    const r = request('POST', '/api/call', { fn: fn, args: args });
    syncArgs(args, r.args);
    return remap(r.result, args);
  }

  /* Python 物件的代理：讀屬性（top、front、rear、data、parent、root…）看最新狀態，呼叫方法就送到後端 */
  function remote(cls, ctorArgs) {
    const self = { cls: cls, state: request('POST', '/api/new', { cls: cls, args: ctorArgs }).state };
    return new Proxy(self, {
      get(t, p) {
        if (typeof p === 'symbol') return undefined;
        if (p in t.state) return t.state[p];
        return (...args) => {
          const r = request('POST', '/api/method', { cls: t.cls, state: t.state, method: p, args: args });
          t.state = r.state; syncArgs(args, r.args);
          return remap(r.result, args.concat([t.state]));
        };
      }
    });
  }

  return {
    call: call, remote: remote, request: request,
    count: () => calls,
    status(name, serverMs, totalMs) {
      const s = document.getElementById('api-status'); if (!s) return;
      s.classList.remove('off');
      s.textContent = '🐍 Python：' + name + '　' + (serverMs !== undefined ? serverMs : '?') + ' ms（第 ' + calls + ' 次呼叫）';
    },
    offline() {
      const s = document.getElementById('api-status'); if (s) { s.classList.add('off'); s.textContent = '⚠ Python 尚未載入'; }
    }
  };
})();

/* ---------- 共用資料：從 Python 的 data.py 取得 ---------- */
const ShopData = (function () {
  const d = API.request('GET', '/api/data');
  const tree = d.zoneTree; delete d.zoneTree;
  d.defaultZoneTree = () => JSON.parse(JSON.stringify(tree));
  d.zoneName = id => { const z = d.zones.find(z => z.id === id); return z ? z.name : '?'; };
  return d;
})();

/* ---------- DS：所有資料結構與演算法都轉給 Python 計算 ---------- */
const DS = (function () {
  const names = ['insertionSortSteps', 'binaryInsertionSort', 'arrayAddress', 'denseToTerms', 'simpleTransposeSteps', 'fastTransposeSteps',
    'hanoiSteps', 'mazeStackSteps', 'mazeBFS', 'assignIds', 'preorder', 'inorder', 'postorder', 'levelorder', 'height', 'countNodes', 'countLeaves',
    'isFull', 'isPerfect', 'isComplete', 'minMaxLeaf', 'sumUp', 'buildInPre', 'buildInPost', 'buildInLevel', 'infixToPostfixSteps', 'postfixToTree',
    'leftistMerge', 'leftistInsert', 'leftistDeleteMin', 'lsNode', 'winnerTreeSteps', 'loserTreeSteps', 'knapsack01', 'knapsackGreedy',
    'adjacency', 'dfsSteps', 'bfsSteps', 'dijkstraSteps', 'dijkstraHeap', 'pathTo', 'kruskalSteps', 'primSteps', 'sollinSteps', 'benchmark', 'randomGraph', 'selfTest'];
  const DS = {};
  names.forEach(n => { DS[n] = (...args) => API.call(n, args); });
  /* 這些是 Python 類別，用 new DS.Stack(4) 建立 */
  ['Stack', 'CircularQueue', 'MinHeap', 'BST', 'DisjointSet'].forEach(c => { DS[c] = function (...args) { return API.remote(c, args); }; });
  /* 深拷貝只是複製畫面資料，不是演算法，留在前端 */
  DS.clone = o => JSON.parse(JSON.stringify(o));
  return DS;
})();

/* =========================================================
 * boot.js — 啟動流程
 * 1. 載入 Pyodide（在瀏覽器裡執行的 Python，放在 vendor/pyodide/）
 * 2. 把 py/ 資料夾裡我們手寫的 Python 檔（ds 套件、data.py、bridge.py）放進 Pyodide 的檔案系統並 import
 * 3. 依序載入前端程式（api.js → 畫面 ui/*.js），最後 UI.start()
 * ========================================================= */
(function () {
  const PY_FILES = ['ds/__init__.py', 'ds/common.py', 'ds/structures.py', 'ds/sorting.py', 'ds/matrix.py', 'ds/recursion.py',
    'ds/trees.py', 'ds/selection.py', 'ds/knapsack.py', 'ds/graph.py', 'ds/benchmark.py', 'ds/selftest.py', 'data.py', 'bridge.py'];
  const JS_FILES = ['js/api.js', 'js/ui/core.js', 'js/ui/pages1.js', 'js/ui/pages2.js', 'js/ui/pages3.js', 'js/ui/pages4.js'];
  const msg = document.getElementById('boot-msg'), bar = document.getElementById('boot-bar');
  const step = (text, pct) => { if (msg) msg.textContent = text; if (bar) bar.style.width = pct + '%'; };
  const fail = (text) => {
    step('', 100);
    document.getElementById('boot').classList.add('err');
    msg.innerHTML = text;
  };
  const loadScript = src => new Promise((ok, bad) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('載入失敗：' + src));
    document.body.appendChild(s);
  });

  async function main() {
    if (location.protocol === 'file:') {
      return fail('⚠ 這個版本要用網址開啟（GitHub Pages），不能直接雙擊 index.html。<br>'
        + '在自己電腦測試：在這個資料夾打開終端機，輸入 <code>python -m http.server</code>，再開 <code>http://localhost:8000</code>。');
    }
    const t0 = performance.now();
    /* 離線快取：第二次開啟時 Python 執行環境直接從快取讀取（見 sw.js） */
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    step('① 正在載入瀏覽器裡的 Python（Pyodide，第一次約 5～20 秒，之後會快很多）…', 10);
    /* 和 Pyodide 同時下載：我們的 Python 檔與畫面程式（平行下載，縮短等待） */
    const textsP = Promise.all(PY_FILES.map(f => fetch('py/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('讀不到 py/' + f); return r.text(); })));
    JS_FILES.forEach(f => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = f; document.head.appendChild(l); });
    const py = await loadPyodide({ indexURL: new URL('vendor/pyodide/', location.href).href });
    step('② 正在載入我們手寫的 Python 資料結構（ds 套件）…', 70);
    py.FS.mkdirTree('/home/pyodide/app/ds');
    const texts = await textsP;
    PY_FILES.forEach((f, i) => py.FS.writeFile('/home/pyodide/app/' + f, texts[i]));
    py.runPython('import sys\nsys.path.insert(0, "/home/pyodide/app")\nimport bridge');
    const handle = py.pyimport('bridge').handle;
    window.PY_HANDLE = (path, body) => handle(path, body);
    window.PY_VERSION = py.runPython('import sys; sys.version.split()[0]');
    step('③ 正在載入畫面…', 90);
    for (const f of JS_FILES) await loadScript(f);
    UI.start();
    const st = document.getElementById('api-status');
    if (st) st.textContent = '🐍 Python ' + window.PY_VERSION + ' 已在瀏覽器中啟動（' + ((performance.now() - t0) / 1000).toFixed(1) + ' 秒）';
    document.getElementById('boot').classList.add('done');
    setTimeout(() => document.getElementById('boot').remove(), 600);
  }
  main().catch(e => { console.error(e); fail('⚠ 啟動失敗：' + e.message + '<br>請重新整理頁面；建議使用最新版 Chrome 或 Edge。'); });
})();

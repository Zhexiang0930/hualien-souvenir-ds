/* =========================================================
 * i18n.js — 多語言切換（繁體中文 / English / Bahasa Indonesia / Bahasa Melayu）
 *   程式內部一律使用中文字串；畫面上的文字由這支程式即時翻譯：
 *   1. 整句查字典（I18N_DATA，由 i18n_src/*.tsv 產生）
 *   2. 查不到整句時，把句子裡出現的已知片段（由長到短）逐段替換
 *   3. 用 MutationObserver 監看畫面，新產生的文字（含 SVG）也會自動翻譯
 *   選擇的語言存在 localStorage（souvenirLang），切換時重新整理頁面。
 * ========================================================= */
(function () {
  const LANGS = [['zh', '繁體中文'], ['en', 'English'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu']];
  const KEY = 'souvenirLang';
  let lang = 'zh';
  try { lang = localStorage.getItem(KEY) || 'zh'; } catch (e) { /* 無痕模式等情況 */ }
  if (!LANGS.some(l => l[0] === lang)) lang = 'zh';
  const DATA = window.I18N_DATA || {};
  const dict = DATA[lang] || null;
  const CJK = /[㐀-鿿！-～　-〿]/;

  /* 片段替換用的正規表示式：key 由長到短排列，確保先比對最長的片段 */
  let RE = null;
  if (dict) {
    const keys = Object.keys(dict).filter(k => k.trim()).sort((a, b) => b.length - a.length);
    RE = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  }

  /* 帶數字的句型（「第 N 天」之類），每種語言的順序不同，先處理 */
  const RULES = {
    en: [[/第\s*(\d+)\s*天/g, 'Day $1'], [/填第\s*(\d+)\s*列/g, 'Fill row $1'], [/掃描第\s*(\d+)\s*行/g, 'Scan column $1'],
         [/（第\s*(\d+)\s*次呼叫）/g, ' (call #$1)'], [/第\s*(\d+)\s*(?=回合)/g, 'Round $1']],
    id: [[/第\s*(\d+)\s*天/g, 'Hari $1'], [/填第\s*(\d+)\s*列/g, 'Isi baris $1'], [/掃描第\s*(\d+)\s*行/g, 'Pindai kolom $1'],
         [/（第\s*(\d+)\s*次呼叫）/g, ' (panggilan ke-$1)'], [/第\s*(\d+)\s*(?=回合)/g, 'Putaran $1']],
    ms: [[/第\s*(\d+)\s*天/g, 'Hari $1'], [/填第\s*(\d+)\s*列/g, 'Isi baris $1'], [/掃描第\s*(\d+)\s*行/g, 'Imbas lajur $1'],
         [/（第\s*(\d+)\s*次呼叫）/g, ' (panggilan ke-$1)'], [/第\s*(\d+)\s*(?=回合)/g, 'Pusingan $1']]
  };
  const PUNCT = [[/，/g, ', '], [/：/g, ': '], [/（/g, ' ('], [/）/g, ') '], [/、/g, ', '], [/。/g, '. '], [/；/g, '; '],
    [/[「『]/g, ' “'], [/[」』]/g, '” '], [/[“]\s+/g, '“'], [/\s+”/g, '”'], [/｜/g, ' | '], [/！/g, '! '], [/？/g, '? '], [/～/g, '~'], [/／/g, ' / '], [/＼/g, ' \\ '],
    [/　/g, ' '], [/＋/g, ' + '], [/＝/g, ' = '], [/．/g, '.'], [/・/g, ' · '], [/×/g, '×']];

  const cache = new Map();
  function t(s) {
    if (!dict || s == null) return s;
    s = String(s);
    if (!CJK.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), lead = m[1], core = m[2], trail = m[3];
    let r;
    if (Object.prototype.hasOwnProperty.call(dict, core)) r = dict[core];
    else {
      r = core;
      (RULES[lang] || []).forEach(x => { r = r.replace(x[0], x[1]); });
      r = r.replace(RE, k => ' ' + dict[k] + ' ');
      PUNCT.forEach(x => { r = r.replace(x[0], x[1]); });
      r = r.replace(/[ \t]{2,}/g, ' ').replace(/ ([,.;:!?)\]])/g, '$1').replace(/([(\[]) /g, '$1')
           .replace(/(^|\n) +/g, '$1').replace(/ +($|\n)/g, '$1');
    }
    r = lead + r + trail;
    if (cache.size > 5000) cache.clear();
    cache.set(s, r);
    return r;
  }

  /* ---------- 翻譯 DOM ---------- */
  const done = new WeakMap();       // 文字節點 → 已翻譯成的字串（避免重複處理）
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1 };
  function doText(n) {
    if (done.get(n) === n.data) return;
    const p = n.parentNode; if (p && SKIP[p.nodeName]) return;
    const r = t(n.data);
    if (r !== n.data) n.data = r;
    done.set(n, n.data);
  }
  function doAttrs(el) {
    ['title', 'placeholder', 'aria-label'].forEach(a => {
      const v = el.getAttribute(a); if (v && CJK.test(v)) el.setAttribute(a, t(v));
    });
    if (el.nodeName === 'INPUT' && (!el.type || el.type === 'text')) {
      const v = el.getAttribute('value'); if (v && CJK.test(v)) { const r = t(v); el.setAttribute('value', r); el.value = r; }
    }
  }
  function walk(root) {
    if (!dict || !root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (SKIP[root.nodeName]) return; doAttrs(root); }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  /* ---------- 語言選單（右上角） ---------- */
  function addSwitcher() {
    if (document.getElementById('lang-sel')) return;
    const head = document.querySelector('header'); if (!head) return;
    const box = document.createElement('div'); box.id = 'lang-box';
    const sel = document.createElement('select'); sel.id = 'lang-sel'; sel.title = 'Language'; sel.setAttribute('aria-label', 'Language');
    LANGS.forEach(l => { const o = document.createElement('option'); o.value = l[0]; o.textContent = l[1]; if (l[0] === lang) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', () => { try { localStorage.setItem(KEY, sel.value); } catch (e) {} location.reload(); });
    box.appendChild(document.createTextNode('🌐 ')); box.appendChild(sel);
    head.appendChild(box);
  }

  function start() {
    addSwitcher();
    document.documentElement.lang = { zh: 'zh-Hant', en: 'en', id: 'id', ms: 'ms' }[lang];
    document.documentElement.classList.add('lang-' + lang);
    if (!dict) return;
    document.title = t(document.title);
    walk(document.body);
    new MutationObserver(muts => {
      muts.forEach(m => {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'value', 'aria-label'] });
  }

  window.I18N = { lang: lang, t: t, langs: LANGS };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

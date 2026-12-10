/* 使用手冊畫面：依語言把 content.js 的內容畫出來
 * 語言設定和系統共用（localStorage 的 souvenirLang），在這裡切換、回到系統也會是同一種語言 */
(function () {
  const KEY = 'souvenirLang', LI = { zh: 0, en: 1, id: 2, ms: 3 }, HTML_LANG = { zh: 'zh-Hant', en: 'en', id: 'id', ms: 'ms' };
  let lang = 'zh';
  try { lang = localStorage.getItem(KEY) || 'zh'; } catch (e) {}
  if (!(lang in LI)) lang = 'zh';
  const G = GUIDE;
  const t = a => Array.isArray(a) ? (a[LI[lang]] || a[0]) : a;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = a => esc(t(a));
  const img = (name, alt, cls) => `<figure class="shot ${cls || ''}"><img loading="lazy" decoding="async" src="img/${name}-${lang}.webp" alt="${esc(alt)}" data-zoom></figure>`;

  function render() {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = t(G.ui.title) + '｜' + t(G.ui.sys);
    document.querySelectorAll('[data-t]').forEach(e => { const p = e.dataset.t.split('.'); e.textContent = t(G[p[0]][p[1]]); });
    document.getElementById('toc-btn').setAttribute('aria-label', t(G.ui.toc));
    const S = G.start, A = G.arch, K = G.talk, F = G.faq;
    const toc = [['start', S.h], ['arch', A.h], ['tabs', G.tabsH]].concat(G.tabs.map(x => ['tab-' + x.id, x.t, x.icon, x.no])).concat([['talk', K.h], ['faq', F.h]]);
    document.getElementById('toc').innerHTML = `<div class="toc-h">${T(G.ui.toc)}</div>` + toc.map(x =>
      `<a href="#${x[0]}" class="${x[2] ? 'sub' : ''}">${x[2] ? `<span class="ic">${x[2]}</span><span class="no">${x[3] || ''}</span>` : ''}${T(x[1])}</a>`).join('');

    let h = '';
    /* 封面 */
    h += `<section class="hero"><div class="hero-text"><h1>${T(G.ui.sys)}</h1><p>${T(G.hero.lead)}</p>
      <div class="facts">${G.hero.facts.map(f => `<div class="fact"><b>${esc(f[0][0])}</b><span>${esc(f[0][LI[lang] + 1])}</span></div>`).join('')}</div>
      <a class="cta" href="../">${T(G.ui.open)} →</a></div>
      <div class="hero-shots">${img('desk-overview', t(G.tabs[0].t), 'desk')}${img('mob-overview', t(G.ui.mob), 'phone')}</div></section>`;

    /* 快速上手 */
    h += `<section id="start"><h2>🚀 ${T(S.h)}</h2>
      <h3>${T(S.openH)}</h3><ol>${S.open.map(x => `<li>${T(x)}</li>`).join('')}</ol>
      <h3>${T(S.layoutH)}</h3><dl class="kv">${S.layout.map(x => `<dt>${esc(t(x)[0])}</dt><dd>${esc(t(x)[1])}</dd>`).join('')}</dl>
      <h3>${T(S.playerH)}</h3><p class="note">${T(S.playerNote)}</p>
      <div class="keys">${S.player.map(x => `<div class="key"><span class="btnlike">${esc(x[0])}</span><kbd>${T(x[1])}</kbd><span>${T(x[2])}</span></div>`).join('')}</div>
      <h3>${T(S.featH)}</h3><div class="cards">${S.feat.map(x => `<div class="card"><b>${esc(t(x)[0])}</b><p>${esc(t(x)[1])}</p></div>`).join('')}</div>
      <h3>${T(S.mobH)}</h3><p>${T(S.mob)}</p>
      <div class="phones">${['overview', 'menu', 'maze'].map(n => img('mob-' + n, t(G.ui.mob), 'phone')).join('')}</div></section>`;

    /* 架構 */
    h += `<section id="arch"><h2>🧩 ${T(A.h)}</h2><p>${T(A.lead)}</p>
      <div class="flow">${A.flow.map((x, i) => `${i ? '<span class="arr" aria-hidden="true"></span>' : ''}<div class="fbox ${x[0]}"><b>${esc(x[1])}</b><span>${T(x[2])}</span></div>`).join('')}</div>
      <div class="legend"><span><i class="py"></i>${T(A.legend[0])}</span><span><i class="js"></i>${T(A.legend[1])}</span></div>
      <ul>${A.points.map(x => `<li>${T(x)}</li>`).join('')}</ul>
      <table class="files">${A.files.map(x => `<tr><td><code>${esc(x[0])}</code></td><td>${T(x[1])}</td></tr>`).join('')}</table></section>`;

    /* 逐頁 */
    h += `<section id="tabs"><h2>🗂 ${T(G.tabsH)}</h2><p>${T(G.tabsLead)}</p><p class="note">🔍 ${T(G.ui.zoom)}</p>`;
    let g = -1;
    G.tabs.forEach(x => {
      if (x.g !== g) { g = x.g; h += `<div class="group">${T(G.groups[g])}</div>`; }
      h += `<article class="tab" id="tab-${x.id}">
        <div class="tab-h"><span class="ic">${x.icon}</span><div><small>${x.no ? '#' + x.no : ''}</small><h3>${T(x.t)}</h3></div>
          <a class="go" href="../#${x.id}">${T(G.ui.goto)} ↗</a></div>
        ${img('desk-' + x.id, t(x.t), 'desk')}
        <div class="facts3">
          <div><h4>🏭 ${T(G.ui.problem)}</h4><p>${T(x.p)}</p></div>
          <div><h4>🧱 ${T(G.ui.ds)}</h4><p>${T(x.d)}</p></div>
          <div class="wide"><h4>⏱ ${T(G.ui.how)}</h4><p>${T(x.c)}</p></div>
        </div>
        <h4>👆 ${T(G.ui.steps)}</h4><ol class="steps">${x.s.map(s => `<li>${T(s)}</li>`).join('')}</ol>
        <div class="tip">💡 <b>${T(G.ui.tip)}</b>：${T(x.tip)}</div></article>`;
    });
    h += `</section>`;

    /* 報告 */
    const name = id => t(G.tabs.find(x => x.id === id).t);
    h += `<section id="talk"><h2>🎤 ${T(K.h)}</h2><p>${T(K.lead)}</p>
      <ol class="timeline">${K.plan.map(x => `<li><time>${x[0]}</time><div><a href="#tab-${x[1]}">${esc(name(x[1]))}</a><span>${T(x[2])}</span></div></li>`).join('')}</ol>
      <h3>${T(K.tricksH)}</h3><ul>${K.tricks.map(x => `<li>${T(x)}</li>`).join('')}</ul>
      <h3>${T(K.checkH)}</h3><ul class="checks">${K.check.map((x, i) => `<li><label><input type="checkbox" data-ck="${i}"> ${T(x)}</label></li>`).join('')}</ul></section>`;

    /* 常見問題 */
    h += `<section id="faq"><h2>❓ ${T(F.h)}</h2>${F.list.map(x => `<details><summary>${T(x[0])}</summary><p>${T(x[1])}</p></details>`).join('')}</section>`;
    h += `<footer>${T(G.ui.foot)}<br><a href="#top">↑ ${T(G.ui.top)}</a></footer>`;
    document.getElementById('doc').innerHTML = h;

    /* 檢查清單記在瀏覽器 */
    let ck = {}; try { ck = JSON.parse(localStorage.getItem('souvenirGuideChecks') || '{}'); } catch (e) {}
    document.querySelectorAll('[data-ck]').forEach(b => { b.checked = !!ck[b.dataset.ck];
      b.addEventListener('change', () => { ck[b.dataset.ck] = b.checked; try { localStorage.setItem('souvenirGuideChecks', JSON.stringify(ck)); } catch (e) {} }); });
    spy();
  }

  /* 目錄：目前閱讀的段落高亮 */
  let obs;
  function spy() {
    if (obs) obs.disconnect();
    const links = {}; document.querySelectorAll('#toc a').forEach(a => links[a.getAttribute('href').slice(1)] = a);
    obs = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      Object.values(links).forEach(a => a.classList.remove('on'));
      const a = links[e.target.id]; if (a) { a.classList.add('on'); if (window.innerWidth > 980) a.scrollIntoView({ block: 'nearest' }); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    document.querySelectorAll('#doc section[id], #doc article[id]').forEach(s => obs.observe(s));
  }

  /* 語言 */
  const sel = document.getElementById('lang');
  sel.value = lang;
  sel.addEventListener('change', () => {
    lang = sel.value; try { localStorage.setItem(KEY, lang); } catch (e) {}
    const y = location.hash; render(); if (y) { const e = document.getElementById(y.slice(1)); if (e) e.scrollIntoView(); }
  });

  /* 手機版目錄 */
  const body = document.body, close = () => body.classList.remove('toc-open');
  document.getElementById('toc-btn').addEventListener('click', () => body.classList.toggle('toc-open'));
  document.getElementById('mask').addEventListener('click', close);
  document.getElementById('toc').addEventListener('click', e => { if (e.target.closest('a')) close(); });

  /* 圖片放大 */
  const lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img');
  document.addEventListener('click', e => {
    const im = e.target.closest('img[data-zoom]');
    if (im) { lbImg.src = im.src; lbImg.alt = im.alt; lb.hidden = false; lb.querySelector('button').focus(); }
  });
  lb.addEventListener('click', () => { lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { lb.hidden = true; close(); } });

  render();
})();

(() => {
  'use strict';
document.querySelectorAll('pre').forEach(function(p){p.tabIndex=0;});

  const html = document.documentElement;
  const BASE = '/smithy4s';
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const applyTheme = (t) => { html.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} };
  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(html.dataset.theme === 'dark' ? 'light' : 'dark'));
  const navToggle = document.querySelector('[data-nav-toggle]');
  const backdrop = document.querySelector('[data-nav-backdrop]');
  const closeNav = () => { document.body.classList.remove('nift-sidebar-open'); if (navToggle) navToggle.setAttribute('aria-expanded', 'false'); };
  if (navToggle) navToggle.addEventListener('click', () => { const open = document.body.classList.toggle('nift-sidebar-open'); navToggle.setAttribute('aria-expanded', String(open)); });
  if (backdrop) backdrop.addEventListener('click', closeNav);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });
  document.querySelectorAll('.tabs-container').forEach((box) => {
    const group = box.dataset.tabGroup || 'tabs';
    const btns = Array.from(box.querySelectorAll('.tab-btn'));
    const panels = Array.from(box.querySelectorAll('.tab-panel'));
    const select = (idx, persist) => {
      btns.forEach((b, i) => { b.classList.toggle('active', i === idx); b.setAttribute('aria-selected', String(i === idx)); });
      panels.forEach((p, i) => { p.classList.toggle('active', i === idx); p.hidden = i !== idx; });
      if (persist) { try { localStorage.setItem('docusaurus.tab.' + group, String(idx)); } catch {} }
    };
    btns.forEach((b, i) => b.addEventListener('click', () => select(i, true)));
    try { const saved = localStorage.getItem('docusaurus.tab.' + group); if (saved !== null && btns[Number(saved)]) select(Number(saved), false); } catch {}
  });
  document.querySelectorAll('.markdown .highlight').forEach((block) => {
    const pre = block.querySelector('pre'); if (!pre) return;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'copy-btn'; btn.textContent = 'Copy';
    btn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(pre.innerText); btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy'; }, 1200); } catch { btn.textContent = 'Failed'; } });
    block.appendChild(btn);
  });
  const dialog = document.getElementById('search-dialog');
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  const status = document.getElementById('search-status');
  let idxPromise = null;
  const load = () => idxPromise || (idxPromise = fetch(BASE + '/search-index.json').then((r) => r.json()).then((d) => d.docs || []));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hl = (text, terms) => { let out = esc(text); for (const t of terms) out = out.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>'); return out; };
  const run = (q) => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { results.innerHTML = ''; status.textContent = ''; return; }
    load().then((docs) => {
      const hits = [];
      for (const d of docs) {
        const hay = `${d.t} ${d.h.join(' ')} ${d.x}`.toLowerCase();
        let score = 0;
        for (const t of terms) { if (!hay.includes(t)) { score = -1; break; } if (d.t.toLowerCase().includes(t)) score += 8; if (d.h.some((h) => h.toLowerCase().includes(t))) score += 3; score += Math.min(5, hay.split(t).length - 1); }
        if (score >= 0) hits.push({ d, score });
      }
      hits.sort((a, b) => b.score - a.score || a.d.t.localeCompare(b.d.t));
      results.innerHTML = hits.slice(0, 25).map(({ d }) => {
        const at = d.x.toLowerCase().indexOf(terms[0]);
        const snip = at >= 0 ? d.x.slice(Math.max(0, at - 50), at + 150) : (d.h[0] || '');
        const rel = d.u.replace(BASE, '') || '/';
        return `<a class="nift-search-result" href="/smithy4s${rel}"><strong>${hl(d.t, terms)}</strong><small>${hl(snip, terms)}</small></a>`;
      }).join('');
      status.textContent = hits.length ? `${hits.length} page${hits.length === 1 ? '' : 's'}` : 'No matches';
    }).catch(() => { status.textContent = 'Search index unavailable'; });
  };
  const open = () => { if (!dialog) return; dialog.hidden = false; input.focus(); input.select(); load(); };
  const close = () => { if (dialog) dialog.hidden = true; };
  document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', open));
  document.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', close));
  if (dialog) dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  let timer = 0;
  if (input) input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(input.value), 80); });
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = results.querySelector('a'); if (a) location.href = a.href; } });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName))) { e.preventDefault(); open(); }
    else if (e.key === 'Escape') close();
  });
})();

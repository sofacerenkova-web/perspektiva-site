/* Перспектива — отдельная страница каталога: группы, фильтры, поиск, три вида просмотра, паспорт, заявка */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { TYPES, ROCK, USES, P } = window.DATA, ART = window.ART;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const num = n => n == null ? '—' : String(n).replace('.', ',');
const inch = mm => { if (mm == null) return ''; const v = mm / 25.4, w = Math.floor(v), f = Math.round((v - w) * 8); const fr = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞']; return (f === 8 ? w + 1 : (w || '')) + (f % 8 ? fr[f] : '') + '″'; };
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c); };
const pz = n => plural(n, 'позиция', 'позиции', 'позиций');
const money = n => n.toLocaleString('ru-RU') + ' ₽';
const grp = p => p.grp || TYPES[p.t];
const byId = id => P.find(p => p.id === id);
const pic = (p, big) => p.ph ? (big ? PH.frame(p, 0, esc(p.n)) : PH.thumb(p, esc(p.n))) : ART[p.art]();
const BANDS = [['s', 'до 120 мм', d => d < 120], ['m', '120–170 мм', d => d >= 120 && d < 170], ['l', '170–250 мм', d => d >= 170 && d < 250], ['x', 'от 250 мм', d => d >= 250]];
const body = p => /матрич/i.test(p.op) ? 'Матричный' : /усилен/i.test(p.op) ? 'Стальной усиленный' : /сталь/i.test(p.op) ? 'Стальной' : '';

let unit = 'mm', view = load('persp-cview', 'g4'), cart = load('persp-cart', {}), cmp = load('persp-cmp', []).filter(id => byId(id)), shown = 0;
const F = { t: '', g: '', band: new Set(), rock: new Set(), use: new Set(), body: new Set(), ph: false, st: false, q: '', sort: 'grp' };
const dia = p => p.art === 'cutter' ? '13,44' : unit === 'mm' ? num(p.d) : inch(p.d);
const page = () => view === 'g5' ? 25 : view === 'list' ? 20 : 24;

/* адрес: #t=pdc — чтобы на группу можно было дать ссылку */
function readHash() { const h = new URLSearchParams(location.hash.slice(1)); F.t = TYPES[h.get('t')] ? h.get('t') : ''; F.g = h.get('g') || ''; F.q = h.get('q') || ''; $('#q').value = F.q; }
function writeHash() { const h = new URLSearchParams(); if (F.t) h.set('t', F.t); if (F.g) h.set('g', F.g); if (F.q) h.set('q', F.q); history.replaceState(null, '', h.toString() ? '#' + h : location.pathname); }

function pass(p, skip) {
  if (skip !== 't' && F.t && p.t !== F.t) return false;
  if (skip !== 'g' && F.g && grp(p) !== F.g) return false;
  if (skip !== 'band' && F.band.size && ![...F.band].some(k => BANDS.find(b => b[0] === k)[2](p.d))) return false;
  if (skip !== 'rock' && F.rock.size && !p.rock.some(r => F.rock.has(r))) return false;
  if (skip !== 'use' && F.use.size && !F.use.has(p.use)) return false;
  if (skip !== 'body' && F.body.size && !F.body.has(body(p))) return false;
  if (F.ph && !p.ph) return false;
  if (F.st && p.st !== 1 && p.st !== true) return false;
  if (F.q) { const h = [p.n, grp(p), p.iadc, p.th, p.arm, p.op, p.code, num(p.d), p.use, p.desc].join(' ').toLowerCase(); if (!F.q.toLowerCase().split(/\s+/).every(w => h.includes(w))) return false; }
  return true;
}
const sorters = { grp: () => 0, 'd-asc': (a, b) => a.d - b.d, 'd-desc': (a, b) => b.d - a.d, ph: (a, b) => (!!b.ph) - (!!a.ph), st: (a, b) => (b.st ? 1 : 0) - (a.st ? 1 : 0) };
const typeOrder = Object.keys(TYPES);
function list() { const l = P.filter(p => pass(p)); return F.sort === 'grp' ? l.sort((a, b) => ((!!b.ph) - (!!a.ph)) || (typeOrder.indexOf(a.t) - typeOrder.indexOf(b.t))) : l.sort(sorters[F.sort]); }

/* вкладки и подгруппы */
function renderTabs() {
  const c = t => P.filter(p => (!t || p.t === t) && pass(p, 't')).length;
  $('#tabs').innerHTML = `<button class="tab" role="tab" type="button" data-t="" aria-selected="${!F.t}">Все <span>${c('')}</span></button>` + typeOrder.map(t => `<button class="tab" role="tab" type="button" data-t="${t}" aria-selected="${F.t === t}">${TYPES[t]} <span>${c(t)}</span></button>`).join('');
  const gs = [...new Set(P.filter(p => !F.t || p.t === F.t).map(grp))];
  $('#subs').innerHTML = F.t && gs.length > 1 ? `<button class="sub" type="button" data-g="" aria-pressed="${!F.g}">Все<span>${P.filter(p => p.t === F.t && pass(p, 'g')).length}</span></button>` + gs.map(g => `<button class="sub" type="button" data-g="${esc(g)}" aria-pressed="${F.g === g}">${esc(g)}<span>${P.filter(p => grp(p) === g && pass(p, 'g')).length}</span></button>`).join('') : '';
  $('#ttl').textContent = F.t ? (F.g || TYPES[F.t]) : 'Каталог бурового инструмента';
  $('#bcG').innerHTML = F.t ? `<span>/</span> ${esc(TYPES[F.t])}` : '';
  document.title = (F.t ? (F.g || TYPES[F.t]) + ' — каталог' : 'Каталог бурового инструмента') + ' — Перспектива, Красноярск';
}

/* фильтры с количеством; пустые варианты неактивны */
function fr(k, v, label, n, on) { return `<button class="fr" type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}><i></i>${label}<em>${n}</em></button>`; }
function renderFilters() {
  $('#fB').innerHTML = BANDS.map(b => fr('band', b[0], b[1], P.filter(p => pass(p, 'band') && b[2](p.d)).length, F.band.has(b[0]))).join('');
  $('#fR').innerHTML = Object.entries(ROCK).map(([k, v]) => fr('rock', k, v, P.filter(p => pass(p, 'rock') && p.rock.includes(k)).length, F.rock.has(k))).join('');
  $('#fU').innerHTML = USES.map(u => fr('use', u, u, P.filter(p => pass(p, 'use') && p.use === u).length, F.use.has(u))).join('');
  const bodies = [...new Set(P.filter(p => pass(p, 'body')).map(body).filter(Boolean))];
  $('#fO').closest('.fs').hidden = bodies.length < 2 && !F.body.size;
  $('#fO').innerHTML = bodies.map(b => fr('body', b, b, P.filter(p => pass(p, 'body') && body(p) === b).length, F.body.has(b))).join('');
  const ch = [];
  if (F.g) ch.push(['g', '', F.g]);
  F.band.forEach(v => ch.push(['band', v, BANDS.find(b => b[0] === v)[1]]));
  F.rock.forEach(v => ch.push(['rock', v, ROCK[v]]));
  F.use.forEach(v => ch.push(['use', v, v]));
  F.body.forEach(v => ch.push(['body', v, v]));
  if (F.ph) ch.push(['ph', '', 'С фото']); if (F.st) ch.push(['st', '', 'Склад в Красноярске']); if (F.q) ch.push(['q', '', '«' + F.q + '»']);
  $('#chips').innerHTML = ch.map(c => `<span class="chip">${esc(c[2])}<button type="button" data-rm="${c[0]}" data-v="${esc(c[1])}" aria-label="Убрать фильтр ${esc(c[2])}">×</button></span>`).join('');
}

/* карточка товара: одна разметка на оба вида, вид меняет CSS */
function item(p) {
  const c = !!cart[p.id];
  const stock = p.st == null ? `<span class="sk"><i></i>Уточнить</span>` : `<span class="sk ${p.st ? 'on' : ''}"><i></i>${p.st ? 'Склад в Красноярске' : 'Под заказ'}</span>`;
  const price = p.pr ? `<b>${money(p.pr)}</b><small>без НДС</small>` : `<b>По запросу</b><small>предложение за 1 рабочий день</small>`;
  const u = p.art === 'cutter' || unit === 'in' ? '' : ' мм';
  return `<article class="it">
  <button class="ph" type="button" data-open="${p.id}" aria-label="Паспорт: ${esc(p.n)}">${pic(p)}${p.ph ? `<span class="n">${p.ph.n} фото</span>` : ''}</button>
  <div class="nm"><b><a href="#" data-open="${p.id}" style="text-decoration:none">${esc(p.n)}</a></b><small>${p.code} · ${esc(grp(p))}</small>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}</div>
  <div class="spd"><span>Ø ${dia(p)}${u}</span>${p.iadc && p.iadc !== '—' ? `<span>IADC ${esc(p.iadc)}</span>` : ''}${p.rock.length ? `<span>${p.rock.map(r => ROCK[r]).join(', ')}</span>` : ''}</div>
  <div class="sp"><span class="lbl">Ø</span>${dia(p)}${u}</div>
  <div class="sp"><span class="lbl">IADC</span>${esc(p.iadc)}</div>
  <div class="sp stk">${stock}</div>
  <div class="pr">${price}</div>
  <div class="ac"><button class="add ${c ? 'on' : ''}" type="button" data-add="${p.id}" aria-pressed="${c}">${c ? '✓ В заявке' : 'В заявку'}</button><button class="cm ${cmp.includes(p.id) ? 'on' : ''}" type="button" data-cmp="${p.id}" aria-pressed="${cmp.includes(p.id)}">${cmp.includes(p.id) ? '✓ Сравнение' : 'Сравнить'}</button><button class="lk" type="button" data-open="${p.id}">Паспорт</button></div>
</article>`;
}

function render(reset = true) {
  const l = list();
  if (reset) shown = page();
  const r = $('#res');
  r.className = view === 'list' ? 'list' : 'grid ' + view;
  r.innerHTML = l.length ? l.slice(0, shown).map(item).join('') : `<div class="empty"><b>Ничего не нашлось</b>Уберите часть фильтров или опишите задачу в заявке — подберём вручную.<br><br><button class="btn ghost sm" type="button" id="clr2">Сбросить фильтры</button></div>`;
  $('#n').textContent = pz(l.length);
  $('#more').innerHTML = l.length > shown ? `<button class="btn ghost" type="button" id="mb">Показать ещё ${Math.min(page(), l.length - shown)}</button><small>Показано ${shown} из ${l.length}</small>` : (l.length > page() ? `<small>Показаны все ${l.length} позиций</small>` : '');
  $$('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
  renderTabs(); renderFilters(); writeHash();
}
function renderCart() { const n = Object.keys(cart).length; $('#hc').textContent = n; $('#cbn').textContent = pz(n); $('#cb').classList.toggle('show', n > 0); }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }

/* паспорт */
function specs(p) { return [['Артикул', p.code], ['Группа', grp(p)], ['Диаметр', p.art === 'cutter' ? '13,44 мм' : p.d == null ? '—' : num(p.d) + ' мм · ' + inch(p.d)], ['Код IADC', p.iadc], ['Вооружение', p.arm], ['Корпус / опора', p.op], ['Присоединительная резьба', p.th], ['Промывка', p.fl], ['Нагрузка на долото', p.wob === '—' ? '—' : p.wob + ' тс'], ['Частота вращения', p.rpm === '—' ? '—' : p.rpm + ' об/мин'], ['Породы', p.rock.map(r => ROCK[r]).join(', ') || '—'], ['Назначение', p.use], ['Масса', p.kg == null ? 'Уточняется' : num(p.kg) + ' кг'], ['Наличие', p.st == null ? 'Уточняется' : p.st ? 'Склад в Красноярске' : 'Под заказ']]; }
function openQV(id) {
  const p = byId(id), c = !!cart[id];
  $('#qvb').innerHTML = `<div class="qv"><div><div class="qm" id="qm">${pic(p, 1)}</div>${p.ph && p.ph.n > 1 ? `<div class="qt">${Array.from({ length: p.ph.n }, (_, i) => `<button type="button" data-img="${i}" data-pid="${p.id}" aria-pressed="${!i}" aria-label="Фото ${i + 1}">${PH.frame(p, i)}</button>`).join('')}</div>` : ''}</div>
  <div class="qi"><span class="lbl">Паспорт изделия · ${p.code}</span><h2>${esc(p.n)}</h2>${p.desc ? `<p class="qd">${esc(p.desc)}</p>` : ''}<p class="qp">${p.pr ? money(p.pr) + '<small>без НДС</small>' : 'Цена по запросу<small>предложение за 1 рабочий день</small>'}</p>
  <table class="spec"><tbody>${specs(p).map(r => `<tr><th scope="row">${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
  <div class="qb"><button class="btn" type="button" data-add="${id}">${c ? '✓ В заявке' : 'Добавить в заявку'}</button><button class="btn ghost" type="button" data-cmp="${id}">${cmp.includes(id) ? '✓ В сравнении' : 'Сравнить'}</button><a class="btn ghost" href="index.html#request">Перейти к заявке</a></div></div></div>`;
  const d = $('#qv'); if (!d.open) d.showModal();
}

/* сравнение */
function renderCmp() { $$('.cmpN').forEach(e => { e.textContent = cmp.length; }); $('#cmpFab').hidden = !cmp.length; }
function toggleCmp(id) {
  const i = cmp.indexOf(id);
  if (i > -1) { cmp.splice(i, 1); toast('Убрано из сравнения'); }
  else { if (cmp.length >= 4) { toast('Сравнить можно до четырёх позиций'); return; } cmp.push(id); toast('Добавлено к сравнению'); }
  keep('persp-cmp', cmp); renderCmp(); render(false); if ($('#qv').open) openQV(id); if ($('#cmp').open) { cmp.length ? openCmp() : $('#cmp').close(); }
}

let cmpDiff = false;
const cmpMQ = matchMedia('(max-width:760px)');
function cmpMobile(ps, rs) {
  const n = ps.length, rows = cmpDiff ? rs.filter(r => new Set(r.slice(1)).size > 1) : rs;
  return `<div class="cmm" style="--n:${n}"><div class="cmmh"><span class="lbl">Сравнение · ${pz(n)}</span><div class="cmmb"><label class="cmd"><input type="checkbox" data-cdiff ${cmpDiff ? 'checked' : ''}> Только различия</label><button type="button" class="rmall" data-rmall>Очистить</button></div>${n > 2 ? '<p class="cmhint">Листайте вбок, чтобы увидеть все позиции →</p>' : ''}</div>
  <div class="cmg"><div class="cmhd">${ps.map(p => `<div class="cmc"><button type="button" class="rmx" data-rmc="${p.id}" aria-label="Убрать из сравнения: ${esc(p.n)}">×</button><span class="ca">${pic(p)}</span><b>${esc(p.n)}</b></div>`).join('')}</div>
  ${rows.length ? rows.map(r => `<div class="cml${new Set(r.slice(1)).size > 1 ? ' df' : ''}"><span>${r[0]}</span></div><div class="cmr${new Set(r.slice(1)).size > 1 ? ' df' : ''}">${r.slice(1).map(v => `<div class="cmc">${esc(v)}</div>`).join('')}</div>`).join('') : '<div class="cml"><span>Позиции совпадают по всем характеристикам</span></div>'}</div></div>`;
}
function openCmp() {
  if (!cmp.length) return;
  const ps = cmp.map(byId), rs = specs(ps[0]).map((r, i) => [r[0], ...ps.map(p => specs(p)[i][1])]);
  rs.push(['Цена', ...ps.map(p => p.pr ? money(p.pr) : 'По запросу')]);
  $('#cmpBody').innerHTML = `<div class="cmh"><span class="lbl">Сравнение · ${pz(ps.length)}</span><button type="button" class="rmall" data-rmall>Очистить сравнение</button></div><div class="cscr"><table class="cmpt"><thead><tr><th></th>${ps.map(p => `<th scope="col"><div class="ch"><button type="button" class="rmx" data-rmc="${p.id}" aria-label="Убрать из сравнения: ${esc(p.n)}" title="Убрать из сравнения">×</button><span class="ca">${pic(p)}</span>${esc(p.n)}<button type="button" class="rmt" data-rmc="${p.id}">Убрать из сравнения</button></div></th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr class="${new Set(r.slice(1)).size > 1 ? 'df' : ''}"><th scope="row">${r[0]}</th>${r.slice(1).map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="qd">Оранжевым отмечены строки, где модели различаются.</p>`;
  if (cmpMQ.matches) { $('#cmpBody').innerHTML = cmpMobile(ps, rs); $('#cmp').classList.add('m'); } else $('#cmp').classList.remove('m');
  const d = $('#cmp'); if (!d.open) d.showModal();
}
$('#cmpFab').addEventListener('click', openCmp);
$('#cmp').addEventListener('click', e => {
  if (e.target === e.currentTarget || e.target.closest('[data-close]')) { $('#cmp').close(); return; }
  if (e.target.closest('[data-rmall]')) { cmp.length = 0; keep('persp-cmp', cmp); renderCmp(); render(false); $('#cmp').close(); toast('Сравнение очищено'); return; }
  const b = e.target.closest('[data-rmc]'); if (b) toggleCmp(b.dataset.rmc);
});
/* меню на мобильных */
$('#burger').addEventListener('click', () => { const o = document.body.classList.toggle('menu'); $('#burger').setAttribute('aria-expanded', o); });
$$('#mpanel a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu'); });

/* события */
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; F.t = b.dataset.t; F.g = ''; F.body.clear(); render(); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); scrollTo({ top: Math.min(scrollY, $('.lay').offsetTop - 130) }); });
$('#subs').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; F.g = b.dataset.g; render(); });
$('#side').addEventListener('click', e => { const b = e.target.closest('.fr'); if (!b) return; const s = F[b.dataset.k], v = b.dataset.v; s.has(v) ? s.delete(v) : s.add(v); render(); });
$('#fP').addEventListener('change', e => { F.ph = e.target.checked; render(); });
$('#fS').addEventListener('change', e => { F.st = e.target.checked; render(); });
function clearAll() { Object.assign(F, { g: '', ph: false, st: false, q: '' }); ['band', 'rock', 'use', 'body'].forEach(k => F[k].clear()); $('#fP').checked = $('#fS').checked = false; $('#q').value = ''; render(); }
$('#clr').addEventListener('click', clearAll);
$('#chips').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; const k = b.dataset.rm; if (k === 'g') F.g = ''; else if (k === 'ph') { F.ph = false; $('#fP').checked = false; } else if (k === 'st') { F.st = false; $('#fS').checked = false; } else if (k === 'q') { F.q = ''; $('#q').value = ''; } else F[k].delete(b.dataset.v); render(); });
let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { F.q = e.target.value.trim(); render(); }, 180); });
addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); } });
$('#sort').addEventListener('change', e => { F.sort = e.target.value; render(); });
$$('[data-u]').forEach(b => b.addEventListener('click', () => { unit = b.dataset.u; $$('[data-u]').forEach(x => x.setAttribute('aria-pressed', x === b)); render(false); }));
$$('[data-v]').forEach(b => b.addEventListener('click', () => { view = b.dataset.v; keep('persp-cview', view); render(false); }));
document.addEventListener('click', e => {
  if (e.target.closest('#mb')) { shown += page(); render(false); return; }
  if (e.target.closest('#clr2')) { clearAll(); return; }
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openQV(o.dataset.open); return; }
  const m = e.target.closest('[data-cmp]'); if (m) { toggleCmp(m.dataset.cmp); return; }
  const a = e.target.closest('[data-add]'); if (a) { const id = a.dataset.add; if (cart[id]) { delete cart[id]; toast('Убрано из заявки'); } else { cart[id] = 1; toast('Добавлено в заявку: ' + byId(id).code); } keep('persp-cart', cart); renderCart(); render(false); if ($('#qv').open) openQV(id); return; }
  const g = e.target.closest('[data-img]'); if (g) { $('#qm').innerHTML = PH.frame(byId(g.dataset.pid), +g.dataset.img); $$('.qt button').forEach(x => x.setAttribute('aria-pressed', x === g)); }
});
$('#qv').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-close]')) $('#qv').close(); });
$('#fbtn').addEventListener('click', () => $('#side').classList.add('open'));
$('#sx').addEventListener('click', () => $('#side').classList.remove('open'));
addEventListener('hashchange', () => { readHash(); render(); });
addEventListener('storage', e => { if (e.key === 'persp-cmp') { cmp = load('persp-cmp', []).filter(id => byId(id)); renderCmp(); render(false); } if (e.key === 'persp-cart') { cart = load('persp-cart', {}); renderCart(); render(false); } });

$('#cnt').textContent = `${pz(P.length)} в ${typeOrder.length} группах · ${P.filter(p => p.ph).length} с фото · паспорт к каждой позиции`;
$('#cmpBody').addEventListener('change', e => { if (e.target.matches('[data-cdiff]')) { cmpDiff = e.target.checked; openCmp(); } });
cmpMQ.addEventListener('change', () => { if ($('#cmp').open) openCmp(); });
const HP = new URLSearchParams(location.hash.slice(1)).get('p');
readHash(); renderCart(); renderCmp(); render();
if (HP && byId(HP)) openQV(HP);
}

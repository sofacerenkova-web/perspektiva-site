/* Перспектива — логика сайта: ведомость, каталог, подбор, IADC, сравнение, поиск, заявка */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { TYPES, ROCK, USES, P } = window.DATA, ART = window.ART;
const byId = id => P.find(p => p.id === id);
const grp = p => p.grp || TYPES[p.t];
const pic = (p, t, big) => p.ph ? (big ? PH.frame(p, 0, esc(p.n)) : PH.thumb(p, esc(p.n))) : ART[p.art]();

/* ---------- единицы ---------- */
let unit = 'mm';
const inch = mm => { if (mm == null) return ''; const v = mm / 25.4, w = Math.floor(v), f = Math.round((v - w) * 8); const fr = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞']; return (f === 8 ? w + 1 : (w || '')) + (f % 8 ? fr[f] : '') + '″'; };
const num = n => n == null ? '—' : String(n).replace('.', ',');
const dia = p => p.art === 'cutter' ? '13,44' : (unit === 'mm' ? num(p.d) : inch(p.d));
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c); };
const pz = n => plural(n, 'позиция', 'позиции', 'позиций');
const money = n => n.toLocaleString('ru-RU') + ' ₽';

/* ---------- состояние ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let cart = load('persp-cart', {}), cmp = load('persp-cmp', []), view = load('persp-view', 'table');
const F = { t: new Set(), rock: new Set(), use: new Set(), band: '', st: false, q: '', sort: 'pop' };
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400); }

/* ---------- ведомость номенклатуры ---------- */
const CI = { cone: 'tri', pdc: 'pdc', core: 'core', calib: 'stab', hammer: 'dth', sub: 'sub', parts: 'drag' };
const cimg = (k, a) => `<img src="img/cat/${k}.webp" alt="${a}" loading="lazy" decoding="async" width="720" height="720">`;
const VED = [['cone', 'cone', 'Шарошечные долота', 'Твёрдые и перемежающиеся породы, IADC от 1xx до 8xx'], ['pdc', 'pdc5', 'Долота PDC', 'Мягкие и средние породы, длинный рейс на ВЗД'], ['core', 'diamond', 'Коронки и бурголовки', 'Колонковое бурение и отбор керна'], ['calib', 'calib', 'Калибраторы', 'Держат диаметр ствола и центрируют компоновку'], ['hammer', 'hammer', 'Пневмоударники', 'Взрывные скважины на карьерах, вода в скале'], ['sub', 'sub', 'Переводники', 'С любой резьбы на любую, ГОСТ и API'], ['parts', 'cutter', 'Резцы и оснастка', 'Резцы PDC, кернорватели, доски для отворота']];
$('#ved').innerHTML = VED.map((v, i) => { const l = P.filter(p => p.t === v[0] && p.art !== 'cutter'), ds = l.map(p => p.d); return `<button class="nc" type="button" data-t="${v[0]}"><span class="ni">${cimg(CI[v[0]], v[2])}</span><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${v[2]}</b><small>${v[3]}</small><em>${ds.length ? 'Ø ' + num(Math.min(...ds)) + '–' + num(Math.max(...ds)) + ' мм · ' : ''}${pz(P.filter(p => p.t === v[0]).length)}</em></button>`; }).join('') + `<div class="nc hi"><span class="ni">${cimg('tri', 'Шарошечное долото')}</span><span class="n">Подбор</span><b>Не знаете точный тип долота?</b><small>Ответьте на три вопроса о разрезе, и мы покажем подходящий инструмент с объяснением.</small><a class="btn" href="#wizard">Подобрать по породе</a></div>`;
$('#tiles').innerHTML = [['t_groups', '7', 'групп бурового инструмента', ''], ['t_params', '13', 'параметров в паспорте каждой позиции', ''], ['t_ind', '4', 'отрасли: нефть и газ, вода, геологоразведка, карьеры', ''], ['t_day', '1 день', 'на подбор и коммерческое предложение', ' o']].map(t => `<div class="tl${t[3]}"><b>${t[1]}</b><span>${t[2]}</span></div>`).join('');
$('#ved').addEventListener('click', e => { const b = e.target.closest('.nc[data-t]'); if (!b) return; location.href = 'catalog.html#t=' + b.dataset.t; });

/* ---------- фильтры: ведомость с флажками ---------- */
const BANDS = [['0-120', 'до 120'], ['120-170', '120–170'], ['170-250', '170–250'], ['250-999', 'от 250']];
function match(f) {
  return P.filter(p => {
    if (f.t.size && !f.t.has(p.t)) return false;
    if (f.rock.size && !p.rock.some(r => f.rock.has(r))) return false;
    if (f.use.size && !f.use.has(p.use)) return false;
    if (f.st && !p.st) return false;
    if (f.band) { const [a, b] = f.band.split('-').map(Number); if (p.d < a || p.d >= b || p.t === 'parts') return false; }
    if (f.q) { const h = [p.n, TYPES[p.t], p.iadc, p.th, p.arm, p.op, p.code, num(p.d), p.use].join(' ').toLowerCase(); if (!f.q.split(/\s+/).every(w => h.includes(w))) return false; }
    return true;
  });
}
const count = (k, v) => match({ ...F, [k]: k === 'band' ? v : new Set([v]) }).length;
function rows(k, items) {
  return items.map(([v, l]) => { const on = k === 'band' ? F.band === v : F[k].has(v), n = count(k, v); return `<button type="button" class="fr" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}" ${n || on ? '' : 'disabled'}><i class="bx" aria-hidden="true"></i><span>${esc(l)}</span><span class="fn">${n}</span></button>`; }).join('');
}
function renderFilters() {
  $('#fT').innerHTML = rows('t', Object.entries(TYPES));
  $('#fR').innerHTML = rows('rock', Object.entries(ROCK));
  $('#fU').innerHTML = rows('use', USES.map(u => [u, u]));
  $('#fB').innerHTML = rows('band', BANDS.map(([v, l]) => [v, l + ' мм']));
  $('#fS').checked = F.st;
  const any = F.t.size || F.rock.size || F.use.size || F.band || F.st || F.q;
  $('#clearAll').hidden = !any;
}
document.addEventListener('click', e => {
  const c = e.target.closest('.fr[data-k]');
  if (c) { const k = c.dataset.k, v = c.dataset.v; if (k === 'band') F.band = F.band === v ? '' : v; else F[k].has(v) ? F[k].delete(v) : F[k].add(v); renderFilters(); render(); return; }
  if (e.target.closest('#clearAll,#reset')) { F.t.clear(); F.rock.clear(); F.use.clear(); F.band = ''; F.st = false; F.q = ''; $('#q').value = ''; renderFilters(); render(); }
});
$('#fS').addEventListener('change', e => { F.st = e.target.checked; renderFilters(); render(); });
$('#q').addEventListener('input', e => { F.q = e.target.value.trim().toLowerCase().replace(/\./g, ','); renderFilters(); render(); });
$('#sort').addEventListener('change', e => { F.sort = e.target.value; render(); });
$$('[data-u]').forEach(b => b.addEventListener('click', () => { unit = b.dataset.u; $$('[data-u]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dH').textContent = unit === 'mm' ? 'Ø, мм' : 'Ø, дюйм'; render(); renderCart(); }));
$$('[data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; keep('persp-view', view); render(); }));
$('#filtBtn').addEventListener('click', () => document.body.classList.add('fopen'));
$('#filtDone').addEventListener('click', () => { document.body.classList.remove('fopen'); $('#catalog').scrollIntoView(); });

/* ---------- каталог: таблица и листы ---------- */
const stock = p => p.st == null ? `<span class="sk q"><i></i>Уточнить</span>` : `<span class="sk ${p.st ? 'on' : ''}"><i></i>${p.st ? 'Склад в Красноярске' : 'Под заказ'}</span>`;
const acts = p => { const c = !!cart[p.id], m = cmp.includes(p.id); return `<span class="ac"><button type="button" class="lnk ${m ? 'on' : ''}" data-cmp="${p.id}" aria-pressed="${m}">${m ? '✓ В сравнении' : 'Сравнить'}</button><button type="button" class="add ${c ? 'on' : ''}" data-add="${p.id}" aria-pressed="${c}">${c ? '✓ В заявке' : 'В заявку'}</button></span>`; };
const price = p => p.pr ? `${money(p.pr)}<small>без НДС</small>` : `По запросу<small>предложение за 1 рабочий день</small>`;
function rowT(p) {
  return `<tr><td class="tn"><button type="button" data-open="${p.id}" aria-label="Паспорт: ${esc(p.n)}">${pic(p, 1)}</button></td><td class="tnm"><button type="button" data-open="${p.id}">${esc(p.n)}</button><small><span class="mono">${p.code}</span> · ${esc(grp(p))}</small></td><td class="mono r">${dia(p)}</td><td class="mono">${esc(p.iadc)}</td><td class="mono tth">${esc(p.th)}</td><td>${stock(p)}</td><td class="pr r">${price(p)}</td><td class="r">${acts(p)}</td></tr>`;
}
function sheet(p, i) {
  return `<article class="sh"><button class="fig" type="button" data-open="${p.id}" aria-label="Паспорт: ${esc(p.n)}"><span class="cm" aria-hidden="true"></span>${pic(p)}</button><p class="cap">${p.ph ? p.ph.n + ' фото' : 'Схема'} · ${p.code}</p><h3><button type="button" data-open="${p.id}">${esc(p.n)}</button></h3><dl><dt>Ø</dt><dd>${dia(p)}${unit === 'mm' && p.art !== 'cutter' ? ' мм' : ''}</dd><dt>IADC</dt><dd>${esc(p.iadc)}</dd><dt>Резьба</dt><dd>${esc(p.th)}</dd></dl><div class="shf">${stock(p)}<span class="pr">${price(p)}</span></div>${acts(p)}</article>`;
}
const mq = matchMedia('(max-width:760px)');
mq.addEventListener?.('change', () => render());
function render() {
  const l = match(F), vw = mq.matches ? 'sheets' : view;
  if (F.sort === 'd-asc') l.sort((a, b) => a.d - b.d); else if (F.sort === 'd-desc') l.sort((a, b) => b.d - a.d); else if (F.sort === 'st') l.sort((a, b) => (b.st ?? .5) - (a.st ?? .5));
  $('#cnt').textContent = l.length; $('#cntM').textContent = pz(l.length);
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  $('#tbl').hidden = vw !== 'table'; $('#sheets').hidden = vw !== 'sheets';
  const empty = `<div class="empty"><p class="mono">0 позиций</p><h3>Под эти условия в каталоге ничего нет</h3><p>Опишите задачу в заявке: найдём у производителя или предложим замену.</p><button class="btn" type="button" id="reset">Сбросить фильтры</button></div>`;
  // на главной рисуем только видимый вид и первые 40 позиций, остальное — на странице каталога (быстрая загрузка)
  const LIM = 40, ll = l.slice(0, LIM), hidden = matchMedia('(max-width:1060px)').matches;
  $('#tbody').innerHTML = hidden || vw !== 'table' ? '' : ll.map(rowT).join('');
  $('#sheets').innerHTML = hidden || vw !== 'sheets' ? '' : ll.map(sheet).join('');
  $('#empty').innerHTML = !l.length ? empty : l.length > LIM && !hidden ? `<a class="btn cm-all" style="margin-top:24px" href="catalog.html${F.t.size === 1 ? '#t=' + [...F.t][0] : ''}">Показать все ${pz(l.length)} в каталоге →</a>` : '';
  $('#tbl').classList.toggle('none', !l.length);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) { toggleCart(a.dataset.add); return; }
  const m = e.target.closest('[data-cmp]'); if (m) { toggleCmp(m.dataset.cmp); return; }
  const o = e.target.closest('[data-open]'); if (o) openQV(o.dataset.open);
});
function toggleCart(id) {
  if (cart[id]) { delete cart[id]; toast('Убрано из заявки'); } else { cart[id] = 1; toast('Добавлено в заявку'); }
  keep('persp-cart', cart); render(); renderCart(); if ($('#qv').open) openQV(id);
}
function toggleCmp(id) {
  const i = cmp.indexOf(id);
  if (i > -1) cmp.splice(i, 1); else { if (cmp.length >= 4) { toast('Сравнить можно до четырёх позиций'); return; } cmp.push(id); toast('Добавлено к сравнению'); }
  keep('persp-cmp', cmp); render(); renderCmp(); if ($('#qv').open) openQV(id);
}

/* ---------- паспорт изделия ---------- */
function specRows(p) {
  return [['Артикул', p.code], ['Диаметр', p.art === 'cutter' ? '13,44 мм' : p.d == null ? '—' : num(p.d) + ' мм · ' + inch(p.d)], ['Код IADC', p.iadc], ['Вооружение', p.arm], ['Опора / корпус', p.op], ['Присоединительная резьба', p.th], ['Промывка', p.fl], ['Нагрузка на долото', p.wob === '—' ? '—' : p.wob + ' тс'], ['Частота вращения', p.rpm === '—' ? '—' : p.rpm + ' об/мин'], ['Категория пород', p.rock.length ? p.rock.map(r => ROCK[r]).join(', ') : '—'], ['Назначение', p.use], ['Масса', p.kg == null ? 'Уточняется' : num(p.kg) + ' кг'], ['Наличие', p.st == null ? 'Уточняется' : p.st ? 'Склад в Красноярске' : 'Под заказ от производителя']];
}
function openQV(id) {
  const p = byId(id), d = $('#qv'), c = !!cart[id], m = cmp.includes(id);
  $('#qvBody').innerHTML = `<div class="qa${p.imgs ? ' ph' : ''}"><div class="qm" id="qm">${pic(p, 0, 1)}</div>${p.ph && p.ph.n > 1 ? `<div class="qt">${Array.from({ length: p.ph.n }, (_, i) => `<button type="button" data-img="${i}" data-pid="${p.id}" aria-label="Фото ${i + 1}" aria-pressed="${!i}">${PH.frame(p, i)}</button>`).join('')}</div>` : ''}<p class="cap">${p.code} · ${esc(grp(p))}</p></div>
  <div class="qi"><p class="mono lbl">Паспорт изделия</p><h2>${esc(p.n)}</h2>${p.desc ? `<p class="qd">${esc(p.desc)}</p>` : ''}<p class="qp">${p.pr ? money(p.pr) + ' <small>без НДС</small>' : 'Цена по запросу <small>предложение за 1 рабочий день</small>'}</p>
  <table class="spec"><tbody>${specRows(p).map(r => `<tr><th scope="row">${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
  <div class="qb"><button class="btn" type="button" data-add="${id}">${c ? '✓ В заявке' : 'Добавить в заявку'}</button><button class="btn ghost" type="button" data-cmp="${id}">${m ? '✓ В сравнении' : 'Сравнить'}</button><button class="lnk" type="button" data-pass="${id}">Запросить паспорт PDF</button></div>
  </div>`;
  if (!d.open) d.showModal();
}
document.addEventListener('click', e => { const g = e.target.closest('[data-img]'); if (!g) return; $('#qm').innerHTML = PH.frame(byId(g.dataset.pid), +g.dataset.img); $$('.qt button').forEach(b => b.setAttribute('aria-pressed', b === g)); });
document.addEventListener('click', e => { const b = e.target.closest('[data-pass]'); if (!b) return; const p = byId(b.dataset.pass); cart[p.id] = cart[p.id] || 1; keep('persp-cart', cart); const t = $('#task'); if (!t.value.includes(p.code)) t.value = (t.value ? t.value + '\n' : '') + `Нужен паспорт на ${p.code} (${p.n}).`; renderCart(); render(); toast('Запрос паспорта добавлен в заявку'); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

/* ---------- сравнение ---------- */
function renderCmp() { $$('.cmpN').forEach(e => { e.textContent = cmp.length; }); $('#cmpLink').hidden = !cmp.length; const f = $('#cmpFab'); if (f) f.hidden = !cmp.length; }
$('#cmpLink').addEventListener('click', openCmp); $('#cmpFab') && $('#cmpFab').addEventListener('click', openCmp);

let cmpDiff = false;
const cmpMQ = matchMedia('(max-width:760px)');
function cmpMobile(ps, rs) {
  const n = ps.length, rows = cmpDiff ? rs.filter(r => new Set(r.slice(1)).size > 1) : rs;
  return `<div class="cmm" style="--n:${n}"><div class="cmmh"><span class="mono lbl">Сравнение · ${pz(n)}</span><div class="cmmb"><label class="cmd"><input type="checkbox" data-cdiff ${cmpDiff ? 'checked' : ''}> Только различия</label><button type="button" class="rmall" data-rmall>Очистить</button></div>${n > 2 ? '<p class="cmhint">Листайте вбок, чтобы увидеть все позиции →</p>' : ''}</div>
  <div class="cmg"><div class="cmhd">${ps.map(p => `<div class="cmc"><button type="button" class="rmx" data-rmc="${p.id}" aria-label="Убрать из сравнения: ${esc(p.n)}">×</button><span class="ca">${pic(p, 1)}</span><b>${esc(p.n)}</b></div>`).join('')}</div>
  ${rows.length ? rows.map(r => `<div class="cml${new Set(r.slice(1)).size > 1 ? ' df' : ''}"><span>${r[0]}</span></div><div class="cmr${new Set(r.slice(1)).size > 1 ? ' df' : ''}">${r.slice(1).map(v => `<div class="cmc">${esc(v)}</div>`).join('')}</div>`).join('') : '<div class="cml"><span>Позиции совпадают по всем характеристикам</span></div>'}</div></div>`;
}
function openCmp() {
  if (!cmp.length) return;
  const ps = cmp.map(byId), rs = specRows(ps[0]).map((r, i) => [r[0], ...ps.map(p => specRows(p)[i][1])]);
  rs.push(['Цена', ...ps.map(p => p.pr ? money(p.pr) : 'По запросу')]);
  $('#cmpBody').innerHTML = `<div class="cmh"><p class="mono lbl">Сравнение · ${pz(ps.length)}</p><button type="button" class="rmall" data-rmall>Очистить сравнение</button></div><div class="scroll"><table class="cmpt"><thead><tr><th></th>${ps.map(p => `<th scope="col"><div class="ch"><button type="button" class="rmx" data-rmc="${p.id}" aria-label="Убрать из сравнения: ${esc(p.n)}" title="Убрать из сравнения">×</button><span class="ca">${pic(p, 1)}</span>${esc(p.n)}<button type="button" class="rmt" data-rmc="${p.id}">Убрать из сравнения</button></div></th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr class="${new Set(r.slice(1)).size > 1 ? 'df' : ''}"><th scope="row">${r[0]}</th>${r.slice(1).map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="demo">Отмечены строки, где модели различаются.</p>`;
  if (cmpMQ.matches) { $('#cmpBody').innerHTML = cmpMobile(ps, rs); $('#cmp').classList.add('m'); } else $('#cmp').classList.remove('m');
  if (!$('#cmp').open) $('#cmp').showModal();
}
$('#cmpBody').addEventListener('click', e => {
  if (e.target.closest('[data-rmall]')) { cmp.length = 0; keep('persp-cmp', cmp); render(); renderCmp(); $('#cmp').close(); toast('Сравнение очищено'); return; }
  const b = e.target.closest('[data-rmc]'); if (!b) return; toggleCmp(b.dataset.rmc); toast('Убрано из сравнения'); cmp.length ? openCmp() : $('#cmp').close();
});

/* ---------- подбор по породе ---------- */
const W = { rock: '', use: '', band: '' };
const WHY = {
  'М': ['PDC на 3–5 лопастей, резец 13–16 мм', 'Мягкую породу PDC срезает, а шарошка только давит. Проходка за рейс выше, спуско-подъёмов меньше. При жёстком бюджете берут шарошечное с фрезерованным зубом, IADC 1xx.'],
  'С': ['PDC на 5–6 лопастей или шарошечное со вставками IADC 4xx–5xx', 'На однородном песчанике и известняке PDC идёт быстрее и служит дольше. Если в разрезе есть твёрдые пропластки, берите шарошечное со вставками: на ударах оно не теряет вооружение.'],
  'Т': ['Шарошечное со вставками, IADC 6xx–7xx, герметизированная опора', 'Доломит и окремнелые породы бьют по вооружению, резцы PDC на них скалываются. Твердосплавные вставки держат удар. Герметизированная опора не пускает шлам в подшипник, шарошки не клинит.'],
  'К': ['Импрегнированная коронка, долото IADC 8xx или пневмоударник', 'Гранит и кварцит разрушаются только истиранием алмазной матрицей или ударом. Взрывные скважины на карьере быстрее всего бурить пневмоударником. Для керна ставят импрегнированную коронку.']
};
const Q = [['rock', 'Порода в разрезе', Object.entries(ROCK).map(([k, v]) => [k, v, { 'М': 'глины, мергели, суглинок', 'С': 'песчаники, известняки', 'Т': 'доломиты, окремнелые', 'К': 'граниты, кварциты' }[k]])],
  ['use', 'Назначение скважины', USES.map(u => [u, u, ''])],
  ['band', 'Диаметр', BANDS.map(([v, l]) => [v, l + ' мм', ''])]];
function wizRender() {
  $('#wizQ').innerHTML = Q.map(([k, q, o], i) => `<fieldset class="wq"><legend><span class="mono">0${i + 1}</span>${q}</legend>${o.map(x => `<button type="button" class="fr" data-w="${k}" data-v="${esc(x[0])}" aria-pressed="${W[k] === x[0]}"><i class="bx rd" aria-hidden="true"></i><span>${esc(x[1])}</span><span class="fn">${x[2]}</span></button>`).join('')}</fieldset>`).join('');
  const res = $('#wizRes');
  if (!W.rock) { res.innerHTML = `<div><dl class="wst"><dt>Порода</dt><dd>—</dd><dt>Назначение</dt><dd>—</dd><dt>Диаметр</dt><dd>—</dd></dl></div><p class="wr0">Отметьте породу, и здесь появится тип инструмента, объяснение выбора и подходящие позиции из каталога.</p>`; return; }
  const [title, why] = WHY[W.rock];
  const sc = p => (W.use && p.use === W.use ? 2 : 0) + (W.band && (([a, b]) => p.d >= a && p.d < b)(W.band.split('-').map(Number)) ? 2 : 0) + p.st * .5;
  const l = P.filter(p => ['cone', 'pdc', 'core', 'hammer'].includes(p.t) && p.rock.includes(W.rock)).sort((a, b) => sc(b) - sc(a)).slice(0, 3);
  res.innerHTML = `<div><dl class="wst"><dt>Порода</dt><dd>${ROCK[W.rock]}</dd><dt>Назначение</dt><dd>${W.use || '—'}</dd><dt>Диаметр</dt><dd>${W.band ? BANDS.find(b => b[0] === W.band)[1] + ' мм' : '—'}</dd></dl>
   <h3>${title}</h3><p class="why"><span class="mono">Зачем</span>${why}</p></div>
   <div><div class="wl">${l.map(p => `<button type="button" class="wi" data-open="${p.id}">${pic(p, 1)}<span><b>${esc(p.n)}</b><small class="mono">${p.code} · Ø ${num(p.d)} · ${p.st ? 'склад' : 'под заказ'}</small></span></button>`).join('')}</div>
   <button class="btn wide" type="button" id="wizSend">Отправить подборку на расчёт</button></div>`;
  $('#wizSend').addEventListener('click', () => { l.forEach(p => cart[p.id] = cart[p.id] || 1); keep('persp-cart', cart); $('#task').value = `Подбор: породы ${ROCK[W.rock].toLowerCase()}${W.use ? ', ' + W.use.toLowerCase() : ''}${W.band ? ', Ø ' + BANDS.find(b => b[0] === W.band)[1] + ' мм' : ''}.`; renderCart(); render(); $('#request').scrollIntoView(); toast('Подборка добавлена в заявку'); });
}
$('#wizQ').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; W[b.dataset.w] = W[b.dataset.w] === b.dataset.v ? '' : b.dataset.v; wizRender(); });

/* ---------- IADC: выноски от каждого знака ---------- */
function iadcParts(code) {
  const c = code.trim().toUpperCase().replace(/\s/g, '');
  let m = c.match(/^([MS])([1-4])([1-4])([1-4])$/);
  if (m) return [[m[1], 'Корпус', m[1] === 'M' ? 'Матричный: стоек к эрозии, для абразивных пород' : 'Стальной: прочнее на удар, дешевле'], [m[2], 'Плотность резцов', ['', 'Редкая, до 30 резцов: мягкие породы', 'Средняя, 31–40', 'Плотная, 41–50', 'Очень плотная, больше 50: твёрдые породы'][m[2]]], [m[3], 'Размер резцов', ['', 'Больше 24 мм', '14–24 мм', '8–14 мм', 'Меньше 8 мм'][m[3]]], [m[4], 'Профиль торца', ['', 'Плоский', 'Короткий', 'Средний', 'Длинный, параболический'][m[4]]]];
  m = c.match(/^([1-8])([1-4])([1-7])([A-Z]?)$/);
  if (m) {
    const sfx = { G: 'Дополнительная защита калибра', X: 'Клиновидные вставки', Y: 'Конические вставки', C: 'Центральная промывка', A: 'Для бурения с продувкой воздухом', D: 'Для наклонно-направленного бурения', E: 'Удлинённые насадки', J: 'Отклоняющая насадка', S: 'Стандартные фрезерованные зубья', T: 'Двухшарошечное', W: 'Усиленные вставки', R: 'Усиленная сварка для ударного бурения' };
    const r = [[m[1], 'Серия', +m[1] <= 3 ? 'Фрезерованные зубья, ' + ['', 'мягкие', 'средние', 'твёрдые'][m[1]] + ' породы' : 'Твердосплавные вставки, ' + ['', '', '', '', 'очень мягкие', 'мягкие', 'средние', 'твёрдые', 'крепкие'][m[1]] + ' породы'], [m[2], 'Подтип', 'Твёрдость внутри серии: ' + ['', 'мягче', 'мягче средней', 'твёрже средней', 'твёрже'][m[2]]], [m[3], 'Опора', ['', 'Открытая, качения', 'Открытая, для продувки воздухом', 'Открытая, с защитой калибра', 'Герметизированная, качения', 'Герметизированная, качения, защита калибра', 'Герметизированная, скольжения', 'Герметизированная, скольжения, защита калибра'][m[3]]]];
    if (m[4]) r.push([m[4], 'Индекс', sfx[m[4]] || 'Дополнительная особенность конструкции']);
    return r;
  }
  return null;
}
function iadcDraw() {
  const v = $('#iadcIn').value, parts = iadcParts(v), out = $('#iadcOut'), sum = $('#iadcSum'), kind = $('#iadcKind');
  const c = v.trim().toUpperCase();
  $$('.iex').forEach(b => b.classList.toggle('on', b.textContent === c));
  if (!c) { kind.textContent = 'Тип'; kind.classList.remove('on'); sum.textContent = 'Здесь появится описание долота'; out.innerHTML = '<p class="iempty">Начните вводить код слева или нажмите на пример.</p>'; return; }
  if (!parts) { kind.textContent = 'Тип'; kind.classList.remove('on'); sum.textContent = 'Код не распознан'; out.innerHTML = '<p class="ierr">Проверьте знаки. У шарошечных долот <b>три цифры и буква</b> (637G), у PDC <b>буква и три цифры</b> (S233). Буквы O и цифру 0 в кодах не используют.</p>'; return; }
  const pdc = /^[MS]/.test(c);
  kind.textContent = pdc ? 'PDC' : 'Шарошечное'; kind.classList.add('on');
  sum.textContent = pdc ? `Долото PDC, ${parts[0][2].split(':')[0].toLowerCase()} корпус, профиль: ${parts[3][2].toLowerCase()}` : `Шарошечное долото: ${parts[0][2].toLowerCase()}. Опора: ${parts[2][2].toLowerCase()}`;
  out.innerHTML = parts.map((p, i) => `<div class="ir" style="--i:${i}"><span class="ch">${esc(p[0])}</span><div><small>${i + 1}-й знак · ${p[1]}</small><b>${p[2]}</b></div></div>`).join('');
}
$('#iadcIn').addEventListener('input', iadcDraw);
$('#iadcIn').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$$('.iex').forEach(b => b.addEventListener('click', () => { $('#iadcIn').value = b.textContent; iadcDraw(); }));
$('#iadcIn').value = '637G';

/* ---------- поиск ---------- */
const SECT = [['Номенклатура', '#ved-s'], ['Каталог', 'catalog.html'], ['Подбор по породе', '#wizard'], ['Расшифровка IADC', '#iadc'], ['Как работаем', '#how'], ['Отгрузка', '#geo'], ['Вопросы', '#faq'], ['Заявка', '#request']];
let ki = 0, kl = [];
function kRender() {
  const q = $('#kq').value.trim().toLowerCase().replace(/\./g, ',');
  const pr = P.filter(p => !q || [p.n, p.iadc, p.th, p.code, TYPES[p.t]].join(' ').toLowerCase().includes(q)).slice(0, 7).map(p => ({ g: 'Каталог', l: p.n, s: `${p.code} · Ø ${num(p.d)}${p.iadc !== '—' ? ' · IADC ' + p.iadc : ''}`, go: () => openQV(p.id), art: p.art, p }));
  const se = SECT.filter(s => !q || s[0].toLowerCase().includes(q)).map(s => ({ g: 'Разделы', l: s[0], s: '', go: () => s[1].startsWith('#') ? document.querySelector(s[1]).scrollIntoView() : (location.href = s[1]) }));
  kl = [...pr, ...se]; ki = Math.min(ki, Math.max(kl.length - 1, 0));
  let g = '';
  $('#kres').innerHTML = kl.length ? kl.map((r, i) => (r.g !== g ? `<li class="kg mono">${(g = r.g)}</li>` : '') + `<li><button type="button" class="ki" data-i="${i}" aria-selected="${i === ki}"><span class="ka">${r.p ? pic(r.p, 1) : '§'}</span><span><b>${esc(r.l)}</b>${r.s ? `<small class="mono">${esc(r.s)}</small>` : ''}</span></button></li>`).join('') : `<li class="kn">По запросу «${esc(q)}» ничего нет. Опишите позицию в заявке, найдём.</li>`;
}
function kOpen() { $('#kq').value = ''; ki = 0; kRender(); $('#k').showModal(); $('#kq').focus(); }
function kGo(i) { const r = kl[i]; if (!r) return; $('#k').close(); r.go(); }
$('#kq').addEventListener('input', () => { ki = 0; kRender(); });
$('#kq').addEventListener('keydown', e => { if (e.key === 'ArrowDown') { ki = Math.min(ki + 1, kl.length - 1); kRender(); e.preventDefault(); } if (e.key === 'ArrowUp') { ki = Math.max(ki - 1, 0); kRender(); e.preventDefault(); } if (e.key === 'Enter') { kGo(ki); e.preventDefault(); } });
$('#kres').addEventListener('click', e => { const b = e.target.closest('.ki'); if (b) kGo(+b.dataset.i); });
$$('[data-k-open]').forEach(b => b.addEventListener('click', kOpen));
addEventListener('keydown', e => { if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { e.preventDefault(); kOpen(); } });

/* ---------- заявка ---------- */
const today = new Date(), dd = String(today.getDate()).padStart(2, '0') + '.' + String(today.getMonth() + 1).padStart(2, '0') + '.' + today.getFullYear();
$('#stDate').textContent = dd;
function renderCart() {
  const ids = Object.keys(cart).filter(byId), n = ids.length;
  $$('.cartN').forEach(e => { e.textContent = n; });
  $('#picked').innerHTML = n ? `<table class="pkt"><tbody>${ids.map((id, i) => { const p = byId(id); return `<tr><td class="mono">${i + 1}</td><td><b>${esc(p.n)}</b><small class="mono">${p.code} · Ø ${dia(p)}</small></td><td><label class="sr-only" for="qty-${id}">Количество, шт</label><input id="qty-${id}" type="number" min="1" value="${cart[id]}" data-qty="${id}"> шт</td><td><button type="button" class="lnk" data-rm="${id}">Убрать</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="none">Позиции не выбраны. Добавьте их из каталога или опишите задачу ниже.</p>';
}
$('#picked').addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { delete cart[r.dataset.rm]; keep('persp-cart', cart); renderCart(); render(); } });
$('#picked').addEventListener('change', e => { const q = e.target.dataset.qty; if (q) { cart[q] = Math.max(1, parseInt(e.target.value) || 1); keep('persp-cart', cart); } });
let lastText = '';
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const v = i => $('#' + i).value.trim(), setE = (i, m) => { const f = $('#f-' + i); f.classList.toggle('bad', !!m); f.querySelector('.err').textContent = m || ''; };
  let ok = true;
  if (!v('name')) { setE('name', 'Укажите, как к вам обращаться'); ok = false; } else setE('name');
  if (v('phone').replace(/\D/g, '').length < 10) { setE('phone', 'Нужен номер из 10–11 цифр'); ok = false; } else setE('phone');
  if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) { setE('email', 'Проверьте адрес, например snab@company.ru'); ok = false; } else setE('email');
  if (!ok) { $('#form .bad input')?.focus(); return; }
  const items = Object.keys(cart).filter(byId).map(id => `• ${byId(id).code} ${byId(id).n}: ${cart[id]} шт.`);
  lastText = `Заявка с сайта «Перспектива», ${dd}\nИмя: ${v('name')}\nКомпания: ${v('org') || '—'}\nТелефон: ${v('phone')}\nПочта: ${v('email') || '—'}\nПозиции:\n${items.join('\n') || '—'}\nЗадача: ${v('task') || '—'}`;
  $('#ok').hidden = false; $('#ok').scrollIntoView({ block: 'nearest' });
  ['name', 'org', 'phone', 'email', 'task'].forEach(i => $('#' + i).value = '');
});
$('#copyReq').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lastText); toast('Текст заявки скопирован'); } catch (e) { toast('Не удалось скопировать, выделите текст вручную'); } });

/* ---------- FAQ ---------- */
const FAQ = [['Работаете с юрлицами и ИП?', 'Да. Договор поставки, счёт с НДС, УПД. К каждой позиции прикладываем паспорт и сертификат.'], ['Не знаю точный тип долота. Что прислать?', 'Диаметр, разрез скважины и модель станка. Хватит и фото старого долота с маркировкой. Предложим два варианта и объясним разницу.'], ['Что есть на складе в Красноярске?', 'Ходовые диаметры шарошечных долот и PDC, коронки, переводники. Остальное везём от производителя, срок указываем в коммерческом предложении.'], ['Как доставляете на удалённые объекты?', 'Транспортной компанией до базы, по зимнику и в навигацию, срочно авиа. Способ выбираем по вашему объекту и сроку.'], ['Что написано в паспорте?', 'Рекомендуемая нагрузка на долото, обороты, расход промывочной жидкости, присоединительная резьба. Паспорт можно запросить из карточки товара.'], ['Чем PDC лучше шарошечного?', 'На однородных мягких и средних породах PDC даёт больше проходки за рейс. На твёрдом и перемежающемся разрезе шарошечное со вставками живёт дольше.'], ['Выкупаете отработанный инструмент?', 'Да. Отработанные долота, лом твёрдого сплава и быстрорежущей стали. Сумму можно зачесть в новую поставку.'], ['Изготавливаете по чертежам?', 'Да: переводники, расширители, калибраторы. Пришлите чертёж или образец, посчитаем срок и цену.']];
$('#qs').innerHTML = FAQ.map((f, i) => `<details${i ? '' : ' open'}${i > 4 ? ' class="xq"' : ''}><summary><span class="mono">${String(i + 1).padStart(2, '0')}</span>${f[0]}<i aria-hidden="true"></i></summary><p>${f[1]}</p></details>`).join('');

/* ---------- меню, активный раздел, чертёжные линии ---------- */
$$('[data-burger]').forEach(b => b.addEventListener('click', () => { const o = document.body.classList.toggle('menu'); $$('[data-burger]').forEach(x => x.setAttribute('aria-expanded', o)); }));
$$('#mpanel a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu', 'fopen'); });
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 140), { passive: true });
$('#barX').addEventListener('click', () => $('#bar').classList.add('off'));
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Скопировано: ' + b.dataset.copy); } catch (e) { toast(b.dataset.copy); } }));
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach(el => rv.observe(el));
let hi = 0, ht;
function hsShow(n) { hi = (n + VED.length) % VED.length; $('#hsN').innerHTML = `<b>${String(hi + 1).padStart(2, '0')}</b> / ${String(VED.length).padStart(2, '0')}`; $('#hsT').textContent = VED[hi][2]; clearTimeout(ht); ht = setTimeout(() => hsShow(hi + 1), 5000); }
$('#hsP').addEventListener('click', () => hsShow(hi - 1)); $('#hsX').addEventListener('click', () => hsShow(hi + 1));
$('#hsT').addEventListener('click', () => { location.href = 'catalog.html#t=' + VED[hi][0]; });
hsShow(0);
const links = $$('.sticky ul a, .t2 ul a');
const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
['ved-s', 'catalog', 'wizard', 'iadc', 'how', 'faq'].forEach(id => so.observe(document.getElementById(id)));
const dr = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('drawn'); dr.unobserve(e.target); } }), { threshold: .3 });
$$('.draw').forEach(el => dr.observe(el));
addEventListener('claude:export', e => e.detail?.setRows?.('#tbody', P.map(p => ({ 'Артикул': p.code, 'Наименование': p.n, 'Диаметр, мм': num(p.d), 'IADC': p.iadc, 'Резьба': p.th, 'Цена': p.pr ? money(p.pr) : 'По запросу' }))));

/* ---------- мобильный мини-каталог и точки пролистывания ---------- */
(() => {
  const m = $('#catMini'); if (!m) return;
  const fill = () => {
  const real = P.filter(p => p.ph), pick = [0, 6, 16, 30, 45, 60, 70, 80].map(i => real[Math.min(i, real.length - 1)]).filter((p, i, a) => a.indexOf(p) === i);
  m.innerHTML = `<div class="cm-row">${pick.map(p => `<button class="cm-it" type="button" data-open="${p.id}">${pic(p)}<b>${esc(p.n)}</b><small>${p.code} · Ø ${num(p.d)} мм</small></button>`).join('')}</div><a class="btn cm-all" href="catalog.html">Весь каталог — ${pz(P.length)} →</a>`; };
  if ('IntersectionObserver' in window) { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); fill(); } }, { rootMargin: '600px 0px' }); o.observe(m); } else fill();
  ['.ncg', '.rg', '.sg', '.wzq', '.tlh'].forEach(sel => { const row = $(sel); if (!row) return; const h = document.createElement('div'); h.className = 'swhint'; row.after(h);
    const draw = () => { const n = row.children.length; if (!n) return; const w = row.children[0].getBoundingClientRect().width + 12, k = Math.round(row.scrollLeft / w); h.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === Math.min(k, n - 1) ? 'on' : ''}"></i>`).join('') + '<span>листайте</span>'; };
    row.addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true }); new MutationObserver(draw).observe(row, { childList: true }); draw(); });
})();
if (FAQ.length > 5) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost qmore'; b.textContent = `Ещё ${FAQ.length - 5} вопросов`; $('#qs').after(b); b.addEventListener('click', () => { $('#qs').classList.add('all'); b.remove(); }); }
renderFilters(); render(); renderCart(); renderCmp(); wizRender(); iadcDraw();
matchMedia('(max-width:1060px)').addEventListener('change', render);
$('#cmpBody').addEventListener('change', e => { if (e.target.matches('[data-cdiff]')) { cmpDiff = e.target.checked; openCmp(); } });
cmpMQ.addEventListener('change', () => { if ($('#cmp').open) openCmp(); });
}

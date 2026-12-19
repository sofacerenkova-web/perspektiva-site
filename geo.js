/* Карта отгрузок на данных Natural Earth (geo-data.js): маршруты, точки, фильтры, карточка направления */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const box = $('#geoMap'), G = window.GEO; if (!box || !G) throw 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const km = ([a, b], [c, d]) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return Math.round(6371 * 2 * Math.asin(Math.sqrt(x)) / 10) * 10; };
const f1 = v => v.toFixed(1);
const HUBLL = [56.01, 92.87], HUB = G.pts.hub;
const MODES = { tk: ['ТК', 'Автотранспорт до базы или терминала'], av: ['Авиа', 'Самолёт или вертолёт, когда наземной дороги нет'], zm: ['Зимник', 'По зимней дороге в сезон, к окну завоза'], nv: ['Навигация', 'По Енисею в навигацию, с попутным грузом'] };
// название, описание, ключ точки, широта/долгота, способы, сторона подписи, сдвиг подписи
const DEST = [
  ['Ачинск', 'Город, нефтепереработка', 'Ачинск', [56.27, 90.5], ['tk'], 'l', -6],
  ['Шарыпово', 'Город, угледобыча', 'Шарыпово', [55.54, 89.18], ['tk'], 'l', 8],
  ['Лесосибирск · Енисейск', 'Города на Енисее', 'Лесосибирск', [58.3, 92.35], ['tk', 'nv'], 'l', 0],
  ['Богучаны · Кодинск', 'Нижнее Приангарье', 'Богучаны', [58.45, 98.2], ['tk'], 'r', 0],
  ['Байкит · Юрубчен', 'Эвенкия, нефтяные месторождения', 'Байкит', [61.67, 96.37], ['av', 'zm'], 'r', 0],
  ['Тура', 'Эвенкия', 'Тура', [64.28, 100.22], ['av', 'zm'], 'r', 0],
  ['Туруханск', 'Нижнее течение Енисея', 'Туруханск', [65.79, 87.96], ['av', 'zm', 'nv'], 'r', 0],
  ['Ванкор', 'Нефтегазовые месторождения', 'Ванкор', [67.8, 83.5], ['av', 'zm'], 'l', 0],
  ['Игарка', 'Порт на Енисее', 'Игарка', [67.47, 86.58], ['av', 'nv'], 'r', 0],
  ['Норильск · Дудинка', 'Таймыр, горнорудные предприятия', 'Норильск', [69.37, 87.2], ['av', 'nv'], 'r', 0],
  ['Хатанга', 'Восточный Таймыр', 'Хатанга', [71.98, 102.47], ['av'], 'r', 0]
].map((d, i) => ({ id: i, n: d[0], t: d[1], k: d[2], ll: d[3], m: d[4], side: d[5], dy: d[6], p: G.pts[d[2]], km: km(HUBLL, d[3]) }));

function route(d, mode) {
  const [hx, hy] = HUB, [x, y] = d.p;
  if (mode === 'nv') { const a = G.yen.slice(0, (G.yi[d.k] ?? 0) + 1); return 'M' + a.map(q => q.join(' ')).join('L') + `L${x} ${y}`; }
  const dx = x - hx, dy = y - hy, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const k = mode === 'av' ? .22 : mode === 'zm' ? -.12 : .04;
  return `M${hx} ${hy} Q${f1(hx + dx / 2 + nx * len * k)} ${f1(hy + dy / 2 + ny * len * k)} ${x} ${y}`;
}
const [vx, vy, vw, vh] = [-700, -928, 1400, 1514]; // стартовый кадр; дальше подгоняется под размер блока
const SEA = [-2600, -2400, 5200, 4800], BASE = [-640, -905, 1280, 1440];
const lab = (cls, t, x, y, a = 'middle', extra = '') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}" ${extra}>${t}</text>`;
const svg = `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-labelledby="geoT" preserveAspectRatio="xMidYMid meet"><title id="geoT">Карта отгрузок по Красноярскому краю из Красноярска</title>
<defs>
 <clipPath id="vbc"><rect x="${SEA[0]}" y="${SEA[1]}" width="${SEA[2]}" height="${SEA[3]}"/></clipPath>
 <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2142"/><stop offset=".5" stop-color="#11213f"/><stop offset="1" stop-color="#0f1c38"/></linearGradient>
 <linearGradient id="kf" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#22335a"/><stop offset="1" stop-color="#18264a"/></linearGradient>
 <pattern id="wave" width="14" height="6" patternUnits="userSpaceOnUse"><path d="M0 3q3.5-3 7 0t7 0" fill="none" stroke="rgba(120,160,220,.09)" stroke-width=".8"/></pattern>
 <filter id="kglow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feFlood flood-color="#dd5b22" flood-opacity=".35"/><feComposite operator="in" in2="SourceAlpha"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity=".55"/></filter>
 <radialGradient id="hubg"><stop offset="0" stop-color="#dd5b22" stop-opacity=".5"/><stop offset="1" stop-color="#dd5b22" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#vbc)">
 <rect x="${SEA[0]}" y="${SEA[1]}" width="${SEA[2]}" height="${SEA[3]}" fill="#11213f"/><rect x="${SEA[0]}" y="${SEA[1]}" width="${SEA[2]}" height="${SEA[3]}" fill="url(#wave)"/>
 <path class="land" d="${G.land}"/>
 <path class="kraiS" d="${G.krai}" filter="url(#sh)"/>
 <path class="krai" d="${G.krai}"/>
 <path class="lakes" d="${G.lakes}"/>
 <g class="grat">${G.grat.map(d => `<path d="${d}"/>`).join('')}</g>
 <path class="brd" d="${G.borders}"/><path class="cbrd" d="${G.foreign}"/>
 <g class="riv">${G.rivers.map(r => `<path class="${r.w > 2 ? 'big' : r.w > 1.3 ? 'mid' : 'sm'}" d="${r.d}"/>`).join('')}</g>
 <path class="kraiO" d="${G.krai}"/>
 <path class="arc" d="${G.arc}"/>
 <g class="tl">${G.labels.sea.map(l => lab('sea', l[0], l[1], l[2])).join('')}${G.labels.mnt.map(l => lab('mnt', l[0], l[1], l[2])).join('')}${G.labels.cty.map(l => lab('rg', l[0].toUpperCase(), l[1], l[2])).join('')}${G.regs.map(l => lab('rg', l[0].toUpperCase(), l[1], l[2])).join('')}${lab('kname', 'КРАСНОЯРСКИЙ КРАЙ', G.kname[0], G.kname[1])}${lab('arcl', 'Северный полярный круг', G.arcl[0], G.arcl[1] - 6)}${G.rl.map(r => lab('rl', r[0], r[1], r[2] - 5, 'middle', `transform="rotate(${r[3]} ${r[1]} ${r[2]})"`)).join('')}</g>
 <g class="gl">${G.gl.map(l => lab('', l[0], l[1], l[2], 'start')).join('')}</g>
</g>
<g class="routes">${DEST.map(d => d.m.map(m => `<path class="rt ${m}" data-d="${d.id}" data-m="${m}" d="${route(d, m)}" id="r${d.id}${m}"/>`).join('')).join('')}</g>
<g class="movers">${reduce ? '' : DEST.map(d => d.m.map((m, j) => `<circle class="mv ${m}" data-d="${d.id}" data-m="${m}" r="5"><animateMotion dur="${(3 + d.km / 500 + j * .6).toFixed(1)}s" repeatCount="indefinite" begin="${(-(d.id * .41 + j)).toFixed(1)}s"><mpath href="#r${d.id}${m}"/></animateMotion></circle>`).join('')).join('')}</g>
<g class="hub"><circle cx="${HUB[0]}" cy="${HUB[1]}" r="90" fill="url(#hubg)"/><circle class="pulse" cx="${HUB[0]}" cy="${HUB[1]}" r="18"/><circle class="pulse p2" cx="${HUB[0]}" cy="${HUB[1]}" r="18"/><rect x="${HUB[0] - 12}" y="${HUB[1] - 12}" width="24" height="24" transform="rotate(45 ${HUB[0]} ${HUB[1]})" fill="#dd5b22" stroke="#fff" stroke-width="1.5"/>${lab('hn', 'КРАСНОЯРСК', HUB[0] + 28, HUB[1] + 9, 'start')}${lab('hk', 'склад · точка отгрузки', HUB[0] + 28, HUB[1] + 32, 'start')}</g>
<g class="pts">${DEST.map(d => { const [x, y] = d.p, l = d.side === 'l', tx = x + (l ? -22 : 22); return `<g class="pt" data-d="${d.id}" tabindex="0" role="button" aria-label="${d.n}, ${d.km} км по прямой"><circle class="hit" cx="${x}" cy="${y}" r="26"/><circle class="ring" cx="${x}" cy="${y}" r="13"/><circle class="dot" cx="${x}" cy="${y}" r="6.5"/>${lab('pn', d.n.toUpperCase(), tx, f1(y - 1 + d.dy * 1.8), l ? 'end' : 'start')}${lab('pk', d.km.toLocaleString('ru-RU') + ' км', tx, f1(y + 20 + d.dy), l ? 'end' : 'start')}</g>`; }).join('')}</g>
<g class="scale" id="gScale">${(() => { const w = 300 * G.K, x = -w, y = 0; return `<path d="M${x} ${y}h${w}M${x} ${y - 5}v10M${x + w / 2} ${y - 3}v6M${x + w} ${y - 5}v10"/>${lab('', '0', x, y - 10)}${lab('', '150', x + w / 2, y - 10)}${lab('', '300 км', x + w, y - 10)}`; })()}</g>
<g class="compass" id="gComp" transform="translate(${vx + vw - 80} ${vy + 90})"><circle r="34"/><path d="M0 -28L8 0L0 28L-8 0Z"/><path class="n" d="M0 -28L8 0L-8 0Z"/><text y="-44" text-anchor="middle">С</text></g>
</svg>`;
box.insertAdjacentHTML('afterbegin', '<div class="g3">' + svg + '</div>');
let sel = null;
const g3 = box.querySelector('.g3'), svgEl = g3.querySelector('svg');
// кадр под размер блока: край всегда целиком, свободное место заполняет окружающая карта
let VB = [vx, vy, vw, vh];
function fit() {
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  const a = W / H, [bx, by, bw, bh] = matchMedia('(max-width:760px)').matches ? [-625, -900, 1185, 1440] : BASE;
  const vb = a > bw / bh ? [bx - (bh * a - bw) / 2, by, bh * a, bh] : [bx, by - (bw / a - bh) / 2, bw, bw / a];
  // плоскость карты больше блока (inset -35%), чтобы при наклоне не было видно её краёв
  const e = Math.max(0, (g3.offsetWidth / W - 1) / 2); VB =  // запас плоскости считается по фактическому размеру слоя карты
   [vb[0] - vb[2] * e, vb[1] - vb[3] * e, vb[2] * (1 + 2 * e), vb[3] * (1 + 2 * e)];
  svgEl.setAttribute('viewBox', VB.map(f1).join(' '));
  const u = vb[2] / W;
  $('#gScale').setAttribute('transform', `translate(${f1(vb[0] + vb[2] - 40 * u)} ${f1(vb[1] + vb[3] - 40 * u)})`);
  $('#gComp').setAttribute('transform', `translate(${f1(vb[0] + vb[2] - 60 * u)} ${f1(vb[1] + 90 * u)})`);
  if (sel !== null) tilt();
}
// 3D-разворот к выбранному маршруту
function tilt() {
  box.classList.toggle('t3on', sel !== null && !reduce);
  if (sel === null || reduce) { g3.style.transform = ''; g3.classList.remove('t3'); return; }
  const d = DEST[sel], W = box.clientWidth, H = box.clientHeight, GW = g3.offsetWidth, ox = g3.offsetLeft, oy = g3.offsetTop, k = GW / VB[2];
  const P = q => [(q[0] - VB[0]) * k, (q[1] - VB[1]) * k];  // координаты в плоскости .g3
  const [hx, hy] = P(HUB), [dx, dy] = P(d.p);
  const mx = hx + (dx - hx) * .5, my = hy + (dy - hy) * .5, L = Math.hypot(dx - hx, dy - hy);
  const card = innerWidth >= 1061 ? 320 : 0, cx = (W - card) / 2, cy = H * .54;  // центр свободной части блока, левее карточки
  const s = Math.max(1.1, Math.min(1.9, Math.min(W - card, H) * .5 / Math.max(L, 1)));
  let phi = -90 - Math.atan2(dy - hy, dx - hx) * 180 / Math.PI; phi = ((phi + 540) % 360) - 180; phi = Math.max(-32, Math.min(32, phi));
  g3.style.transformOrigin = `${f1(mx)}px ${f1(my)}px`;
  g3.style.transform = `translate(${f1(cx - ox - mx)}px, ${f1(cy - oy - my)}px) rotateX(44deg) rotateZ(${f1(phi)}deg) scale(${s.toFixed(2)})`;
  g3.classList.add('t3');
}
// светящаяся линия, которая прорисовывает выбранный путь
const drawG = document.createElementNS('http://www.w3.org/2000/svg', 'g'); drawG.setAttribute('class', 'rtd'); svgEl.querySelector('.routes').before(drawG);
function drawRoute() {
  drawG.innerHTML = '';
  if (sel === null) return;
  DEST[sel].m.filter(m => on.has(m)).forEach((m, i) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', route(DEST[sel], m)); p.setAttribute('pathLength', '1'); p.setAttribute('class', m); p.style.animationDelay = (500 + i * 220) + 'ms'; drawG.append(p); });
}
new ResizeObserver(fit).observe(box);

// фильтры, список, цифры
const on = new Set(Object.keys(MODES));
$('#geoModes').innerHTML = Object.entries(MODES).map(([k, v]) => `<button type="button" class="gm ${k}" data-m="${k}" aria-pressed="true"><i aria-hidden="true"></i>${v[0]}<span class="mono">${DEST.filter(d => d.m.includes(k)).length}</span></button>`).join('');
$('#geoList').innerHTML = DEST.slice().sort((a, b) => a.km - b.km).map(d => `<li><button type="button" class="gli" data-d="${d.id}"><span><b>${d.n}</b><small>${d.t}</small></span><span class="glm">${d.m.map(m => `<i class="${m}" title="${MODES[m][0]}"></i>`).join('')}</span><span class="mono">${d.km.toLocaleString('ru-RU')} км</span></button></li>`).join('');
$('#geoStats').innerHTML = `<div><b>${DEST.length}</b><span>направлений отгрузки</span></div><div><b>${Math.max(...DEST.map(d => d.km)).toLocaleString('ru-RU')} км</b><span>самая дальняя точка по прямой</span></div><div><b>4</b><span>способа доставки</span></div>`;

function apply() {
  box.classList.toggle('has-sel', sel !== null);
  $$('#geoMap .rt, #geoMap .mv').forEach(e => { const vis = on.has(e.dataset.m), act = sel !== null && +e.dataset.d === sel; e.classList.toggle('off', !vis); e.classList.toggle('act', vis && act); });
  $$('#geoMap .pt').forEach(p => { const d = DEST[p.dataset.d], vis = d.m.some(m => on.has(m)); p.classList.toggle('off', !vis); p.classList.toggle('act', sel === d.id); p.classList.toggle('dim', sel !== null && sel !== d.id); });
  $$('.gli').forEach(b => { const d = DEST[b.dataset.d]; b.classList.toggle('act', sel === d.id); b.parentElement.hidden = !d.m.some(m => on.has(m)); });
  const c = $('#geoCard');
  tilt(); drawRoute();
  if (sel === null) { c.hidden = true; return; }
  const d = DEST[sel];
  c.hidden = false;
  c.innerHTML = `<button type="button" class="gx" aria-label="Закрыть">×</button><span class="lbl">${d.t}</span><h3>${d.n}</h3><p class="gk"><b class="mono">${d.km.toLocaleString('ru-RU')} км</b> по прямой от склада в Красноярске · ${d.ll[0].toFixed(1).replace('.', ',')}° с. ш., ${d.ll[1].toFixed(1).replace('.', ',')}° в. д.</p><ul>${d.m.map(m => `<li class="${m}"><i></i><span><b>${MODES[m][0]}</b>${MODES[m][1]}</span></li>`).join('')}</ul><button type="button" class="btn wide" data-req="${d.id}">Запросить доставку сюда</button>`;
}
function pick(id) { if (matchMedia('(max-width:760px)').matches) return; sel = sel === id ? null : id; apply(); }
box.addEventListener('click', e => { const p = e.target.closest('.pt'); if (p) pick(+p.dataset.d); else if (!e.target.closest('#geoCard') && sel !== null) { sel = null; apply(); } });
box.addEventListener('keydown', e => { const p = e.target.closest('.pt'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+p.dataset.d); } });
box.addEventListener('pointerover', e => { const p = e.target.closest('.pt'); $$('#geoMap .rt').forEach(r => r.classList.toggle('hov', !!p && r.dataset.d === p.dataset.d)); });
$('#geoList').addEventListener('click', e => { const b = e.target.closest('.gli'); if (b) { pick(+b.dataset.d); if (innerWidth < 1061 && sel !== null) box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } });
$('#geoModes').addEventListener('click', e => { const b = e.target.closest('.gm'); if (!b) return; const m = b.dataset.m; on.has(m) && on.size > 1 ? on.delete(m) : on.add(m); $$('.gm').forEach(x => x.setAttribute('aria-pressed', on.has(x.dataset.m))); apply(); });
$('#geoCard').addEventListener('click', e => {
  if (e.target.closest('.gx')) { sel = null; apply(); return; }
  const r = e.target.closest('[data-req]'); if (!r) return; const d = DEST[r.dataset.req], t = $('#task');
  if (t) t.value = (t.value ? t.value + '\n' : '') + `Доставка: ${d.n} (${d.m.map(m => MODES[m][0]).join(', ')}).`;
  $('#request')?.scrollIntoView();
});
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { box.classList.add('drawn'); o.disconnect(); } }, { threshold: .2 }).observe(box);
apply();
}

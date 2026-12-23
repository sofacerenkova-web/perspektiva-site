/* Фото позиций: у каждой позиции все кадры в одной ленте img/s/<id>.webp, превью карточек — img/t/<id>.webp (лёгкие, грузятся по мере прокрутки) */
const PHV = '12230903'; // версия фото: меняется при каждом обновлении, чтобы телефон не брал старый атлас из кэша
window.PH = {
  thumb(p, alt) { const A = window.ATLAS; if (A && p.ph.a != null && !/github\.io$/.test(location.hostname)) { const c = p.ph.a % A.c, r = Math.floor(p.ph.a / A.c); return `<span class="pt" role="img" aria-label="${alt || ''}" style="background-image:url(img/atlas.webp?v=${PHV});background-size:${A.c * 100}% ${A.r * 100}%;background-position:${c / (A.c - 1) * 100}% ${r / (A.r - 1) * 100}%"></span>`; } return `<img class="pt" src="img/t/${p.id}.webp?v=${PHV}" alt="${alt || ''}" width="320" height="320" loading="lazy" decoding="async">`; },
  frame(p, k, alt) { const n = p.ph.n, pos = `background-size:${n * 100}% 100%;background-position:${n > 1 ? k / (n - 1) * 100 : 0}% 0`; const B = window.PHB; if (B && B[p.id] != null && !/github\.io$/.test(location.hostname)) { setTimeout(window.PH.fill); return `<span class="pf" role="img" aria-label="${alt || ''}" data-b="${p.id}" style="${pos}"></span>`; } return `<span class="pf" role="img" aria-label="${alt || ''}" style="background-image:url(img/s/${p.id}.webp?v=${PHV});${pos}"></span>`; },
  // артефакт: ленты фото лежат пачками в img/b/<n>.json (лимит файлов), подставляем их после вставки разметки
  _b: {},
  fill() { document.querySelectorAll('.pf[data-b]:not([data-f])').forEach(el => { const id = el.dataset.b, n = window.PHB[id]; el.dataset.f = 1; (window.PH._b[n] = window.PH._b[n] || fetch(`img/b/${n}.json?v=${PHV}`).then(r => r.json())).then(d => { if (d[id]) el.style.backgroundImage = `url(${d[id]})`; }).catch(() => {}); }); }
};

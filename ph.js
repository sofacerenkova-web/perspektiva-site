/* Фото позиций: у каждой позиции все кадры в одной ленте img/s/<id>.webp, превью карточек — img/t/<id>.webp (лёгкие, грузятся по мере прокрутки) */
const PHV = '12210306'; // версия фото: меняется при каждом обновлении, чтобы телефон не брал старый атлас из кэша
window.PH = {
  thumb(p, alt) { const A = window.ATLAS; if (A && p.ph.a != null && !/github\.io$/.test(location.hostname)) { const c = p.ph.a % A.c, r = Math.floor(p.ph.a / A.c); return `<span class="pt" role="img" aria-label="${alt || ''}" style="background-image:url(img/atlas.webp?v=${PHV});background-size:${A.c * 100}% ${A.r * 100}%;background-position:${c / (A.c - 1) * 100}% ${r / (A.r - 1) * 100}%"></span>`; } return `<img class="pt" src="img/t/${p.id}.webp?v=${PHV}" alt="${alt || ''}" width="320" height="320" loading="lazy" decoding="async">`; },
  frame(p, k, alt) { const n = p.ph.n; return `<span class="pf" role="img" aria-label="${alt || ''}" style="background-image:url(img/s/${p.id}.webp?v=${PHV});background-size:${n * 100}% 100%;background-position:${n > 1 ? k / (n - 1) * 100 : 0}% 0"></span>`; }
};

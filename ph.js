/* Фото позиций: у каждой позиции все кадры в одной ленте img/s/<id>.webp, превью карточек — img/t/<id>.webp (лёгкие, грузятся по мере прокрутки) */
const PHV = '12191820'; // версия фото: меняется при каждом обновлении, чтобы телефон не брал старый атлас из кэша
window.PH = {
  thumb(p, alt) { return `<img class="pt" src="img/t/${p.id}.webp?v=${PHV}" alt="${alt || ''}" width="320" height="320" loading="lazy" decoding="async">`; },
  frame(p, k, alt) { const n = p.ph.n; return `<span class="pf" role="img" aria-label="${alt || ''}" style="background-image:url(img/s/${p.id}.webp?v=${PHV});background-size:${n * 100}% 100%;background-position:${n > 1 ? k / (n - 1) * 100 : 0}% 0"></span>`; }
};

/* Фото позиций: у каждой позиции все кадры в одной ленте img/s/<id>.webp, первые кадры всех позиций — в атласе img/atlas.webp */
window.PH = {
  thumb(p, alt) { const A = window.ATLAS, i = p.ph.a, c = i % A.c, r = Math.floor(i / A.c); return `<span class="pt" role="img" aria-label="${alt || ''}" style="background-image:url(img/atlas.webp);background-size:${A.c * 100}% ${A.r * 100}%;background-position:${A.c > 1 ? c / (A.c - 1) * 100 : 0}% ${A.r > 1 ? r / (A.r - 1) * 100 : 0}%"></span>`; },
  frame(p, k, alt) { const n = p.ph.n; return `<span class="pf" role="img" aria-label="${alt || ''}" style="background-image:url(img/s/${p.id}.webp);background-size:${n * 100}% 100%;background-position:${n > 1 ? k / (n - 1) * 100 : 0}% 0"></span>`; }
};

/* auditoria de responsividade (so para testes): cole no console */
(() => {
  const W = innerWidth, res = { w: W, sw: document.documentElement.scrollWidth };
  const skip = '.marquee,.reels__rail,.embers,.grain,.loader,.menu,.stamp,.lightbox,.cursor,.spark,.rail,.foot__wm,.fd--big,.reel,.hero__video,.hero__wood,.hero__shade';
  const bad = [];
  document.querySelectorAll('body *').forEach(e => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
    const cs = getComputedStyle(e); if (cs.position === 'fixed' || e.closest(skip)) return;
    if (r.right > W + 1 || r.left < -1) bad.push((e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 28) + ':' + Math.round(r.left) + '/' + Math.round(r.right));
  });
  const small = [...document.querySelectorAll('a,button,summary,input,label,select')].filter(e => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && (r.height < 44 || r.width < 44) && !e.closest('.menu,.lightbox,.rail') && !(e.type === 'radio');
  }).map(e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 22) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
  const fs = [...document.querySelectorAll('p,span,a,li,summary,label,small,b,i,h1,h2,h3,h4,figcaption,legend')].filter(e => {
    const cs = getComputedStyle(e); const t = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    return t && parseFloat(cs.fontSize) < 12 && cs.display !== 'none' && e.getBoundingClientRect().width > 0;
  }).map(e => (e.className || e.tagName) + ':' + getComputedStyle(e).fontSize);
  return JSON.stringify({ ...res, bad: [...new Set(bad)].slice(0, 12), small: [...new Set(small)].slice(0, 16), fs: [...new Set(fs)].slice(0, 8) });
})()

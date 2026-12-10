(() => {
  /* ---------- project cards: expand on hover / tap ---------- */
  const wrap = document.getElementById('panels');
  const panels = [...wrap.querySelectorAll('.panel')];

  const activate = (el) => {
    panels.forEach(p => p.classList.toggle('is-active', p === el));
    wrap.classList.toggle('has-active', !!el);
  };

  const canHover = window.matchMedia('(hover: hover)').matches;

  panels.forEach(p => {
    if (canHover) p.addEventListener('mouseenter', () => activate(p));
    p.addEventListener('focus', () => activate(p));
    // the whole card is a link to its case study: click anywhere on it (a first tap on touch only opens the card)
    const go = p.querySelector('.panel__link');
    p.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;                 // the link itself works as a normal link
      if (!canHover && !p.classList.contains('is-active')) { activate(p); return; }
      if (go) location.href = go.href;
    });
    p.addEventListener('keydown', (e) => {
      if (e.target !== p || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (go) location.href = go.href;
    });
  });

  /* ---------- phone only: the cards stay pinned and the one you have scrolled to opens ---------- */
  // desktop is untouched: cards open on hover and close when the mouse leaves
  const work = document.getElementById('work');
  const phone = window.matchMedia('(max-width: 1024px)');
  let scrollIdx = -1;
  const idxFromScroll = () => {
    const room = work.offsetHeight - wrap.offsetHeight;          // how far the cards stay pinned
    const done = Math.min(Math.max(-work.getBoundingClientRect().top + parseFloat(getComputedStyle(wrap).top), 0), room);
    return Math.min(panels.length - 1, Math.floor((room > 0 ? done / room : 0) * panels.length));
  };
  const syncToScroll = () => {
    if (!phone.matches) return;
    const idx = idxFromScroll();
    if (idx !== scrollIdx) { scrollIdx = idx; activate(panels[idx]); }
  };
  addEventListener('scroll', syncToScroll, { passive: true });
  phone.addEventListener('change', () => { scrollIdx = -1; if (phone.matches) syncToScroll(); else activate(null); });
  syncToScroll();

  // mouse leaves: close everything (on a narrow window, go back to the card for the scroll position)
  if (canHover) wrap.addEventListener('mouseleave', () => activate(phone.matches ? panels[idxFromScroll()] : null));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { activate(null); scrollIdx = -1; document.activeElement.blur(); }
  });

  /* ---------- fade sections in as they scroll into view ---------- */
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -5% 0px' });
    items.forEach(el => io.observe(el));
  } else {
    items.forEach(el => el.classList.add('in'));
  }

  /* ---------- hero word: wave + cursor lift ---------- */
  const word = document.querySelector('.hero__chars');
  if (word && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const text = word.textContent;
    word.textContent = '';
    const chars = [...text].map((ch, i) => {
      const outer = document.createElement('span');
      outer.className = 'ch'; outer.style.setProperty('--i', i); outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span'); inner.textContent = ch === ' ' ? ' ' : ch;
      outer.appendChild(inner); word.appendChild(outer);
      return { inner, outer, y: 0 };
    });
    const hero = document.querySelector('.hero');
    let mx = -9999, my = -9999, size = 0, rects = [];
    const measure = () => {
      size = parseFloat(getComputedStyle(word).fontSize);
      rects = chars.map(c => { const r = c.outer.getBoundingClientRect(); return r.left + r.width / 2 + scrollX; });
    };
    measure();
    addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
    hero.addEventListener('pointermove', e => { mx = e.clientX + scrollX; my = e.clientY; });
    hero.addEventListener('pointerleave', () => { mx = -9999; });

    let t0 = performance.now(), visible = true;
    new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(hero);
    const tick = (now) => {
      if (visible) {
        const t = (now - t0) / 1000;
        chars.forEach((c, i) => {
          const wave = Math.sin(t * 1.4 - i * .75) * size * .018;        // slow idle wave
          const d = (mx - rects[i]) / (size * .55);
          const lift = -Math.exp(-d * d) * size * .22 * (mx > -9000 ? 1 : 0); // cursor lift
          c.y += ((wave + lift) - c.y) * .12;                              // smooth follow
          c.inner.style.transform = 'translateY(' + c.y.toFixed(2) + 'px)';
        });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
})();
/* ---------- route: fills as you scroll, phases light up when it reaches them ---------- */
(() => {
  const route = document.querySelector('.route');
  if (!route) return;
  const stops = [...route.querySelectorAll('.stop')];
  const line = route.querySelector('.route__line');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  const update = () => {
    ticking = false;
    const rect = route.getBoundingClientRect();
    const vh = window.innerHeight;
    const range = Math.max(rect.height, vh * 0.5);
    const p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / range));
    route.style.setProperty('--f', p.toFixed(4));

    const horizontal = getComputedStyle(route).flexDirection === 'row';
    const lr = line.getBoundingClientRect();
    const length = horizontal ? lr.width : lr.height;
    const origin = horizontal ? lr.left : lr.top;
    const reachedAt = p * length + 2;

    let last = -1;
    stops.forEach((el, i) => {
      const nr = el.querySelector('.node').getBoundingClientRect();
      const centre = (horizontal ? nr.left + nr.width / 2 : nr.top + nr.height / 2) - origin;
      const reached = reduce || centre <= reachedAt;
      el.classList.toggle('is-reached', reached);
      if (reached) last = i;
    });
    stops.forEach((el, i) => {
      el.classList.toggle('is-active', i === last && last < stops.length - 1 && last > 0);
      el.classList.toggle('is-passed', i < last || (i === last && last === stops.length - 1));
    });
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  update();
})();

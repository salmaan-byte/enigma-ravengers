/* =====================================================================
   MOTION LAYER - Enigma
   One rAF loop drives: Lenis smoothing, progress, nav reveal, hero
   parallax, marquee velocity, magnetic buttons and the custom cursor.
   Reveals use a single IntersectionObserver. Everything is skipped or
   softened when prefers-reduced-motion is on.
   ===================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
  let reduce = reduceMQ.matches;
  const fine = fineMQ.matches;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOutQuart = t => t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2;

  // Hidden initial states only apply once this layer is actually running.
  root.classList.add('motion-ready');

  /* -------------------------------------------------------------------
     Smooth scrolling
     ------------------------------------------------------------------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    try {
      lenis = new Lenis({
        lerp: .09,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.35
      });
      lenis.stop();
    } catch (err) {
      lenis = null;
    }
  }
  $$('.tracewrap, pre, textarea, .mobile-menu').forEach(el => el.setAttribute('data-lenis-prevent', ''));

  const navEl = $('#nav');
  const navHeight = () => (navEl ? navEl.offsetHeight : 0);
  let loaded = false;
  let navSuppressUntil = 0;

  window.smoothTo = (target, options = {}) => {
    const el = typeof target === 'string'
      ? (target === '#top' ? 0 : $(target))
      : target;
    if (el == null) return;
    // Do not tuck the nav away while an intentional jump is in flight.
    navSuppressUntil = performance.now() + 1900;
    if (lenis) {
      lenis.scrollTo(el, {
        offset: el === 0 ? 0 : -navHeight() + 1,
        duration: options.duration || 1.4,
        easing: easeInOutQuart
      });
    } else {
      const y = el === 0 ? 0 : el.getBoundingClientRect().top + window.scrollY - navHeight() + 1;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    if (href !== '#top' && !document.querySelector(href)) return;
    e.preventDefault();
    closeMenu();
    smoothTo(href);
    if (history.replaceState) history.replaceState(null, '', href);
  });

  document.querySelectorAll('a[href="#"]').forEach(a => {
    if (!a.hasAttribute('onclick')) a.setAttribute('role', 'button');
  });

  /* -------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------- */
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  const navScrim = $('#navScrim');
  const mobileMQ = matchMedia('(max-width: 940px)');
  let menuOpen = false;

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    if (open && !mobileMQ.matches) open = false;
    if (open === menuOpen) return;
    menuOpen = open;
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    if (open) {
      mobileMenu.removeAttribute('inert');
      if (lenis) lenis.stop();
    } else {
      mobileMenu.setAttribute('inert', '');
      if (lenis && loaded) lenis.start();
      if (document.activeElement && mobileMenu.contains(document.activeElement)) {
        menuBtn.focus({ preventScroll: true });
      }
    }
  }
  function closeMenu() { if (menuOpen) setMenu(false); }

  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!menuOpen));
  if (navScrim) navScrim.addEventListener('click', closeMenu);
  if (mobileMenu) mobileMenu.setAttribute('inert', '');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
  });
  if (mobileMQ.addEventListener) {
    mobileMQ.addEventListener('change', e => { if (!e.matches) closeMenu(); });
  }

  /* -------------------------------------------------------------------
     Intro loader
     ------------------------------------------------------------------- */
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let seen = false;
  try {
    seen = sessionStorage.getItem('enigma:intro') === '1';
    sessionStorage.setItem('enigma:intro', '1');
  } catch (err) { /* private mode */ }

  // The intro always plays. Returning visitors get a quicker pass; visitors who
  // prefer reduced motion get a calm fade instead of the sliding reel.
  // Append ?intro=1 to any URL to replay the full intro.
  let replay = false;
  try { replay = new URLSearchParams(location.search).has('intro'); } catch (err) { /* old browser */ }
  const introDuration = reduce ? 700 : ((seen && !replay) ? 1100 : 1800);

  $$('.loader-rotor').forEach((rotor, i) => {
    const strip = document.createElement('span');
    strip.className = 'strip';
    strip.innerHTML = AZ.repeat(2).split('').map(c => '<b>' + c + '</b>').join('');
    strip.style.transitionDuration = (reduce ? 0 : introDuration) + 'ms';
    strip.style.transitionDelay = (reduce ? 0 : i * 120) + 'ms';
    rotor.appendChild(strip);
    const n = 26 + rotor.dataset.target.charCodeAt(0) - 65;
    if (reduce) {
      strip.style.setProperty('--n', n);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => strip.style.setProperty('--n', n)));
    }
  });

  const countEl = $('#loaderCount');
  const barEl = $('#loaderBar');
  const loaderStart = performance.now();
  (function tickLoader(now) {
    const p = Math.min(1, (now - loaderStart) / introDuration);
    const eased = easeInOutQuart(p);
    if (countEl) countEl.textContent = String(Math.round(eased * 100)).padStart(3, '0');
    if (barEl) barEl.style.transform = 'scaleX(' + eased + ')';
    if (p < 1) requestAnimationFrame(tickLoader);
  })(loaderStart);

  function scramble(el, duration = 800) {
    if (!el || reduce) return;
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    const start = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const done = Math.floor(p * final.length);
      let out = '';
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        out += (i < done || !/[A-Za-z0-9]/.test(c)) ? c : AZ[(Math.random() * 26) | 0];
      }
      el.textContent = p < 1 ? out : final;
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  let introScheduled = false;
  let introTimer = 0;

  function finishIntro(instant) {
    if (loaded) return;
    loaded = true;
    clearTimeout(introTimer);
    root.classList.add('is-loaded');
    if (lenis) lenis.start();
    const beat = instant ? 0 : (reduce ? 400 : 800);
    setTimeout(() => scramble($('.hero .kicker'), 900), beat);
    setTimeout(() => root.classList.add('is-gone'), instant ? 0 : (reduce ? 650 : 1050));
    setTimeout(() => root.classList.add('is-settled'), instant ? 0 : (reduce ? 900 : 2200));
  }

  function begin() {
    if (loaded || introScheduled) return;
    introScheduled = true;
    const remaining = Math.max(0, introDuration - (performance.now() - loaderStart));
    introTimer = setTimeout(() => finishIntro(false), remaining);
  }

  // An impatient click, tap or key press skips straight to the page.
  function skipIntro(e) {
    if (loaded) return;
    if (e.type === 'keydown' && !['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) return;
    removeEventListener('pointerdown', skipIntro);
    removeEventListener('keydown', skipIntro);
    finishIntro(true);
  }
  addEventListener('pointerdown', skipIntro, { passive: true });
  addEventListener('keydown', skipIntro);

  if (reduce) {
    begin();
  } else {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // Never let a slow font file hold the curtain shut.
    Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1200)]).then(begin);
    setTimeout(begin, introDuration + 400);
  }

  /* -------------------------------------------------------------------
     Split headings into masked lines
     ------------------------------------------------------------------- */
  $$('.sec-head h2, .bigline').forEach(el => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    el.classList.add('split');
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i)
      .map((part, i) => `<span class="line"><span class="line-inner" style="--i:${i}">${part.trim()}</span></span>`)
      .join('');
  });

  /* -------------------------------------------------------------------
     Reveal system
     ------------------------------------------------------------------- */
  const footGrid = $('.foot-grid');
  if (footGrid) footGrid.classList.add('reveal');

  $$('.principles, .foot-grid').forEach(el => {
    el.setAttribute('data-stagger', '');
    Array.from(el.children).forEach((child, i) => child.style.setProperty('--i', String(i)));
  });
  $$('.key').forEach((k, i) => k.style.setProperty('--i', String(Math.min(i, 25))));
  $$('.rotorbox').forEach((k, i) => k.style.setProperty('--i', String(i)));
  $$('.meta > div').forEach((k, i) => k.style.setProperty('--i', String(i)));

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const revealIO = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        revealIO.unobserve(el);
        el.classList.add('in');
        if (el.classList.contains('sec-head')) {
          const num = $('.num', el);
          setTimeout(() => scramble(num, 650), 140);
        }
        if (el.classList.contains('panel')) {
          setTimeout(() => el.classList.add('settled'), 2600);
        }
        // Drop will-change once the longest transition has finished.
        setTimeout(() => el.classList.add('revealed'), 2100);
      }
    }, { threshold: .08, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(el => revealIO.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in', 'revealed'));
  }

  /* -------------------------------------------------------------------
     Section-aware navigation
     ------------------------------------------------------------------- */
  const navLinks = $$('#nav .links a:not(.cta)');
  if ('IntersectionObserver' in window) {
    const spyIO = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const href = '#' + entry.target.id;
        navLinks.forEach(a => {
          const isActive = a.getAttribute('href') === href;
          a.classList.toggle('is-active', isActive);
          if (isActive) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(section => spyIO.observe(section));
  }

  /* -------------------------------------------------------------------
     Button text rolls + magnetic pull + click ripple
     ------------------------------------------------------------------- */
  $$('.btn, .tbtn').forEach(btn => {
    if (btn.id === 'copyBtn') return;
    const textNode = Array.from(btn.childNodes).find(n => n.nodeType === 3 && n.textContent.trim());
    if (!textNode) return;
    const text = textNode.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.dataset.text = text;
    roll.appendChild(document.createElement('span')).textContent = text;
    btn.replaceChild(roll, textNode);
  });

  const magnets = (fine && !reduce) ? $$('.btn').map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 })) : [];
  magnets.forEach(m => {
    m.el.addEventListener('pointermove', e => {
      const r = m.el.getBoundingClientRect();
      m.tx = (e.clientX - r.left - r.width / 2) * .26;
      m.ty = (e.clientY - r.top - r.height / 2) * .4;
    }, { passive: true });
    m.el.addEventListener('pointerleave', () => { m.tx = 0; m.ty = 0; });
  });

  if (fine && !reduce) {
    document.addEventListener('pointerdown', e => {
      const btn = e.target.closest('.btn');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.7;
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    }, { passive: true });
  }

  const toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', () => smoothTo(0, { duration: 1.5 }));

  /* -------------------------------------------------------------------
     Panel spotlight (pointer position is handed to CSS)
     ------------------------------------------------------------------- */
  if (fine && !reduce) {
    $$('.panel').forEach(panel => {
      let queued = 0;
      let px = 0, py = 0;
      panel.addEventListener('pointermove', e => {
        const r = panel.getBoundingClientRect();
        px = e.clientX - r.left;
        py = e.clientY - r.top;
        if (queued) return;
        queued = requestAnimationFrame(() => {
          queued = 0;
          panel.style.setProperty('--mx', px + 'px');
          panel.style.setProperty('--my', py + 'px');
        });
      }, { passive: true });
      panel.addEventListener('pointerleave', () => {
        panel.style.setProperty('--mx', '50%');
        panel.style.setProperty('--my', '50%');
      });
    });
  }

  /* -------------------------------------------------------------------
     Custom cursor (fine pointers only)
     ------------------------------------------------------------------- */
  const cursor = $('#cursor');
  const cursorDot = $('#cursorDot');
  const interactiveSel = 'a, button, select, .key, .tab, .rotorbox, [role="button"], [onclick]';
  let mx = -100, my = -100, cx = -100, cy = -100;
  let cursorMoved = false;

  if (cursor && cursorDot && fine && !reduce) {
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX;
      my = e.clientY;
      if (!cursorMoved) {
        cursorMoved = true;
        cx = mx; cy = my;
        root.classList.add('has-cursor');
      }
      root.classList.remove('cursor-out');
      cursorDot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    }, { passive: true });

    addEventListener('mouseout', e => {
      if (!e.relatedTarget) root.classList.add('cursor-out');
    }, { passive: true });

    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const t = e.target;
      const isField = !!t.closest('input, textarea, select');
      const isHot = !isField && !!t.closest(interactiveSel);
      cursor.classList.toggle('is-text', isField);
      cursor.classList.toggle('is-hover', isHot);
    }, { passive: true });

    addEventListener('pointerdown', () => cursor.classList.add('is-down'), { passive: true });
    addEventListener('pointerup', () => cursor.classList.remove('is-down'), { passive: true });
  }

  /* -------------------------------------------------------------------
     Scroll-linked frame loop
     ------------------------------------------------------------------- */
  const progressEl = $('#progress');
  const hero = $('.hero');
  const marquee = $('.machine-marquee');
  const marqueeTrack = $('#machineMarquee');
  const marqueeAnim = (marqueeTrack && marqueeTrack.getAnimations) ? marqueeTrack.getAnimations()[0] : null;

  let lastY = window.scrollY || 0;
  let lastProgress = -1;
  let vel = 0;
  let dir = 1;
  let skew = 0;
  let lastSkew = 999;
  let rate = 1;
  let heroOffset = -1;
  let navHidden = false;

  function frame(time) {
    if (lenis) lenis.raf(time);

    const y = lenis ? lenis.scroll : (window.scrollY || 0);
    const limit = lenis
      ? Math.max(1, lenis.limit)
      : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = clamp(y / limit, 0, 1);

    if (progressEl && Math.abs(p - lastProgress) > .0006) {
      progressEl.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      lastProgress = p;
    }
    if (navEl) navEl.classList.toggle('scrolled', y > 8);

    if (!reduce) {
      const delta = y - lastY;
      vel = lerp(vel, lenis ? lenis.velocity : delta, .11);
      lastY = y;
      if (Math.abs(delta) > .4) dir = delta > 0 ? 1 : -1;

      // Marquee leans with scroll velocity.
      if (marquee && marqueeAnim) {
        const nextRate = clamp(dir * (1 + Math.min(Math.abs(vel) * .07, 4.2)), -5, 5);
        if (Math.abs(nextRate - rate) > .01) {
          marqueeAnim.playbackRate = nextRate;
          rate = nextRate;
        }
        skew = lerp(skew, clamp(-vel * .28, -9, 9), .1);
        if (Math.abs(skew - lastSkew) > .02) {
          marquee.style.setProperty('--skew', skew.toFixed(2) + 'deg');
          lastSkew = skew;
        }
      }

      // Hero copy drifts a little slower than the page.
      if (hero && y < window.innerHeight * 1.35) {
        const offset = y * .14;
        if (Math.abs(offset - heroOffset) > .2) {
          hero.style.setProperty('--hero-y', offset.toFixed(1) + 'px');
          heroOffset = offset;
        }
      }

      // Nav tucks away while actively scrolling down, returns as soon as you stop or scroll up.
      if (navEl) {
        const hide = loaded && !menuOpen && performance.now() > navSuppressUntil && y > 540 && delta > .6;
        if (hide !== navHidden) {
          navEl.classList.toggle('nav-hidden', hide);
          navHidden = hide;
        }
      }

      // Trailing cursor ring.
      if (cursorMoved && cursor) {
        const nx = lerp(cx, mx, .16);
        const ny = lerp(cy, my, .16);
        if (Math.abs(nx - cx) > .05 || Math.abs(ny - cy) > .05) {
          cx = nx; cy = ny;
          cursor.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
        }
      }

      // Magnetic buttons ease toward the pointer.
      for (const m of magnets) {
        const dx = m.tx - m.x;
        const dy = m.ty - m.y;
        if (Math.abs(dx) > .05 || Math.abs(dy) > .05) {
          m.x += dx * .16;
          m.y += dy * .16;
          m.el.style.setProperty('--tx', m.x.toFixed(2) + 'px');
          m.el.style.setProperty('--ty', m.y.toFixed(2) + 'px');
        } else if (m.x !== 0 || m.y !== 0) {
          m.x = 0; m.y = 0;
          m.el.style.setProperty('--tx', '0px');
          m.el.style.setProperty('--ty', '0px');
        }
      }
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Honour a live change of the OS motion setting.
  if (reduceMQ.addEventListener) {
    reduceMQ.addEventListener('change', e => {
      reduce = e.matches;
      if (reduce) closeMenu();
    });
  }
})();

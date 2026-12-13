// =============================================================
// MAIN — orchestration du portfolio (FR / EN + ?lang=en)
// =============================================================
import { CERTIFICATIONS, PROJECTS, SKILL_TAGS } from './data.js';
import { TRANSLATIONS, detectInitialLang, saveLang } from './i18n.js';
import { initCertOrbit } from './certs.js';
import { initSkillSphere } from './sphere.js';
import { initLab } from './lab.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

let currentLang = detectInitialLang();
let activeFilter = 'all';
const motionApi = { refresh: null };
const rotatorApi = { reset: null };
const orbitApi = { current: null };

document.body.classList.add('is-loading');

// ---------- Traduction DOM ----------
function applyTranslations(lang, { resplit = false } = {}) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.fr;
  document.documentElement.lang = lang;
  document.title = dict.doc_title;

  $$('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (dict[k] === undefined) return;
    el.textContent = dict[k];
    if (resplit && el.hasAttribute('data-split')) {
      splitText(el);
      el.classList.add('is-in');
    }
  });

  $$('[data-i18n-html]').forEach((el) => {
    const k = el.dataset.i18nHtml;
    if (dict[k] === undefined) return;
    el.innerHTML = dict[k];
    if (resplit && el.hasAttribute('data-split')) {
      splitText(el);
      el.classList.add('is-in');
    }
  });

  const navCv = $('#nav-cv');
  if (navCv) navCv.href = dict.nav_cv_href;

  $$('.lang-switch__btn').forEach((b) => {
    const active = b.dataset.lang === lang;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}

// ---------- Rendu des projets ----------
function renderProjects(lang = currentLang, { revealNow = false } = {}) {
  const featured = $('#featured-projects');
  const grid = $('#grid-projects');
  const t = TRANSLATIONS[lang] || TRANSLATIONS.fr;
  const isEn = lang === 'en';
  const chipLabel = isEn
    ? { ia: 'AI', web: 'Web', mobile: 'Mobile', backend: 'Backend', '3d': '3D' }
    : { ia: 'IA', web: 'Web', mobile: 'Mobile', backend: 'Backend', '3d': '3D' };

  const inClass = revealNow ? ' is-in' : '';

  featured.innerHTML = PROJECTS.filter((p) => p.featured).map((p, i) => {
    const kicker = (isEn && p.kicker_en) ? p.kicker_en : p.kicker;
    const desc = (isEn && p.desc_en) ? p.desc_en : p.desc;
    const highlights = (isEn && p.highlights_en) ? p.highlights_en : p.highlights;
    const linkLabel = (isEn && p.linkLabel_en) ? p.linkLabel_en : (p.linkLabel || (isEn ? 'Visit site' : 'Visiter le site'));
    return `
    <article class="fproject" style="--accent:${p.accent}" aria-labelledby="fp-${p.id}">
      <div class="fproject__media" data-parallax data-side="${i % 2 ? 1 : -1}" data-cursor="${p.link ? t.cursor_visit : t.cursor_explore}">
        <div class="fproject__img"><img src="${p.img}" alt="${p.name}" width="1200" height="896" loading="lazy" decoding="async"></div>
        ${p.link ? `<span class="fproject__live"><span class="pulse-dot"></span>${t.live_badge}</span><a class="fproject__cover-link" href="${p.link}" target="_blank" rel="noopener" aria-label="${linkLabel}"></a>` : ''}
        <span class="fproject__num">${String(i + 1).padStart(2, '0')}</span>
        <span class="fproject__chip">${p.tags.map((tag) => chipLabel[tag]).join(' · ')}</span>
      </div>
      <div class="fproject__info">
        <p class="fproject__kicker${inClass}" data-reveal>${kicker}</p>
        <h3 class="fproject__name${inClass}" id="fp-${p.id}" data-reveal>${p.name}</h3>
        <p class="fproject__desc${inClass}" data-reveal>${desc}</p>
        <ul class="fproject__hl${inClass}" data-reveal>${highlights.map((h) => `<li>${h}</li>`).join('')}</ul>
        <div class="stack${inClass}" data-reveal>${p.stack.map((s) => `<span>${s}</span>`).join('')}</div>
        ${p.demo || p.link ? `<div class="fproject__actions${inClass}" data-reveal>
          ${p.demo ? `<button class="btn btn--primary" type="button" data-lab="${p.demo}" data-magnetic>${t.play_now}</button>` : ''}
          ${p.link ? `<a class="btn btn--primary" href="${p.link}" target="_blank" rel="noopener" data-magnetic>${linkLabel}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg></a>` : ''}
        </div>` : ''}
      </div>
    </article>`;
  }).join('');

  grid.innerHTML = PROJECTS.filter((p) => !p.featured).map((p) => {
    const kicker = (isEn && p.kicker_en) ? p.kicker_en : p.kicker;
    const desc = (isEn && p.desc_en) ? p.desc_en : p.desc;
    const filteredOut = activeFilter !== 'all' && !p.tags.includes(activeFilter);
    return `
    <article class="pcard glass ${p.demo ? 'pcard--demo' : ''}${inClass}${filteredOut ? ' is-filtered' : ''}" data-tags="${p.tags.join(' ')}" data-tilt data-reveal>
      <div class="pcard__media ${p.img ? '' : 'pcard__media--art'}">
        ${p.img ? `<img src="${p.img}" alt="${p.name}" loading="lazy" decoding="async" width="1200" height="750">` : `<span class="grad-text">${p.name}</span>`}
        ${p.demo ? `<span class="pcard__live"><i></i>${t.playable_badge}</span>` : ''}
      </div>
      <div class="pcard__body">
        <p class="pcard__kicker">${kicker}</p>
        <h4 class="pcard__name">${p.name}${p.link ? `<a href="${p.link}" target="_blank" rel="noopener" aria-label="${p.name}">${t.visit_short}</a>` : ''}</h4>
        <p class="pcard__desc">${desc}</p>
        <div class="stack">${p.stack.map((s) => `<span>${s}</span>`).join('')}</div>
        ${p.demo ? `<button class="btn btn--primary btn--sm pcard__play" type="button" data-lab="${p.demo}">${t.test_webcam}</button>` : ''}
      </div>
    </article>`;
  }).join('');

  bindParallaxHover();
  motionApi.refresh?.();
}

function bindParallaxHover() {
  if (!fine || reduce) return;
  $$('[data-parallax]').forEach((el) => {
    if (el._boundHover) return;
    el._boundHover = true;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el._hx = ((e.clientX - r.left) / r.width - 0.5);
      el._hy = ((e.clientY - r.top) / r.height - 0.5);
    });
    el.addEventListener('pointerleave', () => { el._hx = 0; el._hy = 0; });
  });
}

// ---------- Split text 3D ----------
function splitText(root) {
  let i = 0;
  const walk = (node, target) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const parts = n.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { target.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'word';
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'char';
            c.textContent = ch;
            c.style.setProperty('--i', i++);
            w.appendChild(c);
          });
          target.appendChild(w);
        });
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        const clone = n.cloneNode(false);
        target.appendChild(clone);
        walk(n, clone);
      }
    });
  };
  const label = root.textContent.replace(/\s+/g, ' ').trim();
  const frag = document.createElement(root.tagName);
  walk(root, frag);
  root.innerHTML = '';
  root.append(...frag.childNodes);
  root.setAttribute('aria-label', label);
  $$('.word', root).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  root.classList.add('is-split');
}

// ---------- Reveal au scroll ----------
function initReveal() {
  const groups = new Map();
  $$('[data-reveal]').forEach((el) => {
    const p = el.parentElement;
    const k = groups.get(p) || 0;
    el.style.setProperty('--rd', `${Math.min(k, 6) * 90}ms`);
    groups.set(p, k + 1);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal], [data-split]:not(.hero__title .line)').forEach((el) => io.observe(el));
}

// ---------- Loader ----------
function runLoader(onDone) {
  const loader = $('#loader');
  const bar = $('#loader-bar');
  const count = $('#loader-count');
  let p = 0, loaded = document.readyState === 'complete';
  addEventListener('load', () => (loaded = true));
  const start = performance.now();
  const step = () => {
    const elapsed = performance.now() - start;
    const cap = loaded ? 100 : 90;
    p += (cap - p) * (loaded ? 0.18 : 0.05);
    if (elapsed > 3500) p = 100;
    const v = Math.min(100, Math.round(p));
    bar.style.width = `${v}%`;
    count.textContent = v;
    if (v >= 100 && elapsed > 700) {
      loader.classList.add('is-done');
      document.body.classList.remove('is-loading');
      onDone();
      return;
    }
    requestAnimationFrame(step);
  };
  if (reduce) { loader.classList.add('is-done'); document.body.classList.remove('is-loading'); onDone(); return; }
  requestAnimationFrame(step);
}

// ---------- Curseur ----------
function initCursor() {
  if (!fine) return;
  const cur = $('.cursor');
  const dot = $('.cursor__dot');
  const ring = $('.cursor__ring');
  const label = $('.cursor__label');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.classList.remove('is-hidden'); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'));
  const loop = () => {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener('pointerover', (e) => {
    const lab = e.target.closest('[data-cursor]');
    const hov = e.target.closest('a, button, [data-tilt], .sphere__tag');
    cur.classList.toggle('is-label', !!lab);
    label.textContent = lab ? lab.dataset.cursor : '';
    cur.classList.toggle('is-hover', !lab && !!hov);
  });
}

// ---------- Navigation ----------
function initNav() {
  const nav = $('#nav');
  const burger = $('#nav-burger');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > 600 && !nav.classList.contains('is-open'));
    lastY = y;
  }, { passive: true });

  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  });
  $$('[data-link]').forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  }));

  const links = new Map($$('[data-link]').map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.remove('is-active'));
        links.get(e.target.id)?.classList.add('is-active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

// ---------- Sélecteur de langue FR / EN ----------
function initLangSwitch() {
  $$('.lang-switch__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.lang;
      if (next === currentLang) return;
      currentLang = next;
      saveLang(next);
      applyTranslations(next, { resplit: true });
      renderProjects(next, { revealNow: true });
      rotatorApi.reset?.();
      orbitApi.current?.refreshLang?.();
    });
  });
}

// ---------- Compteurs ----------
function initCounters() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target;
      const end = Number(el.dataset.count);
      const dur = reduce ? 0 : 1800;
      const t0 = performance.now();
      const step = (now) => {
        const t = dur ? Math.min((now - t0) / dur, 1) : 1;
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 4)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => io.observe(el));
}

// ---------- Rotateur de rôles (machine à écrire) ----------
function initRotator() {
  const el = $('#role-rotator');
  const getWords = () => (TRANSLATIONS[currentLang] || TRANSLATIONS.fr).hero_rotator;
  let w = 0, c = getWords()[0].length, del = true, timer = null;
  el.textContent = getWords()[0];

  rotatorApi.reset = () => {
    clearTimeout(timer);
    w = 0;
    const first = getWords()[0];
    c = first.length;
    del = true;
    el.textContent = first;
    if (!reduce) timer = setTimeout(tick, 2400);
  };

  if (reduce) return;
  const tick = () => {
    const words = getWords();
    const word = words[w % words.length];
    c += del ? -1 : 1;
    el.textContent = word.slice(0, Math.max(0, c));
    let delay = del ? 35 : 70;
    if (!del && c >= word.length) { del = true; delay = 2200; }
    else if (del && c <= 0) { del = false; w = (w + 1) % words.length; delay = 300; }
    timer = setTimeout(tick, delay);
  };
  timer = setTimeout(tick, 3200);
}

// ---------- Boutons magnétiques ----------
function initMagnetic() {
  if (!fine || reduce) return;
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('[data-magnetic]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('[data-magnetic]');
    if (!el || el.contains(e.relatedTarget)) return;
    el.style.transform = '';
  });
}

// ---------- Tilt 3D + reflet ----------
function initTilt() {
  if (!fine || reduce) return;
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('[data-tilt]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    el.classList.add('is-tilting');
    el.style.setProperty('--ry', `${(nx - 0.5) * 10}deg`);
    el.style.setProperty('--rx', `${(0.5 - ny) * 10}deg`);
    el.style.setProperty('--mx', `${nx * 100}%`);
    el.style.setProperty('--my', `${ny * 100}%`);
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('[data-tilt]');
    if (!el || el.contains(e.relatedTarget)) return;
    el.classList.remove('is-tilting');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  });
  bindParallaxHover();
}

// ---------- Smooth scroll (Lenis, amélioration progressive) ----------
const smooth = { lenis: null };
async function initSmoothScroll() {
  if (reduce) return;
  try {
    const { default: Lenis } = await import('lenis');
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    smooth.lenis = lenis;
    if (document.body.classList.contains('is-loading')) lenis.stop();
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      const target = id === '#' ? null : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: id === '#hero' ? 0 : -64, duration: 1.6 });
      history.replaceState(null, '', location.pathname + location.search + id);
    });
  } catch (err) {
    console.warn('Smooth scroll indisponible :', err);
  }
}

// ---------- Moteur de mouvement lié au scroll ----------
function initMotion() {
  const heroContent = $('.hero__content');
  const heroStatus = $('.hero__status');
  const marquee = $('.marquee');
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const active = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? active.add(e.target) : active.delete(e.target)));
  }, { rootMargin: '20% 0px' });

  const observeMedias = () => {
    active.clear();
    io.disconnect();
    $$('[data-parallax]').forEach((m) => {
      m._hx = 0; m._hy = 0; m._cx = 0; m._cy = 0;
      io.observe(m);
    });
  };
  motionApi.refresh = observeMedias;
  observeMedias();

  if (reduce) return;

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (fine) addEventListener('pointermove', (e) => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  let lastY = scrollY, vel = 0, heroDone = false;
  const frame = () => {
    const y = scrollY;
    const vh = innerHeight;
    vel += ((y - lastY) - vel) * 0.12;
    lastY = y;
    smx += (mx - smx) * 0.06;
    smy += (my - smy) * 0.06;

    if (y < vh * 1.3 || !heroDone) {
      heroDone = y >= vh * 1.3;
      const p = clamp01(y / (vh * 0.9));
      heroContent.style.transform = `perspective(1400px) translate3d(0, ${(-p * 140).toFixed(1)}px, ${(-p * 220).toFixed(1)}px) rotateX(${(p * 14 - smy * 5).toFixed(2)}deg) rotateY(${(smx * 7).toFixed(2)}deg)`;
      heroContent.style.opacity = (1 - p * 1.15).toFixed(3);
      if (heroStatus) heroStatus.style.translate = `${(smx * -24).toFixed(1)}px ${(smy * -18 - p * 60).toFixed(1)}px`;
    }

    if (marquee) marquee.style.setProperty('--skew', `${Math.max(-14, Math.min(14, vel * -0.35)).toFixed(2)}deg`);

    const reads = [];
    active.forEach((el) => reads.push([el, el.getBoundingClientRect()]));
    reads.forEach(([el, r]) => {
      const enter = ease(clamp01((vh - r.top) / (vh * 0.8)));
      const center = (r.top + r.height / 2 - vh / 2) / vh;
      const side = Number(el.dataset.side) || 1;
      el._cx += (el._hx - el._cx) * 0.1;
      el._cy += (el._hy - el._cy) * 0.1;
      el.style.setProperty('--sx', `${((1 - enter) * 28 - el._cy * 12).toFixed(2)}deg`);
      el.style.setProperty('--sy', `${((1 - enter) * 18 * side + el._cx * 12).toFixed(2)}deg`);
      el.style.setProperty('--sz', `${((1 - enter) * -260).toFixed(1)}px`);
      el.style.setProperty('--enter', enter.toFixed(3));
      el.style.setProperty('--iy', `${(center * -46).toFixed(1)}px`);
      el.style.setProperty('--px', `${(-el._cx * 20).toFixed(1)}px`);
      el.style.setProperty('--py', `${(-el._cy * 20).toFixed(1)}px`);
    });

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ---------- Filtres projets ----------
function initFilters() {
  const btns = $$('.filter');
  btns.forEach((b) => b.addEventListener('click', () => {
    activeFilter = b.dataset.filter;
    btns.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    let k = 0;
    $$('.pcard').forEach((c) => {
      const show = activeFilter === 'all' || c.dataset.tags.split(' ').includes(activeFilter);
      c.classList.toggle('is-filtered', !show);
      c.classList.remove('is-entering');
      if (show) {
        c.style.setProperty('--i', k++);
        void c.offsetWidth;
        c.classList.add('is-entering', 'is-in');
      }
    });
  }));
}

// ---------- Timeline ----------
function initTimeline() {
  const tl = $('#timeline');
  const fill = $('#timeline-fill');
  const update = () => {
    const r = tl.getBoundingClientRect();
    const p = Math.min(Math.max((innerHeight * 0.6 - r.top) / r.height, 0), 1);
    fill.style.height = `${p * 100}%`;
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// ---------- Lightbox certificat ----------
function initDialog(orbitRef) {
  const dlg = $('#cert-dialog');
  const media = $('#cert-dialog-media');
  const verify = $('#cert-dialog-verify');
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
      if (!inside) dlg.close();
    });
  }
  dlg.addEventListener('close', () => {
    orbitRef?.current?.setDialogOpen(false);
    smooth.lenis?.start();
  });
  return (c) => {
    const isEn = currentLang === 'en';
    const dateVal = (isEn && c.date_en) ? c.date_en : c.date;
    const metaVal = (isEn && c.meta_en) ? c.meta_en : c.meta;
    $('#cert-dialog-title').textContent = c.title;
    $('#cert-dialog-issuer').textContent = `${c.issuer} · ${c.platform}`;
    $('#cert-dialog-meta').textContent = `${dateVal} · ${metaVal}`;
    media.innerHTML = c.img
      ? `<img src="${c.img}.webp" alt="Certificate ${c.title} — ${c.issuer}">`
      : `<div class="ocard__fallback"><small>${c.issuer}</small><b>${c.title}</b><small>${dateVal} — ${isEn ? 'verifiable on request' : 'certificat vérifiable sur demande'}</small></div>`;
    if (c.verify) { verify.href = c.verify; verify.hidden = false; } else { verify.hidden = true; }
    orbitRef?.current?.setDialogOpen(true);
    smooth.lenis?.stop();
    dlg.showModal();
  };
}

// ---------- Copier l'e-mail ----------
function initCopy() {
  const btn = $('#copy-email');
  const toast = $('#copy-toast');
  btn.addEventListener('click', async () => {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
    try {
      await navigator.clipboard.writeText('yargajosaphat@gmail.com');
      toast.textContent = t.copy_ok;
    } catch {
      toast.textContent = 'yargajosaphat@gmail.com';
    }
    toast.classList.add('is-on');
    setTimeout(() => toast.classList.remove('is-on'), 2000);
  });
}

// ---------- Démarrage ----------
applyTranslations(currentLang, { resplit: false });
renderProjects(currentLang, { revealNow: false });
$$('[data-split]').forEach(splitText);
$('#year').textContent = new Date().getFullYear();

initNav();
initLangSwitch();
initCursor();
initCounters();
initMagnetic();
initTilt();
initFilters();
initTimeline();
initCopy();
initSkillSphere($('#skills-sphere'), SKILL_TAGS);
initSmoothScroll();
initMotion();

const openCert = initDialog(orbitApi);
orbitApi.current = initCertOrbit({ certs: CERTIFICATIONS, onOpen: openCert, getLang: () => currentLang });

initLab({
  onOpen: () => { smooth.lenis?.stop(); document.body.classList.add('is-lab'); },
  onClose: () => { smooth.lenis?.start(); document.body.classList.remove('is-lab'); },
});

import('./hero3d.js')
  .then((m) => m.initHero3D($('#hero-canvas')))
  .catch((err) => console.warn('Hero 3D indisponible :', err));

runLoader(() => {
  smooth.lenis?.start();
  $$('.hero__title .line').forEach((l, k) => {
    l.style.setProperty('--d', `${k * 220}ms`);
    $$('.char', l).forEach((c) => c.style.setProperty('--d', `${k * 220}ms`));
    l.classList.add('is-in');
  });
  initReveal();
  initRotator();
});

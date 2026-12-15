(() => {
  const anchorHash = location.hash;
  const anchorId = anchorHash.slice(1);
  if (anchorId && anchorId !== document.body.id) {
    // Initial fragments can be positioned before the nonblocking sections settle.
    const stop = new AbortController();
    for (const eventName of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.addEventListener(eventName, () => stop.abort(), { passive: true, signal: stop.signal });
    }
    window.addEventListener('load', async () => {
      await document.fonts?.ready;
      if (!stop.signal.aborted && location.hash === anchorHash) document.getElementById(anchorId)?.scrollIntoView({ behavior: 'instant' });
      stop.abort();
    }, { once: true });
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;

  const links = [...document.querySelectorAll('.site-header nav a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash)).filter(Boolean);
  const activeSections = new Set();
  const navigation = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) activeSections.add(entry.target);
      else activeSections.delete(entry.target);
    }
    const current = [...activeSections].sort((a, b) => Math.abs(a.getBoundingClientRect().top - 100) - Math.abs(b.getBoundingClientRect().top - 100))[0];
    for (const link of links) {
      if (current && current.id === link.hash.slice(1)) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-88px 0px -48% 0px' });
  for (const section of sections) navigation.observe(section);

  if (motion.matches || !Element.prototype.animate) return;

  const animations = new Set();
  function enter(element, delay = 0, distance = 12) {
    const animation = element.animate([
      { transform: `translateY(${distance}px)` },
      { transform: 'translateY(0)' },
    ], { duration: 460, delay, fill: delay ? 'backwards' : 'none', easing: 'cubic-bezier(.19,.7,.25,1)' });
    animations.add(animation);
    animation.finished.catch(() => {}).finally(() => animations.delete(animation));
  }

  const heroParts = document.querySelectorAll('.hero-content > *');
  heroParts.forEach((item, index) => enter(item, Math.min(index, 4) * 46, 15));

  const reveals = document.querySelectorAll([
    '.scenario-heading', '.scenario-layout', '.section-heading', '#benefits h2', '.benefit-panel', '#reliability', '#economics',
    '.priorities-form', '.estimate-workbench', '.estimate-items', '.plan-section__heading', '.plan-viewer',
    '.document-card', '.footer-inner',
  ].join(','));

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      enter(entry.target);
    }
  }, { threshold: .07 });

  for (const element of reveals) {
    if (element.getBoundingClientRect().top > window.innerHeight) observer.observe(element);
  }
  motion.addEventListener('change', event => {
    if (!event.matches) return;
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
  }, { once: true });
})();

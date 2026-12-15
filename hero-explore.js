(() => {
  const map = document.querySelector('.hero-map');
  const still = map.querySelector('img');
  const media = document.createElement('div');
  media.className = 'hero-motion-media';
  still.before(media);
  media.append(still);
  const points = [...map.querySelectorAll('[data-hero-point]')];
  const detail = document.querySelector('#hero-system');
  const copy = detail.querySelector('.hero-system-copy');
  const link = detail.querySelector('a');
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = document.createElement('div');
  effects.className = 'hero-demo-effects';
  effects.setAttribute('aria-hidden', 'true');
  effects.innerHTML = `
    <div class="hero-room-bloom"></div><div class="hero-room-dim"></div><div class="hero-bedroom-dim"></div>
    <div class="hero-scene-ambient"></div><div class="hero-scene-daylight"></div><div class="hero-scene-lamps"></div>
    <div class="hero-airflow"><i></i><i></i><i></i></div>`;
  map.insertBefore(effects, map.querySelector('.hero-hotspots'));
  const airflow = effects.querySelector('.hero-airflow');
  const streams = [...airflow.children];
  const actions = detail.querySelector('.hero-demo-actions');
  const feedback = actions.querySelector('.hero-demo-feedback');
  const minTemperature = 16;
  const maxTemperature = 28;
  let temperature = 22;
  let light = 'soft';
  let scene = '';
  let automatic = true;
  const curtains = createCurtains();
  const scenes = {
    morning: { label: 'Ранок', curtainFrame: 24, feedback: 'Штори відкрилися, у вітальні побільшало денного світла.' },
    evening: { label: 'Вечір удома', curtainFrame: 5, feedback: 'Штори прикрилися, світло стало теплішим і м’якшим.' },
    leave: { label: 'Пішли', curtainFrame: 0, feedback: 'Штори закрилися, світло згасло.' },
  };
  const sceneOrder = Object.keys(scenes);
  const topics = {
    climate: {
      title: 'Клімат',
      description: 'Змініть цільову температуру й подивіться на реакцію клімату.',
      room: 'kitchen',
    },
    lighting: {
      title: 'Освітлення',
      description: 'Перемкніть світло у вітальні.',
      room: 'living',
    },
    scene: {
      title: 'Сценарії',
      description: 'Оберіть сценарій, щоб залишити його на екрані.',
    },
  };

  const controls = {
    climate: actions.querySelector('.hero-demo-buttons').innerHTML,
    lighting: '<button type="button" data-hero-light="off">Вимкнене</button><button type="button" data-hero-light="soft">М’яке</button><button type="button" data-hero-light="bright">Яскраве</button>',
    scene: Object.entries(scenes).map(([key, { label }]) =>
      `<button type="button" data-hero-scene="${key}" aria-pressed="false">${label}<span class="hero-scene-progress" aria-hidden="true"></span></button>`).join(''),
  };
  const cycle = createSceneCycle();

  function createCurtains() {
    const restingFrame = 12;
    const patch = document.createElement('div');
    const atlas = new Image();
    patch.className = 'hero-curtain-patch';
    patch.setAttribute('aria-hidden', 'true');
    patch.hidden = true;
    atlas.className = 'hero-curtain-atlas';
    atlas.alt = '';
    atlas.decoding = 'async';
    patch.append(atlas);

    let target = restingFrame;
    let current = restingFrame;
    let loaded = false;
    let loading;
    let animation;

    function paint(value) {
      current = value;
      patch.style.setProperty('--curtain-offset', `${-Math.round(value) * 4}%`);
      patch.hidden = Math.round(value) === restingFrame;
    }

    function move() {
      if (!loaded) return;
      cancelAnimationFrame(animation);
      if (lessMotion.matches || current === target) {
        paint(target);
        return;
      }
      const from = current;
      const duration = 430 + Math.abs(target - from) * 29;
      const start = performance.now();
      function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = progress * progress * (3 - 2 * progress);
        paint(from + (target - from) * eased);
        if (progress < 1) animation = requestAnimationFrame(step);
      }
      animation = requestAnimationFrame(step);
    }

    function prepare() {
      if (loading) return loading;
      atlas.src = 'assets/hero-scene-curtains.webp?v=27';
      loading = atlas.decode().then(() => {
        loaded = true;
        media.append(patch);
        move();
      }).catch(() => { loading = undefined; });
      return loading;
    }

    return {
      prepare,
      snap: () => { if (lessMotion.matches) move(); },
      set(value = restingFrame) {
        if (target === value) return;
        target = value;
        if (target !== restingFrame) prepare();
        move();
      },
    };
  }

  function createSceneCycle() {
    const sceneDuration = 4800;
    const connection = navigator.connection;
    const lessData = window.matchMedia('(prefers-reduced-data: reduce)');
    let visible = !window.IntersectionObserver;
    let idle = false;
    let timer;
    let sceneStartedAt;
    let progressAnimation;
    let revision = 0;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'hero-motion-toggle';
    toggle.hidden = true;
    toggle.addEventListener('click', () => {
      automatic = !automatic;
      if (map.dataset.active === 'scene') feedback.textContent = '';
      updateVisual();
      refresh();
    });
    map.append(toggle);

    function advance() {
      const nextIndex = (sceneOrder.indexOf(scene) + 1) % sceneOrder.length;
      scene = sceneOrder[nextIndex];
      updateVisual();
      refresh();
    }

    function syncProgress() {
      progressAnimation?.cancel();
      progressAnimation = undefined;
      if (sceneStartedAt === undefined) return;
      const bar = actions.querySelector('[data-hero-scene][aria-current="true"] .hero-scene-progress');
      if (!bar?.animate) return;
      const elapsed = Math.min(sceneDuration, performance.now() - sceneStartedAt);
      progressAnimation = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: sceneDuration,
        fill: 'both',
      });
      progressAnimation.currentTime = elapsed;
    }

    function refresh() {
      window.clearTimeout(timer);
      sceneStartedAt = undefined;
      const current = ++revision;
      const allowed = !lessMotion.matches && !lessData.matches && !connection?.saveData;
      toggle.hidden = !allowed;
      toggle.toggleAttribute('data-paused', !automatic);
      const label = automatic ? 'Призупинити автоматичну зміну сценаріїв' : 'Відновити автоматичну зміну сценаріїв';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
      const running = allowed && visible && idle && !document.hidden && automatic;
      if (running && scene) {
        sceneStartedAt = performance.now();
        timer = window.setTimeout(advance, sceneDuration);
      } else if (running) curtains.prepare().then(() => {
        if (current === revision) timer = window.setTimeout(advance, 450);
      });
      syncProgress();
    }

    if (window.IntersectionObserver) {
      const observer = new IntersectionObserver(entries => {
        const entry = entries.at(-1);
        visible = entry.isIntersecting && entry.intersectionRatio >= .25;
        refresh();
      }, { threshold: .25 });
      observer.observe(map);
    }
    document.addEventListener('visibilitychange', refresh);
    lessMotion.addEventListener?.('change', refresh);
    lessData.addEventListener?.('change', refresh);
    connection?.addEventListener?.('change', refresh);

    function afterPageLoad() {
      function startIdle() {
        idle = true;
        refresh();
      }
      if (window.requestIdleCallback) window.requestIdleCallback(startIdle, { timeout: 1600 });
      else window.setTimeout(startIdle, 350);
    }

    if (document.readyState === 'complete') afterPageLoad();
    else window.addEventListener('load', afterPageLoad, { once: true });
    return { refresh, syncProgress };
  }

  function updateVisual() {
    const topic = map.dataset.active;
    map.dataset.lighting = scene ? '' : light;
    map.dataset.scene = scene;
    curtains.set(scenes[scene]?.curtainFrame);
    if (topic === 'climate') {
      actions.querySelector('output').value = `${temperature} °C`;
      actions.querySelector('[data-hero-adjust="-1"]').setAttribute('aria-disabled', String(temperature <= minTemperature));
      actions.querySelector('[data-hero-adjust="1"]').setAttribute('aria-disabled', String(temperature >= maxTemperature));
    }
    if (topic === 'lighting') {
      for (const button of actions.querySelectorAll('[data-hero-light]')) {
        button.setAttribute('aria-pressed', String(button.dataset.heroLight === light && !scene));
      }
    }
    if (topic === 'scene') {
      for (const button of actions.querySelectorAll('[data-hero-scene]')) {
        const current = button.dataset.heroScene === scene;
        button.setAttribute('aria-pressed', String(current && !automatic));
        if (current && automatic) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
      link.dataset.openApartmentStory = scene || 'leave';
    }
  }

  function stopAirflow() {
    for (const stream of streams) stream.getAnimations?.().forEach(animation => animation.cancel());
  }

  function animateAirflow(direction) {
    airflow.dataset.direction = direction;
    if (lessMotion.matches || !airflow.animate) return;
    stopAirflow();
    streams.forEach((stream, index) => {
      stream.animate([
        { opacity: 0, translate: '0 0', scale: '.85 1' },
        { opacity: .82, offset: .38 },
        { opacity: 0, translate: '35% 32%', scale: '1.16 1.06' },
      ], { duration: 860, delay: index * 86, easing: 'ease-out' });
    });
  }

  function showControl(key) {
    const topic = topics[key];
    map.dataset.active = key;
    for (const point of points) point.setAttribute('aria-pressed', String(point.dataset.heroPoint === key));
    copy.querySelector('strong').textContent = topic.title;
    copy.querySelector('p').textContent = topic.description;
    if (key === 'scene') {
      delete link.dataset.openApartmentRoom;
    } else {
      link.dataset.openApartmentRoom = topic.room;
      delete link.dataset.openApartmentStory;
    }
    feedback.textContent = key === 'scene' && !automatic ? scenes[scene]?.feedback ?? '' : '';
    const buttons = document.createElement('div');
    buttons.className = 'hero-demo-buttons';
    if (key === 'scene') {
      buttons.setAttribute('role', 'group');
      buttons.setAttribute('aria-label', 'Сценарії квартири');
    }
    buttons.innerHTML = controls[key];
    actions.querySelector('.hero-demo-buttons')?.remove();
    actions.prepend(buttons);
    updateVisual();
    cycle.syncProgress();
    if (key !== 'climate') stopAirflow();
    if (!actions.hasAttribute('inert') && !lessMotion.matches && copy.animate) {
      copy.getAnimations().forEach(animation => animation.cancel());
      copy.animate([{ opacity: .65, translate: '0 4px' }, { opacity: 1, translate: '0 0' }],
        { duration: 240, easing: 'cubic-bezier(.21,.82,.26,1)' });
    }
  }

  for (const button of points) {
    button.addEventListener('click', () => showControl(button.dataset.heroPoint));
  }

  actions.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    if (button.hasAttribute('data-hero-adjust')) {
      const adjustment = Number(button.dataset.heroAdjust);
      temperature = Math.max(minTemperature, Math.min(maxTemperature, temperature + adjustment));
      animateAirflow(adjustment < 0 ? 'cool' : 'warm');
      feedback.textContent = adjustment < 0 ? 'Нижча цільова температура' : 'Вища цільова температура';
    }
    if (button.hasAttribute('data-hero-light')) {
      automatic = false;
      scene = '';
      light = button.dataset.heroLight;
      feedback.textContent = { off: 'Світло вимкнене', soft: 'М’яке світло', bright: 'Яскраве світло' }[light];
      cycle.refresh();
    }
    if (button.hasAttribute('data-hero-scene')) {
      automatic = false;
      scene = button.dataset.heroScene;
      feedback.textContent = scenes[scene].feedback;
      cycle.refresh();
    }
    updateVisual();
  });

  showControl('scene');
  cycle.refresh();
  actions.removeAttribute('inert');
  map.querySelector('.hero-hotspots').hidden = false;

  lessMotion.addEventListener?.('change', () => {
    if (!lessMotion.matches) return;
    stopAirflow();
    curtains.snap();
  });
})();

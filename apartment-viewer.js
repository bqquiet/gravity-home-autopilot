import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildApartment } from './apartment-model.js?v=23';
import { createFloorHeating } from './apartment-floor.js?v=23';

const modes = {
  overview: {
    label: 'Огляд', title: 'Загальний вигляд',
    description: 'Оберіть систему або відкрийте тур кімнатами.',
    status: 'Модель за планом із кошторису Gravity.',
    actions: [],
  },
  lighting: {
    label: 'Світло', title: 'Світло в кімнатах',
    description: 'Перемкніть освітлення у вітальні та спальні. На підлозі видно, які зони освітлені.',
    actions: [['light-on', 'Увімкнути'], ['light-off', 'Вимкнути']],
  },
  climate: {
    label: 'Клімат', title: 'Кондиціонер і тепла підлога',
    description: 'Змініть режим кондиціонера або ввімкніть підігрів підлоги.',
    actions: [['air-cool', 'Охолодження'], ['air-warm', 'Обігрів повітря']],
  },
  safety: {
    label: 'Безпека', title: 'Що буде, якщо станеться витік',
    description: 'Запустіть перевірку датчика у ванній і простежте, як сигнал доходить до крана перекриття води.',
    actions: [['leak', 'Імітувати витік'], ['leak-reset', 'Скинути']],
  },
};

const quoteTargets = {
  lighting: { scope: 'smart', section: 1, label: 'Дивитися ціну освітлення' },
  climate: { scope: 'smart', section: 0, label: 'Дивитися ціну клімат-контролю' },
  safety: { scope: 'electric', section: 2, label: 'Дивитися ціну інженерної безпеки' },
};

const periods = {
  day: { label: 'День', sky: '#fff7ed', ground: '#aa8674', sun: '#fff2d9', rim: '#e4ebf7',
    position: [4, 16, -2.5], ambient: 2.18, sunlight: 2.1, fill: .91, exposure: 1.25, shadow: .66 },
  evening: { label: 'Вечір', sky: '#f7cbb7', ground: '#aa7c78', sun: '#ffc080', rim: '#d8baca',
    position: [19, 7, 8], ambient: 1.34, sunlight: 1.73, fill: .71, exposure: 1.16, shadow: .8 },
  night: { label: 'Ніч', sky: '#a8b8ed', ground: '#82707e', sun: '#b8cefc', rim: '#aab9ef',
    position: [17, 12, 2], ambient: .58, sunlight: .42, fill: .56, exposure: 1.18, shadow: .57 },
};

const rooms = [
  { id: 'living', label: 'Вітальня', title: 'Керування освітленням', mode: 'lighting',
    point: { label: 'Світло', anchor: 'living', lift: .76 },
    detail: 'Реле може вмикати й вимикати вибрані групи світильників. Спробуйте перемкнути світло у вітальні.', shot: [7.5, 6.7, 8.9], demo: 'light' },
  { id: 'kitchen', label: 'Кухня й вітальня', title: 'Кондиціонер і тепла підлога', mode: 'climate',
    point: { label: 'Клімат', anchor: 'climate', lift: .26 },
    detail: 'Кондиціонер охолоджує або обігріває повітря. Тепла підлога прогріває вибрану зону.', shot: [4.9, 7.45, 9.3] },
  { id: 'bedroom', label: 'Спальня', title: 'Світло й жалюзі', mode: 'lighting',
    point: { label: 'Жалюзі', anchor: 'bedroom', lift: .6 },
    detail: 'Спробуйте керувати основним світлом, нічником біля ліжка й жалюзі окремо.', shot: [8.6, 6.1, 6.65], demo: 'light-and-shade' },
  { id: 'hall', label: 'Передпокій', title: 'Сценарій на виході', mode: 'overview',
    point: { label: '«Пішли»', anchor: 'entry', lift: .58 },
    detail: 'Відчиніть двері, щоб перевірити датчик. Сценарій «Пішли» окремо показує, як квартира реагує на вихід.', shot: [3.15, 6.9, 8.3] },
  { id: 'bath', label: 'Санвузол', title: 'Датчик протікання', mode: 'safety',
    point: { label: 'Протікання', anchor: 'bath', lift: .52 },
    detail: 'Датчик на підлозі може подати сигнал на перекриття води. Імітуйте витік, щоб побачити реакцію.', shot: [3.7, 8.05, 7.7], demo: 'leak' },
  { id: 'balcony', label: 'Балкон', title: 'Балкон і краєвид квартири', mode: 'overview',
    detail: 'Огляньте балкон і його зв’язок із житловими кімнатами. Загальний вигляд повертає камеру до всієї квартири.', shot: [8.4, 7.15, 6.55] },
];

const cabinetPoint = {
  id: 'cabinet', label: 'Шафа в передпокої', title: 'Електрощит Gravity.box', mode: 'overview',
  point: { label: 'Електрощит', anchor: 'panel', lift: .61 },
  detail: 'Електрощит об’єднує захист кіл, локальний контролер і реле, які керують вибраними споживачами. Склад визначає проєкт.',
  shot: [6.4, 4.35, -2.1],
};
const floorPoint = {
  id: 'floor', label: 'Уся квартира', title: 'Тепла підлога', mode: 'climate',
  point: { label: 'Тепла підлога', anchor: 'floor', lift: .14 },
  detail: 'На моделі видно, як прогріваються зони підлоги по квартирі. Температуру й межі кожної зони визначає проєкт.',
  shot: [9.4, 17.1, 12.9],
};
const points = [...rooms, cabinetPoint, floorPoint];

const leakTiming = { detect: .84, close: 2.58, end: 3.25 };
const stories = {
  leave: {
    label: 'Пішли', title: 'Одна команда на виході',
    text: 'Світло гасне й квартира переходить у режим відсутності.',
    steps: [
      { id: 'before', label: 'На виході', title: 'Квартира перед виходом', text: 'У вітальні й спальні ще горить світло.',
        duration: 1.85, period: 'night', lights: [1, 1] },
      { id: 'lights', label: 'Світло', title: 'Кімнати поступово темнішають', text: 'Сценарій вимикає групи освітлення, які до нього включили.',
        duration: 2.15, period: 'night', lights: [0, 0], bedroomDelay: .38, shot: [11.5, 10.1, 12.4] },
      { id: 'climate', label: 'Клімат', title: 'Клімат переходить у режим відсутності', text: 'Цільова температура змінюється на задану для порожньої квартири.',
        duration: 2.5, period: 'night', lights: [0, 0], air: 'eco', anchor: 'living', shot: [6.1, 5.7, 8.1] },
      { id: 'security', label: 'Охорона', title: 'Вхідна зона під охороною', text: 'Підключена охоронна система активується, якщо це передбачено сценарієм.',
        duration: 2.35, period: 'night', lights: [0, 0], secure: true, anchor: 'entry', shot: [-3.9, 6.3, 7.8] },
    ],
  },
  morning: {
    label: 'Ранок', title: 'Ранок у розумній квартирі',
    text: 'Жалюзі відкриваються, а квартира переходить у ранковий режим.',
    steps: [
      { id: 'wake', label: 'Пробудження', title: 'День починається з нічника', text: 'Біля ліжка вмикається м’яке світло, жалюзі ще закриті.',
        duration: 2.1, period: 'night', lights: [.12, .12], bedside: .8, shades: 1, anchor: 'bedside', shot: [4.9, 6.05, 7.14] },
      { id: 'daylight', label: 'Денне світло', title: 'Жалюзі відкриваються', text: 'У вітальню й спальню надходить денне світло, нічник гасне.',
        duration: 2.85, reveal: .25, period: 'day', lights: [.27, .24], bedside: 0, shades: 0, anchor: 'bedroom', shot: [8.1, 5.95, 7.6] },
      { id: 'heating', label: 'Тепла підлога', title: 'Підлога прогрівається', text: 'Бурштинові контури показують активні зони підігріву в квартирі.',
        duration: 3.05, reveal: .48, period: 'day', lights: [.21, .2], bedside: 0, shades: 0, floor: true, shot: floorPoint.shot },
      { id: 'comfort', label: 'Клімат', title: 'Клімат підтримує комфорт', text: 'Підігрів працює, а потоки на моделі показують рух теплого повітря в спільній зоні.',
        duration: 2.6, period: 'day', lights: [.21, .2], bedside: 0, shades: 0, floor: true, air: 'warm', anchor: 'living', shot: [6.2, 7.8, 9.1] },
    ],
  },
  evening: {
    label: 'Вечір удома', title: 'Квартира переходить у вечірній режим',
    text: 'Світло стає м’якшим, жалюзі зачиняються, підлога прогрівається.',
    steps: [
      { id: 'arrive', label: 'Світло', title: 'У вітальні світло стає м’якшим', text: 'Вибрані світильники створюють м’яке вечірнє освітлення.',
        duration: 2.25, period: 'evening', lights: [.73, .28], bedside: .18, shades: 0, anchor: 'living', shot: [7.5, 6.7, 8.9] },
      { id: 'privacy', label: 'Жалюзі', title: 'Жалюзі закриваються', text: 'Жалюзі в кімнатах зачиняються, а налаштоване вечірнє світло залишається.',
        duration: 2.8, reveal: .22, period: 'night', lights: [.67, .24], bedside: .23, shades: 1, anchor: 'living', shot: [9.3, 7.9, 6.7] },
      { id: 'warmth', label: 'Клімат', title: 'Підігрів працює в кімнатах', text: 'На плані видно зони теплої підлоги й рух теплого повітря в спільній кімнаті.',
        duration: 3.05, reveal: .42, period: 'night', lights: [.64, .21], bedside: .23, shades: 1, floor: true, air: 'warm', shot: floorPoint.shot },
      { id: 'bedside', label: 'Нічник', title: 'У спальні залишається нічник', text: 'Основне світло в спальні згасає, біля ліжка залишається нічник.',
        duration: 2.45, period: 'night', lights: [.58, 0], bedside: .75, shades: 1, floor: true, anchor: 'bedside', shot: [4.9, 6.05, 7.14] },
    ],
  },
};

function storyStepButtons(steps) {
  return steps.map(({ label }, index) => `<button type="button" class="av-story-step" data-av-story-step="${index}" aria-controls="av-story-note" aria-pressed="false">${label}</button>`).join('');
}

function createViewerMarkup() {
  const viewer = document.createElement('div');
  viewer.className = 'apartment-viewer';
  viewer.dataset.apartmentViewer = '';
  viewer.dataset.avPeriod = 'day';
  viewer.dataset.avStoryKey = 'leave';
  viewer.innerHTML = `
    <div class="av-layout">
      <div class="av-stage">
        <p class="av-stage-failure" hidden>3D тимчасово недоступне. <a href="#plan">Переглянути 2D-план</a></p>
        <div class="av-stage-caption" aria-hidden="true"><strong>Загальний вигляд</strong></div>
        <button type="button" class="av-button av-stage-back" data-av-camera="point-home" hidden><span aria-hidden="true">‹</span> Уся квартира</button>
        <button type="button" class="av-button av-expand" aria-haspopup="dialog" aria-controls="av-presentation" title="На весь екран"><span class="av-expand-icon" aria-hidden="true"></span><span class="av-visually-hidden">На весь екран</span></button>
        <div class="av-hotspots" role="group" aria-label="Системи на 3D-моделі" hidden>
          ${points.map((room, index) => room.point ? `<button type="button" class="av-hotspot" data-av-room="${index}" data-av-point-id="${room.id}" aria-controls="av-system-details" aria-pressed="false" aria-label="${room.label}, ${room.point.label}" hidden><span class="av-hotspot-dot" aria-hidden="true">+</span><span class="av-hotspot-label" aria-hidden="true">${room.point.label}</span></button>` : '').join('')}
        </div>
        <p class="av-instructions" id="av-instructions"><span class="av-point-hint">Натисніть точку або обертайте модель</span><span class="av-drag-hint">Перетягніть, щоб обертати</span><span class="av-visually-hidden">. Стрілки клавіатури обертають модель, + і − змінюють масштаб.</span></p>
        <p class="av-test-caption" aria-hidden="true" hidden></p>
        <p class="av-floor-caption" aria-hidden="true">Підлога прогрівається</p>
        <details class="av-camera" hidden>
          <summary class="av-disclosure">Камера</summary>
          <div class="av-camera-actions" role="group" aria-label="Керування камерою">
            <button type="button" class="av-button" data-av-camera="zoom-out" aria-label="Віддалити">−</button>
            <button type="button" class="av-button" data-av-camera="zoom-in" aria-label="Наблизити">+</button>
            <button type="button" class="av-button" data-av-camera="top">Згори</button>
            <button type="button" class="av-button" data-av-camera="home">Загальний вигляд</button>
          </div>
        </details>
      </div>
      <div class="av-detail" id="av-detail">
        <div class="av-intro">
          <h3>Одна команда на виході</h3>
          <p>Світло гасне й квартира переходить у режим відсутності.</p>
        </div>
        <div class="av-modes" id="av-modes" role="group" aria-label="Системи квартири" hidden>
          ${Object.entries(modes).map(([key, { label }]) => `<button type="button" class="av-button" data-av-mode="${key}" aria-controls="av-system-details" aria-pressed="${key === 'overview'}">${label}</button>`).join('')}
        </div>
        <div class="av-system-details" id="av-system-details" hidden>
          <p class="av-room-label" hidden></p>
          <h3 tabindex="-1"></h3>
          <p class="av-description"></p>
          <div class="av-system-actions" role="group" aria-label="Дії в демонстрації"></div>
          <p class="av-status" role="status" aria-live="polite"></p>
          <fieldset class="av-period" hidden>
            <legend>Час доби</legend>
            <div>${Object.entries(periods).map(([key, { label }]) => `<button type="button" class="av-button" data-av-period="${key}" aria-pressed="${key === 'day'}">${label}</button>`).join('')}</div>
          </fieldset>
          <label class="av-brightness" hidden>Яскравість <input type="range" min="10" max="100" value="100" step="5"></label>
        </div>
        <div class="av-story-picker" data-av-story-picker role="group" aria-label="Сценарій 3D">
          ${Object.entries(stories).map(([key, story]) => `<button type="button" data-av-story-choice="${key}" aria-controls="av-story" aria-pressed="${key === 'leave'}" tabindex="${key === 'leave' ? 0 : -1}">${story.label}</button>`).join('')}
        </div>
        <button type="button" class="av-button av-tour-play av-story-play" data-av-story="play" aria-controls="av-story"><span class="av-tour-glyph" aria-hidden="true"></span><span>Запустити «Пішли»</span></button>
        <div id="av-story" class="av-story" hidden>
          <div class="av-story-note" id="av-story-note" role="status" aria-live="polite" hidden>
            <strong></strong><p></p>
            <div class="av-story-meter" aria-hidden="true">${stories.leave.steps.map(() => '<span></span>').join('')}</div>
          </div>
          <details class="av-story-sequence">
            <summary class="av-disclosure">Кроки сценарію</summary>
            <div class="av-story-steps" role="group" aria-label="Кроки сценарію">
              ${storyStepButtons(stories.leave.steps)}
            </div>
            <button type="button" class="av-reset" data-av-story="reset" hidden>Скинути сценарій</button>
          </details>
        </div>
        <button type="button" class="av-disclosure av-manual-toggle" aria-controls="av-modes av-system-details av-manual" aria-expanded="false">Кімнати й системи</button>
        <div id="av-manual" class="av-manual" hidden>
          <details class="av-room-controls">
            <summary class="av-disclosure">Тур кімнатами</summary>
            <div class="av-tour">
              <button type="button" class="av-button av-tour-play" data-av-tour="toggle"><span class="av-tour-glyph" aria-hidden="true"></span><span class="av-tour-label">Почати тур</span></button>
              <div class="av-room-list" role="group" aria-label="Вибрати кімнату для огляду">
                ${rooms.map((room, index) => `<button type="button" class="av-room" data-av-room="${index}" aria-controls="av-system-details" aria-pressed="false"><span class="av-room-number" aria-hidden="true">${index + 1}</span>${room.label}</button>`).join('')}
              </div>
              <div class="av-tour-progress">
                <button type="button" class="av-button av-tour-step" data-av-tour="previous" aria-label="Попередня кімната"><span aria-hidden="true">‹</span></button>
                <div class="av-tour-position">
                  <p role="status">Виберіть кімнату або запустіть тур.</p>
                  <div class="av-tour-track" aria-hidden="true"><span></span></div>
                </div>
                <button type="button" class="av-button av-tour-step" data-av-tour="next" aria-label="Наступна кімната"><span aria-hidden="true">›</span></button>
              </div>
            </div>
          </details>
        </div>
        <a class="av-quote-link" href="#estimate" hidden>Переглянути комплектації та ціни</a>
        <a class="av-quote-link av-reserve-link" href="#cabinet-3d" data-open-cabinet hidden>Оглянути електрощит у 3D</a>
      </div>
    </div>`;
  return viewer;
}

function attachPresentation(viewer, onReparent) {
  const open = viewer.querySelector('.av-expand');
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') {
    open.hidden = true;
    return;
  }
  dialog.id = 'av-presentation';
  dialog.className = 'av-presentation';
  dialog.setAttribute('aria-labelledby', 'av-presentation-title');
  dialog.innerHTML = `
    <div class="av-presentation-bar">
      <h3 id="av-presentation-title">3D-тур квартирою</h3>
      <button type="button" class="av-button" data-av-close>Закрити</button>
    </div>
    <div class="av-presentation-body"></div>`;
  const body = dialog.querySelector('.av-presentation-body');
  const close = dialog.querySelector('[data-av-close]');
  let placeholder;
  let page;
  document.body.append(dialog);

  function restore(returnFocus) {
    if (!placeholder) return;
    const previous = page;
    placeholder.replaceWith(viewer);
    placeholder = undefined;
    page = undefined;
    onReparent();
    if (!returnFocus || location.href !== previous.url) return;
    window.scrollTo({ top: previous.top, left: previous.left, behavior: 'instant' });
    open.focus({ preventScroll: true });
    const { top, bottom, left, right } = open.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight || left < 0 || right > window.innerWidth) {
      open.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }

  function dismiss(returnFocus = true) {
    if (!dialog.open) return;
    dialog.close();
    restore(returnFocus);
  }

  open.addEventListener('click', () => {
    if (dialog.open) return;
    page = { top: window.scrollY, left: window.scrollX, url: location.href };
    placeholder = document.createElement('div');
    placeholder.style.height = `${viewer.getBoundingClientRect().height}px`;
    placeholder.setAttribute('aria-hidden', 'true');
    viewer.replaceWith(placeholder);
    body.append(viewer);
    try {
      dialog.showModal();
      close.focus({ preventScroll: true });
    } catch {
      restore(true);
      return;
    }
    onReparent();
  });
  close.addEventListener('click', () => dismiss());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    const focused = document.activeElement;
    restore(focused === document.body || focused === open || dialog.contains(focused));
  });
  function handleNavigation() {
    if (page && location.href !== page.url) dismiss(false);
  }
  window.addEventListener('hashchange', handleNavigation);
  window.addEventListener('popstate', handleNavigation);
  return () => dismiss(false);
}

function makeGradient(stops) {
  const image = document.createElement('canvas');
  image.width = image.height = 128;
  const context = image.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function markerLabelPosition({ x, y, w, h }, occupied, width, height) {
  const right = x + 15;
  const left = x - w - 15;
  const above = y - h - 14;
  const below = y + 14;
  const centerY = y - h / 2;
  const centerX = x - w / 2;
  const horizontal = x < width * .48 ? [left, right] : [right, left];
  const candidates = [
    ...horizontal.map(side => [side, centerY]),
    [centerX, above], [centerX, below],
    ...horizontal.flatMap(side => [[side, above + 5], [side, below - 5]]),
    ...occupied.flatMap(box => horizontal.flatMap(side => [[side, box.y - h - 4], [side, box.y + box.h + 4]])),
  ];
  let best;
  let bestScore = Infinity;
  for (const [wantedX, wantedY] of candidates) {
    const labelX = THREE.MathUtils.clamp(wantedX, 8, width - w - 8);
    const labelY = THREE.MathUtils.clamp(wantedY, 7, height - h - 38);
    const gapX = Math.max(labelX - x, x - labelX - w, 0);
    const gapY = Math.max(labelY - y, y - labelY - h, 0);
    let score = Math.hypot(gapX, gapY) + .4 * (Math.abs(labelX - wantedX) + Math.abs(labelY - wantedY));
    if (score >= bestScore) continue;
    for (const box of occupied) {
      const overlapX = Math.min(labelX + w + 3, box.x + box.w) - Math.max(labelX - 3, box.x);
      const overlapY = Math.min(labelY + h + 3, box.y + box.h) - Math.max(labelY - 3, box.y);
      if (overlapX > 0 && overlapY > 0) score += 60 + overlapX * overlapY;
    }
    if (score < bestScore) {
      best = { x: labelX, y: labelY, w, h };
      bestScore = score;
    }
  }
  return best;
}

function createLighting(scene, anchors) {
  const glowMap = makeGradient([[0, '#fff1c4'], [.48, '#ffcf8250'], [1, '#ffb65a00']]);
  const group = new THREE.Group();
  const pools = [anchors.living, anchors.bedroom].map((anchor, index) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(index ? 3.5 : 4.6, index ? 3.4 : 4.2), new THREE.MeshBasicMaterial({
      map: glowMap, color: '#ffba58', transparent: true, depthWrite: false, opacity: 0,
    }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(anchor.x, .045, anchor.z);
    group.add(glow);

    const light = new THREE.PointLight('#ffc981', 0, 6, 2);
    light.position.set(anchor.x, 1.67, anchor.z);
    group.add(light);

    return { glow, light };
  });
  scene.add(group);
  group.visible = false;
  return { group, pools };
}

function createAirflow(scene, anchors) {
  const group = new THREE.Group();
  const origin = anchors.climate.clone();
  origin.y += .22;
  origin.z += .12;
  const living = anchors.living;
  const trails = Array.from({ length: 3 }, (_, index) => {
    const offset = (index - 1) * .31;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(origin.x + offset * .55, origin.y - .025, origin.z + .24),
      new THREE.Vector3(origin.x + offset, origin.y + .14, origin.z + .87),
      new THREE.Vector3(living.x + offset * 1.8, 1.34 - index * .075, living.z - .45),
      new THREE.Vector3(living.x - .2 + offset * 2.45, .58 + index * .08, living.z + .8),
    ]);
    const material = new THREE.MeshBasicMaterial({ color: '#68dddd', transparent: true, opacity: .72, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, .023, 6, false), material);
    group.add(mesh);
    const particles = Array.from({ length: 6 }, () => {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(.057, 9, 7), new THREE.MeshBasicMaterial({ color: '#e2ffff' }));
      group.add(bead);
      return bead;
    });
    return { curve, material, particles };
  });
  scene.add(group);
  group.visible = false;
  return { group, trails };
}

function createWaterSpill() {
  const group = new THREE.Group();
  group.position.set(3.52, .046, 8.91);
  const perimeter = [[.32, -.14], [.52, .11], [.49, .48], [.52, .80], [.32, 1.14], [.10, 1.36],
    [-.29, 1.31], [-.48, 1.02], [-.92, .95], [-1.06, .73], [-.91, .45], [-1.23, .27], [-1.31, .04],
    [-1.18, -.22], [-.91, -.32], [-.57, -.17], [-.27, -.31], [.07, -.25]];
  const shape = new THREE.Shape();
  const last = perimeter[perimeter.length - 1];
  shape.moveTo((last[0] + perimeter[0][0]) * .5, -(last[1] + perimeter[0][1]) * .5);
  for (const [index, current] of perimeter.entries()) {
    const next = perimeter[(index + 1) % perimeter.length];
    shape.quadraticCurveTo(current[0], -current[1], (current[0] + next[0]) * .5, -(current[1] + next[1]) * .5);
  }
  const surface = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#24b9df', transparent: true, opacity: .68, depthWrite: false, toneMapped: false }));
  group.add(surface);
  const scallops = shape.getPoints(10).map(point => new THREE.Vector3(point.x, .003, -point.y));
  const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(scallops),
    new THREE.LineBasicMaterial({ color: '#78e1fa', transparent: true, opacity: .88, depthWrite: false, toneMapped: false }));
  group.add(edge);

  const ripples = [];
  for (const [x, z, extent] of [[-.2, .13, .24], [-.84, .27, .19], [.05, .91, .24]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#e2faff', transparent: true, opacity: .7, depthWrite: false, toneMapped: false }));
    ring.position.set(x, .006, z);
    ripples.push({ ring, extent });
    group.add(ring);
  }
  const dropShape = new THREE.SphereGeometry(.034, 8, 7);
  const dropMaterial = new THREE.MeshBasicMaterial({ color: '#8ce9ff', toneMapped: false });
  const drops = Array.from({ length: 4 }, () => new THREE.Mesh(dropShape, dropMaterial));
  return { group, surface, edge, ripples, drops };
}

function createSafety(scene, anchors) {
  const group = new THREE.Group();
  const wet = anchors.bath;
  const rings = Array.from({ length: 3 }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(.83, 1, 48), new THREE.MeshBasicMaterial({
      color: '#58dee9', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false,
    }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wet.x, .08, wet.z);
    group.add(ring);
    return ring;
  });
  const start = new THREE.Vector3(wet.x, .16, wet.z);
  const valve = anchors.valve?.clone() ?? new THREE.Vector3(wet.x - .72, .46, wet.z - .67);
  const path = new THREE.CatmullRomCurve3([start, new THREE.Vector3(wet.x, .18, valve.z), new THREE.Vector3(valve.x, .25, valve.z), valve]);
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(path, 35, .042, 8, false), new THREE.MeshBasicMaterial({
    color: '#70e5eb', transparent: true, opacity: 0, depthWrite: false,
  }));
  group.add(pipe);
  const signal = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), new THREE.MeshBasicMaterial({ color: '#e7ffff' }));
  group.add(signal);
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(.10, 14, 10), new THREE.MeshBasicMaterial({ color: '#3acbd4' }));
  sensor.position.copy(start);
  sensor.position.y += .12;
  group.add(sensor);
  const valveMark = new THREE.Mesh(new THREE.TorusGeometry(.17, .03, 10, 26), new THREE.MeshBasicMaterial({ color: '#79dce0' }));
  valveMark.position.copy(valve);
  valveMark.rotation.x = -Math.PI / 2;
  group.add(valveMark);
  const spill = createWaterSpill();
  group.add(spill.group, ...spill.drops);
  scene.add(group);
  group.visible = false;
  return { group, rings, path, pipe, signal, sensor, valveMark, spill };
}

function createRoomFocus(scene) {
  const radius = new THREE.RingGeometry(.62, .67, 48);
  radius.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: '#f1a458', opacity: .57, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(radius, material);
  ring.visible = false;
  scene.add(ring);
  return ring;
}

function createSmokeSignal(scene) {
  const group = new THREE.Group();
  const shape = new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 2 }, () => {
    const ring = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({
      color: '#ffab68', transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    group.add(ring);
    return ring;
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.115, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe0a6' }));
  group.add(beacon);
  group.visible = false;
  scene.add(group);
  return { group, rings };
}

function createEntrySignal(scene, entry) {
  const group = new THREE.Group();
  group.position.set(entry.x, .095, entry.z);
  const ringShape = new THREE.RingGeometry(.84, 1, 48).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 2 }, () => {
    const ring = new THREE.Mesh(ringShape, new THREE.MeshBasicMaterial({
      color: '#b6e7a5', opacity: .76, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    group.add(ring);
    return ring;
  });

  const badge = new THREE.Group();
  badge.position.y = .76;
  const outline = new THREE.Mesh(new THREE.CircleGeometry(.33, 36), new THREE.MeshBasicMaterial({ color: '#cceeb9' }));
  const face = new THREE.Mesh(new THREE.CircleGeometry(.29, 36), new THREE.MeshBasicMaterial({ color: '#315946' }));
  face.position.z = .008;
  const checkLine = new THREE.CurvePath();
  const checkPoints = [new THREE.Vector3(-.14, .005, .02), new THREE.Vector3(-.041, -.089, .02), new THREE.Vector3(.155, .114, .02)];
  checkLine.add(new THREE.LineCurve3(checkPoints[0], checkPoints[1]));
  checkLine.add(new THREE.LineCurve3(checkPoints[1], checkPoints[2]));
  const checkmark = new THREE.Mesh(new THREE.TubeGeometry(checkLine, 12, .026, 7, false), new THREE.MeshBasicMaterial({ color: '#e5ffd6' }));
  badge.add(outline, face, checkmark);
  group.add(badge);
  group.visible = false;
  scene.add(group);
  return { group, rings, badge };
}

export function mountApartmentViewer(section) {
  const host = section.querySelector('[data-apartment-mount]') ?? section;
  if (host.querySelector('.apartment-viewer')) return;

  const viewer = createViewerMarkup();
  const stage = viewer.querySelector('.av-stage');
  const status = viewer.querySelector('.av-status');
  const detail = viewer.querySelector('.av-system-details');
  const pointTitle = detail.querySelector('h3');
  const pointRoom = detail.querySelector('.av-room-label');
  const intro = viewer.querySelector('.av-intro');
  const modeControls = viewer.querySelector('.av-modes');
  const overviewButton = viewer.querySelector('.av-stage-back');
  const testCaption = viewer.querySelector('.av-test-caption');
  const quoteLink = viewer.querySelector('.av-quote-link');
  const reserveLink = viewer.querySelector('.av-reserve-link');
  const actionGroup = viewer.querySelector('.av-system-actions');
  const periodControls = viewer.querySelector('.av-period');
  const brightnessControl = viewer.querySelector('.av-brightness');
  const stageCaption = viewer.querySelector('.av-stage-caption strong');
  const roomButtons = [...viewer.querySelectorAll('[data-av-room]')];
  const hotspotLayer = viewer.querySelector('.av-hotspots');
  const hotspots = [...hotspotLayer.querySelectorAll('.av-hotspot')];
  const markerLabels = hotspots.map(button => button.querySelector('.av-hotspot-label'));
  const labelSizes = new Map();
  const tourButton = viewer.querySelector('[data-av-tour="toggle"]');
  const tourLabel = tourButton.querySelector('.av-tour-label');
  const previousStop = viewer.querySelector('[data-av-tour="previous"]');
  const nextStop = viewer.querySelector('[data-av-tour="next"]');
  const tourPosition = viewer.querySelector('.av-tour-position p');
  const tourTrack = viewer.querySelector('.av-tour-track span');
  const manualPanel = viewer.querySelector('.av-manual');
  const manualToggle = viewer.querySelector('.av-manual-toggle');
  const roomControls = viewer.querySelector('.av-room-controls');
  const cameraTools = viewer.querySelector('.av-camera');
  const storyPanel = viewer.querySelector('.av-story');
  const storyPicker = viewer.querySelector('[data-av-story-picker]');
  const storyChoices = [...storyPicker.querySelectorAll('[data-av-story-choice]')];
  const storyPlay = viewer.querySelector('[data-av-story="play"]');
  const storyReset = viewer.querySelector('[data-av-story="reset"]');
  const storySteps = storyPanel.querySelector('.av-story-steps');
  let storyButtons = [...storySteps.querySelectorAll('[data-av-story-step]')];
  const storyNote = storyPanel.querySelector('.av-story-note');
  const storyTitle = storyNote.querySelector('strong');
  const storyText = storyNote.querySelector('p');
  const storyMeter = [...storyNote.querySelector('.av-story-meter').children];
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(37, 1, .08, 85);
  const home = new THREE.Vector3(19.8, 14.5, 20.1);
  const center = new THREE.Vector3(7.0, .34, 5.48);
  const above = new THREE.Vector3(7.0, 23.2, 7.38);
  camera.position.copy(home);

  const canvas = renderer.domElement;
  canvas.className = 'av-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Інтерактивна 3D-модель однокімнатної квартири Gravity');
  canvas.setAttribute('aria-describedby', 'av-instructions');
  canvas.tabIndex = 0;

  const sky = new THREE.HemisphereLight('#fff7ed', '#aa8674', 2.18);
  const sun = new THREE.DirectionalLight('#fff2d9', 2.1);
  sun.position.set(4, 16, -2.5);
  sun.target.position.set(7, 0, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9, bottom: -9, far: 32 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .024;
  sun.shadow.bias = -.00015;
  sun.shadow.intensity = .66;
  const rim = new THREE.DirectionalLight('#e4ebf7', .91);
  rim.position.set(17, 9, 12);
  const periodPalette = new Map(Object.entries(periods).map(([key, definition]) => [key, {
    ...definition,
    sky: new THREE.Color(definition.sky),
    ground: new THREE.Color(definition.ground),
    sun: new THREE.Color(definition.sun),
    rim: new THREE.Color(definition.rim),
    position: new THREE.Vector3(...definition.position),
  }]));
  scene.add(sky, sun, sun.target, rim);

  const floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshBasicMaterial({
    map: makeGradient([[0, '#472e1d6b'], [.43, '#593d2854'], [.74, '#7c5a3b19'], [1, '#9d775500']]),
    transparent: true, depthWrite: false,
  }));
  floorShadow.position.set(6.55, -.59, 5.74);
  floorShadow.rotation.x = -Math.PI / 2;
  scene.add(floorShadow);

  const apartment = buildApartment(THREE);
  scene.add(apartment.group);
  const lighting = createLighting(scene, apartment.anchors);
  const airflow = createAirflow(scene, apartment.anchors);
  const heatGradient = makeGradient([[0, '#fff0a6'], [.42, '#ffbd659e'], [.74, '#f5982a69'], [1, '#ef713900']]);
  const heatedFloor = createFloorHeating(scene, center, apartment.floorZones, heatGradient);
  const safety = createSafety(scene, apartment.anchors);
  const smoke = createSmokeSignal(scene);
  const roomFocus = createRoomFocus(scene);
  const entrySignal = createEntrySignal(scene, apartment.anchors.entry ?? apartment.anchors.hall);
  const practicalLights = (apartment.lights ?? []).filter(light => light?.isLight);
  const baseline = practicalLights.map(light => light.intensity);
  const fixtures = (apartment.fixtures ?? []).filter(fixture => Number.isFinite(fixture.on) && fixture.material?.isMaterial);
  const shades = typeof apartment.setShadeProgress === 'function'
    ? { living: { progress: 0, target: 0 }, bedroom: { progress: 0, target: 0 } } : undefined;

  stage.prepend(canvas);
  host.append(viewer);
  const closePresentationForNavigation = attachPresentation(viewer, invalidateHotspotLayout);

  const controls = new OrbitControls(camera, canvas);
  canvas.style.removeProperty('touch-action');
  controls.enablePan = false;
  controls.enableDamping = !media.matches;
  controls.dampingFactor = .11;
  controls.rotateSpeed = .72;
  controls.zoomSpeed = .83;
  controls.minDistance = 10;
  controls.maxDistance = 37;
  controls.minPolarAngle = .07;
  controls.maxPolarAngle = Math.PI * .47;
  controls.target.copy(center);
  controls.update();

  let mode = 'overview';
  let lightOn = true;
  let lightLevel = 1;
  const lightStrength = [0, 0];
  let airWarm = false;
  let airflowStrength = 0;
  let airflowColor = 'cool';
  let floorEnabled = false;
  let floorStrength = 0;
  let bedsideEnabled = false;
  let bedsideStrength = 0;
  let doorOpen = false;
  let doorProgress = 0;
  let leakActive = false;
  let smokeRoom = '';
  let elapsed = 0;
  let duration = 0;
  let frame = 0;
  let last = 0;
  let cameraMove;
  let visible = false;
  let available = true;
  let hotspotsDirty = true;
  let safetyLabel = '';
  let activeRoom = -1;
  let pointSelected = false;
  let roomLighting = '';
  let effectForTour = false;
  let periodMove;
  const size = new THREE.Vector2();
  const orbit = new THREE.Spherical();
  const follow = new THREE.Vector3();
  const curvePoint = new THREE.Vector3();
  const projectPoint = new THREE.Vector3();
  const cameraOffset = new THREE.Spherical();
  const tour = { playing: false, elapsed: 0, finished: false, demoStarted: false };
  const story = { key: 'leave', open: false, step: -1, time: 0, motion: 0, revealUntil: 0,
    playing: false, completed: false, frozen: false, previous: undefined };
  const stopLength = 5.2;

  function requestRender() {
    if (!frame && visible && available && !document.hidden) frame = requestAnimationFrame(render);
  }

  function invalidateHotspotLayout() {
    labelSizes.clear();
    hotspotsDirty = true;
    requestRender();
  }

  function fit() {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight || (size.x === clientWidth && size.y === clientHeight)) return;
    size.set(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.fov = camera.aspect < .91 ? 44 : 37;
    camera.setViewOffset(clientWidth, clientHeight, 0, clientHeight * .085, clientWidth, clientHeight);
    renderer.setSize(clientWidth, clientHeight, false);
    invalidateHotspotLayout();
  }

  function updateStatus(text) {
    if (status.textContent !== text) status.textContent = text;
  }

  function refreshTour() {
    const room = points[activeRoom];
    const inTour = activeRoom >= 0 && activeRoom < rooms.length;
    viewer.dataset.avActiveRoom = room?.id ?? '';
    viewer.dataset.avTourState = tour.finished ? 'finished' : tour.playing ? 'playing' : tour.elapsed ? 'paused' : 'ready';
    hotspotLayer.classList.toggle('av-hotspots-overview', activeRoom < 0);
    if (!story.open) stageCaption.textContent = room?.label ?? 'Загальний вигляд';
    tourLabel.textContent = tour.playing ? 'Пауза' : tour.finished ? 'Повторити' : room && tour.elapsed > 0 ? 'Продовжити' : 'Почати тур';
    tourButton.dataset.playing = String(tour.playing);
    previousStop.disabled = !inTour || activeRoom <= 0;
    nextStop.disabled = activeRoom === rooms.length - 1;
    const step = inTour ? `${activeRoom + 1} з ${rooms.length} · ${room.label}` : 'Виберіть кімнату або запустіть тур.';
    if (tourPosition.textContent !== step) tourPosition.textContent = step;
    for (const button of roomButtons) button.setAttribute('aria-pressed', String(Number(button.dataset.avRoom) === activeRoom));
    refreshProgress();
  }

  function refreshProgress() {
    const progress = activeRoom < 0 || activeRoom >= rooms.length ? 0 : (activeRoom + tour.elapsed / stopLength) / rooms.length;
    tourTrack.style.transform = `scaleX(${progress})`;
  }

  function placeHotspots() {
    if (hotspotLayer.hidden || !size.x || !size.y) return;
    camera.updateMatrixWorld();
    const placed = [];
    const marginX = 42 / size.x;
    const marginY = 42 / size.y;
    for (const [index, hotspot] of hotspots.entries()) {
      const point = points[Number(hotspot.dataset.avRoom)].point;
      projectPoint.copy(apartment.anchors[point.anchor]);
      projectPoint.y += point.lift;
      projectPoint.project(camera);
      const offscreen = Math.abs(projectPoint.x) > 1 - marginX || Math.abs(projectPoint.y) > 1 - marginY || Math.abs(projectPoint.z) > 1;
      hotspot.hidden = offscreen;
      if (!offscreen) {
        const x = Math.round((projectPoint.x + 1) * .5 * size.x);
        const y = Math.round((1 - projectPoint.y) * .5 * size.y);
        hotspot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        const label = markerLabels[index];
        if (!labelSizes.has(label)) {
          const { width: w, height: h } = label.getBoundingClientRect();
          labelSizes.set(label, { w, h });
        }
        placed.push({ x, y, label, ...labelSizes.get(label) });
      }
    }
    const occupied = [{ x: size.x - 65, y: 3, w: 61, h: 55 },
      ...placed.map(({ x, y }) => ({ x: x - 12, y: y - 12, w: 24, h: 24 }))];
    for (const marker of placed) {
      const label = markerLabelPosition(marker, occupied, size.x, size.y);
      occupied.push(label);
      marker.label.style.transform = `translate(${label.x - marker.x}px, ${label.y - marker.y}px)`;
      const leadX = THREE.MathUtils.clamp(marker.x, label.x, label.x + label.w) - marker.x;
      const leadY = THREE.MathUtils.clamp(marker.y, label.y, label.y + label.h) - marker.y;
      marker.label.parentElement.style.setProperty('--av-lead', `${Math.hypot(leadX, leadY)}px`);
      marker.label.parentElement.style.setProperty('--av-lead-angle', `${Math.atan2(leadY, leadX)}rad`);
    }
  }

  function updateSafetyStatus(time) {
    const phase = !leakActive ? '' : time >= leakTiming.close ? 'closed' : time >= leakTiming.detect ? 'detected' : 'spill';
    const message = {
      '': 'Датчик у ванній готовий до перевірки.',
      spill: 'Вода розтікається підлогою і доходить до датчика.',
      detected: 'Датчик виявив воду. Контролер подає команду на перекриття.',
      closed: 'Кран перекрив подачу. Вода, що розлилася, залишається на підлозі.',
    }[phase];
    const stageLabel = { spill: 'Вода на підлозі', detected: 'Сигнал від датчика', closed: 'Подачу води перекрито' }[phase];
    if (message !== safetyLabel) {
      safetyLabel = message;
      updateStatus(message);
      if (phase) viewer.dataset.avLeakStage = phase;
      else delete viewer.dataset.avLeakStage;
      testCaption.hidden = !phase;
      testCaption.textContent = stageLabel ?? '';
    }
  }

  function choosePeriod(key) {
    const target = periodPalette.get(key);
    if (!target || viewer.dataset.avPeriod === key) return;
    viewer.dataset.avPeriod = key;
    for (const button of periodControls.querySelectorAll('[data-av-period]')) {
      button.setAttribute('aria-pressed', String(button.dataset.avPeriod === key));
    }
    const from = {
      sky: sky.color.clone(), ground: sky.groundColor.clone(), sun: sun.color.clone(), rim: rim.color.clone(),
      position: sun.position.clone(), ambient: sky.intensity, sunlight: sun.intensity, fill: rim.intensity,
      exposure: renderer.toneMappingExposure, shadow: sun.shadow.intensity,
    };
    periodMove = { from, target, progress: 0, sinceShadow: 0 };
    if (media.matches) updatePeriod(0);
    requestRender();
  }

  function updatePeriod(dt) {
    if (!periodMove) return false;
    const { from, target } = periodMove;
    const t = media.matches ? 1 : Math.min(1, periodMove.progress + dt / .90);
    periodMove.progress = t;
    const eased = t * t * (3 - 2 * t);
    sky.color.lerpColors(from.sky, target.sky, eased);
    sky.groundColor.lerpColors(from.ground, target.ground, eased);
    sun.color.lerpColors(from.sun, target.sun, eased);
    rim.color.lerpColors(from.rim, target.rim, eased);
    sun.position.lerpVectors(from.position, target.position, eased);
    sky.intensity = THREE.MathUtils.lerp(from.ambient, target.ambient, eased);
    sun.intensity = THREE.MathUtils.lerp(from.sunlight, target.sunlight, eased);
    rim.intensity = THREE.MathUtils.lerp(from.fill, target.fill, eased);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(from.exposure, target.exposure, eased);
    sun.shadow.intensity = THREE.MathUtils.lerp(from.shadow, target.shadow, eased);
    // Throttle the moving shadow map instead of redrawing it on every frame.
    periodMove.sinceShadow += dt;
    if (t === 1 || periodMove.sinceShadow >= .13) {
      renderer.shadowMap.needsUpdate = true;
      periodMove.sinceShadow = 0;
    }
    if (t === 1) periodMove = undefined;
    return Boolean(periodMove);
  }

  function updateEffects(dt, storyFrame) {
    const lightingMode = Boolean(storyFrame) || mode === 'lighting';
    const storyBedroom = storyFrame && (story.time < (storyFrame.bedroomDelay ?? 0) ? 1 : storyFrame.lights[1]);
    const lampTarget = storyFrame?.bedside ?? storyBedroom ?? Number(bedsideEnabled);
    if (media.matches) bedsideStrength = lampTarget;
    else bedsideStrength += (lampTarget - bedsideStrength) * Math.min(1, dt * 9);
    if (Math.abs(lampTarget - bedsideStrength) < .005) bedsideStrength = lampTarget;
    let lampMoving = false;
    for (const [index, room] of ['living', 'bedroom'].entries()) {
      const storyLight = index === 0 ? storyFrame?.lights[0] : storyBedroom;
      const target = storyLight ?? (lightingMode && lightOn && (!roomLighting || roomLighting === room) ? lightLevel : 0);
      if (media.matches) lightStrength[index] = target;
      else lightStrength[index] += (target - lightStrength[index]) * Math.min(1, dt * 10);
      if (Math.abs(target - lightStrength[index]) < .005) lightStrength[index] = target;
      if (lightStrength[index] !== target) lampMoving = true;
    }
    lighting.group.visible = lightingMode;
    function fixtureStrength(room) {
      if (room === 'bedside') return bedsideStrength;
      if (!lightingMode) return 1;
      if (room === 'living') return lightStrength[0];
      if (room === 'bedroom') return lightStrength[1];
      return 1;
    }
    for (const [index, light] of practicalLights.entries()) {
      light.intensity = baseline[index] * fixtureStrength(light.userData.room);
    }
    for (const fixture of fixtures) {
      fixture.material.emissiveIntensity = fixture.on * fixtureStrength(fixture.room);
    }
    lighting.pools.forEach(({ glow, light }, index) => {
      glow.material.opacity = lightStrength[index] * .85;
      light.intensity = lightStrength[index] * (index ? 11 : 15);
    });

    smoke.group.visible = Boolean(smokeRoom) && !story.open;
    if (smoke.group.visible) {
      smoke.rings.forEach((ring, index) => {
        const progress = Math.min(1, Math.max(0, (elapsed - index * .14) / 1.6));
        ring.scale.setScalar(.26 + index * .27 + .67 * progress);
        ring.material.opacity = .76 - .46 * progress;
      });
    }

    const floorTarget = Number(story.open ? Boolean(storyFrame?.floor) : mode === 'climate' && floorEnabled);
    if (media.matches) floorStrength = floorTarget;
    else floorStrength += (floorTarget - floorStrength) * Math.min(1, dt * 3.3);
    if (Math.abs(floorTarget - floorStrength) < .006) floorStrength = floorTarget;
    heatedFloor.setStrength(floorStrength);

    const doorTarget = Number(doorOpen);
    if (doorProgress !== doorTarget && apartment.setEntryDoor) {
      const step = media.matches ? 1 : dt / .58;
      doorProgress += Math.sign(doorTarget - doorProgress) * Math.min(step, Math.abs(doorTarget - doorProgress));
      apartment.setEntryDoor(doorProgress);
      if (doorProgress === doorTarget) {
        renderer.shadowMap.needsUpdate = true;
        if (pointSelected && points[activeRoom]?.id === 'hall') syncActions();
      }
    }

    const air = story.open ? storyFrame?.air : mode === 'climate' && !floorEnabled ? (airWarm ? 'warm' : 'cool') : undefined;
    const airTarget = Number(Boolean(air));
    if (air) airflowColor = air;
    if (media.matches) airflowStrength = airTarget;
    else airflowStrength += (airTarget - airflowStrength) * Math.min(1, dt * 6);
    if (Math.abs(airTarget - airflowStrength) < .006) airflowStrength = airTarget;
    const economyAir = airflowColor === 'eco';
    const warmAir = airflowColor === 'warm';
    airflow.group.visible = airflowStrength > 0;
    if (airflow.group.visible) airflow.trails.forEach(({ curve, material, particles }, index) => {
      const time = story.open ? story.motion : elapsed;
      material.color.set(economyAir ? '#91e6ce' : warmAir ? '#f29b4d' : '#4cbdce');
      material.opacity = airflowStrength * (economyAir ? .41 : .72);
      particles.forEach((bead, particle) => {
        const phase = (particle / particles.length + index * .11 + time * (economyAir ? .23 : .42)) % 1;
        bead.visible = !economyAir || particle % 2 === 0;
        bead.position.copy(curve.getPoint(phase, curvePoint));
        bead.scale.setScalar(airflowStrength * (.75 + .27 * Math.sin(phase * Math.PI)));
        bead.material.color.set(economyAir ? '#ceffe8' : warmAir ? '#fff0ba' : '#c9f5ff');
      });
    });

    entrySignal.group.visible = Boolean(storyFrame?.secure);
    if (entrySignal.group.visible) {
      const pulse = Math.min(story.time / 1.25, 1);
      entrySignal.badge.quaternion.copy(camera.quaternion);
      entrySignal.badge.scale.setScalar(.8 + .2 * Math.min(pulse * 2.4, 1));
      entrySignal.rings.forEach((ring, index) => {
        ring.scale.setScalar(.43 + index * .27 + pulse * (index ? .52 : .15));
        ring.material.opacity = index ? .55 * (1 - pulse) : .61;
      });
    }

    safety.group.visible = !story.open && mode === 'safety';
    if (safety.group.visible) {
      const time = leakActive ? elapsed : 0;
      const detected = time >= leakTiming.detect;
      const valveClosed = time >= leakTiming.close;
      safety.sensor.material.color.set(detected ? '#12aaa8' : '#dfb777');
      safety.valveMark.material.color.set(valveClosed ? '#51ae7b' : '#e49a5b');
      safety.valveMark.rotation.z = valveClosed ? Math.PI / 2 : 0;
      safety.pipe.material.opacity = detected ? .77 : .16;
      safety.signal.visible = detected && !valveClosed;
      const signalProgress = THREE.MathUtils.clamp((time - leakTiming.detect) / (leakTiming.close - leakTiming.detect), 0, 1);
      safety.signal.position.copy(safety.path.getPoint(signalProgress, curvePoint));
      const spread = Math.min(time / leakTiming.close, 1);
      const water = safety.spill;
      water.group.visible = leakActive;
      const spreadSize = .11 + .89 * Math.pow(spread, .59);
      water.group.scale.set(spreadSize, 1, spreadSize);
      water.surface.material.opacity = .47 + spread * .23;
      water.ripples.forEach(({ ring, extent }, index) => {
        const ripple = (time * 1.62 + index * .28) % 1;
        ring.visible = !valveClosed && (index === 0 || spread > .3);
        ring.scale.setScalar(extent * (.24 + ripple));
        ring.material.opacity = (1 - ripple) * .63;
      });
      water.drops.forEach((drop, index) => {
        const falling = (time * 2.6 + index / water.drops.length) % 1;
        drop.visible = leakActive && !valveClosed;
        drop.position.set(3.52 + .12 * falling, .047 + .62 * (1 - falling * falling), 8.91 + .08 * falling);
      });
      safety.rings.forEach((ring, index) => {
        const phase = (time * 1.1 + index / safety.rings.length) % 1;
        ring.visible = detected && !valveClosed;
        ring.scale.setScalar(.16 + phase * .61);
        ring.material.opacity = (1 - phase) * .89;
      });
      updateSafetyStatus(time);
    }
    return lampMoving || floorStrength !== floorTarget || bedsideStrength !== lampTarget || doorProgress !== doorTarget || airflowStrength !== airTarget;
  }

  function updateShades(dt, storyFrame) {
    if (!shades) return false;
    let moving = false;
    let moved = false;
    for (const [room, shade] of Object.entries(shades)) {
      const target = storyFrame?.shades ?? shade.target;
      if (shade.progress === target) continue;
      const step = media.matches ? 1 : dt / .92;
      if (!step) return true;
      const direction = Math.sign(target - shade.progress);
      shade.progress += direction * Math.min(Math.abs(target - shade.progress), step);
      apartment.setShadeProgress(room, shade.progress);
      moved = true;
      moving ||= shade.progress !== target;
    }
    if (moved && !moving) {
      renderer.shadowMap.needsUpdate = true;
      if (mode === 'lighting') syncActions();
    }
    return moving;
  }

  function render(now) {
    frame = 0;
    if (!visible || !available || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, .18) : 1 / 60;
    last = now;
    if (tour.playing) advanceTour(dt);
    if (story.playing) advanceStory(dt);
    const effectsActive = !story.frozen && (!effectForTour || tour.playing || story.open);
    if (elapsed < duration && effectsActive && !story.open) elapsed = Math.min(elapsed + dt, duration);
    if (cameraMove && (!cameraMove.guided || tour.playing || story.playing)) {
      hotspotsDirty = true;
      cameraMove.progress += dt / cameraMove.seconds;
      const t = Math.min(1, cameraMove.progress);
      const { from, to, fromTarget, toTarget, theta, lift, narrative } = cameraMove;
      const eased = narrative ? t * t * t * (10 + t * (6 * t - 15)) : t * t * (3 - 2 * t);
      cameraOffset.radius = THREE.MathUtils.lerp(from.radius, to.radius, eased);
      cameraOffset.phi = THREE.MathUtils.lerp(from.phi, to.phi, eased) - Math.sin(Math.PI * eased) * lift;
      cameraOffset.theta = from.theta + theta * eased;
      controls.target.copy(fromTarget).lerp(toTarget, eased);
      camera.position.copy(follow.setFromSpherical(cameraOffset).add(controls.target));
      if (t >= 1) cameraMove = undefined;
    }
    const controlsMoved = controls.update();
    const effectsDelta = effectsActive ? dt : 0;
    const steps = stories[story.key].steps;
    const storyFrame = steps[story.time < story.revealUntil ? story.step - 1 : story.step];
    if (storyFrame) choosePeriod(storyFrame.period);
    const periodMoving = !story.frozen && updatePeriod(dt);
    const lampMoving = updateEffects(effectsDelta, storyFrame);
    const shadesMoving = updateShades(effectsDelta, storyFrame);
    renderer.render(scene, camera);
    if (hotspotsDirty) {
      placeHotspots();
      hotspotsDirty = false;
    }
    if (tour.playing || story.playing || (cameraMove && !cameraMove.guided) || controlsMoved || periodMoving ||
      (effectsActive && (lampMoving || shadesMoving || (!story.open && elapsed < duration)))) requestRender();
    else last = 0;
  }

  function setRun(seconds) {
    elapsed = media.matches ? seconds : 0;
    duration = seconds;
    last = 0;
    requestRender();
  }

  function syncQuote(quote) {
    quoteLink.href = quote ? '#estimate-numbers' : '#estimate';
    quoteLink.textContent = quote?.label ?? 'Переглянути комплектації та ціни';
    if (quote) {
      quoteLink.dataset.quoteJump = quote.scope;
      quoteLink.dataset.quoteSection = String(quote.section);
    } else {
      delete quoteLink.dataset.quoteJump;
      delete quoteLink.dataset.quoteSection;
    }
  }

  function setMode(key, room) {
    mode = key;
    smokeRoom = '';
    viewer.dataset.avActiveMode = key;
    const next = modes[key];
    syncQuote(quoteTargets[key]);
    for (const button of viewer.querySelectorAll('[data-av-mode]')) button.setAttribute('aria-pressed', String(button.dataset.avMode === key));
    pointTitle.textContent = room?.title ?? next.title;
    pointRoom.textContent = room?.label ?? '';
    detail.querySelector('.av-description').textContent = room?.detail ?? next.description;
    let actions = next.actions;
    if (pointSelected && room?.id === 'hall') actions = [['entry-door', 'Відчинити двері']];
    if (pointSelected && key === 'lighting') actions = [['light-toggle', 'Перемкнути світло']];
    if (pointSelected && key === 'climate') actions = [['air-toggle', 'Перемкнути клімат']];
    if (key === 'climate') actions = [...actions, ['floor-heat', 'Увімкнути теплу підлогу']];
    if (room === floorPoint) actions = [['floor-heat', 'Увімкнути теплу підлогу']];
    if (pointSelected && room?.id === 'bedroom') actions = [...actions, ['bedside', 'Увімкнути нічник']];
    if (key === 'lighting' && shades && (!pointSelected || room?.id === 'bedroom')) {
      actions = [...actions, ['shade', 'Закрити жалюзі']];
    }
    if (pointSelected && key === 'lighting') actions = [...actions, ['smoke', 'Перевірити датчик диму']];
    actionGroup.replaceChildren(...actions.map(([action, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'av-button';
      button.dataset.avAction = action;
      button.textContent = label;
      return button;
    }));
    if (key === 'overview') updateStatus(next.status);
    if (key === 'safety') safetyLabel = '';
    setRun(key === 'climate' && !floorEnabled ? 7.5 : key === 'safety' && leakActive ? leakTiming.end : 0);
    syncControls();
    syncActions();
  }

  function syncActions() {
    const states = { 'light-on': lightOn, 'light-off': !lightOn, 'air-cool': !airWarm, 'air-warm': airWarm };
    const shadeStates = controlledShades().map(room => shades?.[room]).filter(Boolean);
    const areShadesClosed = shadeStates.length && shadeStates.every(shade => shade.target === 1);
    for (const button of actionGroup.querySelectorAll('[data-av-action]')) {
      const key = button.dataset.avAction;
      if (key in states) button.setAttribute('aria-pressed', String(states[key]));
      if (key === 'leak-reset') {
        button.disabled = !leakActive;
        button.hidden = pointSelected && !leakActive;
      }
      if (key === 'light-toggle') button.textContent = lightOn ? 'Вимкнути світло' : 'Увімкнути світло';
      if (key === 'air-toggle') button.textContent = airWarm ? 'Увімкнути охолодження' : 'Увімкнути обігрів повітря';
      if (key === 'floor-heat') {
        button.setAttribute('aria-pressed', String(floorEnabled));
        button.textContent = floorEnabled ? 'Вимкнути теплу підлогу' : 'Увімкнути теплу підлогу';
      }
      if (key === 'bedside') {
        button.setAttribute('aria-pressed', String(bedsideEnabled));
        button.textContent = bedsideEnabled ? 'Вимкнути нічник' : 'Увімкнути нічник';
      }
      if (key === 'entry-door') {
        button.setAttribute('aria-pressed', String(doorOpen));
        button.textContent = doorOpen ? 'Зачинити двері' : 'Відчинити двері';
      }
      if (key === 'smoke') button.textContent = smokeRoom ? 'Скинути перевірку диму' : 'Перевірити датчик диму';
      if (key === 'shade') button.textContent = areShadesClosed ? 'Відкрити жалюзі' : 'Закрити жалюзі';
    }
    if (mode === 'lighting') {
      const location = { living: 'у вітальні', bedroom: 'у спальні' }[roomLighting];
      const lightStatus = location ? `Світло ${location} ${lightOn ? 'увімкнено' : 'вимкнено'}.`
        : lightOn ? 'Вітальня та спальня освітлені.' : 'Світло у вітальні та спальні вимкнено.';
      const shadeMoving = shadeStates.some(shade => shade.progress !== shade.target);
      const shadeStatus = !shadeStates.length || (pointSelected && roomLighting !== 'bedroom') ? '' : areShadesClosed ? (shadeMoving ? ' Жалюзі закриваються.' : ' Жалюзі закрито.')
        : shadeMoving ? ' Жалюзі відкриваються.' : '';
      const bedsideStatus = roomLighting === 'bedroom' ? ` Нічник ${bedsideEnabled ? 'увімкнено' : 'вимкнено'}.` : '';
      updateStatus(smokeRoom ? 'Датчик виявив дим. Підключена система може надіслати сповіщення.' : lightStatus + bedsideStatus + shadeStatus);
    }
    if (mode === 'climate') {
      updateStatus(floorEnabled ? 'Підігрів увімкнено. Бурштинова зона показує, як підлога набирає тепло.'
        : points[activeRoom] === floorPoint ? 'Підігрів вимкнено. Увімкніть його, щоб побачити, як прогрівається підлога.'
        : airWarm ? 'Демонстрація режиму обігріву. Теплий потік позначено бурштиновим.'
          : 'Демонстрація режиму охолодження. Прохолодний потік позначено блакитним.');
    }
    if (mode === 'overview' && pointSelected && points[activeRoom]?.id === 'hall') {
      updateStatus(doorProgress !== Number(doorOpen) ? (doorOpen ? 'Двері відчиняються.' : 'Двері зачиняються.')
        : doorOpen ? 'Датчик показує, що двері відчинено.' : 'Датчик показує, що двері зачинено.');
    }
    syncFloorStatus();
    viewer.dataset.avDoorState = doorOpen ? 'open' : 'closed';
    viewer.dataset.avBedsideState = bedsideEnabled ? 'on' : 'off';
    if (mode === 'safety') updateSafetyStatus(elapsed);
  }

  function controlledShades() {
    return roomLighting ? [roomLighting] : Object.keys(shades ?? {});
  }

  function syncFloorStatus() {
    const active = story.open ? Boolean(stories[story.key].steps[story.step]?.floor) : mode === 'climate' && floorEnabled;
    viewer.toggleAttribute('data-av-floor-heating', active);
  }

  function changeCamera(next, target = controls.target, { shot = false, guided = false, narrative = false } = {}) {
    if (media.matches) {
      camera.position.copy(next);
      controls.target.copy(target);
      controls.update();
    } else {
      const fromTarget = controls.target.clone();
      const toTarget = target.clone();
      const from = new THREE.Spherical().setFromVector3(follow.copy(camera.position).sub(fromTarget));
      const to = new THREE.Spherical().setFromVector3(follow.copy(next).sub(toTarget));
      const turn = to.theta - from.theta;
      const theta = Math.atan2(Math.sin(turn), Math.cos(turn));
      const distance = fromTarget.distanceTo(toTarget);
      const seconds = narrative ? THREE.MathUtils.clamp(.94 + distance * .063 + Math.abs(theta) * .14 + Math.abs(to.radius - from.radius) * .014, .98, 1.62)
        : shot ? 1.14 : .62;
      const lift = narrative ? Math.min(.06, Math.abs(theta) * .052) : shot ? .085 : 0;
      cameraMove = { from, to, fromTarget, toTarget, theta, progress: 0, seconds, lift, guided, narrative };
    }
    requestRender();
  }

  function refreshStory() {
    const selected = stories[story.key];
    const step = selected.steps[story.step];
    viewer.dataset.avStoryState = story.completed ? 'finished' : story.playing ? 'playing' : step ? 'paused' : 'ready';
    viewer.dataset.avStoryStep = step?.id ?? '';
    syncFloorStatus();
    stageCaption.textContent = step?.label ?? `Сценарій «${selected.label}»`;
    storyNote.hidden = !step;
    storyTitle.textContent = step?.title ?? '';
    storyText.textContent = step?.text ?? '';
    storyPlay.dataset.playing = String(story.playing);
    storyPlay.lastElementChild.textContent = story.playing ? 'Пауза'
      : story.completed ? `Повторити «${selected.label}»` : !step ? `Запустити «${selected.label}»` : media.matches ? 'Далі' : 'Продовжити';
    storyReset.hidden = !step;
    for (const [index, button] of storyButtons.entries()) {
      button.setAttribute('aria-pressed', String(index === story.step));
      storyMeter[index]?.style.setProperty('--av-story-progress', index < story.step ? 1 : 0);
    }
    updateStoryMeter();
  }

  function updateStoryMeter() {
    const step = stories[story.key].steps[story.step];
    if (step) storyMeter[story.step]?.style.setProperty('--av-story-progress', story.time / step.duration);
  }

  function syncHotspots() {
    hotspotLayer.hidden = !available || story.open;
    hotspotsDirty = true;
    requestRender();
  }

  function syncControls() {
    const manualOpen = !manualPanel.hidden;
    const showPoint = pointSelected && !story.open;
    const showSystem = (manualOpen || showPoint) && !story.open;
    const room = points[activeRoom];
    const showCabinet = showPoint && room === cabinetPoint;
    if (showPoint && room) viewer.dataset.avPoint = room.id;
    else delete viewer.dataset.avPoint;
    intro.hidden = showSystem;
    modeControls.hidden = !manualOpen;
    detail.hidden = !showSystem;
    pointRoom.hidden = !showPoint;
    overviewButton.hidden = !showPoint;
    cameraTools.hidden = !manualOpen;
    periodControls.hidden = mode !== 'lighting' || !manualOpen;
    brightnessControl.hidden = mode !== 'lighting' || !manualOpen;
    status.hidden = showPoint && mode === 'overview' && room?.id !== 'hall';
    quoteLink.hidden = showCabinet || (!showSystem && !story.open);
    reserveLink.hidden = !showCabinet;
    storyPlay.hidden = showCabinet;
    storyPicker.hidden = showCabinet;
    roomFocus.visible = showSystem && activeRoom >= 0 && room !== floorPoint;
  }

  function setManual(open) {
    manualPanel.hidden = !open;
    manualToggle.setAttribute('aria-expanded', String(open));
    viewer.toggleAttribute('data-av-manual', open);
    if (!open) {
      pauseTour();
      cameraTools.open = false;
    }
    syncControls();
    syncHotspots();
  }

  function openStory(key = story.key) {
    if (!Object.hasOwn(stories, key) || (story.open && story.key === key)) return;
    pauseTour(true);
    if (story.open) resetStory();
    if (story.key !== key) {
      story.key = key;
      viewer.dataset.avStoryKey = key;
      for (const choice of storyChoices) {
        const selected = choice.dataset.avStoryChoice === key;
        choice.setAttribute('aria-pressed', String(selected));
        choice.tabIndex = selected ? 0 : -1;
      }
      intro.querySelector('h3').textContent = stories[key].title;
      intro.querySelector('p').textContent = stories[key].text;
      storySteps.innerHTML = storyStepButtons(stories[key].steps);
      storyButtons = [...storySteps.querySelectorAll('[data-av-story-step]')];
    }
    story.open = true;
    smokeRoom = '';
    setManual(false);
    storyPanel.hidden = false;
    syncQuote({ ...quoteTargets.lighting, label: 'Дивитися ціну світла й сценаріїв' });
    refreshStory();
    requestRender();
  }

  function resetStory(restoreCamera = true, forgetBaseline = false) {
    const previous = story.previous;
    Object.assign(story, { step: -1, time: 0, motion: 0, revealUntil: 0,
      playing: false, completed: false, frozen: false, previous: forgetBaseline ? undefined : previous });
    cameraMove = undefined;
    if (previous) {
      choosePeriod(previous.period);
      if (restoreCamera) changeCamera(previous.camera, previous.target, { shot: true });
    }
    refreshStory();
    requestRender();
  }

  function closeStory(restoreCamera = false) {
    if (!story.open) return;
    resetStory(restoreCamera, true);
    story.open = false;
    delete viewer.dataset.avStoryState;
    delete viewer.dataset.avStoryStep;
    storyPanel.hidden = true;
    syncQuote(quoteTargets[mode]);
    syncControls();
    syncActions();
    syncHotspots();
    refreshTour();
  }

  function storyStep(index, automatic = false) {
    const { steps } = stories[story.key];
    const step = steps[index];
    if (!step) return;
    if (!story.previous) {
      story.previous = { period: viewer.dataset.avPeriod, camera: camera.position.clone(), target: controls.target.clone() };
    }
    story.step = index;
    story.time = story.playing ? 0 : step.duration;
    story.revealUntil = automatic ? step.reveal ?? 0 : 0;
    if (index === 0) story.motion = 0;
    story.completed = !story.playing && index === steps.length - 1;
    story.frozen = false;
    const anchor = apartment.anchors[step.anchor] ?? center;
    const next = step.shot ? new THREE.Vector3(...step.shot).add(anchor) : home;
    changeCamera(next, anchor, { shot: true, guided: story.playing, narrative: true });
    refreshStory();
  }

  function pauseStory(interruptCamera = false) {
    if (!story.open) return;
    if (story.playing) {
      story.playing = false;
      story.frozen = true;
      refreshStory();
    }
    if (interruptCamera) cameraMove = undefined;
  }

  function toggleStory() {
    if (story.playing) {
      pauseStory();
    } else if (story.step < 0 || story.completed) {
      story.playing = !media.matches;
      storyStep(0);
    } else if (media.matches) {
      storyStep(story.step + 1);
    } else {
      story.playing = true;
      story.frozen = false;
      refreshStory();
      requestRender();
    }
  }

  function advanceStory(dt) {
    const { steps } = stories[story.key];
    const step = steps[story.step];
    story.time = Math.min(step.duration, story.time + dt);
    story.motion += dt;
    updateStoryMeter();
    if (story.time < step.duration) return;
    if (story.step < steps.length - 1) {
      storyStep(story.step + 1, true);
    } else {
      story.playing = false;
      story.completed = true;
      refreshStory();
    }
  }

  function goToRoom(index, playing = false, { point = false } = {}) {
    const room = points[index];
    if (!room) return;
    closeStory();
    pointSelected = point;
    activeRoom = index;
    controls.minDistance = room === cabinetPoint ? 6.5 : 10;
    if (room === floorPoint) {
      floorEnabled = true;
      floorStrength = Math.max(floorStrength, .15);
    } else if (room.id === 'kitchen') floorEnabled = false;
    if (!point) {
      setManual(true);
      roomControls.open = true;
    }
    tour.elapsed = 0;
    tour.playing = playing;
    tour.finished = false;
    tour.demoStarted = false;
    effectForTour = playing;
    roomLighting = room.mode === 'lighting' ? room.id : '';
    if (room.mode === 'lighting') lightOn = !playing;
    if (playing && shades && room.demo === 'light-and-shade') shades[room.id].target = 0;
    if (room.demo === 'leak') leakActive = false;
    const anchor = apartment.anchors[room.id] ?? apartment.anchors[room.point.anchor];
    const target = room === floorPoint ? heatedFloor.target.clone() : anchor.clone();
    if (point && room !== floorPoint) target.lerp(apartment.anchors[room.point.anchor], .62);
    target.y = room === cabinetPoint ? .88 : room === floorPoint ? heatedFloor.target.y : .38;
    const position = new THREE.Vector3(...room.shot).add(target);
    roomFocus.position.set(anchor.x, .085, anchor.z);
    roomFocus.visible = true;
    changeCamera(position, target, { shot: true, guided: playing });
    setMode(room.mode, room);
    refreshTour();
    syncHotspots();
  }

  function pauseTour(interruptCamera = false) {
    if (!tour.playing && !interruptCamera) return;
    tour.playing = false;
    if (interruptCamera) cameraMove = undefined;
    refreshTour();
  }

  function advanceTour(dt) {
    tour.elapsed = Math.min(stopLength, tour.elapsed + dt);
    if (!tour.demoStarted && tour.elapsed >= .97) {
      tour.demoStarted = true;
      const { demo, id } = rooms[activeRoom];
      if (demo === 'light' || demo === 'light-and-shade') {
        lightOn = true;
        if (shades && demo === 'light-and-shade') shades[id].target = 1;
        syncActions();
      }
      if (demo === 'leak') { leakActive = true; setRun(leakTiming.end); syncActions(); }
    }
    if (tour.elapsed < stopLength) {
      refreshProgress();
    } else if (activeRoom + 1 < rooms.length) {
      goToRoom(activeRoom + 1, true);
    } else {
      tour.playing = false;
      tour.finished = true;
      refreshTour();
    }
  }

  function resetView(next) {
    pauseTour(true);
    controls.minDistance = 10;
    if (story.open) {
      pauseStory(true);
      changeCamera(next, center, { shot: true });
      return;
    }
    activeRoom = -1;
    const returnToOverview = pointSelected;
    pointSelected = false;
    tour.elapsed = 0;
    tour.finished = false;
    roomLighting = '';
    effectForTour = false;
    roomFocus.visible = false;
    setMode(returnToOverview ? 'overview' : mode);
    refreshTour();
    changeCamera(next, center, { shot: true });
  }

  function zoom(scale) {
    follow.copy(camera.position).sub(controls.target);
    const radius = THREE.MathUtils.clamp(follow.length() * scale, controls.minDistance, controls.maxDistance);
    changeCamera(follow.setLength(radius).add(controls.target));
  }

  function toggleTour() {
    closeStory(true);
    if (tour.playing) {
      pauseTour();
    } else if (activeRoom < 0 || activeRoom >= rooms.length || tour.finished) {
      goToRoom(0, true);
    } else if (!tour.elapsed) {
      goToRoom(activeRoom, true);
    } else {
      tour.playing = true;
      effectForTour = true;
      refreshTour();
      requestRender();
    }
  }

  function roomIndex(id) {
    return points.findIndex(room => room.id === (id === 'bathroom' ? 'bath' : id));
  }

  function openLinkedRoom(index) {
    if (index >= 0) goToRoom(index, false, { point: Boolean(points[index].point) });
  }

  function selectPoint(index) {
    goToRoom(index, false, { point: true });
    pointTitle.focus({ preventScroll: true });
    const { top, bottom } = pointTitle.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight - 18) {
      pointTitle.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('[data-open-apartment-room], [data-open-apartment-story]');
    if (!link) return;
    if (Object.hasOwn(stories, link.dataset.openApartmentStory)) {
      openStory(link.dataset.openApartmentStory);
      return;
    }
    openLinkedRoom(roomIndex(link.dataset.openApartmentRoom));
  });

  controls.addEventListener('change', () => {
    hotspotsDirty = true;
    requestRender();
  });
  controls.addEventListener('start', () => {
    pauseTour(true);
    pauseStory(true);
  });
  storyPicker.addEventListener('click', event => {
    const choice = event.target.closest('[data-av-story-choice]');
    if (choice) openStory(choice.dataset.avStoryChoice);
  });
  storyPicker.addEventListener('keydown', event => {
    const index = storyChoices.indexOf(event.target);
    if (index < 0) return;
    const lastChoice = storyChoices.length - 1;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = index ? index - 1 : lastChoice; break;
      case 'ArrowRight': next = index === lastChoice ? 0 : index + 1; break;
      case 'Home': next = 0; break;
      case 'End': next = lastChoice; break;
      default: return;
    }
    event.preventDefault();
    const choice = storyChoices[next];
    openStory(choice.dataset.avStoryChoice);
    choice.focus({ preventScroll: true });
  });
  manualToggle.addEventListener('click', () => {
    const opening = manualPanel.hidden;
    if (opening) closeStory(true);
    setManual(opening);
  });
  brightnessControl.querySelector('input').addEventListener('input', event => {
    pauseTour();
    effectForTour = false;
    lightLevel = Number(event.target.value) / 100;
    lightOn = true;
    syncActions();
    requestRender();
  });
  roomControls.addEventListener('toggle', () => {
    if (!roomControls.open) pauseTour();
    syncHotspots();
  });
  function leavePresentation(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    pauseTour();
    pauseStory();
    closePresentationForNavigation?.();
  }
  quoteLink.addEventListener('click', leavePresentation);
  reserveLink.addEventListener('click', leavePresentation);
  viewer.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { avMode, avAction, avCamera, avRoom, avTour, avPeriod, avStory, avStoryStep } = button.dataset;
    if (avStory === 'play') {
      openStory();
      toggleStory();
    }
    if (avStory === 'reset') {
      resetStory();
      storyPlay.focus({ preventScroll: true });
    }
    if (avStoryStep !== undefined) {
      pauseStory(true);
      storyStep(Number(avStoryStep));
    }
    if (avMode) {
      pauseTour(true);
      closeStory(true);
      pointSelected = false;
      roomLighting = '';
      effectForTour = false;
      setMode(avMode);
    }
    if (avAction) {
      pauseTour();
      effectForTour = false;
      const key = avAction;
      if (key === 'light-on' || key === 'light-off') lightOn = key === 'light-on';
      if (key === 'light-toggle') lightOn = !lightOn;
      if (key === 'shade' && shades) {
        const roomsForShades = controlledShades();
        const nextState = roomsForShades.some(room => shades[room].target === 0) ? 1 : 0;
        for (const room of roomsForShades) shades[room].target = nextState;
      }
      if (key === 'air-cool' || key === 'air-warm' || key === 'air-toggle') {
        floorEnabled = false;
        airWarm = key === 'air-toggle' ? !airWarm : key === 'air-warm';
        setRun(7.5);
      }
      if (key === 'floor-heat') {
        floorEnabled = !floorEnabled;
        if (floorEnabled) floorStrength = Math.max(floorStrength, .15);
        setRun(floorEnabled ? 0 : 7.5);
        if (floorEnabled) {
          const target = heatedFloor.target;
          changeCamera(new THREE.Vector3(...floorPoint.shot).add(target), target, { shot: true });
        }
      }
      if (key === 'bedside') {
        bedsideEnabled = !bedsideEnabled;
        if (bedsideEnabled) {
          const target = apartment.anchors.bedside.clone().setY(.65);
          changeCamera(new THREE.Vector3(4.9, 6.05, 7.14).add(target), target, { shot: true });
        }
      }
      if (key === 'entry-door') doorOpen = !doorOpen;
      if (key === 'smoke') {
        smokeRoom = smokeRoom ? '' : roomLighting;
        if (smokeRoom) {
          smoke.group.position.copy(apartment.anchors[smokeRoom]);
          smoke.group.position.y = 1.58;
          syncQuote({ ...quoteTargets.safety, label: 'Дивитися ціну датчиків' });
        } else syncQuote(quoteTargets.lighting);
        setRun(smokeRoom ? 1.85 : 0);
      }
      if (key === 'leak' || key === 'leak-reset') {
        leakActive = key === 'leak';
        if (leakActive && points[activeRoom]?.id !== 'bath') {
          const target = apartment.anchors.bath.clone().setY(.38);
          changeCamera(new THREE.Vector3(3.8, 7.9, 7.8).add(target), target, { shot: true });
        }
        safetyLabel = '';
        setRun(leakActive ? leakTiming.end : 0);
      }
      syncActions();
      if (key === 'leak-reset' && pointSelected) actionGroup.querySelector('[data-av-action="leak"]').focus({ preventScroll: true });
      requestRender();
    }
    if (avCamera) {
      pauseTour(true);
      pauseStory(true);
      if (avCamera === 'zoom-in' || avCamera === 'zoom-out') zoom(avCamera === 'zoom-in' ? .82 : 1.22);
      else if (avCamera === 'point-home') {
        canvas.focus({ preventScroll: true });
        resetView(home);
      } else resetView(avCamera === 'top' ? above : home);
    }
    if (avRoom !== undefined) {
      if (button.classList.contains('av-hotspot')) selectPoint(Number(avRoom));
      else goToRoom(Number(avRoom));
    }
    if (avPeriod) {
      pauseTour();
      choosePeriod(avPeriod);
    }
    if (avTour === 'toggle') toggleTour();
    if (avTour === 'previous' || avTour === 'next') {
      const currentStop = activeRoom < rooms.length ? activeRoom : -1;
      goToRoom(currentStop + (avTour === 'previous' ? -1 : 1), tour.playing);
    }
  });
  if (apartment.cabinet || apartment.entryDoor) {
    const pointerOrigin = new THREE.Vector2();
    const pointerNdc = new THREE.Vector2();
    const picker = new THREE.Raycaster();
    canvas.addEventListener('pointerdown', event => {
      if (event.isPrimary) pointerOrigin.set(event.clientX, event.clientY);
    });
    canvas.addEventListener('click', event => {
      if (story.open || !event.detail || Math.hypot(event.clientX - pointerOrigin.x, event.clientY - pointerOrigin.y) > 7) return;
      const frame = canvas.getBoundingClientRect();
      pointerNdc.set((event.clientX - frame.left) * 2 / frame.width - 1, 1 - (event.clientY - frame.top) * 2 / frame.height);
      picker.setFromCamera(pointerNdc, camera);
      const [hit] = picker.intersectObject(apartment.group);
      const part = hit?.object.parent;
      if (part === apartment.cabinet) selectPoint(points.indexOf(cabinetPoint));
      if (part === apartment.entryDoor) {
        if (points[activeRoom]?.id !== 'hall' || !pointSelected) selectPoint(roomIndex('hall'));
        actionGroup.querySelector('[data-av-action="entry-door"]')?.click();
      }
    });
  }
  canvas.addEventListener('keydown', event => {
    if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      pauseTour(true);
      pauseStory(true);
      zoom(event.key === '-' ? 1.22 : .82);
    } else if (event.key === 'Home') {
      event.preventDefault();
      resetView(home);
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      pauseTour(true);
      pauseStory(true);
      orbit.setFromVector3(follow.copy(camera.position).sub(controls.target));
      if (event.key === 'ArrowUp') orbit.phi -= .15;
      if (event.key === 'ArrowDown') orbit.phi += .15;
      if (event.key === 'ArrowLeft') orbit.theta -= .18;
      if (event.key === 'ArrowRight') orbit.theta += .18;
      orbit.phi = THREE.MathUtils.clamp(orbit.phi, controls.minPolarAngle, controls.maxPolarAngle);
      changeCamera(follow.setFromSpherical(orbit).add(controls.target));
    }
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    available = false;
    storyChoices.forEach(choice => { choice.disabled = true; });
    pauseTour(true);
    pauseStory(true);
    tourButton.disabled = true;
    storyPlay.disabled = true;
    canvas.hidden = true;
    hotspotLayer.hidden = true;
    viewer.querySelector('.av-stage-failure').hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    available = true;
    storyChoices.forEach(choice => { choice.disabled = false; });
    tourButton.disabled = false;
    storyPlay.disabled = false;
    renderer.shadowMap.needsUpdate = true;
    canvas.hidden = false;
    syncHotspots();
    viewer.querySelector('.av-stage-failure').hidden = true;
    requestRender();
  });
  media.addEventListener('change', () => {
    controls.enableDamping = !media.matches;
    if (media.matches) {
      if (cameraMove) {
        controls.target.copy(cameraMove.toTarget);
        camera.position.copy(follow.setFromSpherical(cameraMove.to).add(controls.target));
        controls.update();
      }
      cameraMove = undefined;
      elapsed = duration;
      if (story.playing) {
        pauseStory();
        story.frozen = false;
        const { steps } = stories[story.key];
        story.time = steps[story.step].duration;
        story.completed = story.step === steps.length - 1;
      }
      updatePeriod(0);
    }
    if (story.open) refreshStory();
    requestRender();
  });
  document.addEventListener('visibilitychange', () => { last = 0; requestRender(); });
  document.fonts?.ready.then(invalidateHotspotLayout);
  document.fonts?.addEventListener('loadingdone', invalidateHotspotLayout);
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (visible) {
      requestRender();
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  inView.observe(stage);
  new ResizeObserver(fit).observe(stage);
  const initialRoom = roomIndex(section.dataset.apartmentRoom);
  const initialStory = section.dataset.apartmentStory;
  const hasInitialStory = Object.hasOwn(stories, initialStory);
  const initialPeriod = section.dataset.apartmentPeriod;
  choosePeriod(initialPeriod);
  if (initialRoom >= 0 && !hasInitialStory) openLinkedRoom(initialRoom);
  else {
    const showLighting = !hasInitialStory && periodPalette.has(initialPeriod);
    setMode(showLighting ? 'lighting' : 'overview');
    refreshTour();
    if (hasInitialStory) openStory(initialStory);
    else if (showLighting) setManual(true);
  }
  syncHotspots();
  fit();
  return viewer;
}

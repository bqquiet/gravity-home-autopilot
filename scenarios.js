(() => {
  const section = document.querySelector('#scenarios');
  if (!section) return;

  const modes = {
    standard: 'Звичайний ремонт',
    smart: 'Розумна інженерія',
  };

  const estimateRoutes = [
    { priority: 'energy', title: 'Пакет для резервного живлення', text: 'Покажемо комплектацію з під’єднанням інвертора та керуванням навантаженням.', model: 'Електрощит у 3D' },
    { priority: 'scenes', title: 'Пакет для світла й сценаріїв', text: 'Покажемо комплектацію зі світлом, димуванням і керуванням вибраними розетками.', model: 'Сценарій «Пішли» у 3D', story: 'leave' },
    { priority: 'protection', title: 'Пакет для захисту ремонту', text: 'Покажемо комплектацію з датчиками та автоматичним перекриттям води.', model: 'Ванна кімната в 3D', room: 'bath' },
  ];

  const cases = [
    {
      title: 'Зникло світло',
      standard: {
        title: 'Потужні прилади можуть швидше розрядити батарею',
        text: 'У цьому прикладі інвертор живить підключені кола без автоматичного відключення потужних приладів. Якщо вони працюють, їх треба вимкнути вручну, щоб зменшити витрати заряду.',
      },
      smart: {
        title: 'Пріоритетні кола переходять на резерв',
        text: 'Інвертор живить вибрані кола в межах своєї потужності й заряду. Система автоматично залишає бойлер, духовку чи теплу підлогу без живлення, якщо так налаштовано.',
      },
      points: [
        { name: 'Холодильник', x: 30, y: 18, effect: 'reserve', standard: ['На резерві', 'on'], smart: ['На резерві', 'on'], detail: 'Холодильник і далі працює, якщо його коло підключено до інвертора.' },
        { name: 'Роутер', x: 22, y: 52, effect: 'reserve', standard: ['На резерві', 'on'], smart: ['На резерві', 'on'], detail: 'Інвертор живить роутер. Доступ до інтернету також залежить від мережі провайдера.' },
        { name: 'Вибране освітлення', x: 63, y: 22, effect: 'light', standard: ['На резерві', 'on'], smart: ['На резерві', 'on'], detail: 'Чергове світло залишається ввімкненим у кімнатах, де освітлення підключено до резерву.' },
        { name: 'Потужні прилади', x: 35, y: 36, effect: 'reserve', standard: ['Споживають резерв, якщо ввімкнені', 'warning'], smart: ['Поза резервом', 'off'], detail: { standard: 'Якщо бойлер чи інші потужні прилади продовжують працювати, вони швидше витрачають заряд батареї.', smart: 'Під час переходу на резерв налаштовані силові кола вимикаються автоматично.' } },
      ],
    },
    {
      title: 'Я вийшов з дому',
      standard: {
        title: 'Кожну систему перевіряють окремо',
        text: 'Перед виходом світло й прилади вимикають вручну, окремо налаштовують клімат і вмикають охорону за її наявності.',
      },
      smart: {
        title: 'Спрацьовує сценарій «Пішли»',
        text: 'Одна команда вимикає світло й вибрані розетки, переводить клімат в економний режим і вмикає підключену охорону за сценарієм.',
      },
      points: [
        { name: 'Освітлення', x: 63, y: 22, effect: 'light', standard: ['Вимкнути вручну', 'check'], smart: ['Вимкнене', 'on'], detail: { standard: 'Світло в кімнатах перевіряють перед виходом і вимикають окремо.', smart: 'Команда «Пішли» вимикає групи світла, включені в цей сценарій.' } },
        { name: 'Вибрані розетки', x: 24, y: 55, effect: 'reserve', standard: ['Перевірити вручну', 'check'], smart: ['Вимкнені', 'on'], detail: { standard: 'Розетки залишаються під напругою, поки прилади не вимкнуть або не від’єднають.', smart: 'Система вимикає живлення заданих розеток. Кола, які мають працювати постійно, можна залишити поза сценарієм.' } },
        { name: 'Клімат', x: 59, y: 68, effect: 'climate', standard: ['Змінити режим вручну', 'check'], smart: ['Економний режим', 'on'], detail: { standard: 'Температуру змінюють окремо на термостаті чи пульті кондиціонера.', smart: 'Сценарій задає іншу цільову температуру, поки в квартирі нікого немає.' } },
        { name: 'Охорона', x: 11, y: 44, effect: 'signal', standard: ['Увімкнути окремо', 'check'], smart: ['Під охороною', 'on'], detail: { standard: 'Якщо є охоронна система, її активують окремо після виходу.', smart: 'Підключена охорона активується за погодженою логікою сценарію.' } },
      ],
    },
    {
      title: 'Прорвало трубу вночі',
      standard: {
        title: 'Воду треба перекрити вручну',
        text: 'Без датчика протікання можна помітити із запізненням. Подачу води зупиняють, коли знаходять витік і перекривають кран.',
      },
      smart: {
        title: 'Датчик виявляє воду, кран перекриває подачу',
        text: 'Датчик на підлозі передає сигнал контролеру, а той закриває моторизований кран. За налаштованого зв’язку система також надсилає сповіщення.',
      },
      points: [
        { name: 'Протікання в санвузлі', x: 18, y: 73, effect: 'water', standard: ['Витік триває', 'warning'], smart: ['Виявлено датчиком', 'warning'], detail: { standard: 'Без датчика людина має побачити або почути, що тече вода.', smart: 'Датчик на підлозі подає сигнал контролеру, коли до нього доходить вода.' } },
        { name: 'Подача води', x: 30, y: 84, effect: 'water', standard: ['Ручне перекриття', 'check'], smart: ['Кран закрито', 'on'], detail: { standard: 'Після виявлення витоку подачу води зупиняють вручну.', smart: 'Контролер подає команду моторизованому крану, і той перекриває подачу води.' } },
        { name: 'Сповіщення', x: 59, y: 68, effect: 'signal', standard: ['Без автоматики', 'off'], smart: ['За налаштуванням', 'on'], detail: { standard: 'У квартирі без підключеної системи захисту автоматичного сповіщення немає.', smart: 'Якщо сповіщення налаштоване й доступний зв’язок, повідомлення про подію надходить користувачеві.' } },
      ],
    },
  ];

  const storyboards = [
    {
      id: 'power',
      frames: [
        { phase: 'ready', label: 'Від мережі', title: 'Квартира працює від мережі', text: 'Освітлення й прилади отримують живлення як зазвичай.' },
        { phase: 'outage', label: 'Відключення', title: 'Живлення з мережі зникло', text: 'Світло гасне. Підключені до інвертора кола можуть перейти на резерв.' },
        { phase: 'reserve', points: [0, 1, 2], label: 'Резерв', title: 'Інвертор живить підключені кола', text: 'Лінії на плані показують шлях живлення до холодильника, роутера й чергового світла.' },
        { phase: 'routing', points: [3], label: 'Навантаження', title: { smart: 'Силові кола відключаються', standard: 'Силові кола лишаються на резерві' }, text: { smart: 'Інвертор продовжує живити пріоритетні кола. Важкі навантаження вимкнені, якщо це передбачено налаштуваннями.', standard: 'Підключені потужні прилади можуть далі витрачати заряд. Щоб зменшити навантаження, їх вимикають вручну.' } },
        { phase: 'complete', label: 'Підсумок', title: { smart: 'Резерв працює на потрібні кола', standard: 'Навантаження перевіряють вручну' }, text: { smart: 'Живлення отримують пристрої, визначені у проєкті. Реальна автономність залежить від батареї та навантаження.', standard: 'Заряд залежить від усіх споживачів, що лишилися ввімкненими.' } },
      ],
    },
    {
      id: 'leave',
      frames: [
        { phase: 'ready', label: 'Вихід', title: 'Ви збираєтесь виходити', text: 'У кімнатах ще ввімкнено світло й працює клімат.' },
        { phase: 'lights', points: [0], label: 'Світло', title: { smart: 'Кімнати послідовно темнішають', standard: 'Світло вимикають кімната за кімнатою' }, text: { smart: 'Одна команда гасить групи світла, додані до сценарію.', standard: 'Кожну групу світла перевіряють і вимикають окремо.' } },
        { phase: 'outlets', points: [1], label: 'Розетки', title: { smart: 'Вибрані розетки знеструмлені', standard: 'Стан розеток перевіряють окремо' }, text: { smart: 'Живлення лишається в колах, які мають працювати постійно.', standard: 'Щоб знеструмити прилад, його потрібно вимкнути або від’єднати.' } },
        { phase: 'climate', points: [2], label: 'Клімат', title: { smart: 'Клімат переходить в економний режим', standard: 'Уставку клімату змінюють вручну' }, text: { smart: 'Голубий контур показує зону, де сценарій змінив цільову температуру.', standard: 'Режим змінюють на термостаті чи пульті.' } },
        { phase: 'complete', points: [3], label: 'Охорона', title: { smart: 'Дім переходить під охорону', standard: 'Охорону вмикають окремо' }, text: { smart: 'Сценарій вимкнув потрібні групи, змінив клімат і активував підключену охорону.', standard: 'Світло, прилади, клімат і охорона потребують окремих дій.' } },
      ],
    },
    {
      id: 'leak',
      frames: [
        { phase: 'ready', label: 'Ніч', title: 'У квартирі нічний режим', text: 'Квартира в спокої. За наявності системи захисту датчики лишаються активними.' },
        { phase: 'spill', points: [0], label: 'Витік', title: { smart: 'Вода доходить до датчика', standard: 'Вода розтікається підлогою' }, text: { smart: 'Датчик фіксує воду та передає сигнал контролеру.', standard: 'Без датчика витік може тривати, доки хтось помітить воду.' } },
        { phase: 'valve', points: [1], label: 'Перекриття', title: { smart: 'Моторизований кран закривається', standard: 'Воду потрібно перекрити вручну' }, text: { smart: 'На плані потік до санвузла зупинився. Воду, яка вже розлилася, потрібно прибрати.', standard: 'Подача води триває до ручного перекриття крана.' } },
        { phase: 'complete', points: [2], label: 'Підсумок', title: { smart: 'Подачу перекрито', standard: 'Автоматичного сповіщення немає' }, text: { smart: 'За налаштованого зв’язку власник отримує сповіщення про витік і стан крана.', standard: 'Людина має помітити витік і вручну зупинити подачу води.' } },
      ],
    },
  ];

  const scenery = `
    <div class="scenario-scene" aria-hidden="true">
      <span class="scenario-room scenario-room-main"></span><span class="scenario-room scenario-room-bedroom"></span><span class="scenario-room scenario-room-entry"></span>
      <svg class="scenario-wiring" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path class="scenario-wire" pathLength="1" d="M11 45 H27 V27 H30 V18 M11 45 H22 V52 M27 27 V22 H63"/>
        <path class="scenario-wire scenario-wire-heavy" pathLength="1" d="M27 45 H35 V36"/>
        <path class="scenario-wire scenario-wire-signal" pathLength="1" d="M18 73 H27 V84 H30 M30 84 H38 V68 H59"/>
      </svg>
      <svg class="scenario-water" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path class="scenario-water-edge" d="M10 83 C8 77 11 70 15 68 C18 67 21 69 24 68 C29 66 32 67 33 72 C32 77 28 79 28 83 C29 89 23 92 19 90 C16 90 15 86 12 86 Z"/>
        <path class="scenario-water-shine" d="M12 82 C12 77 15 72 18 73 C23 77 25 67 29 70 M15 85 C18 82 21 91 26 83"/>
      </svg>
      <span class="scenario-valve"></span><span class="scenario-door"></span><span class="scenario-alert"></span>
    </div>`;

  section.innerHTML = `
    <div class="scenario-heading">
      <h2 id="scenarios-title">Як квартира реагує на реальні ситуації</h2>
      <p>Оберіть ситуацію та режим. Відтворіть події або дослідіть окремі точки на плані.</p>
    </div>
    <div class="scenario-picker" role="group" aria-label="Побутова ситуація">
      ${cases.map((item, index) => `<button type="button" data-scenario-index="${index}" aria-controls="scenario-outcome">${item.title}</button>`).join('')}
    </div>
    <div class="scenario-toolbar">
      <div class="scenario-modes" role="group" aria-label="Оснащення квартири">
        ${Object.entries(modes).map(([id, label]) => `<button type="button" data-scenario-mode="${id}" aria-controls="scenario-outcome">${label}</button>`).join('')}
      </div>
      <button type="button" class="scenario-play" aria-controls="scenario-outcome">
        <span class="scenario-play-icon" aria-hidden="true"></span><span class="scenario-play-text">Відтворити сценарій</span>
      </button>
    </div>
    <div class="scenario-layout">
      <figure class="scenario-plan">
        <div class="scenario-stage" role="group" aria-label="Стан квартири на вибраному кроці">
          <img src="assets/plan-base.webp" width="1080" height="810" alt="Концептуальний план однокімнатної квартири" loading="lazy" decoding="async">
          ${scenery}
          <span class="scenario-stage-label" aria-hidden="true"></span>
          <div class="scenario-fx" aria-hidden="true"></div>
          <div class="scenario-markers" role="group" aria-label="Точки на плані"></div>
        </div>
        <figcaption><span class="scenario-plan-point"></span><span class="scenario-plan-step" hidden></span></figcaption>
        <div class="scenario-transport" role="group" aria-label="Кроки сценарію">
          <button type="button" class="scenario-skip" data-scenario-offset="-1" aria-label="Попередній крок"><span aria-hidden="true">‹</span></button>
          <div class="scenario-timeline"></div>
          <button type="button" class="scenario-skip" data-scenario-offset="1" aria-label="Наступний крок"><span aria-hidden="true">›</span></button>
        </div>
      </figure>
      <div class="scenario-outcome" id="scenario-outcome">
        <p class="scenario-outcome-mode"></p>
        <h3></h3>
        <p class="scenario-explanation"></p>
        <ol class="scenario-status-list" aria-label="Що відбувається із системами"></ol>
        <div class="scenario-point-detail" id="scenario-point-detail">
          <h4></h4>
          <p></p>
        </div>
        <div class="scenario-step-actions">
          <button type="button" class="button button-secondary scenario-compare-toggle" aria-expanded="false" aria-controls="scenario-frame-compare">Порівняти цей крок</button>
          <button type="button" class="button button-secondary scenario-share">Скопіювати посилання на крок</button>
        </div>
        <div class="scenario-frame-compare" id="scenario-frame-compare" role="group" aria-label="Порівняння вибраного кроку" hidden>
          ${Object.entries(modes).map(([id, name]) => `<button type="button" class="scenario-frame-card" data-scenario-frame-mode="${id}" aria-pressed="${id === 'smart'}">
            <span>${name}</span><strong></strong><small></small>
          </button>`).join('')}
        </div>
        <p class="scenario-share-notice" role="status"></p>
        <label class="scenario-share-fallback" hidden>Посилання на крок <input type="url" readonly></label>
      </div>
    </div>
    <div class="scenario-estimate-route">
      <div><h3></h3><p></p></div>
      <div class="scenario-route-links">
        <a class="button button-primary" href="#priorities">Показати пакет і ціну</a>
        <a class="button button-secondary" href="#cabinet-3d" data-scenario-model data-open-cabinet>Електрощит у 3D</a>
      </div>
    </div>
    <p class="scenario-note">Приклади показують можливі реакції систем. Фактична робота залежить від обладнання й налаштувань.</p>
    <p class="scenario-live" role="status" aria-atomic="true"></p>`;

  const caseButtons = [...section.querySelectorAll('[data-scenario-index]')];
  const modeButtons = [...section.querySelectorAll('[data-scenario-mode]')];
  const stage = section.querySelector('.scenario-stage');
  const effects = section.querySelector('.scenario-fx');
  const markers = section.querySelector('.scenario-markers');
  const play = section.querySelector('.scenario-play');
  const playText = section.querySelector('.scenario-play-text');
  const timeline = section.querySelector('.scenario-timeline');
  const navigation = [...section.querySelectorAll('[data-scenario-offset]')];
  const stageLabel = section.querySelector('.scenario-stage-label');
  const caption = section.querySelector('.scenario-plan-point');
  const step = section.querySelector('.scenario-plan-step');
  const outcome = section.querySelector('.scenario-outcome');
  const label = outcome.querySelector('.scenario-outcome-mode');
  const heading = outcome.querySelector('h3');
  const explanation = outcome.querySelector('.scenario-explanation');
  const list = outcome.querySelector('.scenario-status-list');
  const detail = outcome.querySelector('.scenario-point-detail');
  const detailTitle = detail.querySelector('h4');
  const detailText = detail.querySelector('p');
  const comparison = section.querySelector('.scenario-frame-compare');
  const comparisonToggle = section.querySelector('.scenario-compare-toggle');
  const estimateRoute = section.querySelector('.scenario-estimate-route');
  const estimateLink = estimateRoute.querySelector('[href="#priorities"]');
  const modelLink = estimateRoute.querySelector('[data-scenario-model]');
  const shareNotice = section.querySelector('.scenario-share-notice');
  const shareFallback = section.querySelector('.scenario-share-fallback');
  const live = section.querySelector('.scenario-live');
  const urlState = new URLSearchParams(location.search);
  const urlCase = storyboards.findIndex(story => story.id === urlState.get('scene'));
  let chosenCase = Math.max(0, urlCase);
  let chosenMode = urlCase >= 0 && urlState.get('reaction') === 'standard' ? 'standard' : 'smart';
  let chosenFrame = 0;
  let chosenPoint;
  let timer;
  let wasPlayed = false;
  let isPlaying = false;

  const fromMode = value => typeof value === 'string' ? value : value[chosenMode];
  const frames = () => storyboards[chosenCase].frames;

  function renderFrame(index, { pointIndex, announce = true, animate = true } = {}) {
    chosenFrame = index;
    chosenPoint = pointIndex;
    shareNotice.textContent = '';
    shareFallback.hidden = true;
    const frame = frames()[index];
    const focusedPoint = pointIndex ?? frame.points?.[0];
    const point = cases[chosenCase].points[focusedPoint];
    const [status, state] = point ? point[chosenMode] : ['', 'idle'];
    for (const button of section.querySelectorAll('[data-scenario-point]')) {
      const selected = Number(button.dataset.scenarioPoint) === focusedPoint;
      button.setAttribute('aria-pressed', String(selected));
    }
    stage.dataset.scene = storyboards[chosenCase].id;
    stage.dataset.mode = chosenMode;
    stage.dataset.phase = frame.phase;
    stageLabel.textContent = frame.label;
    caption.textContent = pointIndex === undefined ? fromMode(frame.title) : `${point.name} · ${status}`;
    detailTitle.textContent = pointIndex === undefined ? fromMode(frame.title) : point.name;
    detailText.textContent = pointIndex === undefined ? fromMode(frame.text) : fromMode(point.detail);
    detail.dataset.state = state;
    step.hidden = false;
    step.textContent = `Крок ${index + 1} із ${frames().length}`;
    timeline.querySelectorAll('button').forEach((button, position) => {
      button.classList.toggle('is-past', position < index);
      if (position === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    navigation[0].disabled = index === 0;
    navigation[1].disabled = index === frames().length - 1;

    for (const card of comparison.querySelectorAll('[data-scenario-frame-mode]')) {
      const comparedMode = card.dataset.scenarioFrameMode;
      card.setAttribute('aria-pressed', String(comparedMode === chosenMode));
      card.querySelector('strong').textContent = typeof frame.title === 'string' ? frame.title : frame.title[comparedMode];
      card.querySelector('small').textContent = typeof frame.text === 'string' ? frame.text : frame.text[comparedMode];
    }

    if (animate && point) {
      effects.innerHTML = `<span class="scenario-effect" data-effect="${point.effect}" data-state="${state}" style="--marker-x:${point.x}%;--marker-y:${point.y}%"></span>`;
    } else {
      effects.replaceChildren();
    }
    if (announce) live.textContent = `${step.textContent}. ${detailTitle.textContent}. ${detailText.textContent}`;
  }

  function syncPlayback() {
    play.dataset.playing = String(isPlaying);
    if (isPlaying) playText.textContent = 'Призупинити відтворення';
    else if (chosenFrame === frames().length - 1) playText.textContent = 'Відтворити ще раз';
    else playText.textContent = wasPlayed ? 'Продовжити відтворення' : 'Відтворити сценарій';
  }

  function stopPlayback({ reset = false, announce = false } = {}) {
    clearTimeout(timer);
    isPlaying = false;
    if (reset) wasPlayed = false;
    syncPlayback();
    if (announce) live.textContent = 'Відтворення завершено.';
  }

  function pausePlayback() {
    if (!isPlaying) return;
    stopPlayback();
    effects.replaceChildren();
    live.textContent = 'Відтворення призупинено.';
  }

  section.addEventListener('gravity:scenario-pause', pausePlayback);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausePlayback();
  });
  window.addEventListener('pagehide', pausePlayback);
  window.addEventListener('popstate', pausePlayback);
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#scenarios') pausePlayback();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !section.closest('dialog[open]')) pausePlayback();
    }).observe(section);
  }

  function playFrame(index) {
    renderFrame(index);
    timer = setTimeout(() => {
      if (index + 1 === frames().length) stopPlayback({ announce: true });
      else playFrame(index + 1);
    }, index === 0 ? 1000 : 1650);
  }

  function render(announce = false, previousFrame = 0) {
    const activeCase = cases[chosenCase];
    const current = activeCase[chosenMode];
    caseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === chosenCase)));
    modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scenarioMode === chosenMode)));
    label.textContent = modes[chosenMode];
    heading.textContent = current.title;
    explanation.textContent = current.text;
    markers.innerHTML = activeCase.points.map((point, index) => `<button type="button" class="scenario-marker" data-scenario-point="${index}" data-state="${point[chosenMode][1]}" style="--marker-x:${point.x}%;--marker-y:${point.y}%" aria-label="${index + 1}. ${point.name} · ${point[chosenMode][0]}" aria-controls="scenario-point-detail">${index + 1}</button>`).join('');
    list.innerHTML = activeCase.points.map((point, index) => `<li><button type="button" data-scenario-point="${index}" aria-controls="scenario-point-detail"><span class="scenario-key" aria-hidden="true" data-state="${point[chosenMode][1]}">${index + 1}</span><span class="scenario-point-name">${point.name}</span><strong>${point[chosenMode][0]}</strong></button></li>`).join('');
    timeline.innerHTML = frames().map((frame, index) => `<button type="button" data-scenario-frame="${index}" aria-label="Крок ${index + 1}. ${frame.label}" aria-controls="scenario-point-detail"><span class="scenario-frame-label">${frame.label}</span><span class="scenario-frame-number" aria-hidden="true">${index + 1}</span></button>`).join('');
    const route = estimateRoutes[chosenCase];
    estimateRoute.querySelector('h3').textContent = route.title;
    estimateRoute.querySelector('p').textContent = route.text;
    modelLink.textContent = route.model;
    const apartment = Boolean(route.room || route.story);
    modelLink.href = apartment ? '#visualization' : '#cabinet-3d';
    modelLink.toggleAttribute('data-open-apartment', apartment);
    modelLink.toggleAttribute('data-open-cabinet', !apartment);
    if (route.room) modelLink.dataset.openApartmentRoom = route.room;
    else delete modelLink.dataset.openApartmentRoom;
    if (route.story) modelLink.dataset.openApartmentStory = route.story;
    else delete modelLink.dataset.openApartmentStory;
    renderFrame(previousFrame, { animate: false, announce: false });
    syncPlayback();
    if (announce) live.textContent = `${activeCase.title}. ${modes[chosenMode]}. ${current.title}.`;
  }

  function chooseMode(mode) {
    if (chosenMode === mode) return;
    stopPlayback({ reset: true });
    chosenMode = mode;
    render(true, chosenFrame);
  }

  function showComparison(open) {
    comparison.hidden = !open;
    comparisonToggle.setAttribute('aria-expanded', String(open));
    comparisonToggle.textContent = open ? 'Згорнути порівняння' : 'Порівняти цей крок';
  }

  comparisonToggle.addEventListener('click', () => showComparison(comparison.hidden));
  comparison.addEventListener('click', event => {
    const card = event.target.closest('[data-scenario-frame-mode]');
    if (card) chooseMode(card.dataset.scenarioFrameMode);
  });

  section.querySelector('.scenario-share').addEventListener('click', async () => {
    stopPlayback();
    const url = new URL(location.href);
    url.hash = 'scenarios';
    url.searchParams.set('scene', storyboards[chosenCase].id);
    url.searchParams.set('reaction', chosenMode);
    url.searchParams.set('step', String(chosenFrame + 1));
    if (chosenPoint === undefined) url.searchParams.delete('point');
    else url.searchParams.set('point', String(chosenPoint + 1));
    if (comparison.hidden) url.searchParams.delete('compareStep');
    else url.searchParams.set('compareStep', '1');
    try {
      await navigator.clipboard.writeText(url.href);
      shareNotice.textContent = 'Посилання на вибраний крок скопійовано.';
      shareFallback.hidden = true;
    } catch {
      const input = shareFallback.querySelector('input');
      shareFallback.hidden = false;
      shareNotice.textContent = 'Скопіюйте посилання з поля нижче.';
      input.value = url.href;
      input.focus();
      input.select();
    }
  });

  function leaveTheater(link) {
    const dialog = link.closest('dialog[open]');
    if (dialog?.dispatchEvent(new Event('gravity:scenario-theater-navigate', { cancelable: true }))) {
      dialog.close();
    }
  }

  estimateLink.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.querySelector('.priorities-form')) {
      pausePlayback();
      leaveTheater(estimateLink);
      return;
    }
    event.preventDefault();
    pausePlayback();
    leaveTheater(estimateLink);
    const id = estimateRoutes[chosenCase].priority;
    if (location.hash !== '#priorities') history.pushState(history.state, '', '#priorities');
    document.dispatchEvent(new CustomEvent('gravity:priority-preview', { detail: { id } }));
  });

  modelLink.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    pausePlayback();
    leaveTheater(modelLink);
  });

  section.addEventListener('click', event => {
    const button = event.target.closest('[data-scenario-point], [data-scenario-frame], [data-scenario-offset]');
    if (!button) return;
    stopPlayback();
    const { scenarioPoint, scenarioFrame, scenarioOffset } = button.dataset;
    if (scenarioPoint !== undefined) {
      const pointIndex = Number(scenarioPoint);
      const index = frames().findIndex(frame => frame.points?.includes(pointIndex));
      renderFrame(index, { pointIndex });
    } else {
      const index = scenarioFrame === undefined ? chosenFrame + Number(scenarioOffset) : Number(scenarioFrame);
      renderFrame(index);
    }
    syncPlayback();
  });
  timeline.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const offset = event.key === 'ArrowLeft' ? -1 : 1;
    const last = frames().length - 1;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? last : Math.max(0, Math.min(last, chosenFrame + offset));
    event.preventDefault();
    const button = timeline.children[index];
    button.focus();
    button.click();
  });
  play.addEventListener('click', () => {
    if (isPlaying) {
      stopPlayback();
      live.textContent = 'Відтворення зупинено.';
      return;
    }
    isPlaying = true;
    wasPlayed = true;
    syncPlayback();
    playFrame(chosenFrame === frames().length - 1 ? 0 : chosenFrame);
  });

  caseButtons.forEach((button, index) => button.addEventListener('click', () => {
    if (chosenCase === index) return;
    stopPlayback({ reset: true });
    chosenCase = index;
    render(true);
  }));
  modeButtons.forEach(button => button.addEventListener('click', () => chooseMode(button.dataset.scenarioMode)));
  const urlFrame = Number(urlState.get('step')) - 1;
  const urlPoint = Number(urlState.get('point')) - 1;
  const initialFrame = urlCase >= 0 && frames()[urlFrame] ? urlFrame : 0;
  render(false, initialFrame);
  if (urlCase >= 0 && frames()[initialFrame].points?.includes(urlPoint)) renderFrame(initialFrame, { pointIndex: urlPoint, announce: false, animate: false });
  if (urlCase >= 0 && urlState.get('compareStep') === '1') showComparison(true);
})();

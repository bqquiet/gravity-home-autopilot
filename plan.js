(() => {
  const section = document.getElementById('plan');
  if (!section) return;

  const layers = [
    {
      id: 'climate',
      label: 'Клімат',
      title: 'Клімат-контроль',
      description: 'Керуйте температурою окремо в різних зонах квартири.',
      quoteScope: 'smart',
      quoteSection: 'Клімат-контроль',
      points: [
        { name: 'Вітальня', zone: 'living', x: 56, y: 37, type: 'temperature', initial: 22 },
        { name: 'Спальня', zone: 'bedroom', x: 57, y: 70, type: 'temperature', initial: 21 },
        { name: 'Передпокій', zone: 'hall', x: 15, y: 52, type: 'temperature', initial: 20 },
        { name: 'Санвузол', zone: 'bath', x: 22, y: 73, type: 'temperature', initial: 23 },
        { name: 'Балкон', zone: 'balcony', x: 89, y: 52, type: 'sensor', initial: 17 },
      ],
      alt: 'На плані позначено точки клімат-контролю у вітальні, спальні, передпокої, санвузлі й на балконі.'
    },
    {
      id: 'lighting',
      label: 'Освітлення',
      title: 'Розумне освітлення',
      description: 'Увімкніть потрібні групи світла або змініть яскравість у вибраній зоні.',
      quoteScope: 'smart',
      quoteSection: 'Розумне освітлення',
      points: [
        { name: 'Вітальня', zone: 'living', x: 57, y: 30, type: 'lights', initial: 1 },
        { name: 'Спальня', zone: 'bedroom', x: 62, y: 74, type: 'lights', initial: 0 },
        { name: 'Передпокій', zone: 'hall', x: 24, y: 55, type: 'lights', initial: 1 },
        { name: 'Санвузол', zone: 'bath', x: 22, y: 75, type: 'lights', initial: 0 },
        { name: 'Балкон', zone: 'balcony', x: 89, y: 56, type: 'lights', initial: 0 },
      ],
      alt: 'На плані позначено групи світла й точки керування у вітальні, спальні, передпокої, санвузлі й на балконі.'
    },
    {
      id: 'safety',
      label: 'Інженерна безпека',
      title: 'Захист від аварій',
      description: 'Система може виявити дим або протікання й автоматично перекрити воду.',
      quoteScope: 'electric',
      quoteSection: 'Інженерна безпека',
      points: [
        { name: 'Протікання в санвузлі', short: 'Вода · санвузол', zone: 'bath', x: 21, y: 73, to: [16, 83], type: 'leak' },
        { name: 'Протікання на кухні', short: 'Вода · кухня', zone: 'living', room: 'kitchen', x: 34, y: 29, to: [43, 27], type: 'leak' },
        { name: 'Дим у вітальні', short: 'Дим · вітальня', zone: 'living', x: 62, y: 27, to: [72, 20], type: 'smoke' },
        { name: 'Дим у спальні', short: 'Дим · спальня', zone: 'bedroom', x: 57, y: 70, to: [69, 68], type: 'smoke' },
      ],
      alt: 'На плані позначено датчики диму в різних зонах та точки контролю води біля кухні й у санвузлі.'
    }
  ];

  section.innerHTML = `
    <div class="plan-section__heading">
      <h2 id="plan-title">План квартири</h2>
      <p>Спробуйте керування на плані та звірте вартість системи з прорахунком.</p>
    </div>
    <ol class="plan-steps" aria-label="Як користуватися планом">
      <li>Оберіть систему</li>
      <li>Натисніть точку на плані або назву кімнати</li>
      <li>Перегляньте вартість розділу</li>
    </ol>
    <div class="plan-viewer">
      <div class="plan-viewer__toolbar" role="tablist" aria-label="Системи на плані">
        ${layers.map((layer, index) => `
          <button class="plan-tab plan-color--${layer.id}" id="plan-tab-${layer.id}" type="button"
            role="tab" aria-controls="plan-panel-${layer.id}" aria-selected="${index === 0}"
            tabindex="${index === 0 ? '0' : '-1'}">
            <span class="plan-tab__dot" aria-hidden="true"></span>${layer.label}
          </button>
        `).join('')}
      </div>
      ${layers.map((layer, index) => `
        <div class="plan-panel plan-color--${layer.id}" id="plan-panel-${layer.id}" role="tabpanel"
          aria-labelledby="plan-tab-${layer.id}" tabindex="0" ${index ? 'hidden' : ''}>
          <div class="plan-panel__art">
            <div class="plan-demo-map" data-layer="${layer.id}">
              <img src="assets/plan-base.webp" width="1080" height="810" loading="lazy"
                decoding="async" alt="Концептуальний план однокімнатної квартири">
              <div class="plan-demo-effect" aria-hidden="true">
                ${layer.id === 'lighting' ? layer.points.map((point, number) => `
                  <span class="plan-light-zone plan-zone--${point.zone}" data-light-zone="${number}" data-level="${point.initial}"
                    style="--x:${point.x}%;--y:${point.y}%"></span>`).join('') : ''}
                ${layer.id === 'climate' ? `
                  <span class="plan-thermal-area"></span>
                  <span class="plan-thermal-waves"><i></i><i></i><i></i></span>` : ''}
                ${layer.id === 'safety' ? `
                  <span class="plan-safety-source"></span>
                  <span class="plan-safety-line"><i></i></span>
                  <span class="plan-safety-target"><i></i></span>` : ''}
              </div>
              <div class="plan-demo-points" role="group" aria-label="Точки системи «${layer.label}»">
                ${layer.points.map((point, number) => `
                  <button class="plan-demo-point" type="button" data-demo-point="${number}"
                    style="--x:${point.x}%;--y:${point.y}%" aria-label="${number + 1}. ${point.name}" aria-pressed="${number === 0}"
                    aria-controls="plan-demo-${layer.id}"><span aria-hidden="true">${number + 1}</span></button>`).join('')}
              </div>
            </div>
            <div class="plan-map-summary">
              <span class="plan-map-number" aria-hidden="true">1</span>
              <div>
                <strong class="plan-map-name"></strong>
                <p class="plan-map-status"></p>
              </div>
            </div>
            <div class="plan-map-links">
              <a href="#plan-control-${layer.id}" data-plan-control-link>До керування</a>
              <a href="#plan-price-${layer.id}" data-plan-price-link hidden>До вартості системи</a>
              <a href="#visualization" data-open-apartment data-open-apartment-room="${layer.points[0].zone}">Кімната в 3D</a>
              <button class="plan-expand" type="button" aria-haspopup="dialog">Схема з PDF</button>
            </div>
          </div>
          <div class="plan-panel__copy">
            <h3>${layer.title}</h3>
            <p>${layer.description}</p>
            <h4 class="plan-demo-label">Демо системи</h4>
            <div class="plan-demo-room-list" role="group" aria-label="Зони керування">
              ${layer.points.map((point, number) => `
                <button class="plan-demo-room" type="button" data-demo-room="${number}" aria-pressed="${number === 0}"
                  aria-controls="plan-demo-${layer.id}">
                  <span class="plan-demo-room__marker">${number + 1}</span> ${point.short ?? point.name}
                </button>`).join('')}
            </div>
            <div class="plan-demo-control" id="plan-demo-${layer.id}">
              <h4 class="plan-jump-target" id="plan-control-${layer.id}" tabindex="-1"></h4>
              <p class="plan-demo-reading" aria-live="polite"></p>
              <ol class="plan-demo-progress" aria-label="Етапи перевірки" hidden></ol>
              <div class="plan-demo-actions"></div>
            </div>
            <p class="plan-demo-note">Демо показує можливі функції. Склад вибраного пакета є в кошторисі.</p>
            <div class="plan-quote" hidden>
              <div aria-live="polite">
                <h4 class="plan-jump-target" id="plan-price-${layer.id}" tabindex="-1">Вартість розділу</h4>
                <p class="plan-quote__context"></p>
                <dl class="plan-quote__amounts"></dl>
                <p class="plan-quote__note" hidden></p>
                <p class="plan-quote__scope" hidden></p>
              </div>
              <a class="plan-quote__link" href="#estimate-numbers" data-quote-jump="${layer.quoteScope}">Відкрити цей розділ кошторису</a>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
    <dialog class="plan-dialog" aria-labelledby="plan-dialog-title" data-zoom="fit">
      <div class="plan-dialog__bar">
        <h3 id="plan-dialog-title"></h3>
        <div class="plan-dialog__zoom" role="group" aria-label="Масштаб схеми">
          <button type="button" class="plan-expand" data-plan-zoom="fit" aria-pressed="true">Умістити</button>
          <button type="button" class="plan-expand" data-plan-zoom="actual" aria-label="Масштаб 100%" aria-pressed="false">100%</button>
        </div>
        <form method="dialog"><button type="submit" class="plan-expand" autofocus>Закрити</button></form>
      </div>
      <p class="plan-dialog__hint" id="plan-zoom-hint" hidden>Прокрутіть схему, щоб оглянути деталі.</p>
      <div class="plan-dialog__stage" role="region" aria-label="Зображення схеми" tabindex="0">
        <img width="1453" height="1026" alt="">
      </div>
    </dialog>`;

  const tabs = Array.from(section.querySelectorAll('[role="tab"]'));
  const panels = Array.from(section.querySelectorAll('[role="tabpanel"]'));
  const dialog = section.querySelector('.plan-dialog');
  const dialogImage = dialog.querySelector('img');
  const dialogStage = dialog.querySelector('.plan-dialog__stage');
  const dialogTitle = dialog.querySelector('h3');
  const zoomButtons = [...dialog.querySelectorAll('[data-plan-zoom]')];
  const zoomHint = dialog.querySelector('.plan-dialog__hint');
  const levels = ['Вимкнено', 'М’яке', 'Яскраве'];
  const number = new Intl.NumberFormat('uk-UA');
  const formatMoney = amount => `${number.format(amount)}\u00a0€`;
  const estimate = document.getElementById('estimate');
  const electricPdf = 'pdf/elektropostachannia-bezpeka.pdf';
  let zoomPoint;

  function renderPlanPrices() {
    const quote = window.QUOTE_DATA;
    if (!quote) return;
    const selectedTier = Number(estimate?.dataset.selectedTier ?? 0);
    const tier = Number.isInteger(selectedTier) && quote.tiers[selectedTier] ? selectedTier : 0;

    layers.forEach((layer, index) => {
      const scope = quote[layer.quoteScope];
      const sectionIndex = scope?.sections.findIndex(item => item.title === layer.quoteSection) ?? -1;
      const card = panels[index].querySelector('.plan-quote');
      card.hidden = sectionIndex === -1;
      panels[index].querySelector('[data-plan-price-link]').hidden = card.hidden;
      if (card.hidden) return;

      const source = scope.sections[sectionIndex];
      const cost = source.amounts[tier];
      const cable = source.cabling[tier];
      const included = source.items.some(item => item.quantities[tier] === '+' || item.quantities[tier] > 0);
      const summaryCost = source.summaryAmounts?.[tier];
      const differs = Boolean(source.summaryAmounts) && summaryCost !== cost;
      const showTotal = Number.isFinite(cost) && cost > 0 && Number.isFinite(cable) && cable >= 0 && !differs;
      const amountText = amount => amount > 0 ? formatMoney(amount) : !included ? 'Не включено' : amount === 0 ? formatMoney(amount) : 'Не вказано';
      const note = card.querySelector('.plan-quote__note');
      const scopeNote = card.querySelector('.plan-quote__scope');

      card.querySelector('.plan-quote__context').textContent = `${scope.title} · ${quote.tiers[tier]}`;
      card.querySelector('.plan-quote__link').dataset.quoteSection = String(sectionIndex);
      card.querySelector('.plan-quote__amounts').innerHTML = `
        <div><dt>${differs ? `<a href="${electricPdf}#page=5" target="_blank" rel="noopener">Деталізація PDF</a>` : 'Система'}</dt><dd>${amountText(cost)}</dd></div>
        ${differs ? `<div><dt><a href="${electricPdf}#page=9" target="_blank" rel="noopener">Зведення PDF</a></dt><dd>${summaryCost == null ? 'Окрему суму не наведено' : amountText(summaryCost)}</dd></div>` : ''}
        <div><dt>Кабелювання окремо</dt><dd>${amountText(cable)}</dd></div>
        ${showTotal ? `<div class="plan-quote__total"><dt>Разом за розділ</dt><dd>${formatMoney(cost + cable)}</dd></div>` : ''}`;
      note.hidden = !differs;
      note.textContent = summaryCost == null
        ? 'У зведенні цю суму наведено в підрозділі відеоспостереження та контролю доступу.'
        : 'У PDF наведено дві різні суми. Вартість розділу потребує уточнення.';
      scopeNote.hidden = !source.note;
      scopeNote.textContent = source.note ?? '';
    });
  }

  window.addEventListener('gravity:quotechange', renderPlanPrices);
  renderPlanPrices();

  function selectLayer(index) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
  }

  function connectDemo(panel, layer) {
    const points = layer.points.map(point => ({ ...point, value: point.initial, phase: 0, timers: [] }));
    const buttons = [...panel.querySelectorAll('[data-demo-point]')];
    const roomButtons = [...panel.querySelectorAll('[data-demo-room]')];
    const display = panel.querySelector('.plan-demo-map');
    const effect = display.querySelector('.plan-demo-effect');
    const zones = [...effect.querySelectorAll('[data-light-zone]')];
    const thermal = effect.querySelector('.plan-thermal-area');
    const name = panel.querySelector('.plan-demo-control h4');
    const reading = panel.querySelector('.plan-demo-reading');
    const mapNumber = panel.querySelector('.plan-map-number');
    const mapName = panel.querySelector('.plan-map-name');
    const mapStatus = panel.querySelector('.plan-map-status');
    const controlLink = panel.querySelector('[data-plan-control-link]');
    const apartmentLink = panel.querySelector('[data-open-apartment]');
    const actions = panel.querySelector('.plan-demo-actions');
    const progress = panel.querySelector('.plan-demo-progress');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let readingAnimation;
    let selected = 0;

    function render() {
      const { type, value, phase } = points[selected];
      const safety = type === 'leak' || type === 'smoke';
      const text = {
        temperature: `Цільова температура ${value} °C`,
        sensor: `Зразок показу датчика ${value} °C`,
        lights: value === 0 ? 'Світло вимкнене' : `${levels[value]} світло`,
        leak: ['Витоку немає. Подача води відкрита.', 'Датчик виявив витік.',
          'Сигнал надійшов до клапана.', 'Датчик виявив витік. Подачу води перекрито.'][phase],
        smoke: ['Датчик диму в режимі очікування.', 'Датчик виявив дим.',
          'Датчик передає сигнал системі.', 'Датчик виявив дим. Сформовано сповіщення.'][phase],
      };
      if (reading.textContent !== text[type]) reading.textContent = text[type];
      if (mapStatus.textContent !== text[type]) mapStatus.textContent = text[type];
      if (type === 'lights') zones.forEach((zone, index) => { zone.dataset.level = points[index].value; });
      if (type === 'temperature' || type === 'sensor') {
        display.dataset.warm = String(value >= 22);
        effect.style.setProperty('--heat-strength', type === 'sensor' ? '.3' : Math.min(.78, .37 + Math.abs(value - 22) * .055));
      }
      if (safety) {
        display.dataset.safety = type;
        display.dataset.phase = phase;
        for (const [index, step] of [...progress.children].entries()) {
          step.classList.toggle('is-complete', index < phase);
          if (index === phase - 1) step.setAttribute('aria-current', 'step');
          else step.removeAttribute('aria-current');
        }
        actions.querySelector('button').textContent = phase ? 'Скинути перевірку' : (type === 'leak' ? 'Імітувати витік' : 'Імітувати дим');
      }
      points.forEach((point, index) => {
        const status = point.type === 'lights' ? (point.value > 0 ? 'on' : 'off') : (point.phase ? 'alert' : 'idle');
        buttons[index].dataset.status = status;
        roomButtons[index].dataset.status = status;
      });
      for (const button of actions.querySelectorAll('[data-level]')) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.level) === value));
      }
      for (const button of actions.querySelectorAll('[data-adjust]')) {
        const atLimit = Number(button.dataset.adjust) < 0 ? value <= 16 : value >= 28;
        button.setAttribute('aria-disabled', String(atLimit));
      }
    }

    function showReadingMotion() {
      if (reducedMotion.matches || !reading.animate) return;
      readingAnimation?.cancel();
      readingAnimation = reading.animate([
        { opacity: .48, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 260, easing: 'cubic-bezier(.2,.65,.3,1)' });
    }

    function selectPoint(index) {
      selected = index;
      const { type, zone, room, x, y, to, name: pointName } = points[index];
      buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
      roomButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
      mapNumber.textContent = index + 1;
      mapName.textContent = pointName;
      apartmentLink.dataset.openApartmentRoom = room ?? zone;
      controlLink.textContent = type === 'sensor' ? 'До показника' : 'До керування';
      effect.style.setProperty('--x', `${x}%`);
      effect.style.setProperty('--y', `${y}%`);
      if (thermal) {
        thermal.className = `plan-thermal-area plan-zone--${zone}`;
        delete display.dataset.trend;
      }
      if (to) {
        const [toX, toY] = to;
        const dx = toX - x;
        const dy = (toY - y) * .75;
        effect.style.setProperty('--to-x', `${toX}%`);
        effect.style.setProperty('--to-y', `${toY}%`);
        effect.style.setProperty('--route-length', `${Math.hypot(dx, dy)}%`);
        effect.style.setProperty('--route-angle', `${Math.atan2(dy, dx)}rad`);
        const steps = type === 'leak'
          ? ['Виявлено воду', 'Сигнал клапану', 'Воду перекрито']
          : ['Виявлено дим', 'Передано сигнал', 'Сповіщення готове'];
        progress.innerHTML = steps.map(step => `<li>${step}</li>`).join('');
      }
      progress.hidden = !to;
      name.textContent = pointName;
      const controls = {
        temperature: '<button type="button" data-adjust="-1" aria-label="Знизити цільову температуру">−</button><button type="button" data-adjust="1" aria-label="Підвищити цільову температуру">+</button>',
        sensor: '',
        lights: levels.map((label, level) => `<button type="button" data-level="${level}">${label}</button>`).join(''),
        leak: '<button type="button" data-test-device></button>',
        smoke: '<button type="button" data-test-device></button>',
      };
      actions.innerHTML = controls[type];
      render();
    }

    function runSafetyCheck(point) {
      point.timers.forEach(clearTimeout);
      point.timers = [];
      if (point.phase) {
        point.phase = 0;
        return;
      }
      if (reducedMotion.matches) {
        point.phase = 3;
        return;
      }
      point.phase = 1;
      for (const [delay, phase] of [[480, 2], [1160, 3]]) {
        point.timers.push(setTimeout(() => {
          point.phase = phase;
          if (points[selected] === point) render();
          if (phase === 3) point.timers = [];
        }, delay));
      }
    }

    buttons.forEach((button, position) => button.addEventListener('click', () => selectPoint(position)));
    roomButtons.forEach((button, position) => button.addEventListener('click', () => selectPoint(position)));
    actions.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const point = points[selected];
      if (button.hasAttribute('data-level')) point.value = Number(button.dataset.level);
      if (button.hasAttribute('data-adjust')) {
        const delta = Number(button.dataset.adjust);
        point.value = Math.min(28, Math.max(16, point.value + delta));
        delete display.dataset.trend;
        // Flush the previous keyframes so two consecutive adjustments both show a response.
        const waves = effect.querySelector('.plan-thermal-waves');
        void waves.offsetWidth;
        display.dataset.trend = delta > 0 ? 'heating' : 'cooling';
      }
      if (button.hasAttribute('data-test-device')) runSafetyCheck(point);
      render();
      showReadingMotion();
    });
    selectPoint(0);
  }

  function changeZoom(mode) {
    dialog.dataset.zoom = mode;
    zoomButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.planZoom === mode)));
    zoomHint.hidden = mode === 'fit';
    if (mode === 'fit') {
      dialogStage.removeAttribute('aria-describedby');
      dialogStage.scrollTo(0, 0);
      return;
    }
    dialogStage.setAttribute('aria-describedby', zoomHint.id);
    dialogStage.scrollTo({
      left: dialogImage.width * zoomPoint.x / 100 - dialogStage.clientWidth / 2,
      top: dialogImage.height * zoomPoint.y / 100 - dialogStage.clientHeight / 2,
      behavior: 'instant',
    });
  }

  zoomButtons.forEach(button => button.addEventListener('click', () => changeZoom(button.dataset.planZoom)));

  tabs.forEach((tab, index) => {
    connectDemo(panels[index], layers[index]);
    tab.addEventListener('click', () => selectLayer(index));
    tab.addEventListener('keydown', event => {
      let next = index;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectLayer(next);
      tabs[next].focus();
    });

    panels[index].querySelector('.plan-expand').addEventListener('click', () => {
      const layer = layers[index];
      const activePoint = panels[index].querySelector('[data-demo-point][aria-pressed="true"]');
      zoomPoint = layer.points[Number(activePoint.dataset.demoPoint)];
      dialogTitle.textContent = layer.title;
      dialogImage.alt = layer.alt;
      dialogImage.src = `assets/plan-${layer.id}.webp`;
      dialog.showModal();
      changeZoom('fit');
    });
  });

  function revealLinkedPanel() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('.plan-jump-target')) return;
    const panel = target.closest('.plan-panel');
    if (!panel.hidden) return;
    selectLayer(panels.indexOf(panel));
    return target;
  }

  revealLinkedPanel();
  window.addEventListener('hashchange', () => {
    const target = revealLinkedPanel();
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  });
})();

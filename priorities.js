(() => {
  const section = document.querySelector('#priorities');
  if (!section) return;

  const quote = window.QUOTE_DATA;
  const priorities = [
    {
      id: 'energy',
      title: 'Енергонезалежність',
      description: 'Під’єднання інвертора та керування навантаженням.',
      scope: 'electric',
      requires: ['Під’єднання інвертора', 'Контактори для знеструмлення', 'Контроль відключення живлення'],
      points: ['panel'],
    },
    {
      id: 'protection',
      title: 'Захист ремонту',
      description: 'Датчики води й диму, перекриття води та захист від перепадів напруги.',
      scope: 'electric',
      requires: ['Датчики затоплення', 'Крани перекриття води', 'Датчики задимлення', 'Захист від коливань напруги'],
      points: ['panel', 'kitchen', 'bathroom', 'smoke'],
    },
    {
      id: 'climate',
      title: 'Економія та клімат',
      description: 'Керування опаленням, теплою підлогою та кондиціонерами.',
      scope: 'smart',
      requires: ['Керування радіаторами', 'Керування теплими підлогами', 'Керування кондиціонерами'],
      points: ['living-climate', 'bedroom-climate'],
    },
    {
      id: 'scenes',
      title: 'Естетика та сценарії',
      description: 'Клавіші, димування для нічного світла та керування вибраними розетками.',
      scope: 'smart',
      requires: ['Вимикачі багатоклавішні', 'Керування яскравістю освітлення (димування)', 'Датчики присутності (руху)', 'Знеструмлення розеток та освітлення'],
      points: ['switch', 'light'],
    },
  ];

  const points = {
    panel: {
      x: 12, y: 45, title: 'Електрощит у передпокої',
      descriptions: {
        energy: 'Пакет передбачає під’єднання інвертора, контроль відключення живлення й контактори для відсікання вибраних навантажень.',
        protection: 'Захист від коливань напруги розміщується в електрощиті.',
      },
    },
    kitchen: {
      x: 32, y: 30, title: 'Контроль протікання на кухні',
      descriptions: { protection: 'Датчик виявляє воду біля місць підключення техніки. Кран із приводом може перекрити подачу води.' },
    },
    bathroom: {
      x: 19, y: 73, title: 'Контроль протікання в санвузлі',
      descriptions: { protection: 'Датчик фіксує воду на підлозі. Під час проєктування визначаємо місце датчика й схему перекриття води.' },
    },
    smoke: {
      x: 69, y: 31, title: 'Датчик диму у вітальні',
      descriptions: { protection: 'Датчик задимлення фіксує дим у зоні контролю.' },
    },
    'living-climate': {
      x: 55, y: 41, title: 'Керування кліматом у вітальні',
      descriptions: { climate: 'Пакет об’єднує керування радіаторами, теплою підлогою й кондиціонерами.' },
    },
    'bedroom-climate': {
      x: 65, y: 71, title: 'Керування кліматом у спальні',
      descriptions: { climate: 'Датчик температури повітря дає системі дані для керування опаленням чи охолодженням.' },
    },
    switch: {
      x: 26, y: 56, title: 'Клавіші керування в передпокої',
      descriptions: { scenes: 'Окремим клавішам можна призначити групи світла та одночасне вимкнення вибраних розеток.' },
    },
    light: {
      x: 56, y: 14, title: 'Керування світлом у вітальні',
      descriptions: { scenes: 'Димування змінює яскравість світла. Датчик присутності можна використати, щоб вмикати приглушене світло вночі.' },
    },
  };

  section.innerHTML = `
    <div class="section-heading">
      <div><p class="eyebrow">Підбір за задачами</p><h2 id="priorities-title">Оберіть те, що важливо для вас</h2></div>
      <p>Виберіть один або два пріоритети. Покажемо відповідні точки на плані й вартість пакетів із цими функціями.</p>
    </div>
    <form class="priorities-form" novalidate>
      <fieldset aria-describedby="priorities-selection">
        <legend>Пріоритети для квартири</legend>
        <div class="priorities-options">
          ${priorities.map(priority => `
            <label class="priorities-option">
              <input type="checkbox" name="priority" value="${priority.id}">
              <span class="priorities-option-icon priorities-icon-${priority.id}" aria-hidden="true"></span>
              <span class="priorities-option-copy"><strong>${priority.title}</strong><small>${priority.description}</small></span>
            </label>
          `).join('')}
        </div>
      </fieldset>
      <div class="priorities-actions">
        <button type="submit" class="button button-primary">Показати конфігурацію та вартість</button>
        <div class="priorities-selection-note">
          <span class="priorities-selection-meter" aria-hidden="true"><i></i><i></i></span>
          <p id="priorities-selection" role="status">Можна вибрати до двох пріоритетів.</p>
        </div>
      </div>
    </form>
    <div class="priorities-results" tabindex="-1" role="region" aria-label="Вибрана конфігурація та бюджет" hidden></div>`;

  const form = section.querySelector('form');
  const checkboxes = [...form.querySelectorAll('input')];
  const status = section.querySelector('#priorities-selection');
  const result = section.querySelector('.priorities-results');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const number = new Intl.NumberFormat('uk-UA');
  const money = amount => `${number.format(amount)}\u00a0€`;
  let statusMotion;

  function selectedPriorities() {
    const values = new Set(checkboxes.filter(checkbox => checkbox.checked).map(checkbox => checkbox.value));
    return priorities.filter(priority => values.has(priority.id));
  }

  function findPackage(scope, selected) {
    const scopeQuote = quote?.[scope];
    const items = new Map(scopeQuote?.sections.flatMap(group => group.items).map(item => [item.name, item.quantities]));
    const required = new Set(selected.filter(priority => priority.scope === scope).flatMap(priority => priority.requires));
    const tier = (quote?.tiers ?? []).findIndex((_, index) => [...required].every(name => {
      const quantity = items.get(name)?.[index];
      return quantity === '+' || quantity > 0;
    }));
    return { scopeQuote, tier };
  }

  function packagePrices({ scopeQuote, tier }) {
    if (tier < 0) return '<p class="priorities-price-note">Потрібен індивідуальний прорахунок інженера.</p>';

    const cost = scopeQuote.amounts[tier];
    const price = cost == null
      ? `<p class="priorities-price-alert">Вартість систем потребує уточнення</p>
         <dl class="priorities-cost-lines">
           <div><dt>За зведенням</dt><dd>${money(scopeQuote.summaryAmounts[tier])}</dd></div>
           <div><dt>За деталізацією</dt><dd>${money(scopeQuote.detailAmounts[tier])}</dd></div>
         </dl>`
      : `<p class="priorities-price-value">${money(cost)}</p><p class="priorities-price-note">Вартість систем</p>`;
    return `
      <article class="priorities-price-card">
        <h4>${scopeQuote.title}</h4>
        <p class="priorities-tier-name">Пакет «${quote.tiers[tier]}»</p>
        ${price}
        <dl class="priorities-cost-lines priorities-cabling">
          <div><dt>Кабелювання окремо</dt><dd>${money(scopeQuote.cabling[tier])}</dd></div>
        </dl>
      </article>`;
  }

  function mountPointControls(selected) {
    const filters = [...result.querySelectorAll('[data-priority-filter]')];
    const markers = [...result.querySelectorAll('.priorities-dot')];
    const legend = [...result.querySelectorAll('.priorities-legend button')];
    const detail = result.querySelector('#priority-point-detail');
    const glow = result.querySelector('.priorities-point-glow');
    let activeFilter = 'all';
    let activePoint = '';
    let pointAnimation;

    function render() {
      const activePriorities = activeFilter === 'all' ? selected : selected.filter(priority => priority.id === activeFilter);
      const visibleKeys = new Set(activePriorities.flatMap(priority => priority.points));
      if (!visibleKeys.has(activePoint)) activePoint = '';

      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.priorityFilter === activeFilter)));
      for (const button of [...markers, ...legend]) {
        const marker = button.classList.contains('priorities-dot');
        const element = marker ? button : button.closest('li');
        const hidden = !visibleKeys.has(button.dataset.priorityPoint);
        const entering = element.hidden && !hidden;
        element.hidden = hidden;
        button.setAttribute('aria-pressed', String(button.dataset.priorityPoint === activePoint));
        if (entering && !reduceMotion.matches && element.animate) {
          const start = marker ? 'translate(-50%, -50%) scale(.7)' : 'translateY(4px)';
          const end = marker ? 'translate(-50%, -50%) scale(1)' : 'translateY(0)';
          element.animate([{ opacity: .18, transform: start }, { opacity: 1, transform: end }], {
            duration: 235, easing: 'cubic-bezier(.22,.7,.3,1)',
          });
        }
      }

      const point = points[activePoint];
      const description = point
        ? activePriorities.map(priority => point.descriptions[priority.id]).filter(Boolean).join(' ')
        : 'Натисніть позначку на плані або назву під ним, щоб побачити, як працює система.';
      detail.querySelector('h4').textContent = point?.title ?? 'Точки керування';
      detail.querySelector('p').textContent = description;
      detail.classList.toggle('has-point', Boolean(point));
      glow.classList.toggle('is-active', Boolean(point));
      if (point) {
        glow.style.setProperty('--glow-x', `${point.x}%`);
        glow.style.setProperty('--glow-y', `${point.y}%`);
      }
      pointAnimation?.cancel();
      if (!reduceMotion.matches && detail.animate) {
        pointAnimation = detail.animate([{ opacity: .55, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }], {
          duration: 230, easing: 'cubic-bezier(.2,.65,.3,1)',
        });
      }
    }

    for (const button of [...markers, ...legend]) {
      button.addEventListener('click', () => {
        const key = button.dataset.priorityPoint;
        activePoint = activePoint === key ? '' : key;
        render();
      });
    }
    for (const button of filters) {
      button.addEventListener('click', () => {
        const filter = button.dataset.priorityFilter;
        if (filter === activeFilter) return;
        activeFilter = filter;
        render();
      });
    }
  }

  function display(selected) {
    const markerKeys = [...new Set(selected.flatMap(priority => priority.points))];
    const packages = [...new Set(selected.map(priority => priority.scope))].map(scope => findPackage(scope, selected));
    const hasEnergy = selected.some(priority => priority.id === 'energy');
    const hasScenes = selected.some(priority => priority.id === 'scenes');

    result.innerHTML = `
      <figure class="priorities-figure">
        ${selected.length > 1 ? `<div class="priorities-filters" role="group" aria-label="Фільтр точок на плані">
          <button type="button" data-priority-filter="all" aria-pressed="true">Усі точки</button>
          ${selected.map(priority => `<button type="button" data-priority-filter="${priority.id}" aria-pressed="false">${priority.title}</button>`).join('')}
        </div>` : ''}
        <div class="priorities-map" role="group" aria-label="Точки вибраної конфігурації">
          <img src="assets/plan-base.webp" width="1080" height="810" alt="План однокімнатної квартири">
          <span class="priorities-point-glow" aria-hidden="true"></span>
          ${markerKeys.map((key, index) => `<button type="button" class="priorities-dot" aria-pressed="false" aria-controls="priority-point-detail" aria-label="${index + 1}. ${points[key].title}" data-priority-point="${key}" style="--point-x:${points[key].x}%;--point-y:${points[key].y}%;--point-index:${index}">${index + 1}</button>`).join('')}
        </div>
        <figcaption>
          <div class="priorities-point-detail" id="priority-point-detail" aria-live="polite" aria-atomic="true">
            <h4>Точки керування</h4>
            <p>Натисніть позначку на плані або назву під ним, щоб побачити, як працює система.</p>
          </div>
          <ol class="priorities-legend">
            ${markerKeys.map((key, index) => `<li><button type="button" data-priority-point="${key}" aria-controls="priority-point-detail" aria-pressed="false"><span>${index + 1}</span>${points[key].title}</button></li>`).join('')}
          </ol>
          <p>Розташування позначок орієнтовне для цього плану.</p>
        </figcaption>
      </figure>
      <div class="priorities-budget">
        <h3>Конфігурація та бюджет</h3>
        <p>Найменші пакети, що містять функції для вибраних пріоритетів. Суми наведено за повні пакети з кошторису.</p>
          ${packages.map(packagePrices).join('')}
        ${hasEnergy ? '<p class="priorities-price-note">Пакет передбачає під’єднання інвертора. Вартість інвертора й батареї уточнює інженер.</p>' : ''}
        ${hasScenes ? '<p class="priorities-price-note">«Я пішов» і «Нічний режим» — приклади сценаріїв. Їх налаштування погоджуємо для вашого проєкту.</p>' : ''}
        <div class="priorities-budget-actions">
          <a href="tel:+380674667333" class="button button-primary">Отримати консультацію інженера</a>
          <a href="#estimate">Переглянути всі пакети</a>
        </div>
      </div>`;
    result.hidden = false;
    mountPointControls(selected);
    focusResult();
  }

  function focusResult() {
    result.focus({ preventScroll: true });
    const top = result.getBoundingClientRect().top;
    if (top < 40 || top > window.innerHeight * .72) {
      result.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    }
  }

  form.addEventListener('change', () => {
    const selected = selectedPriorities();
    const atLimit = selected.length >= 2;
    checkboxes.forEach(checkbox => { checkbox.disabled = atLimit && !checkbox.checked; });
    form.dataset.selections = String(selected.length);
    result.hidden = true;
    status.textContent = atLimit ? 'Вибрано два пріоритети. Щоб додати інший, зніміть один із вибраних.' : 'Можна вибрати до двох пріоритетів.';
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const selected = selectedPriorities();
    if (!selected.length || selected.length > 2) {
      status.textContent = 'Виберіть один або два пріоритети.';
      statusMotion?.cancel();
      if (!reduceMotion.matches && status.animate) {
        statusMotion = status.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], {
          duration: 220, easing: 'ease-out',
        });
      }
      checkboxes[0].focus();
      return;
    }
    if (!result.hidden) {
      focusResult();
      return;
    }
    display(selected);
  });

  document.addEventListener('gravity:priority-preview', event => {
    const id = event.detail?.id;
    if (!checkboxes.some(checkbox => checkbox.value === id)) return;
    for (const checkbox of checkboxes) checkbox.checked = checkbox.value === id;
    form.dispatchEvent(new Event('change'));
    form.requestSubmit();
  });
})();

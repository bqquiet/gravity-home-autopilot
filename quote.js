(() => {
  const data = window.QUOTE_DATA;
  if (!data) {
    document.querySelector('#estimate-error').hidden = false;
    return;
  }

  const selectors = document.querySelectorAll('[data-scope]');
  const estimate = document.querySelector('#estimate');
  const estimateHeading = estimate.querySelector('#estimate-title');
  const tiers = document.querySelector('#tiers');
  const summary = document.querySelector('#summary');
  const breakdown = document.querySelector('#breakdown');
  const scopeNote = document.querySelector('#scope-note');
  const panelActions = estimate.querySelector('.estimate-panel-actions');
  const systemList = estimate.querySelector('#estimate-numbers');
  const systemListSummary = systemList.querySelector('summary');
  const number = new Intl.NumberFormat('uk-UA');
  const changeNoun = new Intl.PluralRules('uk-UA');
  const money = amount => amount == null ? '—' : `${number.format(amount)}\u00a0€`;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const electricSource = 'pdf/elektropostachannia-bezpeka.pdf';
  const scopes = ['smart', 'electric'];
  const sectionIdPrefix = 'estimate-section-detail-';
  const sectionHashPrefix = `#${sectionIdPrefix}`;
  const quoteLinkSelector = 'a[data-quote-jump][data-quote-section]';
  const sectionSummarySelector = '.category > summary';
  const readSectionIndex = value => /^(0|[1-9]\d*)$/.test(value) ? Number(value) : null;
  const hasSection = (key, index) => scopes.includes(key) && Number.isSafeInteger(index) && Boolean(data[key].sections[index]);
  const isPlainClick = event => !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

  function selectionFromURL() {
    const params = new URLSearchParams(location.search);
    const requestedScope = params.get('scope');
    const requestedTier = params.get('tier');
    return {
      scope: scopes.includes(requestedScope) ? requestedScope : 'smart',
      tier: /^[0-3]$/.test(requestedTier ?? '') ? Number(requestedTier) : 0,
    };
  }
  let { scope, tier } = selectionFromURL();
  let referenceTier = null;
  let referenceScope = scope;
  let routeFrame;

  const comparePairButton = document.createElement('button');
  comparePairButton.className = 'button button-secondary estimate-pair-button';
  comparePairButton.type = 'button';
  comparePairButton.textContent = 'Порівняти пакети';
  comparePairButton.setAttribute('aria-controls', 'estimate-pair');
  comparePairButton.setAttribute('aria-expanded', 'false');
  panelActions.append(comparePairButton);

  const share = document.createElement('details');
  share.className = 'estimate-share';
  share.innerHTML = `
    <summary class="button button-secondary">Зберегти й поділитися</summary>
    <div class="estimate-share-body">
      <div class="estimate-share-actions" data-estimate-save-actions>
        <button type="button" class="button button-secondary estimate-share-button">Скопіювати посилання</button>
        <a class="button button-secondary" href="#pdf">Оригінальні PDF</a>
      </div>
      <p class="estimate-share-notice" role="status"></p>
      <div class="estimate-share-fallback" hidden>
        <label for="estimate-share-url">Посилання на пакет</label>
        <input id="estimate-share-url" readonly>
      </div>
    </div>`;
  panelActions.append(share);
  systemList.after(panelActions);
  const shareButton = share.querySelector('.estimate-share-button');
  const shareNotice = share.querySelector('.estimate-share-notice');
  const shareFallback = share.querySelector('.estimate-share-fallback');
  const shareInput = share.querySelector('input');
  let shareSerial = 0;

  const pair = document.createElement('section');
  pair.id = 'estimate-pair';
  pair.className = 'estimate-pair';
  pair.hidden = true;
  pair.setAttribute('aria-labelledby', 'estimate-pair-title');
  pair.innerHTML = `
    <div class="estimate-pair-heading">
      <h3 id="estimate-pair-title" tabindex="-1">Порівняння пакетів</h3>
      <label>Порівняти вибраний пакет із <select id="estimate-pair-reference"></select></label>
    </div>
    <div class="estimate-pair-body"></div>`;
  panelActions.after(pair);
  const pairReference = pair.querySelector('select');
  const pairBody = pair.querySelector('.estimate-pair-body');

  const packageHeading = estimate.querySelector('.estimate-controls h3');
  packageHeading.id ||= 'estimate-package-controls';
  packageHeading.tabIndex = -1;
  const context = document.createElement('nav');
  context.className = 'estimate-context';
  context.hidden = true;
  context.setAttribute('aria-label', 'Поточний пакет і навігація кошторису');
  context.innerHTML = `
    <div class="estimate-context-selection">
      <span class="estimate-context-scope"></span>
      <strong class="estimate-context-tier"></strong>
      <span class="estimate-context-price"></span>
    </div>
    <div class="estimate-context-links">
      <a href="#${packageHeading.id}">Пакети</a>
      <a href="#estimate-numbers">Розділи</a>
    </div>`;
  const contextScope = context.querySelector('.estimate-context-scope');
  const contextTier = context.querySelector('.estimate-context-tier');
  const contextPrice = context.querySelector('.estimate-context-price');
  function measureContext() {
    const height = Math.ceil(context.getBoundingClientRect().height);
    estimate.style.setProperty('--estimate-context-height', `${height}px`);
  }

  function syncContextVisibility() {
    context.hidden = !systemList.open || !breakdown.querySelector('.category[open]');
    measureContext();
  }

  function updateContext(quote) {
    const total = totalAt(quote, tier);
    contextScope.textContent = quote.title;
    contextTier.textContent = data.tiers[tier];
    contextPrice.textContent = total == null ? 'Ціна пакета уточнюється' : `${money(total)} за пакет`;
    context.dataset.unconfirmed = String(total == null);
  }

  updateContext(data[scope]);
  systemList.before(context);
  systemList.open = true;
  systemList.addEventListener('toggle', syncContextVisibility);
  breakdown.addEventListener('toggle', syncContextVisibility, true);
  if (typeof ResizeObserver === 'function') new ResizeObserver(measureContext).observe(context);

  function selectionURL(forSharing = false, selectedScope = scope, selectedTier = tier) {
    const url = new URL(location.href);
    if (forSharing) {
      url.search = '';
      url.hash = 'estimate';
    }
    url.searchParams.set('scope', selectedScope);
    url.searchParams.set('tier', String(selectedTier));
    return url;
  }

  function updateSelectionURL(resetSection) {
    const url = selectionURL();
    if (resetSection && url.hash.startsWith(sectionHashPrefix)) url.hash = 'estimate-numbers';
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function sectionURL(key, index) {
    const url = selectionURL();
    url.searchParams.set('scope', key);
    url.hash = `${sectionIdPrefix}${index}`;
    return url;
  }

  function syncQuoteLink(link) {
    const key = link.dataset.quoteJump;
    const index = readSectionIndex(link.dataset.quoteSection);
    if (hasSection(key, index)) link.href = sectionURL(key, index).href;
  }

  shareButton.addEventListener('click', async () => {
    const copyID = ++shareSerial;
    const url = selectionURL(true);
    shareFallback.hidden = true;
    shareNotice.textContent = '';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url.href);
      if (copyID === shareSerial) shareNotice.textContent = 'Посилання на вибраний пакет скопійовано.';
    } catch {
      if (copyID !== shareSerial) return;
      shareInput.value = url.href;
      shareFallback.hidden = false;
      shareNotice.textContent = 'Браузер не дав доступу до буфера. Скопіюйте виділене посилання вручну.';
      shareInput.focus({ preventScroll: true });
      shareInput.select();
    }
  });

  function totalAt(quote, index) {
    const amount = quote.amounts[index];
    const cable = quote.cabling[index];
    return amount == null || cable == null ? null : amount + cable;
  }

  function chooseReference(quote) {
    const alternatives = quote.amounts.map((_, index) => index).filter(index => index !== tier);
    const verified = alternatives.filter(index => totalAt(quote, index) != null);
    const candidates = verified.length ? verified : alternatives;
    return candidates.reduce((nearest, index) => Math.abs(index - tier) < Math.abs(nearest - tier) ? index : nearest);
  }

  function renderPairPrice(quote, index, selected) {
    const total = totalAt(quote, index);
    const title = escape(data.tiers[index]);
    return `<article class="estimate-pair-price${selected ? ' is-current' : ''}">
      <p>${selected ? 'Вибраний пакет' : 'Пакет для порівняння'}</p>
      <h4>${title}</h4>
      <strong>${total == null ? 'Ціна уточнюється' : money(total)}</strong>
      <dl><div><dt>${scope === 'electric' ? 'Системи за зведенням PDF' : 'Системи'}</dt><dd>${money(quote.amounts[index])}</dd></div>
        <div><dt>Кабелювання</dt><dd>${money(quote.cabling[index])}</dd></div></dl>
    </article>`;
  }

  function comparableQuantity(value) {
    return value === '+' || value > 0 ? value : null;
  }

  function renderQuantity(value) {
    if (value === '+') return 'Так';
    return value == null ? '—' : number.format(value);
  }

  function renderPairSections(quote, base, current, expanded) {
    const groups = quote.sections.flatMap((section, index) => {
      const changes = section.items.map(item => ({
        name: item.name,
        from: comparableQuantity(item.quantities[base]),
        to: comparableQuantity(item.quantities[current]),
      })).filter(item => item.from !== item.to);
      const oldCost = section.amounts[base];
      const newCost = section.amounts[current];
      const oldCable = section.cabling[base];
      const newCable = section.cabling[current];
      if (!changes.length && oldCost === newCost && oldCable === newCable) return [];
      return [{ index, section, changes, oldCost, newCost, oldCable, newCable }];
    });
    if (!groups.length) return '<p class="estimate-pair-empty">У цих двох пакетах немає відмінностей у рядках кошторису.</p>';
    return groups.map(({ index, section, changes, oldCost, newCost, oldCable, newCable }) => {
      const systemCost = oldCost !== newCost
        ? `<div><dt>Система</dt><dd>${money(oldCost)} <span aria-hidden="true">→</span><span class="estimate-pair-sr">, стало</span> ${money(newCost)}</dd></div>`
        : '';
      const cableCost = oldCable !== newCable
        ? `<div><dt>Кабелювання</dt><dd>${money(oldCable)} <span aria-hidden="true">→</span><span class="estimate-pair-sr">, стало</span> ${money(newCable)}</dd></div>`
        : '';
      const quantityRows = changes.map(item => `<tr><th scope="row">${escape(item.name)}</th><td>${renderQuantity(item.from)}</td><td>${renderQuantity(item.to)}</td></tr>`).join('');
      const open = expanded?.has(String(index));
      const countLabel = `${number.format(changes.length)} ${{ one: 'зміна', few: 'зміни', many: 'змін', other: 'зміни' }[changeNoun.select(changes.length)]}`;
      return `<details class="estimate-pair-system" data-pair-section="${index}"${open ? ' open' : ''}>
        <summary><span>${escape(section.title)}</span><span class="estimate-pair-count">${changes.length ? countLabel : 'Вартість'}</span></summary>
        <div class="estimate-pair-system-body">
          ${systemCost || cableCost ? `<dl class="estimate-pair-line-costs">${systemCost}${cableCost}</dl>` : ''}
          ${quantityRows ? `<table class="estimate-pair-table" aria-label="Різниця у розділі «${escape(section.title)}»">
            <thead><tr><th scope="col">Функція</th>
              <th scope="col" aria-label="${escape(data.tiers[base])}"><span class="estimate-pair-full">${escape(data.tiers[base])}</span><span class="estimate-pair-compact" aria-hidden="true">Інший</span></th>
              <th scope="col" aria-label="${escape(data.tiers[current])}"><span class="estimate-pair-full">${escape(data.tiers[current])}</span><span class="estimate-pair-compact" aria-hidden="true">Вибраний</span></th>
            </tr></thead>
            <tbody>${quantityRows}</tbody>
          </table>` : ''}
        </div>
      </details>`;
    }).join('');
  }

  function renderPair(refreshSelect = false) {
    const quote = data[scope];
    if (referenceScope !== scope || referenceTier == null || referenceTier === tier) {
      referenceTier = chooseReference(quote);
      referenceScope = scope;
    }
    if (refreshSelect) {
      pairReference.replaceChildren(...data.tiers.flatMap((title, index) => index === tier ? [] : [new Option(title, String(index))]));
      pairReference.value = String(referenceTier);
    }
    const earlier = totalAt(quote, referenceTier);
    const selected = totalAt(quote, tier);
    const delta = selected == null || earlier == null ? null : selected - earlier;
    const deltaText = delta == null ? 'Різницю поки не визначено' : delta === 0 ? 'Однакова вартість' : `${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}`;
    const deltaHint = delta == null
      ? 'Вартість одного з пакетів потребує уточнення.'
      : 'Різниця у вартості вибраного пакета разом із кабелюванням.';
    const expanded = refreshSelect || !pairBody.firstElementChild ? null : new Set([...pairBody.querySelectorAll('[data-pair-section][open]')].map(section => section.dataset.pairSection));
    pairBody.innerHTML = `
      <div class="estimate-pair-prices">${renderPairPrice(quote, referenceTier, false)}${renderPairPrice(quote, tier, true)}</div>
      <div class="estimate-pair-delta"><strong>${deltaText}</strong><p>${deltaHint}</p></div>
      <div class="estimate-pair-systems">${renderPairSections(quote, referenceTier, tier, expanded)}</div>`;
  }

  function setPairOpen(open) {
    comparePairButton.setAttribute('aria-expanded', String(open));
    pair.hidden = !open;
    if (!open) return;
    renderPair(true);
    pair.querySelector('h3').focus({ preventScroll: true });
    pair.scrollIntoView({ block: 'start' });
  }

  comparePairButton.addEventListener('click', () => {
    setPairOpen(pair.hidden);
  });
  pairReference.addEventListener('change', () => {
    referenceTier = Number(pairReference.value);
    renderPair();
  });

  const tierButtons = data.tiers.map((title, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tier-card';
    button.innerHTML = `<span>${escape(title)}</span><strong class="tier-card-amount"></strong>`;
    button.addEventListener('click', () => {
      tier = index;
      update();
    });
    tiers.append(button);
    return button;
  });

  function renderSummary(quote) {
    const price = quote.amounts[tier];
    const cable = quote.cabling[tier];
    const total = totalAt(quote, tier);
    const display = total != null
      ? `<strong class="summary-total">${money(total)}</strong><p class="summary-caption">Разом із кабелюванням</p>`
      : '<p class="summary-unconfirmed">Ціна потребує уточнення</p>';
    const systemsLabel = scope === 'electric'
      ? `Системи за <a href="${electricSource}#page=9" target="_blank" rel="noopener">зведенням PDF</a>`
      : 'Системи';
    summary.innerHTML = `
      <p class="summary-label">Вартість пакета</p>
      <h3 class="summary-title">${escape(data.tiers[tier])}</h3>
      ${display}
      <dl class="summary-lines"><div><dt>${systemsLabel}</dt><dd>${money(price)}</dd></div>
        <div><dt>Кабелювання</dt><dd>${money(cable)}</dd></div></dl>`;
  }

  function sectionTotal(section, tier) {
    const cost = section.amounts[tier];
    const cable = section.cabling[tier];
    return Number.isFinite(cost) && cost > 0 && Number.isFinite(cable) && cable >= 0 ? cost + cable : null;
  }

  function openCostSection(index, behavior = 'auto') {
    const detail = breakdown.querySelector(`[data-section="${index}"]`);
    if (!detail) return;
    systemList.open = true;
    detail.open = true;
    syncContextVisibility();
    const label = detail.querySelector('summary');
    label.focus({ preventScroll: true });
    label.scrollIntoView({ block: 'start', behavior });
  }

  function getQuoteOrigin(source) {
    const container = source.closest('[role="tabpanel"][id], section[id]');
    if (!container) return;
    const sectionSummary = source.matches(sectionSummarySelector);
    const sources = container.querySelectorAll(sectionSummary ? sectionSummarySelector : quoteLinkSelector);
    return {
      url: location.href,
      container: container.id,
      sectionSummary,
      index: Array.from(sources).indexOf(source),
      openSection: sectionSummary ? breakdown.querySelector('.category[open]')?.dataset.section : undefined,
    };
  }

  function restoreQuoteOrigin(origin) {
    const container = document.getElementById(origin.container);
    if (!container) return;
    if (container.matches('[role="tabpanel"][hidden]')) {
      document.getElementById(container.getAttribute('aria-labelledby'))?.click();
    }
    if (origin.sectionSummary) {
      systemList.open = true;
      for (const detail of breakdown.querySelectorAll('.category')) detail.open = detail.dataset.section === origin.openSection;
      syncContextVisibility();
    }
    const source = container.querySelectorAll(origin.sectionSummary ? sectionSummarySelector : quoteLinkSelector)[origin.index];
    if (source?.getClientRects().length) {
      source.focus({ preventScroll: true });
      source.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else {
      container.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function pushSectionRoute(key, index, source) {
    const url = sectionURL(key, index);
    if (url.href !== location.href) {
      const state = history.state;
      // An expanded row can change the height above the demo. Save its link, not a scroll coordinate.
      const origin = getQuoteOrigin(source);
      if (origin) history.replaceState({ ...state, gravityQuoteOrigin: origin }, '');
      history.pushState(state, '', url);
    }
  }

  function navigateToSection(key, index, source) {
    pushSectionRoute(key, index, source);
    if (scope !== key) {
      scope = key;
      update(true, false);
    }
    openCostSection(index);
  }

  function restoreQuoteLocation() {
    const next = selectionFromURL();
    const changed = scope !== next.scope;
    if (changed || tier !== next.tier) {
      ({ scope, tier } = next);
      update(changed, false);
    }
    cancelAnimationFrame(routeFrame);
    const isSection = location.hash.startsWith(sectionHashPrefix);
    const isList = location.hash === '#estimate-numbers' || location.hash === '#estimate-details';
    const origin = history.state?.gravityQuoteOrigin;
    const isOrigin = origin?.url === location.href;
    if (!isSection && !isList && !isOrigin) return;
    const target = location.href;
    const index = readSectionIndex(location.hash.slice(sectionHashPrefix.length));
    // History traversal can restore the previous scroll after the event fires.
    routeFrame = requestAnimationFrame(() => {
      if (location.href !== target) return;
      if (isSection && hasSection(scope, index)) {
        openCostSection(index, 'instant');
      } else if (isOrigin && !isSection) {
        restoreQuoteOrigin(origin);
      } else {
        systemList.open = true;
        syncContextVisibility();
        systemListSummary.focus({ preventScroll: true });
        systemList.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
  }

  function renderBreakdown(quote, reset) {
    const open = reset ? [] : Array.from(breakdown.querySelectorAll('details[open]'), detail => detail.dataset.section);
    breakdown.innerHTML = quote.sections.map((section, index) => {
      const cost = section.amounts[tier];
      const includedItems = section.items.filter(item => item.quantities[tier] === '+' || item.quantities[tier] > 0);
      const table = includedItems.map(item => {
        const quantity = item.quantities[tier];
        const display = quantity === '+' ? 'Так' : quantity;
        return `<tr><th scope="row">${escape(item.name)}</th><td>${escape(display)}</td></tr>`;
      }).join('');
      const cable = section.cabling[tier];
      const total = sectionTotal(section, tier);
      const figure = total != null ? money(total) : cost > 0 ? money(cost) : includedItems.length ? 'Ціну окремо не наведено' : 'Не включено';
      const figureLabel = total != null
        ? scope === 'electric' ? `Система ${money(cost)}<br>Кабелювання ${money(cable)}` : 'Із кабелюванням'
        : cost > 0 ? 'Система' : '';
      const emptyLabel = cost > 0 ? 'Окремого переліку обладнання в деталізації PDF немає.' : 'У цьому пакеті функції розділу не передбачено.';
      const amounts = total == null ? '' : `
        <dl class="estimate-section-amounts">
          <div><dt>Система</dt><dd>${money(cost)}</dd></div>
          <div><dt>Кабелювання</dt><dd>${money(cable)}</dd></div>
          <div class="estimate-section-combined"><dt>Разом за розділ</dt><dd>${money(total)}</dd></div>
        </dl>`;
      const video = section.video ? `<a class="category-video" href="${escape(section.video)}" target="_blank" rel="noopener">Відео про систему</a>` : '';
      const cabinet = section.title === 'Електропостачання' ? '<a class="category-video" href="#cabinet-3d">Оглянути щит у 3D</a>' : '';
      return `
        <details class="category" name="estimate-system" id="${sectionIdPrefix}${index}" data-section="${index}"${open.includes(String(index)) ? ' open' : ''}>
          <summary><span>${escape(section.title)}</span><span class="estimate-category-figure">
            <strong>${figure}</strong>
            ${figureLabel ? `<small>${figureLabel}</small>` : ''}
          </span></summary>
          ${amounts}
          ${total == null && cable != null ? `<p class="category-copy">Кабелювання розділу ${money(cable)}</p>` : ''}
          ${cost > 0 && cable == null ? '<p class="category-copy">Окремої суми за кабелювання в PDF немає.</p>' : ''}
          ${section.note ? `<p class="category-copy">${escape(section.note)}</p>` : ''}
          ${includedItems.length ? `<table aria-label="${escape(section.title)}">
            <thead><tr><th scope="col">Функція</th><th scope="col">У пакеті</th></tr></thead>
            <tbody>${table}</tbody>
          </table>` : `<p class="category-copy">${emptyLabel}</p>`}
          ${cabinet || video ? `<div class="category-links">${cabinet}${video}</div>` : ''}
        </details>`;
    }).join('');

    const note = quote.priceNotes?.[tier];
    scopeNote.hidden = !note;
    scopeNote.textContent = note ?? '';
  }

  function replaceQuoteAnchor(fragment) {
    const url = selectionURL();
    url.hash = fragment;
    history.replaceState(history.state, '', url);
  }

  systemListSummary.addEventListener('click', event => {
    if (!isPlainClick(event) || !systemList.open) return;
    const hash = location.hash;
    if (hash.startsWith(sectionHashPrefix) || hash === '#estimate-numbers' || hash === '#estimate-details') replaceQuoteAnchor('estimate');
  });

  breakdown.addEventListener('click', event => {
    if (!isPlainClick(event)) return;
    const label = event.target.closest(sectionSummarySelector);
    if (label) {
      const detail = label.parentElement;
      if (!detail.open) {
        event.preventDefault();
        navigateToSection(scope, Number(detail.dataset.section), label);
      } else if (location.hash === `#${detail.id}`) {
        replaceQuoteAnchor('estimate-numbers');
      }
      return;
    }
  });

  function update(reset = false, reflectURL = true) {
    const quote = data[scope];
    estimate.dataset.selectedScope = scope;
    estimate.dataset.selectedTier = tier;
    updateContext(quote);
    for (const button of selectors) button.setAttribute('aria-pressed', String(button.dataset.scope === scope));
    tierButtons.forEach((button, index) => {
      const total = totalAt(quote, index);
      button.setAttribute('aria-pressed', String(index === tier));
      button.lastElementChild.textContent = total == null ? 'Ціна уточнюється' : money(total);
      button.classList.toggle('tier-unconfirmed', total == null);
    });
    renderSummary(quote);
    renderBreakdown(quote, reset);
    syncContextVisibility();
    if (!pair.hidden) renderPair(true);
    shareSerial += 1;
    shareNotice.textContent = '';
    shareFallback.hidden = true;
    if (reflectURL) updateSelectionURL(reset);
    window.dispatchEvent(new CustomEvent('gravity:quotechange', { detail: { scope, tier } }));
    document.querySelectorAll(quoteLinkSelector).forEach(syncQuoteLink);
  }

  const entryLinks = document.querySelectorAll('[data-quote-entry]');
  estimateHeading.tabIndex = -1;
  for (const link of entryLinks) {
    const key = link.dataset.quoteEntry;
    const quote = data[key];
    const url = selectionURL(true, key, 0);
    link.href = url.href;
    link.querySelector('strong').textContent = money(quote.amounts[0] + quote.cabling[0]);
    link.addEventListener('click', event => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      if (url.href !== location.href) history.pushState(history.state, '', url);
      scope = key;
      tier = 0;
      update(true, false);
      estimateHeading.focus({ preventScroll: true });
      estimate.scrollIntoView({ block: 'start' });
    });
  }
  const heroQuote = document.querySelector('.hero-quote');
  if (heroQuote) heroQuote.hidden = false;
  document.addEventListener('click', event => {
    if (!isPlainClick(event)) return;
    const link = event.target.closest(quoteLinkSelector);
    if (!link) return;
    const key = link.dataset.quoteJump;
    const index = readSectionIndex(link.dataset.quoteSection);
    if (!hasSection(key, index)) return;
    event.preventDefault();
    navigateToSection(key, index, link);
  });

  for (const button of selectors) {
    button.addEventListener('click', () => {
      const changed = button.dataset.scope !== scope;
      scope = button.dataset.scope;
      update(changed);
    });
  }
  const quoteLinks = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target.matches(quoteLinkSelector)) syncQuoteLink(record.target);
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(quoteLinkSelector)) syncQuoteLink(node);
        node.querySelectorAll(quoteLinkSelector).forEach(syncQuoteLink);
      }
    }
  });
  quoteLinks.observe(document.body, {
    subtree: true,
    childList: true,
    attributeFilter: ['data-quote-jump', 'data-quote-section'],
  });
  window.addEventListener('popstate', restoreQuoteLocation);
  window.addEventListener('hashchange', restoreQuoteLocation);
  update(false, false);
  restoreQuoteLocation();
  const quoteHash = location.hash;
  if ((quoteHash.startsWith(sectionHashPrefix) || quoteHash === '#estimate-numbers' || quoteHash === '#estimate-details') && document.readyState !== 'complete') {
    const initialAddress = location.href;
    const pending = new AbortController();
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.addEventListener(type, () => pending.abort(), { passive: true, signal: pending.signal });
    }
    window.addEventListener('load', async () => {
      // The browser's initial fragment navigation can reset focus while the page loads.
      await document.fonts?.ready;
      if (!pending.signal.aborted && initialAddress === location.href) restoreQuoteLocation();
      pending.abort();
    }, { once: true });
  }
})();

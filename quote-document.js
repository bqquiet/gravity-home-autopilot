(() => {
  const data = window.QUOTE_DATA;
  const estimate = document.querySelector('#estimate');
  const actions = estimate?.querySelector('[data-estimate-save-actions]');
  if (!data || !actions || typeof window.HTMLDialogElement?.prototype.showModal !== 'function') return;

  const sources = {
    smart: { file: 'pdf/rozumnyi-dim.pdf', label: 'Оригінальний кошторис розумного дому' },
    electric: { file: 'pdf/elektropostachannia-bezpeka.pdf#page=9', label: 'Зведення в оригінальному PDF (стор. 9)' },
  };
  const format = new Intl.NumberFormat('uk-UA');
  const money = amount => amount == null ? '—' : `${format.format(amount)}\u00a0€`;
  const escape = value => String(value).replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[char]);
  const quantity = count => count === '+' ? 'Так' : format.format(count);

  const action = document.createElement('button');
  action.className = 'button button-secondary quote-document-action';
  action.type = 'button';
  action.textContent = 'Друкований кошторис';
  action.dataset.quoteDocumentOpen = '';
  action.setAttribute('aria-haspopup', 'dialog');
  action.setAttribute('aria-controls', 'quote-document-dialog');
  actions.append(action);

  const dialog = document.createElement('dialog');
  dialog.id = 'quote-document-dialog';
  dialog.className = 'quote-document-dialog';
  dialog.setAttribute('aria-labelledby', 'quote-document-dialog-title');
  dialog.innerHTML = `
    <div class="quote-document-bar">
      <h2 id="quote-document-dialog-title">Друкований кошторис</h2>
      <div class="quote-document-buttons">
        <button class="button button-primary" type="button" data-quote-print>Друкувати / PDF</button>
        <form method="dialog"><button class="button button-secondary" type="submit" autofocus>Закрити</button></form>
      </div>
    </div>
    <div class="quote-document-preview" tabindex="0" role="region" aria-label="Попередній перегляд документа"></div>`;
  const preview = dialog.querySelector('.quote-document-preview');
  const printSheet = document.createElement('div');
  printSheet.className = 'quote-document-print';
  document.body.append(dialog, printSheet);
  let previousTitle = null;
  let previousFocus = null;

  function renderPrices(quote, tier, scope) {
    const systems = quote.amounts[tier];
    const cable = quote.cabling[tier];
    const total = systems != null && cable != null ? money(systems + cable) : 'Потребує уточнення';
    return `<dl class="quote-paper-prices">
        <div><dt>${scope === 'electric' ? 'Системи за зведенням PDF' : 'Системи'}</dt><dd>${money(systems)}</dd></div>
        <div><dt>Кабелювання</dt><dd>${money(cable)}</dd></div>
        <div class="quote-paper-total"><dt>Разом за пакетом</dt><dd>${total}</dd></div>
      </dl>`;
  }

  function renderSummary(sections) {
    return `<section class="quote-paper-summary">
      <h2>Вартість за розділами</h2>
      <table class="quote-paper-table">
        <thead><tr><th scope="col">Розділ</th><th scope="col">Системи</th><th scope="col">Кабелювання</th></tr></thead>
        <tbody>${sections.map(section => `<tr>
          <th scope="row">${escape(section.title)}</th>
          <td>${money(section.system)}</td><td>${money(section.cable)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </section>`;
  }

  function renderItems(sections) {
    const groups = sections.filter(section => section.items.length > 0);
    const tables = groups.map(section => `<section class="quote-paper-function-group">
      <h3>${escape(section.title)}</h3>
      <table class="quote-paper-table quote-paper-quantity">
        <thead><tr><th scope="col">Функція або обладнання</th><th scope="col">У пакеті</th></tr></thead>
        <tbody>${section.items.map(item => `<tr><th scope="row">${escape(item.name)}</th><td>${quantity(item.count)}</td></tr>`).join('')}</tbody>
      </table>
      ${section.note ? `<p class="quote-paper-note">${escape(section.note)}</p>` : ''}
    </section>`).join('');
    return `<section class="quote-paper-functions"><h2>Що входить у пакет</h2>${tables || '<p>Перелік функцій уточнюється.</p>'}</section>`;
  }

  function renderSources(scope, tier) {
    const source = sources[scope];
    const packageURL = new URL(location.href);
    packageURL.search = '';
    packageURL.searchParams.set('scope', scope);
    packageURL.searchParams.set('tier', String(tier));
    // Chromium writes same-document anchors as PDF destinations rather than web links.
    if (packageURL.search === location.search) packageURL.searchParams.set('from', 'print');
    packageURL.hash = 'estimate';
    const sourceURL = new URL(source.file, document.baseURI);
    const contacts = document.querySelector('.footer-contacts');
    const phone = contacts?.querySelector('a[href^="tel:"]');
    const website = contacts?.querySelector('a[href^="https:"]');
    const contactLinks = [phone, website].filter(Boolean).map(link =>
      `<a href="${escape(link.href)}">${escape(link.textContent.trim())}</a>`,
    ).join('');
    return `<footer class="quote-paper-footer">
      <div><h2>Джерело й конфігурація</h2>
        <p><a href="${escape(sourceURL.href)}">${escape(source.label)}</a></p>
        <p><a href="${escape(packageURL.href)}">Відкрити цей пакет на сайті</a></p>
      </div>
      ${contactLinks ? `<div><h2>Відділ продажу Gravity</h2><div class="quote-paper-contacts">${contactLinks}</div></div>` : ''}
    </footer>`;
  }

  function buildDocument(scope, tier) {
    const quote = data[scope];
    const sections = quote.sections.map(section => ({
      title: section.title,
      system: section.amounts[tier],
      cable: section.cabling[tier],
      items: section.items.map(item => ({ name: item.name, count: item.quantities[tier] })).filter(item => item.count === '+' || item.count > 0),
      note: section.note,
    })).filter(section => section.system > 0 || section.cable != null || section.items.length);
    const note = quote.priceNotes?.[tier];
    const article = document.createElement('article');
    article.className = 'quote-paper';
    article.innerHTML = `
      <header class="quote-paper-head">
        <img src="assets/gravity-logo.png" width="521" height="128" alt="Gravity">
        <p>Попередній кошторис</p>
      </header>
      <div class="quote-paper-lead">
        <h1>${escape(quote.title)}</h1>
        <p>${escape(data.tiers[tier])} пакет для однокімнатної квартири</p>
        ${renderPrices(quote, tier, scope)}
      </div>
      ${renderSummary(sections)}
      ${note ? `<p class="quote-paper-price-note">${escape(note)}</p>` : ''}
      ${renderItems(sections)}
      ${renderSources(scope, tier)}`;
    return article;
  }

  function finishPreview() {
    if (previousTitle == null) return;
    document.documentElement.classList.remove('quote-document-open');
    document.title = previousTitle;
    printSheet.replaceChildren();
    previousFocus?.focus({ preventScroll: true });
    previousTitle = null;
    previousFocus = null;
  }

  action.addEventListener('click', () => {
    const { selectedScope: scope, selectedTier } = estimate.dataset;
    const tier = Number(selectedTier);
    if (!Object.hasOwn(sources, scope) || !Number.isInteger(tier) || !data.tiers[tier] || dialog.open) return;
    finishPreview();
    const sheet = buildDocument(scope, tier);
    preview.replaceChildren(sheet);
    printSheet.replaceChildren(sheet.cloneNode(true));
    previousFocus = document.activeElement;
    previousTitle = document.title;
    document.title = `Gravity - ${data[scope].title} - ${data.tiers[tier]} пакет`;
    document.documentElement.classList.add('quote-document-open');
    dialog.showModal();
    preview.scrollTop = 0;
  });
  dialog.querySelector('[data-quote-print]').addEventListener('click', () => window.print());
  dialog.addEventListener('close', () => {
    // A queued close event can arrive after the user has already reopened the dialog.
    if (!dialog.open) finishPreview();
  });
})();

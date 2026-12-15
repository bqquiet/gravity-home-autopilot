(() => {
  const section = document.getElementById('scenarios');
  const toolbar = section?.querySelector('.scenario-toolbar');
  const play = toolbar?.querySelector('.scenario-play');
  const dialog = document.createElement('dialog');
  if (!play || typeof dialog.showModal !== 'function') return;

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'scenario-theater-launch';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', 'scenario-theater');
  launcher.innerHTML = '<span class="scenario-theater-icon" aria-hidden="true"></span>На весь екран';
  play.after(launcher);
  toolbar.classList.add('scenario-has-theater');

  const placeholder = document.createElement('div');
  placeholder.hidden = true;
  placeholder.setAttribute('aria-hidden', 'true');
  section.before(placeholder);

  dialog.id = 'scenario-theater';
  dialog.className = 'scenario-theater';
  dialog.setAttribute('aria-labelledby', 'scenario-theater-title');
  dialog.innerHTML = `
    <div class="scenario-theater-header">
      <h2 id="scenario-theater-title">Демонстрація на плані</h2>
      <button type="button" class="scenario-theater-close" autofocus>
        <span aria-hidden="true">×</span>Закрити
      </button>
    </div>
    <div class="scenario-theater-body"></div>`;
  document.body.append(dialog);

  const stage = dialog.querySelector('.scenario-theater-body');
  const close = dialog.querySelector('.scenario-theater-close');
  const root = document.documentElement;
  let page;

  function moveSection(parent, before = null) {
    if (typeof parent.moveBefore === 'function') {
      parent.moveBefore(section, before);
    } else {
      parent.insertBefore(section, before);
    }
  }

  function restorePage(returnFocus) {
    if (!page) return;
    const previous = page;
    page = undefined;
    section.dispatchEvent(new Event('gravity:scenario-pause'));
    if (section.parentElement === stage) {
      moveSection(placeholder.parentElement, placeholder.nextSibling);
    }
    placeholder.hidden = true;
    root.classList.remove('scenario-theater-active');

    if (!returnFocus || location.href !== previous.url) return;
    window.scrollTo({ top: previous.top, left: previous.left, behavior: 'instant' });
    launcher.focus({ preventScroll: true });
    const { top, bottom, left, right } = launcher.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight || left < 0 || right > window.innerWidth) {
      launcher.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }

  function closeTheater(returnFocus = true) {
    if (!dialog.open) return;
    dialog.close();
    restorePage(returnFocus);
  }

  launcher.addEventListener('click', () => {
    if (dialog.open) return;
    page = { top: window.scrollY, left: window.scrollX, url: location.href };
    placeholder.style.height = `${section.getBoundingClientRect().height}px`;
    placeholder.hidden = false;
    root.classList.add('scenario-theater-active');
    dialog.showModal();
    moveSection(stage);
    stage.scrollTop = 0;
    close.focus({ preventScroll: true });
  });

  close.addEventListener('click', () => closeTheater());
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTheater();
  });
  dialog.addEventListener('gravity:scenario-theater-navigate', event => {
    event.preventDefault();
    closeTheater(false);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    const focused = document.activeElement;
    restorePage(focused === document.body || focused === launcher || dialog.contains(focused));
  });
  function handleNavigation() {
    if (page && location.href !== page.url) closeTheater(false);
  }
  window.addEventListener('hashchange', handleNavigation);
  window.addEventListener('popstate', handleNavigation);
})();

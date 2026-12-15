(() => {
  const launchers = document.querySelectorAll('[data-apartment-film]');
  const dialog = document.createElement('dialog');
  if (!launchers.length || typeof dialog.showModal !== 'function') return;

  dialog.className = 'apartment-film';
  dialog.id = 'apartment-film';
  dialog.setAttribute('aria-labelledby', 'apartment-film-title');
  dialog.innerHTML = `
    <div class="apartment-film-bar">
      <h2 id="apartment-film-title">Короткий 3D-огляд квартири</h2>
      <button class="button apartment-film-close" type="button" autofocus>Закрити</button>
    </div>
    <video controls playsinline preload="none"
      aria-label="Відеоогляд 3D-моделі квартири" aria-describedby="apartment-film-description"></video>
    <p id="apartment-film-description">Камера показує квартиру в розрізі й наближає вітальню, спальню та ванну. У кімнатах змінюється світло й рухаються штори. У ванній видно сигнал від датчика до крана.</p>
    <p class="apartment-film-error" role="status" hidden>Відео не завантажилося. Модель і сценарії можна відкрити на цій сторінці.</p>`;
  document.body.append(dialog);

  const film = dialog.querySelector('video');
  const error = dialog.querySelector('.apartment-film-error');
  let opener;
  for (const button of launchers) {
    button.hidden = false;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', dialog.id);
    button.addEventListener('click', () => {
      if (dialog.open) return;
      opener = button;
      if (!film.getAttribute('src')) {
        film.poster = 'assets/apartment-reel-poster.webp';
        film.src = 'assets/apartment-reel.mp4';
      }
      error.hidden = true;
      document.documentElement.classList.add('apartment-film-active');
      dialog.showModal();
      film.play().catch(() => {});
    });
  }
  film.addEventListener('error', () => { error.hidden = false; });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    film.pause();
    document.documentElement.classList.remove('apartment-film-active');
    opener?.focus({ preventScroll: true });
  });
})();

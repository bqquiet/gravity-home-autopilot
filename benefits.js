(() => {
  const mount = document.getElementById('project-benefits');
  if (!mount) return;

  const demos = {
    wall: {
      label: 'Органи керування на стіні',
      states: {
        separate: ['Окремі прилади', 'Світло, клімат і штори мають власні кнопки та регулятори.'],
        integrated: ['Панель сценаріїв', 'Часто вживані команди можна зібрати на одній панелі.'],
      },
    },
    climate: {
      label: 'Сценарій клімату',
      states: {
        sun: ['Сонце', 'Штори прикриваються, щоб квартира менше нагрівалася.'],
        air: ['Провітрювання', 'Датчик відкриття вікна може призупинити опалення в кімнаті.'],
      },
    },
    light: {
      label: 'Час доби',
      states: {
        day: ['День', 'Яскраве світло для роботи й повсякденних справ.'],
        evening: ['Вечір', 'М’яке тепле світло створює спокійнішу атмосферу.'],
        night: ['Ніч', 'Приглушене світло може вмикатися за датчиком руху.'],
      },
    },
  };
  const controls = demo => `
    <div class="benefit-options" role="group" aria-label="${demo.label}">
      ${Object.entries(demo.states).map(([key, [label]], index) =>
        `<button type="button" data-benefit-choice="${key}" aria-pressed="${index === 0}">${label}</button>`).join('')}
    </div>`;
  mount.innerHTML = `
    <section class="project-benefits" id="benefits" aria-labelledby="benefits-title">
      <h2 id="benefits-title">Переваги розумного дому</h2>
      <div class="benefits-layout">
        <article class="benefit-panel benefit-wall" data-benefit-demo="wall" data-state="separate">
          <div class="benefit-copy">
            <h3>Чисті стіни без ряду вимикачів</h3>
            ${controls(demos.wall)}
          </div>
          <div class="wall-comparison" aria-hidden="true">
            <span class="wall-merge-light"></span>
            <div class="wall-plates wall-plates-separate">
              <span class="wall-plate"><i></i><i></i><i></i><i></i></span>
              <span class="wall-plate wall-plate-thermostat"><i>22°</i></span>
              <span class="wall-plate wall-plate-blinds"><i></i><i></i></span>
            </div>
            <div class="wall-plates wall-plates-integrated">
              <span class="wall-plate wall-plate-scenes"><i></i><i></i></span>
            </div>
          </div>
          <p class="benefit-status" role="status">${demos.wall.states.separate[1]}</p>
        </article>
        <article class="benefit-panel benefit-climate" data-benefit-demo="climate" data-state="sun">
          <h3>Клімат і штори працюють разом</h3>
          ${controls(demos.climate)}
          <div class="benefit-mini-scene climate-scene" aria-hidden="true">
            <span class="climate-sun"></span>
            <span class="climate-beam"></span>
            <span class="climate-window"><i class="climate-sash"></i><i class="climate-shade"></i></span>
            <span class="climate-breeze"><i></i><i></i><i></i></span>
          </div>
          <p class="benefit-status" role="status">${demos.climate.states.sun[1]}</p>
        </article>
        <article class="benefit-panel benefit-light" data-benefit-demo="light" data-state="day">
          <h3>Світло для різного часу доби</h3>
          ${controls(demos.light)}
          <div class="benefit-mini-scene lighting-scene" aria-hidden="true">
            <span class="lighting-window"><i></i></span>
            <span class="lighting-pool"></span>
            <span class="lighting-seat"><i></i></span>
            <span class="lighting-table"></span>
            <span class="lighting-lamp"></span>
            <span class="lighting-rug"></span>
          </div>
          <p class="benefit-status" role="status">${demos.light.states.day[1]}</p>
        </article>
      </div>
    </section>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const panel of mount.querySelectorAll('[data-benefit-demo]')) {
    const demo = demos[panel.dataset.benefitDemo];
    const buttons = [...panel.querySelectorAll('[data-benefit-choice]')];
    const status = panel.querySelector('.benefit-status');
    let feedback;

    for (const button of buttons) {
      button.addEventListener('click', () => {
        const choice = button.dataset.benefitChoice;
        if (panel.dataset.state === choice) return;
        panel.dataset.interacted = 'true';
        panel.dataset.state = choice;
        status.textContent = demo.states[choice][1];
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        feedback?.cancel();
        if (!reducedMotion.matches && status.animate) {
          feedback = status.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(0)' }], { duration: 220, easing: 'ease-out' });
        }
      });
    }
  }
})();

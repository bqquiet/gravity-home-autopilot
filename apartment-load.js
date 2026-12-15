const section = document.querySelector('#visualization');
const preview = section.querySelector('[data-apartment-fallback]');
const host = section.querySelector('[data-apartment-mount]');
const status = section.querySelector('[data-apartment-status]');
const planFallback = section.querySelector('[data-apartment-plan-fallback]');
let state = 'preview';
let focusAfterLoad;

function focusApartment(target, requested) {
  if (!requested) return;
  requestAnimationFrame(() => {
    if (location.hash === '#visualization') target.focus({ preventScroll: true });
  });
}

async function openApartment(focus) {
  if (state === 'ready' || state === 'unavailable') {
    focusApartment(state === 'ready' ? section.querySelector('h2') : planFallback, focus);
    return;
  }
  if (focus) focusAfterLoad = focus;
  if (state === 'loading') return;
  state = 'loading';
  section.dataset.apartmentState = state;
  section.setAttribute('aria-busy', 'true');
  status.textContent = 'Завантажуємо 3D-модель квартири…';
  try {
    const { mountApartmentViewer } = await import('./apartment-viewer.js?v=24');
    // Size the canvas before its first frame, even if it loads while the preview is visible.
    host.hidden = false;
    await mountApartmentViewer(section);
    preview.hidden = true;
    state = 'ready';
    focusApartment(section.querySelector('h2'), focusAfterLoad);
  } catch {
    host.hidden = true;
    host.replaceChildren();
    state = 'unavailable';
    planFallback.hidden = false;
    status.textContent = 'Цей браузер не зміг відкрити 3D-модель.';
    focusApartment(planFallback, focusAfterLoad);
  } finally {
    focusAfterLoad = undefined;
    section.dataset.apartmentState = state;
    section.removeAttribute('aria-busy');
  }
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[data-open-apartment]');
  if (!link) return;
  const { openApartmentRoom: room, openApartmentStory: story } = link.dataset;
  if (story) {
    section.dataset.apartmentStory = story;
    delete section.dataset.apartmentRoom;
  } else if (room) {
    section.dataset.apartmentRoom = room;
    delete section.dataset.apartmentStory;
  }
  openApartment(Boolean(room || story));
});
if (location.hash === '#visualization') {
  const linked = new URLSearchParams(location.search);
  for (const [key, parameter] of [['apartmentRoom', 'room3d'], ['apartmentStory', 'story3d'], ['apartmentPeriod', 'light3d']]) {
    if (linked.has(parameter)) section.dataset[key] = linked.get(parameter);
  }
  openApartment();
} else if ('IntersectionObserver' in window) {
  async function observeApartment() {
    // Let the page paint and settle on any initial fragment before preloading 3D.
    await document.fonts?.ready;
    requestAnimationFrame(() => {
      if (state !== 'preview') return;
      const prepare = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .25) return;
        prepare.disconnect();
        openApartment();
      }, { threshold: .25 });
      prepare.observe(preview);
    });
  }
  if (document.readyState === 'complete') observeApartment();
  else window.addEventListener('load', observeApartment, { once: true });
} else {
  openApartment();
}

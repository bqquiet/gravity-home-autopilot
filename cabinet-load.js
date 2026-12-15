const section = document.querySelector('#cabinet-3d');
const preview = section.querySelector('[data-cabinet-preview]');
const host = section.querySelector('[data-cabinet-mount]');
const status = section.querySelector('[data-cabinet-status]');

async function openCabinet() {
  if (section.dataset.cabinetState) return;
  section.dataset.cabinetState = 'loading';
  section.setAttribute('aria-busy', 'true');
  status.textContent = 'Завантажуємо 3D-модель електрощита…';
  try {
    const { mountCabinet } = await import('./cabinet-viewer.js?v=23');
    host.hidden = false;
    mountCabinet(host);
    preview.hidden = true;
    section.dataset.cabinetState = 'ready';
  } catch {
    host.replaceChildren();
    host.hidden = true;
    section.dataset.cabinetState = 'unavailable';
    status.textContent = '3D-перегляд недоступний у цьому браузері. Склад обладнання є в прорахунку.';
  } finally {
    section.removeAttribute('aria-busy');
  }
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (event.target.closest('a[data-open-cabinet], a[href="#cabinet-3d"]')) openCabinet();
});

if (location.hash === '#cabinet-3d' || !('IntersectionObserver' in window)) {
  openCabinet();
} else {
  async function observeCabinet() {
    await document.fonts?.ready;
    requestAnimationFrame(() => {
      if (section.dataset.cabinetState) return;
      const prepare = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .25) return;
        prepare.disconnect();
        openCabinet();
      }, { threshold: .25 });
      prepare.observe(preview);
    });
  }
  if (document.readyState === 'complete') observeCabinet();
  else window.addEventListener('load', observeCabinet, { once: true });
}

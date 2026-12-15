(() => {
  const callbackForm = document.querySelector('.callback-form');
  if (!callbackForm) return;

  const callbackStatus = callbackForm.querySelector('.callback-status');
  const phoneInput = callbackForm.elements.phone;
  const nameInput = callbackForm.elements.name;
  for (const field of [phoneInput, nameInput]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }

  callbackForm.addEventListener('submit', event => {
    event.preventDefault();

    const data = new FormData(callbackForm);
    const name = data.get('name').trim();
    const phone = data.get('phone').trim();
    if (!/\p{L}/u.test(name)) {
      nameInput.setCustomValidity('Вкажіть ваше ім’я.');
      nameInput.reportValidity();
      return;
    }
    if (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))) {
      phoneInput.setCustomValidity('Введіть номер телефону, наприклад +380 67 123 45 67.');
      phoneInput.reportValidity();
      return;
    }

    callbackForm.reset();
    callbackStatus.dataset.state = 'saved';
    callbackStatus.textContent = 'Дані пройшли перевірку. У демоверсії вони залишаються в браузері.';
  });

  callbackForm.hidden = false;
})();

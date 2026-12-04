(function () {
  'use strict';

  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.passwordToggle);
      if (!input) return;

      const shouldShow = input.type === 'password';
      input.type = shouldShow ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(shouldShow));
      button.setAttribute('aria-label', shouldShow ? 'Hide password' : 'Show password');
      button.innerHTML = `<i class="bi ${shouldShow ? 'bi-eye-slash' : 'bi-eye'}" aria-hidden="true"></i>`;
    });
  });
})();

/*
 * #3545814 demonstration: reveal the labels that are visually hidden, and keep
 * the simulated filter form from navigating. No announcement, no network.
 */
(() => {
  'use strict';

  for (const form of document.querySelectorAll('form.filters')) {
    form.addEventListener('submit', (event) => event.preventDefault());
  }

  const toggle = document.getElementById('reveal-labels');
  const form = document.querySelector('form.filters');
  if (toggle && form) {
    toggle.addEventListener('change', () => {
      form.classList.toggle('reveal-labels', toggle.checked);
    });
  }
})();

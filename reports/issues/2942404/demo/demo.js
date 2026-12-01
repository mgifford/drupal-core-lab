/*
 * Demonstration JavaScript for #2942404.
 *
 * 1. A simplified model of the proposed Drupal.Message landmark lifecycle.
 *    It is not the merge request's code: see interactive.html.
 * 2. A separately labelled future-enhancement example that announces that
 *    system messages are available, only after a button press.
 *
 * Nothing here runs on page load except attaching listeners. No message, no
 * landmark and no announcement exists until the visitor acts.
 */
(() => {
  'use strict';

  const LABELS = {
    status: 'Status message',
    warning: 'Warning message',
    error: 'Error message',
  };

  const TEXTS = {
    status: 'Your changes have been saved.',
    warning: 'Cron has not run recently. Some maintenance tasks may be delayed.',
    error: 'The username field is required.',
  };

  // Core treats warnings like errors: assertive alert. Status stays polite.
  const LIVE_ROLE = {
    status: 'status',
    warning: 'alert',
    error: 'alert',
  };

  const area = document.getElementById('message-area');
  const state = document.getElementById('lifecycle-state');

  if (area && state) {
    const messages = new Map();
    let nextId = 1;
    let landmark = null;

    const updateState = () => {
      const count = messages.size;
      if (count === 0) {
        state.textContent =
          'No messages. No \u201cSystem messages\u201d landmark.';
        return;
      }
      state.textContent = `${count} message${count === 1 ? '' : 's'} inside one \u201cSystem messages\u201d landmark.`;
    };

    // The region is created empty and then filled in the same task, so it is
    // never painted as an empty landmark. It carries no live role.
    const createLandmark = () => {
      landmark = document.createElement('div');
      landmark.setAttribute('role', 'region');
      landmark.setAttribute('aria-label', 'System messages');
      landmark.setAttribute('data-demo-landmark', '');
      area.appendChild(landmark);
      return landmark;
    };

    const removeLandmark = () => {
      if (landmark) {
        landmark.remove();
        landmark = null;
      }
    };

    const addMessage = (type) => {
      const region = landmark || createLandmark();
      const id = String(nextId);
      nextId += 1;

      const message = document.createElement('div');
      message.className = `messages messages--${type}`;
      message.setAttribute('role', LIVE_ROLE[type]);
      message.setAttribute('aria-label', LABELS[type]);
      message.setAttribute('data-demo-id', id);

      const heading = document.createElement('h2');
      heading.className = 'visually-hidden';
      heading.textContent = LABELS[type];

      // The visible type label is a demonstration aid; the name above already
      // conveys the type to assistive technology.
      const kind = document.createElement('p');
      kind.className = 'kind';
      kind.setAttribute('aria-hidden', 'true');
      kind.textContent = type;

      const text = document.createElement('p');
      text.className = 'text';
      text.textContent = TEXTS[type];

      message.append(heading, kind, text);
      region.appendChild(message);
      messages.set(id, message);
      updateState();
    };

    const removeLast = () => {
      const ids = [...messages.keys()];
      if (ids.length === 0) {
        return;
      }
      const id = ids[ids.length - 1];
      messages.get(id).remove();
      messages.delete(id);
      if (messages.size === 0) {
        removeLandmark();
      }
      updateState();
    };

    const clearMessages = () => {
      for (const message of messages.values()) {
        message.remove();
      }
      messages.clear();
      removeLandmark();
      updateState();
    };

    document.getElementById('add-status')?.addEventListener('click', () => {
      addMessage('status');
    });
    document.getElementById('add-warning')?.addEventListener('click', () => {
      addMessage('warning');
    });
    document.getElementById('add-error')?.addEventListener('click', () => {
      addMessage('error');
    });
    document.getElementById('remove-last')?.addEventListener('click', removeLast);
    document.getElementById('clear-all')?.addEventListener('click', clearMessages);
  }

  // Separately labelled experimental example. This is NOT part of MR !17968.
  const futureButton = document.getElementById('future-announce');
  const futureLive = document.getElementById('future-live');
  const futureVisible = document.getElementById('future-visible');

  if (futureButton && futureLive) {
    futureButton.addEventListener('click', () => {
      // Re-set the text so a second press can announce again.
      futureLive.textContent = '';
      window.setTimeout(() => {
        futureLive.textContent =
          'System messages are available. Use your screen reader\u2019s landmark navigation to find them.';
      }, 80);
      if (futureVisible) {
        futureVisible.hidden = false;
      }
    });
  }
})();

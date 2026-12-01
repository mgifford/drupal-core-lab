/*
 * Demonstration JavaScript for #2942404.
 *
 * 1. The lifecycle on one persistent [data-drupal-messages] container: the
 *    landmark attributes are added and removed, the container is not replaced.
 * 2. Server-rendered messages that keep their landmark while JavaScript
 *    messages are added and cleared.
 * 3. An author-named container that is not renamed.
 * 4. A separately labelled experiment that sends one polite notification, only
 *    after a button press. It is not part of MR !17968.
 *
 * Nothing here runs on page load except attaching listeners. No message and no
 * announcement exists until the visitor acts.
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

  const buildMessage = (type) => {
    const message = document.createElement('div');
    message.className = `messages messages--${type}`;
    message.setAttribute('role', LIVE_ROLE[type]);
    message.setAttribute('aria-label', LABELS[type]);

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
    return message;
  };

  // 1. Lifecycle on the persistent default container.
  const container = document.getElementById('message-container');
  const state = document.getElementById('lifecycle-state');

  if (container && state) {
    const messages = [];
    let owned = false;
    // A test hook: the same element must survive every add and remove.
    window.__demoContainer = container;

    const updateState = () => {
      if (messages.length === 0) {
        state.textContent =
          'No messages. The container has no landmark attributes.';
        return;
      }
      state.textContent = `${messages.length} message${messages.length === 1 ? '' : 's'}. The same container is a region named \u201cSystem messages\u201d.`;
    };

    const setLandmark = (on) => {
      if (on) {
        // Never overwrite an author role, name or labelled-by reference.
        if (
          !container.hasAttribute('role') &&
          !container.hasAttribute('aria-label') &&
          !container.hasAttribute('aria-labelledby')
        ) {
          container.setAttribute('role', 'region');
          container.setAttribute('aria-label', 'System messages');
          container.setAttribute('data-demo-owned', '');
          owned = true;
        }
        return;
      }
      if (!owned) {
        return;
      }
      // Remove only the values this page assigned.
      if (
        !container.hasAttribute('aria-labelledby') &&
        container.getAttribute('role') === 'region' &&
        container.getAttribute('aria-label') === 'System messages'
      ) {
        container.removeAttribute('role');
        container.removeAttribute('aria-label');
      }
      container.removeAttribute('data-demo-owned');
      owned = false;
    };

    const add = (type) => {
      const message = buildMessage(type);
      message.setAttribute('data-demo-id', String(messages.length + 1));
      container.append(message);
      messages.push(message);
      setLandmark(true);
      updateState();
    };

    const removeLast = () => {
      const message = messages.pop();
      if (!message) {
        return;
      }
      message.remove();
      if (messages.length === 0) {
        setLandmark(false);
      }
      updateState();
    };

    const clear = () => {
      for (const message of messages) {
        message.remove();
      }
      messages.length = 0;
      setLandmark(false);
      updateState();
    };

    document.getElementById('add-status')?.addEventListener('click', () => add('status'));
    document.getElementById('add-warning')?.addEventListener('click', () => add('warning'));
    document.getElementById('add-error')?.addEventListener('click', () => add('error'));
    document.getElementById('remove-last')?.addEventListener('click', removeLast);
    document.getElementById('clear-all')?.addEventListener('click', clear);
  }

  // 2. Server-rendered container: add and clear JavaScript messages only.
  const mixedWrapper = document.getElementById('mixed-js');
  const mixedState = document.getElementById('mixed-state');

  if (mixedWrapper && mixedState) {
    const jsMessages = [];

    const updateMixed = () => {
      mixedState.textContent = `2 server messages, ${jsMessages.length} JavaScript message${jsMessages.length === 1 ? '' : 's'}. Landmark: present, server-owned.`;
    };

    const add = (type) => {
      const message = buildMessage(type);
      mixedWrapper.append(message);
      jsMessages.push(message);
      updateMixed();
    };

    document.getElementById('mixed-add-status')?.addEventListener('click', () => add('status'));
    document.getElementById('mixed-add-warning')?.addEventListener('click', () => add('warning'));
    document.getElementById('mixed-remove')?.addEventListener('click', () => {
      const message = jsMessages.pop();
      if (message) {
        message.remove();
        updateMixed();
      }
    });
    document.getElementById('mixed-clear')?.addEventListener('click', () => {
      for (const message of jsMessages) {
        message.remove();
      }
      jsMessages.length = 0;
      updateMixed();
    });
  }

  // 3. Author-named container: leave the name and role alone.
  const customWrapper = document.getElementById('custom-js');
  const customState = document.getElementById('custom-state');

  if (customWrapper && customState) {
    const jsMessages = [];

    const updateCustom = () => {
      customState.textContent = `Landmark name: \u201cApplication notices\u201d (author-owned; unchanged). ${jsMessages.length} JavaScript message${jsMessages.length === 1 ? '' : 's'}.`;
    };

    document.getElementById('custom-add')?.addEventListener('click', () => {
      const message = buildMessage('status');
      customWrapper.append(message);
      jsMessages.push(message);
      updateCustom();
    });
    document.getElementById('custom-clear')?.addEventListener('click', () => {
      for (const message of jsMessages) {
        message.remove();
      }
      jsMessages.length = 0;
      updateCustom();
    });
  }

  // 4. Experimental notification. Not part of MR !17968; never on page load.
  const experimentButton = document.getElementById('experiment-announce');
  const experimentLive = document.getElementById('experiment-live');

  if (experimentButton && experimentLive) {
    experimentButton.addEventListener('click', () => {
      const visible = document.getElementById('experiment-visible');
      // Reset first so a second press can announce again.
      experimentLive.textContent = '';
      window.setTimeout(() => {
        experimentLive.textContent =
          'System messages are available. Use your screen reader\u2019s landmark navigation to find them.';
      }, 80);
      if (visible) {
        visible.hidden = false;
      }
    });
  }
})();

/*
 * #3155130 demonstration: the old and the proposed Edit summary disclosure.
 *
 * Before: the control is appended inside the Body label and replaced on every
 * activation, which loses focus. After: one persistent button outside the
 * labels, with aria-expanded and aria-controls.
 *
 * This is a simplified model of the contributed text_with_summary 2.0.x
 * behaviour, not Drupal's code.
 */
(() => {
  'use strict';

  const widget = document.querySelector('.widget');
  if (!widget) {
    return;
  }

  const mode = widget.dataset.mode;
  const summary = widget.querySelector('.summary-wrapper');
  const summaryLabel = widget.querySelector('.summary-label');
  const bodyLabel = widget.querySelector('.body-label');
  if (!summary || !summaryLabel || !bodyLabel) {
    return;
  }

  // Drupal.theme.textEditSummaryButton() renders this shape: a span with the
  // parentheses and a native button inside.
  const makeControl = (title) => {
    const span = document.createElement('span');
    span.className = 'field-edit-link';
    span.append(document.createTextNode(' ('));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'link-edit-summary';
    button.textContent = title;
    span.append(button, document.createTextNode(')'));
    return { span, button };
  };

  if (mode === 'before') {
    let expanded = false;
    const first = makeControl('Edit summary');
    bodyLabel.append(first.span);

    const wire = (control) => {
      control.button.addEventListener('click', () => {
        expanded = !expanded;
        summary.hidden = !expanded;
        // The old code moves the control and rewrites the button, which is
        // what loses focus. Removing the focused element makes that visible.
        const next = makeControl(expanded ? 'Hide summary' : 'Edit summary');
        control.span.remove();
        (expanded ? summaryLabel : bodyLabel).append(next.span);
        wire(next);
      });
    };
    wire(first);
    return;
  }

  if (mode === 'after') {
    const control = makeControl('Edit summary');
    const context = document.createElement('span');
    context.className = 'visually-hidden';
    context.textContent = ' for Body';
    control.button.append(context);
    control.button.setAttribute('aria-expanded', 'false');
    control.button.setAttribute('aria-controls', summary.id);
    summary.before(control.span);

    let expanded = false;
    control.button.addEventListener('click', () => {
      expanded = !expanded;
      summary.hidden = !expanded;
      control.button.setAttribute('aria-expanded', String(expanded));
      control.button.firstChild.nodeValue = expanded
        ? 'Hide summary'
        : 'Edit summary';
    });
  }
})();

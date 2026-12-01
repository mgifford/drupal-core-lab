<?php

namespace Drupal\table_scope_fixture\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;

/**
 * Tableselect and tabledrag fixture tables for #3566687.
 */
class TableScopeFixtureForm extends FormBase {

  /**
   * {@inheritdoc}
   */
  public function getFormId() {
    return 'table_scope_fixture_form';
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state) {
    $form['#attributes']['id'] = 'table-scope-fixture-form';

    $form['tableselect_table'] = [
      '#type' => 'tableselect',
      '#caption' => 'Tableselect with a selection column',
      '#attributes' => ['id' => 't-tableselect', 'data-case' => 'tableselect'],
      '#header' => [
        'task' => 'Task',
        'owner' => 'Owner',
      ],
      '#options' => [
        'row-a' => ['task' => 'Ship order', 'owner' => 'Ana'],
        'row-b' => ['task' => 'Invoice', 'owner' => 'Ben'],
      ],
      '#js_select' => TRUE,
    ];

    $form['tabledrag_table'] = [
      '#type' => 'table',
      '#caption' => 'Tabledrag rows',
      '#attributes' => ['id' => 't-tabledrag', 'data-case' => 'tabledrag'],
      '#header' => ['Item', 'Weight'],
      '#tabledrag' => [
        [
          'action' => 'order',
          'relationship' => 'sibling',
          'group' => 'table-scope-fixture-weight',
        ],
      ],
    ];
    for ($i = 0; $i < 2; $i++) {
      $key = 'row-' . $i;
      $form['tabledrag_table'][$key] = [
        '#attributes' => ['class' => ['draggable']],
        'item' => ['#plain_text' => 'Item ' . ($i + 1)],
        'weight' => [
          '#type' => 'textfield',
          '#size' => 4,
          '#default_value' => $i,
          '#attributes' => [
            'class' => ['table-scope-fixture-weight'],
            'aria-label' => 'Weight for Item ' . ($i + 1),
          ],
        ],
      ];
    }

    $form['actions']['submit'] = [
      '#type' => 'submit',
      '#value' => 'Save',
    ];
    return $form;
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state) {
    $this->messenger()->addStatus('Saved.');
  }

}

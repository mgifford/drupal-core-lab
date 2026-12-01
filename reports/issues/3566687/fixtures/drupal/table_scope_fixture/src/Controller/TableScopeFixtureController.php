<?php

namespace Drupal\table_scope_fixture\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Render\Markup;

/**
 * Renders fixture tables for #3566687.
 *
 * Test-support code. It builds its tables with the public table render element so
 * that the markup is produced by core, not by the fixture.
 */
class TableScopeFixtureController extends ControllerBase {

  /**
   * Builds the fixture page.
   *
   * @return array
   *   A render array.
   */
  public function build() {
    $build = [];
    $build['intro'] = ['#markup' => Markup::create('<p>Fixture for Drupal core issue #3566687 (automatic <code>th</code> scope). Tables are built with the
<code>#type =&gt; \'table\'</code> render element; the tableselect and tabledrag tables are a form.
Each table has a stable id and caption. Test-support only: this module is not part of the change under test.</p>')];
    $build['case_simple-columns'] = [
      '#type' => 'table',
      '#caption' => 'Simple column headers',
      '#attributes' => ['id' => 't-simple-columns', 'data-case' => 'simple-columns'],
      '#header' => [
        'Name',
        'Role',
        'Score',
      ],
      '#rows' => [
        [
          'Ana',
          'Editor',
          '92',
        ],
        [
          'Ben',
          'Viewer',
          '78',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_simple-row-headers'] = [
      '#type' => 'table',
      '#caption' => 'Simple row headers',
      '#attributes' => ['id' => 't-simple-row-headers', 'data-case' => 'simple-row-headers'],
      '#header' => [
        'Metric',
        'Q1',
        'Q2',
      ],
      '#rows' => [
        [
          ['data' => 'Revenue', 'header' => TRUE],
          '100',
          '120',
        ],
        [
          ['data' => 'Costs', 'header' => TRUE],
          '60',
          '70',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_both-headers'] = [
      '#type' => 'table',
      '#caption' => 'Both row and column headers',
      '#attributes' => ['id' => 't-both-headers', 'data-case' => 'both-headers'],
      '#header' => [
        'Region',
        'Q1',
        'Q2',
      ],
      '#rows' => [
        [
          ['data' => 'North', 'header' => TRUE],
          '10',
          '20',
        ],
        [
          ['data' => 'South', 'header' => TRUE],
          '30',
          '40',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_ambiguous-values'] = [
      '#type' => 'table',
      '#caption' => 'Ambiguous values that require header context',
      '#attributes' => ['id' => 't-ambiguous-values', 'data-case' => 'ambiguous-values'],
      '#header' => [
        'Measure',
        'Control',
        'Treatment',
      ],
      '#rows' => [
        [
          ['data' => 'Blood pressure', 'header' => TRUE],
          '120',
          '118',
        ],
        [
          ['data' => 'Heart rate', 'header' => TRUE],
          '72',
          '70',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_offset-row-header'] = [
      '#type' => 'table',
      '#caption' => 'Offset row header after a checkbox column',
      '#attributes' => ['id' => 't-offset-row-header', 'data-case' => 'offset-row-header'],
      '#header' => [
        '',
        'Task',
        'Owner',
      ],
      '#rows' => [
        [
          ['data' => Markup::create('<input type="checkbox" aria-label="Select Prepare report">')],
          ['data' => 'Prepare report', 'header' => TRUE],
          'Ana',
        ],
        [
          ['data' => Markup::create('<input type="checkbox" aria-label="Select Review report">')],
          ['data' => 'Review report', 'header' => TRUE],
          'Ben',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_mixed-header-data'] = [
      '#type' => 'table',
      '#caption' => 'Mixed header and data cells in one row',
      '#attributes' => ['id' => 't-mixed-header-data', 'data-case' => 'mixed-header-data'],
      '#header' => [
        'Item',
        'Result',
        'Notes',
      ],
      '#rows' => [
        [
          ['data' => 'Widget A', 'header' => TRUE],
          ['data' => 'Pass', 'header' => TRUE],
          'Checked twice',
        ],
        [
          ['data' => 'Widget B', 'header' => TRUE],
          'Fail',
          'Retest',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_all-header-row'] = [
      '#type' => 'table',
      '#caption' => 'All-header row used as a sub-heading inside tbody',
      '#attributes' => ['id' => 't-all-header-row', 'data-case' => 'all-header-row'],
      '#header' => [
        'Item',
        'Value',
      ],
      '#rows' => [
        [
          'Apples',
          '5',
        ],
        [
          ['data' => 'Fruit totals', 'header' => TRUE],
          ['data' => 'See below', 'header' => TRUE],
        ],
        [
          'Pears',
          '8',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_full-width-section'] = [
      '#type' => 'table',
      '#caption' => 'Full-width section heading inside tbody',
      '#attributes' => ['id' => 't-full-width-section', 'data-case' => 'full-width-section'],
      '#header' => [
        'Item',
        'Value',
      ],
      '#rows' => [
        [
          'Apples',
          '5',
        ],
        [
          ['data' => 'Fruit', 'header' => TRUE, 'colspan' => 2],
        ],
        [
          'Pears',
          '8',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_middle-header'] = [
      '#type' => 'table',
      '#caption' => 'Header cell in the middle of a data row',
      '#attributes' => ['id' => 't-middle-header', 'data-case' => 'middle-header'],
      '#header' => [
        'Item',
        'Status',
        'Notes',
      ],
      '#rows' => [
        [
          'Widget A',
          ['data' => 'Approved', 'header' => TRUE],
          'Checked',
        ],
        [
          'Widget B',
          'Rejected',
          'Retest',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_footer-totals'] = [
      '#type' => 'table',
      '#caption' => 'Footer totals',
      '#attributes' => ['id' => 't-footer-totals', 'data-case' => 'footer-totals'],
      '#header' => [
        'Description',
        'Amount',
      ],
      '#rows' => [
        [
          'Item 1',
          '10',
        ],
        [
          'Item 2',
          '20',
        ],
      ],
      '#footer' => [
        [
          ['data' => 'Total', 'header' => TRUE],
          '30',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_explicit-scope-preserved'] = [
      '#type' => 'table',
      '#caption' => 'Explicit rowgroup and colgroup scope',
      '#attributes' => ['id' => 't-explicit-scope-preserved', 'data-case' => 'explicit-scope-preserved'],
      '#header' => [
        ['data' => 'Region', 'scope' => 'colgroup', 'id' => 'rg-region'],
        'Q1',
        'Q2',
      ],
      '#rows' => [
        [
          ['data' => 'North', 'header' => TRUE, 'scope' => 'rowgroup'],
          '10',
          '20',
        ],
        [
          'South',
          '30',
          '40',
        ],
      ],

      '#colgroups' => [
        [
        'class' => 'fixture-colgroup-region',
        'data' => [['class' => 'fixture-col-region']],
      ],
        [
        'class' => 'fixture-colgroup-quarters',
        'data' => [['class' => 'fixture-col-q1'], ['class' => 'fixture-col-q2']],
      ],
      ],
      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_explicit-headers-id'] = [
      '#type' => 'table',
      '#caption' => 'Explicit headers and id associations',
      '#attributes' => ['id' => 't-explicit-headers-id', 'data-case' => 'explicit-headers-id'],
      '#header' => [
        ['data' => 'Name', 'id' => 'h-name'],
        ['data' => 'Age', 'id' => 'h-age'],
        ['data' => 'City', 'id' => 'h-city'],
      ],
      '#rows' => [
        [
          ['data' => 'Ana', 'header' => TRUE, 'id' => 'r-ana'],
          ['data' => '34', 'headers' => 'h-age r-ana'],
          ['data' => 'Lisbon', 'headers' => 'h-city r-ana'],
        ],
        [
          ['data' => 'Ben', 'header' => TRUE, 'id' => 'r-ben'],
          ['data' => '41', 'headers' => 'h-age r-ben'],
          ['data' => 'Porto', 'headers' => 'h-city r-ben'],
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_colspan-rowspan'] = [
      '#type' => 'table',
      '#caption' => 'Colspan and rowspan',
      '#attributes' => ['id' => 't-colspan-rowspan', 'data-case' => 'colspan-rowspan'],
      '#header' => [
        ['data' => 'Item', 'rowspan' => 1],
        ['data' => 'Scores', 'colspan' => 2],
        'Notes',
      ],
      '#rows' => [
        [
          ['data' => 'Group A', 'header' => TRUE, 'rowspan' => 2],
          '10',
          '20',
          'First',
        ],
        [
          '11',
          '21',
          'Second',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_empty-state'] = [
      '#type' => 'table',
      '#caption' => 'Empty table',
      '#attributes' => ['id' => 't-empty-state', 'data-case' => 'empty-state'],
      '#header' => [
        'Name',
        'Value',
      ],
      '#rows' => [],

      '#empty' => 'No records found.',
      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_sortable'] = [
      '#type' => 'table',
      '#caption' => 'Sortable columns',
      '#attributes' => ['id' => 't-sortable', 'data-case' => 'sortable'],
      '#header' => [
        ['data' => Markup::create('<a href="?order=name&amp;sort=asc">Name</a>'), 'field' => 'name', 'sort' => 'asc', 'class' => ['is-active']],
        ['data' => Markup::create('<a href="?order=score&amp;sort=desc">Score</a>'), 'field' => 'score'],
      ],
      '#rows' => [
        [
          'Ana',
          '92',
        ],
        [
          'Ben',
          '78',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['case_responsive'] = [
      '#type' => 'table',
      '#caption' => 'Responsive columns',
      '#attributes' => ['id' => 't-responsive', 'data-case' => 'responsive'],
      '#header' => [
        'Name',
        ['data' => 'Role', 'class' => ['priority-medium']],
        ['data' => 'Score', 'class' => ['priority-low']],
      ],
      '#rows' => [
        [
          'Ana',
          'Editor',
          '92',
        ],
        [
          'Ben',
          'Viewer',
          '78',
        ],
      ],

      '#responsive' => TRUE,
      '#sticky' => FALSE,
    ];

    $build['case_wrong-explicit-scope'] = [
      '#type' => 'table',
      '#caption' => 'Deliberately wrong explicit scope (negative control)',
      '#attributes' => ['id' => 't-wrong-explicit-scope', 'data-case' => 'wrong-explicit-scope'],
      '#header' => [
        ['data' => 'Quarter', 'scope' => 'row'],
        ['data' => 'Q1', 'scope' => 'col'],
        ['data' => 'Q2', 'scope' => 'col'],
      ],
      '#rows' => [
        [
          ['data' => 'Revenue', 'header' => TRUE, 'scope' => 'col'],
          '10',
          '20',
        ],
      ],

      '#responsive' => FALSE,
      '#sticky' => FALSE,
    ];

    $build['form'] = $this->formBuilder()->getForm('Drupal\table_scope_fixture\Form\TableScopeFixtureForm');
    return $build;
  }

}

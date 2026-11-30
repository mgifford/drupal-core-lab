<?php

declare(strict_types=1);

namespace Drupal\KernelTests\Core\Render\Element;

use Drupal\Component\Utility\Html;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Structural tests for automatic scope in the table render element.
 *
 * These tests read the rendered DOM instead of comparing serialized HTML, so
 * attribute order and unrelated markup changes do not break them. They encode
 * the automatic-scope boundary proposed for #3566687:
 * - every header cell in #header gets scope="col" unless it already has a
 *   scope;
 * - a header cell in #rows/#footer gets scope="row" only when it is the first
 *   cell of a row that also contains data cells;
 * - a row of only header cells, a full-width section heading and a header cell
 *   that is not at the start of its row get no automatic row scope;
 * - explicit scope, headers and id values are never replaced.
 *
 * On pristine core the column/first-cell assertions fail (nothing is added).
 * On MR !14474 as fetched, the last group of assertions fails (the MR adds
 * scope="row" to every body header cell).
 *
 * This is a local proposal, not part of the MR.
 */
#[Group('Theme')]
#[RunTestsInSeparateProcesses]
class TableScopeTest extends KernelTestBase {

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['system'];

  /**
   * Renders a table and returns an XPath handle on the result.
   */
  private function tableXpath(array $table): \DOMXPath {
    $html = $this->render($table);
    return new \DOMXPath(Html::load($html));
  }

  /**
   * Returns an attribute value for every node matching an XPath expression.
   */
  private function attrs(\DOMXPath $xpath, string $expression, string $attribute): array {
    $values = [];
    foreach ($xpath->query($expression) as $node) {
      $values[] = $node->getAttribute($attribute);
    }
    return $values;
  }

  /**
   * Tests that unscoped header cells in #header receive scope="col".
   */
  public function testColumnHeadersGetColumnScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Name', 'Age', ['data' => 'City', 'colspan' => 2]],
      '#rows' => [['Ana', '34', 'Lisbon', 'PT']],
    ]);
    $scopes = $this->attrs($xpath, '//table/thead/tr/th', 'scope');
    $this->assertSame(['col', 'col', 'col'], $scopes);
    $this->assertCount(0, $xpath->query('//table/tbody/tr/th[@scope]'));
  }

  /**
   * Tests that column scope keeps render-array attributes and class order.
   */
  public function testColumnScopePreservesAttributes(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => [
        ['data' => 'One', 'class' => ['custom-class'], 'data-fixture' => 'one'],
        ['data' => 'Two'],
      ],
      '#rows' => [['a', 'b']],
    ]);
    $node = $xpath->query('//table/thead/tr/th[1]')->item(0);
    $this->assertSame('col', $node->getAttribute('scope'));
    $this->assertSame('custom-class', $node->getAttribute('class'));
    $this->assertSame('one', $node->getAttribute('data-fixture'));
  }

  /**
   * Tests associative header keys.
   */
  public function testAssociativeHeaderKeysGetColumnScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['name' => 'Name', 'age' => 'Age'],
      '#rows' => [['name' => 'Ana', 'age' => '34']],
    ]);
    $this->assertSame(['col', 'col'], $this->attrs($xpath, '//table/thead/tr/th', 'scope'));
  }

  /**
   * Tests that every explicit scope value is preserved.
   */
  #[DataProvider('explicitScopeProvider')]
  public function testExplicitScopeIsPreserved(string $scope, string $where): void {
    if ($where === 'header') {
      $table = [
        '#type' => 'table',
        '#header' => [['data' => 'Explicit', 'scope' => $scope], 'Plain'],
        '#rows' => [['a', 'b']],
      ];
      $xpath = $this->tableXpath($table);
      $this->assertSame($scope, $xpath->query('//table/thead/tr/th[1]')->item(0)->getAttribute('scope'));
      $this->assertSame('col', $xpath->query('//table/thead/tr/th[2]')->item(0)->getAttribute('scope'));
      return;
    }
    $table = [
      '#type' => 'table',
      '#header' => ['Name', 'Value'],
      '#rows' => [[['data' => 'Explicit', 'header' => TRUE, 'scope' => $scope], 'v']],
    ];
    $xpath = $this->tableXpath($table);
    $this->assertSame($scope, $xpath->query('//table/tbody/tr/th[1]')->item(0)->getAttribute('scope'));
  }

  /**
   * Data provider for testExplicitScopeIsPreserved().
   */
  public static function explicitScopeProvider(): array {
    return [
      'header col' => ['col', 'header'],
      'header colgroup' => ['colgroup', 'header'],
      'header row' => ['row', 'header'],
      'header rowgroup' => ['rowgroup', 'header'],
      'body row' => ['row', 'body'],
      'body rowgroup' => ['rowgroup', 'body'],
      'body col' => ['col', 'body'],
      'body colgroup' => ['colgroup', 'body'],
    ];
  }

  /**
   * Tests that header => FALSE renders a td and never receives a scope.
   */
  public function testHeaderFalseCellIsNotScoped(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => [['data' => 'Header', 'header' => TRUE], ['data' => 'Not header', 'header' => FALSE]],
      '#rows' => [['a', 'b']],
    ]);
    $cells = $xpath->query('//table/thead/tr/*');
    $this->assertSame('th', $cells->item(0)->nodeName);
    $this->assertSame('td', $cells->item(1)->nodeName);
    $this->assertFalse($cells->item(1)->hasAttribute('scope'));
  }

  /**
   * Tests that ordinary data cells never receive a scope.
   */
  public function testDataCellsNeverGetScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Name', 'Value'],
      '#rows' => [['Ana', '1'], ['Ben', '2']],
      '#footer' => [['Total', '3']],
    ]);
    $this->assertCount(0, $xpath->query('//table//td[@scope]'));
  }

  /**
   * Tests that an empty table adds no body scope.
   */
  public function testEmptyTableHasNoBodyScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Name', 'Value'],
      '#rows' => [],
      '#empty' => 'No records found.',
    ]);
    $this->assertSame(['col', 'col'], $this->attrs($xpath, '//table/thead/tr/th', 'scope'));
    $this->assertCount(0, $xpath->query('//table/tbody//th'));
  }

  /**
   * Tests that a first-cell row header receives scope="row".
   */
  public function testFirstCellRowHeaderGetsRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Metric', 'Q1', 'Q2'],
      '#rows' => [[['data' => 'Revenue', 'header' => TRUE], '100', '120']],
    ]);
    $this->assertSame('row', $xpath->query('//table/tbody/tr/th[1]')->item(0)->getAttribute('scope'));
  }

  /**
   * Tests that a footer total header receives scope="row".
   */
  public function testFooterTotalGetsRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Description', 'Amount'],
      '#rows' => [['Item', '10']],
      '#footer' => [[['data' => 'Total', 'header' => TRUE], '10']],
    ]);
    $this->assertSame('row', $xpath->query('//table/tfoot/tr/th[1]')->item(0)->getAttribute('scope'));
  }

  /**
   * Tests that a row of only header cells receives no row scope.
   */
  public function testAllHeaderRowGetsNoRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Item', 'Value'],
      '#rows' => [
        ['Apples', '5'],
        [['data' => 'Fruit totals', 'header' => TRUE], ['data' => 'See below', 'header' => TRUE]],
        ['Pears', '8'],
      ],
    ]);
    $this->assertCount(0, $xpath->query('//table/tbody//th[@scope]'));
  }

  /**
   * Tests that a full-width section heading receives no row scope.
   */
  public function testFullWidthSectionHeadingGetsNoRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Item', 'Value'],
      '#rows' => [
        ['Apples', '5'],
        [['data' => 'Fruit', 'header' => TRUE, 'colspan' => 2]],
        ['Pears', '8'],
      ],
    ]);
    $this->assertCount(0, $xpath->query('//table/tbody//th[@scope]'));
  }

  /**
   * Tests that a header cell in the middle of a data row gets no row scope.
   */
  public function testMiddleHeaderCellGetsNoRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['Item', 'Status', 'Notes'],
      '#rows' => [['Widget A', ['data' => 'Approved', 'header' => TRUE], 'Checked']],
    ]);
    $this->assertCount(0, $xpath->query('//table/tbody//th[@scope]'));
  }

  /**
   * Tests that an offset row header (after a checkbox cell) gets no auto scope.
   */
  public function testOffsetRowHeaderGetsNoAutomaticRowScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => ['', 'Task', 'Owner'],
      '#rows' => [
        [['data' => 'select'], ['data' => 'Prepare report', 'header' => TRUE], 'Ana'],
      ],
    ]);
    $this->assertCount(0, $xpath->query('//table/tbody//th[@scope]'));
  }

  /**
   * Tests that explicit headers and id values survive the automatic rule.
   */
  public function testHeadersAndIdArePreserved(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => [
        ['data' => 'Name', 'id' => 'h-name'],
        ['data' => 'Age', 'id' => 'h-age'],
      ],
      '#rows' => [
        [['data' => 'Ana', 'header' => TRUE, 'id' => 'r-ana'], ['data' => '34', 'headers' => 'h-age r-ana'], ['data' => 'x', 'headers' => 'h-name']],
      ],
    ]);
    $this->assertSame('h-name', $xpath->query('//table/thead/tr/th[1]')->item(0)->getAttribute('id'));
    $this->assertSame('h-age r-ana', $xpath->query('//table/tbody/tr/td[1]')->item(0)->getAttribute('headers'));
    $this->assertSame('r-ana', $xpath->query('//table/tbody/tr/th[1]')->item(0)->getAttribute('id'));
  }

  /**
   * Tests that colspan, rowspan and responsive classes are unchanged.
   */
  public function testSpansAndResponsiveClassPreserved(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => [
        ['data' => 'Group', 'colspan' => 2],
        ['data' => 'Note', 'class' => ['priority-low']],
      ],
      '#rows' => [[['data' => 'A', 'header' => TRUE, 'rowspan' => 2], 'b', 'c'], ['d', 'e']],
      '#responsive' => TRUE,
    ]);
    $this->assertSame('2', $xpath->query('//table/thead/tr/th[1]')->item(0)->getAttribute('colspan'));
    $this->assertSame('2', $xpath->query('//table/tbody/tr[1]/th[1]')->item(0)->getAttribute('rowspan'));
    $this->assertGreaterThan(0, $xpath->query('//table/tbody//td[contains(@class, "priority-low")]')->length);
  }

  /**
   * Tests that sortable header output keeps the sort link and gets column scope.
   */
  public function testSortableHeaderKeepsSortLinkAndGetsColumnScope(): void {
    $xpath = $this->tableXpath([
      '#type' => 'table',
      '#header' => [
        ['data' => 'Name', 'field' => 'name', 'sort' => 'asc'],
        ['data' => 'Score', 'field' => 'score'],
      ],
      '#rows' => [['Ana', '1']],
    ]);
    $th = $xpath->query('//table/thead/tr/th[1]')->item(0);
    $this->assertSame('col', $th->getAttribute('scope'));
    $this->assertNotNull($xpath->query('//table/thead/tr/th[1]/a', $th)->item(0));
  }

}

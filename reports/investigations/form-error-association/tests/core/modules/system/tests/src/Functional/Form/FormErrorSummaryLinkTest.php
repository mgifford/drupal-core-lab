<?php

declare(strict_types=1);

namespace Drupal\Tests\system\Functional\Form;

use Drupal\field\Entity\FieldConfig;
use Drupal\field\Entity\FieldStorageConfig;
use Drupal\Tests\BrowserTestBase;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Shared regression contract for error-summary navigation.
 *
 * Every test asks the same question of a different element shape: does the
 * fragment of each Inline Form Errors summary link resolve to exactly one
 * element in the rendered page, and is that element (or does it contain) a
 * focusable control?
 *
 * Deliberately does not assert a particular ID string or suffix: the
 * requirement is correct association and navigation, not a naming scheme.
 *
 * IMPORTANT: this is a Functional test on server-rendered HTML. "The fragment
 * resolves to an element that is, or contains, a control" is a NECESSARY but
 * NOT SUFFICIENT condition for navigation. A browser run measured that a
 * fragment resolving to a plain container leaves focus on <body>. Confirm the
 * focus requirement with a FunctionalJavascript test or the Lab's
 * browser/capture.mjs; do not read a pass here as "the user reaches the
 * control".
 *
 * @see https://www.drupal.org/project/drupal/issues/3635418
 * @see https://www.drupal.org/project/drupal/issues/3557245
 * @see https://www.drupal.org/project/drupal/issues/3589057
 */
#[Group('form')]
#[RunTestsInSeparateProcesses]
class FormErrorSummaryLinkTest extends BrowserTestBase {

  /**
   * {@inheritdoc}
   */
  protected $defaultTheme = 'default_admin';

  /**
   * {@inheritdoc}
   */
  protected static $modules = [
    'form_test',
    'inline_form_errors',
    'node',
    'field',
    'text',
    'text_test',
    'file',
    'image',
  ];

  /**
   * Returns the elements with the given id.
   *
   * @return \Behat\Mink\Element\NodeElement[]
   *   The matching elements.
   */
  protected function byId(string $id): array {
    $escaped = str_replace('"', '\\"', $id);
    return $this->getSession()->getPage()->findAll('xpath', '//*[@id="' . $escaped . '"]');
  }

  /**
   * Asserts every summary link fragment resolves to one focusable target.
   *
   * @param string $scenario
   *   A label for the failure message.
   *
   * @return array
   *   The observed fragments, for the evidence record.
   */
  protected function assertSummaryLinksResolve(string $scenario): array {
    $page = $this->getSession()->getPage();
    $links = $page->findAll('css', '[data-drupal-messages] a[href^="#"]');
    $this->assertNotEmpty($links, "$scenario: the error summary contains at least one anchor link.");

    $fragments = [];
    $problems = [];
    foreach ($links as $link) {
      $fragment = ltrim((string) $link->getAttribute('href'), '#');
      $fragments[] = $fragment;
      if ($fragment === '') {
        $problems[] = 'a link has an empty fragment';
        continue;
      }
      $targets = $this->byId($fragment);
      if (count($targets) !== 1) {
        $problems[] = sprintf('fragment "%s" matches %d elements', $fragment, count($targets));
        continue;
      }
      $target = $targets[0];
      $is_control = in_array($target->getTagName(), ['input', 'textarea', 'select'], TRUE);
      $contains_control = $target->find('css', 'input, textarea, select') !== NULL;
      if (!$is_control && !$contains_control) {
        $problems[] = sprintf('fragment "%s" resolves to <%s>, which is neither a control nor contains one', $fragment, $target->getTagName());
      }
    }
    $this->assertSame([], $problems, sprintf("%s: every summary link fragment resolves to one usable target.\n%s", $scenario, implode("\n", $problems)));
    return $fragments;
  }

  /**
   * Creates a 'page' content type with one field and its form display.
   *
   * @param string $field_name
   *   The field name.
   * @param string $type
   *   The field type.
   * @param array $config
   *   Extra FieldConfig keys.
   * @param array $component
   *   The form display component.
   */
  protected function addField(string $field_name, string $type, array $config = [], array $component = []): void {
    FieldStorageConfig::create([
      'field_name' => $field_name,
      'entity_type' => 'node',
      'type' => $type,
      'cardinality' => $config['cardinality'] ?? 1,
    ])->save();
    unset($config['cardinality']);
    FieldConfig::create([
      'field_name' => $field_name,
      'entity_type' => 'node',
      'bundle' => 'page',
    ] + $config)->save();
    $this->container->get('entity_display.repository')
      ->getFormDisplay('node', 'page')
      ->setComponent($field_name, $component)
      ->save();
    $this->container->get('entity_field.manager')->clearCachedFieldDefinitions();
  }

  /**
   * Logs in a user who can create and edit page content.
   */
  protected function loginEditor(): void {
    $this->drupalLogin($this->drupalCreateUser([
      'create page content',
      'edit own page content',
      'access content',
    ]));
  }

  /**
   * Required textarea widget: the reported #3635418 shape.
   */
  public function testTextareaWidgetSummaryLink(): void {
    $this->drupalCreateContentType(['type' => 'page']);
    $field_name = 'field_lab_textarea';
    $this->addField($field_name, 'text_long', ['cardinality' => 2], [
      'type' => 'text_textarea',
      'settings' => ['display_summary' => TRUE],
    ]);
    $this->container->get('state')->set('field_test_constraint', $field_name);
    $this->container->get('entity_field.manager')->clearCachedFieldDefinitions();

    $this->loginEditor();
    $this->drupalGet('node/add/page');
    $this->submitForm([
      'title[0][value]' => 'A node',
      $field_name . '[0][value]' => 'same',
      $field_name . '[1][value]' => 'same',
    ], 'Save');
    $this->assertSession()->pageTextContains('already exists');
    $this->assertSummaryLinksResolve('textarea widget');
  }

  /**
   * Required textfield widget: the other #3635418 shape.
   */
  public function testTextfieldWidgetSummaryLink(): void {
    $this->drupalCreateContentType(['type' => 'page']);
    $field_name = 'field_lab_textfield';
    $this->addField($field_name, 'text', ['cardinality' => 2], [
      'type' => 'text_textfield',
    ]);
    $this->container->get('state')->set('field_test_constraint', $field_name);
    $this->container->get('entity_field.manager')->clearCachedFieldDefinitions();

    $this->loginEditor();
    $this->drupalGet('node/add/page');
    $this->submitForm([
      'title[0][value]' => 'A node',
      $field_name . '[0][value]' => 'same',
      $field_name . '[1][value]' => 'same',
    ], 'Save');
    $this->assertSession()->pageTextContains('already exists');
    $this->assertSummaryLinksResolve('textfield widget');
  }

  /**
   * Required image field: the reported #3557245 shape.
   */
  public function testImageWidgetSummaryLink(): void {
    $this->drupalCreateContentType(['type' => 'page']);
    $this->addField('field_lab_image', 'image', ['required' => TRUE], [
      'type' => 'image_image',
    ]);

    $this->loginEditor();
    $this->drupalGet('node/add/page');
    $this->submitForm(['title[0][value]' => 'A node'], 'Save');
    $this->assertSession()->pageTextContains('field is required');
    $this->assertSummaryLinksResolve('image widget');
  }

  /**
   * Required file field: the managed-file shape.
   */
  public function testFileWidgetSummaryLink(): void {
    $this->drupalCreateContentType(['type' => 'page']);
    $this->addField('field_lab_file', 'file', ['required' => TRUE], [
      'type' => 'file_generic',
    ]);

    $this->loginEditor();
    $this->drupalGet('node/add/page');
    $this->submitForm(['title[0][value]' => 'A node'], 'Save');
    $this->assertSession()->pageTextContains('field is required');
    $this->assertSummaryLinksResolve('file widget');
  }

  /**
   * A managed_file element outside a field: the '--upload' rendered control.
   */
  public function testManagedFileElementSummaryLink(): void {
    $this->drupalGet('/form-test/error-link/upload/leaf');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('field is required');
    $this->assertSummaryLinksResolve('managed_file element');
  }

  /**
   * #id and #attributes['id'] both set, and different.
   */
  public function testAttributeIdIsPreferred(): void {
    $this->drupalGet('/form-test/error-link/attr-id/leaf');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('field is required');
    $fragments = $this->assertSummaryLinksResolve('attribute id');
    $this->assertSame(['lab-rendered-id'], array_values(array_unique($fragments)), 'The summary link uses the rendered ID (#attributes[id]), not #id.');
  }

  /**
   * An error set on a nested container by name.
   */
  public function testSetErrorByNameNestedContainer(): void {
    $this->drupalGet('/form-test/error-link/paths/nested');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('This nested group has an error.');
    $this->assertSummaryLinksResolve('setErrorByName() on a nested container');
  }

  /**
   * An error set on the parent container by name.
   */
  public function testSetErrorByNameParentContainer(): void {
    $this->drupalGet('/form-test/error-link/paths/parent');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('This group has an error.');
    $this->assertSummaryLinksResolve('setErrorByName() on a parent container');
  }

  /**
   * An error set on a nested leaf by name.
   */
  public function testSetErrorByNameLeaf(): void {
    $this->drupalGet('/form-test/error-link/paths/leaf');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('This field has an error.');
    $this->assertSummaryLinksResolve('setErrorByName() on a leaf');
  }

  /**
   * A form with vertical tabs and #group finishes and renders its errors.
   */
  public function testGroupedFormCompletes(): void {
    $this->drupalGet('/form-test/error-link/group/leaf');
    $this->assertSession()->statusCodeEquals(200);
    $this->submitForm([], 'Submit');
    $this->assertSession()->pageTextContains('field is required');
    $this->assertSummaryLinksResolve('grouped form');
  }

}

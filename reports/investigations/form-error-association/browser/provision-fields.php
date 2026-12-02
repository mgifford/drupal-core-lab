<?php

/**
 * @file
 * Provisions a content type with the Field API widget shapes the Lab needs.
 *
 * Run inside the checkout, from the Drupal root:
 *   ddev exec "php provision-fields.php"
 *
 * Creates:
 * - a 'lab_page' content type;
 * - field_lab_text (text_long, cardinality 2) — with text_test's UniqueField
 *   constraint enabled through state, so two identical deltas fail validation
 *   on the widget item (the #3635418 shape);
 * - field_lab_image (image, required) — the #3557245 shape;
 * - field_lab_file (file, required) — the managed-file widget shape.
 *
 * Idempotent: re-running does not duplicate anything.
 */

use Drupal\Core\DrupalKernel;
use Drupal\field\Entity\FieldConfig;
use Drupal\field\Entity\FieldStorageConfig;
use Drupal\node\Entity\NodeType;
use Symfony\Component\HttpFoundation\Request;

$autoloader = require __DIR__ . '/vendor/autoload.php';
$request = Request::createFromGlobals();
$kernel = DrupalKernel::createFromRequest($request, $autoloader, 'prod');
$kernel->boot();
$kernel->preHandle($request);

$report = [];

if (!NodeType::load('lab_page')) {
  NodeType::create([
    'type' => 'lab_page',
    'name' => 'Lab page',
  ])->save();
  $report[] = 'created node type lab_page';
}

/**
 * Creates a field storage + instance + form display component if missing.
 */
function lab_field(string $name, string $type, int $cardinality, bool $required, string $widget, array $settings = []): void {
  if (!FieldStorageConfig::loadByName('node', $name)) {
    FieldStorageConfig::create([
      'field_name' => $name,
      'entity_type' => 'node',
      'type' => $type,
      'cardinality' => $cardinality,
    ])->save();
  }
  if (!FieldConfig::loadByName('node', 'lab_page', $name)) {
    FieldConfig::create([
      'field_name' => $name,
      'entity_type' => 'node',
      'bundle' => 'lab_page',
      'label' => $name,
      'required' => $required,
    ] + $settings)->save();
  }
  \Drupal::service('entity_display.repository')
    ->getFormDisplay('node', 'lab_page', 'default')
    ->setComponent($name, ['type' => $widget] + ($settings['widget'] ?? []))
    ->save();
}

lab_field('field_lab_text', 'text_long', 2, FALSE, 'text_textarea', ['widget' => ['settings' => ['display_summary' => FALSE, 'rows' => 3]]]);
lab_field('field_lab_image', 'image', 1, TRUE, 'image_image');
lab_field('field_lab_file', 'file', 1, TRUE, 'file_generic');

// Make the text field fail on duplicate values across deltas.
\Drupal::state()->set('field_test_constraint', 'field_lab_text');
\Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();

// A front-end-friendly default so the node form renders in the same theme the
// tests use; the theme is switched separately for the comparison.
$report[] = 'text_test constraint set to field_lab_text';
$report[] = 'form display components: ' . implode(', ', array_keys(
  \Drupal::service('entity_display.repository')->getFormDisplay('node', 'lab_page', 'default')->getComponents()
));

echo implode("\n", $report), "\n";

<?php

declare(strict_types=1);

namespace Drupal\Tests\system\Functional\Form;

use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Runs the #3083103 acceptance test with Inline Form Errors disabled.
 *
 * Standard does not install inline_form_errors; this is the default
 * configuration that any association mechanism must support.
 */
#[Group('form')]
#[RunTestsInSeparateProcesses]
class ErrorAssociationNoIfeTest extends ErrorAssociationTest {

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['form_test'];

}

<?php

declare(strict_types=1);

namespace Drupal\Tests\system\Functional\Form;

use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Runs the #3083103 acceptance test in Stark (the system templates).
 */
#[Group('form')]
#[RunTestsInSeparateProcesses]
class ErrorAssociationStarkTest extends ErrorAssociationTest {

  /**
   * {@inheritdoc}
   */
  protected $defaultTheme = 'stark';

}

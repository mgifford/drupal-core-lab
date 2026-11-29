<?php

declare(strict_types=1);

namespace Drupal\FunctionalJavascriptTests\Core\Form;

use Drupal\FunctionalJavascriptTests\WebDriverTestBase;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Tests that required radios preserve custom validity they do not own.
 *
 * Standalone copy for the lab's try-tests run. Upstream should add the same
 * method to JavascriptStatesTest instead.
 *
 * @see \Drupal\form_test\Form\JavascriptStatesForm
 */
#[Group('javascript')]
#[RunTestsInSeparateProcesses]
class JavascriptStatesForeignValidityTest extends WebDriverTestBase {

  /**
   * {@inheritdoc}
   */
  protected $defaultTheme = 'stark';

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['form_test'];

  /**
   * Enabling required must not replace or clear a foreign custom message.
   */
  public function testRequiredRadiosKeepsForeignCustomValidity(): void {
    $this->drupalGet('form-test/javascript-states-form');
    $page = $this->getSession()->getPage();
    $trigger = $page->findField('checkbox_trigger');
    $none = $this->assertSession()->elementExists('css', 'input[name="radios_required_when_checkbox_trigger_checked"][value="_none"]');
    $value1 = $this->assertSession()->elementExists('css', 'input[name="radios_required_when_checkbox_trigger_checked"][value="value1"]');
    $id = $value1->getAttribute('id');
    $this->getSession()->executeScript("document.getElementById('" . $id . "').setCustomValidity('Foreign constraint.');");
    // Select the empty option first, then make the group required: this is the
    // path where the radios handler currently replaces an existing message.
    $none->click();
    $trigger->check();
    $this->assertJsCondition("document.getElementById('" . $id . "').validationMessage === 'Foreign constraint.'");
    // Selecting a real option must not clear another script's constraint.
    $value1->click();
    $this->assertJsCondition("document.getElementById('" . $id . "').validationMessage === 'Foreign constraint.'");
    $this->assertFalse($this->getSession()->evaluateScript("document.getElementById('" . $id . "').validity.valid"));
  }

}

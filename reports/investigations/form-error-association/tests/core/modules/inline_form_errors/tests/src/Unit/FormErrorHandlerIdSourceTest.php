<?php

declare(strict_types=1);

namespace Drupal\Tests\inline_form_errors\Unit;

use Drupal\Core\Form\FormState;
use Drupal\Core\Messenger\MessengerInterface;
use Drupal\Core\Render\RendererInterface;
use Drupal\inline_form_errors\FormErrorHandler;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\AllowMockObjectsWithoutExpectations;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\MockObject\MockObject;

/**
 * Pins which identifier a summary link fragment is built from.
 *
 * Covers the identity edge cases MR !16520 introduced: a missing #id, an empty
 * string, integer zero and the string "0". A fragment that is NULL or empty
 * produces a link with no usable target, which is the defect.
 *
 * @see https://www.drupal.org/project/drupal/issues/3557245
 */
#[CoversClass(FormErrorHandler::class)]
#[Group('InlineFormErrors')]
#[AllowMockObjectsWithoutExpectations]
class FormErrorHandlerIdSourceTest extends UnitTestCase {

  /**
   * The form error handler under test.
   */
  protected FormErrorHandler $formErrorHandler;

  /**
   * The messenger.
   */
  protected MessengerInterface&MockObject $messenger;

  /**
   * The renderer.
   */
  protected RendererInterface&MockObject $renderer;

  /**
   * Fragments captured from the summary render array.
   *
   * @var array
   */
  protected array $fragments = [];

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->renderer = $this->createMock(RendererInterface::class);
    $this->messenger = $this->createMock(MessengerInterface::class);
    $this->formErrorHandler = new FormErrorHandler($this->getStringTranslationStub(), $this->renderer, $this->messenger);
    $this->fragments = [];
  }

  /**
   * Runs the handler over one element and captures its summary fragments.
   *
   * @param array $element
   *   The element properties, without #title, #parents and #array_parents.
   *
   * @return array
   *   The captured fragments, or an empty array when no summary was rendered.
   */
  protected function handle(array $element): array {
    $form = [
      '#parents' => [],
      '#form_id' => 'test_id_source_form',
      '#array_parents' => [],
    ];
    $form['test'] = [
      '#type' => 'textfield',
      '#title' => 'Test element',
      '#parents' => ['test'],
      '#array_parents' => ['test'],
    ] + $element;

    $captured = [];
    $this->renderer->method('renderInIsolation')
      ->willReturnCallback(function (array $render_array) use (&$captured): string {
        foreach ($render_array['#error_links'] ?? [] as $item) {
          $captured[] = $item['value']['#url']->getOption('fragment');
        }
        return '';
      });

    $form_state = new FormState();
    $form_state->setErrorByName('test', 'invalid');
    $this->formErrorHandler->handleFormErrors($form, $form_state);
    return $captured;
  }

  /**
   * No identifier at all must not produce a link with an empty fragment.
   */
  public function testNoIdentifierProducesNoSummaryLink(): void {
    $this->assertSame([], $this->handle([]), 'An element with no #id and no #attributes[id] gets no summary link.');
  }

  /**
   * An element whose identifiers are all empty strings gets no link.
   */
  public function testEmptyIdentifiersProduceNoSummaryLink(): void {
    $this->assertSame([], $this->handle(['#id' => '']), 'An empty #id gets no summary link.');
    $this->assertSame([], $this->handle(['#attributes' => ['id' => '']]), 'An empty #attributes[id] gets no summary link.');
    $this->assertSame([], $this->handle(['#id' => '', '#attributes' => ['id' => '']]), 'Both empty gets no summary link.');
  }

  /**
   * Integer zero and string zero, recorded separately.
   */
  public function testZeroIdentifiers(): void {
    $this->assertSame([], $this->handle(['#id' => 0]), 'Integer zero #id gets no summary link.');
    $this->assertSame([], $this->handle(['#attributes' => ['id' => 0]]), 'Integer zero #attributes[id] gets no summary link.');
    $this->assertSame(['0'], $this->handle(['#id' => '0']), 'String "0" is a non-empty IDREF and may be used as a fragment.');
    $this->assertSame(['0'], $this->handle(['#attributes' => ['id' => '0']]), 'String "0" attribute ID is used as a fragment.');
  }

  /**
   * #attributes['id'] wins when both are set.
   */
  public function testAttributeIdIsPreferred(): void {
    $this->assertSame(['edit-rendered'], $this->handle([
      '#id' => 'edit-fapi',
      '#attributes' => ['id' => 'edit-rendered'],
    ]), 'The rendered attribute ID is preferred over #id.');
  }

  /**
   * #id is the fallback when no attribute ID is set.
   */
  public function testIdIsTheFallback(): void {
    $this->assertSame(['edit-fapi'], $this->handle(['#id' => 'edit-fapi']), '#id is used when no attribute ID is set.');
  }

  /**
   * An attribute ID alone is used even when #id is absent.
   */
  public function testAttributeIdAloneIsUsed(): void {
    $this->assertSame(['edit-rendered'], $this->handle(['#attributes' => ['id' => 'edit-rendered']]), 'An attribute ID alone is used.');
  }

  /**
   * The truth table for the identifier guard, as a data provider.
   *
   * @return array
   *   Test cases keyed by a label.
   */
  public static function identifierGuardProvider(): array {
    return [
      'null' => [NULL, FALSE],
      'empty string' => ['', FALSE],
      'integer zero' => [0, FALSE],
      'string zero' => ['0', TRUE],
      'normal id' => ['edit-x', TRUE],
    ];
  }

  /**
   * Documents the intended guard outcome per identifier value.
   *
   * @param mixed $value
   *   The identifier value.
   * @param bool $expects_link
   *   Whether a summary link is expected.
   */
  #[DataProvider('identifierGuardProvider')]
  public function testIdentifierGuard(mixed $value, bool $expects_link): void {
    $fragments = $this->handle(['#id' => $value]);
    $this->assertSame($expects_link, $fragments !== [], sprintf('An #id of %s produces a link: %s.', var_export($value, TRUE), $expects_link ? 'yes' : 'no'));
  }

}

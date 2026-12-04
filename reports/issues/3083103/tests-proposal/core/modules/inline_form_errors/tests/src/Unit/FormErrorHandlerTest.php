<?php

declare(strict_types=1);

namespace Drupal\Tests\inline_form_errors\Unit;

use Drupal\Core\Form\FormState;
use Drupal\Core\Messenger\MessengerInterface;
use Drupal\Core\Render\Markup;
use Drupal\Core\Render\RendererInterface;
use Drupal\inline_form_errors\Hook\InlineFormErrorsThemeHooks;
use Drupal\inline_form_errors\FormErrorHandler;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\Group;

/**
 * Tests Drupal\inline_form_errors\FormErrorHandler.
 */
#[CoversClass(FormErrorHandler::class)]
#[Group('InlineFormErrors')]
class FormErrorHandlerTest extends UnitTestCase {

  /**
   * The form error handler.
   */
  protected FormErrorHandler $formErrorHandler;

  /**
   * The messenger.
   */
  protected MessengerInterface $messenger;

  /**
   * The renderer.
   */
  protected RendererInterface $renderer;

  /**
   * Messages captured from the messenger, in call order.
   *
   * @var array<int, array{method: string, message: mixed, type?: string}>
   */
  protected array $messages = [];

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->renderer = $this->createStub(RendererInterface::class);
    $this->messenger = $this->createStub(MessengerInterface::class);
    $this->messages = [];

    $this->messenger->method('addMessage')->willReturnCallback(function ($message, $type = 'status', $repeat = FALSE) {
      $this->messages[] = ['method' => 'addMessage', 'message' => $message, 'type' => $type];
      return $this->messenger;
    });
    $this->messenger->method('addError')->willReturnCallback(function ($message, $repeat = FALSE) {
      $this->messages[] = ['method' => 'addError', 'message' => $message];
      return $this->messenger;
    });

    $this->formErrorHandler = new FormErrorHandler($this->getStringTranslationStub(), $this->renderer, $this->messenger);
  }

  /**
   * Runs handleFormErrors() and returns the captured messages.
   *
   * @return array<int, array{method: string, message: mixed, type?: string}>
   *   The captured messages.
   */
  protected function handle(array &$form, FormState $form_state): array {
    $this->messages = [];
    $this->formErrorHandler->handleFormErrors($form, $form_state);
    return $this->messages;
  }

  /**
   * Builds a minimal form element with an ID.
   *
   * @param string $name
   *   The element name.
   * @param array $extra
   *   Extra element properties.
   *
   * @return array
   *   The element.
   */
  protected function element(string $name, array $extra = []): array {
    return $extra + [
      '#type' => 'textfield',
      '#title' => ucfirst($name),
      '#parents' => [$name],
      '#array_parents' => [$name],
      '#id' => 'edit-' . $name,
    ];
  }

  /**
   * Resolves IDs only from a valid element #id.
   */
  public function testErrorIdResolution(): void {
    $this->assertNull(FormErrorHandler::getErrorId([]));
    $this->assertNull(FormErrorHandler::getErrorId(['#id' => '']));
    $this->assertNull(FormErrorHandler::getErrorId(['#id' => 'bad id']));
    $this->assertSame('edit-name--error-message', FormErrorHandler::getErrorId(['#id' => 'edit-name']));
    $this->assertSame('author-chosen', FormErrorHandler::getErrorId([
      '#id' => 'edit-name',
      '#error_id' => 'author-chosen',
    ]));
  }

  /**
   * Associates an element's own error with aria-describedby.
   */
  public function testAssociationUsesDescribedbyAndPreservesHelp(): void {
    $form = ['#parents' => [], '#form_id' => 'test', '#disable_inline_form_errors' => TRUE];
    $form['name'] = $this->element('name', [
      '#attributes' => ['aria-describedby' => 'edit-name--description'],
    ]);
    $form['other'] = $this->element('other', [
      '#attributes' => ['aria-describedby' => 'author-help'],
    ]);
    $form['suppressed'] = $this->element('suppressed', ['#error_no_message' => TRUE]);
    $form['hidden'] = [
      '#type' => 'value',
      '#id' => 'edit-hidden',
      '#parents' => ['hidden'],
      '#array_parents' => ['hidden'],
    ];
    $form['table'] = [
      '#type' => 'table',
      '#id' => 'edit-table',
      '#parents' => ['table'],
      '#array_parents' => ['table'],
    ];

    $form_state = new FormState();
    foreach (['name', 'other', 'suppressed', 'hidden', 'table'] as $name) {
      $form_state->setErrorByName($name, 'Required.');
    }
    $messages = $this->handle($form, $form_state);

    $this->assertSame('edit-name--error-message edit-name--description', $form['name']['#attributes']['aria-describedby']);
    $this->assertSame('edit-other--error-message author-help', $form['other']['#attributes']['aria-describedby']);
    $this->assertArrayNotHasKey('aria-describedby', $form['suppressed']['#attributes'] ?? []);
    $this->assertArrayNotHasKey('#error_id', $form['suppressed']);
    $this->assertArrayNotHasKey('aria-describedby', $form['hidden']['#attributes'] ?? []);
    $this->assertArrayNotHasKey('aria-describedby', $form['table']['#attributes'] ?? []);
    foreach (['name', 'other', 'suppressed', 'hidden', 'table'] as $name) {
      $this->assertArrayNotHasKey('aria-errormessage', $form[$name]['#attributes'] ?? [], sprintf('%s must not get aria-errormessage.', $name));
    }

    $this->assertCount(5, $messages);
    $by_id = [];
    foreach ($messages as $message) {
      if ($message['message'] instanceof Markup) {
        preg_match('/id="([^"]+)"/', (string) $message['message'], $match);
        $by_id[$match[1] ?? ''] = (string) $message['message'];
      }
    }
    $this->assertArrayHasKey('edit-name--error-message', $by_id);
    $this->assertArrayHasKey('edit-other--error-message', $by_id);
    $this->assertArrayNotHasKey('edit-suppressed--error-message', $by_id);
  }

  /**
   * A grouping element does not inherit its children's errors.
   */
  public function testGroupingElementDoesNotInheritChildError(): void {
    $form = ['#parents' => [], '#form_id' => 'test', '#disable_inline_form_errors' => TRUE];
    $form['group'] = [
      '#type' => 'details',
      '#title' => 'Group',
      '#id' => 'edit-group',
      '#parents' => ['group'],
      '#array_parents' => ['group'],
    ];
    $form['group']['child'] = [
      '#type' => 'textfield',
      '#title' => 'Child',
      '#id' => 'edit-child',
      '#parents' => ['group', 'child'],
      '#array_parents' => ['group', 'child'],
    ];

    $form_state = new FormState();
    $form_state->setErrorByName('group][child', 'Required.');
    $this->handle($form, $form_state);

    $this->assertNotEmpty($form['group']['#children_errors']);
    $this->assertArrayNotHasKey('aria-describedby', $form['group']['#attributes'] ?? []);
    $this->assertArrayNotHasKey('#error_id', $form['group']);
    $this->assertSame('edit-child--error-message', $form['group']['child']['#attributes']['aria-describedby']);
  }

  /**
   * The #groups reference cycle does not cause unbounded recursion.
   */
  public function testGroupReferencesDoNotRecurse(): void {
    $groups = [];
    $form = ['#parents' => [], '#form_id' => 'test', '#disable_inline_form_errors' => TRUE];
    $form['group'] = [
      '#type' => 'details',
      '#title' => 'Group',
      '#id' => 'edit-group',
      '#parents' => ['group'],
      '#array_parents' => ['group'],
    ];
    // This is the structure RenderElementBase::processGroup() creates.
    $element = &$form['group'];
    $groups['group']['#group_exists'] = TRUE;
    $element['#groups'] = &$groups;
    $groups['my_group'][] = &$element;
    $element['child'] = [
      '#type' => 'textfield',
      '#title' => 'Child',
      '#id' => 'edit-child',
      '#parents' => ['group', 'child'],
      '#array_parents' => ['group', 'child'],
    ];
    unset($element);

    $form_state = new FormState();
    $form_state->setErrorByName('group][child', 'Required.');
    $start = microtime(TRUE);
    $this->handle($form, $form_state);
    $elapsed = microtime(TRUE) - $start;

    $this->assertLessThan(1.0, $elapsed, 'Walking the form did not follow #groups.');
    $this->assertSame('edit-child--error-message', $form['group']['child']['#attributes']['aria-describedby']);
    $this->assertArrayNotHasKey('aria-describedby', $form['group']['#attributes'] ?? []);
  }

  /**
   * Error message text and the ID are escaped in the messenger message.
   */
  public function testMessageIsEscaped(): void {
    $form = ['#parents' => [], '#form_id' => 'test', '#disable_inline_form_errors' => TRUE];
    $form['name'] = $this->element('name', ['#error_id' => 'x"y']);

    $form_state = new FormState();
    $form_state->setErrorByName('name', '<b>invalid</b>');
    $messages = $this->handle($form, $form_state);

    $this->assertCount(1, $messages);
    $this->assertInstanceOf(Markup::class, $messages[0]['message']);
    $this->assertStringContainsString('id="x&quot;y"', (string) $messages[0]['message']);
    $this->assertStringContainsString('&lt;b&gt;invalid&lt;/b&gt;', (string) $messages[0]['message']);
  }

  /**
   * Identical text on independent controls gets a distinct target each.
   */
  public function testDuplicateTextGetsDistinctTargets(): void {
    $form = ['#parents' => [], '#form_id' => 'test', '#disable_inline_form_errors' => TRUE];
    $form['first'] = $this->element('first');
    $form['second'] = $this->element('second');

    $form_state = new FormState();
    $form_state->setErrorByName('first', 'Required.');
    $form_state->setErrorByName('second', 'Required.');
    $messages = $this->handle($form, $form_state);

    $this->assertCount(2, $messages);
    $this->assertStringContainsString('edit-first--error-message', (string) $messages[0]['message']);
    $this->assertStringContainsString('edit-second--error-message', (string) $messages[1]['message']);
    $this->assertSame('edit-first--error-message', $form['first']['#error_id']);
    $this->assertSame('edit-second--error-message', $form['second']['#error_id']);
  }

  /**
   * The inline theme hook carries the ID with the rendered error content.
   */
  public function testInlineErrorContentCarriesId(): void {
    $element = $this->element('name');
    $element['#errors'] = 'Required.';
    $element['#error_id'] = 'edit-name--error-message';

    $variables = ['element' => $element];
    $hook = new InlineFormErrorsThemeHooks();
    $method = new \ReflectionMethod($hook, 'setErrors');
    $method->invokeArgs($hook, [&$variables]);

    $this->assertIsArray($variables['errors']);
    $this->assertSame('<span id="edit-name--error-message">', $variables['errors']['#prefix']);
    $this->assertSame('</span>', $variables['errors']['#suffix']);
    $this->assertSame('Required.', $variables['errors']['#markup']);
  }

}

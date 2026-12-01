<?php

/**
 * @file
 * Switches the site's default theme, for the Lab's theme comparison.
 *
 *   ddev exec "php set-theme.php stark"
 *
 * The admin theme is left unchanged; fixture routes and content forms render in
 * the default theme.
 */

use Drupal\Core\DrupalKernel;
use Symfony\Component\HttpFoundation\Request;

$autoloader = require __DIR__ . '/vendor/autoload.php';
$request = Request::createFromGlobals();
$kernel = DrupalKernel::createFromRequest($request, $autoloader, 'prod');
$kernel->boot();
$kernel->preHandle($request);

$theme = $argv[1] ?? 'default_admin';
\Drupal::configFactory()->getEditable('system.theme')->set('default', $theme)->save();
\Drupal::service('theme_handler')->refreshInfo();
echo "default theme: " . \Drupal::config('system.theme')->get('default') . "\n";

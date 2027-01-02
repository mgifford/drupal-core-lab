<?php

/**
 * @file
 * The small menu that tools/playwright/a11y-3593502.mjs expects. Run once, from
 * the Drupal root of a fresh Standard install with the merge request applied.
 */

use Drupal\menu_link_content\Entity\MenuLinkContent as M;
$a = require 'autoload.php';
$r=Symfony\Component\HttpFoundation\Request::create('/');
$k=Drupal\Core\DrupalKernel::createFromRequest($r,$a,'prod');$k->boot();$k->preHandle($r);
\Drupal::service('module_installer')->install(['menu_link_content','menu_ui_treegrid']);
echo \Drupal::config('system.theme')->get('admin'),' ',\Drupal::config('system.theme')->get('default'),"\n";
$mk=function($t,$p='',$w=0,$en=TRUE,$uri='internal:/node'){ $l=M::create(['title'=>$t,'link'=>['uri'=>$uri],'menu_name'=>'main','parent'=>$p,'weight'=>$w,'enabled'=>$en]);$l->save();return $l->getPluginId();};
$i=1;
foreach(['About us','Services','Publications','News','Contact'] as $t){$p=$mk($t,'',$i++,$t!=='News');
 if($t=='Services'||$t=='Publications'){foreach(['Alpha','Beta','Gamma'] as $c){$q=$mk("$t $c",$p);if($c=='Alpha')foreach(['One','Two'] as $d)$mk("$t $c $d",$q);}}}
for($j=1;$j<=30;$j++)$mk("Filler $j",'',100+$j);

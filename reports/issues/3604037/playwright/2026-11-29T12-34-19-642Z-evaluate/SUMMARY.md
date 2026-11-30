# #3604037 evaluation (3604037-review-fixes)

Run 2026-11-29T12:34:19.654Z. Before `baseline-3604037-review-fixes`, After `issue-3604037-review-fixes` (the registered After configuration). Browser chromium 159.0.8154.6, viewport 1000x900. Automated measurements are a DRAFT: they do not replace a person's look in each mode.

## Run identity

| | Value |
|---|---|
| Core | {"url":"https://git.drupalcode.org/project/drupal.git","commit":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833"} |
| Before patches | reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch |
| After patches | reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch<br>reports/issues/3604037/branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch |
| Commits | before `1196ce0d2e 2026-11-25`, after `1196ce0d2e 2026-11-25` |
| Patch hashes | {"before":[{"path":"reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch","sha256":"f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e"}],"after":[{"path":"reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch","sha256":"f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e"},{"path":"reports/issues/3604037/branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch","sha256":"232a78d7b7be91d7185d9bc0822cd123bdff111ee4acbf8824105bca72b232b1"}]} |
| Identity | {"pin":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833","recipe":{"name":"repro_3604037","current":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d","before":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d","after":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d"},"base":{"before":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833","after":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833"},"problems":[]} |

## Mode: light


**before-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**before-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"lch(40.7441 84.2851 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #1256e7 | #d9e7ff | 4.79:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**before-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**before-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**before-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**before-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**before-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**before-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**before-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**before-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**before-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**before-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**after-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**after-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"lch(40.7441 84.2851 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #1256e7 | #d9e7ff | 4.79:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**after-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**after-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**after-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**after-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(204, 61, 61)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| tab error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**after-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**after-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**after-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**after-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |


**after-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #d9e7ff | 3.91:1 | 3:1 | ✓ pass |


**after-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |

Images: `compare-light-details*.png`, `compare-light-tabs*.png` (`-hover` and `-focus` are the hover and keyboard-focus states)

## Mode: dark


**before-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**before-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"lch(88 80.6205 288.155 / 0.15)","summaryColor":"lch(88.9599 74.1724 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cbd5ff | #41434c | 6.8:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #41434c | 3.25:1 | 3:1 | ✓ pass |


**before-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**before-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**before-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**before-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**before-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**before-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #2a2a2d | 9.48:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**before-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**before-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |


**before-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #1b1b1d | 11.39:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |


**before-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #1b1b1d | 6.87:1 | 3:1 | ✓ pass |


**after-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**after-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"lch(88 80.6205 288.155 / 0.15)","summaryColor":"lch(88.9599 74.1724 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cbd5ff | #41434c | 6.8:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #41434c | 3.25:1 | 3:1 | ✓ pass |


**after-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**after-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**after-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**after-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(214, 122, 122)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| tab error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**after-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**after-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #2a2a2d | 9.48:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |


**after-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #2a2a2d | 4.72:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #2a2a2d | 4.72:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #2a2a2d | 5.72:1 | 3:1 | ✓ pass |


**after-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |


**after-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #1b1b1d | 11.39:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |


**after-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":false}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #1b1b1d | 6.87:1 | 3:1 | ✓ pass |

Images: `compare-dark-details*.png`, `compare-dark-tabs*.png` (`-hover` and `-focus` are the hover and keyboard-focus states)

## Mode: forced


**before-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0.15)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**before-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**before-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0.15)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**before-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**before-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #d9e7ff | 16.82:1 | 3:1 | ✓ pass |


**before-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |


**after-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0.15)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**after-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(0, 0, 159)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**after-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0.15)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(5, 0, 73, 0.8)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #050048 | #ffffff | 19.09:1 | 3:1 | ✓ pass |


**after-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(255, 255, 255, 0)","summaryColor":"rgb(0, 0, 159)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #00009f | #ffffff | 13.99:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |


**after-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"lch(44.287 91.6142 288.155 / 0.15)","summaryColor":"rgb(1, 94, 254)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #015efe | #d9e7ff | 4.17:1 | 4.5:1 | ✗ FAIL |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #d9e7ff | 16.82:1 | 3:1 | ✓ pass |


**after-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(204, 61, 61)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(0, 125, 250)","dir":"ltr","darkClass":false,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #cc3d3d | #ffffff | 4.88:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #cc3d3d | #ffffff | 4.88:1 | 3:1 | ✓ pass |
| error icon vs background | #000000 | #ffffff | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #007dfa | #ffffff | 3.95:1 | 3:1 | ✓ pass |

Images: `compare-forced-details*.png`, `compare-forced-tabs*.png` (`-hover` and `-focus` are the hover and keyboard-focus states)

## Mode: forced-dark


**before-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0.15)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**before-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator)(contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator)(contains error)","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**before-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**before-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**before-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #1b1b1d | 11.39:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #1b1b1d | 17.2:1 | 3:1 | ✓ pass |


**before-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #1b1b1d | 17.2:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #1b1b1d | 6.87:1 | 3:1 | ✓ pass |


**after-details**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-details-hover**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0.15)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-details-focus**: {"target":"edit-meta","dataChildErrorCount":"2","open":false,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**after-tabs**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-tabs-hover**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-tabs-focus**: {"target":"vertical-tab","matchedTitle":"Welcome (new user created by administrator) (contains error)","matchedIndex":0,"menuItemColor":"rgb(255, 255, 0)","barWidth":"6px","iconMask":"present","tabName":"Welcome (new user created by administrator) (contains error)","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| tab label (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| tab error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| tab error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**after-accordion**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-accordion-hover**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-accordion-focus**: {"target":"edit-path-0","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgba(26, 235, 255, 0.8)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| focus outline vs background | #1aebff | #000000 | 14.37:1 | 3:1 | ✓ pass |


**after-tabsnarrow**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(255, 255, 0)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #ffff00 | #000000 | 19.56:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #000000 | 21:1 | 3:1 | ✓ pass |


**after-tabsnarrow-hover**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"lch(88 80.6205 288.155)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #c4d1ff | #1b1b1d | 11.39:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #1b1b1d | 17.2:1 | 3:1 | ✓ pass |


**after-tabsnarrow-focus**: {"target":"edit-email-admin-created","dataChildErrorCount":"1","open":true,"summaryBackground":"rgba(0, 0, 0, 0)","summaryColor":"rgb(214, 122, 122)","iconMask":"present","barWidth":"6px","afterBorderLeft":"none","focusOutline":"solid 4px rgb(81, 168, 255)","dir":"ltr","darkClass":true,"forced":true}

| Check | Foreground | Background | Ratio | Needs | Result |
|---|---|---|---|---|---|
| summary text (error colour) on its background | #d67a7a | #1b1b1d | 5.67:1 | 4.5:1 | ✓ pass |
| left error bar vs background | #d67a7a | #1b1b1d | 5.67:1 | 3:1 | ✓ pass |
| error icon vs background | #ffffff | #1b1b1d | 17.2:1 | 3:1 | ✓ pass |
| focus outline vs background | #51a8ff | #1b1b1d | 6.87:1 | 3:1 | ✓ pass |

Images: `compare-forced-dark-details*.png`, `compare-forced-dark-tabs*.png` (`-hover` and `-focus` are the hover and keyboard-focus states)


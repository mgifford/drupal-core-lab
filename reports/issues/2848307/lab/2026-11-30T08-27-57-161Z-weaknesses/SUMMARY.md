# #2848307 weakness probe — before of `2848307-mr17981`

Generated 2026-11-30T08:28:00.711Z with Chromium 159.0.8154.6.

## child-own-error-same

- HTTP 200; table found: true
- table: id=edit-table, tabindex=none, aria-describedby=none, in form item: false
- describedby targets: none
- inline errors: "Select at least one row." (inside table); "Select at least one row." (inside table)
- aria-invalid controls: table[row1][name], table[row1][value]
- summary links: "Name in table" → #edit-table; "Name in table" → #edit-table-row1-name

## child-own-error-different

- HTTP 200; table found: true
- table: id=edit-table, tabindex=none, aria-describedby=none, in form item: false
- describedby targets: none
- inline errors: "Select at least one row." (inside table); "Select at least one row." (inside table)
- aria-invalid controls: table[row1][name], table[row1][value]
- summary links: "Name in table" → #edit-table; "Name in table" → #edit-table-row1-name

## nested-container

- HTTP 200; table found: true
- table: id=edit-table, tabindex=none, aria-describedby=none, in form item: false
- describedby targets: none
- inline errors: none
- aria-invalid controls: none
- summary links: none

## nested-container-tree

- HTTP 200; table found: true
- table: id=edit-wrapper-table, tabindex=none, aria-describedby=none, in form item: false
- describedby targets: none
- inline errors: none
- aria-invalid controls: none
- summary links: none


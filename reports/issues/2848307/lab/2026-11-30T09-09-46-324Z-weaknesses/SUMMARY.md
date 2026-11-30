# #2848307 weakness probe — after of `2848307-mr17981`

Generated 2026-11-30T09:09:51.793Z with Chromium 159.0.8154.6.

## child-own-error-same

- HTTP 200; table found: true
- table: id=edit-table, tabindex=-1, aria-describedby=edit-table--error, in form item: true
- describedby targets: edit-table--error×1
- inline errors: "Select at least one row."; "Select at least one row." (inside table)
- aria-invalid controls: table[row1][name]
- summary links: "Table with a group error and a child error" → #edit-table; "Name in table" → #edit-table-row1-name

## child-own-error-different

- HTTP 200; table found: true
- table: id=edit-table, tabindex=-1, aria-describedby=edit-table--error, in form item: true
- describedby targets: edit-table--error×1
- inline errors: "Select at least one row."; "This name is not allowed." (inside table)
- aria-invalid controls: table[row1][name]
- summary links: "Table with a group error and a child error" → #edit-table; "Name in table" → #edit-table-row1-name

## nested-container

- HTTP 200; table found: true
- table: id=edit-table, tabindex=-1, aria-describedby=edit-table--error, in form item: true
- describedby targets: edit-table--error×1
- inline errors: "No rows selected."
- aria-invalid controls: none
- summary links: "A table inside a container" → #edit-table

## nested-container-tree

- HTTP 200; table found: true
- table: id=edit-wrapper-table, tabindex=-1, aria-describedby=edit-wrapper-table--error, in form item: true
- describedby targets: edit-wrapper-table--error×1
- inline errors: "No rows selected."
- aria-invalid controls: none
- summary links: "A table inside a container" → #edit-wrapper-table


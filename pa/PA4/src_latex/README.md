# PA4 — Test Plan & Test Cases

Completed report for team T011, project US-Recovery. The source follows the
PA4 assignment template and PA2/PA3 requirements and design.

- Submission PDF: `../T011_PA4.pdf`.
- Build output: `main.pdf` (same content as the submission PDF).
- Editable content: `sections/`, included by `body.tex`.
- `../T011_PA4.docx` is the original assignment template, not the completed report.

Repository evidence was checked on 5 December 2026 against GitHub `main`
at `ff862244f41a02c620a8f78fbb24d657a6e976de`. See
`../../../docs/test/pa4-repository-evidence.json` for issue and PR evidence.
Contribution percentages are team-confirmed at 20% per member.
AI usage declarations include all five members.

The master list has 38 unique test IDs and 19 detailed specifications
(8 functional, 5 technical, 6 non-functional). FR-09 is conditional;
FR-10/FR-11 are outside mandatory scope. Actual results, executed test counts,
code coverage and defect outcomes belong to PA5.

Compile from this directory with XeLaTeX:

```sh
xelatex -interaction=nonstopmode -halt-on-error -no-shell-escape main.tex
xelatex -interaction=nonstopmode -halt-on-error -no-shell-escape main.tex
```

After a successful build, copy `main.pdf` to `../T011_PA4.pdf`.
Inspect the build log and PDF after editing; a second pass updates the generated
table of contents and table widths. Supporting document checks are recorded in
`../../../docs/test/pa4-document-checks.json`; these are report checks, not
application test results.

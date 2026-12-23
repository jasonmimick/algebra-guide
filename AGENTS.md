# algebra-guide

Interactive abstract algebra companion site, following the chapter order of
Dummit & Foote, *Abstract Algebra* (3rd ed.). Static HTML/CSS/JS, no build
step, no dependencies. Served by GitHub Pages from `main` at the repo root.

## Layout
- `index.html`, `NN-*.html`: one page per chapter group. The numeric prefix is the part
  (0x start, 1x groups, 2x rings, 3x modules, 4x fields, 5x/6x further,
  7x/8x use it, 90 the closing two-sentence summary page).
- `assets/site.js`: sidebar nav (`PARTS` list holds every page, its D&F ref
  and order; add new pages there) and the general widgets (structure tester,
  square/D4, prefix sums, Z12 generators, Z_n field table, category composer,
  chord, Burnside).
- `assets/groups.js`: finite-group library (Cayley tables as index arrays,
  subgroup enumeration with bitmasks, so groups of 24 elements at most) and widgets that use
  it (cayley, subgroups, classes, abelian, crt, euclid, gf, sylow, snf, galois).
  Registers them through `window.EXTRA_WIDGETS`.
- A widget is placed with `<div data-widget="name" data-...>`; see each
  `init*` function for its data attributes.

## Conventions
- Group products read "a then b" (left to right). D&F compose right to left;
  index.html explains this. The square's group is "D4" here, D8 in D&F.
- Content is original. Never copy D&F text or exercises.
- Plain, literal writing; no metaphors.
- Public repo: keep the owner's private product names out of the content.

## Commands
- Local: `python3 -m http.server 8765` then http://localhost:8765
- Deploy: `git push origin main` (Pages rebuilds automatically).
- Widget smoke test: render each page with jsdom and drive every control
  (script kept outside the repo; checks only for JS errors and empty widgets).

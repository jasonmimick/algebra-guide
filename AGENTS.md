# algebra-guide

"Algebra × CS": cliff notes on abstract algebra for programmers. Every page
starts from a programming problem (retries, sync, crypto, graph search) and
shows the algebra that settles it, with in-browser widgets. Static
HTML/CSS/JS, no build step, no dependencies. GitHub Pages serves `main` from
the repo root: https://jasonmimick.github.io/algebra-guide/

Version 2 (current) is CS-first. Version 1, the textbook-order edition that follows
Dummit & Foote, is tag `v1.0` and stays browsable as a frozen copy in `v1/`
(it has its own copy of the assets; don't edit it).

## Layout
- `*.html` at root: one page per topic. Order and sidebar groups live in
  `PARTS` in `assets/site.js`; add new pages there.
- Page shape: `.problem` box → explanation + widgets → `.cheat` box →
  `.tldr2` "In two sentences". The cheat sheet page repeats every summary;
  keep the two in sync when you edit one. Galois theory's two-sentence summary
  closes the cheat sheet (requested by the owner).
- `assets/site.js`: nav + general widgets (tester, square, prefix, generators,
  field, category, chord, burnside).
- `assets/groups.js`: finite-group library + group widgets (cayley,
  subgroups, classes, crt, euclid, gf, galois; also abelian/sylow/snf, which only v1 uses).
- `assets/cs.js`: retry simulator (`data-scenario` payments|status),
  replicas (CRDT counter), semiring path algebra.
- Widget placement: `<div data-widget="name" data-...>`.

## Conventions
- Plain, literal writing; no metaphors. Not a textbook: no chapter
  numbering, no book-following.
- Group products read "a then b".
- Public repo: keep the owner's private product names out of the content.

## Commands
- Local: `python3 -m http.server 8765`
- Deploy: `git push origin main`
- Smoke test: render each page with jsdom and drive every control
  (scratch script, not in the repo).

# algebra-guide

Abstract algebra explained for six audiences, one folder per edition. Static
HTML/CSS/JS, no build step, no dependencies. GitHub Pages serves `main` from
the repo root: https://jasonmimick.github.io/algebra-guide/

## Layout
- `index.html` (root): edition chooser. Uses `college/assets/style.css`.
- One folder per edition, each with its OWN copy of `assets/`, so changing one
  edition never breaks another:
  - `textbook/` v1, "Mathematician version" on the chooser (Dummit & Foote order; frozen)
  - `programmers/` v2 (CS-first cliff notes; frozen)
  - `college/` v3 (sophomore; nav hardcoded in its site.js)
  - `high-school/` v4, `middle-school/` v5, `older-adults/` v6: nav comes
    from `assets/parts.js` (`SITE_PARTS`, `SITE_BRAND`); extra widgets
    (caesar, weekday) in `assets/more.js`. older-adults has a larger-type
    block at the end of its style.css.
- `v1/`, `v2/`: redirect stubs to old URLs.
- Releases: tags v1.0–v6.0, one per edition.
- Widget placement: `<div data-widget="name" data-...>`; see `init*`
  functions in each edition's assets (`doubleclick` takes `data-plain="1"`
  to hide code).

## Conventions
- The owner wants each version kept, not replaced: new audience = new folder +
  new tag; link it from the root chooser.
- Page shape (v3+): story → widget → rule → where you'll meet it →
  "In two sentences". Each edition's summary page repeats every summary and
  ends with Galois theory in two sentences. Keep those in sync.
- Plain, literal writing; no metaphors. Public repo: keep the owner's private
  product names out.

## Commands
- Local: `python3 -m http.server 8765`
- Deploy: `git push origin main`
- Smoke test: jsdom script outside the repo renders every page and drives every
  control (load parts.js before site.js for v4+ editions).

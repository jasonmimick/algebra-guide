# algebra-guide

Abstract algebra explained for seven audiences, one folder per edition. Static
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
  - `first-proofs/` v7: high-school intro to proofs, one technique per page
    (counterexample, direct, uniqueness, rules, cancellation, pigeonhole,
    contradiction, induction, then Lagrange). Same parts.js pattern as v4+;
    its own widgets (claim, steps, pigeon, root2, odds) are in
    `assets/proofs.js`. Page shape: story → widget → claim → numbered proof
    with grey reasons → technique box → steps-ordering widget → meet → two
    sentences. `data-steps` lists the steps in the correct order, split by |.
- `v1/`, `v2/`: redirect stubs to old URLs.
- Releases: tags v1.0–v7.0, one per edition.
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
  control (load parts.js before site.js for v4+ editions). Inline the scripts
  into the page (runScripts "dangerously"); separate window.eval calls hide
  each file's top-level consts from the others and give false errors.
- Every edition's sidebar has a "← all editions" link to ../index.html.

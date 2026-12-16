# NxtIntern Labs: how to make a new prep material

Every built-in material uses one template, so a student who has done one lab already knows how the next one works.

- **Hero:** a navy header that blends into the lab's theme colour, with "how this lab works" and a strip of steps.
- **Article:** step cards on the left.
- **Machine:** on the right, on NxtIntern's dotted canvas, with a control panel under it. On phones the machine sits on top.
- **Built in:** missions, an interview drill, a cheat sheet and a finish card.

## Make one

1. Copy `labs/_template.html` to `labs/NN-topic.html` and fill it in. Files starting with `_` are not built.
2. Run `python3 materials-src/build.py NN-topic`. It writes `public/materials/<file>.txt`, a self-contained HTML page (saved as .txt because the live host breaks .html addresses) with no outside libraries, so it works inside the platform's sandboxed viewer.
3. Add the material to `DEMO_MATERIALS` in `src/lib/materials.ts`:
   - Set `accent` to the same colour as `theme`.
   - Record the built file's size. A test checks it.
   - Pin it to the listings it prepares for.
   - Choose skills and keywords that won't spill onto unrelated roles.

## Front matter

| Key | What it is |
|---|---|
| `file` | Output file name, without `.html` |
| `theme` | `teal`, `navy`, `coral` or `gold`. Match the card accent in the app and vary it between neighbouring labs. |
| `title`, `description` | Page title and one-line summary |
| `fig`, `figtitle`, `alt` | Label and title on the machine, and its description for screen readers. Put one word of `figtitle` in `<em>` for the theme colour. |
| `tag` | Chips in the hero, separated by `·`: round type, topic, minutes |
| `h1`, `lede` | Hero heading (one word in `<em>`) and a two-sentence promise |

## Writing for an average student

- **One idea per step.** Each step is a `section.ch` with a `data-step` name.
- **Open every step with a one-line summary:** `<p class="gist">`. Use everyday words; it should make sense before the student reads anything else.
- **Explain jargon where it first appears:** `<dfn data-tip="plain definition">term</dfn>`. The template turns it into a tooltip.
- **Give every step a Try it button:** `<div class="row"><button class="btn show" data-do="name">Verb phrase</button></div>`. The machine should visibly change when it's pressed.
- **Say what to watch for:** `<div class="notice"><ul><li>…</li></ul></div>`. Point at things on the screen ("the red lamp", "the queue fills") and keep it to two or three bullets.
- **Short sentences, active voice, no filler.** Don't claim facts you can't support. Label made-up example numbers as examples.

### Longer tutorials

Reference sections after the steps (a developer guide, pitfalls, a data model) are plain `section.ch` blocks without `data-step`. Give one an `id` and `data-toc="{}"` (any short symbol) to list it in the hero's contents bar. These pieces are styled for you; see labs/15-payments.html for each in use:

- **In-article widget:** `div.widget` with a `div.wh` heading (`<b>A</b>Try it: …`) and a `div.wb` body. Inside it use `div.fields` of `label.field` inputs, a `pre.wout` for generated JSON or output, a `div.wres` result line (add `ok`, `hot` or `wait`), `div.wrow` for buttons and `p.wnote` for small print. Add `bad` to an input that fails a check.
- **Steps to tick off:** `div.devs` of `details.dev`, each with a `summary` holding `span.dn` (the number) and `span.dt` (title plus a `<small>` line), a `div.db` body and a `label.done-tick` checkbox. The page script saves the ticks.
- **Checklist:** `ul.checklist` of `<li><label><input type="checkbox"> …</label></li>`.
- **Sources:** `ul.sources` of links.

## The script

The kit gives you `Lab`. The pieces every lab uses:

- `Lab.controls([...])` builds the controls.
  - Types: `range`, `seg`, `button` and `text`.
  - Give each one a `help` line; it becomes the `?` tooltip.
  - Add `show: () => condition` to hide controls that don't apply to the current view.
- `Lab.readouts([[key, label, help], ...])` returns `ro(key, text, cls)`. `cls` is `on`, `hot` or `ok`.
- `Lab.stage(canvas, draw)` runs `draw` every frame. Drawing helpers are in `Lab.D`: `box`, `line`, `circ`, `text`, `arrow`, `gauge`, `balloon`, `lamp`, `gear` and `pipe`. Colours are in `Lab.C`.
- `Lab.explain(html)` sets the live, plain-English line under the machine. Call it in `draw` with a sentence built from the current state: what is happening and why it matters. This line is what makes the lab self-explanatory.
- `Lab.now(n, name, text)` sets the step title; `text` is the fallback explanation.
- `Lab.follow(go)` calls `go(stepOrButtonName, el, clicked)` when a step scrolls into view or a Try it button is pressed. Set the machine up for that step there.
- `Lab.experiments(key, [{ id, text, hint, test }])` takes about five missions that tick themselves off when `test()` is true. Write `text` as something to make happen; `hint` says how.
- `Lab.drill([[question, answer], ...])` takes about six interview questions, with answers a student could say out loud.

## Check it

- Open the built file at laptop size and at phone width.
- Press every Try it button: no script errors, nothing drawn off the machine, and the explainer line makes sense.
- Check it inside the app viewer, where the frame is sandboxed and has no local storage.

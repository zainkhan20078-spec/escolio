# Escolio design system

An *escolio* (scholium) is the note a reader writes beside a text to explain it. Mathematicians still use the word. The interface takes its form from the place those notes are written: a squared notebook, open on a desk, in a room with a green board.

## The idea

The page is the product. Everything else is the frame around it, and stays quiet.

- **The board** is the chalkboard-green rail that holds navigation and notebooks.
- **The page** is a white sheet of 24px squares with a red margin rule. It is the only decorated surface in the app.
- **The margin** holds actions on the thing beside it, such as copying or deleting an equation. It never holds body content.

## Colour

Each colour has one job. If a use is not listed, use ink on paper.

| Token | Value | Job |
| --- | --- | --- |
| `--board` | `#17473a` | Navigation frame and the primary button |
| `--page` / `--desk` | `#ffffff` / `#e8eeea` | Paper, and the surface under it |
| `--ink` | `#15231d` | Printed text and the fixed structure of an equation |
| `--pen` | `#2443c0` | What the student fills in, links and focus |
| `--marker` | `#ffe45e` | Where you are. A background, never text |
| `--margin` / `--danger` | `#e2647a` / `#b3213c` | The margin rule, errors and destructive actions |

Black structure and blue pen make an equation readable: the template is printed, and the student's values are written on top.

## Type

- **Atkinson Hyperlegible Next** for the interface. The Braille Institute drew it to keep similar letters apart, which matters in an app that is used for hours.
- **STIX Two** for subject titles, notes on the page and all mathematics. It was made for scientific publishing.

Sizes come from the `--text-*` scale. The smallest text is 13px. Use sentence case everywhere, with no all-caps labels.

## Layout

Wide (760px and up):

```text
+-----------+----------------------------------------+--------------+
| { Escolio | General                      [Preview] | Templates    |
|           | Math                              ...  |              |
| Notes     +----------------------------------------+ Algebra      |
| Search    | a/b  x^n  sqrt  x_n  ( )  v  d/dx  lim | ax²+bx+c = 0 |
| Progress  | |                                      | |a b; c d|   |
| Help      | |   lim   f(x)                         |              |
|           | |   x→a                                | Calculus     |
| Notebooks | |                                      | d/dx f(x)    |
| v General | |                                      | ...          |
|   Math    | |                                      |              |
|-----------| |                                      |              |
| Saved ... | |                                      |              |
+-----------+----------------------------------------+--------------+
```

Narrow (the Chrome side panel, about 360 to 420px) is the primary size, not a fallback:

```text
+--------------------------+
| {  General / Math  v  ...|
| Notes Search Progress  ? |
+--------------------------+
| Math      Templates  Prev|
| a/b x^n sqrt x_n ( ) ... |  <- scrolls sideways
| |                        |
| |   the squared page     |
```

The writing area is visible without scrolling at both sizes. Text aligns left. Nothing is nested in a card: a surface is the board, the desk, or one sheet of paper.

## Behaviour

- Hover changes colour only. Motion is reserved for things the user opened: menus, the notebook drawer and disclosures.
- Focus is a 2px pen-blue outline, or chalk on the board.
- Targets are at least 32px, and 36px for primary controls.
- Icons are Lucide at 18px with a 1.75 stroke. Icon-only buttons carry an `aria-label` and a `title`.

## Words

Name things by what the student recognises. A button says what happens: "Save key", "Export backup". Errors say what failed and what to do next. Empty states name the first action.

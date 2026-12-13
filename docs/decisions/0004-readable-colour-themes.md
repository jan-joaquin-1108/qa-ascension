# 0004: Readable colour themes

Status: accepted (2026-12-13; palette revised the same day after panko.dk). Replaces the vermilion-and-saffron theme from earlier on 2026-12-13.

## Context

QA Ascension is mostly reading: lessons, scenarios, questions and explanations. The first theme put
light text on saturated red panels with gold for titles, buttons and rewards. It looked bold, but after
playing it the owner found it tiring to read, and gold meant too many things at once.

## Decision

Pick colours for reading first and decoration second:

- **Light theme by default, dark theme available.** For long reading in normal light, dark text on a
  light background is read and proofread more accurately than the reverse. Dark mode is easier at
  night, so the app follows the device's setting, and Settings can override it. The choice is a
  per-device preference in `localStorage`, not part of the save file.
- **Near-monochrome, after the studio site panko.dk.** Neutral greys from white to charcoal carry
  all text and structure. panko.dk defines a bright orange but does not use it on buttons or other
  major elements; its buttons are grey or white and turn charcoal on hover, and its only warm
  colour in use is a pale peach card. We follow how the site actually works, not its colour list:
  the main button is solid charcoal, other buttons grey, so the next action stands out by
  lightness alone. The values are our own, tuned for contrast. Flat surfaces: borders, not shadows.
- **Strong but not maximal contrast.** Body text is 12–15:1: well above WCAG AA, without pure black
  on pure white (glare) or pure white on black (halation, which is worse for people with astigmatism).
- **One colour, one meaning.** Charcoal marks the main action, selection and progress. Pale peach
  is only for XP, levels and achievements, so rewards stay special; green and red only for right
  and wrong. A "learning" mastery state is neutral, not red: learning is not failure. A first
  attempt with a bright orange main button was too harsh and has been removed.
- **Never colour alone.** Right and wrong answers also carry text labels ("Correct answer",
  "Your answer: incorrect"), so red-green colour blindness loses nothing.
- **Typography for reading.** Sentence-case buttons (all caps is slower to read), no italics for
  long scenario text, lesson text capped at about 65 characters per line, line height 1.6.

## Consequences

- Every text role is checked at 4.5:1 or better on every surface in both themes; the Cypress
  accessibility audit runs both themes on a phone and on desktop.
- The icon is the owner's white JM mark on black (a placeholder, replacing the earlier charcoal-and-peach icon); the manifest uses the light page colour.

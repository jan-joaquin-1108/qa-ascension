# 0004: Readable colour themes

Status: accepted (2026-12-13). Replaces the vermilion-and-saffron theme from earlier on 2026-12-13.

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
- **Neutral, low-saturation reading surfaces.** Warm off-white "paper" in light mode, blue-grey in
  dark mode. Large saturated areas (especially red) raise arousal and pull the eye away from text.
- **Strong but not maximal contrast.** Body text is 12–15:1: well above WCAG AA, without pure black
  on pure white (glare) or pure white on black (halation, which is worse for people with astigmatism).
- **One colour, one meaning.** Blue marks what can be acted on or is selected; gold is only for XP,
  levels and achievements, so rewards stay special; green and red only for right and wrong. A
  "learning" mastery state is calm blue, not red: learning is not failure.
- **Never colour alone.** Right and wrong answers also carry text labels ("Correct answer",
  "Your answer: incorrect"), so red-green colour blindness loses nothing.
- **Typography for reading.** Sentence-case buttons (all caps is slower to read), no italics for
  long scenario text, lesson text capped at about 65 characters per line, line height 1.6.

## Consequences

- Every text role is checked at 4.5:1 or better on every surface in both themes; the Cypress
  accessibility audit runs both themes on a phone and on desktop.
- The icon and manifest colours changed to the blue and gold of the new theme.

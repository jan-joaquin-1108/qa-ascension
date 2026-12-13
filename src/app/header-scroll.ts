// The top bar scrolls away with the page when scrolling down, and slides back in, pinned to the
// top, as soon as the reader scrolls up. `offset` is how far the bar is moved up: 0 = fully shown,
// -height = fully hidden. Pure, so it can be unit-tested.

export type HeaderState = { offset: number; animate: boolean };

export function nextHeaderState(prev: HeaderState, scrollY: number, delta: number, height: number): HeaderState {
  // At (or above, with iOS rubber-banding) the top of the page: in place, as part of the page.
  if (scrollY <= 0) return { offset: 0, animate: false };
  // Scrolling down: move up exactly as far as the page did, so it looks like ordinary page content.
  if (delta > 0) return { offset: Math.max(-height, prev.offset - delta), animate: false };
  // Scrolling up: slide fully back in.
  if (delta < 0 && prev.offset < 0) return { offset: 0, animate: true };
  return prev;
}

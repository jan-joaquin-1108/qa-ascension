import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { nextHeaderState, type HeaderState } from "../app/header-scroll.ts";
import { motionReduced } from "../app/motion.ts";
import { href } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { levelFromXp } from "../game/progression.ts";
import { Avatar } from "./Avatar.tsx";
import { AvatarPresence } from "./AvatarPresence.tsx";
import { Emblem } from "./Emblem.tsx";
import { GlossaryProvider, WordsButton } from "./Glossary.tsx";
import { ToyProvider } from "./Toy.tsx";
import { AppName } from "./ui.tsx";

/** Scrolls the top bar away with the page on the way down; slides it back in, pinned to the top,
 *  on the way up (see src/app/header-scroll.ts). Styles are set directly: no re-render per scroll. */
function useHeaderScroll(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let state: HeaderState = { offset: 0, animate: false };
    let lastY = window.scrollY;
    let frame = 0;
    const apply = () => {
      el.style.transition = state.animate && !motionReduced() ? "transform 0.6s var(--ease-in)" : "none";
      el.style.transform = state.offset ? `translateY(${state.offset}px)` : "";
      // A line under the bar while it floats over the page.
      el.classList.toggle("is-floating", window.scrollY > 0 && state.offset > -el.offsetHeight);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        state = nextHeaderState(state, y, y - lastY, el.offsetHeight);
        lastY = y;
        apply();
      });
    };
    // Keyboard users tabbing into a hidden bar get it back.
    const onFocus = () => {
      state = { offset: 0, animate: true };
      apply();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

export function Layout({
  children,
  back,
}: {
  children: ReactNode;
  back?: { to: string; label: string };
}) {
  const { player } = useGame();
  // How many avatars the screen shows itself; the badge shows the avatar's head only when none.
  const [shown, setShown] = useState(0);
  const report = useCallback((delta: 1 | -1) => setShown((n) => n + delta), []);
  const headerRef = useRef<HTMLElement>(null);
  useHeaderScroll(headerRef);
  return (
    <AvatarPresence.Provider value={report}>
    <ToyProvider avatar={player?.avatar ?? null}>
    <GlossaryProvider>
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col pb-[max(4rem,calc(env(safe-area-inset-bottom)+2rem))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-panel"
        >
          Skip to content
        </a>
        <header
          ref={headerRef}
          className="site-header sticky top-0 z-40 -mx-4 mb-3 bg-surround px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:-mx-6 sm:px-6"
        >
        <nav
          aria-label="Main"
          className="flex min-h-12 items-center justify-between gap-3"
        >
          {back ? (
            <a
              href={href(back.to)}
              data-sound="back"
              className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-lg px-2 text-ink-soft hover:text-ink"
            >
              <span aria-hidden="true">←</span> <span className="truncate">{back.label}</span>
            </a>
          ) : (
            <a
              href={href("")}
              className="inline-flex min-h-11 items-center rounded-lg px-2 font-display text-lg font-bold text-ink no-underline"
            >
              <AppName />
            </a>
          )}
          <div className="flex shrink-0 items-center gap-2">
          <WordsButton />
          {player && (
            <a
              href={href("profile")}
              // A tap on the head pokes it (the toy's own sound).
              data-sound={shown > 0 ? undefined : "none"}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-panel/80 py-1 pl-1 pr-3 ring-1 ring-line hover:ring-ink"
            >
              <span className="sr-only">Profile: </span>
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center overflow-hidden rounded-full bg-raised text-ink"
              >
                {shown > 0 ? (
                  <Emblem id={player.crest} className="size-5" />
                ) : (
                  <Avatar
                    avatar={player.avatar}
                    hands={false}
                    toy
                    className="size-8"
                  />
                )}
              </span>
              <span className="text-sm">
                <span className="block max-w-32 truncate font-semibold text-ink">
                  {player.name}
                </span>
                <span className="block text-xs text-ink-soft">
                  Level {levelFromXp(player.xp).level}
                </span>
              </span>
            </a>
          )}
          </div>
        </nav>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </GlossaryProvider>
    </ToyProvider>
    </AvatarPresence.Provider>
  );
}

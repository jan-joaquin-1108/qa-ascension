import { useCallback, useState, type ReactNode } from "react";
import { href } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { levelFromXp } from "../game/progression.ts";
import { Avatar } from "./Avatar.tsx";
import { AvatarPresence } from "./AvatarPresence.tsx";
import { Emblem } from "./Emblem.tsx";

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
  return (
    <AvatarPresence.Provider value={report}>
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col pt-[max(1rem,env(safe-area-inset-top))] pb-[max(4rem,calc(env(safe-area-inset-bottom)+2rem))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-panel"
        >
          Skip to content
        </a>
        <nav
          aria-label="Main"
          className="mb-6 flex min-h-12 items-center justify-between gap-3"
        >
          {back ? (
            <a
              href={href(back.to)}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-ink-soft hover:text-ink"
            >
              <span aria-hidden="true">←</span> {back.label}
            </a>
          ) : (
            <a
              href={href("")}
              className="inline-flex min-h-11 items-center rounded-lg px-2 font-display text-lg text-ink no-underline"
            >
              QA Ascension
            </a>
          )}
          {player && (
            <a
              href={href("profile")}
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
        </nav>
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </AvatarPresence.Provider>
  );
}

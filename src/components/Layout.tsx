import type { ReactNode } from "react";
import { href } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { levelFromXp } from "../game/progression.ts";
import { Emblem } from "./Emblem.tsx";

export function Layout({ children, back }: { children: ReactNode; back?: { to: string; label: string } }) {
  const { player } = useGame();
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col pt-[max(1rem,env(safe-area-inset-top))] pb-[max(4rem,calc(env(safe-area-inset-bottom)+2rem))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-surround">
        Skip to content
      </a>
      <nav aria-label="Main" className="mb-6 flex min-h-12 items-center justify-between gap-3">
        {back ? (
          <a href={href(back.to)} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-ink-soft hover:text-accent-bright">
            <span aria-hidden="true">←</span> {back.label}
          </a>
        ) : (
          <a href={href("")} className="inline-flex min-h-11 items-center rounded-lg px-2 font-display text-lg text-accent-bright no-underline">
            QA Ascension
          </a>
        )}
        {player && (
          <a href={href("profile")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-panel/80 py-1 pl-1 pr-3 ring-1 ring-line hover:ring-accent/60">
            <span className="sr-only">Profile: </span>
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-raised text-accent-bright">
              <Emblem id={player.crest} className="size-5" />
            </span>
            <span className="text-sm">
              <span className="block max-w-32 truncate font-semibold text-ink">{player.name}</span>
              <span className="block text-xs text-accent-bright">Level {levelFromXp(player.xp).level}</span>
            </span>
          </a>
        )}
      </nav>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}

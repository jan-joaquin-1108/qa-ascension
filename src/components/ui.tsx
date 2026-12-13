// Small shared UI building blocks.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { href } from "../app/router.ts";
import type { Block } from "../schemas/content.ts";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-gold-400 text-night-950 hover:bg-gold-300 shadow-[0_4px_18px_-6px_rgb(232_182_84/0.6)] disabled:bg-night-600 disabled:text-mist-400 disabled:shadow-none",
  secondary: "bg-night-700 text-mist-200 ring-1 ring-night-600 hover:bg-night-600 disabled:opacity-50",
  ghost: "text-mist-300 hover:bg-night-800 hover:text-mist-200",
  danger: "bg-ember/90 text-night-950 hover:bg-ember disabled:opacity-50",
};
const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed";

export function Button({ variant = "primary", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${BASE} ${VARIANTS[variant]} ${className}`} {...rest} />;
}

export function LinkButton({ to, variant = "primary", className = "", children }: { to: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <a href={href(to)} className={`${BASE} ${VARIANTS[variant]} no-underline ${className}`}>
      {children}
    </a>
  );
}

export function Panel({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  return (
    <Tag className={`rounded-2xl border border-night-600/70 bg-night-800/80 p-5 shadow-xl shadow-black/30 backdrop-blur-sm sm:p-6 ${className}`}>
      {children}
    </Tag>
  );
}

export function ProgressBar({ value, max, label, tone = "gold" }: { value: number; max: number; label: string; tone?: "gold" | "emerald" }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2.5 w-full overflow-hidden rounded-full bg-night-950 ring-1 ring-night-600">
      <div className={`h-full rounded-full transition-[width] duration-700 ${tone === "gold" ? "bg-gradient-to-r from-gold-600 to-gold-300" : "bg-emerald-glow"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "gold" | "emerald" | "ember" }) {
  const tones = {
    muted: "bg-night-700 text-mist-300 ring-night-600",
    gold: "bg-gold-400/15 text-gold-300 ring-gold-400/40",
    emerald: "bg-emerald-glow/15 text-emerald-glow ring-emerald-glow/40",
    ember: "bg-ember/15 text-ember ring-ember/40",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tones[tone]}`}>{children}</span>;
}

/** Renders `**term**` emphasis inside content strings, with no HTML injection. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold text-gold-300">
            {p.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4 text-[1.05rem] leading-relaxed text-mist-200">
      {blocks.map((b, i) =>
        typeof b === "string" ? (
          <p key={i}>
            <RichText text={b} />
          </p>
        ) : (
          <ul key={i} className="list-disc space-y-2 pl-6 marker:text-gold-400">
            {b.list.map((li, j) => (
              <li key={j}>
                <RichText text={li} />
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 animate-rise">
      {eyebrow && <p className="mb-1 text-sm font-semibold uppercase tracking-[0.18em] text-gold-400">{eyebrow}</p>}
      <h1 className="text-3xl text-mist-200 sm:text-4xl">{title}</h1>
      {children && <div className="mt-2 text-mist-300">{children}</div>}
    </header>
  );
}

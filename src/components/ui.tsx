// Small shared UI building blocks.
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { href } from "../app/router.ts";
import type { Block } from "../schemas/content.ts";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-on-accent shadow-[0_2px_0_0_var(--color-accent-edge)] hover:bg-accent-edge active:translate-y-px active:shadow-none disabled:bg-raised disabled:text-ink-muted disabled:shadow-none",
  secondary: "bg-panel text-accent-ink ring-2 ring-inset ring-accent hover:bg-inset disabled:opacity-50",
  ghost: "text-ink-soft hover:bg-inset hover:text-ink",
  danger: "bg-danger text-on-danger hover:brightness-110 disabled:opacity-50",
};
const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2 font-display text-lg font-bold transition disabled:cursor-not-allowed";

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
    <Tag className={`rounded-xl border border-line bg-panel p-5 shadow-[var(--shadow-panel)] sm:p-6 ${className}`}>
      {children}
    </Tag>
  );
}

/** `reward` is for experience (XP) bars; `accent` for progress through a lesson or quest. */
export function ProgressBar({ value, max, label, tone = "accent" }: { value: number; max: number; label: string; tone?: "accent" | "reward" }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="relative h-3.5 w-full overflow-hidden rounded-full bg-raised ring-1 ring-ink-muted/60">
      <div className={`h-full transition-[width] duration-700 ${tone === "accent" ? "bg-accent" : "bg-reward"}`} style={{ width: `${pct}%` }} />
      {/* Segment marks every 10% make progress easy to read at a glance. */}
      <div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_calc(10%-2px),var(--color-raised)_calc(10%-2px)_10%)]" />
    </div>
  );
}

/** Solid fills (reward, success, danger) for states; `info` is a quiet tint so it never competes with buttons. */
export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "info" | "reward" | "success" | "danger" }) {
  const tones = {
    muted: "bg-raised text-ink-soft",
    info: "bg-accent/12 text-accent-ink",
    reward: "bg-reward text-on-reward",
    success: "bg-success text-on-success",
    danger: "bg-danger text-on-danger",
  };
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 font-display text-sm font-bold leading-tight ${tones[tone]}`}>{children}</span>;
}

/** Renders `**term**` emphasis inside content strings, with no HTML injection. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold text-accent-ink">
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
    <div className="max-w-prose space-y-4 text-[1.0625rem] leading-relaxed text-ink">
      {blocks.map((b, i) =>
        typeof b === "string" ? (
          <p key={i}>
            <RichText text={b} />
          </p>
        ) : (
          <ul key={i} className="list-disc space-y-2 pl-6 marker:text-accent">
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
      {eyebrow && <Eyebrow className="mb-1">{eyebrow}</Eyebrow>}
      <h1 className="text-3xl text-ink sm:text-4xl">{title}</h1>
      {children && <div className="mt-2 text-ink-soft">{children}</div>}
    </header>
  );
}

// ---- Labels -----------------------------------------------------------------------------------

/** Small uppercase gold label above a heading or inside a tile ("AREA 1", "QUEST · 12 MIN"). */
export function Eyebrow({ children, size = "sm", className = "" }: { children: ReactNode; size?: "sm" | "xs"; className?: string }) {
  return <span className={`block font-display font-bold uppercase tracking-[0.12em] text-accent-ink ${size === "sm" ? "text-base" : "text-sm"} ${className}`}>{children}</span>;
}

// ---- Tiles and callouts -----------------------------------------------------------------------

type TileTone = "link" | "earned" | "plain" | "locked" | "uncharted";
const TILE_TONES: Record<TileTone, string> = {
  link: "border-line bg-inset transition-colors hover:border-accent hover:bg-raised",
  earned: "border-reward-ink/60 bg-inset",
  plain: "border-transparent bg-inset",
  locked: "border-transparent bg-inset/70 text-ink-soft",
  uncharted: "border-dashed border-ink-muted/60 text-ink-soft",
};
const TILE_BASE = "block rounded-xl border px-4 py-3";

/** A card inside a panel: a link when `to` is given, otherwise a plain block. */
export function Tile({ to, tone = to ? "link" : "plain", className = "", children }: { to?: string; tone?: TileTone; className?: string; children: ReactNode }) {
  const cls = `${TILE_BASE} ${TILE_TONES[tone]} ${className}`;
  if (to)
    return (
      <a href={href(to)} className={`${cls} no-underline`}>
        {children}
      </a>
    );
  return (
    <div className={cls} aria-disabled={tone === "locked" || undefined}>
      {children}
    </div>
  );
}

/** A radio button shown as a selectable card (the radio itself is visually hidden but keyboard-usable). */
export function ChoiceTile({ name, value, checked, onChange, children, className = "" }: { name: string; value: string; checked: boolean; onChange: () => void; children: ReactNode; className?: string }) {
  return (
    <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 bg-inset p-3 text-center has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent-ink ${checked ? "border-accent bg-accent/8" : "border-line hover:border-ink-muted"} ${className}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

type CalloutTone = "plain" | "accent" | "quote" | "success" | "warning";
const CALLOUT_TONES: Record<CalloutTone, string> = {
  plain: "rounded-xl bg-inset",
  accent: "rounded-xl border-2 border-accent bg-inset",
  quote: "rounded-xl border-l-4 border-accent bg-inset text-ink",
  success: "rounded-xl border-2 border-success bg-inset",
  warning: "rounded-xl border-2 border-danger bg-inset",
};

/** A boxed note: scenario text, confirmations, feedback. Pass role/aria props through `attrs`. */
export function Callout({ tone = "plain", className = "", children, ...attrs }: { tone?: CalloutTone; className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`p-4 ${CALLOUT_TONES[tone]} ${className}`} {...attrs}>
      {children}
    </div>
  );
}

// ---- Form fields ------------------------------------------------------------------------------

const FIELD = "w-full rounded-lg border border-ink-muted bg-panel text-ink placeholder:text-ink-muted disabled:opacity-60";
const FIELD_SIZE = { md: "min-h-11 px-3", lg: "min-h-12 rounded-xl px-4 text-lg" };

/** A labelled form control. The label wraps the control, so clicking the text focuses it. */
export function Field({ label, children, className = "" }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function Select({ className = "", ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${FIELD} ${FIELD_SIZE.md} ${className}`} {...rest} />;
}

export function TextInput({ size = "md", className = "", ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { size?: "md" | "lg" }) {
  return <input className={`${FIELD} ${FIELD_SIZE[size]} ${className}`} {...rest} />;
}

export function TextArea({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${FIELD} p-3 ${className}`} {...rest} />;
}

/** A file picker styled as a secondary button. */
export function FileButton({ accept, onFile, children }: { accept: string; onFile: (file: File | undefined) => void; children: ReactNode }) {
  return (
    <label className={`${BASE} ${VARIANTS.secondary} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent-ink`}>
      {children}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = ""; // allow choosing the same file again
        }}
      />
    </label>
  );
}

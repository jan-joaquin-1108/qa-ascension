// Small shared UI building blocks.
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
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
      {eyebrow && <Eyebrow className="mb-1">{eyebrow}</Eyebrow>}
      <h1 className="text-3xl text-mist-200 sm:text-4xl">{title}</h1>
      {children && <div className="mt-2 text-mist-300">{children}</div>}
    </header>
  );
}

// ---- Labels -----------------------------------------------------------------------------------

/** Small uppercase gold label above a heading or inside a tile ("AREA 1", "QUEST · 12 MIN"). */
export function Eyebrow({ children, size = "sm", className = "" }: { children: ReactNode; size?: "sm" | "xs"; className?: string }) {
  return <span className={`block font-semibold uppercase tracking-[0.16em] text-gold-400 ${size === "sm" ? "text-sm" : "text-xs"} ${className}`}>{children}</span>;
}

// ---- Tiles and callouts -----------------------------------------------------------------------

type TileTone = "link" | "earned" | "plain" | "locked" | "uncharted";
const TILE_TONES: Record<TileTone, string> = {
  link: "border-gold-400/50 bg-night-900/60 transition-colors hover:border-gold-300 hover:bg-night-700/70",
  earned: "border-gold-400/60 bg-gold-400/5",
  plain: "border-night-600 bg-night-900/60",
  locked: "border-night-600/60 bg-night-900/60 opacity-75",
  uncharted: "border-dashed border-night-600 text-mist-400",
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
    <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border p-3 text-center has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-300 ${checked ? "border-gold-400 bg-gold-400/10" : "border-night-600 bg-night-900/60 hover:border-mist-400"} ${className}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

type CalloutTone = "plain" | "gold" | "quote" | "success" | "warning";
const CALLOUT_TONES: Record<CalloutTone, string> = {
  plain: "rounded-xl border border-night-600 bg-night-900/70",
  gold: "rounded-xl border border-gold-400/60 bg-night-900/80",
  quote: "rounded-xl border-l-4 border-gold-600 bg-night-900/70 italic text-mist-300",
  success: "rounded-2xl border border-emerald-glow/50 bg-emerald-glow/5",
  warning: "rounded-2xl border border-ember/50 bg-ember/5",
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

const FIELD = "w-full rounded-lg border border-night-600 bg-night-950 text-mist-200 placeholder:text-mist-400 disabled:opacity-60";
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
    <label className={`${BASE} ${VARIANTS.secondary} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-300`}>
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

// Small shared UI building blocks.
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { play } from "../app/sound.ts";
import { motionReduced } from "../app/motion.ts";
import { href } from "../app/router.ts";
import type { Block } from "../schemas/content.ts";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-ink text-panel hover:bg-ink-soft active:translate-y-px disabled:bg-raised disabled:text-ink-muted",
  // Grey until touched, then charcoal: the main action is the only dark button at rest.
  secondary: "bg-raised text-ink hover:bg-ink hover:text-panel disabled:opacity-50",
  ghost: "text-ink-soft hover:bg-inset hover:text-ink",
  danger: "bg-danger text-on-danger hover:brightness-110 disabled:opacity-50",
};
const BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-2 font-display text-lg font-bold transition-colors duration-300 disabled:cursor-not-allowed";

export function Button({ variant = "primary", className = "", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button type="button" className={`${BASE} ${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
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
    <Tag className={`rounded-lg bg-panel p-5 sm:p-8 ${className}`}>
      {children}
    </Tag>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="relative h-3.5 w-full overflow-hidden rounded-full bg-raised ring-1 ring-ink-muted/60">
      <div className={`h-full transition-[width] duration-700 bg-ink`} style={{ width: `${pct}%` }} />
      {/* Segment marks every 10% make progress easy to read at a glance. */}
      <div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_calc(10%-2px),var(--color-raised)_calc(10%-2px)_10%)]" />
    </div>
  );
}

/** Solid fills for states; `info` is a charcoal tag. */
export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "info" | "reward" | "success" | "danger" }) {
  const tones = {
    muted: "bg-raised text-ink-soft",
    info: "bg-ink text-panel",
    reward: "bg-reward text-on-reward",
    success: "bg-success text-on-success",
    danger: "bg-danger text-on-danger",
  };
  return <span className={`inline-flex items-center rounded px-2 py-0.5 font-display text-sm font-bold leading-tight ${tones[tone]}`}>{children}</span>;
}

/** Renders `**term**` emphasis inside content strings, with no HTML injection. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold text-ink">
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
    <div className="max-w-prose space-y-5 text-lg leading-relaxed text-ink">
      {blocks.map((b, i) =>
        typeof b === "string" ? (
          <p key={i}>
            <RichText text={b} />
          </p>
        ) : (
          <ul key={i} className="list-disc space-y-2 pl-6 marker:text-ink-muted">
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

/** The page heading, in the large display size. With `focus`, the heading takes focus when shown,
 *  so screen readers announce a new step of a multi-step screen. */
export function PageTitle({ eyebrow, title, children, focus = false }: { eyebrow?: string; title: string; children?: ReactNode; focus?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus, title]);
  return (
    <header className="mb-8 animate-rise sm:mb-10">
      {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
      <h1 ref={ref} tabIndex={focus ? -1 : undefined} className="text-4xl leading-[1.1] text-ink sm:text-6xl">
        {title}
      </h1>
      {children && <div className="mt-3 text-lg text-ink-soft sm:text-xl">{children}</div>}
    </header>
  );
}

// ---- Labels -----------------------------------------------------------------------------------

/** Small uppercase gold label above a heading or inside a tile ("AREA 1", "QUEST · 12 MIN"). */
export function Eyebrow({ children, size = "sm", className = "" }: { children: ReactNode; size?: "sm" | "xs"; className?: string }) {
  return <span className={`block font-display font-bold uppercase tracking-[0.12em] text-ink-soft ${size === "sm" ? "text-base" : "text-sm"} ${className}`}>{children}</span>;
}

// ---- Tiles and callouts -----------------------------------------------------------------------

type TileTone = "link" | "earned" | "plain" | "locked" | "uncharted";
const TILE_TONES: Record<TileTone, string> = {
  link: "border-line bg-inset transition-colors hover:border-ink hover:bg-raised",
  earned: "border-reward-ink/60 bg-inset",
  plain: "border-transparent bg-inset",
  locked: "border-transparent bg-inset/70 text-ink-soft",
  uncharted: "border-dashed border-ink-muted/60 text-ink-soft",
};
const TILE_BASE = "block rounded-lg border px-4 py-3 transition-colors duration-300";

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
    <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 transition-colors duration-300 bg-inset p-3 text-center has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${checked ? "border-ink bg-panel" : "border-line hover:border-ink-muted"} ${className}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

type CalloutTone = "plain" | "strong" | "quote" | "success" | "warning";
const CALLOUT_TONES: Record<CalloutTone, string> = {
  plain: "rounded-lg bg-inset",
  strong: "rounded-lg border-2 border-ink bg-inset",
  quote: "rounded-lg border-l-4 border-ink-muted bg-inset text-ink",
  success: "rounded-lg border-2 border-success bg-inset",
  warning: "rounded-lg border-2 border-danger bg-inset",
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
    <label className={`${BASE} ${VARIANTS.secondary} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink`}>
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

// ---- Drawer -----------------------------------------------------------------------------------

/** A panel that slides in over a blurred veil: from the bottom on phones, from the right on wider
 *  screens. A native modal <dialog>, so focus stays inside and Escape closes it. Clicking the veil
 *  closes it too. The slide-out finishes before the dialog closes. */
/** The app's name, PAGSUBOK (Tagalog: "test, trial"). Capitals and tracking come from CSS, so
 *  screen readers say the word instead of spelling out letters. */
export function AppName({ className = "" }: { className?: string }) {
  return <span className={`uppercase tracking-[0.12em] ${className}`}>Pagsubok</span>;
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  above,
  page,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Shown above the title, such as a back link. */
  above?: ReactNode;
  /** Changes when the panel shows a different page: the panel scrolls back to its top. */
  page?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [page]);
  const [shown, setShown] = useState(open);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      setShown(true);
      if (!d.open) {
        // Focus the dialog itself, not its first button: the panel is still off screen while it
        // slides in, and iPhone Safari would scroll it into view, lifting it off the edge.
        d.setAttribute("autofocus", "");
        d.showModal();
        // Browsers that ignore autofocus on the dialog have focused (and scrolled to) its first
        // button by now; put focus on the dialog and the scroll back before anything is painted.
        d.focus({ preventScroll: true });
        d.scrollTo(0, 0);
        play("open");
      }
      d.classList.remove("is-closing");
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("is-open")));
      return;
    }
    if (!d.open) return;
    play("close");
    d.classList.remove("is-open");
    d.classList.add("is-closing");
    const done = () => {
      d.classList.remove("is-closing");
      d.close();
      setShown(false);
    };
    if (motionReduced()) return done();
    const t = window.setTimeout(done, 800);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby={titleId}
      tabIndex={-1}
      // Safety net for browsers that still scroll the (clipped) dialog to reveal focus.
      onScroll={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.scrollTo(0, 0);
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="drawer-veil" onClick={onClose} />
      <div ref={panel} className="drawer-panel rounded-t-2xl bg-panel px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-none sm:px-8 sm:pb-8">
        {/* The top row stays put while the panel scrolls, so text never runs up against the
            panel's edge and back and close stay in reach. */}
        <div className="sticky top-0 z-10 -mx-6 mb-2 bg-panel px-6 pb-3 pt-6 sm:-mx-8 sm:px-8 sm:pt-8">
          {above}
          <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-mr-3 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition-colors duration-300 hover:text-ink" aria-label="Close">
            {/* Drawn, not the × character: fonts sit that glyph off centre. */}
            <svg viewBox="0 0 16 16" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
          </div>
        </div>
        {shown && children}
      </div>
    </dialog>
  );
}

/** A twinkling sparkle (Kenney's, CC0) in the current text colour, so it suits both themes. Decoration only. */
export function Sparkle({ className = "" }: { className?: string }) {
  const style = { "--sparkle": `url("${import.meta.env.BASE_URL}art/sparkle.png")` } as CSSProperties;
  return <span aria-hidden="true" className={`sparkle animate-twinkle ${className}`} style={style} />;
}

const coinSrc = () => `${import.meta.env.BASE_URL}art/coin.png`;

/** The XP coin (Kenney's, CC0). Decoration: the amount next to it always says "XP" too. */
export function Coin({ className = "size-[1em]" }: { className?: string }) {
  return <img src={coinSrc()} alt="" aria-hidden="true" className={`inline-block shrink-0 ${className}`} />;
}

// Where the small coins fly to, in em: up and out in a fan, staggered.
const BURST = [
  [-2.2, -1.6], [-1.3, -2.4], [-0.3, -2.8], [0.8, -2.6], [1.8, -2], [2.5, -1.2],
] as const;

/** The quest-complete XP coin: pops in while a few small coins spring up and fade. */
export function CoinBurst() {
  return (
    <span aria-hidden="true" className="relative inline-grid size-[1.1em] shrink-0 place-items-center">
      {BURST.map(([x, y], i) => (
        <img
          key={i}
          src={coinSrc()}
          alt=""
          className="coin-fly absolute size-[0.7em]"
          style={{ "--dx": `${x}em`, "--dy": `${y}em`, animationDelay: `${180 + i * 50}ms` } as CSSProperties}
        />
      ))}
      <img src={coinSrc()} alt="" className="coin-pop size-[1.1em]" />
    </span>
  );
}


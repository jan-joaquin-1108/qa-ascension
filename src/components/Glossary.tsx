// Glossary terms anywhere in the app: the first appearance of each term on a screen gets a dotted
// underline, and a tap on it opens a sheet explaining it in plain words.
//
// The underline is drawn with the CSS Custom Highlight API, so the page's text is never changed
// (React owns that text). Taps are matched to the highlighted words by position. Text inside
// links, buttons and form fields is never marked: a tap there keeps doing what the control does.
// A screen marks nothing while anything on it carries data-glossary="off" (a question waiting for
// its answer, so the glossary can't give the answer away).
//
// Highlights can't take keyboard focus, so the header's "Words" button lists the terms marked on
// the current screen, and the Glossary screen lists them all.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { findTerms, makeLookup, makeMatcher, type TermName } from "../app/glossary-match.ts";
import { content } from "../content/load.ts";
import type { GlossaryTerm } from "../schemas/content.ts";
import { GameIcon } from "./Emblem.tsx";
import { Drawer, Eyebrow, RichText } from "./ui.tsx";

export interface GlossaryEntry {
  term: GlossaryTerm;
  source: string; // the syllabus it comes from, e.g. "CTFL v4.0.1"
}

const entries = new Map<string, GlossaryEntry>();
for (const pkg of content.packages)
  for (const term of pkg.glossary)
    if (!entries.has(term.id)) entries.set(term.id, { term, source: `${pkg.syllabus.shortName} v${pkg.syllabus.version.replace(/^v/, "")}` });

/** Every glossary term, A to Z. */
export const GLOSSARY: GlossaryEntry[] = [...entries.values()].sort((a, b) => a.term.term.localeCompare(b.term.term));

const NAMES: TermName[] = GLOSSARY.flatMap(({ term }) => [term.term, ...term.aliases].map((name) => ({ id: term.id, name })));
const MATCHER = makeMatcher(NAMES);
const LOOKUP = makeLookup(NAMES);
const HIGHLIGHT = "glossary-term";

/** The id of the term with this name or alias, if the glossary has it. */
export const glossaryId = (name: string) => LOOKUP(name);
// Never marked: controls keep their own job, and hidden or decorative text isn't read.
const SKIP = "a, button, input, textarea, select, option, label, summary, [contenteditable], [aria-hidden='true'], [hidden], [inert], svg, script, style, noscript, .sr-only, [data-glossary-skip]";

interface Found {
  id: string;
  range: Range;
}

/** Marks the first appearance of each term in `root`. Dialogs are scanned on their own. */
function scan(root: Element, seen: Set<string>, skip?: string, insideDialog = false): Found[] {
  const out: Found[] = [];
  if (!MATCHER) return out;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const el = node.parentElement;
      if (!el || !node.nodeValue?.trim() || el.closest(SKIP)) return NodeFilter.FILTER_REJECT;
      if (!insideDialog && el.closest("dialog")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const m of findTerms(node.nodeValue ?? "", MATCHER, LOOKUP, seen, skip)) {
      const range = document.createRange();
      range.setStart(node, m.start);
      range.setEnd(node, m.end);
      // Text that isn't on screen (display: none) doesn't count as the term's first appearance.
      // (Environments that can't measure, such as test DOMs, count everything as shown.)
      if (typeof range.getClientRects !== "function" || range.getClientRects().length) out.push({ id: m.id, range });
      else seen.delete(m.id);
    }
  }
  return out;
}

const highlightsSupported = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

interface GlossaryApi {
  open: (id: string) => void;
  /** Terms marked on the current screen, in order of appearance. */
  onScreen: string[];
  openList: () => void;
}
const GlossaryContext = createContext<GlossaryApi | null>(null);

export function useGlossary(): GlossaryApi {
  const api = useContext(GlossaryContext);
  if (!api) throw new Error("useGlossary outside GlossaryProvider");
  return api;
}

/** One page of the glossary panel: a word's sheet, or the list of words on the screen. */
type View = { term: string } | { list: true };
const isTerm = (v: View | undefined): v is { term: string } => !!v && "term" in v;

export function GlossaryProvider({ children }: { children: ReactNode }) {
  // The panel's history: the last view is on show; earlier ones are what "back" returns to.
  const [trail, setTrail] = useState<View[]>([]);
  const termId = (() => {
    const top = trail[trail.length - 1];
    return isTerm(top) ? top.term : null;
  })();
  const [onScreen, setOnScreen] = useState<string[]>([]);
  const found = useRef<Found[]>([]);
  const showing = useRef<string | null>(null);
  showing.current = termId;

  useEffect(() => {
    if (!MATCHER) return;
    const supported = highlightsSupported();
    let timer = 0;
    const rescan = () => {
      timer = 0;
      const off = document.querySelector("[data-glossary='off']") !== null;
      const page = off ? [] : scan(document.body, new Set());
      // An open sheet is its own screen: its terms are marked too, except the one it explains.
      const dialogs = [...document.querySelectorAll("dialog[open]")].flatMap((d) =>
        scan(d, new Set(), d.querySelector("[data-glossary-sheet]") ? (showing.current ?? undefined) : undefined, true),
      );
      found.current = [...page, ...dialogs];
      if (supported) CSS.highlights.set(HIGHLIGHT, new Highlight(...found.current.map((f) => f.range)));
      const ids = page.map((f) => f.id);
      setOnScreen((prev) => (prev.length === ids.length && prev.every((id, i) => id === ids[i]) ? prev : ids));
    };
    const queue = () => {
      if (!timer) timer = window.setTimeout(rescan, 120);
    };
    rescan();
    const observer = new MutationObserver(queue);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["data-glossary", "open", "hidden"] });

    const hit = (x: number, y: number) =>
      found.current.find((f) => [...f.range.getClientRects()].some((r) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2));
    const onClick = (e: MouseEvent) => {
      if (!supported || e.defaultPrevented || e.button !== 0) return;
      if ((e.target as Element | null)?.closest?.(SKIP)) return;
      const f = hit(e.clientX, e.clientY);
      if (!f || window.getSelection()?.toString()) return; // selecting text, not tapping a word
      // A word inside the panel adds a page (so back returns); a word on the screen starts afresh.
      const inPanel = !!(e.target as Element | null)?.closest?.("[data-glossary-panel]");
      setTrail((t) => (inPanel ? [...t, { term: f.id }] : [{ term: f.id }]));
    };
    // With a mouse, the pointer shows the word can be clicked.
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        document.documentElement.classList.toggle("on-term", supported && !!hit(e.clientX, e.clientY));
      });
    };
    document.addEventListener("click", onClick);
    document.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick);
      document.removeEventListener("mousemove", onMove);
      if (supported) CSS.highlights.delete(HIGHLIGHT);
    };
  }, []);

  // Keeps the last view on show while the panel slides away.
  const last = useRef<View[]>(trail);
  if (trail.length) last.current = trail;
  const shown = trail.length ? trail : last.current;
  const view = shown[shown.length - 1];
  const prev = shown[shown.length - 2];
  const entry = isTerm(view) ? entries.get(view.term) : undefined;
  const name = (v: View) => (isTerm(v) ? capitalise(entries.get(v.term)?.term.term ?? "") : "Words on this screen");
  const api: GlossaryApi = {
    // From the screen (lesson chips, the Glossary list): a fresh panel.
    open: (id) => setTrail([{ term: id }]),
    onScreen,
    openList: () => setTrail([{ list: true }]),
  };
  return (
    <GlossaryContext.Provider value={api}>
      {children}
      <Drawer
        open={trail.length > 0}
        onClose={() => setTrail([])}
        title={view ? name(view) : ""}
        page={`${shown.length}:${view ? name(view) : ""}`}
        above={
          prev && (
            <button
              type="button"
              onClick={() => setTrail((t) => t.slice(0, -1))}
              data-sound="back"
              className="-ml-2 mb-1 inline-flex min-h-11 max-w-full items-center gap-1 rounded-lg px-2 text-ink-soft hover:text-ink"
            >
              <span aria-hidden="true">←</span> <span className="truncate">{name(prev)}</span>
              <span className="sr-only">: back</span>
            </button>
          )
        }
      >
        <div data-glossary-panel>
          {entry ? (
            <TermSheet key={`${shown.length}-${entry.term.id}`} entry={entry} />
          ) : (
            <TermList ids={onScreen} onPick={(id) => setTrail((t) => [...t, { term: id }])} />
          )}
        </div>
      </Drawer>
    </GlossaryContext.Provider>
  );
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const PARTS: [keyof GlossaryTerm, string][] = [
  ["simple", "In simple terms"],
  ["example", "Example (made up)"],
  ["purpose", "What it's for"],
  ["whenWhere", "When and where"],
  ["how", "How"],
  ["why", "Why it matters"],
];

function TermSheet({ entry: { term, source } }: { entry: GlossaryEntry }) {
  const sections = term.sourceRefs.map((r) => r.section).join(", ");
  const reviewed = term.verification.status === "human-reviewed";
  return (
    <div data-glossary-sheet className="max-w-prose space-y-5 text-lg leading-relaxed text-ink">
      {PARTS.map(([key, label]) => (
        <section key={key}>
          <Eyebrow size="xs">{label}</Eyebrow>
          <p className="mt-1">
            <RichText text={term[key] as string} />
          </p>
        </section>
      ))}
      <p className="text-sm text-ink-muted">
        From the {source} syllabus, {term.sourceRefs.length > 1 ? "sections" : "section"} {sections}.{" "}
        {reviewed ? "Reviewed by a person against the syllabus." : "Checked against the syllabus by AI; not yet reviewed by a person."}
      </p>
    </div>
  );
}

/** Buttons for a list of terms; each opens that term's sheet. */
export function TermList({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  if (!ids.length) return <p className="text-ink-soft">No glossary words on this screen.</p>;
  return (
    <ul className="grid gap-2">
      {ids.map((id) => {
        const e = entries.get(id);
        if (!e) return null;
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onPick(id)}
              className="block min-h-11 w-full rounded-lg border border-line bg-inset px-4 py-2 text-left text-lg text-ink transition-colors duration-300 hover:border-ink hover:bg-raised"
            >
              {capitalise(e.term.term)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The header button listing the words marked on this screen (the keyboard's way in). On narrow
 *  phones it shrinks to a book icon and the count, so the header still fits. */
export function WordsButton() {
  const { onScreen, openList } = useGlossary();
  if (!onScreen.length) return null;
  return (
    <button
      type="button"
      onClick={openList}
      className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-panel/80 px-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:ring-ink"
    >
      <GameIcon name="book_open" className="size-5 shrink-0" />
      <span className="max-[400px]:sr-only">Words</span>
      {/* Narrow phones: the count sits on the icon's corner. */}
      <span className="grid min-w-6 place-items-center rounded-full bg-raised px-1.5 text-xs max-[400px]:absolute max-[400px]:-right-1 max-[400px]:-top-1 max-[400px]:min-w-5 max-[400px]:bg-ink max-[400px]:px-1 max-[400px]:text-panel">{onScreen.length}</span>
      <span className="sr-only">: glossary terms on this screen</span>
    </button>
  );
}

// Finding glossary terms in text: pure, so it can be tested without a browser.
// Longer names win ("root cause analysis" before "root cause"), a plural "s"/"es" counts as the
// term, and matches must start and end on word boundaries.

export interface TermName {
  id: string;
  name: string; // the term or one of its aliases
}

export interface Match {
  id: string;
  start: number;
  end: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A matcher for these names. Spaces in a name also match a hyphen or line break in the text. */
export function makeMatcher(names: TermName[]): RegExp | null {
  const sorted = [...names].filter((n) => n.name.trim()).sort((a, b) => b.name.length - a.name.length);
  if (!sorted.length) return null;
  const alts = sorted.map((n) => escape(n.name.trim()).replace(/\s+/g, "[\\s-]+"));
  // Letters on either side mean it is part of another word ("testing" inside "pretesting").
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alts.join("|")})(?:e?s)?(?![\\p{L}\\p{N}])`, "giu");
}

/** Looks up which term a matched piece of text is, ignoring case, spacing, hyphens and a plural ending. */
export function makeLookup(names: TermName[]): (text: string) => string | undefined {
  const key = (s: string) => s.toLowerCase().replace(/[\s-]+/g, " ").trim();
  const byKey = new Map(names.map((n) => [key(n.name), n.id]));
  return (text) => {
    const k = key(text);
    return byKey.get(k) ?? (k.endsWith("es") ? byKey.get(k.slice(0, -2)) : undefined) ?? (k.endsWith("s") ? byKey.get(k.slice(0, -1)) : undefined);
  };
}

/** Every term in `text`, skipping terms already in `seen` and adding the ones it finds (first
 *  appearance only). `skip` is a term never to match, e.g. the one a sheet is about. */
/** Names that contain a term but aren't one: the app's own name ("QA" in it isn't quality assurance). */
const NOT_TERMS = /QA Ascension/gu;

export function findTerms(text: string, matcher: RegExp, lookup: (t: string) => string | undefined, seen: Set<string>, skip?: string): Match[] {
  const out: Match[] = [];
  // Blank out names first, keeping every other character at its offset.
  text = text.replace(NOT_TERMS, (n) => " ".repeat(n.length));
  matcher.lastIndex = 0;
  for (const m of text.matchAll(matcher)) {
    const id = lookup(m[0]);
    if (!id || id === skip || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

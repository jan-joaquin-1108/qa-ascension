// The glossary library: every term, A to Z, with a search box. Each opens the term's sheet.
import { useMemo, useState } from "react";
import { GLOSSARY, TermList, useGlossary } from "../components/Glossary.tsx";
import { Field, PageTitle, Panel, TextInput } from "../components/ui.tsx";

export function GlossaryScreen() {
  const { open } = useGlossary();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits = GLOSSARY.filter(({ term }) => !q || [term.term, ...term.aliases].some((n) => n.toLowerCase().includes(q)));
    const byLetter = new Map<string, string[]>();
    for (const { term } of hits) {
      const letter = term.term.charAt(0).toUpperCase();
      byLetter.set(letter, [...(byLetter.get(letter) ?? []), term.id]);
    }
    return [...byLetter.entries()];
  }, [query]);

  return (
    <>
      <PageTitle eyebrow="Library" title="Glossary">
        <p className="mt-3 text-lg text-ink-soft">The words the syllabus uses, in plain language. Tap a word anywhere in the game to see it explained here.</p>
      </PageTitle>
      <Panel>
        <Field label="Search the glossary">
          <TextInput type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </Field>
        <p className="sr-only" role="status">
          {groups.reduce((n, [, ids]) => n + ids.length, 0)} words found
        </p>
        {groups.length === 0 ? (
          <p className="mt-6 text-ink-soft">No words match “{query.trim()}”.</p>
        ) : (
          <div className="mt-6 space-y-6">
            {groups.map(([letter, ids]) => (
              <section key={letter} aria-label={letter}>
                <h2 className="mb-2 font-display text-xl text-ink">{letter}</h2>
                <TermList ids={ids} onPick={open} />
              </section>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}

import { href } from "../app/router.ts";
import { Badge, PageTitle } from "../components/ui.tsx";
import { content } from "../content/load.ts";
import { CAMPAIGNS } from "../game/campaigns.ts";

export function Campaigns() {
  return (
    <>
      <PageTitle eyebrow="The known world" title="Choose a campaign">
        Each realm follows one ISTQB® syllabus. New realms open as their content is built and checked.
      </PageTitle>
      <ul className="grid gap-4 sm:grid-cols-2">
        {CAMPAIGNS.map((c, i) => {
          const pkg = content.packages.find((p) => p.syllabus.id === c.syllabus);
          const questCount = pkg?.lessons.length ?? 0;
          const body = (
            <>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-xl text-mist-200">{c.name}</h2>
                {pkg ? <Badge tone="gold">Open</Badge> : <Badge>Not yet built</Badge>}
              </div>
              <p className="mt-1 text-sm text-mist-300">
                {c.certification} · syllabus {c.version}
              </p>
              <p className="mt-3 text-sm text-mist-400">
                {pkg
                  ? `${questCount} quest${questCount === 1 ? "" : "s"} available · ${pkg.syllabus.learningObjectives.length} learning objectives charted`
                  : `Planned for roadmap phase ${c.roadmapPhase}.`}
              </p>
            </>
          );
          return (
            <li key={c.syllabus} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
              {pkg ? (
                <a href={href(`campaign/${c.syllabus}`)} className="block h-full rounded-2xl border border-gold-400/50 bg-night-800/80 p-5 no-underline transition-colors hover:border-gold-300 hover:bg-night-700/80">
                  {body}
                </a>
              ) : (
                <div aria-disabled="true" className="h-full rounded-2xl border border-night-600/60 bg-night-900/60 p-5 opacity-75">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

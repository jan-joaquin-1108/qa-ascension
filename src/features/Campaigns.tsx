import { GameIcon } from "../components/Emblem.tsx";
import { Badge, PageTitle, Tile } from "../components/ui.tsx";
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
                <h2 className="text-xl text-ink">{c.name}</h2>
                {pkg ? <Badge tone="info">Open</Badge> : <span className="flex items-center gap-1"><GameIcon name="lock_closed" className="size-4 text-ink-soft" /><Badge>Not yet built</Badge></span>}
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {c.certification} · syllabus {c.version}
              </p>
              <p className="mt-3 text-sm text-ink-muted">
                {pkg
                  ? `${questCount} quest${questCount === 1 ? "" : "s"} available · ${pkg.syllabus.learningObjectives.length} learning objectives charted`
                  : `Planned for roadmap phase ${c.roadmapPhase}.`}
              </p>
            </>
          );
          return (
            <li key={c.syllabus} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
              {pkg ? (
                <Tile to={`campaign/${c.syllabus}`} className="h-full p-5">
                  {body}
                </Tile>
              ) : (
                <Tile tone="locked" className="h-full p-5">
                  {body}
                </Tile>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

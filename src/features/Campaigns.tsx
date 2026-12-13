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

import { Avatar } from "../components/Avatar.tsx";
import { useGame } from "../app/store.tsx";
import { AppName, LinkButton, Panel, Sparkle } from "../components/ui.tsx";
import { content, findLesson } from "../content/load.ts";

export function MainMenu() {
  const { player } = useGame();
  const lastLesson = player
    ? Object.entries(player.lessons).sort((a, b) => b[1].lastCompletedAt.localeCompare(a[1].lastCompletedAt))[0]
    : undefined;
  const lastSyllabus = lastLesson ? findLesson(lastLesson[0])?.pkg.syllabus.id : undefined;
  const continueTo = lastSyllabus ? `campaign/${lastSyllabus}` : "campaigns";

  return (
    <div className="flex flex-col items-center pt-6 text-center sm:pt-12">
      <div aria-hidden="true" className="relative mb-6">
        <Sparkle className="absolute -left-8 top-2 size-5 text-reward-ink" />
        <Sparkle className="absolute -right-6 top-10 size-3.5 text-ink-soft [animation-delay:1s]" />
        {player ? (
          <Avatar avatar={player.avatar} pose="hello" peek="loop" className="h-40" />
        ) : (
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="size-28 rounded-full drop-shadow-[0_6px_18px_rgb(0_0_0/0.18)]" />
        )}
      </div>
      {/* Wide tracking adds space after the last letter too; the negative margin re-centres it. */}
      <h1 className="animate-rise text-4xl text-ink sm:text-5xl">
        <AppName className="-mr-[0.12em]" />
      </h1>
      <p className="mt-3 max-w-md animate-rise text-ink-soft [animation-delay:80ms]">
        A quest through the ISTQB® syllabi. Learn a little, play a little, come back whenever you like.
      </p>

      <Panel className="mt-8 w-full max-w-sm animate-rise [animation-delay:160ms]">
        <div className="flex flex-col gap-3">
          {player ? (
            <>
              <p className="text-ink-soft">
                Welcome back, <span className="font-semibold text-ink">{player.name}</span>.
              </p>
              <LinkButton to={continueTo}>Continue journey</LinkButton>
              <LinkButton to="campaigns" variant="secondary">
                Campaigns
              </LinkButton>
              <LinkButton to="profile" variant="secondary">
                Profile & mastery
              </LinkButton>
            </>
          ) : (
            <LinkButton to="new">Begin your journey</LinkButton>
          )}
          <LinkButton to="glossary" variant="secondary">
            Glossary
          </LinkButton>
          <LinkButton to="settings" variant="ghost">
            Settings & saves
          </LinkButton>
        </div>
      </Panel>

      {content.problems.length > 0 && (
        <p role="alert" className="mt-6 max-w-md rounded-xl bg-danger/10 p-3 text-sm text-danger">
          Some content failed validation and was left out: {content.problems.join("; ")}
        </p>
      )}
      <p className="mt-10 max-w-md text-xs leading-relaxed text-ink-muted">
        Progress is saved in this browser on this device only. <AppName /> is a personal study aid. It is not affiliated
        with or endorsed by ISTQB®, and progress here is not a certification.
      </p>
    </div>
  );
}

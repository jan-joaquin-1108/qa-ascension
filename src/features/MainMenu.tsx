import { useGame } from "../app/store.tsx";
import { LinkButton, Panel } from "../components/ui.tsx";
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
        <span className="absolute -left-8 top-2 animate-twinkle text-gold-300">✦</span>
        <span className="absolute -right-6 top-10 animate-twinkle text-mist-300 [animation-delay:1s]">✧</span>
        <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="size-28 drop-shadow-[0_0_30px_rgb(232_182_84/0.35)]" />
      </div>
      <h1 className="animate-rise text-4xl text-mist-200 sm:text-5xl">QA Ascension</h1>
      <p className="mt-3 max-w-md animate-rise text-mist-300 [animation-delay:80ms]">
        A quest through the ISTQB® syllabi. Learn a little, play a little, come back whenever you like.
      </p>

      <Panel className="mt-8 w-full max-w-sm animate-rise [animation-delay:160ms]">
        <div className="flex flex-col gap-3">
          {player ? (
            <>
              <p className="text-mist-300">
                Welcome back, <span className="font-semibold text-gold-300">{player.name}</span>.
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
          <LinkButton to="settings" variant="ghost">
            Settings & saves
          </LinkButton>
        </div>
      </Panel>

      {content.problems.length > 0 && (
        <p role="alert" className="mt-6 max-w-md rounded-xl bg-ember/10 p-3 text-sm text-ember">
          Some content failed validation and was left out: {content.problems.join("; ")}
        </p>
      )}
      <p className="mt-10 max-w-md text-xs leading-relaxed text-mist-400">
        Progress is saved in this browser on this device only. QA Ascension is a personal study aid. It is not affiliated
        with or endorsed by ISTQB®, and progress here is not a certification.
      </p>
    </div>
  );
}

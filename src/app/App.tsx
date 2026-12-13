import { useEffect } from "react";
import { Layout } from "../components/Layout.tsx";
import { LinkButton, Panel } from "../components/ui.tsx";
import { findLesson } from "../content/load.ts";
import { CampaignMap } from "../features/CampaignMap.tsx";
import { Campaigns } from "../features/Campaigns.tsx";
import { ChallengeScreen } from "../features/ChallengeScreen.tsx";
import { LessonScreen } from "../features/LessonScreen.tsx";
import { MainMenu } from "../features/MainMenu.tsx";
import { NewGame } from "../features/NewGame.tsx";
import { Profile } from "../features/Profile.tsx";
import { Settings } from "../features/Settings.tsx";
import { GlossaryScreen } from "../features/GlossaryScreen.tsx";
import { useRoute, type Route } from "./router.ts";
import { useGame } from "./store.tsx";

const NEEDS_PLAYER: Route["name"][] = ["campaigns", "campaign", "lesson", "challenge", "profile"];

export function App() {
  const route = useRoute();
  const { ready, loadError, player } = useGame();
  const motion = player?.settings.reducedMotion ?? "system";

  useEffect(() => {
    const el = document.documentElement;
    if (motion === "system") delete el.dataset.motion;
    else el.dataset.motion = motion === "on" ? "reduce" : "on";
  }, [motion]);

  if (!ready)
    return (
      <p role="status" className="p-8 text-center text-ink-soft">
        Lighting the lanterns…
      </p>
    );
  if (loadError)
    return (
      <Layout>
        <Panel>
          <h1 className="text-2xl text-danger">Your save could not be opened</h1>
          <p className="mt-2 text-ink-soft">The browser's storage returned an error: {loadError}</p>
          <p className="mt-2 text-sm text-ink-muted">Private browsing modes can block storage. Try a normal window.</p>
        </Panel>
      </Layout>
    );

  if (!player && NEEDS_PLAYER.includes(route.name))
    return (
      <Layout>
        <Panel>
          <h1 className="text-2xl">Every journey needs a traveller</h1>
          <p className="mt-2 text-ink-soft">Create your adventurer first. It takes ten seconds.</p>
          <LinkButton to="new" className="mt-4">
            Begin your journey
          </LinkButton>
        </Panel>
      </Layout>
    );

  switch (route.name) {
    case "menu":
      return <Layout><MainMenu /></Layout>;
    case "new-game":
      return <Layout back={{ to: "", label: "Menu" }}><NewGame /></Layout>;
    case "campaigns":
      return <Layout back={{ to: "", label: "Menu" }}><Campaigns /></Layout>;
    case "campaign":
      return <Layout back={{ to: "campaigns", label: "Campaigns" }}><CampaignMap syllabus={route.syllabus} /></Layout>;
    case "lesson":
      return <Layout back={{ to: `campaign/${findLesson(route.lessonId)?.pkg.syllabus.id ?? ""}`, label: "Map" }}><LessonScreen key={route.lessonId} lessonId={route.lessonId} /></Layout>;
    case "challenge":
      return <Layout back={{ to: `lesson/${route.lessonId}`, label: "Lesson" }}><ChallengeScreen key={route.lessonId} lessonId={route.lessonId} /></Layout>;
    case "profile":
      return <Layout back={route.section ? { to: "profile", label: "Profile" } : { to: "", label: "Menu" }}><Profile key={route.section ?? "hub"} section={route.section} /></Layout>;
    case "settings":
      return <Layout back={{ to: "", label: "Menu" }}><Settings /></Layout>;
    case "glossary":
      return <Layout back={{ to: "", label: "Menu" }}><GlossaryScreen /></Layout>;
    case "not-found":
      return (
        <Layout back={{ to: "", label: "Menu" }}>
          <Panel>
            <h1 className="text-2xl">This path leads nowhere</h1>
            <LinkButton to="" className="mt-4">
              Return to the menu
            </LinkButton>
          </Panel>
        </Layout>
      );
  }
}

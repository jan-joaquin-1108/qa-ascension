import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/app/App.tsx";
import { GameProvider } from "../src/app/store.tsx";
import { emptyResponse, Feedback, ItemView } from "../src/components/ItemView.tsx";
import { content } from "../src/content/load.ts";
import { evaluate, type Evaluation, type Response } from "../src/learning/evaluate.ts";
import { AscensionDb } from "../src/persistence/db.ts";
import { loadAll } from "../src/persistence/save.ts";
import type { AssessmentItem } from "../src/schemas/content.ts";
import { fixtureItems as fx, seeded } from "./fixtures.ts";

function Harness({ item }: { item: AssessmentItem }) {
  const [r, setR] = useState<Response>(() => emptyResponse(item, seeded(3)));
  const [ev, setEv] = useState<Evaluation | null>(null);
  return (
    <>
      <ItemView item={item} response={r} onChange={setR} evaluation={ev} random={seeded(3)} />
      <button onClick={() => setEv(evaluate(item, r))}>submit</button>
      {ev && <Feedback item={item} evaluation={ev} response={r} sourceLabel="Test syllabus" />}
    </>
  );
}

describe("ItemView", () => {
  it("single-choice: wrong answer shows the explanation and why the chosen option is wrong", async () => {
    const user = userEvent.setup();
    render(<Harness item={fx.single} />);
    await user.click(screen.getByLabelText("A"));
    await user.click(screen.getByText("submit"));
    expect(screen.getByText("Not quite. Here is why.")).toBeInTheDocument();
    expect(screen.getByText(/Not a\./)).toBeInTheDocument();
    expect(screen.getByLabelText(/^B/)).toBeDisabled();
  });

  it("multiple-select: locks further options once the required number is chosen", async () => {
    const user = userEvent.setup();
    render(<Harness item={fx.multi} />);
    await user.click(screen.getByLabelText("A"));
    await user.click(screen.getByLabelText("C"));
    expect(screen.getByLabelText("B")).toBeDisabled();
    expect(screen.getByText("Select 2 answers (2/2 selected)")).toBeInTheDocument();
    await user.click(screen.getByText("submit"));
    expect(screen.getByText("Correct!")).toBeInTheDocument();
  });

  it("ordering: arrow buttons reorder items and the result is evaluated", async () => {
    const user = userEvent.setup();
    render(<Harness item={fx.order} />);
    const readOrder = () => within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.textContent?.match(/First|Second|Third/)?.[0]);
    // Sort into the right order with the buttons (bubble moves).
    for (let pass = 0; pass < 3; pass++) {
      const order = readOrder();
      const target = ["First", "Second", "Third"];
      for (let i = 1; i < order.length; i++) {
        if (target.indexOf(order[i]!) < target.indexOf(order[i - 1]!)) {
          await user.click(screen.getByRole("button", { name: `Move "${order[i]}" up` }));
          break;
        }
      }
    }
    expect(readOrder()).toEqual(["First", "Second", "Third"]);
    await user.click(screen.getByText("submit"));
    expect(screen.getByText("Correct!")).toBeInTheDocument();
  });

  it("matching: wrong pairs show the correct match", async () => {
    const user = userEvent.setup();
    render(<Harness item={fx.match} />);
    await user.selectOptions(screen.getByLabelText("One"), "y");
    await user.selectOptions(screen.getByLabelText("Two"), "y");
    await user.click(screen.getByText("submit"));
    expect(screen.getByText("Correct match: X")).toBeInTheDocument();
  });
});

describe("App flow (real CTFL content, IndexedDB)", () => {
  let db: AscensionDb;
  beforeEach(() => {
    db = new AscensionDb(`app-${Math.random()}`);
    window.location.hash = "";
  });
  afterEach(async () => {
    await db.delete();
  });

  const renderApp = () =>
    render(
      <GameProvider database={db}>
        <App />
      </GameProvider>,
    );
  const go = (hash: string) => act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });

  it("shows the avatar once per screen: in the header badge only when the screen has none", async () => {
    const user = userEvent.setup();
    const { container } = renderApp();
    await screen.findByRole("link", { name: "Begin your journey" });
    go("#/new");
    await user.type(await screen.findByLabelText("Adventurer name"), "Ada");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(await screen.findByRole("button", { name: "Next" }));
    await user.click(await screen.findByRole("button", { name: "Set out" }));
    await screen.findByText("Choose a campaign");
    const bodies = (where: string) => container.querySelectorAll(`${where} image[href$="blue-squircle.png"]`).length;
    // Campaigns: no avatar on the page, so the badge shows the head.
    expect(bodies("nav")).toBe(1);
    expect(bodies("main")).toBe(0);
    // A lesson part: the avatar peeks over the panel, so the badge shows the crest.
    go(`#/lesson/${content.packages.find((p) => p.syllabus.id === "ctfl")!.lessons[0]!.id}`);
    await user.click(await screen.findByRole("button", { name: "Begin the lesson" }));
    await waitFor(() => expect(bodies("main")).toBe(1));
    expect(bodies("nav")).toBe(0);
    // Every later part still shows just one (each part's avatar replaces the last one's).
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole("button", { name: "Continue" }));
      await waitFor(() => expect(bodies("main")).toBe(1));
    }
    // Back on the map the head returns to the badge.
    go("#/campaigns");
    await screen.findByText("Choose a campaign");
    await waitFor(() => expect(bodies("nav")).toBe(1));
  });

  it("creates a profile, completes the 1.1 quest with mistakes, and persists everything", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("link", { name: "Begin your journey" });
    go("#/new");
    await user.type(await screen.findByLabelText("Adventurer name"), "Ada");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Build your adventurer" });
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Choose your crest" });
    await user.click(screen.getByRole("button", { name: "Set out" }));
    await screen.findByText("Choose a campaign");
    expect(screen.getAllByText("Not yet built")).toHaveLength(7);

    const pkg = content.packages.find((p) => p.syllabus.id === "ctfl")!;
    const lesson = pkg.lessons[0]!;
    go(`#/challenge/${lesson.id}`);

    // Answer every challenge: the first one wrong on purpose, the rest correctly.
    let wrongDone = false;
    let firstItemId = "";
    for (let guard = 0; guard < 20; guard++) {
      if (screen.queryByText("Quest complete!")) break;
      const check = await screen.findByRole("button", { name: "Check answer" });
      const heading = screen.getAllByRole("heading", { level: 2 }).at(-1)!.textContent!;
      const item = pkg.items.find((i) => heading.includes(i.stem))!;
      const isRetry = screen.queryByText("Second chance") !== null;
      // Only the re-asked question carries the badge, never one asked for the first time.
      expect(isRetry).toBe(wrongDone && item.id === firstItemId);
      await answer(user, item, !wrongDone);
      await user.click(check);
      // Let the answer finish saving (session state updates after the write) before asserting.
      await waitFor(() => expect(screen.getByRole("button", { name: /Next challenge|Finish quest/ })).toBeEnabled());
      if (!wrongDone) {
        firstItemId = item.id;
        expect(screen.getByText("This one will come back once at the end of the quest.")).toBeInTheDocument();
        expect(screen.queryByText("Second chance")).toBeNull();
      }
      wrongDone = true;
      await user.click(await screen.findByRole("button", { name: /Next challenge|Finish quest/ }));
    }
    expect(await screen.findByText("Quest complete!")).toBeInTheDocument();
    expect(screen.getByText(`${lesson.challenge.length - 1} of ${lesson.challenge.length} correct on the first try`)).toBeInTheDocument();
    expect(screen.getByText("The Journey Begins")).toBeInTheDocument();

    const saved = await loadAll(db);
    expect(saved.player?.lessons[lesson.id]?.timesCompleted).toBe(1);
    expect(saved.player?.achievements["first-quest"]).toBeTruthy();
    // 7 first-try correct (70) + 1 corrected on second chance (5) + first completion (50)
    expect(saved.player?.xp).toBe(125);
    expect(saved.attempts).toHaveLength(lesson.challenge.length + 1);
  }, 30_000);
});

async function answer(user: ReturnType<typeof userEvent.setup>, item: AssessmentItem, wrong: boolean) {
  switch (item.format) {
    case "single-choice": {
      const pick = wrong ? item.options.find((o) => o.id !== item.correct)! : item.options.find((o) => o.id === item.correct)!;
      return user.click(screen.getByLabelText(pick.text));
    }
    case "multiple-select":
      for (const id of item.correct) await user.click(screen.getByLabelText(item.options.find((o) => o.id === id)!.text));
      return;
    case "true-false":
      return user.click(screen.getByLabelText(item.correct ? "True" : "False"));
    case "matching":
      for (const p of item.prompts) await user.selectOptions(screen.getByLabelText(p.text), item.correct[p.id]!);
      return;
    case "ordering": {
      const text = (id: string) => item.items.find((x) => x.id === id)!.text;
      for (let guard = 0; guard < 20; guard++) {
        const rows = within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.textContent ?? "");
        const order = rows.map((r) => item.items.find((x) => r.includes(x.text))!.id);
        const i = order.findIndex((id, k) => k > 0 && item.correct.indexOf(id) < item.correct.indexOf(order[k - 1]!));
        if (i < 0) return;
        await user.click(screen.getByRole("button", { name: `Move "${text(order[i]!)}" up` }));
      }
      return;
    }
    case "numeric":
      return user.type(screen.getByRole("spinbutton"), String(item.correct));
  }
}

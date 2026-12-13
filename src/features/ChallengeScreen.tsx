import { useEffect, useMemo, useRef, useState } from "react";
import { useGame, type QuestResult } from "../app/store.tsx";
import { Companion } from "../components/Avatar.tsx";
import { FlagButton } from "../components/FlagButton.tsx";
import { emptyResponse, Feedback, ItemView } from "../components/ItemView.tsx";
import {
  Badge,
  Button,
  Callout,
  Coin,
  CoinBurst,
  LinkButton,
  PageTitle,
  Panel,
  ProgressBar,
  RichText,
} from "../components/ui.tsx";
import { findLesson, nextLesson } from "../content/load.ts";
import { levelFromXp, UNLOCKABLE_COSMETICS } from "../game/progression.ts";
import {
  evaluate,
  isAnswerComplete,
  type Evaluation,
  type Response,
} from "../learning/evaluate.ts";
import { objectiveMastery } from "../learning/mastery.ts";
import * as session from "../learning/session.ts";
import { MasteryBadge } from "./mastery-ui.tsx";
import { play } from "../app/sound.ts";

const FORMAT_LABEL = {
  "single-choice": "Choose one",
  "multiple-select": "Choose several",
  "true-false": "True or false",
  matching: "Match",
  ordering: "Put in order",
  numeric: "Calculate",
} as const;

export function ChallengeScreen({ lessonId }: { lessonId: string }) {
  const found = findLesson(lessonId);
  const game = useGame();
  const items = useMemo(() => {
    const f = findLesson(lessonId);
    return new Map(
      f
        ? f.pkg.items
            .filter((i) => f.lesson.challenge.includes(i.id))
            .map((i) => [i.id, i] as const)
        : [],
    );
  }, [lessonId]);
  const [state, setState] = useState(() =>
    session.startSession(found?.lesson.challenge ?? []),
  );
  const itemId = session.currentItem(state);
  const item = itemId ? items.get(itemId) : undefined;
  const [response, setResponse] = useState<Response | null>(() =>
    item ? emptyResponse(item) : null,
  );
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [xpEarned, setXpEarned] = useState(0);
  const [result, setResult] = useState<QuestResult | null>(null);
  const [saving, setSaving] = useState(false);
  // Whether the current question was asked as a first try: fixed when the question appears,
  // because the session records the answer as soon as it is checked.
  const [askedFirst, setAskedFirst] = useState(true);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (evaluation) feedbackRef.current?.focus();
  }, [evaluation]);

  if (!found)
    return (
      <Panel>
        <h1 className="text-2xl">Quest not found</h1>
      </Panel>
    );
  const { pkg, lesson } = found;

  if (result)
    return (
      <QuestComplete
        lessonId={lesson.id}
        result={result}
        questXp={xpEarned + result.xpGained}
        state={state}
        syllabus={pkg.syllabus.id}
      />
    );
  if (!item || !response) return null;

  const firstTry = askedFirst;

  const submit = async () => {
    const ev = evaluate(item, response);
    play(ev.correct ? "correct" : "wrong");
    setEvaluation(ev);
    setSaving(true);
    try {
      const xp = await game.recordAnswer(item, ev.correct, firstTry);
      setXpEarned((x) => x + xp);
      setState((s) => session.answer(s, item.id, ev.correct));
    } finally {
      setSaving(false);
    }
  };

  const next = async () => {
    const advanced = session.advance(state);
    if (session.isDone(advanced)) {
      setSaving(true);
      const r = await game.completeQuest({
        lessonId: lesson.id,
        firstTryCorrect: session.firstTryCorrect(advanced),
        total: advanced.total,
      });
      setState(advanced);
      setResult(r);
      setSaving(false);
      return;
    }
    const nextItem = items.get(session.currentItem(advanced)!)!;
    setState(advanced);
    setAskedFirst(session.isFirstTry(advanced, nextItem.id));
    setResponse(emptyResponse(nextItem));
    setEvaluation(null);
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const answered = Object.keys(state.firstTry).length;
  return (
    <>
      {/* No glossary while a question waits for its answer: it could give the answer away. */}
      {!evaluation && <span hidden data-glossary="off" />}
      <PageTitle
        eyebrow={`Challenge · ${lesson.questName}`}
        title={lesson.title}
      />
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar
          value={answered}
          max={state.total}
          label="Challenge progress"
        />
        <span className="shrink-0 text-sm text-ink-muted">
          {answered} / {state.total}
        </span>
      </div>

      {game.player && (
        <Companion
          key={`companion-${item.id}-${state.position}-${evaluation ? evaluation.correct : "asking"}`}
          avatar={game.player.avatar}
          pose={evaluation ? (evaluation.correct ? "thumbs" : "think") : "ready"}
        />
      )}
      <Panel
        as="article"
        key={`${item.id}-${state.position}`}
        className="animate-rise"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="info">{FORMAT_LABEL[item.format]}</Badge>
          <Badge>{item.kLevel}</Badge>
          {!askedFirst && <Badge tone="info">Second chance</Badge>}
        </div>
        {item.scenario && (
          <Callout tone="quote" className="mb-5 text-lg">
            <p>
              <RichText text={item.scenario} />
            </p>
          </Callout>
        )}
        <h2
          ref={questionRef}
          tabIndex={-1}
          className="mb-6 text-2xl leading-snug text-ink sm:text-3xl"
        >
          <RichText text={item.stem} />
        </h2>
        <ItemView
          item={item}
          response={response}
          onChange={setResponse}
          evaluation={evaluation}
        />
        {evaluation && (
          <Feedback
            item={item}
            evaluation={evaluation}
            response={response}
            sourceLabel={`${pkg.syllabus.shortName} syllabus`}
            headingRef={feedbackRef}
          />
        )}
        {evaluation && !evaluation.correct && firstTry && (
          <p className="mt-3 text-sm text-ink-soft">
            This one will come back once at the end of the quest.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {evaluation ? (
            <Button
              onClick={next}
              disabled={saving}
              // The quest-complete jingle plays instead.
              data-sound={session.isDone(session.advance(state)) ? "none" : undefined}
            >
              {session.isDone(session.advance(state))
                ? "Finish quest"
                : "Next challenge"}
            </Button>
          ) : (
            <Button
              onClick={submit}
              disabled={!isAnswerComplete(item, response) || saving}
              data-sound="none" // the right or wrong sound plays instead
            >
              Check answer
            </Button>
          )}
          <FlagButton
            target={{
              kind: "item",
              id: item.id,
              revision: item.verification.revision,
            }}
          />
        </div>
      </Panel>
    </>
  );
}

function QuestComplete({
  lessonId,
  result,
  questXp,
  state,
  syllabus,
}: {
  lessonId: string;
  result: QuestResult;
  questXp: number;
  state: session.QuestSession;
  syllabus: string;
}) {
  const next = nextLesson(lessonId);
  const { player, attempts } = useGame();
  const found = findLesson(lessonId)!;
  const los = found.pkg.syllabus.learningObjectives.filter((lo) =>
    found.lesson.learningObjectives.includes(lo.id),
  );
  const lv = levelFromXp(player?.xp ?? 0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
    play(result.levelAfter > result.levelBefore || result.achievements.length > 0 ? "levelup" : "complete");
    // The XP coins land just after the jingle starts.
    const t = setTimeout(() => play("coins"), 350);
    return () => clearTimeout(t);
  }, [result]);
  const correct = session.firstTryCorrect(state);

  return (
    <div className="space-y-5">
      <div>
        {player && (
          <Companion
            avatar={player.avatar}
            pose={result.levelAfter > result.levelBefore || result.achievements.length > 0 ? "victory" : "cheer"}
          />
        )}
        <Panel className="animate-rise text-center">
          <h1 ref={headingRef} tabIndex={-1} className="text-3xl text-ink">
            Quest complete!
          </h1>
          <p className="mt-1 text-ink-soft">{found.lesson.questName}</p>
          <p className="mt-4 text-lg">
            {correct} of {state.total} correct on the first try
          </p>
          <p className="mt-2 inline-flex items-center gap-2 text-2xl font-semibold text-reward-ink">
            <CoinBurst />+{questXp} XP
          </p>
          {result.levelAfter > result.levelBefore && (
            <p className="mx-auto mt-3 w-fit animate-glow rounded-full bg-reward px-4 py-1 font-display text-lg font-bold text-on-reward">
              Level up! You reached level {result.levelAfter}.
            </p>
          )}
          <div className="mx-auto mt-4 max-w-sm">
            <ProgressBar
              value={lv.intoLevel}
              max={lv.levelSpan}
              label={`Experience toward level ${lv.level + 1}`}
            />
            <p className="mt-1 flex items-center justify-center gap-1 text-xs text-ink-muted">
              <Coin />
              Level {lv.level} · {lv.toNext} XP to level {lv.level + 1}
            </p>
          </div>
        </Panel>
      </div>

      {result.achievements.length > 0 && (
        <Panel className="animate-rise">
          <h2 className="text-xl text-reward-ink">
            Achievement{result.achievements.length > 1 ? "s" : ""} unlocked
          </h2>
          <ul className="mt-3 space-y-3">
            {result.achievements.map((a) => {
              const cosmetic = UNLOCKABLE_COSMETICS.find(
                (c) => c.id === a.rewardCosmetic,
              );
              return (
                <li key={a.id} className="rounded-xl bg-inset/70 p-4">
                  <p className="font-display text-lg text-ink">{a.name}</p>
                  <p className="text-sm text-ink-soft">{a.description}</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    {a.rewardTitle && <>New title: “{a.rewardTitle}”. </>}
                    {cosmetic && <>New item: {cosmetic.name}.</>}
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-ink-muted">
            Equip titles and items on your profile.
          </p>
        </Panel>
      )}

      <Panel className="animate-rise">
        <h2 className="text-xl text-ink">Knowledge mastery</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Mastery grows from correct first answers across different questions,
          and from recall on a later day. Experience points don't count toward
          it.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {los.map((lo) => (
            <li key={lo.id}>
              <MasteryBadge
                id={lo.id}
                level={objectiveMastery(lo, attempts).level}
              />
            </li>
          ))}
        </ul>
      </Panel>

      <div className="flex flex-wrap gap-3">
        {next && (
          <LinkButton to={`lesson/${next.id}`}>
            Next quest: {next.questName}
          </LinkButton>
        )}
        <LinkButton
          to={`campaign/${syllabus}`}
          variant={next ? "secondary" : "primary"}
        >
          Return to the map
        </LinkButton>
        <LinkButton to={`lesson/${lessonId}`} variant="secondary">
          Review the lesson
        </LinkButton>
        <LinkButton to="profile" variant="ghost">
          Profile
        </LinkButton>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, RotateCcw, Check, X, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { questions } from "./questions";
import { hardQuestions } from "./hard-questions";
import { finalQuestions } from "./final-questions";
import { initialRound, scoreRound, missedIds, submitAnswer as submitToRound, advanceRound, retryRound, type Round } from "./quiz-engine";

type Saved = { round: Round; mastered: string[]; firstScore: number | null };
type QuizSetId = "foundation" | "advanced" | "final";
const sets = { foundation: questions, advanced: hardQuestions, final: finalQuestions };
const keys: Record<QuizSetId, string> = { foundation: "la4cs-challenge-v1", advanced: "la4cs-challenge-hard-v1", final: "la4cs-final-50-v1" };
const activeKey = "la4cs-active-set-v2";
const allQuestions = [...questions, ...hardQuestions, ...finalQuestions];
const findQuestion = (id: string) => allQuestions.find((q) => q.id === id)!;
function answerOrder(id: string) {
  let seed = [...id].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 17);
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function isSaved(value: unknown, allIds: string[]): value is Saved {
  if (!value || typeof value !== "object") return false;
  const s = value as Saved;
  return Boolean(s.round && Array.isArray(s.round.ids) && s.round.ids.length > 0 &&
    s.round.ids.every((id) => allIds.includes(id)) && Number.isInteger(s.round.index) &&
    s.round.index >= 0 && s.round.index < s.round.ids.length && s.round.answers && typeof s.round.answers === "object" &&
    Array.isArray(s.mastered) && s.mastered.every((id) => allIds.includes(id)) &&
    (s.firstScore === null || (Number.isInteger(s.firstScore) && s.firstScore >= 0 && s.firstScore <= allIds.length)));
}

export default function Home() {
  const [setId, setSetId] = useState<QuizSetId>("final");
  const activeQuestions = sets[setId];
  const allIds = activeQuestions.map((q) => q.id);
  const correctById = Object.fromEntries(activeQuestions.map((q) => [q.id, q.answer]));
  const score = (value: Round) => scoreRound(value, correctById);
  const [round, setRound] = useState<Round>(() => initialRound(finalQuestions.map((q) => q.id)));
  const [mastered, setMastered] = useState<string[]>([]);
  const [firstScore, setFirstScore] = useState<number | null>(null);
  const [choice, setChoice] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const preferred = localStorage.getItem(activeKey);
      const selectedSet: QuizSetId = preferred === "foundation" || preferred === "advanced" ? preferred : "final";
      setSetId(selectedSet);
      const raw = localStorage.getItem(keys[selectedSet]);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (isSaved(saved, sets[selectedSet].map((q) => q.id))) { setRound(saved.round); setMastered(saved.mastered); setFirstScore(saved.firstScore); }
        else setRound(initialRound(sets[selectedSet].map((q) => q.id)));
      } else setRound(initialRound(sets[selectedSet].map((q) => q.id)));
    } catch { /* Browser storage may be unavailable. */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(keys[setId], JSON.stringify({ round, mastered, firstScore })); localStorage.setItem(activeKey, setId); } catch { /* Session still works. */ }
  }, [round, mastered, firstScore, loaded, setId]);

  function switchSet(nextSet: QuizSetId) {
    if (nextSet === setId) return;
    const ids = sets[nextSet].map((q) => q.id);
    let saved: Saved | null = null;
    try {
      const raw = localStorage.getItem(keys[nextSet]);
      if (raw) { const parsed: unknown = JSON.parse(raw); if (isSaved(parsed, ids)) saved = parsed; }
    } catch { /* Use a new round. */ }
    setSetId(nextSet); setRound(saved?.round ?? initialRound(ids));
    setMastered(saved?.mastered ?? []); setFirstScore(saved?.firstScore ?? null); setChoice("");
  }

  const currentId = round.ids[round.index];
  const question = findQuestion(currentId);
  const order = answerOrder(currentId);
  const answerLetter = "ABCD"[order.indexOf(question.answer)];
  const answered = Object.hasOwn(round.answers, currentId);
  const selected = answered ? String(round.answers[currentId]) : choice;
  const correct = answered && round.answers[currentId] === question.answer;
  const attempted = Object.keys(round.answers).length;
  const missed = missedIds(round, correctById);
  const topics = useMemo(() => [...new Set(activeQuestions.map((q) => q.topic))], [activeQuestions]);

  function submitAnswer(answer: number) {
    if (!Number.isInteger(answer) || answer < 0 || answer > 3 || answered || round.complete) return;
    const next = submitToRound(round, currentId, answer);
    setRound(next);
    if (answer === question.answer) setMastered((ids) => ids.includes(currentId) ? ids : [...ids, currentId]);
    if (round.number === 1 && Object.keys(next.answers).length === allIds.length) setFirstScore(score(next));
  }
  function submit() { if (choice !== "") submitAnswer(Number(choice)); }
  function next() {
    if (!answered) return;
    setChoice("");
    setRound((old) => advanceRound(old));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function retry() {
    if (!round.complete || missed.length === 0) return;
    setRound(retryRound(round, correctById));
    setChoice(""); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function restart() {
    setRound(initialRound(allIds)); setMastered([]); setFirstScore(null); setChoice("");
    try { localStorage.removeItem(keys[setId]); } catch { /* Session still resets. */ }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Browsers supporting WebMCP can use the same actions as the visible controls.
  useEffect(() => {
    type Context = { registerTool: (tool: Record<string, unknown>, options: { signal: AbortSignal }) => void | Promise<void> };
    const context = (document as unknown as { modelContext?: Context }).modelContext;
    if (!context?.registerTool || !loaded) return;
    const lifecycle = new AbortController();
    const register = (tool: Record<string, unknown>) => {
      try { void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => {}); } catch { /* Optional browser API. */ }
    };
    register({ name: "read_quiz_state", title: "Read quiz state", description: "Read the current set, question and progress without revealing the correct answer before submission.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true }, execute: () => ({ set: setId, round: round.number, index: round.index + 1, total: round.ids.length, score: score(round), submitted: answered, complete: round.complete, question: round.complete ? null : { id: currentId, prompt: question.prompt, work: question.work ?? null, choices: order.map((index, i) => ({ letter: "ABCD"[i], text: question.options[index] })) } }) });
    register({ name: "submit_quiz_answer", title: "Submit quiz answer", description: "Submit one A–D answer to the current question and reveal its explanation.", inputSchema: { type: "object", properties: { letter: { type: "string", enum: ["A", "B", "C", "D"] } }, required: ["letter"], additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async (input: unknown) => {
      const letter = (input as { letter?: unknown })?.letter;
      if (typeof letter !== "string" || !"ABCD".includes(letter) || letter.length !== 1 || answered || round.complete) throw new Error("Choose A–D on an unanswered question.");
      const selectedIndex = order["ABCD".indexOf(letter)];
      submitAnswer(selectedIndex);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      return { selected: letter, correct: selectedIndex === question.answer, correctLetter: answerLetter, explanation: question.explanation };
    } });
    register({ name: "advance_quiz", title: "Advance quiz", description: "Move to the next question after seeing the submitted answer, or view round results.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async () => {
      if (!answered || round.complete) throw new Error("Submit the current answer before advancing.");
      const final = round.index + 1 === round.ids.length;
      next(); await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      return { roundComplete: final, nextQuestionId: final ? null : round.ids[round.index + 1] };
    } });
    register({ name: "retry_missed_questions", title: "Retry missed questions", description: "Start another round containing only the questions missed in the completed round.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async () => {
      if (!round.complete || missed.length === 0) throw new Error("Finish a round with missed questions first.");
      const ids = [...missed]; retry(); await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      return { round: round.number + 1, questionIds: ids };
    } });
    return () => lifecycle.abort();
  }, [loaded, setId, round, mastered, firstScore, answered, currentId, question, answerLetter]);

  return <main className="site-shell">
    <header className="topbar"><div className="brand"><span className="brand-symbol" aria-hidden="true">∑</span><span>LA4CS <em>/</em> CHALLENGE</span></div><span className="private-note"><LockKeyhole size={14} aria-hidden="true" /> Private study space</span></header>
    <div className="workspace">
      <aside className="rail" aria-label="Quiz overview">
        <p className="eyebrow">PRACTICE SET {setId === "final" ? "03" : setId === "advanced" ? "02" : "01"}</p><h1>Linear algebra<br /><span>under pressure.</span></h1>
        <p className="rail-copy">{setId === "final" ? "Invented review examples demonstrate the interface without including the original course bank." : `${activeQuestions.length} ${setId === "advanced" ? "advanced, multi-step" : "challenging"} demonstration questions.`} Submit each answer to see the reasoning.</p>
        <div className="scoreboard" aria-label="Score"><div><strong>{score(round)}<small> / {round.ids.length}</small></strong><span>This round</span></div><div><strong>{mastered.length}<small> / {activeQuestions.length}</small></strong><span>Mastered</span></div></div>
        {firstScore !== null && <p className="first-score">First pass: {firstScore} / {activeQuestions.length}</p>}
        <div className="topic-section"><div className="section-label"><span>IN SCOPE</span><span>{setId === "final" ? "CH. 1–7" : "CH. 1–6"}</span></div><ul>{topics.map((topic) => <li key={topic}><span className="topic-mark" />{topic}</li>)}</ul></div>
        <p className="storage-note">Progress is saved in this browser.</p>
      </aside>
      <section className="main-panel" aria-label="Quiz">
        <Tabs value={setId} onValueChange={(value) => switchSet(value as QuizSetId)} className="quiz-tabs">
          <TabsList aria-label="Choose quiz set" className="set-list">
            <TabsTrigger value="foundation" className="set-trigger">Set 01 · Original</TabsTrigger>
            <TabsTrigger value="advanced" className="set-trigger">Set 02 · Harder</TabsTrigger>
            <TabsTrigger value="final" className="set-trigger">Set 03 · Review demo</TabsTrigger>
          </TabsList>
          <TabsContent value={setId} className="set-content">
        <div className="panel-topline"><span>{round.number === 1 ? "FIRST PASS" : "RETRY ROUND " + (round.number - 1)}</span><span>{round.complete ? "ROUND COMPLETE" : "QUESTION " + String(round.index + 1).padStart(2, "0") + " / " + String(round.ids.length).padStart(2, "0")}</span></div>
        <Progress value={attempted / round.ids.length * 100} aria-label={attempted + " of " + round.ids.length + " questions submitted"} className="quiz-progress" />
        {round.complete ? <div className="completion" aria-live="polite">
          <span className="question-kicker">ROUND {String(round.number).padStart(2, "0")} · RESULTS</span>
          <h2>{missed.length === 0 ? "Every question cleared." : "Good work. Focus on the misses."}</h2>
          <p>You scored <strong>{score(round)} / {round.ids.length}</strong> this round. {missed.length === 0 ? "You have no missed questions to retry." : missed.length + (missed.length === 1 ? " question is" : " questions are") + " ready for another attempt."}</p>
          <div className="result-grid">{round.ids.map((id) => { const q = findQuestion(id); const right = round.answers[id] === q.answer; return <div className="result-row" key={id}><span className={"result-icon " + (right ? "right" : "wrong")}>{right ? <Check size={15} /> : <X size={15} />}</span><span>{q.topic}</span><span className="result-state">{right ? "Correct" : "Missed"}</span></div>; })}</div>
          <div className="actions">{missed.length > 0 && <Button onClick={retry} className="primary-action"><RotateCcw size={17} /> Retry {missed.length} missed</Button>}<Button variant="outline" onClick={restart} className="secondary-action">Start fresh</Button></div>
        </div> : <article className="question-card" key={currentId}>
          <div className="question-heading"><span className="question-kicker">{question.topic.toUpperCase()}</span><span className="difficulty">{setId === "final" ? "FINAL REVISION" : setId === "advanced" ? "ADVANCED" : "CHALLENGE"}</span></div>
          <h2>{question.prompt}</h2>{question.work && <pre className="math-block">{question.work}</pre>}
          <div className="answer-heading"><span>SELECT ONE ANSWER</span><span>A–D</span></div>
          <RadioGroup aria-label="Answer choices" value={selected} onValueChange={setChoice} disabled={answered} className="options">
            {order.map((index, displayIndex) => { const option = question.options[index];
              const isCorrect = answered && index === question.answer;
              const isWrong = answered && index === round.answers[currentId] && !correct;
              return <label key={option} className={["option", selected === String(index) ? "selected" : "", isCorrect ? "correct" : "", isWrong ? "incorrect" : ""].join(" ")}>
                <RadioGroupItem value={String(index)} aria-label={"ABCD"[displayIndex] + ". " + option} />
                <span className="option-letter">{"ABCD"[displayIndex]}</span><span className="option-text">{option}</span>
                {isCorrect && <Check className="option-status" size={18} aria-hidden="true" />}{isWrong && <X className="option-status" size={18} aria-hidden="true" />}
              </label>;
            })}
          </RadioGroup>
          {answered && <div className={"explanation " + (correct ? "good" : "bad")} role="status"><p className="explanation-title">{correct ? "Correct." : "Not quite. The answer is " + answerLetter + "."}</p><p>{question.explanation}</p></div>}
          <div className="question-footer"><span className="footer-hint">{answered ? "Explanation revealed" : "Your answer locks on submission"}</span>{answered ? <Button onClick={next} className="primary-action">{round.index + 1 === round.ids.length ? "View results" : "Next question"}<ArrowRight size={18} /></Button> : <Button onClick={submit} disabled={choice === ""} className="primary-action">Submit answer<ArrowRight size={18} /></Button>}</div>
        </article>}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  </main>;
}

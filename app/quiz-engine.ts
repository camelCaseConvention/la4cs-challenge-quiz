export type Round = { ids: string[]; index: number; answers: Record<string, number>; complete: boolean; number: number };
export const initialRound = (ids: string[]): Round => ({ ids, index: 0, answers: {}, complete: false, number: 1 });
export const scoreRound = (round: Round, correct: Record<string, number>) => round.ids.filter((id) => round.answers[id] === correct[id]).length;
export const missedIds = (round: Round, correct: Record<string, number>) => round.ids.filter((id) => Object.hasOwn(round.answers, id) && round.answers[id] !== correct[id]);

export function submitAnswer(round: Round, id: string, answer: number): Round {
  if (round.complete || round.ids[round.index] !== id || Object.hasOwn(round.answers, id) || !Number.isInteger(answer) || answer < 0 || answer > 3) {
    throw new Error("The current question needs one unsubmitted A–D answer.");
  }
  return { ...round, answers: { ...round.answers, [id]: answer } };
}

export function advanceRound(round: Round): Round {
  const id = round.ids[round.index];
  if (round.complete || !Object.hasOwn(round.answers, id)) throw new Error("Submit before advancing.");
  return round.index + 1 < round.ids.length ? { ...round, index: round.index + 1 } : { ...round, complete: true };
}

export function retryRound(round: Round, correct: Record<string, number>): Round {
  const missed = missedIds(round, correct);
  if (!round.complete || missed.length === 0) throw new Error("No missed questions in a completed round.");
  return { ids: missed, index: 0, answers: {}, complete: false, number: round.number + 1 };
}

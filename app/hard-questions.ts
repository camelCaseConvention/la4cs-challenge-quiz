import type { Question } from "./questions";
export const hardQuestions: Question[] = [
  {
    "id": "demo-advanced",
    "topic": "Fabricated demonstration",
    "prompt": "A fictional box holds six tokens and already contains four. How much capacity remains?",
    "options": [
      "One",
      "Two",
      "Three",
      "Four"
    ],
    "answer": 1,
    "explanation": "Six minus four leaves two spaces."
  }
];

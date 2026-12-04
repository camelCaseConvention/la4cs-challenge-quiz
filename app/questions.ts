export type Question = {
  id: string;
  topic: string;
  prompt: string;
  work?: string;
  options: [string, string, string, string];
  answer: number;
  explanation: string;
};


// Invented demonstration question.
export const questions: Question[] = [
  {
    "id": "demo-foundation",
    "topic": "Fabricated demonstration",
    "prompt": "A fictional courier has 17 red parcels and 24 blue parcels. What is the total?",
    "options": [
      "41",
      "40",
      "42",
      "39"
    ],
    "answer": 0,
    "explanation": "Seventeen plus twenty-four equals forty-one."
  }
];

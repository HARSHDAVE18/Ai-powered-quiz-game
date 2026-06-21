/* ===========================================================
   QUIZ LAB — quiz data
   =========================================================== */
const QUESTIONS = [
  {
    question: "What is the chemical symbol for gold?",
    options: ["Au", "Ag", "Gd", "Go"],
    correctIndex: 0,
  },
  {
    question: "Which is the largest desert in the world by total area?",
    options: ["Sahara Desert", "Arabian Desert", "Gobi Desert", "Antarctic Desert"],
    correctIndex: 3,
  },
  {
    question: "In which year did World War II end?",
    options: ["1943", "1945", "1947", "1950"],
    correctIndex: 1,
  },
  {
    question: 'What does the computing term "CPU" stand for?',
    options: [
      "Central Processing Unit",
      "Computer Personal Unit",
      "Central Program Utility",
      "Core Processing Unit",
    ],
    correctIndex: 0,
  },
  {
    question: "What is the value of pi, rounded to two decimal places?",
    options: ["3.41", "3.14", "3.12", "3.16"],
    correctIndex: 1,
  },
  {
    question: "How many chambers does the human heart have?",
    options: ["2", "3", "4", "5"],
    correctIndex: 2,
  },
  {
    question: "Which planet is closest to the Sun?",
    options: ["Mercury", "Venus", "Earth", "Mars"],
    correctIndex: 0,
  },
  {
    question: "What is the largest ocean on Earth by surface area?",
    options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
    correctIndex: 3,
  },
];

const LETTERS = ["A", "B", "C", "D"];
const POINTS_FULL = 10;
const POINTS_WITH_HINT = 6;

/* ===========================================================
   State
   =========================================================== */
let state = {
  index: 0,
  score: 0,
  correctCount: 0,
  hintsUsed: 0,
  hintUsedThisQuestion: false,
  answeredThisQuestion: false,
};

/* ===========================================================
   DOM refs
   =========================================================== */
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const endScreen = document.getElementById("end-screen");

const startBtn = document.getElementById("start-btn");
const skipBtn = document.getElementById("skip-btn");
const nextBtn = document.getElementById("next-btn");
const restartBtn = document.getElementById("restart-btn");

const progressTrack = document.getElementById("progress-track");
const scoreValue = document.getElementById("score-value");
const qWatermark = document.getElementById("q-watermark");
const qMeta = document.getElementById("q-meta");
const qText = document.getElementById("q-text");
const optionsEl = document.getElementById("options");

const hintZone = document.getElementById("hint-zone");
const hintLoading = document.getElementById("hint-loading");
const hintCard = document.getElementById("hint-card");
const hintText = document.getElementById("hint-text");

const feedbackEl = document.getElementById("feedback");

/* ===========================================================
   Init
   =========================================================== */
buildProgressDots();

startBtn.addEventListener("click", () => {
  startScreen.hidden = true;
  quizScreen.hidden = false;
  renderQuestion();
});

skipBtn.addEventListener("click", () => goToNext());
nextBtn.addEventListener("click", () => goToNext());
restartBtn.addEventListener("click", resetQuiz);

/* ===========================================================
   Progress dots
   =========================================================== */
function buildProgressDots() {
  progressTrack.innerHTML = "";
  QUESTIONS.forEach(() => {
    const dot = document.createElement("span");
    dot.className = "dot";
    progressTrack.appendChild(dot);
  });
}

function updateProgressDots() {
  const dots = progressTrack.querySelectorAll(".dot");
  dots.forEach((dot, i) => {
    dot.classList.toggle("done", i < state.index);
    dot.classList.toggle("current", i === state.index);
  });
}

/* ===========================================================
   Render question
   =========================================================== */
function renderQuestion() {
  const q = QUESTIONS[state.index];

  state.hintUsedThisQuestion = false;
  state.answeredThisQuestion = false;

  updateProgressDots();
  scoreValue.textContent = state.score;

  qWatermark.textContent = String(state.index + 1).padStart(2, "0");
  qMeta.textContent = `Question ${state.index + 1} of ${QUESTIONS.length}`;
  qText.textContent = q.question;

  optionsEl.innerHTML = "";
  q.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    btn.type = "button";
    btn.innerHTML = `<span class="opt-letter">${LETTERS[i]}</span><span>${opt}</span>`;
    btn.addEventListener("click", () => handleAnswer(i, btn));
    optionsEl.appendChild(btn);
  });

  hintZone.hidden = true;
  hintLoading.hidden = true;
  hintCard.hidden = true;
  hintText.textContent = "";

  feedbackEl.hidden = true;
  feedbackEl.textContent = "";
  feedbackEl.className = "feedback";

  nextBtn.hidden = true;
  skipBtn.hidden = false;
}

/* ===========================================================
   Handle answer click
   =========================================================== */
function handleAnswer(selectedIndex, btnEl) {
  if (state.answeredThisQuestion) return;

  const q = QUESTIONS[state.index];
  const isCorrect = selectedIndex === q.correctIndex;
  const allOptionButtons = Array.from(optionsEl.children);

  if (isCorrect) {
    state.answeredThisQuestion = true;
    btnEl.classList.add("correct");
    allOptionButtons.forEach((b) => (b.disabled = true));

    const earned = state.hintUsedThisQuestion ? POINTS_WITH_HINT : POINTS_FULL;
    state.score += earned;
    state.correctCount += 1;
    scoreValue.textContent = state.score;

    feedbackEl.hidden = false;
    feedbackEl.className = "feedback is-correct";
    feedbackEl.textContent = state.hintUsedThisQuestion
      ? `Correct — +${earned} points (hint used).`
      : `Correct — +${earned} points, nice instinct.`;

    skipBtn.hidden = true;
    nextBtn.hidden = false;
    nextBtn.focus();
  } else {
    btnEl.classList.add("wrong");
    btnEl.disabled = true;
    btnEl.classList.add("locked-out");
    fetchAiHint(q, q.options[selectedIndex]);
  }
}

/* ===========================================================
   AI hint — calls the Anthropic API
   =========================================================== */
async function fetchAiHint(question, wrongChoice) {
  hintZone.hidden = false;
  hintCard.hidden = true;
  hintLoading.hidden = false;
  state.hintsUsed += 1;
  state.hintUsedThisQuestion = true;

  const prompt = `You are a friendly, encouraging quiz tutor.
A learner answered a trivia question incorrectly. Help them reason their way to the right answer WITHOUT stating it directly or naming the correct option letter.

Question: "${question.question}"
Options: ${question.options.map((o, i) => `${LETTERS[i]}) ${o}`).join(", ")}
The learner incorrectly chose: "${wrongChoice}"
The correct answer (for your reference only, do not reveal it outright): "${question.options[question.correctIndex]}"

Write a single short hint, 1-2 sentences, max 35 words. Be warm and encouraging. Nudge their reasoning toward the correct option without naming it. Do not use the words "correct answer".`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) throw new Error(`API responded with ${response.status}`);

    const data = await response.json();
    const textBlock = (data.content || []).find((block) => block.type === "text");
    const hint = textBlock && textBlock.text ? textBlock.text.trim() : null;

    showHint(hint || fallbackHint(question));
  } catch (err) {
    console.error("AI hint request failed:", err);
    showHint(fallbackHint(question));
  }
}

function fallbackHint(question) {
  return "The AI tutor is offline right now — try eliminating the options you're most confident are wrong, then take your best shot at what's left.";
}

function showHint(text) {
  hintLoading.hidden = true;
  hintText.textContent = text;
  hintCard.hidden = false;

  feedbackEl.hidden = false;
  feedbackEl.className = "feedback is-wrong";
  feedbackEl.textContent = "Not quite — read the hint above and try again.";
}

/* ===========================================================
   Navigation
   =========================================================== */
function goToNext() {
  state.index += 1;
  if (state.index >= QUESTIONS.length) {
    showEndScreen();
  } else {
    renderQuestion();
  }
}

/* ===========================================================
   End screen
   =========================================================== */
function showEndScreen() {
  quizScreen.hidden = true;
  endScreen.hidden = false;

  document.getElementById("final-score").textContent = state.score;
  document.getElementById("final-correct").textContent = `${state.correctCount}/${QUESTIONS.length}`;
  document.getElementById("final-hints").textContent = state.hintsUsed;

  const pct = state.correctCount / QUESTIONS.length;
  let message;
  if (pct === 1 && state.hintsUsed === 0) {
    message = "Clean sweep, no hints needed. The lab is impressed.";
  } else if (pct === 1) {
    message = "A perfect run with a little help from the AI tutor — that still counts.";
  } else if (pct >= 0.6) {
    message = "Solid showing. A few more reps and you'll be running the lab.";
  } else {
    message = "Every wrong answer was a hint earned — run it back and watch the score climb.";
  }
  document.getElementById("end-message").textContent = message;
}

function resetQuiz() {
  state = {
    index: 0,
    score: 0,
    correctCount: 0,
    hintsUsed: 0,
    hintUsedThisQuestion: false,
    answeredThisQuestion: false,
  };
  endScreen.hidden = true;
  startScreen.hidden = false;
}

// --- Icon Sets ----------------------------------------------------------
const ICON_SETS = [
  { name: "Buah", icons: ["🍓", "🍉", "🍑", "🍒", "🍇", "🍍", "🍋", "🥝"] },
  { name: "Hewan", icons: ["🐶", "🐱", "🦊", "🐼", "🐵", "🦁", "🐷", "🐸"] },
  { name: "Makanan", icons: ["🍔", "🍕", "🌭", "🍟", "🥐", "🍜", "🍩", "🍦"] },
];

// --- State -------------------------------------------------------------
let state = {
  setIndex: 0,
  deck: [],
  flipped: [],
  matched: new Set(),
  moves: 0,
  startedAt: null,
  timerId: null,
  finished: false,
};
let clickingLocked = false;

const $grid = document.getElementById("grid");
const $time = document.getElementById("time");
const $moves = document.getElementById("moves");
const $best = document.getElementById("best");
const $restart = document.getElementById("restartBtn");
const $swap = document.getElementById("swapBtn");

// --- Helpers -----------------------------------------------------------
const fmt = (s) => {
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const sec = Math.floor(s % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${sec}`;
};

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function bestKey() {
  return `mem-best-${ICON_SETS[state.setIndex].name}`;
}

function loadBest() {
  const v = localStorage.getItem(bestKey());
  $best.textContent = v ? fmt(Number(v)) : "—";
}

function saveBest(seconds) {
  const key = bestKey();
  const prev = Number(localStorage.getItem(key) || Infinity);
  if (seconds < prev) {
    localStorage.setItem(key, String(seconds));
    loadBest();
  }
}

function updateStats() {
  if (!state.startedAt) return;
  const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
  $time.textContent = fmt(seconds);
  $moves.textContent = state.moves;
}

// --- Render Grid -------------------------------------------------------
function render() {
  $grid.innerHTML = "";
  state.deck.forEach((card, idx) => {
    const isFlipped = state.flipped.includes(idx) || state.matched.has(idx);
    const isMatched = state.matched.has(idx);

    const $card = document.createElement("button");
    $card.className = `card${isFlipped ? " flipped" : ""}${
      isMatched ? " matched" : ""
    }`;
    $card.dataset.index = String(idx);

    const $inner = document.createElement("div");
    $inner.className = "inner";

    const $back = document.createElement("div");
    $back.className = "face back";
    $back.textContent = "❓";

    const $front = document.createElement("div");
    $front.className = "face front";
    $front.textContent = card.icon;

    $inner.appendChild($back);
    $inner.appendChild($front);
    $card.appendChild($inner);

    $card.addEventListener("click", onCardClick);
    $grid.appendChild($card);
  });
}

// --- Card Click --------------------------------------------------------
function onCardClick(e) {
  if (clickingLocked) return;
  const idx = Number(e.currentTarget.dataset.index);
  if (state.flipped.includes(idx) || state.matched.has(idx)) return;

  // --- Start timer on first click ---
  if (!state.startedAt) {
    state.startedAt = Date.now();
    state.timerId = setInterval(updateStats, 1000);
  }

  state.flipped.push(idx);
  render();

  if (state.flipped.length === 2) {
    state.moves += 1;
    updateStats();
    clickingLocked = true;

    const [a, b] = state.flipped;
    const iconA = state.deck[a].icon;
    const iconB = state.deck[b].icon;

    setTimeout(
      () => {
        if (iconA === iconB) {
          state.matched.add(a);
          state.matched.add(b);
        }
        state.flipped = [];
        render();
        clickingLocked = false;
        checkFinish();
      },
      iconA === iconB ? 250 : 650
    );
  }
}

// --- Finish Check ------------------------------------------------------
function checkFinish() {
  if (state.matched.size === state.deck.length && !state.finished) {
    state.finished = true;
    clearInterval(state.timerId);
    const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
    saveBest(seconds);
    document.title = `✅ Selesai dalam ${fmt(seconds)}!`;

    showWinAnimation();
  }
}

// --- Reset Game --------------------------------------------------------
function resetGame(first = false) {
  const icons = ICON_SETS[state.setIndex].icons;
  state.deck = shuffle([...icons, ...icons]).map((icon) => ({ icon }));
  state.flipped = [];
  state.matched = new Set();
  state.moves = 0;
  state.finished = false;
  state.startedAt = null;
  clearInterval(state.timerId);
  state.timerId = null;
  $time.textContent = "00:00";
  $moves.textContent = "0";
  render();
}

// --- Events ------------------------------------------------------------
$restart.addEventListener("click", () => resetGame(true));
$swap.addEventListener("click", () => {
  state.setIndex = (state.setIndex + 1) % ICON_SETS.length;
  document.title = `Memory — ${ICON_SETS[state.setIndex].name}`;
  resetGame(true);
});

// --- Boot --------------------------------------------------------------
resetGame(true);
loadBest();

function showWinAnimation() {
  // Overlay Menang
  const overlay = document.createElement("div");
  overlay.className = "win-overlay";

  const msg = document.createElement("div");
  msg.className = "win-message";
  msg.textContent = "🎉 Kamu Menang! 🎉";

  overlay.appendChild(msg);
  document.body.appendChild(overlay);

  // Hapus overlay setelah 3 detik
  setTimeout(() => {
    overlay.remove();
  }, 3000);

  // Konfeti
  for (let i = 0; i < 50; i++) {
    const confetti = document.createElement("div");
    confetti.className = "confetti";
    confetti.style.left = Math.random() * window.innerWidth + "px";
    confetti.style.setProperty("--color", randomColor());
    confetti.style.animationDuration = 2 + Math.random() * 2 + "s";
    document.body.appendChild(confetti);

    setTimeout(() => confetti.remove(), 4000);
  }
}

function randomColor() {
  const colors = ["#facc15", "#22c55e", "#3b82f6", "#ef4444", "#e879f9"];
  return colors[Math.floor(Math.random() * colors.length)];
}

document.querySelectorAll(".color-switch .dot").forEach((dot) => {
  dot.addEventListener("click", () => {
    let newGradient = dot.getAttribute("data-gradient");
    let newBtnColor = dot.getAttribute("data-btn");

    // ganti background body
    document.body.style.background = newGradient;

    // ganti warna tombol mulai ulang
    let restartBtn = document.querySelector(".btn#restartBtn");
    if (restartBtn) {
      restartBtn.style.backgroundColor = newBtnColor;
      restartBtn.style.color = "#fff"; // biar teksnya kontras
    }
  });
});
document.querySelectorAll(".color-switch .dot").forEach(dot => {
  dot.addEventListener("click", () => {
    document.documentElement.style.setProperty("--bg", dot.dataset.bg);
    document.documentElement.style.setProperty("--accent", dot.dataset.accent);
    document.documentElement.style.setProperty("--grad1", dot.dataset.grad1);
    document.documentElement.style.setProperty("--grad2", dot.dataset.grad2);
  });
});

const themes = {
  red: {
    "--panel": "#2a0f0f",
  },
  green: {
    "--panel": "#2a1f0f",
  },
  yellow: {
    "--panel": "#0f2a1a",
  },
};
const themeKeys = Object.keys(themes);
let currentTheme = 0;

function applyTheme(themeName) {
  const theme = themes[themeName];
  for (let key in theme) {
    document.documentElement.style.setProperty(key, theme[key]);
  }
}

document.querySelectorAll(".color-switch .dot").forEach((dot) => {
  dot.addEventListener("click", () => {
    applyTheme(themeKeys[currentTheme]);
    currentTheme = (currentTheme + 1) % themeKeys.length;
  });
});



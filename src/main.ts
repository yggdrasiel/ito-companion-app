import QRCode from "qrcode";
import {
  connectToRoom,
  disconnectFromRoom,
  sendMessage,
  subscribeState,
  subscribeEvent,
  subscribeError,
  getState,
  sessionId,
  type GameState,
} from "./socket";
import {
  PLAYER_COLORS,
  getColorOption,
  evaluateTableOrder,
  type PlayerColorId,
  type ItoCard,
} from "./game";
import { ITO_PROMPTS, PROMPT_CATEGORIES, type PromptCategory } from "./prompts";
import {
  loadSavedRounds,
  saveRoundRecord,
  deleteSavedRound,
  clearSavedRounds,
  formatRoundSummaryText,
} from "./history";
import { fireConfetti } from "./confetti";

// App Root
const app = document.getElementById("app")!;

// Local UI state
const PLAYER_NAME_KEY = "ito_player_name";
let localPlayerName = localStorage.getItem(PLAYER_NAME_KEY) || "";
const hiddenCards = new Set<string>();
const draftClues = new Map<string, string>();
let selectedCardForPlacement: string | null = null;
let lastSavedRoundId = "";
let activePromptModal: "none" | "list" | "custom" = "none";
let promptSearchQuery = "";
let promptCategoryFilter: "All" | PromptCategory = "All";

// ==========================================
// Inline Twisty Thread SVGs (ito aesthetic)
// ==========================================

const BG_THREADS_SVG = `
<svg class="bg-threads" viewBox="0 0 480 900" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
  <path d="M-40 120 C 80 40, 140 240, 260 150 C 370 70, 410 210, 520 140" stroke="#e63946" stroke-width="2" stroke-linecap="round" opacity="0.28"/>
  <path d="M-30 430 C 120 350, 90 540, 250 470 C 390 410, 360 560, 510 490" stroke="#2a9d8f" stroke-width="2" stroke-linecap="round" opacity="0.24"/>
  <path d="M-20 760 C 100 690, 190 840, 310 750 C 400 685, 440 810, 520 770" stroke="#f48c06" stroke-width="2" stroke-linecap="round" opacity="0.26"/>
</svg>
`;

const LOGO_THREAD_SVG = `
<svg class="ito-logo-thread" viewBox="0 0 36 26" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 18 C 9 4, 17 24, 23 9 C 26 2, 31 12, 34 8" stroke="#e63946" stroke-width="3" stroke-linecap="round"/>
  <circle cx="3" cy="18" r="2.2" fill="#18181b"/>
  <circle cx="34" cy="8" r="2.2" fill="#18181b"/>
</svg>
`;

const HERO_THREAD_SVG = `
<svg class="hero-thread-svg" viewBox="0 0 220 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 18 C 34 2, 52 30, 84 14 C 112 0, 134 30, 166 13 C 184 4, 198 20, 214 12" stroke="#e63946" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M18 24 C 54 12, 82 28, 118 16 C 150 5, 176 26, 204 18" stroke="#2a9d8f" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>
</svg>
`;

const SCALE_THREAD_SVG = `
<svg class="prompt-scale-line" viewBox="0 0 180 16" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
  <path d="M2 8 C 24 2, 42 14, 68 8 C 94 2, 114 14, 140 8 C 156 4, 168 11, 178 8" stroke="#cfc7b8" stroke-width="2.2" stroke-linecap="round"/>
</svg>
`;

const SPINE_THREAD_SVG = `
<svg class="table-thread-spine" viewBox="0 0 14 200" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
  <path d="M7 2 C 13 28, 1 56, 7 84 C 13 112, 1 140, 7 168 C 11 182, 5 192, 7 198" stroke="#cfc7b8" stroke-width="2.4" stroke-linecap="round"/>
</svg>
`;

function cardThreadBgSvg(hex: string): string {
  return `
    <svg class="ito-card-thread-bg" viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
      <path d="M-20 40 C 50 -10, 90 120, 175 65 C 245 20, 265 135, 345 75" stroke="${hex}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-15 145 C 75 95, 115 190, 210 125 C 275 80, 290 165, 340 130" stroke="${hex}" stroke-width="3.5" stroke-linecap="round"/>
    </svg>
  `;
}

// ==========================================
// Utilities
// ==========================================

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showBanner(
  tone: "info" | "success" | "error",
  icon: string,
  title: string,
  subtitle: string
) {
  let container = document.getElementById("live-reaction-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "live-reaction-container";
    document.body.appendChild(container);
  }

  Array.from(container.children).forEach((child) => {
    child.classList.add("exit");
    setTimeout(() => child.remove(), 220);
  });

  const banner = document.createElement("div");
  banner.className = `reaction-banner reaction-${tone}`;
  banner.innerHTML = `
    <div class="reaction-icon">${icon}</div>
    <div class="reaction-text">
      <div class="reaction-title">${escapeHtml(title)}</div>
      <div class="reaction-subtitle">${escapeHtml(subtitle)}</div>
    </div>
  `;

  banner.addEventListener("click", () => {
    banner.classList.add("exit");
    setTimeout(() => banner.remove(), 220);
  });

  container.appendChild(banner);

  setTimeout(() => {
    if (banner.parentNode) {
      banner.classList.add("exit");
      setTimeout(() => banner.remove(), 220);
    }
  }, 2800);
}

function triggerScreenShake() {
  document.body.classList.remove("screen-shake");
  void document.body.offsetWidth;
  document.body.classList.add("screen-shake");
  setTimeout(() => document.body.classList.remove("screen-shake"), 580);
}

function autoSaveDigitalRound(state: GameState) {
  if (
    state.mode !== "digital" ||
    state.phase !== "ROUND_COMPLETE" ||
    !state.roundId ||
    state.roundId === lastSavedRoundId
  ) {
    return;
  }

  const { outOfOrderIds, isPerfect } = evaluateTableOrder(
    state.tableOrder,
    state.cards
  );

  const cards = state.tableOrder
    .map((cardId) => state.cards[cardId])
    .filter((c): c is ItoCard => Boolean(c))
    .map((c) => {
      const owner = state.players[c.ownerId];
      return {
        playerName: owner?.name || "Unknown",
        playerColor: owner?.color || "coral",
        clue: c.clue,
        number: c.number,
        outOfOrder: outOfOrderIds.has(c.id),
      };
    });

  saveRoundRecord({
    id: state.roundId,
    savedAt: new Date().toISOString(),
    roomCode: state.roomCode,
    promptText: state.prompt.text,
    lowLabel: state.prompt.lowLabel,
    highLabel: state.prompt.highLabel,
    isPerfect,
    cards,
  });

  lastSavedRoundId = state.roundId;
}

// ==========================================
// Initialization & Listeners
// ==========================================

function init() {
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get("room");

  if (roomParam) {
    renderJoinScreen(roomParam.toUpperCase());
  } else {
    renderHomeScreen();
  }

  subscribeState((state) => {
    if (state.phase === "ROUND_COMPLETE") {
      autoSaveDigitalRound(state);
    }
    if (state.phase !== "PLAYING") {
      selectedCardForPlacement = null;
    }
    if (state.phase === "LOBBY") {
      hiddenCards.clear();
      draftClues.clear();
    }
    renderApp(state);
  });

  subscribeError((errorMessage) => {
    const nameErrorElem =
      document.getElementById("name-error-msg") ||
      document.getElementById("join-error-msg");
    const nameInput = (document.getElementById("player-name") ||
      document.getElementById("join-name")) as HTMLInputElement | null;

    if (nameErrorElem && nameInput) {
      nameErrorElem.textContent = `⚠️ ${errorMessage}`;
      nameErrorElem.style.display = "flex";
      nameInput.classList.add("input-error");
      nameInput.focus();
      nameInput.select();
    } else {
      showBanner("error", "⚠️", "Notice", errorMessage);
    }
  });

  subscribeEvent((event) => {
    if (event.type === "CARD_REVEALED") {
      const { number, outOfOrder, isComplete, isPerfect } = event.payload;
      if ("vibrate" in navigator) {
        navigator.vibrate(outOfOrder ? [50, 40, 80] : 40);
      }

      if (outOfOrder) {
        triggerScreenShake();
        showBanner(
          "error",
          "💥",
          `Out of Order! (#${number})`,
          "That card was lower than a previous card."
        );
      } else if (isComplete && isPerfect) {
        fireConfetti(2600);
        showBanner(
          "success",
          "🎉",
          "Perfect Order!",
          "Every single card lined up from lowest to highest!"
        );
      }
    }
  });
}

// ==========================================
// Screen Router
// ==========================================

function renderApp(state: GameState | null) {
  if (!state) return;

  // Preserve active clue input focus across live SYNC_STATE updates
  const activeEl = document.activeElement as HTMLElement | null;
  const focusedClueCardId = activeEl?.dataset?.clueInput || null;
  const selectionStart =
    activeEl instanceof HTMLInputElement ? activeEl.selectionStart : null;

  // Don't interrupt the host while they are typing inside the prompt picker modal
  if (activePromptModal !== "none") {
    return;
  }

  switch (state.phase) {
    case "LOBBY":
      void renderLobbyScreen(state);
      break;
    case "PLAYING":
      if (state.mode === "physical") {
        renderPhysicalRoundScreen(state);
      } else {
        renderDigitalRoundScreen(state);
      }
      break;
    case "REVEALING":
    case "ROUND_COMPLETE":
      renderDigitalRoundScreen(state);
      break;
  }

  if (focusedClueCardId) {
    const restored = document.querySelector<HTMLInputElement>(
      `input[data-clue-input="${focusedClueCardId}"]`
    );
    if (restored) {
      restored.focus();
      if (selectionStart !== null) {
        restored.setSelectionRange(selectionStart, selectionStart);
      }
    }
  }
}

// ------------------------------------------
// 1. Home Screen
// ------------------------------------------

function renderHomeScreen() {
  const savedCount = loadSavedRounds().length;

  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <div class="ito-logo">${LOGO_THREAD_SVG}<span>ito</span></div>
      <button id="btn-open-history" class="btn btn-secondary btn-sm">
        📖 Past Games${savedCount > 0 ? ` (${savedCount})` : ""}
      </button>
    </header>

    <main class="screen">
      <div class="hero-box">
        <h1 class="hero-wordmark">ito</h1>
        ${HERO_THREAD_SVG}
        <p class="hero-subtitle">Cooperative 1–100 number party game companion</p>
      </div>

      <div class="card">
        <div class="input-group">
          <label class="input-label" for="player-name">Your Name <span class="required-mark">*</span></label>
          <input
            id="player-name"
            class="text-input"
            placeholder="e.g. Alex"
            value="${escapeHtml(localPlayerName)}"
            maxlength="16"
          />
          <div id="name-error-msg" class="input-error-msg" style="display: none;"></div>
        </div>

        <button id="btn-host" class="btn btn-primary btn-full">
          Host New Room
        </button>

        <div style="text-align: center; color: var(--ink-muted); font-size: 0.82rem; font-weight: 700;">
          — OR —
        </div>

        <div class="input-group">
          <label class="input-label" for="room-code-input">4-Letter Room Code</label>
          <input
            id="room-code-input"
            class="text-input"
            placeholder="ABCD"
            maxlength="4"
            style="text-transform: uppercase; letter-spacing: 0.18em; font-size: 1.25rem; text-align: center;"
          />
          <div id="room-error-msg" class="input-error-msg" style="display: none;"></div>
        </div>

        <button id="btn-join" class="btn btn-secondary btn-full">
          Join Existing Room
        </button>
      </div>
    </main>
  `;

  const nameInput = document.getElementById("player-name") as HTMLInputElement;
  const roomInput = document.getElementById("room-code-input") as HTMLInputElement;
  const nameErrorMsg = document.getElementById("name-error-msg") as HTMLDivElement;
  const roomErrorMsg = document.getElementById("room-error-msg") as HTMLDivElement;

  function clearErrors() {
    nameInput.classList.remove("input-error");
    roomInput.classList.remove("input-error");
    nameErrorMsg.style.display = "none";
    roomErrorMsg.style.display = "none";
  }

  function showNameError(msg: string) {
    nameInput.classList.add("input-error");
    nameErrorMsg.textContent = `⚠️ ${msg}`;
    nameErrorMsg.style.display = "flex";
    nameInput.focus();
  }

  function showRoomError(msg: string) {
    roomInput.classList.add("input-error");
    roomErrorMsg.textContent = `⚠️ ${msg}`;
    roomErrorMsg.style.display = "flex";
    roomInput.focus();
  }

  nameInput.addEventListener("input", () => {
    nameInput.classList.remove("input-error");
    nameErrorMsg.style.display = "none";
  });

  roomInput.addEventListener("input", () => {
    roomInput.classList.remove("input-error");
    roomErrorMsg.style.display = "none";
  });

  function handleHost() {
    clearErrors();
    const name = nameInput.value.trim().replace(/\s+/g, " ");
    if (!name) {
      showNameError("Please enter your name to host a room.");
      return;
    }
    localPlayerName = name;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    const roomCode = generateRoomCode();
    connectToRoom(roomCode, name, true);
  }

  function handleJoin() {
    clearErrors();
    const name = nameInput.value.trim().replace(/\s+/g, " ");
    if (!name) {
      showNameError("Please enter your name to join a room.");
      return;
    }
    const room = roomInput.value.trim().toUpperCase();
    if (room.length !== 4) {
      showRoomError("Please enter a valid 4-letter room code.");
      return;
    }
    localPlayerName = name;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    connectToRoom(room, name);
  }

  document.getElementById("btn-host")?.addEventListener("click", handleHost);
  document.getElementById("btn-join")?.addEventListener("click", handleJoin);
  document.getElementById("btn-open-history")?.addEventListener("click", () => {
    renderHistoryScreen("home");
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (roomInput.value.trim()) handleJoin();
      else handleHost();
    }
  });

  roomInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleJoin();
  });
}

// ------------------------------------------
// 2. Direct Join Screen (?room=XXXX)
// ------------------------------------------

function renderJoinScreen(prefilledRoom: string) {
  const safeRoom = escapeHtml(prefilledRoom);
  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <div class="ito-logo">${LOGO_THREAD_SVG}<span>ito</span></div>
      <span class="room-tag">${safeRoom}</span>
    </header>

    <main class="screen">
      <div class="hero-box">
        <h1 class="hero-wordmark" style="font-size: 2.4rem;">Join Room</h1>
        ${HERO_THREAD_SVG}
        <p class="hero-subtitle">You're joining room <strong>${safeRoom}</strong></p>
      </div>

      <div class="card">
        <div class="input-group">
          <label class="input-label" for="join-name">Your Name <span class="required-mark">*</span></label>
          <input
            id="join-name"
            class="text-input"
            placeholder="e.g. Alex"
            value="${escapeHtml(localPlayerName)}"
            maxlength="16"
            autofocus
          />
          <div id="join-error-msg" class="input-error-msg" style="display: none;"></div>
        </div>

        <button id="btn-confirm-join" class="btn btn-primary btn-full">
          Enter Room
        </button>

        <button id="btn-back-home" class="btn btn-secondary btn-full">
          ← Back to Home
        </button>
      </div>
    </main>
  `;

  const nameInput = document.getElementById("join-name") as HTMLInputElement;
  const joinErrorMsg = document.getElementById("join-error-msg") as HTMLDivElement;

  function showJoinError(msg: string) {
    nameInput.classList.add("input-error");
    joinErrorMsg.textContent = `⚠️ ${msg}`;
    joinErrorMsg.style.display = "flex";
    nameInput.focus();
  }

  nameInput.addEventListener("input", () => {
    nameInput.classList.remove("input-error");
    joinErrorMsg.style.display = "none";
  });

  function confirmJoin() {
    nameInput.classList.remove("input-error");
    joinErrorMsg.style.display = "none";

    const name = nameInput.value.trim().replace(/\s+/g, " ");
    if (!name) {
      showJoinError("Please enter your name to join.");
      return;
    }
    localPlayerName = name;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    connectToRoom(prefilledRoom, name);
  }

  document.getElementById("btn-confirm-join")?.addEventListener("click", confirmJoin);
  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") confirmJoin();
  });
  document.getElementById("btn-back-home")?.addEventListener("click", () => {
    window.history.replaceState({}, "", window.location.pathname);
    renderHomeScreen();
  });
}

// ------------------------------------------
// 3. Past Games History Screen (Local Storage)
// ------------------------------------------

function renderHistoryScreen(returnTo: "home" | "lobby") {
  const rounds = loadSavedRounds();

  const cardsHtml =
    rounds.length === 0
      ? `
        <div class="card" style="text-align: center; padding: 32px 18px;">
          <div style="font-size: 2rem;">🧵</div>
          <h3>No Saved Games Yet</h3>
          <p style="color: var(--ink-secondary); font-size: 0.9rem;">
            Completed <strong>Digital Table</strong> rounds are automatically saved here on your device.
          </p>
        </div>
      `
      : rounds
          .map((r) => {
            const dateStr = new Date(r.savedAt).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            });
            const rowsHtml = r.cards
              .map((c, idx) => {
                const col = getColorOption(c.playerColor);
                return `
                  <div class="history-row ${c.outOfOrder ? "bad" : ""}" style="--row-color: ${col.hex};">
                    <div style="min-width: 0; flex: 1;">
                      <strong>${idx + 1}. ${escapeHtml(c.playerName)}</strong>
                      ${
                        c.clue
                          ? `<span style="color: var(--ink-secondary);"> — "${escapeHtml(c.clue)}"</span>`
                          : `<span style="color: var(--ink-muted); font-style: italic;"> (no clue)</span>`
                      }
                    </div>
                    <strong style="font-family: var(--font-display); font-size: 1rem; color: ${
                      c.outOfOrder ? "var(--accent-red)" : col.hex
                    }; flex-shrink: 0;">
                      #${c.number}${c.outOfOrder ? " ✕" : ""}
                    </strong>
                  </div>
                `;
              })
              .join("");

            return `
              <div class="history-card">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                  <div>
                    <div style="font-size: 0.74rem; color: var(--ink-muted); font-weight: 700;">
                      ${escapeHtml(dateStr)} · Room ${escapeHtml(r.roomCode)}
                    </div>
                    <h3 style="font-size: 1.05rem; margin-top: 2px;">${escapeHtml(r.promptText)}</h3>
                  </div>
                  <span class="badge ${r.isPerfect ? "badge-ready" : "badge-away"}">
                    ${r.isPerfect ? "Perfect" : "Out of Order"}
                  </span>
                </div>
                <div style="display: flex; flex-direction: column; gap: 5px;">
                  ${rowsHtml}
                </div>
                <div style="display: flex; gap: 8px; justify-content: flex-end;">
                  <button class="btn btn-secondary btn-sm" data-copy-round="${escapeHtml(r.id)}">
                    Copy Summary
                  </button>
                  <button class="btn btn-ghost btn-sm" data-delete-round="${escapeHtml(r.id)}" style="color: var(--accent-red);">
                    Delete
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <button id="btn-history-back" class="btn btn-secondary btn-sm">← Back</button>
      <span style="font-family: var(--font-display); font-weight: 800;">Past Games</span>
      ${
        rounds.length > 0
          ? `<button id="btn-clear-history" class="btn btn-ghost btn-sm" style="color: var(--accent-red);">Clear All</button>`
          : `<span style="width: 56px;"></span>`
      }
    </header>

    <main class="screen" style="padding-bottom: 32px;">
      ${cardsHtml}
    </main>
  `;

  document.getElementById("btn-history-back")?.addEventListener("click", () => {
    const state = getState();
    if (returnTo === "lobby" && state) {
      renderApp(state);
    } else {
      renderHomeScreen();
    }
  });

  document.getElementById("btn-clear-history")?.addEventListener("click", () => {
    if (confirm("Delete all saved past games from this device?")) {
      clearSavedRounds();
      renderHistoryScreen(returnTo);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-copy-round]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.copyRound!;
      const rec = rounds.find((r) => r.id === id);
      if (rec) {
        void navigator.clipboard.writeText(formatRoundSummaryText(rec));
        showBanner("success", "📋", "Summary Copied", "Ready to paste into your group chat.");
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-delete-round]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.deleteRound!;
      deleteSavedRound(id);
      renderHistoryScreen(returnTo);
    });
  });
}

// ------------------------------------------
// 4. Lobby Screen
// ------------------------------------------

async function renderLobbyScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  const me = state.players[sessionId];
  const joinUrl = `${window.location.origin}${window.location.pathname}?room=${state.roomCode}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(joinUrl, {
      margin: 1,
      width: 132,
      color: { dark: "#18181b", light: "#faf7f2" },
    });
  } catch (e) {
    console.error("QR Error", e);
  }

  const activePlayers = Object.values(state.players).filter((p) => {
    if (!p.connected) return false;
    if (p.isHost && !p.isPlayingHost) return false;
    return true;
  });

  const totalCardsToDeal = activePlayers.reduce((sum, p) => sum + p.cardCount, 0);
  const canStart = activePlayers.length >= 1 && totalCardsToDeal <= 100;

  const takenColors = new Map<PlayerColorId, string>();
  for (const p of Object.values(state.players)) {
    if (p.id !== sessionId) {
      takenColors.set(p.color, p.name);
    }
  }

  const colorSwatchesHtml = PLAYER_COLORS.map((c) => {
    const isMine = me?.color === c.id;
    const takenBy = takenColors.get(c.id);
    const takenInitial = takenBy ? takenBy.charAt(0).toUpperCase() : "";
    return `
      <button
        class="color-swatch ${isMine ? "selected" : ""} ${takenBy ? "taken" : ""}"
        style="background: ${c.hex};"
        data-pick-color="${c.id}"
        title="${escapeHtml(takenBy ? `${c.name} — Taken by ${takenBy}` : c.name)}"
        ${takenBy ? "disabled" : ""}
      >
        ${
          isMine
            ? "✓"
            : takenBy
            ? `<span class="color-swatch-taken-label">${escapeHtml(takenInitial)}</span>`
            : ""
        }
      </button>
    `;
  }).join("");

  const playersListHtml = Object.values(state.players)
    .map((p) => {
      const col = getColorOption(p.color);
      const isParticipating = !p.isHost || p.isPlayingHost;
      return `
        <div class="player-item">
          <div class="player-info">
            <div class="player-avatar" style="background: ${col.hex};">
              ${escapeHtml(p.name.charAt(0).toUpperCase())}
            </div>
            <div class="player-name-wrap">
              <div class="player-name">
                ${escapeHtml(p.name)}
                ${p.id === sessionId ? '<span style="color: var(--ink-muted); font-weight: 600;"> (You)</span>' : ""}
              </div>
              <div class="player-sub">
                ${col.name}${!isParticipating ? " · Host Only" : ""}
              </div>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
            ${
              isHost && isParticipating
                ? `
                  <div class="card-stepper" title="Cards for ${escapeHtml(p.name)}">
                    <button class="stepper-btn" data-card-dec="${escapeHtml(p.id)}" ${p.cardCount <= 1 ? "disabled" : ""}>−</button>
                    <span class="stepper-val">${p.cardCount}</span>
                    <button class="stepper-btn" data-card-inc="${escapeHtml(p.id)}" ${p.cardCount >= 3 ? "disabled" : ""}>+</button>
                  </div>
                `
                : isParticipating
                ? `<span class="pill-tag">${p.cardCount} card${p.cardCount === 1 ? "" : "s"}</span>`
                : ""
            }
            ${p.isHost ? '<span class="badge badge-host">HOST</span>' : ""}
            ${!p.connected ? '<span class="badge badge-away">AWAY</span>' : ""}
          </div>
        </div>
      `;
    })
    .join("");

  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <div class="ito-logo">${LOGO_THREAD_SVG}<span>ito</span></div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="room-tag">${escapeHtml(state.roomCode)}</span>
        <button id="btn-leave" class="btn btn-secondary btn-sm">Leave</button>
      </div>
    </header>

    <main class="screen">
      <!-- Invite Card -->
      <div class="card" style="align-items: center; text-align: center;">
        <div class="section-title">Room Code</div>
        <div style="font-family: var(--font-display); font-size: 2.3rem; font-weight: 900; letter-spacing: 0.2em; line-height: 1;">
          ${escapeHtml(state.roomCode)}
        </div>
        ${qrDataUrl ? `<img src="${qrDataUrl}" alt="Room QR Code" style="border-radius: 12px; border: 1.5px solid var(--border);" />` : ""}
        <div style="display: flex; gap: 8px;">
          <button id="btn-copy-link" class="btn btn-secondary btn-sm">📋 Copy Invite Link</button>
          <button id="btn-lobby-history" class="btn btn-ghost btn-sm">📖 Past Games</button>
        </div>
      </div>

      <!-- Color Picker (Everyone) -->
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div class="section-title">Your Card Color</div>
          <span class="pill-tag">${escapeHtml(getColorOption(me?.color || "coral").name)}</span>
        </div>
        <div class="color-grid">
          ${colorSwatchesHtml}
        </div>
      </div>

      <!-- Round Prompt Preview / Picker -->
      ${renderPromptCardHtml(state, isHost)}

      <!-- Host Settings -->
      ${
        isHost
          ? `
            <div class="card">
              <div class="section-title">Game Mode</div>
              <div class="segmented">
                <button id="mode-digital" class="segmented-btn ${state.mode === "digital" ? "active" : ""}">
                  Digital Table
                </button>
                <button id="mode-physical" class="segmented-btn ${state.mode === "physical" ? "active" : ""}">
                  Physical Cards
                </button>
              </div>
              <p style="font-size: 0.8rem; color: var(--ink-secondary); line-height: 1.4;">
                ${
                  state.mode === "digital"
                    ? "Place your colored cards on the shared Low → High table with optional clues, reveal one-by-one, and auto-save results locally."
                    : "Just deals secret 1–100 numbers and shows the prompt. Play physically at the table—nothing is saved."
                }
              </p>

              <div class="section-title" style="margin-top: 4px;">Cards Per Player</div>
              <div class="segmented segmented-3">
                <button class="segmented-btn ${state.defaultCardCount === 1 ? "active" : ""}" data-default-cards="1">1 Card</button>
                <button class="segmented-btn ${state.defaultCardCount === 2 ? "active" : ""}" data-default-cards="2">2 Cards</button>
                <button class="segmented-btn ${state.defaultCardCount === 3 ? "active" : ""}" data-default-cards="3">3 Cards</button>
              </div>
              <p style="font-size: 0.76rem; color: var(--ink-muted);">
                Sets everyone's count, or customize individual players below.
              </p>

              <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 4px; border-top: 1px solid var(--border);">
                <div>
                  <div style="font-weight: 700; font-size: 0.92rem;">Host is a Player</div>
                  <div style="font-size: 0.75rem; color: var(--ink-muted);">Deal secret card(s) to the host too</div>
                </div>
                <input
                  id="toggle-playing-host"
                  type="checkbox"
                  ${me?.isPlayingHost ? "checked" : ""}
                  style="width: 22px; height: 22px; accent-color: var(--ink); cursor: pointer;"
                />
              </div>
            </div>
          `
          : `
            <div class="card" style="text-align: center; padding: 18px;">
              <div style="font-weight: 800; font-family: var(--font-display); font-size: 1.05rem;">
                Waiting for Host to Start...
              </div>
              <p style="color: var(--ink-secondary); font-size: 0.84rem;">
                Mode: <strong>${state.mode === "digital" ? "Digital Table" : "Physical Cards"}</strong> · ${totalCardsToDeal} total card${totalCardsToDeal === 1 ? "" : "s"}
              </p>
            </div>
          `
      }

      <!-- Players List -->
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div class="section-title">Players</div>
          <span class="pill-tag">${activePlayers.length} playing · ${totalCardsToDeal} card${totalCardsToDeal === 1 ? "" : "s"}</span>
        </div>
        <div class="player-list">
          ${playersListHtml}
        </div>
      </div>
    </main>

    ${
      isHost
        ? `
          <div class="host-action-bar">
            <button id="btn-start-round" class="btn btn-primary btn-full" ${!canStart ? "disabled" : ""}>
              Deal Cards & Start Round
            </button>
          </div>
        `
        : ""
    }
  `;

  // Wire listeners
  document.getElementById("btn-leave")?.addEventListener("click", () => {
    sendMessage({ type: "LEAVE_ROOM" });
    disconnectFromRoom();
    window.history.replaceState({}, "", window.location.pathname);
    renderHomeScreen();
  });

  document.getElementById("btn-copy-link")?.addEventListener("click", () => {
    void navigator.clipboard.writeText(joinUrl);
    showBanner("success", "📋", "Invite Link Copied", "Share it with your group to join.");
  });

  document.getElementById("btn-lobby-history")?.addEventListener("click", () => {
    renderHistoryScreen("lobby");
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pick-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const color = btn.dataset.pickColor as PlayerColorId;
      sendMessage({ type: "SELECT_COLOR", payload: { color } });
    });
  });

  wirePromptCardListeners(state, isHost);

  if (isHost) {
    document.getElementById("mode-digital")?.addEventListener("click", () => {
      sendMessage({ type: "UPDATE_CONFIG", payload: { mode: "digital" } });
    });
    document.getElementById("mode-physical")?.addEventListener("click", () => {
      sendMessage({ type: "UPDATE_CONFIG", payload: { mode: "physical" } });
    });

    document.querySelectorAll<HTMLButtonElement>("[data-default-cards]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const count = Number(btn.dataset.defaultCards);
        sendMessage({
          type: "UPDATE_CONFIG",
          payload: { defaultCardCount: count },
        });
      });
    });

    document.querySelectorAll<HTMLButtonElement>("[data-card-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.cardDec!;
        const target = state.players[targetId];
        if (target && target.cardCount > 1) {
          sendMessage({
            type: "SET_PLAYER_CARDS",
            payload: { playerId: targetId, cardCount: target.cardCount - 1 },
          });
        }
      });
    });

    document.querySelectorAll<HTMLButtonElement>("[data-card-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.cardInc!;
        const target = state.players[targetId];
        if (target && target.cardCount < 3) {
          sendMessage({
            type: "SET_PLAYER_CARDS",
            payload: { playerId: targetId, cardCount: target.cardCount + 1 },
          });
        }
      });
    });

    document.getElementById("toggle-playing-host")?.addEventListener("change", (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      sendMessage({
        type: "UPDATE_CONFIG",
        payload: { isPlayingHost: checked },
      });
    });

    document.getElementById("btn-start-round")?.addEventListener("click", () => {
      sendMessage({ type: "HOST_START_ROUND", payload: { rerollPrompt: false } });
    });
  }
}

// ------------------------------------------
// Prompt Card Component + Picker Modals
// ------------------------------------------

function renderPromptCardHtml(state: GameState, isHost: boolean): string {
  const canEditPrompt = isHost && state.phase !== "REVEALING";
  const lowText = state.prompt.lowLabel || "Lowest";
  const highText = state.prompt.highLabel || "Highest";

  return `
    <div class="prompt-card">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span class="prompt-category">${escapeHtml(state.prompt.category || "Theme")}</span>
        ${
          state.roundNumber > 0 && state.phase !== "LOBBY"
            ? `<span class="pill-tag">Round ${state.roundNumber}</span>`
            : ""
        }
      </div>
      <div class="prompt-text">${escapeHtml(state.prompt.text)}</div>
      <div class="prompt-scale">
        <span>1 · ${escapeHtml(lowText)}</span>
        ${SCALE_THREAD_SVG}
        <span>${escapeHtml(highText)} · 100</span>
      </div>
      ${
        canEditPrompt
          ? `
            <div class="prompt-actions">
              <button id="btn-prompt-reroll" class="btn btn-secondary btn-sm">🎲 Reroll</button>
              <button id="btn-prompt-list" class="btn btn-secondary btn-sm">📜 Pick from List</button>
              <button id="btn-prompt-custom" class="btn btn-secondary btn-sm">✏️ Custom</button>
            </div>
          `
          : ""
      }
    </div>
  `;
}

function wirePromptCardListeners(state: GameState, isHost: boolean) {
  if (!isHost) return;

  document.getElementById("btn-prompt-reroll")?.addEventListener("click", () => {
    sendMessage({ type: "SET_PROMPT", payload: { mode: "reroll" } });
  });

  document.getElementById("btn-prompt-list")?.addEventListener("click", () => {
    activePromptModal = "list";
    openPromptListModal(state);
  });

  document.getElementById("btn-prompt-custom")?.addEventListener("click", () => {
    activePromptModal = "custom";
    openCustomPromptModal(state);
  });
}

function closePromptModal() {
  activePromptModal = "none";
  document.getElementById("prompt-modal-root")?.remove();
  const state = getState();
  if (state) renderApp(state);
}

function openPromptListModal(state: GameState) {
  document.getElementById("prompt-modal-root")?.remove();

  const root = document.createElement("div");
  root.id = "prompt-modal-root";

  function renderModalContents() {
    const q = promptSearchQuery.trim().toLowerCase();
    const filtered = ITO_PROMPTS.filter((p) => {
      if (promptCategoryFilter !== "All" && p.category !== promptCategoryFilter) {
        return false;
      }
      if (q && !p.text.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const chipsHtml = (["All", ...PROMPT_CATEGORIES] as const)
      .map(
        (cat) => `
        <button class="chip ${promptCategoryFilter === cat ? "active" : ""}" data-cat="${escapeHtml(cat)}">
          ${escapeHtml(cat)}
        </button>
      `
      )
      .join("");

    const listHtml =
      filtered.length === 0
        ? `<p style="text-align: center; color: var(--ink-muted); padding: 20px;">No matching prompts.</p>`
        : filtered
            .map(
              (p) => `
              <button class="prompt-option ${state.prompt.id === p.id ? "selected" : ""}" data-select-prompt="${escapeHtml(p.id)}">
                <span style="font-size: 0.7rem; font-weight: 800; text-transform: uppercase; color: var(--accent-red);">${escapeHtml(p.category)}</span>
                <span style="font-weight: 700; font-size: 0.94rem; color: var(--ink);">${escapeHtml(p.text)}</span>
                ${
                  p.lowLabel && p.highLabel
                    ? `<span style="font-size: 0.75rem; color: var(--ink-muted);">1: ${escapeHtml(p.lowLabel)} → 100: ${escapeHtml(p.highLabel)}</span>`
                    : ""
                }
              </button>
            `
            )
            .join("");

    root.innerHTML = `
      <div class="backdrop" id="modal-backdrop"></div>
      <div class="bottom-sheet">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <h3 style="font-size: 1.15rem;">Select a Theme</h3>
          <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕ Close</button>
        </div>

        <input
          id="prompt-search-input"
          class="text-input"
          placeholder="Search themes..."
          value="${escapeHtml(promptSearchQuery)}"
          style="min-height: 42px; padding: 8px 12px; font-size: 0.92rem;"
        />

        <div class="category-chips">
          ${chipsHtml}
        </div>

        <div class="sheet-scroll">
          ${listHtml}
        </div>
      </div>
    `;

    root.querySelector("#modal-backdrop")?.addEventListener("click", closePromptModal);
    root.querySelector("#btn-close-modal")?.addEventListener("click", closePromptModal);

    const searchInput = root.querySelector<HTMLInputElement>("#prompt-search-input");
    searchInput?.addEventListener("input", () => {
      promptSearchQuery = searchInput.value;
      const pos = searchInput.selectionStart;
      renderModalContents();
      const restored = root.querySelector<HTMLInputElement>("#prompt-search-input");
      if (restored) {
        restored.focus();
        if (pos !== null) restored.setSelectionRange(pos, pos);
      }
    });

    root.querySelectorAll<HTMLButtonElement>("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        promptCategoryFilter = btn.dataset.cat as "All" | PromptCategory;
        renderModalContents();
      });
    });

    root.querySelectorAll<HTMLButtonElement>("[data-select-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const promptId = btn.dataset.selectPrompt!;
        sendMessage({ type: "SET_PROMPT", payload: { mode: "select", promptId } });
        closePromptModal();
      });
    });
  }

  renderModalContents();
  document.body.appendChild(root);
}

function openCustomPromptModal(state: GameState) {
  document.getElementById("prompt-modal-root")?.remove();

  const root = document.createElement("div");
  root.id = "prompt-modal-root";
  const isAlreadyCustom = state.prompt.id === "custom";

  root.innerHTML = `
    <div class="backdrop" id="modal-backdrop"></div>
    <div class="bottom-sheet">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <h3 style="font-size: 1.15rem;">Custom Theme</h3>
        <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕ Close</button>
      </div>

      <div class="input-group">
        <label class="input-label" for="custom-prompt-text">Theme / Prompt <span class="required-mark">*</span></label>
        <input
          id="custom-prompt-text"
          class="text-input"
          placeholder="e.g. Things to bring on a camping trip"
          maxlength="120"
          value="${isAlreadyCustom ? escapeHtml(state.prompt.text) : ""}"
          autofocus
        />
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div class="input-group">
          <label class="input-label" for="custom-low">1 = Low (optional)</label>
          <input
            id="custom-low"
            class="text-input"
            placeholder="e.g. Useless"
            maxlength="30"
            value="${isAlreadyCustom && state.prompt.lowLabel ? escapeHtml(state.prompt.lowLabel) : ""}"
          />
        </div>
        <div class="input-group">
          <label class="input-label" for="custom-high">100 = High (optional)</label>
          <input
            id="custom-high"
            class="text-input"
            placeholder="e.g. Essential"
            maxlength="30"
            value="${isAlreadyCustom && state.prompt.highLabel ? escapeHtml(state.prompt.highLabel) : ""}"
          />
        </div>
      </div>

      <button id="btn-save-custom-prompt" class="btn btn-primary btn-full">
        Use Custom Theme
      </button>
    </div>
  `;

  document.body.appendChild(root);

  root.querySelector("#modal-backdrop")?.addEventListener("click", closePromptModal);
  root.querySelector("#btn-close-modal")?.addEventListener("click", closePromptModal);

  const textInput = root.querySelector<HTMLInputElement>("#custom-prompt-text")!;
  const lowInput = root.querySelector<HTMLInputElement>("#custom-low")!;
  const highInput = root.querySelector<HTMLInputElement>("#custom-high")!;

  function submitCustom() {
    const text = textInput.value.trim();
    if (!text) {
      textInput.classList.add("input-error");
      textInput.focus();
      return;
    }
    sendMessage({
      type: "SET_PROMPT",
      payload: {
        mode: "custom",
        text,
        lowLabel: lowInput.value.trim() || undefined,
        highLabel: highInput.value.trim() || undefined,
      },
    });
    closePromptModal();
  }

  root.querySelector("#btn-save-custom-prompt")?.addEventListener("click", submitCustom);
  textInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitCustom();
  });
}

// ------------------------------------------
// 5. Option 1: Physical Cards Mode Screen
// ------------------------------------------

function renderPhysicalRoundScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  const me = state.players[sessionId];
  const myColor = getColorOption(me?.color || "coral");

  const myCards = Object.values(state.cards)
    .filter((c) => c.ownerId === sessionId)
    .sort((a, b) => a.cardIndex - b.cardIndex);

  const myCardsHtml =
    myCards.length === 0
      ? `
        <div class="card" style="text-align: center; padding: 24px;">
          <div style="font-weight: 800; font-family: var(--font-display);">Spectating / Host Only</div>
          <p style="font-size: 0.85rem; color: var(--ink-secondary);">
            You weren't dealt a card this round.
          </p>
        </div>
      `
      : myCards
          .map((card, i) => {
            const isHidden = hiddenCards.has(card.id);
            return `
              <div class="ito-number-card" style="--card-color: ${myColor.hex};">
                ${cardThreadBgSvg(myColor.hex)}
                <div class="ito-card-top">
                  <span class="pill-tag" style="background: ${myColor.softHex}; color: ${myColor.hex};">
                    ${myCards.length > 1 ? `Your Card #${i + 1}` : "Your Secret Number"}
                  </span>
                  <button class="btn btn-ghost btn-sm" data-toggle-hide="${escapeHtml(card.id)}">
                    ${isHidden ? "👁 Show" : "🙈 Hide"}
                  </button>
                </div>
                <div class="ito-number-display" data-toggle-hide="${escapeHtml(card.id)}">
                  ${
                    isHidden
                      ? `<div class="ito-hidden-pill">Tap to Peek</div>`
                      : `<div class="ito-big-number">${card.number}</div>`
                  }
                </div>
              </div>
            `;
          })
          .join("");

  const playersHtml = Object.values(state.players)
    .filter((p) => !p.isHost || p.isPlayingHost)
    .map((p) => {
      const col = getColorOption(p.color);
      const count = Object.values(state.cards).filter((c) => c.ownerId === p.id).length;
      return `
        <div class="player-item">
          <div class="player-info">
            <div class="player-avatar" style="background: ${col.hex};">
              ${escapeHtml(p.name.charAt(0).toUpperCase())}
            </div>
            <div class="player-name">${escapeHtml(p.name)}</div>
          </div>
          <span class="pill-tag">${count} card${count === 1 ? "" : "s"}</span>
        </div>
      `;
    })
    .join("");

  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <div class="ito-logo">${LOGO_THREAD_SVG}<span>ito</span></div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <span class="pill-tag">Physical Mode</span>
        <span class="room-tag">${escapeHtml(state.roomCode)}</span>
      </div>
    </header>

    <main class="screen">
      ${renderPromptCardHtml(state, isHost)}

      <div class="secret-cards-wrap">
        ${myCardsHtml}
      </div>

      <div class="card">
        <div class="section-title">Players in Round</div>
        <div class="player-list">
          ${playersHtml}
        </div>
      </div>
    </main>

    ${
      isHost
        ? `
          <div class="host-action-bar">
            <button id="btn-end-round" class="btn btn-secondary" style="flex: 1;">
              End Round
            </button>
            <button id="btn-next-round" class="btn btn-primary" style="flex: 1.4;">
              Next Round →
            </button>
          </div>
        `
        : ""
    }
  `;

  wirePromptCardListeners(state, isHost);

  document.querySelectorAll<HTMLElement>("[data-toggle-hide]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.toggleHide!;
      if (hiddenCards.has(id)) hiddenCards.delete(id);
      else hiddenCards.add(id);
      renderPhysicalRoundScreen(state);
    });
  });

  if (isHost) {
    document.getElementById("btn-end-round")?.addEventListener("click", () => {
      sendMessage({ type: "END_ROUND" });
    });
    document.getElementById("btn-next-round")?.addEventListener("click", () => {
      hiddenCards.clear();
      sendMessage({ type: "HOST_START_ROUND", payload: { rerollPrompt: true } });
    });
  }
}

// ------------------------------------------
// 6. Option 2: Digital Table Mode Screen
// ------------------------------------------

function renderDigitalRoundScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  const me = state.players[sessionId];
  const myColor = getColorOption(me?.color || "coral");
  const isPlaying = state.phase === "PLAYING";
  const isRevealing = state.phase === "REVEALING";
  const isComplete = state.phase === "ROUND_COMPLETE";

  const allCards = Object.values(state.cards);
  const myCards = allCards
    .filter((c) => c.ownerId === sessionId)
    .sort((a, b) => a.cardIndex - b.cardIndex);

  const totalCards = allCards.length;
  const placedCount = state.tableOrder.length;
  const allPlaced = totalCards > 0 && placedCount === totalCards;

  const { outOfOrderIds, isPerfect } = evaluateTableOrder(
    state.tableOrder,
    state.cards
  );

  // Result Banner (when complete)
  const resultBannerHtml = isComplete
    ? `
      <div class="result-banner ${isPerfect ? "perfect" : "failed"}">
        <div style="font-size: 1.6rem;">${isPerfect ? "🎉" : "🧵"}</div>
        <h2 style="font-size: 1.35rem;">${isPerfect ? "Perfect Order!" : "Tangled Thread!"}</h2>
        <p style="font-size: 0.85rem; color: var(--ink-secondary);">
          ${
            isPerfect
              ? "Every card landed in ascending order from 1 to 100."
              : `${outOfOrderIds.size} card${outOfOrderIds.size === 1 ? " was" : "s were"} out of order.`
          }
        </p>
        <div style="font-size: 0.74rem; color: var(--ink-muted); font-weight: 700; margin-top: 2px;">
          ✓ Saved to Past Games on this device
        </div>
      </div>
    `
    : "";

  // Player's own secret card(s) — shown during PLAYING
  const myCardsHtml =
    isPlaying && myCards.length > 0
      ? `
        <div class="secret-cards-wrap">
          ${myCards
            .map((card, i) => {
              const isHidden = hiddenCards.has(card.id);
              const tablePos = state.tableOrder.indexOf(card.id);
              const isPlaced = tablePos !== -1;
              const isSelected = selectedCardForPlacement === card.id;
              const currentClueVal = draftClues.has(card.id)
                ? draftClues.get(card.id)!
                : card.clue;
              const clueDirty = currentClueVal.trim() !== card.clue.trim();

              return `
                <div class="ito-number-card" style="--card-color: ${myColor.hex};">
                  ${cardThreadBgSvg(myColor.hex)}
                  <div class="ito-card-top">
                    <span class="pill-tag" style="background: ${myColor.softHex}; color: ${myColor.hex};">
                      ${myCards.length > 1 ? `Card #${i + 1}` : "Your Secret Number"}
                    </span>
                    <div style="display: flex; align-items: center; gap: 6px;">
                      ${
                        isPlaced
                          ? `<span class="badge badge-ready">On Table #${tablePos + 1}</span>`
                          : `<span class="pill-tag">Not Placed</span>`
                      }
                      <button class="btn btn-ghost btn-sm" data-toggle-hide="${escapeHtml(card.id)}">
                        ${isHidden ? "👁" : "🙈"}
                      </button>
                    </div>
                  </div>

                  <div class="ito-number-display" data-toggle-hide="${escapeHtml(card.id)}">
                    ${
                      isHidden
                        ? `<div class="ito-hidden-pill">Tap to Peek</div>`
                        : `<div class="ito-big-number">${card.number}</div>`
                    }
                  </div>

                  <div class="clue-row">
                    <input
                      class="text-input"
                      data-clue-input="${escapeHtml(card.id)}"
                      placeholder="Optional clue (skip for charades/sounds)"
                      maxlength="60"
                      value="${escapeHtml(currentClueVal)}"
                    />
                    <button
                      class="btn ${clueDirty ? "btn-primary" : "btn-secondary"} btn-sm"
                      data-save-clue="${escapeHtml(card.id)}"
                      style="min-height: 42px; flex-shrink: 0;"
                    >
                      ${clueDirty ? "Save" : "Saved"}
                    </button>
                  </div>

                  <div style="display: flex; gap: 8px; position: relative; z-index: 1;">
                    <button
                      class="btn ${isSelected ? "btn-accent" : isPlaced ? "btn-secondary" : "btn-primary"} btn-sm btn-full"
                      data-select-place="${escapeHtml(card.id)}"
                    >
                      ${
                        isSelected
                          ? "Tap a Slot on the Table Below (Cancel)"
                          : isPlaced
                          ? "Move to Another Slot"
                          : state.tableOrder.length === 0
                          ? "Place on Table"
                          : "Place on Table ↓"
                      }
                    </button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : "";

  // Shared Table (Low -> High)
  const showInsertSlots = isPlaying && selectedCardForPlacement !== null;
  const tableItemsHtml: string[] = [];

  if (showInsertSlots) {
    tableItemsHtml.push(`
      <button class="insert-slot" data-insert-index="0">
        + Place here (Lowest)
      </button>
    `);
  }

  state.tableOrder.forEach((cardId, idx) => {
    const card = state.cards[cardId];
    if (!card) return;
    const owner = state.players[card.ownerId];
    const col = getColorOption(owner?.color || "coral");
    const canControl = isPlaying && (card.ownerId === sessionId || isHost);
    const isBad = card.revealed && outOfOrderIds.has(card.id);
    const ownerMulti =
      allCards.filter((c) => c.ownerId === card.ownerId).length > 1;

    tableItemsHtml.push(`
      <div
        class="table-card ${card.revealed ? (isBad ? "revealed-bad" : "revealed-ok") : ""}"
        style="--card-color: ${col.hex};"
      >
        <div class="table-card-left">
          <span class="table-rank">#${idx + 1}</span>
          <div class="table-card-info">
            <div class="table-card-owner">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: ${col.hex}; display: inline-block; flex-shrink: 0;"></span>
              <span>${escapeHtml(owner?.name || "Player")}${ownerMulti ? ` (${card.cardIndex + 1})` : ""}</span>
              ${card.ownerId === sessionId ? '<span style="font-size: 0.72rem; color: var(--ink-muted); font-weight: 600;">(You)</span>' : ""}
            </div>
            <div class="table-card-clue ${card.clue ? "" : "empty"}">
              ${card.clue ? `"${escapeHtml(card.clue)}"` : "No written clue"}
            </div>
          </div>
        </div>

        ${
          canControl
            ? `
              <div class="table-card-controls">
                <button class="icon-btn" data-move-left="${escapeHtml(card.id)}" ${idx === 0 ? "disabled" : ""} title="Move lower">▲</button>
                <button class="icon-btn" data-move-right="${escapeHtml(card.id)}" ${idx === state.tableOrder.length - 1 ? "disabled" : ""} title="Move higher">▼</button>
                <button class="icon-btn" data-remove-card="${escapeHtml(card.id)}" title="Remove from table">✕</button>
              </div>
            `
            : isRevealing || isComplete
            ? `
              <div class="revealed-num-badge ${card.revealed ? (isBad ? "bad" : "") : "unrevealed"}" style="--card-color: ${col.hex};">
                ${card.revealed ? card.number : "?"}
              </div>
            `
            : `
              <span class="pill-tag" style="background: ${col.softHex}; color: ${col.hex};">Placed</span>
            `
        }
      </div>
    `);

    if (showInsertSlots) {
      const label =
        idx === state.tableOrder.length - 1
          ? "+ Place here (Highest)"
          : "+ Place between";
      tableItemsHtml.push(`
        <button class="insert-slot" data-insert-index="${idx + 1}">
          ${label}
        </button>
      `);
    }
  });

  // Unplaced cards summary (helpful during PLAYING)
  const unplacedCards = allCards.filter((c) => !state.tableOrder.includes(c.id));
  const unplacedHtml =
    isPlaying && unplacedCards.length > 0
      ? `
        <div style="font-size: 0.78rem; color: var(--ink-muted); padding-top: 4px;">
          Still in hand: ${unplacedCards
            .map((c) => escapeHtml(state.players[c.ownerId]?.name || "Player"))
            .join(", ")}
        </div>
      `
      : "";

  // Host Bottom Action Bar
  let hostBarHtml = "";
  if (isHost) {
    if (isPlaying) {
      hostBarHtml = `
        <div class="host-action-bar">
          <button id="btn-back-lobby" class="btn btn-secondary" style="flex: 0.7;">
            Lobby
          </button>
          <button id="btn-start-reveal" class="btn btn-primary" style="flex: 1.6;" ${!allPlaced ? "disabled" : ""}>
            ${allPlaced ? "Reveal Cards →" : `Waiting (${placedCount}/${totalCards} placed)`}
          </button>
        </div>
      `;
    } else if (isRevealing) {
      hostBarHtml = `
        <div class="host-action-bar">
          <button id="btn-reveal-all" class="btn btn-secondary" style="flex: 0.9;">
            Reveal All
          </button>
          <button id="btn-reveal-next" class="btn btn-primary" style="flex: 1.6;">
            Reveal Next (${state.revealedCount}/${totalCards})
          </button>
        </div>
      `;
    } else if (isComplete) {
      hostBarHtml = `
        <div class="host-action-bar">
          <button id="btn-back-lobby" class="btn btn-secondary" style="flex: 0.9;">
            Lobby
          </button>
          <button id="btn-next-round" class="btn btn-teal" style="flex: 1.6;">
            Next Round →
          </button>
        </div>
      `;
    }
  }

  app.innerHTML = `
    ${BG_THREADS_SVG}
    <header class="app-header">
      <div class="ito-logo">${LOGO_THREAD_SVG}<span>ito</span></div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <span class="pill-tag">${isPlaying ? `${placedCount}/${totalCards} Placed` : isRevealing ? "Revealing" : "Complete"}</span>
        <span class="room-tag">${escapeHtml(state.roomCode)}</span>
      </div>
    </header>

    <main class="screen">
      ${resultBannerHtml}
      ${renderPromptCardHtml(state, isHost)}
      ${myCardsHtml}

      <!-- Shared Low -> High Table -->
      <div class="card">
        <div class="table-track-header">
          <span>↓ 1 · ${escapeHtml(state.prompt.lowLabel || "Lowest")}</span>
          <span>Shared Table</span>
        </div>

        ${
          tableItemsHtml.length === 0
            ? `
              <div style="text-align: center; padding: 20px 10px; color: var(--ink-muted); font-size: 0.88rem; border: 1.5px dashed var(--border-strong); border-radius: var(--radius-md);">
                No cards on the table yet. Place your card to start the lineup!
              </div>
            `
            : `
              <div class="table-list ${state.tableOrder.length >= 2 ? "has-spine" : ""}">
                ${state.tableOrder.length >= 2 ? SPINE_THREAD_SVG : ""}
                ${tableItemsHtml.join("")}
              </div>
            `
        }

        <div class="table-track-header" style="justify-content: flex-start;">
          <span>↑ 100 · ${escapeHtml(state.prompt.highLabel || "Highest")}</span>
        </div>
        ${unplacedHtml}
      </div>
    </main>

    ${hostBarHtml}
  `;

  // Wire listeners
  wirePromptCardListeners(state, isHost);

  // Hide/peek number
  document.querySelectorAll<HTMLElement>("[data-toggle-hide]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.toggleHide!;
      if (hiddenCards.has(id)) hiddenCards.delete(id);
      else hiddenCards.add(id);
      renderDigitalRoundScreen(state);
    });
  });

  // Clue inputs (local draft only on input; send WebSocket message ONLY on Save/Enter/Blur!)
  document.querySelectorAll<HTMLInputElement>("[data-clue-input]").forEach((input) => {
    const cardId = input.dataset.clueInput!;
    input.addEventListener("input", () => {
      draftClues.set(cardId, input.value);
      const saveBtn = document.querySelector<HTMLButtonElement>(
        `[data-save-clue="${cardId}"]`
      );
      const serverVal = state.cards[cardId]?.clue || "";
      if (saveBtn) {
        const dirty = input.value.trim() !== serverVal.trim();
        saveBtn.textContent = dirty ? "Save" : "Saved";
        saveBtn.className = `btn ${dirty ? "btn-primary" : "btn-secondary"} btn-sm`;
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        input.blur();
        sendMessage({
          type: "SET_CLUE",
          payload: { cardId, clue: input.value },
        });
      }
    });

    input.addEventListener("blur", () => {
      if (input.dataset.skipBlur === "1") {
        delete input.dataset.skipBlur;
        return;
      }
      const serverVal = state.cards[cardId]?.clue || "";
      if (input.value.trim() !== serverVal.trim()) {
        sendMessage({
          type: "SET_CLUE",
          payload: { cardId, clue: input.value },
        });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-save-clue]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
    });
    btn.addEventListener("click", () => {
      const cardId = btn.dataset.saveClue!;
      const input = document.querySelector<HTMLInputElement>(
        `[data-clue-input="${cardId}"]`
      );
      if (input) {
        input.dataset.skipBlur = "1";
        input.blur();
        sendMessage({
          type: "SET_CLUE",
          payload: { cardId, clue: input.value },
        });
      }
    });
  });

  // Place / move card selection (auto-saves any unsaved clue in one tap)
  document.querySelectorAll<HTMLButtonElement>("[data-select-place]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
    });
    btn.addEventListener("click", () => {
      const cardId = btn.dataset.selectPlace!;
      const input = document.querySelector<HTMLInputElement>(
        `[data-clue-input="${cardId}"]`
      );
      if (input) {
        const serverVal = state.cards[cardId]?.clue || "";
        if (input.value.trim() !== serverVal.trim()) {
          draftClues.set(cardId, input.value);
          sendMessage({
            type: "SET_CLUE",
            payload: { cardId, clue: input.value },
          });
        }
        input.dataset.skipBlur = "1";
        input.blur();
      }

      if (state.tableOrder.length === 0) {
        sendMessage({ type: "PLACE_CARD", payload: { cardId, index: 0 } });
        selectedCardForPlacement = null;
        return;
      }
      selectedCardForPlacement =
        selectedCardForPlacement === cardId ? null : cardId;
      renderDigitalRoundScreen(state);
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-insert-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!selectedCardForPlacement) return;
      const index = Number(btn.dataset.insertIndex);
      sendMessage({
        type: "PLACE_CARD",
        payload: { cardId: selectedCardForPlacement, index },
      });
      selectedCardForPlacement = null;
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-move-left]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sendMessage({
        type: "MOVE_CARD",
        payload: { cardId: btn.dataset.moveLeft!, direction: "left" },
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-move-right]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sendMessage({
        type: "MOVE_CARD",
        payload: { cardId: btn.dataset.moveRight!, direction: "right" },
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-remove-card]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sendMessage({
        type: "REMOVE_CARD",
        payload: { cardId: btn.dataset.removeCard! },
      });
    });
  });

  // Host actions
  if (isHost) {
    document.getElementById("btn-start-reveal")?.addEventListener("click", () => {
      selectedCardForPlacement = null;
      sendMessage({ type: "START_REVEAL" });
    });

    document.getElementById("btn-reveal-next")?.addEventListener("click", () => {
      sendMessage({ type: "REVEAL_NEXT" });
    });

    document.getElementById("btn-reveal-all")?.addEventListener("click", () => {
      sendMessage({ type: "REVEAL_ALL" });
    });

    document.getElementById("btn-back-lobby")?.addEventListener("click", () => {
      sendMessage({ type: "END_ROUND" });
    });

    document.getElementById("btn-next-round")?.addEventListener("click", () => {
      hiddenCards.clear();
      draftClues.clear();
      selectedCardForPlacement = null;
      sendMessage({ type: "HOST_START_ROUND", payload: { rerollPrompt: true } });
    });
  }
}

// Boot
init();

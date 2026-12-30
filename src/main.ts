import QRCode from "qrcode";
import {
  connectToRoom,
  disconnectFromRoom,
  sendMessage,
  subscribeState,
  subscribeEvent,
  subscribeError,
  sessionId,
  type GameState,
} from "./socket";
import { fireConfetti } from "./confetti";

// App Root
const app = document.getElementById("app")!;

// Local UI state
const PLAYER_NAME_KEY = "companion_player_name";
let localPlayerName = localStorage.getItem(PLAYER_NAME_KEY) || "";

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

export function showBanner(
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
    setTimeout(() => child.remove(), 250);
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
    setTimeout(() => banner.remove(), 250);
  });

  container.appendChild(banner);

  setTimeout(() => {
    if (banner.parentNode) {
      banner.classList.add("exit");
      setTimeout(() => banner.remove(), 250);
    }
  }, 3200);
}

// ==========================================
// Initialization & Navigation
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
      alert(errorMessage);
    }
  });

  subscribeEvent((event) => {
    if (event.type === "NOTIFICATION") {
      if ("vibrate" in navigator) {
        navigator.vibrate(60);
      }
      const { tone, icon, title, subtitle } = event.payload;
      showBanner(tone, icon, title, subtitle);
    }
  });
}

// ==========================================
// Screen Router
// ==========================================

function renderApp(state: GameState | null) {
  if (!state) return;

  switch (state.phase) {
    case "LOBBY":
      void renderLobbyScreen(state);
      break;
    case "IN_GAME":
      renderGameScreen(state);
      break;
    case "GAME_OVER":
      renderGameOverScreen(state);
      break;
  }
}

// ------------------------------------------
// 1. Home Screen
// ------------------------------------------

function renderHomeScreen() {
  app.innerHTML = `
    <header class="app-header">
      <div class="brand-badge">🎲 GAME COMPANION</div>
      <span class="room-tag">Template</span>
    </header>

    <main class="screen">
      <div class="hero-box">
        <h1 class="hero-title">GAME COMPANION</h1>
        <p class="hero-subtitle">Host or join a room to play together on any device</p>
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
          👑 Host New Game
        </button>

        <div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; margin: 4px 0;">
          — OR —
        </div>

        <div class="input-group">
          <label class="input-label" for="room-code-input">4-Letter Room Code</label>
          <input
            id="room-code-input"
            class="text-input"
            placeholder="e.g. ABCD"
            maxlength="4"
            style="text-transform: uppercase; letter-spacing: 0.15em; font-size: 1.3rem; text-align: center;"
          />
          <div id="room-error-msg" class="input-error-msg" style="display: none;"></div>
        </div>

        <button id="btn-join" class="btn btn-secondary btn-full">
          🎟️ Join Existing Room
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
      showNameError("Please enter your name to host a game.");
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
      showNameError("Please enter your name to join a game.");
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

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (roomInput.value.trim()) {
        handleJoin();
      } else {
        handleHost();
      }
    }
  });

  roomInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleJoin();
    }
  });
}

// ------------------------------------------
// 2. Direct Join Screen (?room=XXXX)
// ------------------------------------------

function renderJoinScreen(prefilledRoom: string) {
  const safeRoom = escapeHtml(prefilledRoom);
  app.innerHTML = `
    <header class="app-header">
      <div class="brand-badge">🎲 GAME COMPANION</div>
      <span class="room-tag">Room ${safeRoom}</span>
    </header>

    <main class="screen">
      <div class="hero-box">
        <h1 class="hero-title">JOIN GAME</h1>
        <p class="hero-subtitle">You are joining Room <strong>${safeRoom}</strong></p>
      </div>

      <div class="card">
        <div class="input-group">
          <label class="input-label" for="join-name">Enter Your Name <span class="required-mark">*</span></label>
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
          Join Room
        </button>

        <button id="btn-back-home" class="btn btn-secondary btn-full" style="margin-top: 4px;">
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
      showJoinError("Please enter your name to join the game.");
      return;
    }
    localPlayerName = name;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    connectToRoom(prefilledRoom, name);
  }

  document.getElementById("btn-confirm-join")?.addEventListener("click", confirmJoin);

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      confirmJoin();
    }
  });

  document.getElementById("btn-back-home")?.addEventListener("click", () => {
    window.history.replaceState({}, "", window.location.pathname);
    renderHomeScreen();
  });
}

// ------------------------------------------
// 3. Lobby Screen
// ------------------------------------------

async function renderLobbyScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  const currentMe = state.players[sessionId];
  const joinUrl = `${window.location.origin}${window.location.pathname}?room=${state.roomCode}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(joinUrl, {
      margin: 1,
      width: 140,
      color: { dark: "#0b0e17", light: "#ffd166" },
    });
  } catch (e) {
    console.error("QR Error", e);
  }

  const activePlayers = Object.values(state.players).filter((p) => {
    if (!p.connected) return false;
    if (p.isHost && !p.isPlayingHost) return false;
    return true;
  });
  const activeCount = activePlayers.length;
  const canStart = activeCount >= 1;

  const playersListHtml = Object.values(state.players)
    .map(
      (p) => `
      <div class="player-item">
        <div class="player-info">
          <div class="player-avatar">${escapeHtml(p.name.charAt(0).toUpperCase())}</div>
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            ${p.id === sessionId ? '<span style="color: var(--color-gold); font-size: 0.8rem;"> (You)</span>' : ""}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${p.isReady ? '<span class="badge badge-ready">READY</span>' : ""}
          ${p.isHost ? '<span class="badge badge-host">HOST</span>' : ""}
          ${!p.connected ? '<span class="badge badge-away">AWAY</span>' : ""}
        </div>
      </div>
    `
    )
    .join("");

  app.innerHTML = `
    <header class="app-header">
      <div class="brand-badge">🎲 GAME COMPANION</div>
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="room-tag">${escapeHtml(state.roomCode)}</span>
        <button id="btn-leave" class="btn btn-secondary" style="padding: 4px 10px; min-height: unset; font-size: 0.8rem;">Leave</button>
      </div>
    </header>

    <main class="screen">
      <!-- Invite Card -->
      <div class="card" style="align-items: center; text-align: center;">
        <div style="font-size: 0.85rem; text-transform: uppercase; color: var(--text-secondary); font-weight: 700;">
          Room Code
        </div>
        <div style="font-family: var(--font-display); font-size: 2.4rem; font-weight: 900; letter-spacing: 0.2em; color: var(--color-gold);">
          ${escapeHtml(state.roomCode)}
        </div>
        ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR Code" style="border-radius: 12px; margin: 6px 0;" />` : ""}
        <button id="btn-copy-link" class="btn btn-secondary" style="font-size: 0.85rem; padding: 8px 16px; min-height: unset;">
          📋 Copy Invite Link
        </button>
      </div>

      <!-- Host Settings / Waiting Card -->
      ${
        isHost
          ? `
        <div class="card">
          <h3 style="font-size: 1.1rem; color: var(--color-gold);">⚙️ Room Settings</h3>

          <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 4px;">
            <div>
              <div style="font-weight: 700; font-size: 0.95rem;">Host is a Player</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Allow host to participate in the game</div>
            </div>
            <input
              id="toggle-playing-host"
              type="checkbox"
              ${currentMe?.isPlayingHost ? "checked" : ""}
              style="width: 22px; height: 22px; accent-color: var(--color-gold); cursor: pointer;"
            />
          </div>
        </div>
      `
          : `
        <div class="card" style="text-align: center; padding: 24px;">
          <div style="font-size: 1.8rem; margin-bottom: 8px;">⏳</div>
          <h3>Waiting for Host to Start...</h3>
          <button id="btn-toggle-ready" class="btn ${currentMe?.isReady ? "btn-green" : "btn-secondary"} btn-full" style="margin-top: 12px;">
            ${currentMe?.isReady ? "✅ Ready" : "Mark as Ready"}
          </button>
        </div>
      `
      }

      <!-- Players List -->
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 style="font-size: 1.05rem;">Joined Players</h3>
          <span style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 700;">
            ${activeCount} active player${activeCount === 1 ? "" : "s"}
          </span>
        </div>
        <div class="player-list" style="margin-top: 8px;">
          ${playersListHtml}
        </div>
      </div>
    </main>

    ${
      isHost
        ? `
      <div class="host-action-bar">
        <button id="btn-start-game" class="btn ${canStart ? "btn-green" : "btn-secondary"} btn-full" ${!canStart ? "disabled" : ""}>
          🚀 Start Game
        </button>
      </div>
    `
        : ""
    }
  `;

  document.getElementById("btn-leave")?.addEventListener("click", () => {
    sendMessage({ type: "LEAVE_ROOM" });
    disconnectFromRoom();
    window.history.replaceState({}, "", window.location.pathname);
    renderHomeScreen();
  });

  document.getElementById("btn-copy-link")?.addEventListener("click", () => {
    void navigator.clipboard.writeText(joinUrl);
    showBanner("success", "📋", "Link Copied", "Share the invite link with other players.");
  });

  if (isHost) {
    document
      .getElementById("toggle-playing-host")
      ?.addEventListener("change", (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        sendMessage({
          type: "UPDATE_CONFIG",
          payload: { isPlayingHost: checked },
        });
      });

    document.getElementById("btn-start-game")?.addEventListener("click", () => {
      sendMessage({ type: "HOST_START_GAME" });
    });
  } else {
    document.getElementById("btn-toggle-ready")?.addEventListener("click", () => {
      sendMessage({
        type: "SET_READY",
        payload: { isReady: !currentMe?.isReady },
      });
    });
  }
}

// ------------------------------------------
// 4. In-Game Screen (Placeholder)
// ------------------------------------------

function renderGameScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  const activePlayers = Object.values(state.players).filter(
    (p) => !p.isHost || p.isPlayingHost
  );

  const playersHtml = activePlayers
    .map(
      (p) => `
      <div class="player-item">
        <div class="player-info">
          <div class="player-avatar">${escapeHtml(p.name.charAt(0).toUpperCase())}</div>
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            ${p.id === sessionId ? '<span style="color: var(--color-gold); font-size: 0.8rem;"> (You)</span>' : ""}
          </div>
        </div>
        ${!p.connected ? '<span class="badge badge-away">AWAY</span>' : ""}
      </div>
    `
    )
    .join("");

  app.innerHTML = `
    <header class="app-header">
      <div class="brand-badge">🎲 GAME COMPANION</div>
      <span class="room-tag">${escapeHtml(state.roomCode)}</span>
    </header>

    <main class="screen">
      <div class="card" style="text-align: center; padding: 28px 18px;">
        <div style="font-size: 2rem;">🎮</div>
        <h2>Game In Progress</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">
          Replace this placeholder screen with your game's companion UI.
        </p>
      </div>

      <div class="card">
        <h3 style="font-size: 1.05rem;">Players</h3>
        <div class="player-list">
          ${playersHtml}
        </div>
      </div>
    </main>

    ${
      isHost
        ? `
      <div class="host-action-bar">
        <button id="btn-end-game" class="btn btn-primary btn-full">
          🏁 End Game
        </button>
      </div>
    `
        : ""
    }
  `;

  if (isHost) {
    document.getElementById("btn-end-game")?.addEventListener("click", () => {
      sendMessage({ type: "END_GAME" });
    });
  }
}

// ------------------------------------------
// 5. Game Over Screen (Placeholder)
// ------------------------------------------

function renderGameOverScreen(state: GameState) {
  const isHost = state.hostId === sessionId;
  fireConfetti(2200);

  app.innerHTML = `
    <header class="app-header">
      <div class="brand-badge">🎲 GAME COMPANION</div>
      <span class="room-tag">${escapeHtml(state.roomCode)}</span>
    </header>

    <main class="screen">
      <div class="hero-box">
        <div style="font-size: 2.5rem;">🏆</div>
        <h1 class="hero-title">GAME OVER</h1>
        <p class="hero-subtitle">Thanks for playing!</p>
      </div>

      <div class="card" style="text-align: center;">
        <p style="color: var(--text-secondary); font-size: 0.9rem;">
          ${isHost ? "Ready for another round?" : "Waiting for the host to start a new game..."}
        </p>
      </div>
    </main>

    ${
      isHost
        ? `
      <div class="host-action-bar">
        <button id="btn-restart" class="btn btn-green btn-full">
          🔄 Back to Lobby
        </button>
      </div>
    `
        : ""
    }
  `;

  if (isHost) {
    document.getElementById("btn-restart")?.addEventListener("click", () => {
      sendMessage({ type: "RESTART_GAME" });
    });
  }
}

// Boot the app
init();

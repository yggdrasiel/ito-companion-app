import { ITO_PROMPTS, getRandomPrompt } from "./prompts";

// ==========================================
// 1. Types, Colors, and Interfaces
// ==========================================

export type GameMode = "physical" | "digital";

export type GamePhase = "LOBBY" | "PLAYING" | "REVEALING" | "ROUND_COMPLETE";

export type PlayerColorId =
  | "coral"
  | "burgundy"
  | "amber"
  | "sunflower"
  | "lime"
  | "olive"
  | "sage"
  | "sky"
  | "cobalt"
  | "navy"
  | "violet"
  | "orchid"
  | "berry"
  | "cocoa"
  | "slate";

export interface PlayerColorOption {
  id: PlayerColorId;
  name: string;
  hex: string;
  softHex: string;
}

export const PLAYER_COLORS: PlayerColorOption[] = [
  { id: "coral", name: "Coral", hex: "#e63946", softHex: "#fde8ea" },
  { id: "burgundy", name: "Burgundy", hex: "#9b1c31", softHex: "#f9e5e8" },
  { id: "amber", name: "Tangerine", hex: "#f48c06", softHex: "#fef2df" },
  { id: "sunflower", name: "Mustard", hex: "#d4a017", softHex: "#fbf5df" },
  { id: "lime", name: "Lime", hex: "#65a30d", softHex: "#eef7df" },
  { id: "olive", name: "Forest", hex: "#4d7c4f", softHex: "#e8f2e9" },
  { id: "sage", name: "Teal", hex: "#2a9d8f", softHex: "#e3f5f2" },
  { id: "sky", name: "Sky", hex: "#0096c7", softHex: "#e0f4fb" },
  { id: "cobalt", name: "Cobalt", hex: "#3a56e4", softHex: "#e8ecfd" },
  { id: "navy", name: "Navy", hex: "#1d3557", softHex: "#e4eaf2" },
  { id: "violet", name: "Violet", hex: "#7b2cbf", softHex: "#f2e7fa" },
  { id: "orchid", name: "Orchid", hex: "#c026d3", softHex: "#fae8fc" },
  { id: "berry", name: "Berry", hex: "#d63384", softHex: "#fbe6f0" },
  { id: "cocoa", name: "Cocoa", hex: "#7c4a2d", softHex: "#f3eae4" },
  { id: "slate", name: "Ink Slate", hex: "#475569", softHex: "#ebeff4" },
];

export function getColorOption(id: PlayerColorId): PlayerColorOption {
  return PLAYER_COLORS.find((c) => c.id === id) || PLAYER_COLORS[0];
}

export interface RoundPrompt {
  id: string;
  text: string;
  category?: string;
  lowLabel?: string;
  highLabel?: string;
}

export interface Player {
  id: string;
  name: string;
  color: PlayerColorId;
  cardCount: number; // 1 to 3
  isReady: boolean;
  isHost: boolean;
  isPlayingHost: boolean;
  connected: boolean;
}

export interface ItoCard {
  id: string;
  ownerId: string;
  cardIndex: number; // 0-based index for players with multiple cards
  number: number; // Unique 1..100 for the round
  clue: string; // Optional clue text (can be empty for charades/sounds)
  revealed: boolean;
}

export interface GameState {
  roomCode: string;
  mode: GameMode;
  phase: GamePhase;
  roundNumber: number;
  roundId: string;
  defaultCardCount: number;
  prompt: RoundPrompt;
  players: Record<string, Player>;
  hostId: string | null;
  cards: Record<string, ItoCard>;
  tableOrder: string[]; // Ordered card IDs from Lowest (1) to Highest (100)
  revealedCount: number;
  isPerfectOrder: boolean | null;
}

export interface RoomConnection {
  id: string;
  state: unknown;
  setState(state: { playerId?: string } | null): unknown;
  send(message: string): void;
  close?(code?: number, reason?: string): void;
}

// ==========================================
// Client & Server Messages
// ==========================================

export type ClientMessage =
  | {
      type: "REGISTER_PROFILE";
      payload: { name: string; isPlayingHost?: boolean };
    }
  | {
      type: "UPDATE_CONFIG";
      payload: {
        mode?: GameMode;
        defaultCardCount?: number;
        isPlayingHost?: boolean;
      };
    }
  | { type: "SELECT_COLOR"; payload: { color: PlayerColorId } }
  | {
      type: "SET_PLAYER_CARDS";
      payload: { playerId: string; cardCount: number };
    }
  | {
      type: "SET_PROMPT";
      payload:
        | { mode: "reroll" }
        | { mode: "select"; promptId: string }
        | {
            mode: "custom";
            text: string;
            lowLabel?: string;
            highLabel?: string;
          };
    }
  | { type: "SET_READY"; payload: { isReady: boolean } }
  | { type: "HOST_START_ROUND"; payload?: { rerollPrompt?: boolean } }
  | { type: "SET_CLUE"; payload: { cardId: string; clue: string } }
  | { type: "PLACE_CARD"; payload: { cardId: string; index: number } }
  | {
      type: "MOVE_CARD";
      payload: { cardId: string; direction: "left" | "right" };
    }
  | { type: "REMOVE_CARD"; payload: { cardId: string } }
  | { type: "START_REVEAL" }
  | { type: "REVEAL_NEXT" }
  | { type: "REVEAL_ALL" }
  | { type: "END_ROUND" }
  | { type: "LEAVE_ROOM" };

export type ServerMessage =
  | { type: "SYNC_STATE"; payload: GameState }
  | {
      type: "CARD_REVEALED";
      payload: {
        cardId: string;
        number: number;
        outOfOrder: boolean;
        isComplete: boolean;
        isPerfect: boolean;
      };
    }
  | { type: "ERROR"; payload: { message: string } };

// ==========================================
// Helper Utilities
// ==========================================

export function evaluateTableOrder(
  tableOrder: string[],
  cards: Record<string, ItoCard>
): { outOfOrderIds: Set<string>; isPerfect: boolean } {
  const outOfOrderIds = new Set<string>();
  let maxSoFar = -Infinity;

  for (const cardId of tableOrder) {
    const card = cards[cardId];
    if (!card || !card.revealed) continue;
    if (card.number < maxSoFar) {
      outOfOrderIds.add(cardId);
    } else {
      maxSoFar = card.number;
    }
  }

  return {
    outOfOrderIds,
    isPerfect: outOfOrderIds.size === 0,
  };
}

function drawUniqueNumbers(count: number): number[] {
  const pool: number[] = [];
  for (let n = 1; n <= 100; n++) {
    pool.push(n);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function makeRoundId(roomCode: string, roundNumber: number): string {
  return `${roomCode}_r${roundNumber}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

// ==========================================
// 2. ito Room State Machine
// ==========================================

export class ItoGame {
  state: GameState;

  constructor(
    roomCode: string,
    private readonly broadcast: (message: string) => void,
    private readonly onStateChange?: () => void
  ) {
    const initialPrompt = getRandomPrompt();
    this.state = {
      roomCode,
      mode: "digital",
      phase: "LOBBY",
      roundNumber: 0,
      roundId: "",
      defaultCardCount: 1,
      prompt: {
        id: initialPrompt.id,
        text: initialPrompt.text,
        category: initialPrompt.category,
        lowLabel: initialPrompt.lowLabel,
        highLabel: initialPrompt.highLabel,
      },
      players: {},
      hostId: null,
      cards: {},
      tableOrder: [],
      revealedCount: 0,
      isPerfectOrder: null,
    };
  }

  restore(state: GameState) {
    this.state = state;
  }

  // ----------------------------------------
  // Connection Lifecycle
  // ----------------------------------------

  handleConnect(conn: RoomConnection, requestUrl: string) {
    const url = new URL(requestUrl);
    const requestedSessionId = url.searchParams.get("sessionId");
    const playerId = requestedSessionId || conn.id;

    const rawName = url.searchParams.get("name");
    const requestedName = rawName
      ? decodeURIComponent(rawName).trim().replace(/\s+/g, " ")
      : "";
    const isPlayingHostParam = url.searchParams.get("isPlayingHost");
    const isPlayingHost =
      isPlayingHostParam !== null ? isPlayingHostParam === "true" : true;

    let player = this.state.players[playerId];

    if (!player) {
      if (requestedName) {
        if (requestedName.length > 16) {
          this.sendError(conn, "Player name cannot exceed 16 characters.");
          try {
            conn.close?.(4000, "Name too long");
          } catch {}
          return;
        }

        const nameLower = requestedName.toLowerCase();
        const isTaken = Object.values(this.state.players).some(
          (p) => p.id !== playerId && p.name.trim().toLowerCase() === nameLower
        );

        if (isTaken) {
          this.sendError(
            conn,
            `The name "${requestedName}" is already taken in this room. Please choose a different name.`
          );
          try {
            conn.close?.(4001, "Name already taken");
          } catch {}
          return;
        }
      }

      const isFirstClient = !this.state.hostId;
      if (isFirstClient) {
        this.state.hostId = playerId;
      }

      const assignedName =
        requestedName || `Player ${Object.keys(this.state.players).length + 1}`;

      player = {
        id: playerId,
        name: assignedName,
        color: this.pickAvailableColor(),
        cardCount: this.state.defaultCardCount,
        isReady: false,
        isHost: isFirstClient,
        isPlayingHost,
        connected: true,
      };
      this.state.players[playerId] = player;
    } else {
      player.connected = true;
      if (requestedName && requestedName !== player.name) {
        const nameLower = requestedName.toLowerCase();
        const isTaken = Object.values(this.state.players).some(
          (p) => p.id !== playerId && p.name.trim().toLowerCase() === nameLower
        );
        if (!isTaken) {
          player.name = requestedName;
        }
      }
    }

    conn.setState({ playerId });

    conn.send(
      JSON.stringify({
        type: "SYNC_STATE",
        payload: this.state,
      } satisfies ServerMessage)
    );

    this.broadcastState();
  }

  handleClose(conn: RoomConnection) {
    const connState = conn.state as { playerId?: string } | undefined;
    const playerId = connState?.playerId || conn.id;

    const player = this.state.players[playerId];
    if (player) {
      player.connected = false;

      if (this.state.phase === "LOBBY" && player.isHost) {
        const connectedPlayers = Object.values(this.state.players).filter(
          (p) => p.connected && p.id !== playerId
        );
        if (connectedPlayers.length > 0) {
          player.isHost = false;
          connectedPlayers[0].isHost = true;
          this.state.hostId = connectedPlayers[0].id;
        }
      }
      this.broadcastState();
    }
  }

  // ----------------------------------------
  // Action Router
  // ----------------------------------------

  handleMessage(sender: RoomConnection, message: string) {
    const connState = sender.state as { playerId?: string } | undefined;
    const senderId = connState?.playerId || sender.id;

    let parsed: ClientMessage;
    try {
      parsed = JSON.parse(message);
    } catch {
      this.sendError(sender, "Invalid message JSON");
      return;
    }

    switch (parsed.type) {
      case "REGISTER_PROFILE":
        this.handleRegisterProfile(sender, senderId, parsed.payload);
        break;

      case "LEAVE_ROOM":
        this.handleLeaveRoom(senderId);
        break;

      case "UPDATE_CONFIG":
        this.handleUpdateConfig(sender, senderId, parsed.payload);
        break;

      case "SELECT_COLOR":
        this.handleSelectColor(sender, senderId, parsed.payload.color);
        break;

      case "SET_PLAYER_CARDS":
        this.handleSetPlayerCards(
          sender,
          senderId,
          parsed.payload.playerId,
          parsed.payload.cardCount
        );
        break;

      case "SET_PROMPT":
        this.handleSetPrompt(sender, senderId, parsed.payload);
        break;

      case "SET_READY":
        this.handleSetReady(senderId, parsed.payload.isReady);
        break;

      case "HOST_START_ROUND":
        this.handleStartRound(
          sender,
          senderId,
          parsed.payload?.rerollPrompt ?? false
        );
        break;

      case "SET_CLUE":
        this.handleSetClue(
          sender,
          senderId,
          parsed.payload.cardId,
          parsed.payload.clue
        );
        break;

      case "PLACE_CARD":
        this.handlePlaceCard(
          sender,
          senderId,
          parsed.payload.cardId,
          parsed.payload.index
        );
        break;

      case "MOVE_CARD":
        this.handleMoveCard(
          sender,
          senderId,
          parsed.payload.cardId,
          parsed.payload.direction
        );
        break;

      case "REMOVE_CARD":
        this.handleRemoveCard(sender, senderId, parsed.payload.cardId);
        break;

      case "START_REVEAL":
        this.handleStartReveal(sender, senderId);
        break;

      case "REVEAL_NEXT":
        this.handleRevealNext(sender, senderId);
        break;

      case "REVEAL_ALL":
        this.handleRevealAll(sender, senderId);
        break;

      case "END_ROUND":
        this.handleEndRound(sender, senderId);
        break;

      default:
        this.sendError(sender, "Unknown message type");
    }
  }

  // ----------------------------------------
  // Handler Implementations
  // ----------------------------------------

  private handleRegisterProfile(
    sender: RoomConnection,
    playerId: string,
    payload: { name: string; isPlayingHost?: boolean }
  ) {
    const player = this.state.players[playerId];
    if (!player) {
      this.sendError(sender, "Player not found.");
      return;
    }

    if (payload.name !== undefined) {
      const cleanName = payload.name.trim().replace(/\s+/g, " ");
      if (cleanName.length === 0) {
        this.sendError(sender, "Player name cannot be empty.");
        return;
      }
      if (cleanName.length > 16) {
        this.sendError(sender, "Player name cannot exceed 16 characters.");
        return;
      }

      const nameLower = cleanName.toLowerCase();
      const isTaken = Object.values(this.state.players).some(
        (p) => p.id !== playerId && p.name.trim().toLowerCase() === nameLower
      );

      if (isTaken) {
        this.sendError(
          sender,
          `The name "${cleanName}" is already taken in this room. Please choose a different name.`
        );
        return;
      }

      player.name = cleanName;
    }

    if (player.isHost && typeof payload.isPlayingHost === "boolean") {
      player.isPlayingHost = payload.isPlayingHost;
    }

    this.broadcastState();
  }

  private handleLeaveRoom(senderId: string) {
    const player = this.state.players[senderId];
    if (player && this.state.phase === "LOBBY") {
      if (player.isHost) {
        const connectedOthers = Object.values(this.state.players).filter(
          (p) => p.connected && p.id !== senderId
        );
        if (connectedOthers.length > 0) {
          connectedOthers[0].isHost = true;
          this.state.hostId = connectedOthers[0].id;
        } else {
          this.state.hostId = null;
        }
      }
      delete this.state.players[senderId];
      this.broadcastState();
    }
  }

  private handleUpdateConfig(
    sender: RoomConnection,
    senderId: string,
    payload: {
      mode?: GameMode;
      defaultCardCount?: number;
      isPlayingHost?: boolean;
    }
  ) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "LOBBY") {
      this.sendError(sender, "Settings can only be changed in the lobby.");
      return;
    }

    if (payload.mode === "physical" || payload.mode === "digital") {
      this.state.mode = payload.mode;
    }

    if (typeof payload.defaultCardCount === "number") {
      const clamped = Math.max(1, Math.min(3, Math.floor(payload.defaultCardCount)));
      this.state.defaultCardCount = clamped;
      for (const p of Object.values(this.state.players)) {
        p.cardCount = clamped;
      }
    }

    const host = this.state.players[senderId];
    if (host && typeof payload.isPlayingHost === "boolean") {
      host.isPlayingHost = payload.isPlayingHost;
    }

    this.broadcastState();
  }

  private handleSelectColor(
    sender: RoomConnection,
    senderId: string,
    color: PlayerColorId
  ) {
    const player = this.state.players[senderId];
    if (!player) return;

    if (!PLAYER_COLORS.some((c) => c.id === color)) {
      this.sendError(sender, "Invalid color selection.");
      return;
    }

    const takenByOther = Object.values(this.state.players).some(
      (p) => p.id !== senderId && p.color === color
    );
    if (takenByOther) {
      this.sendError(sender, "That color is already chosen by another player.");
      return;
    }

    player.color = color;
    this.broadcastState();
  }

  private handleSetPlayerCards(
    sender: RoomConnection,
    senderId: string,
    targetPlayerId: string,
    cardCount: number
  ) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "LOBBY") {
      this.sendError(sender, "Card counts can only be changed in the lobby.");
      return;
    }

    const target = this.state.players[targetPlayerId];
    if (!target) {
      this.sendError(sender, "Player not found.");
      return;
    }

    const clamped = Math.max(1, Math.min(3, Math.floor(cardCount)));
    target.cardCount = clamped;
    this.broadcastState();
  }

  private handleSetPrompt(
    sender: RoomConnection,
    senderId: string,
    payload:
      | { mode: "reroll" }
      | { mode: "select"; promptId: string }
      | { mode: "custom"; text: string; lowLabel?: string; highLabel?: string }
  ) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase === "REVEALING") {
      this.sendError(sender, "Cannot change the prompt during reveal.");
      return;
    }

    if (payload.mode === "reroll") {
      const next = getRandomPrompt(this.state.prompt.id);
      this.state.prompt = {
        id: next.id,
        text: next.text,
        category: next.category,
        lowLabel: next.lowLabel,
        highLabel: next.highLabel,
      };
    } else if (payload.mode === "select") {
      const found = ITO_PROMPTS.find((p) => p.id === payload.promptId);
      if (!found) {
        this.sendError(sender, "Prompt not found.");
        return;
      }
      this.state.prompt = {
        id: found.id,
        text: found.text,
        category: found.category,
        lowLabel: found.lowLabel,
        highLabel: found.highLabel,
      };
    } else if (payload.mode === "custom") {
      const cleanText = payload.text.trim().replace(/\s+/g, " ");
      if (!cleanText) {
        this.sendError(sender, "Custom prompt cannot be empty.");
        return;
      }
      if (cleanText.length > 120) {
        this.sendError(sender, "Custom prompt cannot exceed 120 characters.");
        return;
      }
      this.state.prompt = {
        id: "custom",
        text: cleanText,
        category: "Custom",
        lowLabel: payload.lowLabel?.trim().slice(0, 30) || undefined,
        highLabel: payload.highLabel?.trim().slice(0, 30) || undefined,
      };
    }

    this.broadcastState();
  }

  private handleSetReady(playerId: string, isReady: boolean) {
    const player = this.state.players[playerId];
    if (player) {
      player.isReady = isReady;
      this.broadcastState();
    }
  }

  private handleStartRound(
    sender: RoomConnection,
    senderId: string,
    rerollPrompt: boolean
  ) {
    if (!this.assertHost(sender, senderId)) return;

    const activePlayers = this.getActivePlayers();
    if (activePlayers.length < 1) {
      this.sendError(sender, "At least 1 active player is required to start.");
      return;
    }

    const totalCardsNeeded = activePlayers.reduce(
      (sum, p) => sum + Math.max(1, Math.min(3, p.cardCount)),
      0
    );

    if (totalCardsNeeded > 100) {
      this.sendError(
        sender,
        `Cannot deal ${totalCardsNeeded} unique cards (maximum is 100).`
      );
      return;
    }

    if (rerollPrompt) {
      const next = getRandomPrompt(this.state.prompt.id);
      this.state.prompt = {
        id: next.id,
        text: next.text,
        category: next.category,
        lowLabel: next.lowLabel,
        highLabel: next.highLabel,
      };
    }

    this.state.roundNumber += 1;
    this.state.roundId = makeRoundId(this.state.roomCode, this.state.roundNumber);
    this.state.phase = "PLAYING";
    this.state.cards = {};
    this.state.tableOrder = [];
    this.state.revealedCount = 0;
    this.state.isPerfectOrder = null;

    const numbers = drawUniqueNumbers(totalCardsNeeded);
    let cursor = 0;

    for (const p of activePlayers) {
      p.isReady = false;
      const count = Math.max(1, Math.min(3, p.cardCount));
      for (let i = 0; i < count; i++) {
        const cardId = `r${this.state.roundNumber}_${p.id}_${i}`;
        this.state.cards[cardId] = {
          id: cardId,
          ownerId: p.id,
          cardIndex: i,
          number: numbers[cursor++],
          clue: "",
          revealed: false,
        };
      }
    }

    this.broadcastState();
  }

  private handleSetClue(
    sender: RoomConnection,
    senderId: string,
    cardId: string,
    clue: string
  ) {
    if (this.state.phase !== "PLAYING" || this.state.mode !== "digital") {
      this.sendError(sender, "Clues can only be edited during a digital round.");
      return;
    }

    const card = this.state.cards[cardId];
    if (!card) {
      this.sendError(sender, "Card not found.");
      return;
    }

    if (card.ownerId !== senderId && this.state.hostId !== senderId) {
      this.sendError(sender, "You can only edit clues on your own cards.");
      return;
    }

    card.clue = clue.trim().replace(/\s+/g, " ").slice(0, 60);
    this.broadcastState();
  }

  private handlePlaceCard(
    sender: RoomConnection,
    senderId: string,
    cardId: string,
    index: number
  ) {
    if (this.state.phase !== "PLAYING" || this.state.mode !== "digital") {
      this.sendError(sender, "Cards can only be placed during a digital round.");
      return;
    }

    const card = this.state.cards[cardId];
    if (!card) {
      this.sendError(sender, "Card not found.");
      return;
    }

    if (card.ownerId !== senderId && this.state.hostId !== senderId) {
      this.sendError(sender, "You can only place or move your own cards.");
      return;
    }

    const existingIdx = this.state.tableOrder.indexOf(cardId);
    if (existingIdx !== -1) {
      this.state.tableOrder.splice(existingIdx, 1);
      if (existingIdx < index) {
        index -= 1;
      }
    }

    const clampedIndex = Math.max(
      0,
      Math.min(this.state.tableOrder.length, Math.floor(index))
    );
    this.state.tableOrder.splice(clampedIndex, 0, cardId);
    this.broadcastState();
  }

  private handleMoveCard(
    sender: RoomConnection,
    senderId: string,
    cardId: string,
    direction: "left" | "right"
  ) {
    if (this.state.phase !== "PLAYING" || this.state.mode !== "digital") {
      this.sendError(sender, "Cards can only be moved during a digital round.");
      return;
    }

    const card = this.state.cards[cardId];
    if (!card) {
      this.sendError(sender, "Card not found.");
      return;
    }

    if (card.ownerId !== senderId && this.state.hostId !== senderId) {
      this.sendError(sender, "You can only move your own cards.");
      return;
    }

    const idx = this.state.tableOrder.indexOf(cardId);
    if (idx === -1) return;

    const targetIdx = direction === "left" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= this.state.tableOrder.length) return;

    const order = this.state.tableOrder;
    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
    this.broadcastState();
  }

  private handleRemoveCard(
    sender: RoomConnection,
    senderId: string,
    cardId: string
  ) {
    if (this.state.phase !== "PLAYING" || this.state.mode !== "digital") {
      return;
    }

    const card = this.state.cards[cardId];
    if (!card) return;

    if (card.ownerId !== senderId && this.state.hostId !== senderId) {
      this.sendError(sender, "You can only remove your own cards.");
      return;
    }

    const idx = this.state.tableOrder.indexOf(cardId);
    if (idx !== -1) {
      this.state.tableOrder.splice(idx, 1);
      this.broadcastState();
    }
  }

  private handleStartReveal(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "PLAYING" || this.state.mode !== "digital") {
      this.sendError(sender, "Reveal is only available in digital table mode.");
      return;
    }

    const totalCards = Object.keys(this.state.cards).length;
    if (this.state.tableOrder.length < totalCards) {
      const remaining = totalCards - this.state.tableOrder.length;
      this.sendError(
        sender,
        `${remaining} card${remaining === 1 ? "" : "s"} still need to be placed on the table before revealing.`
      );
      return;
    }

    this.state.phase = "REVEALING";
    this.state.revealedCount = 0;
    this.revealNextCardInternal();
  }

  private handleRevealNext(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "REVEALING") return;
    this.revealNextCardInternal();
  }

  private revealNextCardInternal() {
    const nextIdx = this.state.revealedCount;
    if (nextIdx >= this.state.tableOrder.length) return;

    const cardId = this.state.tableOrder[nextIdx];
    const card = this.state.cards[cardId];
    if (!card) return;

    card.revealed = true;
    this.state.revealedCount = nextIdx + 1;

    const { outOfOrderIds, isPerfect } = evaluateTableOrder(
      this.state.tableOrder,
      this.state.cards
    );
    const outOfOrder = outOfOrderIds.has(cardId);
    const isComplete = this.state.revealedCount >= this.state.tableOrder.length;

    if (isComplete) {
      this.state.phase = "ROUND_COMPLETE";
      this.state.isPerfectOrder = isPerfect;
    }

    this.broadcastState();
    this.broadcast(
      JSON.stringify({
        type: "CARD_REVEALED",
        payload: {
          cardId,
          number: card.number,
          outOfOrder,
          isComplete,
          isPerfect,
        },
      } satisfies ServerMessage)
    );
  }

  private handleRevealAll(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "REVEALING") return;

    let lastCardId = "";
    let lastNumber = 0;
    for (const cardId of this.state.tableOrder) {
      const card = this.state.cards[cardId];
      if (card) {
        card.revealed = true;
        lastCardId = cardId;
        lastNumber = card.number;
      }
    }

    this.state.revealedCount = this.state.tableOrder.length;
    const { outOfOrderIds, isPerfect } = evaluateTableOrder(
      this.state.tableOrder,
      this.state.cards
    );
    this.state.phase = "ROUND_COMPLETE";
    this.state.isPerfectOrder = isPerfect;

    this.broadcastState();
    if (lastCardId) {
      this.broadcast(
        JSON.stringify({
          type: "CARD_REVEALED",
          payload: {
            cardId: lastCardId,
            number: lastNumber,
            outOfOrder: outOfOrderIds.size > 0,
            isComplete: true,
            isPerfect,
          },
        } satisfies ServerMessage)
      );
    }
  }

  private handleEndRound(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;

    this.state.phase = "LOBBY";
    this.state.cards = {};
    this.state.tableOrder = [];
    this.state.revealedCount = 0;
    this.state.isPerfectOrder = null;

    for (const p of Object.values(this.state.players)) {
      p.isReady = false;
    }

    this.broadcastState();
  }

  // ----------------------------------------
  // Helpers
  // ----------------------------------------

  getActivePlayers(): Player[] {
    return Object.values(this.state.players).filter((p) => {
      if (!p.connected) return false;
      if (p.isHost && !p.isPlayingHost) return false;
      return true;
    });
  }

  private pickAvailableColor(): PlayerColorId {
    const used = new Set(Object.values(this.state.players).map((p) => p.color));
    const available = PLAYER_COLORS.find((c) => !used.has(c.id));
    if (available) return available.id;
    const idx = Object.keys(this.state.players).length % PLAYER_COLORS.length;
    return PLAYER_COLORS[idx].id;
  }

  private assertHost(sender: RoomConnection, senderId: string): boolean {
    if (this.state.hostId !== senderId) {
      this.sendError(sender, "Only the host can perform this action.");
      return false;
    }
    return true;
  }

  private sendError(conn: RoomConnection, message: string) {
    conn.send(
      JSON.stringify({
        type: "ERROR",
        payload: { message },
      } satisfies ServerMessage)
    );
  }

  private broadcastState() {
    this.onStateChange?.();
    this.broadcast(
      JSON.stringify({
        type: "SYNC_STATE",
        payload: this.state,
      } satisfies ServerMessage)
    );
  }
}

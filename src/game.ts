// ==========================================
// 1. Types and Interfaces
// ==========================================

export type GamePhase = "LOBBY" | "IN_GAME" | "GAME_OVER";

export interface Player {
  id: string; // Persistent session / connection ID
  name: string;
  isReady: boolean;
  isHost: boolean;
  isPlayingHost: boolean; // Host can participate as a player or act as housekeeping only
  connected: boolean;
}

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  players: Record<string, Player>;
  hostId: string | null;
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
      payload: { isPlayingHost?: boolean };
    }
  | { type: "SET_READY"; payload: { isReady: boolean } }
  | { type: "HOST_START_GAME" }
  | { type: "END_GAME" }
  | { type: "LEAVE_ROOM" }
  | { type: "RESTART_GAME" };

export type ServerMessage =
  | { type: "SYNC_STATE"; payload: GameState }
  | {
      type: "NOTIFICATION";
      payload: {
        tone: "info" | "success" | "error";
        icon: string;
        title: string;
        subtitle: string;
      };
    }
  | { type: "ERROR"; payload: { message: string } };

// ==========================================
// 2. Companion Room State Machine
// ==========================================

export class GameRoom {
  state: GameState;

  constructor(
    roomCode: string,
    private readonly broadcast: (message: string) => void,
    private readonly onStateChange?: () => void
  ) {
    this.state = {
      roomCode,
      phase: "LOBBY",
      players: {},
      hostId: null,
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
  // Action Handlers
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

      case "SET_READY":
        this.handleSetReady(senderId, parsed.payload.isReady);
        break;

      case "HOST_START_GAME":
        this.handleHostStartGame(sender, senderId);
        break;

      case "END_GAME":
        this.handleEndGame(sender, senderId);
        break;

      case "RESTART_GAME":
        this.handleRestartGame(sender, senderId);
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
    payload: { isPlayingHost?: boolean }
  ) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "LOBBY") {
      this.sendError(sender, "Game configuration can only be altered in lobby.");
      return;
    }

    const host = this.state.players[senderId];
    if (host && typeof payload.isPlayingHost === "boolean") {
      host.isPlayingHost = payload.isPlayingHost;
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

  private handleHostStartGame(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "LOBBY") {
      this.sendError(sender, "Game has already started.");
      return;
    }

    const activePlayers = this.getActivePlayers();
    if (activePlayers.length < 1) {
      this.sendError(sender, "At least 1 active player is required to start.");
      return;
    }

    this.state.phase = "IN_GAME";
    for (const p of Object.values(this.state.players)) {
      p.isReady = false;
    }

    this.broadcastState();
  }

  private handleEndGame(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;
    if (this.state.phase !== "IN_GAME") {
      this.sendError(sender, "No active game to end.");
      return;
    }

    this.state.phase = "GAME_OVER";
    this.broadcastState();
  }

  private handleRestartGame(sender: RoomConnection, senderId: string) {
    if (!this.assertHost(sender, senderId)) return;

    this.state.phase = "LOBBY";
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

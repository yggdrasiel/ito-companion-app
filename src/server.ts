import { Server, routePartykitRequest } from "partyserver";
import type { Connection, ConnectionContext, WSMessage } from "partyserver";
import { GameRoom } from "./game";
import type { GameState } from "./game";

export * from "./game";

export interface Env {
  GameRoomServer: DurableObjectNamespace<GameRoomServer>;
}

interface PersistedRoomData {
  state: GameState;
}

export class GameRoomServer extends Server<Env> {
  static options = { hibernate: true };

  private game!: GameRoom;

  private ensureGame(): GameRoom {
    if (!this.game) {
      this.game = new GameRoom(
        this.name,
        (msg) => this.broadcast(msg),
        () => {
          void this.ctx.storage.put<PersistedRoomData>("game", {
            state: this.game.state,
          });
        }
      );
    }
    return this.game;
  }

  async onStart() {
    const game = this.ensureGame();
    const saved = await this.ctx.storage.get<PersistedRoomData>("game");
    if (saved) {
      game.restore(saved.state);
    }
  }

  async onConnect(connection: Connection, ctx: ConnectionContext) {
    this.ensureGame().handleConnect(connection, ctx.request.url);
  }

  async onClose(connection: Connection) {
    this.ensureGame().handleClose(connection);
  }

  async onMessage(connection: Connection, message: WSMessage) {
    if (typeof message !== "string") return;
    this.ensureGame().handleMessage(connection, message);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (
      (await routePartykitRequest(request, env, { cors: true })) ||
      new Response("Not Found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;

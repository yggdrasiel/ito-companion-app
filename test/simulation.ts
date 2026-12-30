import { GameRoom, type RoomConnection } from "../src/game";

class MockConnection implements RoomConnection {
  state: Record<string, unknown> = {};
  messages: unknown[] = [];
  closed = false;

  constructor(public id: string) {}

  setState(newState: { playerId?: string } | null) {
    this.state = newState ? { ...this.state, ...newState } : {};
  }

  send(data: string) {
    this.messages.push(JSON.parse(data));
  }

  close(_code?: number, _reason?: string) {
    this.closed = true;
  }
}

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function createRoom(roomCode = "TEST") {
  const broadcasts: unknown[] = [];
  const room = new GameRoom(roomCode, (msg) => {
    broadcasts.push(JSON.parse(msg));
  });
  return { room, broadcasts };
}

function testRoomLifecycle() {
  console.log("=== Testing Companion Room Lifecycle ===");
  const { room } = createRoom("ABCD");

  // 1. Connect Host (P1) and Player 2 (P2)
  const p1 = new MockConnection("p1");
  room.handleConnect(p1, "http://localhost:8787/party/ABCD?sessionId=p1&name=Alice");

  assert(room.state.hostId === "p1", "First player should become host");
  assert(room.state.players["p1"].name === "Alice", "P1 name should be Alice");
  assert(room.state.players["p1"].isHost === true, "P1 should have isHost=true");

  const p2 = new MockConnection("p2");
  room.handleConnect(p2, "http://localhost:8787/party/ABCD?sessionId=p2&name=Bob");
  assert(Object.keys(room.state.players).length === 2, "Room should have 2 players");

  // 2. Duplicate name rejection
  const pDup = new MockConnection("p3");
  room.handleConnect(pDup, "http://localhost:8787/party/ABCD?sessionId=p3&name=alice");
  assert(pDup.closed === true, "Duplicate name connection should be closed");
  assert(!room.state.players["p3"], "Duplicate player should not be added");

  // 3. Ready state & Host config
  room.handleMessage(p2, JSON.stringify({ type: "SET_READY", payload: { isReady: true } }));
  assert(room.state.players["p2"].isReady === true, "P2 should be ready");

  room.handleMessage(
    p1,
    JSON.stringify({ type: "UPDATE_CONFIG", payload: { isPlayingHost: false } })
  );
  assert(room.state.players["p1"].isPlayingHost === false, "Host should be able to spectate");
  assert(room.getActivePlayers().length === 1, "Only 1 active player when host spectates");

  // 4. Non-host cannot start game
  room.handleMessage(p2, JSON.stringify({ type: "HOST_START_GAME" }));
  assert(room.state.phase === "LOBBY", "Non-host cannot start game");

  // 5. Host starts, ends, and restarts game
  room.handleMessage(p1, JSON.stringify({ type: "HOST_START_GAME" }));
  assert(room.state.phase === "IN_GAME", "Phase should transition to IN_GAME");
  assert(room.state.players["p2"].isReady === false, "Ready flags reset on game start");

  room.handleMessage(p1, JSON.stringify({ type: "END_GAME" }));
  assert(room.state.phase === "GAME_OVER", "Phase should transition to GAME_OVER");

  room.handleMessage(p1, JSON.stringify({ type: "RESTART_GAME" }));
  assert(room.state.phase === "LOBBY", "Phase should return to LOBBY on restart");

  console.log("✅ Room lifecycle tests passed!");
}

function testHostTransferAndReconnect() {
  console.log("=== Testing Host Transfer & Reconnect ===");
  const { room } = createRoom("WXYZ");

  const p1 = new MockConnection("p1");
  const p2 = new MockConnection("p2");
  room.handleConnect(p1, "http://localhost:8787/party/WXYZ?sessionId=p1&name=Host");
  room.handleConnect(p2, "http://localhost:8787/party/WXYZ?sessionId=p2&name=Guest");

  // Host disconnects in lobby -> host transfers to P2
  room.handleClose(p1);
  assert(room.state.players["p1"].connected === false, "P1 should be disconnected");
  assert(room.state.hostId === "p2", "Host should transfer to P2");
  assert(room.state.players["p2"].isHost === true, "P2 should have isHost=true");
  assert(room.state.players["p1"].isHost === false, "P1 should no longer be host");

  // P1 reconnects with same sessionId
  const p1Reconnect = new MockConnection("p1-new-conn");
  room.handleConnect(
    p1Reconnect,
    "http://localhost:8787/party/WXYZ?sessionId=p1&name=Host"
  );
  assert(room.state.players["p1"].connected === true, "P1 should be reconnected");
  assert(Object.keys(room.state.players).length === 2, "Reconnect should not duplicate player");

  // P2 leaves in lobby -> P2 removed, host transfers back to P1
  room.handleMessage(p2, JSON.stringify({ type: "LEAVE_ROOM" }));
  assert(!room.state.players["p2"], "P2 should be removed after LEAVE_ROOM");
  assert(room.state.hostId === "p1", "Host should transfer back to P1");

  console.log("✅ Host transfer & reconnect tests passed!");
}

testRoomLifecycle();
testHostTransferAndReconnect();

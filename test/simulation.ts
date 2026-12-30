import {
  ItoGame,
  evaluateTableOrder,
  type RoomConnection,
} from "../src/game";
import { ITO_PROMPTS } from "../src/prompts";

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

function createRoom(roomCode = "ITOO") {
  const broadcasts: unknown[] = [];
  const room = new ItoGame(roomCode, (msg) => {
    broadcasts.push(JSON.parse(msg));
  });
  return { room, broadcasts };
}

function testLobbyColorsAndCardCounts() {
  console.log("=== Testing Lobby Colors, Prompts & Card Counts ===");
  const { room } = createRoom("ITO1");

  const p1 = new MockConnection("p1");
  const p2 = new MockConnection("p2");
  const p3 = new MockConnection("p3");

  room.handleConnect(p1, "http://localhost:8787/party/ITO1?sessionId=p1&name=Alice");
  room.handleConnect(p2, "http://localhost:8787/party/ITO1?sessionId=p2&name=Bob");
  room.handleConnect(p3, "http://localhost:8787/party/ITO1?sessionId=p3&name=Cara");

  // Auto-assigned distinct colors
  const colors = new Set([
    room.state.players["p1"].color,
    room.state.players["p2"].color,
    room.state.players["p3"].color,
  ]);
  assert(colors.size === 3, "Initial players should get distinct colors");

  // Player picks an untaken color
  room.handleMessage(
    p2,
    JSON.stringify({ type: "SELECT_COLOR", payload: { color: "violet" } })
  );
  assert(room.state.players["p2"].color === "violet", "P2 should switch to violet");

  // Player cannot steal another player's color
  room.handleMessage(
    p3,
    JSON.stringify({ type: "SELECT_COLOR", payload: { color: "violet" } })
  );
  assert(room.state.players["p3"].color !== "violet", "P3 should not steal P2's color");

  // Default card count & per-player override
  assert(room.state.defaultCardCount === 1, "Default card count should start at 1");
  room.handleMessage(
    p1,
    JSON.stringify({
      type: "SET_PLAYER_CARDS",
      payload: { playerId: "p2", cardCount: 2 },
    })
  );
  assert(room.state.players["p1"].cardCount === 1, "P1 should still have 1 card");
  assert(room.state.players["p2"].cardCount === 2, "P2 should have 2 cards");

  // Prompt select, custom, and reroll
  const sample = ITO_PROMPTS[0];
  room.handleMessage(
    p1,
    JSON.stringify({
      type: "SET_PROMPT",
      payload: { mode: "select", promptId: sample.id },
    })
  );
  assert(room.state.prompt.id === sample.id, "Prompt should match selected id");

  room.handleMessage(
    p1,
    JSON.stringify({
      type: "SET_PROMPT",
      payload: {
        mode: "custom",
        text: "Best board games",
        lowLabel: "Meh",
        highLabel: "Masterpiece",
      },
    })
  );
  assert(room.state.prompt.id === "custom", "Prompt id should be custom");
  assert(room.state.prompt.text === "Best board games", "Custom prompt text should match");

  room.handleMessage(
    p1,
    JSON.stringify({ type: "SET_PROMPT", payload: { mode: "reroll" } })
  );
  assert(room.state.prompt.id !== "custom", "Reroll should pick from built-in deck");

  // Deal cards: P1 (1) + P2 (2) + P3 (1) = 4 unique cards in 1..100
  room.handleMessage(p1, JSON.stringify({ type: "HOST_START_ROUND" }));
  const dealtCards = Object.values(room.state.cards);
  assert(dealtCards.length === 4, `Expected 4 dealt cards, got ${dealtCards.length}`);

  const nums = new Set(dealtCards.map((c) => c.number));
  assert(nums.size === 4, "All dealt numbers must be unique");
  for (const n of nums) {
    assert(n >= 1 && n <= 100, `Number ${n} must be between 1 and 100`);
  }

  console.log("✅ Lobby colors, prompts & card counts passed!");
}

function testDigitalTableAndReveal() {
  console.log("=== Testing Digital Table, Clues & One-by-One Reveal ===");
  const { room } = createRoom("ITO2");

  const p1 = new MockConnection("p1");
  const p2 = new MockConnection("p2");
  const p3 = new MockConnection("p3");

  room.handleConnect(p1, "http://localhost:8787/party/ITO2?sessionId=p1&name=Alice");
  room.handleConnect(p2, "http://localhost:8787/party/ITO2?sessionId=p2&name=Bob");
  room.handleConnect(p3, "http://localhost:8787/party/ITO2?sessionId=p3&name=Cara");

  room.handleMessage(
    p1,
    JSON.stringify({ type: "UPDATE_CONFIG", payload: { mode: "digital" } })
  );
  room.handleMessage(p1, JSON.stringify({ type: "HOST_START_ROUND" }));

  const c1 = Object.values(room.state.cards).find((c) => c.ownerId === "p1")!;
  const c2 = Object.values(room.state.cards).find((c) => c.ownerId === "p2")!;
  const c3 = Object.values(room.state.cards).find((c) => c.ownerId === "p3")!;

  // Assign deterministic numbers for order verification
  c1.number = 12;
  c2.number = 55;
  c3.number = 88;

  // Optional clues: P1 sets clue, P2 leaves blank (charades), P3 tries to edit P1's clue (rejected)
  room.handleMessage(
    p1,
    JSON.stringify({ type: "SET_CLUE", payload: { cardId: c1.id, clue: "Cold coffee" } })
  );
  assert(room.state.cards[c1.id].clue === "Cold coffee", "P1 clue should save");

  room.handleMessage(
    p3,
    JSON.stringify({ type: "SET_CLUE", payload: { cardId: c1.id, clue: "Hacked" } })
  );
  assert(room.state.cards[c1.id].clue === "Cold coffee", "Non-owner should not edit P1's clue");

  // P3 cannot place P2's card, but P2 can place their own card
  room.handleMessage(
    p3,
    JSON.stringify({ type: "PLACE_CARD", payload: { cardId: c2.id, index: 0 } })
  );
  assert(room.state.tableOrder.length === 0, "Non-owner non-host cannot place someone else's card");

  room.handleMessage(
    p2,
    JSON.stringify({ type: "PLACE_CARD", payload: { cardId: c2.id, index: 0 } })
  );
  room.handleMessage(
    p1,
    JSON.stringify({ type: "PLACE_CARD", payload: { cardId: c1.id, index: 0 } })
  );
  // Host cannot reveal until all cards are placed
  room.handleMessage(p1, JSON.stringify({ type: "START_REVEAL" }));
  assert(room.state.phase === "PLAYING", "Cannot reveal while cards remain unplaced");

  room.handleMessage(
    p3,
    JSON.stringify({ type: "PLACE_CARD", payload: { cardId: c3.id, index: 2 } })
  );
  assert(
    JSON.stringify(room.state.tableOrder) === JSON.stringify([c1.id, c2.id, c3.id]),
    "Table order should be [c1, c2, c3]"
  );

  // One-by-one reveal
  room.handleMessage(p1, JSON.stringify({ type: "START_REVEAL" }));
  assert(room.state.phase === "REVEALING", "Should enter REVEALING phase");
  assert(room.state.revealedCount === 1, "First card revealed on START_REVEAL");
  assert(room.state.cards[c1.id].revealed === true, "c1 should be revealed");
  assert(room.state.cards[c2.id].revealed === false, "c2 should still be hidden");

  room.handleMessage(p1, JSON.stringify({ type: "REVEAL_NEXT" }));
  assert(room.state.revealedCount === 2, "Second card revealed");
  assert(room.state.phase === "REVEALING", "Still revealing until last card");

  room.handleMessage(p1, JSON.stringify({ type: "REVEAL_NEXT" }));
  assert(room.state.revealedCount === 3, "All 3 cards revealed");
  assert(room.state.phase === "ROUND_COMPLETE", "Should transition to ROUND_COMPLETE");
  assert(room.state.isPerfectOrder === true, "Ascending 12 < 55 < 88 should be perfect");

  // Verify out-of-order detection
  c2.number = 90; // 12, 90, 88 -> c3 is out of order
  const evalResult = evaluateTableOrder(room.state.tableOrder, room.state.cards);
  assert(evalResult.isPerfect === false, "12, 90, 88 should not be perfect");
  assert(evalResult.outOfOrderIds.has(c3.id), "c3 (88 after 90) should be flagged out of order");

  console.log("✅ Digital table & reveal tests passed!");
}

function testPhysicalModeFlow() {
  console.log("=== Testing Physical Cards Mode ===");
  const { room } = createRoom("ITO3");

  const p1 = new MockConnection("p1");
  const p2 = new MockConnection("p2");
  room.handleConnect(p1, "http://localhost:8787/party/ITO3?sessionId=p1&name=Host");
  room.handleConnect(p2, "http://localhost:8787/party/ITO3?sessionId=p2&name=Guest");

  room.handleMessage(
    p1,
    JSON.stringify({ type: "UPDATE_CONFIG", payload: { mode: "physical" } })
  );
  room.handleMessage(p1, JSON.stringify({ type: "HOST_START_ROUND" }));
  assert(room.state.phase === "PLAYING", "Physical mode should enter PLAYING");
  assert(Object.keys(room.state.cards).length === 2, "2 cards dealt in physical mode");

  room.handleMessage(p1, JSON.stringify({ type: "END_ROUND" }));
  assert(room.state.phase === "LOBBY", "END_ROUND returns cleanly to LOBBY");
  assert(Object.keys(room.state.cards).length === 0, "Cards cleared on END_ROUND");

  console.log("✅ Physical mode tests passed!");
}

testLobbyColorsAndCardCounts();
testDigitalTableAndReveal();
testPhysicalModeFlow();

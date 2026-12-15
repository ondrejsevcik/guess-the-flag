import { expect, test } from "vitest";
import { FLAGS, REGIONS } from "../../src/game/flags.ts";
import { Game } from "../../src/game/game.ts";
import { DEFAULT_SETTINGS, PLAYER_COUNTS, ROUND_LENGTHS, roundLengths, type Settings } from "../../src/game/settings.ts";
import { shuffle } from "../../src/game/shuffle.ts";

const newGame = (changes: Partial<Settings> = {}) => new Game({ ...DEFAULT_SETTINGS, ...changes });

function answer(game: Game, correct: boolean): void {
  game.reveal();
  game.judge(correct);
}

/** What a reload does to a game. */
const reload = (game: Game) => Game.restore(JSON.parse(JSON.stringify(game)));

test("players take turns and only correct answers score", () => {
  const game = newGame({ playerCount: 3 });
  expect(game.currentPlayer).toBe(game.players[0]);
  answer(game, true);
  expect(game.currentPlayer).toBe(game.players[1]);
  answer(game, false);
  answer(game, true);
  expect(game.currentPlayer).toBe(game.players[0]);
  expect(game.players.map((p) => p.score)).toEqual([1, 0, 1]);
});

test("a flag can't be judged before it is revealed", () => {
  const game = newGame();
  game.judge(true);
  expect(game.answered).toBe(0);
  expect(game.players[0]!.score).toBe(0);
});

test("a correct answer on the last flag counts", () => {
  const game = newGame({ region: "south-america" });
  while (!game.isOver) answer(game, true);
  expect(game.players.reduce((sum, p) => sum + p.score, 0)).toBe(game.flags.length);
});

test("everyone gets the same number of turns, whatever the settings", () => {
  for (const { value: region } of REGIONS) {
    for (const playerCount of PLAYER_COUNTS) {
      for (const length of ROUND_LENGTHS) {
        const count = newGame({ region, playerCount, length }).flags.length;
        expect(count % playerCount, `${region}, ${playerCount} players, ${length}`).toBe(0);
        expect(count).toBeGreaterThan(0);
        if (length !== "all") expect(count).toBeLessThanOrEqual(length);
      }
    }
  }
  expect(newGame({ playerCount: 4, length: 10 }).flags.length).toBe(8);
  expect(newGame({ playerCount: 5, length: 20 }).flags.length).toBe(20);
  // South America has 15 flags, so one is left out.
  expect(newGame({ region: "south-america", length: "all" }).flags.length).toBe(14);
});

test("a round length that covers the whole region is not offered next to All", () => {
  expect(roundLengths("europe")).toEqual([10, 20, "all"]);
  expect(roundLengths("south-america")).toEqual([10, "all"]);
});

test("blank names fall back to the default ones", () => {
  const game = newGame({ playerCount: 3, names: [" Ondřej ", "  ", "", "Unused", ""] });
  expect(game.players.map((p) => p.name)).toEqual(["Ondřej", "Phoebe", "Ross"]);
});

test("solo: one player takes every turn", () => {
  const game = newGame({ playerCount: 1, length: 10, names: ["Ann", "", "", "", ""] });
  expect(game.players.map((p) => p.name)).toEqual(["You"]);
  while (!game.isOver) answer(game, game.answered < 4);
  expect(game.flags.length).toBe(10);
  expect(game.players[0]!.score).toBe(4);
  expect(reload(game)).toEqual(game);
});

test("ranking puts the highest score first, shares ranks on ties and leaves the players in order", () => {
  const game = newGame({ playerCount: 4 });
  for (const correct of [false, true, false, true]) answer(game, correct);
  expect(game.ranking.map((p) => [p.rank, p.name, p.score])).toEqual([
    [1, "Phoebe", 1],
    [1, "Rachel", 1],
    [3, "Joey", 0],
    [3, "Ross", 0],
  ]);
  expect(game.players.map((p) => p.score)).toEqual([0, 1, 0, 1]);
});

test("a saved game comes back exactly as it was", () => {
  const game = newGame({ playerCount: 3, names: ["Ann", "", "", "", ""] });
  answer(game, true);
  game.reveal();
  expect(reload(game)).toEqual(game);
  while (!game.isOver) answer(game, true);
  expect(reload(game)).toEqual(game);
});

test("a damaged saved game is dropped", () => {
  const good = newGame().toJSON();
  expect(Game.restore(good)).not.toBeNull();
  const bad: unknown[] = [
    null,
    undefined,
    "text",
    {},
    { ...good, settings: { ...good.settings, playerCount: 9 } },
    { ...good, settings: { ...good.settings, names: null } },
    { ...good, flags: [] },
    { ...good, flags: good.flags.slice(1) },
    { ...good, flags: ["nope", ...good.flags.slice(1)] },
    { ...good, scores: [0] },
    { ...good, scores: [0, "1"] },
    { ...good, answered: -1 },
    { ...good, answered: good.flags.length + 1 },
    { ...good, revealed: 1 },
  ];
  for (const data of bad) expect(Game.restore(data), JSON.stringify(data)).toBeNull();
});

test("shuffling keeps every item and leaves the source alone", () => {
  const before = [...FLAGS.africa];
  const shuffled = shuffle(FLAGS.africa);
  expect(FLAGS.africa).toEqual(before);
  expect(new Set(shuffled)).toEqual(new Set(before));
});

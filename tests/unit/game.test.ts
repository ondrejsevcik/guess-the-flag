import { expect, test } from "vitest";
import { FLAGS } from "../../src/game/flags.ts";
import { Game } from "../../src/game/game.ts";
import { shuffle } from "../../src/game/shuffle.ts";

function answer(game: Game, correct: boolean): void {
  game.reveal();
  game.judge(correct);
}

test("players take turns and only correct answers score", () => {
  const game = new Game(3, "europe");
  expect(game.currentPlayer).toBe(game.players[0]);
  answer(game, true);
  expect(game.currentPlayer).toBe(game.players[1]);
  answer(game, false);
  answer(game, true);
  expect(game.currentPlayer).toBe(game.players[0]);
  expect(game.players.map((p) => p.score)).toEqual([1, 0, 1]);
});

test("a flag can't be judged before it is revealed", () => {
  const game = new Game(2, "europe");
  game.judge(true);
  expect(game.answered).toBe(0);
  expect(game.players[0]!.score).toBe(0);
});

test("a correct answer on the last flag counts", () => {
  const game = new Game(2, "south-america");
  while (!game.isOver) answer(game, true);
  expect(game.players.reduce((sum, p) => sum + p.score, 0)).toBe(game.flags.length);
});

test("ranking puts the highest score first and leaves the players in order", () => {
  const game = new Game(2, "europe");
  answer(game, false);
  answer(game, true);
  expect(game.ranking.map((p) => p.score)).toEqual([1, 0]);
  expect(game.players.map((p) => p.score)).toEqual([0, 1]);
});

test("shuffling keeps every item and leaves the source alone", () => {
  const before = [...FLAGS.africa];
  const shuffled = shuffle(FLAGS.africa);
  expect(FLAGS.africa).toEqual(before);
  expect(new Set(shuffled)).toEqual(new Set(before));
});

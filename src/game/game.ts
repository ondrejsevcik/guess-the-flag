import { flagsFor, type Flag } from "./flags.ts";
import { parseSettings, playerNames, turnsEach, type Settings } from "./settings.ts";
import { shuffle } from "./shuffle.ts";

export interface Player {
  name: string;
  score: number;
}

export interface RankedPlayer extends Player {
  /** Tied players share a rank: 1, 1, 3. */
  rank: number;
  /** Place in the playing order, from 0. */
  seat: number;
}

/** A game as plain JSON. */
export interface SavedGame {
  settings: Settings;
  flags: string[];
  scores: number[];
  answered: number;
  revealed: boolean;
}

/** One round: players take turns, each getting the same number of flags. */
export class Game {
  readonly settings: Settings;
  readonly players: Player[];
  readonly flags: Flag[];
  answered = 0;
  revealed = false;

  constructor(settings: Settings, flags = drawFlags(settings)) {
    this.settings = settings;
    this.players = playerNames(settings).map((name) => ({ name, score: 0 }));
    this.flags = flags;
  }

  /** The game `toJSON` saved, or null if the data is damaged or names flags we no longer have. */
  static restore(data: unknown): Game | null {
    if (typeof data !== "object" || data === null) return null;
    const { settings: savedSettings, flags: codes, scores, answered, revealed } = data as SavedGame;
    const settings = parseSettings(savedSettings);
    if (!settings || !Array.isArray(codes) || !Array.isArray(scores)) return null;

    const byCode = new Map(flagsFor("all").map((flag) => [flag.code, flag]));
    const flags = codes.map((code) => byCode.get(code)).filter((flag) => flag !== undefined);
    const isCount = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
    if (
      flags.length === 0 ||
      flags.length !== codes.length ||
      flags.length % settings.playerCount !== 0 ||
      scores.length !== settings.playerCount ||
      !scores.every((score) => isCount(score, flags.length / settings.playerCount)) ||
      !isCount(answered, flags.length) ||
      typeof revealed !== "boolean"
    ) {
      return null;
    }

    const game = new Game(settings, flags);
    game.players.forEach((player, i) => (player.score = scores[i]!));
    game.answered = answered;
    game.revealed = revealed;
    return game;
  }

  toJSON(): SavedGame {
    return {
      settings: this.settings,
      flags: this.flags.map((flag) => flag.code),
      scores: this.players.map((player) => player.score),
      answered: this.answered,
      revealed: this.revealed,
    };
  }

  get currentFlag(): Flag | undefined {
    return this.flags[this.answered];
  }

  get nextFlag(): Flag | undefined {
    return this.flags[this.answered + 1];
  }

  get currentPlayer(): Player {
    return this.players[this.answered % this.players.length]!;
  }

  get isSolo(): boolean {
    return this.players.length === 1;
  }

  get isOver(): boolean {
    return this.answered >= this.flags.length;
  }

  /** Highest score first; equal scores share a rank and keep the playing order. */
  get ranking(): RankedPlayer[] {
    return this.players
      .map((player, seat) => ({ ...player, seat, rank: 1 + this.players.filter((p) => p.score > player.score).length }))
      .sort((a, b) => a.rank - b.rank);
  }

  reveal(): void {
    this.revealed = true;
  }

  /** Judge the revealed answer and pass the turn on. */
  judge(correct: boolean): void {
    if (!this.revealed || this.isOver) return;
    if (correct) this.currentPlayer.score++;
    this.revealed = false;
    this.answered++;
  }
}

function drawFlags(settings: Settings): Flag[] {
  const count = turnsEach(settings) * settings.playerCount;
  return shuffle(flagsFor(settings.region)).slice(0, count);
}

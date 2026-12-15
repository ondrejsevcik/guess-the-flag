import { flagsFor, type Flag, type Region } from "./flags.ts";
import { shuffle } from "./shuffle.ts";

export interface Player {
  name: string;
  score: number;
}

const NAMES = ["Joey", "Phoebe", "Ross", "Rachel", "Monica"];
export const PLAYER_COUNTS = [2, 3, 4, 5];

/** One round: players take turns until every flag of the region was shown. */
export class Game {
  readonly players: Player[];
  readonly flags: Flag[];
  answered = 0;
  revealed = false;

  constructor(playerCount: number, region: Region) {
    this.players = NAMES.slice(0, playerCount).map((name) => ({ name, score: 0 }));
    this.flags = shuffle(flagsFor(region));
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

  get isOver(): boolean {
    return this.answered >= this.flags.length;
  }

  /** Highest score first; equal scores keep the playing order. */
  get ranking(): Player[] {
    return [...this.players].sort((a, b) => b.score - a.score);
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

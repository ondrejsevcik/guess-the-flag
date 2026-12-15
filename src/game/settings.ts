import { flagsFor, REGIONS, type Region } from "./flags.ts";

export const DEFAULT_NAMES = ["Joey", "Phoebe", "Ross", "Rachel", "Monica"];
export const MAX_NAME_LENGTH = 12;
/** In the order they appear on the setup screen. 1 is solo mode. */
export const PLAYER_COUNTS = [2, 3, 4, 5, 1];
export const ROUND_LENGTHS = [10, 20, "all"] as const;
export type RoundLength = (typeof ROUND_LENGTHS)[number];

export interface Settings {
  readonly playerCount: number;
  /** As typed, one per possible player. Blank means the default name. */
  readonly names: readonly string[];
  readonly region: Region;
  readonly length: RoundLength;
}

export const DEFAULT_SETTINGS: Settings = {
  playerCount: 2,
  names: DEFAULT_NAMES.map(() => ""),
  region: "europe",
  length: 20,
};

export function playerNames({ names, playerCount }: Settings): string[] {
  if (playerCount === 1) return ["You"]; // solo mode doesn't ask for a name
  return DEFAULT_NAMES.slice(0, playerCount).map((name, i) => names[i]?.trim() || name);
}

/** Flags per player: everyone gets the same number, so a round may stop short of the chosen length. */
export function turnsEach({ playerCount, region, length }: Settings): number {
  const available = flagsFor(region).length;
  return Math.floor((length === "all" ? available : Math.min(length, available)) / playerCount);
}

/** The round lengths worth offering: a number that covers the whole region is the same as "all". */
export function roundLengths(region: Region): RoundLength[] {
  return ROUND_LENGTHS.filter((length) => length === "all" || length < flagsFor(region).length);
}

/** Settings read back from storage, or null if they are damaged or from an incompatible version. */
export function parseSettings(data: unknown): Settings | null {
  if (typeof data !== "object" || data === null) return null;
  const { playerCount, names, region, length } = data as Settings;
  const valid =
    PLAYER_COUNTS.includes(playerCount) &&
    Array.isArray(names) &&
    names.length === DEFAULT_NAMES.length &&
    names.every((name) => typeof name === "string") &&
    REGIONS.some((r) => r.value === region) &&
    ROUND_LENGTHS.includes(length);
  return valid ? { playerCount, names, region, length } : null;
}

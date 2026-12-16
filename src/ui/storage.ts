import { Game } from "../game/game.ts";
import { DEFAULT_SETTINGS, parseSettings, type Settings } from "../game/settings.ts";

const KEY = "guess-the-flag";

export interface AppState {
  /** What the setup screen shows. A running game keeps its own copy. */
  settings: Settings;
  game: Game | null;
  /** The setup screen is open while a game waits to be continued. */
  paused: boolean;
  /** Sound effects are on. */
  sound: boolean;
}

/** The saved state; anything missing or unreadable falls back to a fresh start. */
export function loadState(): AppState {
  let saved: Partial<Record<keyof AppState, unknown>> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    // Storage is blocked or holds something that isn't ours.
  }
  return {
    settings: parseSettings(saved?.settings) ?? DEFAULT_SETTINGS,
    game: Game.restore(saved?.game),
    paused: saved?.paused === true,
    sound: saved?.sound !== false,
  };
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is blocked or full: the game still works, it just isn't saved.
  }
}

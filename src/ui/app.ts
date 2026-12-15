import { flagImage, REGIONS } from "../game/flags.ts";
import { Game } from "../game/game.ts";
import {
  DEFAULT_NAMES,
  MAX_NAME_LENGTH,
  PLAYER_COUNTS,
  ROUND_LENGTHS,
  turnsEach,
  type Settings,
} from "../game/settings.ts";
import { button, el, link } from "./dom.ts";
import { loadState, saveState } from "./storage.ts";

/** Renders the whole game into `root`, and saves and redraws it after every action. */
export function mountApp(root: HTMLElement): void {
  const state = loadState();

  function update(action: () => void): void {
    action();
    saveState(state);
    render();
  }

  function render(): void {
    // Redrawing drops keyboard focus, so put it back on the same button, or
    // on the screen's main button when that one is gone. A focused name field
    // means a button was tapped while typing: let the on-screen keyboard close.
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const label = focused?.textContent;

    const { game, paused } = state;
    root.replaceChildren(!game || paused ? setupScreen() : game.isOver ? resultsScreen(game) : playScreen(game));

    if (!focused || focused instanceof HTMLInputElement) return;
    const buttons = [...root.querySelectorAll("button")];
    (buttons.find((b) => b.textContent === label) ?? root.querySelector<HTMLElement>(".main"))?.focus();
  }

  function change(changes: Partial<Settings>): void {
    state.settings = { ...state.settings, ...changes };
  }

  function start(settings: Settings): void {
    state.game = new Game(settings);
    state.paused = false;
  }

  function setupScreen(): HTMLElement {
    const { settings } = state;
    const each = turnsEach(settings);

    /** A heading with a row of buttons, one of them selected. */
    function choices<K extends keyof Settings>(
      title: string,
      key: K,
      options: readonly { value: Settings[K]; label: string }[],
    ): Node[] {
      const group = el(
        "div",
        "choices",
        ...options.map(({ value, label }) => {
          const b = button("choice", label, () => update(() => change({ [key]: value })));
          b.setAttribute("aria-pressed", String(value === settings[key]));
          return b;
        }),
      );
      group.role = "group";
      group.ariaLabel = title;
      return [el("h2", "", title), group];
    }

    return el(
      "div",
      "setup",
      el("h1", "", "Guess the Flag"),
      ...choices("How many players?", "playerCount", PLAYER_COUNTS.map((n) => ({ value: n, label: String(n) }))),
      el("div", "names", ...DEFAULT_NAMES.slice(0, settings.playerCount).map((_, i) => nameField(i))),
      ...choices("What continent?", "region", REGIONS),
      ...choices("Include territories?", "territories", [
        { value: false, label: "No" },
        { value: true, label: "Yes" },
      ]),
      ...choices(
        "How many flags?",
        "length",
        ROUND_LENGTHS.map((n) => ({ value: n, label: n === "all" ? "All flags" : String(n) })),
      ),
      el("p", "hint", `${each * settings.playerCount} flags, ${each} for each player`),
      el(
        "div",
        "actions",
        button("big main", "Start game", () => update(() => start(state.settings))),
        ...(state.game && !state.game.isOver
          ? [button("big secondary", "Continue game", () => update(() => (state.paused = false)))]
          : []),
      ),
      el(
        "footer",
        "",
        "Made by ",
        link("https://ondrejsevcik.com", "Ondrej Sevcik"),
        " · ",
        link("https://github.com/ondrejsevcik/guess-the-flag", "Source"),
      ),
    );
  }

  function nameField(index: number): HTMLInputElement {
    const input = el("input");
    input.value = state.settings.names[index]!;
    input.placeholder = DEFAULT_NAMES[index]!;
    input.maxLength = MAX_NAME_LENGTH;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.enterKeyHint = "done";
    input.ariaLabel = `Name of player ${index + 1}`;
    // No redraw while typing: it would replace the field being typed in.
    input.addEventListener("input", () => {
      change({ names: state.settings.names.with(index, input.value) });
      saveState(state);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) input.blur();
    });
    return input;
  }

  function playScreen(game: Game): HTMLElement {
    const flag = game.currentFlag!;

    const bar = el("div", "progress-bar");
    bar.style.width = `${(100 * game.answered) / game.flags.length}%`;

    const image = el("img");
    image.src = flagImage(flag);
    image.alt = "Flag";
    // Fetch the next flag now so it shows at once.
    if (game.nextFlag) new Image().src = flagImage(game.nextFlag);

    const judge = (emoji: string, label: string, correct: boolean) => {
      const b = button("big", emoji, () => update(() => game.judge(correct)));
      b.setAttribute("aria-label", label);
      return b;
    };
    const correct = judge("👍", "Correct", true);
    correct.classList.add("main");

    const answer = el("p", "answer", game.revealed ? flag.name : "");
    answer.setAttribute("aria-live", "polite");

    return el(
      "div",
      "play",
      el("div", "progress", bar),
      el(
        "div",
        "top",
        el(
          "div",
          "players",
          ...game.players.map((p) => {
            const e = el("span", "player", `${p.name} ${p.score}`);
            if (p === game.currentPlayer) e.setAttribute("aria-current", "true");
            return e;
          }),
        ),
        button("secondary", "Menu", () => update(() => (state.paused = true))),
      ),
      el("h1", "", "Guess the flag"),
      el("div", "flag", image),
      answer,
      el(
        "div",
        "actions",
        ...(game.revealed
          ? [correct, judge("👎", "Wrong", false)]
          : [button("big main", "Show me", () => update(() => game.reveal()))]),
      ),
    );
  }

  function resultsScreen(game: Game): HTMLElement {
    const winners = game.ranking.filter((p) => p.rank === 1).map((p) => p.name);
    const trophy = el("div", "trophy", "🏆");
    trophy.ariaHidden = "true";

    return el(
      "div",
      "results",
      trophy,
      el("h1", "", winners.length === 1 ? `${winners[0]} wins!` : "It's a tie!"),
      ...(winners.length === 1 ? [] : [el("p", "", `${joinNames(winners)} share first place`)]),
      el(
        "ol",
        "",
        ...game.ranking.map((p) =>
          el(
            "li",
            p.rank === 1 ? "winner" : "",
            el("span", "rank", `${p.rank}.`),
            " ",
            el("span", "name", p.name),
            " ",
            el("span", "", String(p.score)),
          ),
        ),
      ),
      el(
        "div",
        "actions",
        button("big main", "Play again", () => update(() => start(game.settings))),
        button("big secondary", "Change settings", () => update(() => (state.game = null))),
      ),
    );
  }

  render();
}

/** "A and B", "A, B and C" */
function joinNames(names: string[]): string {
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

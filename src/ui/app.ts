import { flagImage, REGIONS, type Region } from "../game/flags.ts";
import { Game, PLAYER_COUNTS } from "../game/game.ts";
import { button, el, link } from "./dom.ts";

/** Renders the whole game into `root` and redraws it after every action. */
export function mountApp(root: HTMLElement): void {
  let playerCount = 2;
  let region: Region = "europe";
  let game: Game | null = null;

  function update(action: () => void): void {
    action();
    render();
  }

  function render(): void {
    // Redrawing drops keyboard focus, so put it back on the same button, or
    // on the screen's main button when that one is gone.
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const label = focused?.textContent;

    root.replaceChildren(!game ? setupScreen() : game.isOver ? resultsScreen(game) : playScreen(game));

    if (!focused) return;
    const buttons = [...root.querySelectorAll("button")];
    (buttons.find((b) => b.textContent === label) ?? root.querySelector<HTMLElement>(".main"))?.focus();
  }

  function choice(text: string, selected: boolean, onClick: () => void): HTMLButtonElement {
    const b = button("choice", text, () => update(onClick));
    b.setAttribute("aria-pressed", String(selected));
    return b;
  }

  function setupScreen(): HTMLElement {
    return el(
      "div",
      "setup",
      el("h1", "", "Guess the Flag"),
      el("h2", "", "How many players?"),
      el("div", "choices", ...PLAYER_COUNTS.map((n) => choice(String(n), n === playerCount, () => (playerCount = n)))),
      el("h2", "", "What continent?"),
      el(
        "div",
        "choices",
        ...REGIONS.map(({ value, label }) => choice(label, value === region, () => (region = value))),
      ),
      button("main", "Start game", () => update(() => (game = new Game(playerCount, region)))),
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
        "players",
        ...game.players.map((p) => {
          const e = el("span", "player", `${p.name} ${p.score}`);
          if (p === game.currentPlayer) e.setAttribute("aria-current", "true");
          return e;
        }),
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

  function resultsScreen(finished: Game): HTMLElement {
    return el(
      "div",
      "results",
      el("h1", "", "It's over!!"),
      el("h2", "", "The results"),
      el("ol", "", ...finished.ranking.map((p) => el("li", "", `${p.name} - ${p.score}`))),
      button("big main", "New game", () =>
        update(() => {
          game = null;
          playerCount = 2;
          region = "europe";
        }),
      ),
    );
  }

  render();
}

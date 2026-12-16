import { flagImage, REGIONS } from "../game/flags.ts";
import { Game } from "../game/game.ts";
import {
  DEFAULT_NAMES,
  MAX_NAME_LENGTH,
  PLAYER_COUNTS,
  roundLengths,
  turnsEach,
  type Settings,
} from "../game/settings.ts";
import { character, CHARACTER_COUNT, type Mood } from "./characters.ts";
import { button, el } from "./dom.ts";
import { playSound, type Sound } from "./sounds.ts";
import { loadState, saveState } from "./storage.ts";

/** Renders the whole game into `root`, and saves and redraws it after every action. */
export function mountApp(root: HTMLElement): void {
  const state = loadState();
  /** The open setup question, counted from 0. Not saved: a reload starts the setup over. */
  let step = 0;
  /** The character on screen, so that only a new one makes an entrance. */
  let lastLook: number | undefined;

  function update(action: () => void): void {
    action();
    saveState(state);
    render();
    scrollTo(0, 0); // every screen opens at its top
  }

  function play(sound: Sound): void {
    if (state.sound) playSound(sound);
  }

  function render(): void {
    // Redrawing drops keyboard focus, so put it back on the same button, or
    // on the setup question or the main button when that one is gone. A focused name field
    // means a button was tapped while typing: let the on-screen keyboard close.
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const label = focused?.textContent;

    const { game, paused } = state;
    root.replaceChildren(!game || paused ? setupScreen() : game.isOver ? resultsScreen(game) : playScreen(game));

    if (!focused || focused instanceof HTMLInputElement) return;
    const buttons = [...root.querySelectorAll("button")];
    (buttons.find((b) => b.textContent === label) ?? root.querySelector<HTMLElement>(".main, .question"))?.focus({ preventScroll: true });
  }

  /** A screen in a character's colours: `sky` above, the character and its panel of controls below. */
  function screen(
    name: string,
    look: number,
    mood: Mood,
    flag: "?" | "1" | undefined,
    sky: Node[],
    panel: Node[],
  ): HTMLElement {
    // On the page itself, so that the space around the screen matches too.
    document.documentElement.dataset.look = String(look);
    const color = getComputedStyle(document.documentElement).getPropertyValue("--sky").trim();
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = color;

    const hero = character(look, mood, flag);
    if (look !== lastLook) hero.classList.add("enter");
    else if (mood === "cheer") hero.classList.add("hop");
    lastLook = look;

    return el(
      "div",
      `screen ${name}`,
      el("div", "sky", ...sky),
      el("div", "stage", hero, el("div", "panel", ...panel)),
    );
  }

  function change(changes: Partial<Settings>): void {
    state.settings = { ...state.settings, ...changes };
  }

  function start(settings: Settings): void {
    state.game = new Game(settings);
    state.paused = false;
  }

  function openSetup(): void {
    step = 0;
    // A running game waits to be continued; a finished one is done with.
    if (state.game?.isOver) state.game = null;
    else state.paused = true;
  }

  /** Setup asks one question at a time. Picking an answer leads to the next one. */
  function setupScreen(): HTMLElement {
    const { settings } = state;
    const steps = setupSteps();

    const back = button("secondary", "Back", () => update(() => step--));
    const canContinue = step === 0 && state.game && !state.game.isOver;

    return screen("setup", step, "ask", step === 0 ? "?" : undefined, [el("h1", "title", "Guess the Flag")], [
      ...(canContinue
        ? [el("div", "actions", button("big secondary", "Continue game", () => update(() => (state.paused = false))))]
        : []),
      // The first answer decides how many steps there are.
      el("p", "step", step === 0 ? "Step 1" : `Step ${step + 1} of ${steps.length}`),
      ...steps[step]!(settings),
      ...(step > 0 ? [back] : []),
    ]);
  }

  function setupSteps(): ((settings: Settings) => Node[])[] {
    const steps = [playersStep, regionStep, lengthStep];
    return state.settings.playerCount === 1 ? steps : [...steps, namesStep];
  }

  function playersStep(): Node[] {
    return choices(
      "How many players?",
      "playerCount",
      PLAYER_COUNTS.map((n) => ({ value: n, label: n === 1 ? "Just me" : String(n) })),
    );
  }

  function regionStep(): Node[] {
    return choices("What continent?", "region", REGIONS);
  }

  function lengthStep(settings: Settings): Node[] {
    return choices(
      "How many flags?",
      "length",
      roundLengths(settings.region).map((length) => {
        const each = turnsEach({ ...settings, length });
        return {
          value: length,
          label: length === "all" ? "All flags" : `${each * settings.playerCount} flags`,
          hint: settings.playerCount === 1 ? undefined : `${each} for each player`,
        };
      }),
    );
  }

  function namesStep(settings: Settings): Node[] {
    return [
      question("Who is playing?"),
      el("div", "names", ...DEFAULT_NAMES.slice(0, settings.playerCount).map((_, i) => nameField(i))),
      el("div", "actions", button("big main", "Start game", () => update(() => start(state.settings)))),
    ];
  }

  /** A step's heading. It takes the focus when the step opens, so screen readers read it out. */
  function question(title: string): HTMLElement {
    const heading = el("h2", "question", title);
    heading.tabIndex = -1;
    return heading;
  }

  /** A question with a grid of buttons; tapping one saves the answer and opens the next step, or starts the game after the last. */
  function choices<K extends keyof Settings>(
    title: string,
    key: K,
    options: readonly { value: Settings[K]; label: string; hint?: string | undefined }[],
  ): Node[] {
    const group = el(
      "div",
      "choices",
      ...options.map(({ value, label, hint }) => {
        const b = button("big", label, () =>
          update(() => {
            change({ [key]: value });
            step++;
            if (step === setupSteps().length) start(state.settings);
          }),
        );
        if (hint) b.append(" ", el("small", "", hint));
        return b;
      }),
    );
    group.role = "group";
    group.ariaLabel = title;
    return [question(title), group];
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

  /** Changes in place, without a redraw, so that it keeps the keyboard focus. */
  function soundButton(): HTMLButtonElement {
    const b = button("secondary", "", () => {
      state.sound = !state.sound;
      saveState(state);
      show();
      play("reveal");
    });
    b.ariaLabel = "Sound";
    const show = () => {
      b.textContent = state.sound ? "🔊" : "🔇";
      b.ariaPressed = String(state.sound);
    };
    show();
    return b;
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
      const b = button("big", emoji, () => {
        update(() => game.judge(correct));
        play(correct ? "correct" : "wrong");
        if (game.isOver && isWin(game)) play("win");
      });
      b.setAttribute("aria-label", label);
      return b;
    };
    const correct = judge("👍", "Correct", true);
    correct.classList.add("main");

    const answer = el("p", "answer", game.revealed ? flag.name : "");
    answer.setAttribute("aria-live", "polite");

    const { name } = game.currentPlayer;
    const prompt = game.revealed
      ? `Did ${game.isSolo ? "you" : name} guess it right?`
      : game.isSolo
        ? "Whose flag is this?"
        : `${name}, whose flag is this?`;

    // Everyone has their own character; a solo player meets them all in turn.
    const look = (game.isSolo ? game.answered : game.players.indexOf(game.currentPlayer)) % CHARACTER_COUNT;

    return screen("play", look, game.revealed ? "cheer" : "think", undefined, [
      el(
        "div",
        "progress",
        el("div", "progress-track", bar),
        el("span", "", `Flag ${game.answered + 1} of ${game.flags.length}`),
        soundButton(),
      ),
      el(
        "div",
        "top",
        el(
          "div",
          "players",
          ...game.players.map((p, i) => {
            const e = el("span", "player", `${p.name} `, el("b", "", String(p.score)));
            e.dataset.look = String(game.isSolo ? look : i);
            if (p === game.currentPlayer) e.setAttribute("aria-current", "true");
            return e;
          }),
        ),
        button("secondary", "Menu", () => update(openSetup)),
      ),
      el("div", "flag", image),
    ], [
      el("div", "words", answer, el("h1", "", prompt)),
      el(
        "div",
        "actions",
        ...(game.revealed
          ? [correct, judge("👎", "Wrong", false)]
          : [button("big main", "Show me", () => {
              update(() => game.reveal());
              play("reveal");
            })]),
      ),
    ]);
  }

  function resultsScreen(game: Game): HTMLElement {
    const again = el(
      "div",
      "actions",
      button("big main", "Play again", () => update(() => start(game.settings))),
      button("big secondary", "Change settings", () => update(openSetup)),
    );
    const winners = game.ranking.filter((p) => p.rank === 1).map((p) => p.name);

    if (game.isSolo) {
      const { score } = game.players[0]!;
      const good = isWin(game);
      const title = el("h1", "title", `You got ${score} of ${game.flags.length}`);
      return screen("results", 0, good ? "win" : "shrug", good ? "1" : undefined, [title], [again]);
    }

    return screen(
      "results",
      game.ranking[0]!.seat,
      "win",
      "1",
      [
        el("h1", "title", winners.length === 1 ? `${winners[0]} wins!` : "It's a tie!"),
        ...(winners.length === 1 ? [] : [el("p", "", `${joinNames(winners)} share first place`)]),
      ],
      [
        el(
          "ol",
          "",
          ...game.ranking.map((p) => {
            const row = el(
              "li",
              p.rank === 1 ? "winner" : "",
              el("span", "rank", `${p.rank}.`),
              " ",
              el("span", "name", p.name),
              " ",
              el("b", "", String(p.score)),
            );
            row.dataset.look = String(p.seat);
            return row;
          }),
        ),
        again,
      ],
    );
  }

  render();
}

/** Somebody always wins a game between players; a solo player needs half the flags. */
function isWin(game: Game): boolean {
  return !game.isSolo || game.players[0]!.score >= game.flags.length / 2;
}

/** "A and B", "A, B and C" */
function joinNames(names: string[]): string {
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

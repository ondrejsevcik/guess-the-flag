/**
 * The cast: places from around the world (and one above it), one per player,
 * each with its own colours (the `data-look` rules in styles.css). Each rises
 * out of the panel below it. The panel starts at y=160, the bottom of the 400×160
 * box: shapes go on behind it to y=220, so no gap opens when they jump.
 */

export type Mood = "ask" | "think" | "cheer" | "win" | "shrug";

interface Character {
  /** Drawn in the body colour, which `currentColor` also gives. */
  shape: string;
  /** Drawn behind the shape and in front of it. */
  behind: string;
  details: string;
  /** The middle between the eyes, how far each is from it, and their size. */
  face: { x: number; y: number; gap: number; size: number };
  /** How far the inner ends of the eyebrows dip; negative looks worried. */
  brow: number;
  blush: string;
}

const INK = "#1d1424";
const CREAM = "#fff6e3";

const star = (x: number, y: number, r: number) =>
  `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1Q.15-.15 1 0 .15.15 0 1-.15.15-1 0-.15-.15 0-1z" fill="${CREAM}"/>`;
const frond = (angle: number) =>
  `<path transform="translate(92 38) rotate(${angle}) scale(.85)" d="M0 0C14-20 42-20 58 6 40-4 18-2 0 0z" fill="#58cf86"/>`;

const CHARACTERS: readonly Character[] = [
  {
    // A hot-headed volcano
    shape: `<path d="M-30 220Q-14 167 22 160C88 148 118 84 142 28q58 16 116 0c24 56 54 120 120 132q36 7 52 60z"/>`,
    behind: `<g fill="${CREAM}"><circle cx="186" cy="18" r="17"/><circle cx="211" cy="7" r="20"/><circle cx="232" cy="20" r="14"/></g>`,
    details: `<path d="M142 28q58 16 116 0l11 25c-2 17-17 17-20 3-3 27-24 27-27 5-5 13-17 13-21 0-3 23-25 22-27-1-5 11-19 10-21-3-5 8-19 8-22-4z" fill="#e8352e"/>`,
    face: { x: 200, y: 105, gap: 31, size: 12 },
    brow: 6,
    blush: "#f2624f",
  },
  {
    // An iceberg
    shape: `<path d="M13 220L46 160l36-66 44-20 32-58 52 20 40-30 50 74 36 18 18 62 17 60z"/>`,
    behind: "",
    details: `<path d="M250 6l50 74 36 18 18 62 17 60h-40l-27-60-32-72z" fill="#63b9dc"/><path d="M158 16l52 20 40-30 14 48-28-12-20 18-28-20-24 12-22-4z" fill="#fff"/><path d="M82 94l18 22-22 44-30 60H13l33-60z" fill="#d8f5fb"/>`,
    face: { x: 190, y: 92, gap: 38, size: 11 },
    brow: -5,
    blush: "#f7a8c4",
  },
  {
    // A desert island
    shape: `<path d="M-27 220L14 160C66 84 130 62 204 62s136 24 182 98l37 60z"/>`,
    behind: "",
    details: `<path d="M112 98C114 76 108 56 92 38" fill="none" stroke="#8a4b2a" stroke-width="12" stroke-linecap="round"/>${[-160, -115, -62, -8, 40, 140].map(frond).join("")}<circle cx="86" cy="46" r="7" fill="#5b2d1a"/><circle cx="100" cy="48" r="7" fill="#5b2d1a"/><path d="M326 105L328 117L339 120L329 126L329 138L320 130L309 133L314 123L307 114L319 115z" fill="#f0684a" stroke="#f0684a" stroke-width="6" stroke-linejoin="round"/>`,
    face: { x: 212, y: 98, gap: 34, size: 12 },
    brow: 0,
    blush: "#f29b6b",
  },
  {
    // A cactus
    shape: `<path d="M130 220V82a70 70 0 0 1 140 0v138z"/><path d="M140 130H84V88M260 118h54V70" fill="none" stroke="currentColor" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>`,
    behind: "",
    details: `<g stroke="#3f7d35" stroke-width="5" stroke-linecap="round"><path d="M164 38v10M236 38v10M200 34v10M147 112v10M253 92v10M84 92v10M314 76v10M150 70v8M250 136v8"/></g><g fill="#ff6fa8"><circle cx="188" cy="13" r="10"/><circle cx="212" cy="13" r="10"/><circle cx="200" cy="4" r="10"/></g><circle cx="200" cy="13" r="6" fill="#ffd34d"/>`,
    face: { x: 200, y: 82, gap: 27, size: 13 },
    brow: -3,
    blush: "#f08a7a",
  },
  {
    // The moon
    shape: `<circle cx="200" cy="150" r="140"/>`,
    behind: star(38, 60, 14) + star(362, 34, 11) + star(336, 92, 7) + star(84, 14, 7),
    details: `<g fill="#a78be6"><ellipse cx="128" cy="62" rx="19" ry="15"/><ellipse cx="262" cy="42" rx="14" ry="10"/><ellipse cx="300" cy="108" rx="17" ry="21"/><circle cx="92" cy="124" r="9"/></g>`,
    face: { x: 204, y: 94, gap: 36, size: 14 },
    brow: 0,
    blush: "#f59ac9",
  },
];

export const CHARACTER_COUNT = CHARACTERS.length;

const line = (d: string, width = 5) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const LAUGH = `<path d="M-19-5Q0 1 19-5 18 19 0 19T-19-5z" fill="${INK}"/><path d="M-11 12Q0 2 11 12 6 19 0 19T-11 12z" fill="#ff7d8e"/>`;
const MOUTHS: Record<Mood, string> = {
  ask: line("M-13 0Q-2 11 13-3"),
  think: line("M-3 5q7-7 15-3"),
  cheer: LAUGH,
  win: LAUGH,
  shrug: line("M-13 6Q0-5 13 6"),
};

/** Where the eyes move to: down at the question, up at the flag, or straight at you. */
const GAZE: Record<Mood, readonly [number, number]> = {
  ask: [0, 3],
  think: [5, -5],
  cheer: [0, 0],
  win: [0, 0],
  shrug: [-4, 2],
};

function drawFace({ face: { x, y, gap, size }, brow, blush }: Character, mood: Mood): string {
  const [dx, dy] = GAZE[mood];
  const sides = [-1, 1];
  const eyes = sides
    .map((side) =>
      mood === "win"
        ? line(`M${side * gap - size} 4q${size}-16 ${size * 2} 0`, 6)
        : `<ellipse cx="${side * gap + dx}" cy="${dy}" rx="${size * 0.75}" ry="${size}" fill="${INK}"/><circle cx="${side * gap + dx + size * 0.25}" cy="${dy - size * 0.4}" r="${size * 0.28}" fill="${CREAM}"/>`,
    )
    .join("");
  const brows = sides
    .map((side) => {
      // One eyebrow goes up while thinking.
      const top = -size - 8 + (mood === "think" ? (side > 0 ? -7 : 2) : 0);
      return line(`M${side * (gap + 10)} ${top - brow / 2}L${side * (gap - 9)} ${top + brow / 2}`);
    })
    .join("");
  const cheeks = sides
    .map((side) => `<ellipse cx="${side * (gap + 17)}" cy="20" rx="10" ry="6" fill="${blush}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y})">${cheeks}${brows}<g class="eyes">${eyes}</g><g transform="translate(0 23)">${MOUTHS[mood]}</g></g>`;
}

/** A pennant planted behind the character. */
const pennant = (text: string) =>
  `<path d="M312 220V-30" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/><path d="M315-32l74 28-74 28z" fill="#ffd34d"/><text x="335" y="7" font-size="30" font-weight="900" fill="${INK}" text-anchor="middle">${text}</text>`;

/** A decorative drawing, with a pennant if there is text for it. Sizes and colours are attributes, as the CSP blocks inline styles. */
export function character(look: number, mood: Mood, flag?: "?" | "1"): HTMLElement {
  const who = CHARACTERS[look]!;
  const div = document.createElement("div");
  div.className = "character";
  div.ariaHidden = "true";
  div.innerHTML = `<svg viewBox="0 0 400 160">${flag ? pennant(flag) : ""}${who.behind}<g class="shape">${who.shape}</g>${who.details}${drawFace(who, mood)}</svg>`;
  return div;
}

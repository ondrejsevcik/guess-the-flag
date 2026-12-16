/** One note: an oscillator gliding from one pitch (Hz) to another while it fades out. Times are in seconds. */
interface Note {
  at: number;
  length: number;
  from: number;
  to?: number;
  volume: number;
}

// Pitches stay above 150 Hz: phone speakers can't play much below that.
const SOUNDS = {
  /** A rising pop, then a bright chord. */
  reveal: [
    { at: 0, length: 0.1, from: 300, to: 700, volume: 0.3 },
    { at: 0.1, length: 0.35, from: 784, volume: 0.2 },
    { at: 0.1, length: 0.35, from: 988, volume: 0.15 },
  ],
  /** Two notes up. */
  correct: [
    { at: 0, length: 0.15, from: 880, volume: 0.25 },
    { at: 0.1, length: 0.35, from: 1319, volume: 0.25 },
  ],
  /** Two droopy notes down. */
  wrong: [
    { at: 0, length: 0.18, from: 392, to: 311, volume: 0.35 },
    { at: 0.17, length: 0.33, from: 311, to: 156, volume: 0.35 },
  ],
  /** Runs up to a held chord. Starts late, to follow the sound of the last answer. */
  win: [
    { at: 0.45, length: 0.15, from: 523, volume: 0.25 },
    { at: 0.57, length: 0.15, from: 659, volume: 0.25 },
    { at: 0.69, length: 0.15, from: 784, volume: 0.25 },
    { at: 0.81, length: 0.8, from: 1047, volume: 0.22 },
    { at: 0.81, length: 0.8, from: 784, volume: 0.15 },
    { at: 0.81, length: 0.8, from: 659, volume: 0.15 },
  ],
} satisfies Record<string, Note[]>;

export type Sound = keyof typeof SOUNDS;

let context: AudioContext | undefined;

/** Plays a sound. Call it from a tap: browsers keep a page silent until then. */
export function playSound(sound: Sound): void {
  try {
    context ??= new AudioContext();
    // Phones suspend it when the game goes to the background.
    if (context.state !== "running") context.resume().catch(() => {});
    schedule(context, sound);
  } catch {
    // No audio here: the game works without it.
  }
}

/** Also used with an OfflineAudioContext, to listen to or measure a sound without playing the game. */
export function schedule(audio: BaseAudioContext, sound: Sound): void {
  // Up to a semitone off either way, so that hearing it every turn doesn't grate.
  const detune = Math.random() * 200 - 100;
  for (const { at, length, from, to = from, volume } of SOUNDS[sound] as Note[]) {
    const start = audio.currentTime + at;
    const end = start + length;

    const oscillator = audio.createOscillator();
    oscillator.type = "triangle";
    oscillator.detune.value = detune;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, end);

    // Never jump to or from silence: that clicks.
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, end);

    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end);
  }
}

// Tiny Web-Audio sound library. No external assets — each SFX is a
// short synthesized tone so we don't ship audio files. Calls are
// safe to make from SSR (they no-op until the browser's AudioContext
// is available and the user has interacted with the page).

let ctx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    try {
      ctx = new C();
    } catch {
      return null;
    }
  }
  // Some browsers suspend the context until a user gesture — resume
  // lazily so the first post-gesture call starts producing sound.
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

type Blip = { freq: number; duration: number; type?: OscillatorType; volume?: number; attack?: number; release?: number };

function blip({ freq, duration, type = "sine", volume = 0.08, attack = 0.005, release = 0.04 }: Blip, at = 0) {
  const c = getCtx();
  if (!c || !enabled) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const start = c.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.linearRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(start);
  osc.stop(start + duration + release);
}

export const sfx = {
  setEnabled(v: boolean) {
    enabled = v;
  },
  // Cheerful two-note chirp for a match.
  match() {
    blip({ freq: 660, duration: 0.12, type: "triangle", volume: 0.08 }, 0);
    blip({ freq: 880, duration: 0.18, type: "triangle", volume: 0.08 }, 0.08);
  },
  // Descending two-note plonk for a miss.
  miss() {
    blip({ freq: 220, duration: 0.14, type: "sawtooth", volume: 0.05 }, 0);
    blip({ freq: 165, duration: 0.2,  type: "sawtooth", volume: 0.05 }, 0.1);
  },
  // Single clean ping for star gained.
  star() {
    blip({ freq: 1200, duration: 0.15, type: "sine", volume: 0.06 }, 0);
    blip({ freq: 1600, duration: 0.2,  type: "sine", volume: 0.05 }, 0.06);
  },
  // Four-note rise for tier-up / big celebration.
  tierUp() {
    [523, 659, 784, 1046].forEach((f, i) => {
      blip({ freq: f, duration: 0.18, type: "triangle", volume: 0.08 }, i * 0.1);
    });
  },
  // Soft coin-drop for buying something.
  buy() {
    blip({ freq: 988, duration: 0.08, type: "square", volume: 0.05 }, 0);
    blip({ freq: 1319, duration: 0.14, type: "square", volume: 0.05 }, 0.05);
  },
  // Quick click for taps / button presses (kept subtle).
  click() {
    blip({ freq: 800, duration: 0.04, type: "square", volume: 0.03 }, 0);
  },
  // Finale round chime — six-note ascending arpeggio, longer sustain.
  // Used for the special round-9 reveal in Vs Mode. Distinct from
  // tierUp() so the ear can tell "this is the match-deciding reveal."
  finale() {
    [523, 659, 784, 988, 1175, 1397].forEach((f, i) => {
      blip({ freq: f, duration: 0.26, type: "sine", volume: 0.09, release: 0.1 }, i * 0.08);
    });
  },
};

export default sfx;

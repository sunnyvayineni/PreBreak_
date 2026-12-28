/** Short sounds made in the browser, so there is no audio file to load. */

const KEY = 'prebreak_sound';
let audio: AudioContext | null = null;

export const soundOn = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};

export const setSound = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Private windows may refuse storage; the choice then lasts until the page closes
  }
};

function tone(from: number, to: number, start: number, length: number, volume: number) {
  const at = audio!.currentTime + start;
  const wave = audio!.createOscillator();
  const level = audio!.createGain();
  wave.type = 'sine';
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(volume, at + 0.004);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  wave.connect(level).connect(audio!.destination);
  wave.start(at);
  wave.stop(at + length);
}

/** A soft tap for most things, and two rising notes for the main action of a page. */
export function playClick(kind: 'tap' | 'main') {
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    if (kind === 'main') {
      tone(660, 680, 0, 0.09, 0.07);
      tone(990, 1010, 0.055, 0.13, 0.06);
    } else {
      tone(1150, 720, 0, 0.05, 0.05);
    }
  } catch {
    // No sound is better than a broken button
  }
}

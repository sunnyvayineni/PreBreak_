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

function tone(from: number, to: number, length: number, volume: number) {
  const at = audio!.currentTime;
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

/** A short tap, slightly deeper for the main action of a page. */
export function playClick(kind: 'tap' | 'main') {
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    if (kind === 'main') {
      tone(620, 300, 0.07, 0.09);
    } else {
      tone(1000, 520, 0.045, 0.05);
    }
  } catch {
    // No sound is better than a broken button
  }
}

// Synthesised WebAudio sounds — no audio files. Every effect is a short
// oscillator/noise burst built on demand; the context is created lazily on the
// first user gesture so the page never asks for sound before it is wanted.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  /** Resume the context after a gesture; safe to call any time. */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock,
    shoot() {
      tone(880, 220, 0.09, 'square', 0.12);
    },
    pickup(chain) {
      // The pitch climbs with the chain, so a long chain sounds like a climb.
      const base = 520 + Math.min(chain, 8) * 70;
      tone(base, base * 1.5, 0.12, 'sine', 0.25);
    },
    hit() {
      noise(0.35, 0.4, 900);
      tone(180, 40, 0.35, 'sawtooth', 0.3);
    },
    explosion() {
      noise(0.25, 0.3, 1400);
      tone(320, 60, 0.2, 'triangle', 0.2);
    },
    bomb() {
      noise(0.5, 0.4, 600);
      tone(90, 30, 0.5, 'sine', 0.35);
    },
    waveClear() {
      tone(523, 523, 0.1, 'sine', 0.22);
      setTimeout(() => tone(659, 659, 0.1, 'sine', 0.22), 90);
      setTimeout(() => tone(784, 784, 0.18, 'sine', 0.25), 180);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.25);
      setTimeout(() => tone(311, 311, 0.18, 'triangle', 0.25), 170);
      setTimeout(() => tone(233, 180, 0.4, 'triangle', 0.25), 340);
    },
  };
}

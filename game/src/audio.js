// Lumen Drift — sound: every beep is synthesized with the Web Audio API,
// so the game ships no audio files and plays with no network request.
// The first user gesture starts the audio context; until then it is silent.
export function createAudio() {
  let context = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(frequency, seconds, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopHum();
      return muted;
    },
    isMuted() {
      return muted;
    },
    ping() {
      tone(880, 0.5, 'sine', 0.12, 1320);
    },
    pickup() {
      tone(520, 0.12, 'triangle', 0.14, 780);
      setTimeout(() => tone(780, 0.16, 'triangle', 0.12, 1040), 90);
    },
    discovery() {
      tone(440, 0.3, 'sine', 0.14, 660);
      setTimeout(() => tone(660, 0.3, 'sine', 0.12, 880), 160);
      setTimeout(() => tone(880, 0.5, 'sine', 0.1, 1174), 320);
    },
    alarm() {
      tone(220, 0.25, 'sawtooth', 0.1, 160);
    },
    dock() {
      tone(330, 0.2, 'sine', 0.12, 495);
    },
    startHum() {
      if (muted || hum) return;
      const ctx = ensure();
      if (!ctx) return;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(52, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start();
      hum = { oscillator, gain };
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.oscillator.stop();
      } catch {
        // Already stopped.
      }
      hum = null;
    },
  };
}

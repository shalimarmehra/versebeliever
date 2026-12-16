/**
 * Offline, zero-dependency Web Audio API gentle worship pad generator.
 * Creates warm sustained major/ninth chords slowly fading between serene harmonies
 * for unhurried Scripture reflection inside Jesus Reels.
 */

const PROGRESSION_FREQS = [
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
  [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
  [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9
  [116.54, 174.61, 220.0, 261.63, 349.23], // Bbmaj9
];

export function createWorshipAmbientPlayer() {
  let ctx = null;
  let masterGain = null;
  let filterNode = null;
  let activeVoices = [];
  let stepTimer = null;
  let stepIdx = 0;
  let running = false;

  const stopVoices = () => {
    for (const v of activeVoices) {
      try {
        v.gain.gain.cancelScheduledValues(ctx?.currentTime || 0);
        if (ctx) {
          v.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
        }
        setTimeout(() => {
          try {
            v.osc.stop();
            v.osc.disconnect();
            v.gain.disconnect();
          } catch {
            // Already stopped
          }
        }, 850);
      } catch {
        // Ignore cleanup errors
      }
    }
    activeVoices = [];
  };

  const playChord = (freqs) => {
    if (!ctx || !filterNode || !running) return;
    stopVoices();
    const now = ctx.currentTime;

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 2) * 3.5, now);

      const targetLevel = 0.042 / Math.max(1, i * 0.45 + 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetLevel, now + 2.2);
      gain.gain.setValueAtTime(targetLevel, now + 6.2);

      osc.connect(gain);
      gain.connect(filterNode);
      osc.start(now);
      activeVoices.push({ osc, gain });
    });
  };

  return {
    start() {
      if (typeof window === "undefined") return false;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      if (!ctx) {
        ctx = new AudioCtx();
        filterNode = ctx.createBiquadFilter();
        filterNode.type = "lowpass";
        filterNode.frequency.value = 680;
        filterNode.Q.value = 0.6;

        masterGain = ctx.createGain();
        masterGain.gain.value = 0.72;
        filterNode.connect(masterGain);
        masterGain.connect(ctx.destination);
      }

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      if (running) return true;
      running = true;
      playChord(PROGRESSION_FREQS[stepIdx % PROGRESSION_FREQS.length]);
      stepTimer = setInterval(() => {
        if (!running) return;
        stepIdx = (stepIdx + 1) % PROGRESSION_FREQS.length;
        playChord(PROGRESSION_FREQS[stepIdx]);
      }, 7200);
      return true;
    },

    stop() {
      running = false;
      if (stepTimer) {
        clearInterval(stepTimer);
        stepTimer = null;
      }
      stopVoices();
    },

    isPlaying() {
      return running;
    },

    destroy() {
      this.stop();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
        masterGain = null;
        filterNode = null;
      }
    },
  };
}

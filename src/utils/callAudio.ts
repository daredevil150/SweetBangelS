/**
 * Web Audio API synthesizer for phone and video calling tones.
 * Completely self-contained without external audio assets.
 */

let audioCtx: AudioContext | null = null;
let ringInterval: ReturnType<typeof setInterval> | null = null;
let ringOscillators: OscillatorNode[] = [];
let ringGainNode: GainNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Starts outgoing ringback tone (dual-frequency 440Hz + 480Hz)
 */
export function startOutgoingRingtone(): void {
  stopRingtone();
  const ctx = getAudioContext();
  if (!ctx) return;

  const playBurst = () => {
    try {
      if (!ctx || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(440, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(480, now);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
      gain.gain.setValueAtTime(0.08, now + 1.8);
      gain.gain.linearRampToValueAtTime(0, now + 2.0);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 2.05);
      osc2.stop(now + 2.05);
    } catch {
      // Audio permission or context error
    }
  };

  playBurst();
  ringInterval = setInterval(playBurst, 4000);
}

/**
 * Starts incoming call melodic chime
 */
export function startIncomingRingtone(): void {
  stopRingtone();
  const ctx = getAudioContext();
  if (!ctx) return;

  const playTune = () => {
    try {
      if (!ctx || ctx.state === 'closed') return;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      const now = ctx.currentTime;

      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = now + index * 0.18;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0, noteStart);
        gain.gain.linearRampToValueAtTime(0.12, noteStart + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(noteStart);
        osc.stop(noteStart + 0.38);
      });
    } catch {
      // Ignore audio error
    }
  };

  playTune();
  ringInterval = setInterval(playTune, 2400);
}

/**
 * Stops any active ringtone
 */
export function stopRingtone(): void {
  stopCallWaitingBeeps();
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
  ringOscillators.forEach(osc => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {}
  });
  ringOscillators = [];
  if (ringGainNode) {
    try {
      ringGainNode.disconnect();
    } catch {}
    ringGainNode = null;
  }
}

/**
 * Connected chime (pleasant rising chord)
 */
export function playConnectChime(): void {
  stopRingtone();
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.42);
    });
  } catch {}
}

/**
 * Call end chime (descending tones)
 */
export function playEndChime(): void {
  stopRingtone();
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    [520, 390].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.15;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.38);
    });
  } catch {}
}

let waitingBeepInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Call waiting discreet double-beep (used when receiving a call while already in an active session)
 */
export function playCallWaitingDoubleBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [0, 0.18].forEach(offset => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(425, now + offset);
      gain.gain.setValueAtTime(0, now + offset);
      gain.gain.linearRampToValueAtTime(0.08, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  } catch {}
}

export function startCallWaitingBeeps(): void {
  stopCallWaitingBeeps();
  playCallWaitingDoubleBeep();
  waitingBeepInterval = setInterval(playCallWaitingDoubleBeep, 3500);
}

export function stopCallWaitingBeeps(): void {
  if (waitingBeepInterval) {
    clearInterval(waitingBeepInterval);
    waitingBeepInterval = null;
  }
}

/**
 * Discreet message chime when a new chat message arrives
 */
export function playMessageReceivedChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.04, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  } catch {}
}


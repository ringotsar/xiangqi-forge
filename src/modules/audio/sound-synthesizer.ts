/**
 * Synthesizes Xiangqi sound effects from Web Audio nodes without audio assets.
 *
 * @remarks
 * This module schedules procedural audio only; settings persistence and playback
 * decisions belong to the audio service.
 *
 * @packageDocumentation
 */
/**
 * Xiangqi Forge Web Audio Procedural Sound Synthesizer
 *
 * Implements pure procedural audio generation for tactile game feedback:
 * 1. Traditional wooden piece snap (pose de pièce)
 * 2. Heavy dual-impact wood collision (capture)
 * 3. Resonant bronze gong / bell warning (Jiāng! - 将!)
 * 4. Chinese pentatonic victory flourish & somber defeat motif
 */

/**
 * Creates a short white-noise buffer for tactile mechanical attack transients.
 */
function createNoiseBuffer(ctx: AudioContext, durationSeconds: number): AudioBuffer {
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    // White noise in [-1.0, 1.0]
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Cleanly schedules cleanup and disconnection of audio nodes after sound completes.
 */
function scheduleNodeCleanup(nodes: readonly AudioNode[], delayMs: number): void {
  setTimeout(
    () => {
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore errors if node is already disconnected
        }
      }
    },
    Math.max(50, delayMs),
  );
}

/**
 * Traditional Xiangqi Wood Snap:
 * Crisp mechanical high-frequency transient + descending pitch wood cavity resonance (~480Hz -> 290Hz).
 */
export function synthesizeMoveSound(
  ctx: AudioContext,
  destination: AudioNode,
  masterVolume: number,
): void {
  const now = ctx.currentTime;
  const nodesToClean: AudioNode[] = [];

  // Random micro-variation (±3%) so successive moves feel organic
  const pitchFactor = 0.97 + Math.random() * 0.06;

  // 1. High-frequency mechanical transient (wood surface snap)
  const noiseBuffer = createNoiseBuffer(ctx, 0.02);
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(2800 * pitchFactor, now);
  noiseFilter.Q.setValueAtTime(2.5, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.45 * masterVolume, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);

  noiseSource.start(now);
  noiseSource.stop(now + 0.02);
  nodesToClean.push(noiseSource, noiseFilter, noiseGain);

  // 2. Primary wood resonance (dense rosewood / sandalwood "thock")
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520 * pitchFactor, now);
  osc.frequency.exponentialRampToValueAtTime(260 * pitchFactor, now + 0.045);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.7 * masterVolume, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

  const oscFilter = ctx.createBiquadFilter();
  oscFilter.type = 'lowpass';
  oscFilter.frequency.setValueAtTime(1400 * pitchFactor, now);

  osc.connect(oscFilter);
  oscFilter.connect(oscGain);
  oscGain.connect(destination);

  osc.start(now);
  osc.stop(now + 0.065);
  nodesToClean.push(osc, oscFilter, oscGain);

  // 3. Subtle low-end board impact thump (~110Hz)
  const subOsc = ctx.createOscillator();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(130 * pitchFactor, now);
  subOsc.frequency.exponentialRampToValueAtTime(75 * pitchFactor, now + 0.04);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.35 * masterVolume, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

  subOsc.connect(subGain);
  subGain.connect(destination);

  subOsc.start(now);
  subOsc.stop(now + 0.05);
  nodesToClean.push(subOsc, subGain);

  scheduleNodeCleanup(nodesToClean, 150);
}

/**
 * Distinctive Xiangqi Piece Capture:
 * Dual wooden collision (striking piece + board impact) with heavier low-end knock.
 */
export function synthesizeCaptureSound(
  ctx: AudioContext,
  destination: AudioNode,
  masterVolume: number,
): void {
  const now = ctx.currentTime;
  const nodesToClean: AudioNode[] = [];
  const pitchFactor = 0.95 + Math.random() * 0.08;

  // First Strike (t = 0): Piece-on-piece sharp collision
  const noiseBuffer1 = createNoiseBuffer(ctx, 0.025);
  const noiseSource1 = ctx.createBufferSource();
  noiseSource1.buffer = noiseBuffer1;

  const noiseFilter1 = ctx.createBiquadFilter();
  noiseFilter1.type = 'bandpass';
  noiseFilter1.frequency.setValueAtTime(3200 * pitchFactor, now);
  noiseFilter1.Q.setValueAtTime(3.0, now);

  const noiseGain1 = ctx.createGain();
  noiseGain1.gain.setValueAtTime(0.6 * masterVolume, now);
  noiseGain1.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

  noiseSource1.connect(noiseFilter1);
  noiseFilter1.connect(noiseGain1);
  noiseGain1.connect(destination);

  noiseSource1.start(now);
  noiseSource1.stop(now + 0.03);
  nodesToClean.push(noiseSource1, noiseFilter1, noiseGain1);

  // Second Strike (t = 0.016s): Heavy displacement onto the board
  const t2 = now + 0.016;

  const oscStrike = ctx.createOscillator();
  oscStrike.type = 'triangle';
  oscStrike.frequency.setValueAtTime(380 * pitchFactor, t2);
  oscStrike.frequency.exponentialRampToValueAtTime(160 * pitchFactor, t2 + 0.07);

  const strikeGain = ctx.createGain();
  strikeGain.gain.setValueAtTime(0.85 * masterVolume, t2);
  strikeGain.gain.exponentialRampToValueAtTime(0.001, t2 + 0.09);

  const strikeFilter = ctx.createBiquadFilter();
  strikeFilter.type = 'lowpass';
  strikeFilter.frequency.setValueAtTime(1100, t2);

  oscStrike.connect(strikeFilter);
  strikeFilter.connect(strikeGain);
  strikeGain.connect(destination);

  oscStrike.start(t2);
  oscStrike.stop(t2 + 0.1);
  nodesToClean.push(oscStrike, strikeFilter, strikeGain);

  // Deep resonant thud
  const subOsc = ctx.createOscillator();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(170 * pitchFactor, t2);
  subOsc.frequency.exponentialRampToValueAtTime(60 * pitchFactor, t2 + 0.07);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.55 * masterVolume, t2);
  subGain.gain.exponentialRampToValueAtTime(0.001, t2 + 0.08);

  subOsc.connect(subGain);
  subGain.connect(destination);

  subOsc.start(t2);
  subOsc.stop(t2 + 0.09);
  nodesToClean.push(subOsc, subGain);

  scheduleNodeCleanup(nodesToClean, 200);
}

/**
 * Check Warning Sound ("Jiāng!" - 将!):
 * Struck Chinese bronze gong / temple chime with lingering harmonic resonance and subtle tremolo.
 */
export function synthesizeCheckSound(
  ctx: AudioContext,
  destination: AudioNode,
  masterVolume: number,
): void {
  const now = ctx.currentTime;
  const nodesToClean: AudioNode[] = [];

  const fundamental = 659.25; // E5 (bright warning chime)
  const duration = 1.1;

  // Master chime gain envelope with soft initial peak and long exponential sustain
  const chimeMasterGain = ctx.createGain();
  chimeMasterGain.gain.setValueAtTime(0.001, now);
  chimeMasterGain.gain.linearRampToValueAtTime(0.75 * masterVolume, now + 0.015);
  chimeMasterGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
  chimeMasterGain.connect(destination);
  nodesToClean.push(chimeMasterGain);

  // Subtle LFO tremolo simulating acoustic shimmer of a struck bronze gong
  const lfo = ctx.createOscillator();
  lfo.frequency.setValueAtTime(4.2, now); // 4.2 Hz tremolo
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0.12, now);
  lfo.connect(lfoGain.gain);
  lfo.start(now);
  lfo.stop(now + duration);
  nodesToClean.push(lfo, lfoGain);

  // Bronze bell inharmonic partial ratios
  const partials: ReadonlyArray<{ mult: number; gainRatio: number; decayMult: number }> = [
    { mult: 1.0, gainRatio: 0.55, decayMult: 1.0 },
    { mult: 1.58, gainRatio: 0.28, decayMult: 0.8 },
    { mult: 2.14, gainRatio: 0.2, decayMult: 0.65 },
    { mult: 2.92, gainRatio: 0.14, decayMult: 0.5 },
    { mult: 4.18, gainRatio: 0.08, decayMult: 0.35 },
  ];

  for (const partial of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fundamental * partial.mult, now);

    const partGain = ctx.createGain();
    const peak = partial.gainRatio;
    partGain.gain.setValueAtTime(peak, now);
    partGain.gain.exponentialRampToValueAtTime(0.001, now + duration * partial.decayMult);

    osc.connect(partGain);
    partGain.connect(chimeMasterGain);

    osc.start(now);
    osc.stop(now + duration * partial.decayMult + 0.05);
    nodesToClean.push(osc, partGain);
  }

  // Sharp initial metallic mallet strike transient
  const strikeOsc = ctx.createOscillator();
  strikeOsc.type = 'triangle';
  strikeOsc.frequency.setValueAtTime(1950, now);
  strikeOsc.frequency.exponentialRampToValueAtTime(800, now + 0.035);

  const strikeGain = ctx.createGain();
  strikeGain.gain.setValueAtTime(0.4 * masterVolume, now);
  strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  strikeOsc.connect(strikeGain);
  strikeGain.connect(destination);

  strikeOsc.start(now);
  strikeOsc.stop(now + 0.05);
  nodesToClean.push(strikeOsc, strikeGain);

  scheduleNodeCleanup(nodesToClean, Math.ceil(duration * 1000) + 100);
}

/**
 * Victory Jingle:
 * Triumphant Chinese pentatonic flourish (D5 -> G5 -> A5 -> D6) with bright sparkling tubular timbre.
 */
export function synthesizeVictorySound(
  ctx: AudioContext,
  destination: AudioNode,
  masterVolume: number,
): void {
  const now = ctx.currentTime;
  const nodesToClean: AudioNode[] = [];

  // Notes: D5, F#5 (or G5 pentatonic), A5, C6, D6
  // Pentatonic Gong scale: D5 (587.33), G5 (783.99), A5 (880.00), C6 (1046.50), D6 (1174.66)
  const notes: ReadonlyArray<{ freq: number; timeOffset: number; duration: number }> = [
    { freq: 587.33, timeOffset: 0.0, duration: 0.22 },
    { freq: 783.99, timeOffset: 0.12, duration: 0.24 },
    { freq: 880.0, timeOffset: 0.24, duration: 0.26 },
    { freq: 1046.5, timeOffset: 0.36, duration: 0.28 },
    { freq: 1174.66, timeOffset: 0.5, duration: 0.95 },
  ];

  for (const note of notes) {
    const noteStart = now + note.timeOffset;
    const noteEnd = noteStart + note.duration;

    // Dual oscillator (sine + soft triangle) for warm oriental hammered dulcimer (Yangqin) chime
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(note.freq, noteStart);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(note.freq * 2, noteStart);

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.001, noteStart);
    noteGain.gain.linearRampToValueAtTime(0.42 * masterVolume, noteStart + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.0005, noteEnd);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, noteStart);

    osc1.connect(noteGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(noteGain);
    noteGain.connect(destination);

    osc1.start(noteStart);
    osc1.stop(noteEnd + 0.05);
    osc2.start(noteStart);
    osc2.stop(noteEnd + 0.05);

    nodesToClean.push(osc1, osc2, osc2Gain, noteGain);
  }

  scheduleNodeCleanup(nodesToClean, 1700);
}

/**
 * Defeat Jingle:
 * Somber descending Chinese pentatonic motif (A4 -> G4 -> E4 -> D4) fading into silence.
 */
export function synthesizeDefeatSound(
  ctx: AudioContext,
  destination: AudioNode,
  masterVolume: number,
): void {
  const now = ctx.currentTime;
  const nodesToClean: AudioNode[] = [];

  // Descending: A4 (440), G4 (392), E4 (329.63), D4 (293.66)
  const notes: ReadonlyArray<{ freq: number; timeOffset: number; duration: number }> = [
    { freq: 440.0, timeOffset: 0.0, duration: 0.38 },
    { freq: 392.0, timeOffset: 0.3, duration: 0.4 },
    { freq: 329.63, timeOffset: 0.62, duration: 0.45 },
    { freq: 293.66, timeOffset: 0.96, duration: 0.95 },
  ];

  for (const note of notes) {
    const noteStart = now + note.timeOffset;
    const noteEnd = noteStart + note.duration;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, noteStart);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, noteStart);

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.001, noteStart);
    noteGain.gain.linearRampToValueAtTime(0.4 * masterVolume, noteStart + 0.03);
    noteGain.gain.exponentialRampToValueAtTime(0.0005, noteEnd);

    osc.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(destination);

    osc.start(noteStart);
    osc.stop(noteEnd + 0.05);

    nodesToClean.push(osc, filter, noteGain);
  }

  scheduleNodeCleanup(nodesToClean, 2200);
}

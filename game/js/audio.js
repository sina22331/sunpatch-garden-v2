// audio.js — every sound the garden makes, synthesised live with WebAudio.
// No audio files, no network: each effect is an oscillator (or two) played
// through a gain envelope. The context stays suspended until the player's
// first gesture, and the top bar holds a mute switch.

export function createSoundboard() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  // One note: an oscillator that swells in and fades out over `span` seconds.
  function tone(freq, at, span, kind, peak) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freq, ac.currentTime + at);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(peak, ac.currentTime + at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + span);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + span + 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      if (!muted) ensure();
      return muted;
    },
    unlock() {
      ensure();
    },
    // A seed drops in: one short pluck.
    sow() {
      tone(392, 0, 0.16, 'triangle', 0.16);
      tone(523, 0.05, 0.14, 'triangle', 0.1);
    },
    // Watering: three droplets falling in a row.
    water() {
      tone(880, 0, 0.12, 'sine', 0.12);
      tone(659, 0.09, 0.12, 'sine', 0.12);
      tone(523, 0.18, 0.18, 'sine', 0.12);
    },
    // Harvest: a bright little triplet.
    reap() {
      tone(523, 0, 0.12, 'triangle', 0.16);
      tone(659, 0.07, 0.12, 'triangle', 0.16);
      tone(784, 0.14, 0.22, 'triangle', 0.18);
    },
    // Selling: two coin pings, the second higher.
    coin() {
      tone(1318, 0, 0.14, 'sine', 0.14);
      tone(1760, 0.08, 0.22, 'sine', 0.14);
    },
    // A new day dawns: a soft rising chord.
    dawn() {
      tone(262, 0, 0.5, 'sine', 0.08);
      tone(330, 0.08, 0.5, 'sine', 0.08);
      tone(392, 0.16, 0.6, 'sine', 0.08);
    },
    // The goal is met: a small fanfare.
    fanfare() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, i) => tone(freq, i * 0.11, 0.3, 'triangle', 0.16));
      tone(1318, 0.48, 0.5, 'triangle', 0.14);
    },
    // A gentle buzz for something that did not work.
    nope() {
      tone(196, 0, 0.14, 'sawtooth', 0.05);
    },
  };
}

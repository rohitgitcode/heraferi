/**
 * Zero-dependency Web Audio API synthesizer for HeraPheri Club.
 * Handles mobile browser audio unlock, mute persistence, and tactile auction SFX.
 */

const MUTE_STORAGE_KEY = 'herapheri_sound_muted';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = this.readMutePreference();
  }

  readMutePreference() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(this.muted));
    } catch {
      // Ignore storage restriction in private/restricted mobile browsers
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  getContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  /**
   * Low "lub-dub" heartbeat pulse for the final 5 seconds of an auction.
   */
  playHeartbeatTick() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pulse = (offset, freq, gainPeak) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.11);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    };

    pulse(0, 82, 0.24);
    pulse(0.14, 66, 0.16);
  }

  /**
   * Crisp wooden tap when a new bid lands on the table.
   */
  playBidTap() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Decisive double gavel bang ("Sold!") when the round timer hits zero.
   */
  playHammerBang() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const strike = (offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now + offset);
      osc.frequency.exponentialRampToValueAtTime(58, now + offset + 0.14);

      gain.gain.setValueAtTime(0.32, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    };

    strike(0);
    strike(0.16);
  }

  /**
   * Bright dual-bell cash register "Cha-Ching!" for profitable lots.
   */
  playCashRegister() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chime = (offset, freq, duration) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.2, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      overtone.start(now + offset);
      osc.stop(now + offset + duration + 0.02);
      overtone.stop(now + offset + duration + 0.02);
    };

    chime(0.18, 1318.5, 0.22); // E6
    chime(0.30, 1975.5, 0.45); // B6
  }

  /**
   * Police siren sweep for stolen/seized lots or dramatic descending loss alert.
   */
  playPoliceSiren(isPoliceRaid = true) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (isPoliceRaid) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';

      // Dual wee-woo siren cycles
      osc.frequency.setValueAtTime(640, now + 0.18);
      osc.frequency.linearRampToValueAtTime(960, now + 0.42);
      osc.frequency.linearRampToValueAtTime(620, now + 0.68);
      osc.frequency.linearRampToValueAtTime(960, now + 0.94);
      osc.frequency.linearRampToValueAtTime(580, now + 1.18);

      gain.gain.setValueAtTime(0.001, now + 0.18);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.24);
      gain.gain.setValueAtTime(0.11, now + 1.0);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.18);
      osc.stop(now + 1.26);
      return;
    }

    // Standard bomb / scrap loss descending buzzer
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.72);

    gain.gain.setValueAtTime(0.14, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + 0.18);
    osc.stop(now + 0.78);
  }
}

const soundEngine = new SoundEngine();
export default soundEngine;

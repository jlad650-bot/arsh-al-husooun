/* =====================================================================
   عرش الحصون — Procedural Web Audio Engine (No external audio files)
   ===================================================================== */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.master = null;
      this.lastClashTime = 0;
      this.lastClickTime = 0;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.52 : 0.0;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
      }
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.52 : 0.0, this.ctx.currentTime, 0.03);
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      if (this.enabled) {
        this.unlock();
        this.click();
      }
      return this.enabled;
    }

    _ok() {
      return this.enabled && this.ctx && this.master && this.ctx.state === 'running';
    }

    _tone(freq, type, start, dur, vol, endFreq) {
      if (!this._ok()) return;
      var t = this.ctx.currentTime + (start || 0);
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.025, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _noise(dur, filterFreq, vol, start) {
      if (!this._ok()) return;
      var t = this.ctx.currentTime + (start || 0);
      var sampleRate = this.ctx.sampleRate;
      var len = Math.max(1, Math.floor(sampleRate * dur));
      var buf = this.ctx.createBuffer(1, len, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(filterFreq || 1200, t);
      filt.Q.value = 1.4;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t);
    }

    click() {
      var now = performance.now();
      if (now - this.lastClickTime < 45) return;
      this.lastClickTime = now;
      this._tone(680, 'triangle', 0, 0.055, 0.12, 420);
      this._tone(1120, 'sine', 0, 0.035, 0.05, 860);
    }

    select() {
      this._tone(520, 'triangle', 0, 0.09, 0.16, 680);
      this._tone(780, 'sine', 0.04, 0.11, 0.1, 880);
    }

    march() {
      // Short brass horn call + subtle drum thud
      this._tone(196, 'sawtooth', 0, 0.22, 0.06, 200);
      this._tone(293.66, 'triangle', 0.02, 0.26, 0.11, 298);
      this._tone(110, 'sine', 0, 0.14, 0.24, 52);
      this._noise(0.08, 320, 0.12, 0);
    }

    clash() {
      var now = performance.now();
      if (now - this.lastClashTime < 90) return;
      this.lastClashTime = now;
      this._noise(0.11, 2400 + Math.random() * 800, 0.11, 0);
      this._tone(130 + Math.random() * 30, 'sine', 0, 0.12, 0.14, 55);
      this._tone(1450 + Math.random() * 400, 'triangle', 0.01, 0.05, 0.035, 900);
    }

    capturePlayer() {
      // Triumphant warm brass fanfare
      var notes = [392.0, 493.88, 587.33, 783.99];
      for (var i = 0; i < notes.length; i++) {
        this._tone(notes[i], 'triangle', i * 0.075, 0.42, 0.16);
        this._tone(notes[i] * 0.5, 'sawtooth', i * 0.075, 0.36, 0.05);
      }
      this._tone(130.8, 'sine', 0, 0.26, 0.25, 65);
    }

    captureEnemy() {
      // Somber horn warning
      this._tone(220, 'sawtooth', 0, 0.28, 0.07, 175);
      this._tone(146.8, 'triangle', 0.12, 0.35, 0.14, 120);
    }

    upgrade() {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        this._tone(notes[i], 'sine', i * 0.055, 0.28, 0.14);
        this._tone(notes[i] * 1.5, 'triangle', i * 0.055 + 0.02, 0.18, 0.05);
      }
    }

    warcry() {
      // Deep golden horn chord
      this._tone(146.83, 'sawtooth', 0, 0.9, 0.08, 148);
      this._tone(220.0, 'triangle', 0.05, 0.95, 0.15, 222);
      this._tone(293.66, 'triangle', 0.12, 0.95, 0.13, 296);
      this._tone(440.0, 'sine', 0.2, 0.85, 0.12, 444);
      this._tone(90, 'sine', 0, 0.4, 0.28, 42);
      this._noise(0.32, 950, 0.12, 0.04);
    }

    victory() {
      var seq = [
        [392.0, 0.0, 0.35],
        [493.88, 0.14, 0.35],
        [587.33, 0.28, 0.4],
        [783.99, 0.45, 0.9],
        [587.33, 0.65, 0.7],
        [987.77, 0.82, 1.2],
      ];
      for (var i = 0; i < seq.length; i++) {
        this._tone(seq[i][0], 'triangle', seq[i][1], seq[i][2], 0.16);
        this._tone(seq[i][0] * 0.5, 'sine', seq[i][1], seq[i][2], 0.11);
      }
    }

    defeat() {
      var seq = [
        [293.66, 0.0, 0.5],
        [261.63, 0.28, 0.5],
        [220.0, 0.56, 0.7],
        [174.61, 0.85, 1.1],
      ];
      for (var i = 0; i < seq.length; i++) {
        this._tone(seq[i][0], 'triangle', seq[i][1], seq[i][2], 0.14);
      }
    }

    error() {
      this._tone(210, 'triangle', 0, 0.12, 0.11, 150);
    }

    alert(isScout) {
      if (isScout) {
        this._tone(660, 'sine', 0, 0.11, 0.08, 520);
        this._tone(520, 'triangle', 0.1, 0.14, 0.07, 440);
      } else {
        this._tone(260, 'sawtooth', 0, 0.16, 0.055, 220);
        this._tone(195, 'triangle', 0.12, 0.22, 0.11, 155);
      }
    }
  }

  global.SoundEngine = SoundEngine;
})(window);

// All sounds are synthesized locally; no external audio files or autoplay are required.
export class ArcadeAudio {
  constructor() {
    this.context = null;
    this.musicOn = true;
    this.soundOn = true;
    this.timer = null;
    this.step = 0;
    this.unavailable = false;
  }

  async unlock() {
    if (this.unavailable) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Web Audio is not supported');
      this.context ||= new AudioContext();
      if (this.context.state === 'suspended') await this.context.resume();
      this.syncMusic();
    } catch (error) {
      this.unavailable = true;
      this.stopMusic();
      console.warn('Arcade audio is unavailable:', error);
    }
  }

  tone(frequency, start, duration, type = 'square', volume = 0.035) {
    if (!this.context || this.context.state !== 'running') return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  play(name) {
    if (!this.soundOn || !this.context || this.context.state !== 'running') return;
    const notes = {
      click: [[440, 0, 0.07]],
      question: [[440, 0, 0.15], [660, 0.08, 0.16], [880, 0.16, 0.26]],
      player: [[523, 0, 0.13], [784, 0.09, 0.15], [1047, 0.18, 0.3]],
      round: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.24]],
      gameover: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.15], [1047, 0.4, 0.45]],
    };
    for (const [frequency, offset, duration] of notes[name] || []) {
      this.tone(frequency, this.context.currentTime + offset, duration, 'triangle', 0.07);
    }
  }

  syncMusic() {
    if (!this.musicOn || !this.context || this.context.state !== 'running') {
      this.stopMusic();
      return;
    }
    if (this.timer) return;
    const melody = [261.63, 0, 392, 0, 440, 392, 329.63, 0, 293.66, 0, 440, 0, 493.88, 440, 392, 0];
    const tick = () => {
      if (melody[this.step]) this.tone(melody[this.step], this.context.currentTime, 0.16, 'triangle', 0.018);
      if (this.step % 4 === 0) this.tone(this.step < 8 ? 130.81 : 146.83, this.context.currentTime, 0.22, 'sine', 0.026);
      this.step = (this.step + 1) % melody.length;
    };
    tick();
    this.timer = window.setInterval(tick, 190);
  }

  stopMusic() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
  }
}

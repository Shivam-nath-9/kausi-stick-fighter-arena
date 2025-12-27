
class SoundManager {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private createGain(duration: number, volume: number = 0.5) {
    if (!this.ctx) return null;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    gain.connect(this.ctx.destination);
    return gain;
  }

  playSwish(volume: number = 0.3) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.15;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + duration);
    
    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1000;

    noise.connect(filter);
    filter.connect(gain);
    osc.connect(gain);

    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + duration);
    noise.stop(this.ctx.currentTime + duration);
  }

  playThud(volume: number = 0.5) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.2;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + duration);

    osc.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playBlock(volume: number = 0.4) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.25;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);
    
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(50, this.ctx.currentTime + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    osc1.start();
    osc2.start();
    osc1.stop(this.ctx.currentTime + duration);
    osc2.stop(this.ctx.currentTime + duration);
  }

  playImpact(volume: number = 0.6) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.15;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + duration);

    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    noise.connect(gain);
    osc.connect(gain);
    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + duration);
    noise.stop(this.ctx.currentTime + duration);
  }

  playGrunt(volume: number = 0.3) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.2;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    osc.connect(filter);
    filter.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playThunder(volume: number = 0.7) {
    this.init();
    if (!this.ctx) return;
    const duration = 1.5;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(500, this.ctx.currentTime + 0.1);
    osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + duration);

    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.2));
    noise.buffer = buffer;

    noise.connect(gain);
    osc.connect(gain);
    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + duration);
    noise.stop(this.ctx.currentTime + duration);
  }

  playCharge(volume: number = 0.5) {
    this.init();
    if (!this.ctx) return;
    const duration = 2.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 1.0);
    gain.connect(this.ctx.destination);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + duration);

    osc.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playNova(volume: number = 0.9) {
    this.init();
    if (!this.ctx) return;
    const duration = 0.8;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    noise.start();
    noise.stop(this.ctx.currentTime + duration);
  }

  playDragon(volume: number = 0.8) {
    this.init();
    if (!this.ctx) return;
    const duration = 1.2;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + duration);

    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 0.5;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;

    noise.connect(filter);
    osc.connect(filter);
    filter.connect(gain);
    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + duration);
    noise.stop(this.ctx.currentTime + duration);
  }

  playVoid(volume: number = 0.8) {
    this.init();
    if (!this.ctx) return;
    const duration = 1.0;
    const gain = this.createGain(duration, volume);
    if (!gain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + duration);

    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 0.2;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);

    noise.connect(filter);
    osc.connect(filter);
    filter.connect(gain);
    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + duration);
    noise.stop(this.ctx.currentTime + duration);
  }
}

export const soundManager = new SoundManager();

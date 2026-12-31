import type { AmbienceLayerId } from "@/lib/radio/stations";

interface LayerNodes {
  sources: AudioBufferSourceNode[];
  lfo?: OscillatorNode;
  gain: GainNode;
}

/**
 * Pure Web Audio API cafe ambience synthesizer.
 * Zero external audio assets, zero broken URLs, works offline & layers seamlessly
 * on top of live radio or YouTube playback.
 */
export class CafeAmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private layers = new Map<AmbienceLayerId, LayerNodes>();
  private volumes: Record<AmbienceLayerId, number> = {
    rain: 0.45,
    cafe: 0.4,
    fireplace: 0.35,
  };
  private masterVolume = 0.7;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
      this.applyLoopCrossfade(data, Math.floor(ctx.sampleRate * 0.15));
    }

    return buffer;
  }

  private createBrownNoiseBuffer(
    ctx: AudioContext,
    seconds: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }
      this.applyLoopCrossfade(data, Math.floor(ctx.sampleRate * 0.15));
    }

    return buffer;
  }

  private createCrackleBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let decay = 0;
      for (let i = 0; i < length; i++) {
        if (Math.random() < 0.00045) {
          decay = (Math.random() * 0.65 + 0.25) * (Math.random() < 0.5 ? 1 : -1);
        }
        data[i] = decay;
        decay *= 0.94;
      }
    }

    return buffer;
  }

  private applyLoopCrossfade(data: Float32Array, fadeSamples: number) {
    const len = data.length;
    const count = Math.min(fadeSamples, Math.floor(len / 4));
    for (let i = 0; i < count; i++) {
      const ratio = i / count;
      data[len - count + i] =
        data[len - count + i] * (1 - ratio) + data[i] * ratio;
    }
  }

  private startLayer(id: AmbienceLayerId) {
    if (this.layers.has(id)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    layerGain.gain.linearRampToValueAtTime(
      this.volumes[id],
      ctx.currentTime + 0.35
    );
    layerGain.connect(this.masterGain);

    const sources: AudioBufferSourceNode[] = [];
    let lfo: OscillatorNode | undefined;

    if (id === "rain") {
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.createPinkNoiseBuffer(ctx, 6);
      rainSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 1450;

      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 180;

      rainSrc.connect(lowpass);
      lowpass.connect(highpass);
      highpass.connect(layerGain);
      rainSrc.start();
      sources.push(rainSrc);
    } else if (id === "cafe") {
      const murmurSrc = ctx.createBufferSource();
      murmurSrc.buffer = this.createBrownNoiseBuffer(ctx, 8);
      murmurSrc.loop = true;

      const warmBand = ctx.createBiquadFilter();
      warmBand.type = "bandpass";
      warmBand.frequency.value = 420;
      warmBand.Q.value = 0.7;

      const roomGain = ctx.createGain();
      roomGain.gain.value = 0.85;

      // Subtle slow swell to evoke distant coffeehouse chatter & movement
      lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.16;
      lfo.connect(lfoDepth);
      lfoDepth.connect(roomGain.gain);
      lfo.start();

      murmurSrc.connect(warmBand);
      warmBand.connect(roomGain);
      roomGain.connect(layerGain);
      murmurSrc.start();
      sources.push(murmurSrc);

      // Gentle steam / espresso background texture
      const steamSrc = ctx.createBufferSource();
      steamSrc.buffer = this.createPinkNoiseBuffer(ctx, 5);
      steamSrc.loop = true;
      const steamFilter = ctx.createBiquadFilter();
      steamFilter.type = "bandpass";
      steamFilter.frequency.value = 1200;
      steamFilter.Q.value = 1.2;
      const steamGain = ctx.createGain();
      steamGain.gain.value = 0.16;
      steamSrc.connect(steamFilter);
      steamFilter.connect(steamGain);
      steamGain.connect(layerGain);
      steamSrc.start();
      sources.push(steamSrc);
    } else if (id === "fireplace") {
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = this.createBrownNoiseBuffer(ctx, 6);
      rumbleSrc.loop = true;

      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = "lowpass";
      rumbleFilter.frequency.value = 190;

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.75;

      rumbleSrc.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(layerGain);
      rumbleSrc.start();
      sources.push(rumbleSrc);

      const crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = this.createCrackleBuffer(ctx, 7);
      crackleSrc.loop = true;

      const crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.value = 2600;
      crackleFilter.Q.value = 1.5;

      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.45;

      crackleSrc.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(layerGain);
      crackleSrc.start();
      sources.push(crackleSrc);
    }

    this.layers.set(id, { sources, lfo, gain: layerGain });
  }

  private stopLayer(id: AmbienceLayerId) {
    const node = this.layers.get(id);
    if (!node || !this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setValueAtTime(node.gain.gain.value, now);
      node.gain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    } catch {
      // Ignore scheduling errors on closed context
    }

    this.layers.delete(id);
    window.setTimeout(() => {
      node.sources.forEach((s) => {
        try {
          s.stop();
          s.disconnect();
        } catch {
          // Already stopped
        }
      });
      if (node.lfo) {
        try {
          node.lfo.stop();
          node.lfo.disconnect();
        } catch {
          // Already stopped
        }
      }
      try {
        node.gain.disconnect();
      } catch {
        // Ignore
      }
    }, 220);
  }

  setLayerEnabled(id: AmbienceLayerId, enabled: boolean) {
    if (enabled) {
      this.startLayer(id);
    } else {
      this.stopLayer(id);
    }
  }

  setLayerVolume(id: AmbienceLayerId, volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volumes[id] = clamped;
    const node = this.layers.get(id);
    if (node && this.ctx) {
      node.gain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }

  setMasterVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.masterVolume = clamped;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }

  stopAll() {
    (["rain", "cafe", "fireplace"] as AmbienceLayerId[]).forEach((id) =>
      this.stopLayer(id)
    );
  }

  dispose() {
    this.stopAll();
    if (this.ctx) {
      const toClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      window.setTimeout(() => {
        void toClose.close().catch(() => {});
      }, 260);
    }
  }
}

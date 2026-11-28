import {
  getCapabilities,
  isNativeAudioAvailable,
  startMicrophone,
  stopMicrophone,
  subscribeAudioLevel,
  subscribeAudioState,
  updateConfig,
} from '../../modules/micer-audio';
import type {
  AudioEngineConfig,
  AudioLevelEvent,
  AudioStateEvent,
  NativeCapabilities,
} from '../types/audio';

export const DEFAULT_AUDIO_CONFIG: AudioEngineConfig = {
  noiseCancellation: true,
  voiceEnhancement: true,
  echoCancellation: true,
  gain: 1.0,
  muted: false,
  qualityPreset: 'low_latency',
  backgroundEnabled: true,
};

export const audioService = {
  isAvailable(): boolean {
    return isNativeAudioAvailable;
  },

  getCapabilities(): NativeCapabilities {
    return getCapabilities();
  },

  async start(config: AudioEngineConfig): Promise<boolean> {
    return startMicrophone(config);
  },

  async stop(): Promise<boolean> {
    return stopMicrophone();
  },

  updateConfig(partial: Partial<AudioEngineConfig>): void {
    updateConfig(partial);
  },

  onLevel(cb: (event: AudioLevelEvent) => void): () => void {
    const sub = subscribeAudioLevel(cb);
    return () => sub.remove();
  },

  onStateChanged(cb: (event: AudioStateEvent) => void): () => void {
    const sub = subscribeAudioState(cb);
    return () => sub.remove();
  },
};


import { audioService } from './audioService';
import type { AudioQualityPreset } from '../types/audio';

export interface NoiseProcessingInfo {
  noiseSuppressorSupported: boolean;
  echoCancelerSupported: boolean;
  gainControlSupported: boolean;
}

export const QUALITY_PRESET_DETAILS: Record<
  AudioQualityPreset,
  { label: string; description: string }
> = {
  low_latency: {
    label: 'Low Latency',
    description: 'Smallest native audio buffer for minimal delay.',
  },
  balanced: {
    label: 'Balanced',
    description: 'Moderate buffer for steady Bluetooth A2DP playback.',
  },
  high_clarity: {
    label: 'High Stability',
    description: 'Larger buffer to prevent dropouts on congested Bluetooth links.',
  },
};

export const noiseReductionService = {
  getHardwareSupport(): NoiseProcessingInfo {
    const caps = audioService.getCapabilities();
    return {
      noiseSuppressorSupported: caps.noiseSuppressorSupported,
      echoCancelerSupported: caps.echoCancelerSupported,
      gainControlSupported: caps.gainControlSupported,
    };
  },
};


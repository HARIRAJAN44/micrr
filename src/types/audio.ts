export type AudioRouteType =
  | 'bluetooth_a2dp'
  | 'bluetooth_hfp'
  | 'bluetooth_le'
  | 'wired_headset'
  | 'speaker'
  | 'earpiece'
  | 'unknown';

export interface AudioOutputDevice {
  id: string;
  name: string;
  type: AudioRouteType;
  isBluetooth: boolean;
  isConnected: boolean;
  isSelected: boolean;
  address?: string;
}

export type AudioQualityPreset = 'low_latency' | 'balanced' | 'high_clarity';

export interface AudioEngineConfig {
  noiseCancellation: boolean;
  voiceEnhancement: boolean;
  echoCancellation: boolean;
  gain: number; // 0.0 to 2.0 (1.0 = unity gain)
  muted: boolean;
  qualityPreset: AudioQualityPreset;
  backgroundEnabled: boolean;
}

export interface AudioLevelEvent {
  rms: number;      // 0.0 to 1.0 normalized
  peak: number;     // 0.0 to 1.0 normalized
  db: number;       // -60 to 0 dBFS
  bands: number[];  // 24 frequency/time-domain bars 0.0 to 1.0
}

export interface AudioStateEvent {
  isStreaming: boolean;
  sampleRate: number;
  bufferSizeFrames: number;
  estimatedLatencyMs: number;
  activeRoute: AudioOutputDevice | null;
  noiseSuppressorSupported: boolean;
  aecSupported: boolean;
  agcSupported: boolean;
  error?: string;
}

export interface BluetoothStateEvent {
  bluetoothEnabled: boolean;
  hasPermission: boolean;
  devices: AudioOutputDevice[];
  activeDevice: AudioOutputDevice | null;
}

export interface NativeCapabilities {
  platform: 'android' | 'ios' | 'web';
  noiseSuppressorSupported: boolean;
  echoCancelerSupported: boolean;
  gainControlSupported: boolean;
  supportsDirectBluetoothRouting: boolean;
  supportsSystemRoutePicker: boolean;
  supportsForegroundMicService: boolean;
}


import { requireNativeModule, requireNativeViewManager, EventEmitter } from 'expo-modules-core';
import type { ViewProps } from 'react-native';
import type {
  AudioEngineConfig,
  AudioLevelEvent,
  AudioStateEvent,
  BluetoothStateEvent,
  NativeCapabilities,
} from '../../src/types/audio';

export interface MicerRoutePickerProps extends ViewProps {
  tintColor?: string;
}

interface MicerAudioNativeModule {
  getCapabilities(): NativeCapabilities;
  getAudioDevices(): Promise<BluetoothStateEvent>;
  selectOutputDevice(deviceId: string): Promise<BluetoothStateEvent>;
  openBluetoothSettings(): Promise<boolean>;
  startMicrophone(config: AudioEngineConfig): Promise<boolean>;
  stopMicrophone(): Promise<boolean>;
  updateConfig(config: Partial<AudioEngineConfig>): void;
  addListener?(eventName: string): void;
  removeListeners?(count: number): void;
}

let NativeMicerAudio: MicerAudioNativeModule | null = null;

try {
  NativeMicerAudio = requireNativeModule<MicerAudioNativeModule>('MicerAudio');
} catch {
  // Native module is unavailable in Expo Go or Web; handled gracefully by services.
  NativeMicerAudio = null;
}

let NativeRoutePickerView: React.ComponentType<MicerRoutePickerProps> | null = null;
try {
  NativeRoutePickerView = requireNativeViewManager<MicerRoutePickerProps>('MicerAudio');
} catch {
  NativeRoutePickerView = null;
}

export const isNativeAudioAvailable = NativeMicerAudio !== null;
export const MicerRoutePickerNativeView = NativeRoutePickerView;

const emitter = NativeMicerAudio ? new EventEmitter(NativeMicerAudio as never) : null;

export function getCapabilities(): NativeCapabilities {
  if (!NativeMicerAudio) {
    return {
      platform: 'web',
      noiseSuppressorSupported: false,
      echoCancelerSupported: false,
      gainControlSupported: false,
      supportsDirectBluetoothRouting: false,
      supportsSystemRoutePicker: false,
      supportsForegroundMicService: false,
    };
  }
  return NativeMicerAudio.getCapabilities();
}

export async function getAudioDevices(): Promise<BluetoothStateEvent> {
  if (!NativeMicerAudio) {
    return {
      bluetoothEnabled: false,
      hasPermission: false,
      devices: [],
      activeDevice: null,
    };
  }
  return NativeMicerAudio.getAudioDevices();
}

export async function selectOutputDevice(deviceId: string): Promise<BluetoothStateEvent> {
  if (!NativeMicerAudio) {
    throw new Error('MICER native audio engine requires a development or standalone build.');
  }
  return NativeMicerAudio.selectOutputDevice(deviceId);
}

export async function openBluetoothSettings(): Promise<boolean> {
  if (!NativeMicerAudio) return false;
  return NativeMicerAudio.openBluetoothSettings();
}

export async function startMicrophone(config: AudioEngineConfig): Promise<boolean> {
  if (!NativeMicerAudio) {
    throw new Error('MICER native audio engine requires a development or standalone build.');
  }
  return NativeMicerAudio.startMicrophone(config);
}

export async function stopMicrophone(): Promise<boolean> {
  if (!NativeMicerAudio) return false;
  return NativeMicerAudio.stopMicrophone();
}

export function updateConfig(config: Partial<AudioEngineConfig>): void {
  if (!NativeMicerAudio) return;
  NativeMicerAudio.updateConfig(config);
}

export function subscribeAudioLevel(cb: (event: AudioLevelEvent) => void): { remove: () => void } {
  if (!emitter) return { remove: () => {} };
  return (emitter as unknown as { addListener: (name: string, fn: (e: AudioLevelEvent) => void) => { remove: () => void } }).addListener('onAudioLevel', cb);
}

export function subscribeAudioState(cb: (event: AudioStateEvent) => void): { remove: () => void } {
  if (!emitter) return { remove: () => {} };
  return (emitter as unknown as { addListener: (name: string, fn: (e: AudioStateEvent) => void) => { remove: () => void } }).addListener('onAudioStateChanged', cb);
}

export function subscribeBluetoothState(cb: (event: BluetoothStateEvent) => void): { remove: () => void } {
  if (!emitter) return { remove: () => {} };
  return (emitter as unknown as { addListener: (name: string, fn: (e: AudioStateEvent) => void) => { remove: () => void } }).addListener('onBluetoothStateChanged', cb as never);
}


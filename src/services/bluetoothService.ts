import {
  getAudioDevices,
  openBluetoothSettings,
  selectOutputDevice,
  subscribeBluetoothState,
  MicerRoutePickerNativeView,
} from '../../modules/micer-audio';
import type { BluetoothStateEvent } from '../types/audio';

export const bluetoothService = {
  RoutePickerView: MicerRoutePickerNativeView,

  async getDevices(): Promise<BluetoothStateEvent> {
    return getAudioDevices();
  },

  async selectDevice(deviceId: string): Promise<BluetoothStateEvent> {
    return selectOutputDevice(deviceId);
  },

  async openSystemBluetoothSettings(): Promise<boolean> {
    return openBluetoothSettings();
  },

  onStateChanged(cb: (event: BluetoothStateEvent) => void): () => void {
    const sub = subscribeBluetoothState(cb);
    return () => sub.remove();
  },
};


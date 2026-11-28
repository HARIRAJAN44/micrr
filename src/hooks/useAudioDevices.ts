import { useCallback, useEffect, useState } from 'react';
import { bluetoothService } from '../services/bluetoothService';
import type { AudioOutputDevice } from '../types/audio';

export function useAudioDevices() {
  const [devices, setDevices] = useState<AudioOutputDevice[]>([]);
  const [activeDevice, setActiveDevice] = useState<AudioOutputDevice | null>(null);
  const [bluetoothEnabled, setBluetoothEnabled] = useState<boolean>(true);
  const [hasPermission, setHasPermission] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const state = await bluetoothService.getDevices();
      setDevices(state.devices);
      setActiveDevice(state.activeDevice);
      setBluetoothEnabled(state.bluetoothEnabled);
      setHasPermission(state.hasPermission);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const selectDevice = useCallback(async (deviceId: string) => {
    const state = await bluetoothService.selectDevice(deviceId);
    setDevices(state.devices);
    setActiveDevice(state.activeDevice);
    setBluetoothEnabled(state.bluetoothEnabled);
    setHasPermission(state.hasPermission);
  }, []);

  const openBluetoothSettings = useCallback(async () => {
    await bluetoothService.openSystemBluetoothSettings();
  }, []);

  useEffect(() => {
    let active = true;
    bluetoothService.getDevices().then((state) => {
      if (!active) return;
      setDevices(state.devices);
      setActiveDevice(state.activeDevice);
      setBluetoothEnabled(state.bluetoothEnabled);
      setHasPermission(state.hasPermission);
    });
    const unsubscribe = bluetoothService.onStateChanged((state) => {
      setDevices(state.devices);
      setActiveDevice(state.activeDevice);
      setBluetoothEnabled(state.bluetoothEnabled);
      setHasPermission(state.hasPermission);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return {
    devices,
    activeDevice,
    bluetoothEnabled,
    hasPermission,
    isRefreshing,
    refresh,
    selectDevice,
    openBluetoothSettings,
  };
}


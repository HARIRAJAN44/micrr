import { useCallback, useEffect, useState } from 'react';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

export interface PermissionStatus {
  microphone: boolean;
  bluetooth: boolean;
  notifications: boolean;
  checked: boolean;
}

export function usePermissions() {
  const [status, setStatus] = useState<PermissionStatus>({
    microphone: Platform.OS === 'ios',
    bluetooth: Platform.OS === 'ios',
    notifications: true,
    checked: false,
  });

  const checkPermissions = useCallback(async (): Promise<PermissionStatus> => {
    if (Platform.OS !== 'android') {
      const next = { microphone: true, bluetooth: true, notifications: true, checked: true };
      setStatus(next);
      return next;
    }

    const micGranted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
    );

    let btGranted = true;
    if (Number(Platform.Version) >= 31) {
      btGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
      );
    }

    let notifGranted = true;
    if (Number(Platform.Version) >= 33) {
      notifGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
    }

    const next = {
      microphone: micGranted,
      bluetooth: btGranted,
      notifications: notifGranted,
      checked: true,
    };
    setStatus(next);
    return next;
  }, []);

  const requestPermissions = useCallback(async (): Promise<PermissionStatus> => {
    if (Platform.OS !== 'android') {
      const next = { microphone: true, bluetooth: true, notifications: true, checked: true };
      setStatus(next);
      return next;
    }

    const toRequest: (typeof PermissionsAndroid.PERMISSIONS[keyof typeof PermissionsAndroid.PERMISSIONS])[] = [
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ];

    if (Number(Platform.Version) >= 31) {
      toRequest.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
    }
    if (Number(Platform.Version) >= 33) {
      toRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }

    const results = await PermissionsAndroid.requestMultiple(toRequest);

    const micGranted =
      results[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
      PermissionsAndroid.RESULTS.GRANTED;

    const btGranted =
      Number(Platform.Version) >= 31
        ? results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
          PermissionsAndroid.RESULTS.GRANTED
        : true;

    const notifGranted =
      Number(Platform.Version) >= 33
        ? results[PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS] ===
          PermissionsAndroid.RESULTS.GRANTED
        : true;

    const next = {
      microphone: micGranted,
      bluetooth: btGranted,
      notifications: notifGranted,
      checked: true,
    };
    setStatus(next);
    return next;
  }, []);

  const openAppSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (Platform.OS !== 'android') {
        if (active) {
          setStatus({ microphone: true, bluetooth: true, notifications: true, checked: true });
        }
        return;
      }
      const micGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
      );
      let btGranted = true;
      if (Number(Platform.Version) >= 31) {
        btGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
        );
      }
      let notifGranted = true;
      if (Number(Platform.Version) >= 33) {
        notifGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
      }
      if (active) {
        setStatus({
          microphone: micGranted,
          bluetooth: btGranted,
          notifications: notifGranted,
          checked: true,
        });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return {
    permissions: status,
    checkPermissions,
    requestPermissions,
    openAppSettings,
  };
}


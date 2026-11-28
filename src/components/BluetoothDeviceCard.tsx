import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bluetooth, Check, Headphones, Smartphone } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';
import type { AudioOutputDevice } from '../types/audio';

interface BluetoothDeviceCardProps {
  device: AudioOutputDevice;
  onSelect?: (deviceId: string) => void;
  selectable?: boolean;
}

function getRouteBadge(type: AudioOutputDevice['type']): string {
  switch (type) {
    case 'bluetooth_a2dp':
      return 'BT A2DP';
    case 'bluetooth_hfp':
      return 'BT HFP';
    case 'bluetooth_le':
      return 'BT LE';
    case 'wired_headset':
      return 'WIRED';
    case 'speaker':
      return 'INTERNAL';
    case 'earpiece':
      return 'EARPIECE';
    default:
      return 'AUDIO';
  }
}

export function BluetoothDeviceCard({
  device,
  onSelect,
  selectable = true,
}: BluetoothDeviceCardProps) {
  const IconComponent = device.isBluetooth
    ? Bluetooth
    : device.type === 'wired_headset'
    ? Headphones
    : Smartphone;

  return (
    <Pressable
      disabled={!selectable}
      onPress={() => onSelect?.(device.id)}
      style={({ pressed }) => [
        styles.row,
        device.isSelected && styles.rowSelected,
        pressed && selectable && styles.rowPressed,
      ]}
    >
      <View style={[styles.iconBox, device.isSelected && styles.iconBoxSelected]}>
        <IconComponent
          size={18}
          color={device.isSelected ? Colors.accent : Colors.textSecondary}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {device.name}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.badge}>{getRouteBadge(device.type)}</Text>
          <Text style={styles.statusText}>
            {device.isConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
      </View>

      {device.isSelected && (
        <View style={styles.checkBadge}>
          <Check size={15} color={Colors.accent} strokeWidth={2.5} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    gap: 14,
  },
  rowSelected: {
    backgroundColor: Colors.accentDim,
  },
  rowPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    borderColor: Colors.accent,
    backgroundColor: '#121927',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    fontFamily: Typography.monoFamily,
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.7,
  },
  statusText: {
    fontSize: 12,
    color: Colors.connected,
  },
  checkBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});


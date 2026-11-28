import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, BluetoothOff, ExternalLink, RefreshCw } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';
import { useAudioDevices } from '../hooks/useAudioDevices';
import { bluetoothService } from '../services/bluetoothService';
import { BluetoothDeviceCard } from '../components/BluetoothDeviceCard';

export default function BluetoothScreen() {
  const router = useRouter();
  const {
    devices,
    activeDevice,
    bluetoothEnabled,
    hasPermission,
    isRefreshing,
    refresh,
    selectDevice,
    openBluetoothSettings,
  } = useAudioDevices();

  const RoutePickerView = bluetoothService.RoutePickerView;
  const bluetoothDevices = devices.filter((d) => d.isBluetooth);
  const otherDevices = devices.filter((d) => !d.isBluetooth);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>

        <Text style={styles.headerTitle}>Audio Output</Text>

        <Pressable
          onPress={refresh}
          hitSlop={12}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={Colors.accent} />
          ) : (
            <RefreshCw size={18} color={Colors.textSecondary} />
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Selected Output Summary */}
        <View style={styles.summaryBlock}>
          <Text style={styles.sectionLabel}>CURRENTLY SELECTED</Text>
          <Text style={styles.activeName}>
            {activeDevice ? activeDevice.name : 'No active audio route'}
          </Text>
          <Text style={styles.activeSub}>
            {activeDevice?.isBluetooth
              ? 'Bluetooth speaker active'
              : 'Connect or select a Bluetooth speaker below'}
          </Text>
        </View>

        {/* iOS Native Route Picker */}
        {Platform.OS === 'ios' && (
          <View style={styles.iosPickerBlock}>
            <View style={styles.iosPickerText}>
              <Text style={styles.iosPickerTitle}>System Audio Route Picker</Text>
              <Text style={styles.iosPickerSub}>
                iOS routes Bluetooth audio through the system AirPlay & Bluetooth picker.
              </Text>
            </View>
            {RoutePickerView ? (
              <RoutePickerView style={styles.routePicker} tintColor={Colors.accent} />
            ) : null}
          </View>
        )}

        {/* Bluetooth Disabled or Permission Notice */}
        {!bluetoothEnabled && (
          <View style={styles.noticeBox}>
            <BluetoothOff size={20} color={Colors.warning} />
            <View style={styles.noticeTextCol}>
              <Text style={styles.noticeTitle}>Bluetooth is turned off</Text>
              <Text style={styles.noticeBody}>
                Enable Bluetooth in your phone settings and pair your speaker first.
              </Text>
            </View>
          </View>
        )}

        {!hasPermission && (
          <View style={styles.noticeBox}>
            <View style={styles.noticeTextCol}>
              <Text style={styles.noticeTitle}>Bluetooth permission required</Text>
              <Text style={styles.noticeBody}>
                Grant Nearby Devices / Bluetooth permission to view connected speaker names.
              </Text>
            </View>
          </View>
        )}

        {/* Connected Bluetooth Devices */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CONNECTED BLUETOOTH SPEAKERS</Text>
          {bluetoothDevices.length > 0 ? (
            <View style={styles.listBox}>
              {bluetoothDevices.map((device) => (
                <BluetoothDeviceCard
                  key={device.id}
                  device={device}
                  onSelect={selectDevice}
                  selectable={Platform.OS === 'android'}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No Bluetooth speaker connected</Text>
              <Text style={styles.emptyBody}>
                Pair and connect your Bluetooth speaker in your phone&apos;s system Bluetooth
                settings, then tap Refresh.
              </Text>
            </View>
          )}
        </View>

        {/* Other System Routes */}
        {otherDevices.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>OTHER SYSTEM ROUTES</Text>
            <View style={styles.listBox}>
              {otherDevices.map((device) => (
                <BluetoothDeviceCard
                  key={device.id}
                  device={device}
                  onSelect={selectDevice}
                  selectable={Platform.OS === 'android'}
                />
              ))}
            </View>
          </View>
        )}

        {/* Open System Bluetooth Settings */}
        <Pressable
          onPress={openBluetoothSettings}
          style={({ pressed }) => [styles.settingsBtn, pressed && styles.settingsBtnPressed]}
        >
          <ExternalLink size={16} color={Colors.accent} />
          <Text style={styles.settingsBtnText}>Open System Bluetooth Settings</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  scrollContent: {
    padding: 20,
    gap: 24,
  },
  summaryBlock: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  sectionLabel: {
    ...Typography.sectionLabel,
    marginBottom: 4,
  },
  activeName: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  activeSub: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  iosPickerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  iosPickerText: {
    flex: 1,
    gap: 3,
  },
  iosPickerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  iosPickerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  routePicker: {
    width: 44,
    height: 44,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 10,
    backgroundColor: Colors.warningDim,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  noticeTextCol: {
    flex: 1,
    gap: 3,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  noticeBody: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  section: {
    gap: 8,
  },
  listBox: {
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  emptyBox: {
    padding: 20,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  emptyBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingsBtnPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  settingsBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.accent,
  },
});


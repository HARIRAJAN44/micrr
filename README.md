<div align="center">

# MICER

**Live Bluetooth Microphone for Android & iOS**  
*Crafted by Harirajan*

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-0A0C0F?style=flat-square&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-0A0C0F?style=flat-square&logo=react)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-0A0C0F?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![EAS Build](https://img.shields.io/badge/EAS%20Build-Android%20APK-4F8BFF?style=flat-square)](https://expo.dev/artifacts/eas/5N0St4hFaoR8_9wZsg4gdpQr1JS8n_cRvWYlMxJe0PI.apk)

</div>

---

**MICER** turns your smartphone into a real-time wireless microphone. Speak into your phone's built-in microphone and stream your voice live to a manually selected Bluetooth speaker with hardware noise suppression, echo reduction, and a studio-inspired dark interface.

---

## Download (Android Preview APK)

Scan the QR code with your Android phone or tap the direct download link below:

<div align="center">

<img src="docs/qr-download.png" alt="Download MICER APK QR Code" width="180" />

**[Download MICER v1.0.0 (.apk)](https://expo.dev/artifacts/eas/5N0St4hFaoR8_9wZsg4gdpQr1JS8n_cRvWYlMxJe0PI.apk)**

*Built via Expo EAS (`preview` profile, Android)*

</div>

---

## Screenshots

<div align="center">

| Splash | Home (Live) | Audio Output | Settings |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/splash.svg" width="190" alt="Splash Screen" /> | <img src="docs/screenshots/home.svg" width="190" alt="Home Screen" /> | <img src="docs/screenshots/bluetooth.svg" width="190" alt="Audio Output Screen" /> | <img src="docs/screenshots/settings.svg" width="190" alt="Settings Screen" /> |

</div>

---

## Audio Pipeline

```
Phone Microphone → Native PCM Capture → Noise & Echo Processing → Voice DSP & Gain → Low-Latency Buffer → Bluetooth Speaker
```

- **Native Real-Time Audio Engine (`modules/micer-audio`)**:
  - **Android (Kotlin)**: `AudioRecord` + `AudioTrack` (`PERFORMANCE_MODE_LOW_LATENCY`) on an `URGENT_AUDIO` thread with hardware `NoiseSuppressor`, `AcousticEchoCanceler`, `AutomaticGainControl`, `AudioDeviceCallback`, and `MicerForegroundService` for background operation.
  - **iOS (Swift)**: `AVAudioEngine` + `AVAudioPlayerNode` with `AVAudioSession` (`.playAndRecord`, `.allowBluetoothA2DP`, `.allowBluetooth`), `inputNode.setVoiceProcessingEnabled`, and native `AVRoutePickerView` for system Bluetooth/AirPlay route selection.
- **Voice Enhancement**: 100 Hz first-order high-pass filter to remove handling rumble + soft-knee speech limiter (`tanh`).
- **Live Telemetry**: 24-band real-time audio visualizer, dBFS level meter, and buffer latency readout.
- **Controls**: Instant Start/Stop, Noise Cancellation toggle, Voice Enhancement toggle, App Output Gain slider (`0%–200%`), and Mute/Unmute.

---

## Tech Stack

- **Framework**: React Native `0.88`, Expo SDK `58`, TypeScript, Expo Router
- **Animations & Graphics**: React Native Reanimated `4`, React Native SVG, Expo Linear Gradient
- **Native Modules**: Custom Expo Module (`MicerAudio`) in Kotlin (Android) & Swift (iOS)
- **Build System**: Expo EAS Build (`development`, `preview`, `production`)

---

## Project Structure

```text
├── src/
│   ├── app/                  # Expo Router screens (index, bluetooth, settings, about)
│   ├── components/           # MicrophoneButton, AudioVisualizer, VolumeSlider, SplashOverlay
│   ├── constants/            # Dark studio theme & color tokens
│   ├── hooks/                # useAudioEngine, useAudioDevices, usePermissions
│   ├── services/             # audioService, bluetoothService, noiseReductionService
│   └── types/                # Shared TypeScript interfaces
├── modules/micer-audio/      # Native Kotlin (Android) & Swift (iOS) audio module
├── plugins/withMicerAudio.js # Expo config plugin for foreground service & audio modes
├── docs/                     # README screenshots & APK download QR code
├── app.json
└── eas.json
```

---

## Development & Building

> **Note:** MICER uses custom native Kotlin/Swift audio modules and cannot run in Expo Go. Use a development build or EAS Build.

```bash
# Install dependencies
npm install

# Typecheck & lint
npm run typecheck
npm run lint

# Build standalone Android APK via EAS
npx eas-cli@latest build --platform android --profile preview

# Build iOS via EAS
npx eas-cli@latest build --platform ios --profile preview
```

---

## Bluetooth Latency Note

MICER minimizes application-side buffering, but standard Bluetooth A2DP speakers introduce inherent wireless codec buffering (typically **80–200 ms**) controlled by the operating system and speaker hardware.

---

<div align="center">

**MADE WITH PASSION BY HARIRAJAN**

</div>


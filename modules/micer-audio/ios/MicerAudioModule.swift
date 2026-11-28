import AVFoundation
import ExpoModulesCore
import UIKit

public class MicerAudioModule: Module {
  private var audioEngine: AVAudioEngine?
  private var playerNode: AVAudioPlayerNode?
  private var isStreaming = false

  private var noiseCancellationEnabled = true
  private var voiceEnhancementEnabled = true
  private var echoCancellationEnabled = true
  private var gainLevel: Float = 1.0
  private var isMuted = false
  private var qualityPreset = "low_latency"
  private var backgroundEnabled = true

  private var currentSampleRate: Double = 48000
  private var currentBufferFrames: Int = 512
  private var lastLevelEmitTime: TimeInterval = 0

  // High-pass filter state
  private var hpPrevIn: Float = 0
  private var hpPrevOut: Float = 0

  private var routeObserver: NSObjectProtocol?
  private var interruptionObserver: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("MicerAudio")

    Events("onAudioLevel", "onAudioStateChanged", "onBluetoothStateChanged")

    OnCreate {
      self.registerNotifications()
    }

    OnDestroy {
      self.stopStreamingInternal(notify: false)
      self.unregisterNotifications()
    }

    View(MicerRoutePickerView.self) {
      Prop("tintColor") { (view: MicerRoutePickerView, color: UIColor?) in
        if let color = color {
          view.pickerView.tintColor = color
          view.pickerView.activeTintColor = color
        }
      }
    }

    Function("getCapabilities") { () -> [String: Any] in
      return [
        "platform": "ios",
        "noiseSuppressorSupported": true,
        "echoCancelerSupported": true,
        "gainControlSupported": true,
        "supportsDirectBluetoothRouting": false,
        "supportsSystemRoutePicker": true,
        "supportsForegroundMicService": true
      ]
    }

    AsyncFunction("getAudioDevices") { () -> [String: Any] in
      self.configureSessionForDiscovery()
      return self.buildBluetoothStatePayload()
    }

    AsyncFunction("selectOutputDevice") { (_ deviceId: String) -> [String: Any] in
      // On iOS, third-party apps cannot arbitrarily force A2DP output to a specific
      // Bluetooth device without the system AVRoutePickerView. We refresh and return
      // the current route state.
      return self.buildBluetoothStatePayload()
    }

    AsyncFunction("openBluetoothSettings") { () -> Bool in
      DispatchQueue.main.async {
        if let url = URL(string: UIApplication.openSettingsURLString),
           UIApplication.shared.canOpenURL(url) {
          UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
      }
      return true
    }

    AsyncFunction("startMicrophone") { (config: [String: Any]) -> Bool in
      self.applyConfigMap(config)
      try self.startStreamingInternal()
      self.emitAudioState()
      return true
    }

    AsyncFunction("stopMicrophone") { () -> Bool in
      self.stopStreamingInternal(notify: true)
      return true
    }

    Function("updateConfig") { (config: [String: Any]) in
      let prevNoise = self.noiseCancellationEnabled
      let prevPreset = self.qualityPreset
      self.applyConfigMap(config)

      if self.isStreaming && (prevNoise != self.noiseCancellationEnabled || prevPreset != self.qualityPreset) {
        self.stopStreamingInternal(notify: false)
        try? self.startStreamingInternal()
      }
      self.emitAudioState()
    }
  }

  private func applyConfigMap(_ config: [String: Any]) {
    if let v = config["noiseCancellation"] as? Bool { noiseCancellationEnabled = v }
    if let v = config["voiceEnhancement"] as? Bool { voiceEnhancementEnabled = v }
    if let v = config["echoCancellation"] as? Bool { echoCancellationEnabled = v }
    if let v = config["gain"] as? Double { gainLevel = Float(min(max(v, 0.0), 2.0)) }
    if let v = config["muted"] as? Bool { isMuted = v }
    if let v = config["qualityPreset"] as? String { qualityPreset = v }
    if let v = config["backgroundEnabled"] as? Bool { backgroundEnabled = v }
  }

  private func configureSessionForDiscovery() {
    let session = AVAudioSession.sharedInstance()
    do {
      try session.setCategory(
        .playAndRecord,
        mode: .default,
        options: [.allowBluetoothA2DP, .allowBluetooth, .defaultToSpeaker]
      )
      try session.setActive(true)
    } catch {
      // Ignore discovery errors if mic permission not yet granted
    }
  }

  private func startStreamingInternal() throws {
    if isStreaming { return }

    let session = AVAudioSession.sharedInstance()
    let mode: AVAudioSession.Mode = (noiseCancellationEnabled || echoCancellationEnabled)
      ? .voiceChat
      : .measurement

    try session.setCategory(
      .playAndRecord,
      mode: mode,
      options: [.allowBluetoothA2DP, .allowBluetooth, .defaultToSpeaker]
    )

    let preferredDuration: TimeInterval
    switch qualityPreset {
    case "low_latency":
      preferredDuration = 0.005 // ~5ms
    case "high_clarity":
      preferredDuration = 0.020 // ~20ms
    default:
      preferredDuration = 0.010 // ~10ms
    }
    try? session.setPreferredIOBufferDuration(preferredDuration)
    try? session.setPreferredSampleRate(48000)
    try session.setActive(true, options: .notifyOthersOnDeactivation)

    let engine = AVAudioEngine()
    let inputNode = engine.inputNode
    let player = AVAudioPlayerNode()
    engine.attach(player)

    if noiseCancellationEnabled || echoCancellationEnabled {
      try? inputNode.setVoiceProcessingEnabled(true)
    } else {
      try? inputNode.setVoiceProcessingEnabled(false)
    }

    let inputFormat = inputNode.outputFormat(forBus: 0)
    currentSampleRate = inputFormat.sampleRate > 0 ? inputFormat.sampleRate : 48000

    let bufferSize: AVAudioFrameCount
    switch qualityPreset {
    case "low_latency":
      bufferSize = 512
    case "high_clarity":
      bufferSize = 2048
    default:
      bufferSize = 1024
    }
    currentBufferFrames = Int(bufferSize)

    engine.connect(player, to: engine.mainMixerNode, format: inputFormat)

    hpPrevIn = 0
    hpPrevOut = 0

    inputNode.installTap(onBus: 0, bufferSize: bufferSize, format: inputFormat) { [weak self] buffer, _ in
      guard let self = self, self.isStreaming else { return }
      self.processAndScheduleBuffer(buffer, format: inputFormat, player: player)
    }

    engine.prepare()
    try engine.start()
    player.play()

    self.audioEngine = engine
    self.playerNode = player
    self.isStreaming = true
  }

  private func processAndScheduleBuffer(
    _ buffer: AVAudioPCMBuffer,
    format: AVAudioFormat,
    player: AVAudioPlayerNode
  ) {
    guard let channelData = buffer.floatChannelData else { return }
    let frameCount = Int(buffer.frameLength)
    let channelCount = Int(format.channelCount)
    guard frameCount > 0, channelCount > 0 else { return }

    guard let outBuffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: buffer.frameLength) else {
      return
    }
    outBuffer.frameLength = buffer.frameLength
    guard let outData = outBuffer.floatChannelData else { return }

    let gain: Float = isMuted ? 0.0 : gainLevel
    let enhance = voiceEnhancementEnabled
    let hpAlpha: Float = 0.96

    var sumSq: Float = 0
    var peak: Float = 0

    for ch in 0..<channelCount {
      let src = channelData[ch]
      let dst = outData[ch]
      for i in 0..<frameCount {
        var sample = src[i]
        if enhance && ch == 0 {
          let hp = hpAlpha * (hpPrevOut + sample - hpPrevIn)
          hpPrevIn = sample
          hpPrevOut = hp
          sample = tanhf(hp * 1.18)
        }
        sample *= gain
        if sample > 1.0 { sample = 1.0 }
        else if sample < -1.0 { sample = -1.0 }
        dst[i] = sample

        if ch == 0 {
          let a = fabsf(sample)
          if a > peak { peak = a }
          sumSq += sample * sample
        }
      }
    }

    player.scheduleBuffer(outBuffer, completionHandler: nil)

    let now = CACurrentMediaTime()
    if now - lastLevelEmitTime >= 0.033 {
      lastLevelEmitTime = now
      let rms = min(max(sqrtf(sumSq / Float(frameCount)), 0), 1)
      let db: Float = rms > 0.0001 ? max(min(20.0 * log10f(rms), 0), -60) : -60
      let bands = computeBands(data: outData[0], count: frameCount, numBands: 24)
      sendEvent("onAudioLevel", [
        "rms": Double(rms),
        "peak": Double(peak),
        "db": Double(db),
        "bands": bands
      ])
    }
  }

  private func computeBands(data: UnsafePointer<Float>, count: Int, numBands: Int) -> [Double] {
    var bands = [Double](repeating: 0.0, count: numBands)
    let step = max(1, count / numBands)
    for b in 0..<numBands {
      let start = b * step
      let end = min(count, start + step)
      var maxAmp: Float = 0
      for i in start..<end {
        let v = fabsf(data[i])
        if v > maxAmp { maxAmp = v }
      }
      bands[b] = Double(min(max(maxAmp, 0), 1))
    }
    return bands
  }

  private func stopStreamingInternal(notify: Bool) {
    if !isStreaming {
      if notify { emitAudioState() }
      return
    }

    isStreaming = false
    audioEngine?.inputNode.removeTap(onBus: 0)
    playerNode?.stop()
    audioEngine?.stop()
    audioEngine?.reset()
    playerNode = nil
    audioEngine = nil

    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)

    if notify {
      sendEvent("onAudioLevel", [
        "rms": 0.0,
        "peak": 0.0,
        "db": -60.0,
        "bands": [Double](repeating: 0.0, count: 24)
      ])
      emitAudioState()
    }
  }

  private func mapPortType(_ portType: AVAudioSession.Port) -> (String, Bool) {
    switch portType {
    case .bluetoothA2DP:
      return ("bluetooth_a2dp", true)
    case .bluetoothHFP:
      return ("bluetooth_hfp", true)
    case .bluetoothLE:
      return ("bluetooth_le", true)
    case .headphones, .headsetMic:
      return ("wired_headset", false)
    case .builtInSpeaker:
      return ("speaker", false)
    case .builtInReceiver:
      return ("earpiece", false)
    default:
      return ("unknown", false)
    }
  }

  private func buildBluetoothStatePayload() -> [String: Any] {
    let session = AVAudioSession.sharedInstance()
    let outputs = session.currentRoute.outputs
    let devices: [[String: Any]] = outputs.map { port in
      let (mappedType, isBt) = mapPortType(port.portType)
      return [
        "id": port.uid,
        "name": port.portName,
        "type": mappedType,
        "isBluetooth": isBt,
        "isConnected": true,
        "isSelected": true
      ]
    }
    let active: Any = devices.first as Any
    let permGranted = session.recordPermission == .granted
    return [
      "bluetoothEnabled": true,
      "hasPermission": permGranted,
      "devices": devices,
      "activeDevice": active
    ]
  }

  private func emitAudioState(errorMsg: String? = nil) {
    let payload = buildBluetoothStatePayload()
    let devices = payload["devices"] as? [[String: Any]] ?? []
    let active: Any = devices.first as Any
    let latencyMs = currentSampleRate > 0
      ? Int((Double(currentBufferFrames) / currentSampleRate) * 1000.0)
      : 0

    var event: [String: Any] = [
      "isStreaming": isStreaming,
      "sampleRate": Int(currentSampleRate),
      "bufferSizeFrames": currentBufferFrames,
      "estimatedLatencyMs": latencyMs,
      "activeRoute": active,
      "noiseSuppressorSupported": true,
      "aecSupported": true,
      "agcSupported": true
    ]
    if let err = errorMsg {
      event["error"] = err
    }
    sendEvent("onAudioStateChanged", event)
  }

  private func registerNotifications() {
    let center = NotificationCenter.default
    routeObserver = center.addObserver(
      forName: AVAudioSession.routeChangeNotification,
      object: nil,
      queue: .main
    ) { [weak self] _ in
      guard let self = self else { return }
      self.sendEvent("onBluetoothStateChanged", self.buildBluetoothStatePayload())
      self.emitAudioState()
    }

    interruptionObserver = center.addObserver(
      forName: AVAudioSession.interruptionNotification,
      object: nil,
      queue: .main
    ) { [weak self] notification in
      guard let self = self,
            let userInfo = notification.userInfo,
            let typeVal = userInfo[AVAudioSessionInterruptionTypeKey] as? UInt,
            let type = AVAudioSession.InterruptionType(rawValue: typeVal) else { return }

      if type == .began {
        self.stopStreamingInternal(notify: true)
      }
    }
  }

  private func unregisterNotifications() {
    if let obs = routeObserver { NotificationCenter.default.removeObserver(obs) }
    if let obs = interruptionObserver { NotificationCenter.default.removeObserver(obs) }
    routeObserver = nil
    interruptionObserver = nil
  }
}


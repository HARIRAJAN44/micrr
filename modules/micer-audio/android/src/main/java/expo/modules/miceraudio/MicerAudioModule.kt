package expo.modules.miceraudio

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
import android.media.audiofx.AutomaticGainControl
import android.media.audiofx.NoiseSuppressor
import android.os.Build
import android.os.Process
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt
import kotlin.math.tanh

class MicerAudioModule : Module() {

  private var audioRecord: AudioRecord? = null
  private var audioTrack: AudioTrack? = null
  private var noiseSuppressor: NoiseSuppressor? = null
  private var echoCanceler: AcousticEchoCanceler? = null
  private var gainControl: AutomaticGainControl? = null
  private var audioThread: Thread? = null

  private val isStreaming = AtomicBoolean(false)

  // Live audio parameters
  @Volatile private var noiseCancellationEnabled = true
  @Volatile private var voiceEnhancementEnabled = true
  @Volatile private var echoCancellationEnabled = true
  @Volatile private var gainLevel = 1.0f
  @Volatile private var isMuted = false
  @Volatile private var qualityPreset = "low_latency"
  @Volatile private var backgroundEnabled = true
  @Volatile private var selectedDeviceId: Int? = null

  private var currentSampleRate = 48000
  private var currentBufferFrames = 960

  private var audioFocusRequest: AudioFocusRequest? = null
  private var deviceCallback: AudioDeviceCallback? = null
  private var bluetoothReceiver: BroadcastReceiver? = null

  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  private val audioManager: AudioManager
    get() = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  override fun definition() = ModuleDefinition {
    Name("MicerAudio")

    Events("onAudioLevel", "onAudioStateChanged", "onBluetoothStateChanged")

    OnCreate {
      registerDeviceCallbacks()
    }

    OnDestroy {
      stopStreamingInternal(notify = false)
      unregisterDeviceCallbacks()
    }

    Function("getCapabilities") {
      mapOf(
        "platform" to "android",
        "noiseSuppressorSupported" to NoiseSuppressor.isAvailable(),
        "echoCancelerSupported" to AcousticEchoCanceler.isAvailable(),
        "gainControlSupported" to AutomaticGainControl.isAvailable(),
        "supportsDirectBluetoothRouting" to true,
        "supportsSystemRoutePicker" to false,
        "supportsForegroundMicService" to true
      )
    }

    AsyncFunction("getAudioDevices") {
      buildBluetoothStatePayload()
    }

    AsyncFunction("selectOutputDevice") { deviceId: String ->
      val parsedId = deviceId.toIntOrNull()
      selectedDeviceId = parsedId
      applyPreferredOutputDevice(parsedId)
      val payload = buildBluetoothStatePayload()
      sendEvent("onBluetoothStateChanged", payload)
      emitAudioState()
      payload
    }

    AsyncFunction("openBluetoothSettings") {
      val intent = Intent(Settings.ACTION_BLUETOOTH_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }

    AsyncFunction("startMicrophone") { config: Map<String, Any?> ->
      applyConfigMap(config)
      startStreamingInternal()
      emitAudioState()
      true
    }

    AsyncFunction("stopMicrophone") {
      stopStreamingInternal(notify = true)
      true
    }

    Function("updateConfig") { config: Map<String, Any?> ->
      val needsRestart = isStreaming.get() && (
        (config["qualityPreset"] as? String)?.let { it != qualityPreset } == true
      )
      applyConfigMap(config)
      applyLiveEffects()
      if (needsRestart) {
        stopStreamingInternal(notify = false)
        startStreamingInternal()
      }
      emitAudioState()
    }
  }

  private fun applyConfigMap(config: Map<String, Any?>) {
    (config["noiseCancellation"] as? Boolean)?.let { noiseCancellationEnabled = it }
    (config["voiceEnhancement"] as? Boolean)?.let { voiceEnhancementEnabled = it }
    (config["echoCancellation"] as? Boolean)?.let { echoCancellationEnabled = it }
    (config["gain"] as? Number)?.let { gainLevel = it.toFloat().coerceIn(0f, 2.0f) }
    (config["muted"] as? Boolean)?.let { isMuted = it }
    (config["qualityPreset"] as? String)?.let { qualityPreset = it }
    (config["backgroundEnabled"] as? Boolean)?.let { backgroundEnabled = it }
  }

  private fun hasRecordPermission(): Boolean {
    return ContextCompat.checkSelfPermission(
      context,
      Manifest.permission.RECORD_AUDIO
    ) == PackageManager.PERMISSION_GRANTED
  }

  private fun hasBluetoothConnectPermission(): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.BLUETOOTH_CONNECT
      ) == PackageManager.PERMISSION_GRANTED
    } else {
      true
    }
  }

  private fun isBluetoothEnabled(): Boolean {
    val bm = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    val adapter = bm?.adapter ?: @Suppress("DEPRECATION") BluetoothAdapter.getDefaultAdapter()
    return adapter?.isEnabled == true
  }

  private fun startStreamingInternal() {
    if (isStreaming.get()) return
    if (!hasRecordPermission()) {
      throw IllegalStateException("Microphone permission (RECORD_AUDIO) is not granted.")
    }

    requestAudioFocus()

    if (backgroundEnabled) {
      val svcIntent = Intent(context, MicerForegroundService::class.java).apply {
        action = MicerForegroundService.ACTION_START
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(svcIntent)
      } else {
        context.startService(svcIntent)
      }
    }

    val sampleRates = intArrayOf(48000, 44100, 16000)
    var chosenRate = 48000
    var minRecordBytes = AudioRecord.ERROR_BAD_VALUE

    for (rate in sampleRates) {
      val minRec = AudioRecord.getMinBufferSize(
        rate,
        AudioFormat.CHANNEL_IN_MONO,
        AudioFormat.ENCODING_PCM_16BIT
      )
      if (minRec > 0) {
        chosenRate = rate
        minRecordBytes = minRec
        break
      }
    }

    if (minRecordBytes <= 0) {
      throw IllegalStateException("Unable to initialize audio capture buffer on this device.")
    }

    val minTrackBytes = AudioTrack.getMinBufferSize(
      chosenRate,
      AudioFormat.CHANNEL_OUT_MONO,
      AudioFormat.ENCODING_PCM_16BIT
    ).coerceAtLeast(minRecordBytes)

    val multiplier = when (qualityPreset) {
      "low_latency" -> 1
      "high_clarity" -> 3
      else -> 2
    }

    val baseBytes = max(minRecordBytes, minTrackBytes)
    val bufferBytes = baseBytes * multiplier
    currentSampleRate = chosenRate
    currentBufferFrames = bufferBytes / 2

    val audioSource = if (noiseCancellationEnabled || echoCancellationEnabled) {
      MediaRecorder.AudioSource.VOICE_COMMUNICATION
    } else {
      MediaRecorder.AudioSource.MIC
    }

    val record = AudioRecord(
      audioSource,
      chosenRate,
      AudioFormat.CHANNEL_IN_MONO,
      AudioFormat.ENCODING_PCM_16BIT,
      bufferBytes
    )

    if (record.state != AudioRecord.STATE_INITIALIZED) {
      record.release()
      throw IllegalStateException("AudioRecord failed to initialize.")
    }

    val attributes = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_MEDIA)
      .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
      .build()

    val format = AudioFormat.Builder()
      .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
      .setSampleRate(chosenRate)
      .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
      .build()

    val trackBuilder = AudioTrack.Builder()
      .setAudioAttributes(attributes)
      .setAudioFormat(format)
      .setTransferMode(AudioTrack.MODE_STREAM)
      .setBufferSizeInBytes(bufferBytes)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      trackBuilder.setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
    }

    val track = trackBuilder.build()
    if (track.state != AudioTrack.STATE_INITIALIZED) {
      record.release()
      track.release()
      throw IllegalStateException("AudioTrack failed to initialize.")
    }

    audioRecord = record
    audioTrack = track

    attachAudioEffects(record.audioSessionId)
    applyPreferredOutputDevice(selectedDeviceId)

    isStreaming.set(true)
    record.startRecording()
    track.play()

    val readChunkSamples = (chosenRate / 50).coerceIn(256, 1024) // ~20ms chunks
    audioThread = Thread {
      Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)
      val pcm = ShortArray(readChunkSamples)
      var hpPrevIn = 0f
      var hpPrevOut = 0f
      val hpAlpha = 0.96f // ~100Hz high-pass at 48kHz to remove rumble/handling noise
      var lastEmitMs = 0L

      while (isStreaming.get()) {
        val readCount = record.read(pcm, 0, pcm.size)
        if (readCount > 0) {
          val gain = if (isMuted) 0f else gainLevel
          val enhance = voiceEnhancementEnabled
          var sumSq = 0.0
          var peak = 0f

          for (i in 0 until readCount) {
            var sample = pcm[i] / 32768f

            if (enhance) {
              // High-pass filter for vocal clarity
              val hp = hpAlpha * (hpPrevOut + sample - hpPrevIn)
              hpPrevIn = sample
              hpPrevOut = hp
              // Gentle soft-knee speech boost + limiting
              sample = tanh(hp * 1.18f)
            }

            sample *= gain
            if (sample > 1f) sample = 1f
            else if (sample < -1f) sample = -1f

            val absVal = abs(sample)
            if (absVal > peak) peak = absVal
            sumSq += (sample * sample).toDouble()

            pcm[i] = (sample * 32767f).toInt().coerceIn(-32768, 32767).toShort()
          }

          track.write(pcm, 0, readCount)

          val now = System.currentTimeMillis()
          if (now - lastEmitMs >= 33) {
            lastEmitMs = now
            val rms = sqrt(sumSq / readCount).toFloat().coerceIn(0f, 1f)
            val db = if (rms > 0.0001f) (20f * log10(rms)).coerceIn(-60f, 0f) else -60f
            val bands = computeBands(pcm, readCount, 24)
            sendEvent(
              "onAudioLevel",
              mapOf(
                "rms" to rms.toDouble(),
                "peak" to peak.toDouble(),
                "db" to db.toDouble(),
                "bands" to bands
              )
            )
          }
        }
      }
    }.apply {
      name = "MicerAudioEngineThread"
      start()
    }
  }

  private fun computeBands(pcm: ShortArray, count: Int, numBands: Int): List<Double> {
    val result = ArrayList<Double>(numBands)
    val step = max(1, count / numBands)
    for (b in 0 until numBands) {
      val start = b * step
      val end = min(count, start + step)
      var maxAmp = 0
      for (i in start until end) {
        val v = abs(pcm[i].toInt())
        if (v > maxAmp) maxAmp = v
      }
      result.add((maxAmp / 32768.0).coerceIn(0.0, 1.0))
    }
    return result
  }

  private fun attachAudioEffects(sessionId: Int) {
    releaseAudioEffects()
    if (NoiseSuppressor.isAvailable()) {
      noiseSuppressor = NoiseSuppressor.create(sessionId)?.apply {
        enabled = noiseCancellationEnabled
      }
    }
    if (AcousticEchoCanceler.isAvailable()) {
      echoCanceler = AcousticEchoCanceler.create(sessionId)?.apply {
        enabled = echoCancellationEnabled
      }
    }
    if (AutomaticGainControl.isAvailable()) {
      gainControl = AutomaticGainControl.create(sessionId)?.apply {
        enabled = voiceEnhancementEnabled
      }
    }
  }

  private fun applyLiveEffects() {
    noiseSuppressor?.enabled = noiseCancellationEnabled
    echoCanceler?.enabled = echoCancellationEnabled
    gainControl?.enabled = voiceEnhancementEnabled
  }

  private fun releaseAudioEffects() {
    try { noiseSuppressor?.release() } catch (_: Throwable) {}
    try { echoCanceler?.release() } catch (_: Throwable) {}
    try { gainControl?.release() } catch (_: Throwable) {}
    noiseSuppressor = null
    echoCanceler = null
    gainControl = null
  }

  private fun stopStreamingInternal(notify: Boolean) {
    if (!isStreaming.getAndSet(false)) {
      if (notify) emitAudioState()
      return
    }

    try { audioThread?.join(400) } catch (_: Throwable) {}
    audioThread = null

    releaseAudioEffects()

    try { audioRecord?.stop() } catch (_: Throwable) {}
    try { audioRecord?.release() } catch (_: Throwable) {}
    audioRecord = null

    try { audioTrack?.pause() } catch (_: Throwable) {}
    try { audioTrack?.flush() } catch (_: Throwable) {}
    try { audioTrack?.stop() } catch (_: Throwable) {}
    try { audioTrack?.release() } catch (_: Throwable) {}
    audioTrack = null

    abandonAudioFocus()

    val svcIntent = Intent(context, MicerForegroundService::class.java).apply {
      action = MicerForegroundService.ACTION_STOP
    }
    try { context.startService(svcIntent) } catch (_: Throwable) {}

    if (notify) {
      sendEvent(
        "onAudioLevel",
        mapOf("rms" to 0.0, "peak" to 0.0, "db" to -60.0, "bands" to List(24) { 0.0 })
      )
      emitAudioState()
    }
  }

  private fun applyPreferredOutputDevice(deviceId: Int?) {
    val track = audioTrack
    val outputs = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
    val target = if (deviceId != null) {
      outputs.firstOrNull { it.id == deviceId }
    } else {
      outputs.firstOrNull { isBluetoothDevice(it) }
    }

    if (target != null && track != null) {
      track.setPreferredDevice(target)
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (target != null && (
          target.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
          target.type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
          target.type == AudioDeviceInfo.TYPE_BLE_SPEAKER
        )
      ) {
        try { audioManager.setCommunicationDevice(target) } catch (_: Throwable) {}
      } else {
        try { audioManager.clearCommunicationDevice() } catch (_: Throwable) {}
      }
    }
  }

  private fun isBluetoothDevice(info: AudioDeviceInfo): Boolean {
    return when (info.type) {
      AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
      AudioDeviceInfo.TYPE_BLUETOOTH_SCO -> true
      else -> {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          info.type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
            info.type == AudioDeviceInfo.TYPE_BLE_SPEAKER
        } else false
      }
    }
  }

  private fun mapDeviceType(type: Int): String {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_BLE_SPEAKER) {
        return "bluetooth_le"
      }
    }
    return when (type) {
      AudioDeviceInfo.TYPE_BLUETOOTH_A2DP -> "bluetooth_a2dp"
      AudioDeviceInfo.TYPE_BLUETOOTH_SCO -> "bluetooth_hfp"
      AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES -> "wired_headset"
      AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "speaker"
      AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "earpiece"
      else -> "unknown"
    }
  }

  private fun buildOutputDevicesList(): List<Map<String, Any?>> {
    val outputs = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
    val preferredId = selectedDeviceId
    val autoBtId = outputs.firstOrNull { isBluetoothDevice(it) }?.id
    val effectiveSelectedId = preferredId ?: autoBtId

    return outputs
      .filter {
        isBluetoothDevice(it) ||
          it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
          it.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
          it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
      }
      .map { dev ->
        val bt = isBluetoothDevice(dev)
        val rawName = dev.productName?.toString()?.trim().orEmpty()
        val displayName = when {
          rawName.isNotEmpty() -> rawName
          bt -> "Bluetooth Speaker"
          dev.type == AudioDeviceInfo.TYPE_WIRED_HEADSET || dev.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES -> "Wired Headphones"
          dev.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "Phone Speaker"
          else -> "Audio Output"
        }
        mapOf(
          "id" to dev.id.toString(),
          "name" to displayName,
          "type" to mapDeviceType(dev.type),
          "isBluetooth" to bt,
          "isConnected" to true,
          "isSelected" to (dev.id == effectiveSelectedId),
          "address" to if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) dev.address else null
        )
      }
  }

  private fun buildBluetoothStatePayload(): Map<String, Any?> {
    val devices = buildOutputDevicesList()
    val active = devices.firstOrNull { it["isSelected"] == true } ?: devices.firstOrNull()
    return mapOf(
      "bluetoothEnabled" to isBluetoothEnabled(),
      "hasPermission" to hasBluetoothConnectPermission(),
      "devices" to devices,
      "activeDevice" to active
    )
  }

  private fun emitAudioState(errorMsg: String? = null) {
    val devices = buildOutputDevicesList()
    val active = devices.firstOrNull { it["isSelected"] == true }
    val latencyMs = if (currentSampleRate > 0) {
      ((currentBufferFrames.toDouble() / currentSampleRate.toDouble()) * 1000.0).toInt()
    } else 0

    sendEvent(
      "onAudioStateChanged",
      mapOf(
        "isStreaming" to isStreaming.get(),
        "sampleRate" to currentSampleRate,
        "bufferSizeFrames" to currentBufferFrames,
        "estimatedLatencyMs" to latencyMs,
        "activeRoute" to active,
        "noiseSuppressorSupported" to NoiseSuppressor.isAvailable(),
        "aecSupported" to AcousticEchoCanceler.isAvailable(),
        "agcSupported" to AutomaticGainControl.isAvailable(),
        "error" to errorMsg
      )
    )
  }

  private val focusListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
    if (focusChange == AudioManager.AUDIOFOCUS_LOSS || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
      stopStreamingInternal(notify = true)
    }
  }

  private fun requestAudioFocus() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
        .setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
        )
        .setOnAudioFocusChangeListener(focusListener)
        .build()
      audioFocusRequest = req
      audioManager.requestAudioFocus(req)
    } else {
      @Suppress("DEPRECATION")
      audioManager.requestAudioFocus(
        focusListener,
        AudioManager.STREAM_MUSIC,
        AudioManager.AUDIOFOCUS_GAIN
      )
    }
  }

  private fun abandonAudioFocus() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      audioFocusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
      audioFocusRequest = null
    } else {
      @Suppress("DEPRECATION")
      audioManager.abandonAudioFocus(focusListener)
    }
  }

  private fun registerDeviceCallbacks() {
    val cb = object : AudioDeviceCallback() {
      override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>?) {
        if (isStreaming.get()) applyPreferredOutputDevice(selectedDeviceId)
        sendEvent("onBluetoothStateChanged", buildBluetoothStatePayload())
        emitAudioState()
      }

      override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>?) {
        val removedSelected = removedDevices?.any { it.id == selectedDeviceId } == true
        if (removedSelected) {
          selectedDeviceId = null
        }
        sendEvent("onBluetoothStateChanged", buildBluetoothStatePayload())
        emitAudioState()
      }
    }
    deviceCallback = cb
    audioManager.registerAudioDeviceCallback(cb, null)

    val receiver = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context?, intent: Intent?) {
        when (intent?.action) {
          BluetoothAdapter.ACTION_STATE_CHANGED,
          AudioManager.ACTION_AUDIO_BECOMING_NOISY -> {
            sendEvent("onBluetoothStateChanged", buildBluetoothStatePayload())
            emitAudioState()
          }
        }
      }
    }
    bluetoothReceiver = receiver
    val filter = IntentFilter().apply {
      addAction(BluetoothAdapter.ACTION_STATE_CHANGED)
      addAction(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
    }
    context.registerReceiver(receiver, filter)
  }

  private fun unregisterDeviceCallbacks() {
    deviceCallback?.let { audioManager.unregisterAudioDeviceCallback(it) }
    deviceCallback = null
    bluetoothReceiver?.let {
      try { context.unregisterReceiver(it) } catch (_: Throwable) {}
    }
    bluetoothReceiver = null
  }
}


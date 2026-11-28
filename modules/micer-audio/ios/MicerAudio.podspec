require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', '..', '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'MicerAudio'
  s.version        = '1.0.0'
  s.summary        = 'Real-time low-latency microphone to Bluetooth audio engine for MICER'
  s.description    = 'Native Swift AVAudioEngine & AVAudioSession module for MICER'
  s.license        = 'MIT'
  s.author         = 'Harirajan'
  s.homepage       = 'https://github.com/harirajan/micer'
  s.platforms      = {
    :ios => '15.1'
  }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.frameworks = 'AVFoundation', 'AVKit', 'MediaPlayer'
  s.source_files = "**/*.{h,m,mm,swift}"
end


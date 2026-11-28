import AVFoundation
import Capacitor
import UIKit

@objc(KotobaViewController)
class KotobaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(KotobaNativePlugin())
    }
}

@objc(KotobaNativePlugin)
public class KotobaNativePlugin: CAPPlugin, CAPBridgedPlugin, AVSpeechSynthesizerDelegate, AVAudioPlayerDelegate {
    public let identifier = "KotobaNativePlugin"
    public let jsName = "KotobaNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "voices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "exportBackup", returnType: CAPPluginReturnPromise)
    ]
    private let synth = AVSpeechSynthesizer()
    private var utterance: AVSpeechUtterance?
    private var player: AVAudioPlayer?
    private var recorder: AVAudioRecorder?
    private var recordingURL: URL?
    private var recordingRequested = false
    private let session = AVAudioSession.sharedInstance()

    private func allowed(_ v: AVSpeechSynthesisVoice) -> Bool {
        guard v.language.lowercased().hasPrefix("ja") else { return false }
        if #available(iOS 17.0, *), v.voiceTraits.contains(.isPersonalVoice) { return false }
        return true
    }
    private func japaneseVoices() -> [AVSpeechSynthesisVoice] {
        AVSpeechSynthesisVoice.speechVoices().filter(allowed)
    }
    @objc func voices(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            var list = self.japaneseVoices()
            if list.isEmpty, let v = AVSpeechSynthesisVoice(language: "ja-JP"), self.allowed(v) { list = [v] }
            let rows = list.map { v -> [String: Any] in
                var name = v.name
                if v.quality == .enhanced { name += "（拡張）" }
                if #available(iOS 16.0, *), v.quality == .premium { name += "（高品質）" }
                return ["name": name, "voiceURI": v.identifier, "lang": v.language, "localService": true]
            }
            call.resolve(["voices": rows])
        }
    }
    private func stopPlayback() {
        utterance = nil
        synth.stopSpeaking(at: .immediate)
        player?.stop()
        player = nil
    }
    private func releaseSession() {
        if recorder == nil && !recordingRequested && utterance == nil && player == nil {
            try? session.setActive(false, options: .notifyOthersOnDeactivation)
        }
    }
    private func activatePlayback() throws {
        try session.setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers])
        try session.setActive(true)
    }
    @objc func speak(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.recorder == nil, !self.recordingRequested,
                  let text = call.getString("text"), !text.isEmpty, text.count <= 100 else {
                call.reject("Invalid speech request"); return
            }
            let requested = call.getString("voice") ?? ""
            let voice = self.japaneseVoices().first { $0.identifier == requested } ?? AVSpeechSynthesisVoice(language: "ja-JP")
            guard let voice, self.allowed(voice) else { call.reject("Japanese voice unavailable"); return }
            self.stopPlayback()
            do {
                try self.activatePlayback()
                self.synth.delegate = self
                self.synth.usesApplicationAudioSession = true
                let u = AVSpeechUtterance(string: text)
                u.voice = voice
                u.rate = min(AVSpeechUtteranceMaximumSpeechRate, max(AVSpeechUtteranceMinimumSpeechRate, AVSpeechUtteranceDefaultSpeechRate * Float(call.getDouble("rate") ?? 0.85)))
                u.pitchMultiplier = Float(min(1.2, max(0.8, call.getDouble("pitch") ?? 1)))
                u.volume = 1
                self.utterance = u
                self.synth.speak(u)
                call.resolve()
            } catch { self.releaseSession(); call.reject("Playback unavailable") }
        }
    }
    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.stopPlayback(); self.releaseSession(); call.resolve() }
    }
    @objc func play(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.recorder == nil, !self.recordingRequested, let raw = call.getString("data"), raw.count <= 15_000_000,
                  let payload = raw.split(separator: ",", maxSplits: 1).last, let data = Data(base64Encoded: String(payload)) else {
                call.reject("Invalid audio"); return
            }
            self.stopPlayback()
            do {
                try self.activatePlayback()
                let p = try AVAudioPlayer(data: data)
                self.player = p
                p.delegate = self
                guard p.play() else { self.player = nil; self.releaseSession(); call.reject("Playback failed"); return }
                call.resolve()
            } catch { self.player = nil; self.releaseSession(); call.reject("Playback failed") }
        }
    }
    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) {
        if utterance === u { utterance = nil; releaseSession() }
    }
    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) {
        if utterance === u { utterance = nil; releaseSession() }
    }
    public func audioPlayerDidFinishPlaying(_ p: AVAudioPlayer, successfully flag: Bool) {
        if player === p { player = nil; releaseSession() }
    }
    @objc func startRecording(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.recorder == nil, !self.recordingRequested else { call.reject("Already recording"); return }
            self.recordingRequested = true
            self.stopPlayback()
            let permissionResult: (Bool) -> Void = { granted in
                DispatchQueue.main.async {
                    self.recordingRequested = false
                    guard granted else { self.releaseSession(); call.reject("Microphone denied"); return }
                    let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".m4a")
                    do {
                        try self.session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
                        try self.session.setActive(true)
                        let r = try AVAudioRecorder(url: url, settings: [
                            AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100,
                            AVNumberOfChannelsKey: 1, AVEncoderAudioQualityKey: AVAudioQuality.high.rawValue
                        ])
                        guard r.record(forDuration: 5.5) else { throw NSError(domain: "Kotoba", code: 1) }
                        self.recorder = r
                        self.recordingURL = url
                        call.resolve()
                    } catch {
                        try? FileManager.default.removeItem(at: url)
                        self.releaseSession()
                        call.reject("Recording unavailable")
                    }
                }
            }
            if #available(iOS 17.0, *) { AVAudioApplication.requestRecordPermission(completionHandler: permissionResult) }
            else { self.session.requestRecordPermission(permissionResult) }
        }
    }
    @objc func finishRecording(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let r = self.recorder, let url = self.recordingURL else { call.reject("No recording"); return }
            r.stop()
            self.recorder = nil
            self.recordingURL = nil
            self.releaseSession()
            defer { try? FileManager.default.removeItem(at: url) }
            if call.getBool("discard") == true { call.resolve(); return }
            do {
                let data = try Data(contentsOf: url)
                guard !data.isEmpty, data.count <= 10 * 1024 * 1024 else { call.reject("Invalid recording"); return }
                call.resolve(["data": "data:audio/mp4;base64," + data.base64EncodedString()])
            } catch { call.reject("Recording unavailable") }
        }
    }
    @objc func exportBackup(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let json = call.getString("json"), json.utf8.count <= 150 * 1024 * 1024,
                  let name = call.getString("filename"), name.hasPrefix("kotoba-ehon-"), name.hasSuffix(".json"), !name.contains("/"),
                  let vc = self.bridge?.viewController else { call.reject("Invalid backup"); return }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let url = folder.appendingPathComponent(name)
                try Data(json.utf8).write(to: url, options: [.atomic, .completeFileProtection])
                let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                share.popoverPresentationController?.sourceView = vc.view
                share.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 1, height: 1)
                share.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: folder) }
                vc.present(share, animated: true) { call.resolve() }
            } catch { try? FileManager.default.removeItem(at: folder); call.reject("Backup failed") }
        }
    }
}

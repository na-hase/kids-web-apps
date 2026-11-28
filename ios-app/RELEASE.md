# iOS版：リリース準備（2026-11-28）
## ビルド
- Mac、Xcode 26以降（提出時の最新要件を再確認）、Node.js 22以上。
- `cd ios-app && npm install && npm run prepareIOS && npm run open`
- XcodeでSigning & CapabilitiesのTeamを選択。Bundle ID com.nahase.kotobaehon は仮。Version/BuildとApp Store Connect登録を合わせる。
- Webのソースを www にコピーし、Capacitor 8.0.0でローカルに同梱。生成された ios/ はgit管理しない。毎回 prepareIOS を実行。
- ネイティブSwiftで標準日本語音声、AVAudioSession.playback、録音、音声ファイル再生、バックアップ共有。Personal Voiceは除外。Web版は従来の読み上げ。
- ネイティブとWebの保存領域は別。WebからJSONをエクスポートし、iOSの復元機能で移行する。バックアップ共有は写真・録音を含む。大容量実機テスト必須。
## 確認表
| 項目 | 状況 |
|---|---|
| 音声のネイティブ実装 | ソース実装、コンパイル・実機未確認 |
| マナーモード、音量、Bluetooth、割り込み | 実機テスト必須 |
| 音声候補・追加語・録音 | 実機テスト必須 |
| 写真選択・切り取り・ファイル復元・再起動後保持 | 実機テスト必須 |
| バックアップ共有・復元 | 実機テスト必須 |
| 個別写真と録音の削除、全データ削除 | 一括削除を実装、実機テスト必須 |
| アイコン・起動画面・iPadレイアウト | 独自アイコン生成を追加、起動画面・iPad実機確認未対応 |
| 年齢層5歳以下、保護者ゲート、広告なし | 方針決定、審査適合は未確定 |
| プライバシーポリシー | アプリ内説明と公開用下書き作成。運営者名と連絡先を確定する |
| App Privacy | 端末内処理のみの予定。SDK・通信・バックアップを検証して申告 |
| Privacy manifest・required reason API | 生成したアプリと依存SDKをXcodeで検証する |
| 音声の商用条件 | 公式APIを実行時利用。音声ファイル配布・Personal Voice利用なし。Apple契約の最終確認が必要 |
| イラスト・素材 | 独自SVG。第三者素材と商標・アプリ名を最終確認 |
| App Store審査4.2 | ネイティブ音声・録音・バックアップ対応。単なるサイトのラッパーにならないよう審査ノートに説明 |
| 課金 | 未実装。無料・広告なしの初回リリースを想定 |
| 署名・TestFlight・審査提出 | Apple Developer Program加入後 |
## 公式資料
- https://developer.apple.com/app-store/review/guidelines/ (1.3, 4.2, 5.1)
- https://developer.apple.com/kids/
- https://developer.apple.com/app-store/app-privacy-details/
- https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback
- https://developer.apple.com/documentation/avfaudio/avspeechsynthesizer
- https://developer.apple.com/news/upcoming-requirements/
- https://www.apple.com/legal/sla/

## 自動コンパイル確認
GitHub Actions の `iOS compile check` は署名なしのiOSビルドを実行します。成功しても実機動作・配布署名・審査は別途必要です。

## Windowsでの個人用実機テスト（Macなし）
GitHub Actionsのビルドが成功すると、実行ページのArtifactsに `kotoba-ehon-unsigned-ipa` が表示されます。ZIPをダウンロードして解凍すると、未署名IPAとSHA256確認ファイルがあります。IPAは単体ではインストールできません。

- Windowsに第三者製の署名・インストールツールSideloadlyを公式サイト https://sideloadly.io/ から入手。Appleの正規配布元から必要なAppleデバイス用ソフトを用意してください。
- iPhoneをUSBで接続し、必要に応じて信頼・デベロッパモードを有効にします。
- IPAをSideloadlyに指定し、個人のApple Accountで署名します。アカウント情報はGitHubやチャットに送らず、自分のPCのツールで管理してください。必要ならテスト専用のApple Accountを使用してください。
- 無料署名は7日間。再署名には同一アカウントと同一アプリIDを使用し、事前にアプリのバックアップを保存します。
- App Store審査やTestFlightではありません。第三者製ツールによる署名の成功・iPhone上での起動は未検証です。公式のAppleデベロッパアカウント案内: https://developer.apple.com/jp/help/account/basics/about-your-developer-account/

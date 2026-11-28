# kids-web-apps

子ども向けWebアプリを公開するためのリポジトリです。

- `/dobutsu-touch/` — どうぶつタッチ
- `/dobutsu-dokokana/` — どうぶつどこかな？
- `/ponpon-touch/` — ぽんぽんタッチ
- `/piano-touch/` — ピアノタッチ

- `/kotoba-ehon/` — ことばえほん ぽかぽか（日本語ニューラル音声、カテゴリ別絵本・クイズ、行動アニメーション）

## Cloudflare Pages

- Production branch: `main`
- Build command: `bash build.sh`
- Build output directory: `public`
- Root directory: repository root

通常アクセス時はCloudflare Pagesから配信されます。`build.sh` は `site` を `public` にコピーし、ことばえほんの36単語のMP3をビルド時に生成します（日本語女性ニューラル音声、外部接続が必要）。

## ことばえほん：音声のリリース準備

既定の `preview` は従来の試用向け Edge TTS です。商用配布に使わないでください。
公式 Azure Speech の有料リソースを用意して、Cloudflare Pages のビルド環境の秘密変数に以下を設定すると公式APIで36単語のMP3を生成します。

- KOTOBA_AUDIO_PROVIDER=azure
- KOTOBA_RELEASE=1
- AZURE_SPEECH_REGION（例: japaneast）
- AZURE_SPEECH_KEY（秘密変数）
- AZURE_SPEECH_PAID_CONFIRMED=1（有料リソースと契約条件を確認してから）
- AZURE_SPEECH_VOICE（任意、既定 ja-JP-NanamiNeural）

Azure のAPIキーはクライアント側に含まれません。契約・有料リソースの確認と実際の音声試聴はリリース前に行ってください。公開APIは未実装です。自動生成の一般公開には認証・利用制限・費用管理が必要です。

開発者が任意の単語のMP3を生成する場合は、上記のAzure環境変数を設定したローカル環境で `node scripts/kotoba-azure-audio.cjs --word りんご ringo.mp3` を実行できます。アプリの保護者設定で音声ファイルとして登録できます。

追加ことばには任意の端末内日本語読み上げも設定できます（音声品質は端末依存、録音済み音声が優先）。端末内音声のみを選択し、端末音声は音声ファイルとして保存されません。写真や録音を外部の生成APIに送信する機能はありません。

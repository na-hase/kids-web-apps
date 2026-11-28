# kids-web-apps

子ども向けWebアプリを公開するためのリポジトリです。

- `/dobutsu-touch/` — どうぶつタッチ
- `/dobutsu-dokokana/` — どうぶつどこかな？
- `/ponpon-touch/` — ぽんぽんタッチ
- `/piano-touch/` — ピアノタッチ

- `/kotoba-ehon/` — ことばえほん ぽかぽか（端末内の日本語読み上げ、カテゴリ別絵本・クイズ、行動アニメーション）

## Cloudflare Pages

- Production branch: `main`
- Build command: `bash build.sh`
- Build output directory: `public`
- Root directory: repository root

通常アクセス時はCloudflare Pagesから配信されます。`build.sh` は `site` を `public` にコピーするだけです。外部音声API、APIキー、音声ファイル生成は不要です。

## ことばえほん：音声

初期36単語・追加単語は Web Speech API で、端末が提供する日本語のローカル音声を使って再生します。保護者設定で声と読み上げ速度を選択できます。録音・登録済み音声ファイルが優先され、削除すると端末読み上げに戻ります。対応するローカル日本語音声がない端末では録音または音声ファイルを登録してください。音声品質・音量・オフライン対応は端末やブラウザに依存します。音声を録音して配布することはありません。商用リリース前には対象プラットフォームの利用条件と実機での再生を確認してください。

## iOS版（開発中）

`ios-app/RELEASE.md` にビルド手順、審査準備、確認表をまとめています。Web版は従来通りCloudflare Pagesで配信します。

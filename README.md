# kids-web-apps

子ども向けWebアプリを公開するためのリポジトリです。

- `/dobutsu-touch/` — どうぶつタッチ
- `/dobutsu-dokokana/` — どうぶつどこかな？
- `/ponpon-touch/` — ぽんぽんタッチ
- `/piano-touch/` — ピアノタッチ

- `/kotoba-ehon/` — ことばえほん ぽかぽか（Web試用版のニューラル音声、カテゴリ別絵本・クイズ、行動アニメーション）

## Cloudflare Pages

- Production branch: `main`
- Build command: `bash build.sh`
- Build output directory: `public`
- Root directory: repository root

通常アクセス時はCloudflare Pagesから配信されます。build.sh は site を public にコピーし、個人利用向けの初期36単語のニューラルMP3（ja-JP-NanamiNeural、速度-12%）を生成します。非公式TTSの利用条件と稼働は未保証です。

## ことばえほん

初期単語はMP3、追加単語は録音または音声ファイルを使用します。登録音声が優先されます。写真、録音、追加カテゴリ、単語、並び順は端末内のIndexedDBに保存します。追加音声の自動読み上げ・生成、バックアップと復元は廃止しました。ブラウザのデータ削除に注意してください。

iOS版の開発は終了し、今後はWeb版のみを保守します。旧iOSソースは履歴として保持し、自動ビルドとTestFlightワークフローは削除しました。

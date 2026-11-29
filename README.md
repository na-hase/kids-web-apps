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

通常アクセス時はCloudflare Pagesから配信されます。`build.sh` は `site` を `public` にコピーし、個人利用のWeb試用版向けに従来のニューラルMP3を生成します。外部接続が必要です。iOS版は別のビルド手順で作成し、MP3は同梱しません。

## ことばえほん：音声

Web版では初期36単語に従来の女性ニューラル音声（ja-JP-NanamiNeural、速度-12%）を使い、追加単語には端末の自動音声を利用します。Web版の設定には計算による保護者ゲートを表示しません。iOS版はネイティブ音声と保護者ゲートを維持します。どちらも家族の録音・登録済み音声が優先されます。Web試用版の従来音声の商用再配布条件は未確認です。商用iOS版にはその音声を含めません。Web版の公開範囲にも注意してください。

Web版の設定からカテゴリ内の「並び替え」タブで絵本のことばを上下に移動できます。初期単語・追加単語の両方に対応し、IndexedDBとバックアップに順番を保存します。iOS版にはタブを表示せず、絵本の順番も変更しません。

## iOS版（開発中）

`ios-app/RELEASE.md` にビルド手順、審査準備、確認表をまとめています。Web版は従来通りCloudflare Pagesで配信します。

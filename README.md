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

## Web版・追加ことばのニューラル音声（試用機能）
- Cloudflare Pages Functions の `/kotoba-ehon/api/voice` から既存と同じ node-edge-tts 1.2.12、Nanami・速度-12% を使って生成します。iOS版は対象外です。
- 初回のみ Cloudflare Dashboard → Workers & Pages → kids-web-apps → Settings → Variables and Secrets → Production に `KOTOBA_TTS_KEY` を Secret として設定してください。16〜128文字のランダムな半角英数字・ハイフン・アンダースコア。共有・コミットしないでください。設定反映に再デプロイが必要な場合があります。
- Web版の設定→カテゴリ→音声→追加語の「音声を生成」で読み上げ文字を入力。初回に同じキーを登録。キーは端末のlocalStorageに保存し、バックアップには含みません。MP3は既存の端末保存領域に登録し、バックアップ対象になります。
- 生成のために入力した文字だけがCloudflareとMicrosoftの音声サービスに送信されます。写真・既存音声は送信しません。個人情報の入力には注意してください。非公式サービスの利用条件と稼働は未保証、個人試用のみ。Cloudflare上のNode.js WebSocket実動作は未検証。エラー時は録音・MP3登録・端末音声が従来通り使えます。

# kids-web-apps

子ども向けWebアプリを公開するためのリポジトリです。

- `/dobutsu-touch/` — どうぶつタッチ
- `/dobutsu-dokokana/` — どうぶつどこかな？
- `/ponpon-touch/` — ぽんぽんタッチ
- `/piano-touch/` — ピアノタッチ

- `/kotoba-ehon/` — ことばえほん ぽかぽか（Web試用版のニューラル音声、カテゴリ別絵本・クイズ、行動アニメーション）

- `/camera/` — ぱしゃぱしゃカメラ（インカメラ・シャッター音・フラッシュ。写真・動画は保存・送信しません。iOSの消音モードでの音声再生は保証されません。）

## Cloudflare Pages

- Production branch: `main`
- Build command: `bash build.sh`
- Build output directory: `public`
- Root directory: repository root

通常アクセス時はCloudflare Pagesから配信されます。build.sh は site を public にコピーし、個人利用向けの初期36単語のニューラルMP3（ja-JP-NanamiNeural、速度-12%）を生成します。非公式TTSの利用条件と稼働は未保証です。

## ことばえほん

初期単語はMP3、追加単語はNanami音声を生成するか、録音または音声ファイルを使用します。登録音声が優先されます。写真、録音、追加カテゴリ、単語、並び順は端末内のIndexedDBに保存します。端末標準の自動読み上げ、バックアップと復元は廃止しました。ブラウザのデータ削除に注意してください。

iOS版の開発は終了し、今後はWeb版のみを保守します。旧iOSソースは履歴として保持し、自動ビルドとTestFlightワークフローは削除しました。

## Web版・追加ことばのニューラル音声（試用機能）
- Cloudflare Pages Functions の `/kotoba-ehon/api/voice` から既存と同じ node-edge-tts 1.2.12、Nanami・速度-12% を使って生成します。Web版専用です。
- 初回のみ Cloudflare Dashboard → Workers & Pages → kids-web-apps → Settings → Variables and Secrets → Production に `KOTOBA_TTS_KEY` を Secret として設定してください。16〜128文字のランダムな半角英数字・ハイフン・アンダースコア。共有・コミットしないでください。設定反映に再デプロイが必要な場合があります。
- Web版の設定→カテゴリ→音声→追加語の「音声を生成」で読み上げ文字を入力。初回に同じキーを登録。キーは端末のlocalStorageに保存し、バックアップには含みません。MP3は既存の端末保存領域に登録します。
- 生成のために入力した文字だけがCloudflareとMicrosoftの音声サービスに送信されます。写真・既存音声は送信しません。個人情報の入力には注意してください。非公式サービスの利用条件と稼働は未保証、個人試用のみ。Cloudflare上のNode.js WebSocket実動作は未検証。エラー時は録音・MP3登録が従来通り使えます。

Cloudflare上の502対策: node-edge-tts 1.2.12の音声生成処理は維持し、WebSocket接続のみWorkers標準のfetch Upgradeに変更。502時は安全な診断コード（接続失敗、上流HTTP状態、タイムアウト等）を表示します。実サービスでの生成は未確認です。キーや読み上げ文字はログ出力しません。

追加の502対策: 音声の受信処理をWorkersの標準WebSocketで直接扱い、Node向けWebSocketアダプターおよびBuffer依存を受信処理から除去しました。BlobとArrayBufferの双方に対応。失敗箇所を library-init / connect / socket / frame 等の固定診断コードで返します。従来のライブラリの接続パラメータは維持しています。実サービスでの生成は未確認です。

### 公式Azure Speechへの任意切替
非公式Edge音声サービスが429を返す場合は連続再試行せず、Retry-Afterを尊重します（指定がなければ60秒）。同じNanami音声を使う公式REST APIを追加しました。Azure SpeechリソースをF0（無料枠）で作成し、Cloudflare PagesのProductionのSecretsに `KOTOBA_AZURE_SPEECH_KEY`、変数またはSecretに `KOTOBA_AZURE_SPEECH_REGION`（作成リソースの実際のリージョン、例 japaneast）を設定して再デプロイすると、追加単語の生成を公式APIに切り替えます。既存の `KOTOBA_TTS_KEY` は引き続き必要です。Azure側を設定しない限り旧方式を維持します。Azure側のエラーで非公式方式へ自動切替はしません。初期36語のビルド時音声には変更なし。Azureアカウント作成、認証情報登録、実サービス生成は未実施。公式資料: https://learn.microsoft.com/ja-jp/azure/ai-services/speech-service/rest-text-to-speech

### 追加音声はAzure専用
追加単語の生成では旧Edge方式へのフォールバックを廃止。Azureのキー・リージョンが欠けている場合は503と不足項目を返す。音声タブの「Azure接続設定を確認」で認証済みの利用者が設定有無を確認できる（実際の認証・生成は音声生成ボタンで確認）。初期音声のビルド時生成は従来のまま。Azureのキーや入力テキストはログや応答に含めない。

### Azure接続時のCloudflare互換性修正
Workersのfetchはredirect:errorに非対応のためmanualに変更し、3xx応答は明示的に拒否します。Azureキーをリダイレクト先へ送信しません。公式資料: https://developers.cloudflare.com/workers/runtime-apis/request/ 。

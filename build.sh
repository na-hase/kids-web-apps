#!/usr/bin/env bash
set -euo pipefail
rm -rf public
cp -R site public
# Generate vocabulary audio files; leave other apps untouched.
audio_dir="$PWD/public/kotoba-ehon/audio"
mkdir -p "$audio_dir"
# Azure mode is intended for release: use a paid Speech resource and build secrets.
if [[ "${KOTOBA_AUDIO_PROVIDER:-preview}" == "azure" ]]; then
  node scripts/kotoba-azure-audio.cjs "$audio_dir"
  echo "Built $(find public -type f | wc -l) files (Azure Speech)"
  exit 0
fi
if [[ "${KOTOBA_AUDIO_PROVIDER:-preview}" != "preview" || "${KOTOBA_RELEASE:-0}" == "1" ]]; then
  echo "Release requires KOTOBA_AUDIO_PROVIDER=azure with a paid Speech resource." >&2
  exit 1
fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
npm install --prefix "$tmp" --no-save --no-package-lock --no-audit --no-fund node-edge-tts@1.2.12
tts="$tmp/node_modules/.bin/node-edge-tts"
for pair in 'papa:パパ' 'mama:ママ' 'grandpa:じいじ' 'grandma:ばあば' 'baby:あかちゃん' 'boy:おとこのこ' 'girl:おんなのこ' 'inu:いぬ' 'neko:ねこ' 'usagi:うさぎ' 'zou:ぞう' 'lion:ライオン' 'kuma:くま' 'saru:さる' 'kirin:きりん' 'panda:パンダ' 'tori:とり' 'penguin:ペンギン' 'ushi:うし' 'ohayou:おはよう' 'oyasumi:おやすみ' 'taberu:たべる' 'nomu:のむ' 'aruku:あるく' 'hashiru:はしる' 'suwaru:すわる' 'tatsu:たつ' 'pachipachi:ぱちぱち' 'tearai:てをあらう' 'hamigaki:はみがき' 'ofuro:おふろ' 'kuruma:くるま' 'densha:でんしゃ' 'bus:バス' 'hikouki:ひこうき' 'shoubousha:しょうぼうしゃ'; do
  id="${pair%%:*}"
  word="${pair#*:}"
  "$tts" -t "$word" -f "$audio_dir/$id.mp3" -v ja-JP-NanamiNeural -l ja-JP -r '-12%' --timeout 20000
  test -s "$audio_dir/$id.mp3"
  test "$(wc -c < "$audio_dir/$id.mp3")" -gt 500
done
echo "Built $(find public -type f | wc -l) files"

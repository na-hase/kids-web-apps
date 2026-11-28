#!/usr/bin/env bash
set -euo pipefail
rm -rf public
cp -R site public
# Generate only the new vocabulary app's six audio files; leave other apps untouched.
audio_dir="$PWD/public/kotoba-ehon/audio"
mkdir -p "$audio_dir"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
npm install --prefix "$tmp" --no-save --no-package-lock --no-audit --no-fund node-edge-tts@1.2.12
tts="$tmp/node_modules/.bin/node-edge-tts"
for pair in 'papa:パパ' 'mama:ママ' 'inu:いぬ' 'kuruma:くるま' 'ohayou:おはよう' 'oyasumi:おやすみ'; do
  id="${pair%%:*}"
  word="${pair#*:}"
  "$tts" -t "$word" -f "$audio_dir/$id.mp3" -v ja-JP-NanamiNeural -l ja-JP -r '-12%' --timeout 20000
  test -s "$audio_dir/$id.mp3"
  test "$(wc -c < "$audio_dir/$id.mp3")" -gt 500
done
echo "Built $(find public -type f | wc -l) files"

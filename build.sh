#!/usr/bin/env bash
set -euo pipefail
rm -rf public
cp -R site public
# Kotoba uses device speech and locally registered audio. No cloud TTS or build-time API calls.
echo "Built $(find public -type f | wc -l) files"

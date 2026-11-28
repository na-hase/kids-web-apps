#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www
mkdir -p www
cp -R ../site/kotoba-ehon/. www/
# The app uses bundled assets; no live server or cloud TTS.
if [[ ! -d ios/App/App.xcodeproj ]]; then npx cap add ios --packagemanager SPM; fi
npx cap sync ios
python3 configure.py
echo "Open ios/App/App.xcodeproj in Xcode, select your Apple signing team, then Run."

#!/usr/bin/env bash
# Generates the iOS project and archives it without signing, on a macOS runner.
# The release signs when it uploads (upload.sh). Needs no secrets.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${APP_BUILD:?}" "${BUILD_NUMBER:?}" "${RUNNER_TEMP:?}"

# Writes ios/ (never committed) from app.json and app.config.js, and installs the pods
npx expo prebuild --platform ios --clean

workspaces=(ios/*.xcworkspace)
workspace=${workspaces[0]}

# Unsigned on purpose: automatic signing here would want a development certificate and a
# registered device
xcodebuild archive \
  -quiet \
  -workspace "$workspace" \
  -scheme "$(basename "$workspace" .xcworkspace)" \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$RUNNER_TEMP/UpUpUp.xcarchive" \
  CODE_SIGNING_ALLOWED=NO

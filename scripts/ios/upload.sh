#!/usr/bin/env bash
# Signs the archive with Apple's cloud-managed certificate and uploads it to App Store Connect.
# This repository and its logs are public: xcodebuild's output names the account holder, so it
# goes to a file, and only error lines are printed, with identities removed (redact.pl).
set -euo pipefail
umask 077
: "${RUNNER_TEMP:?}" "${BUILD_NUMBER:?}"

fail() {
  echo "::error::$1"
  exit 1
}

for name in ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_P8 APPLE_TEAM_ID; do
  [ -n "${!name:-}" ] || fail "The secret $name is missing from the testflight environment"
done

# A value pasted on a phone often has a space or a line break on the end
ASC_KEY_ID=$(printf '%s' "$ASC_KEY_ID" | tr -d '[:space:]')
ASC_ISSUER_ID=$(printf '%s' "$ASC_ISSUER_ID" | tr -d '[:space:]')
APPLE_TEAM_ID=$(printf '%s' "$APPLE_TEAM_ID" | tr -d '[:space:]')
export ASC_KEY_ID ASC_ISSUER_ID APPLE_TEAM_ID

[[ $ASC_KEY_ID =~ ^[A-Z0-9]+$ ]] || fail 'ASC_KEY_ID does not look like a Key ID'
[[ $ASC_ISSUER_ID =~ ^[0-9a-fA-F-]{36}$ ]] || fail 'ASC_ISSUER_ID does not look like an Issuer ID'
[[ $APPLE_TEAM_ID =~ ^[A-Z0-9]{10}$ ]] || fail 'APPLE_TEAM_ID does not look like a Team ID'

work="$RUNNER_TEMP/upload"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"

key="$work/AuthKey.p8"
printf '%s\n' "$ASC_KEY_P8" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e '/^$/d' >"$key"
if [ "$(sed -n 1p "$key")" != '-----BEGIN PRIVATE KEY-----' ] ||
  [ "$(sed -n '$p' "$key")" != '-----END PRIVATE KEY-----' ]; then
  fail 'ASC_KEY_P8 must be the whole .p8 file, with its BEGIN and END lines on their own'
fi

cat >"$work/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store-connect</string>
  <key>destination</key>
  <string>upload</string>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>teamID</key>
  <string>$APPLE_TEAM_ID</string>
  <key>manageAppVersionAndBuildNumber</key>
  <false/>
</dict>
</plist>
PLIST

if xcodebuild -exportArchive \
  -archivePath "$RUNNER_TEMP/UpUpUp.xcarchive" \
  -exportOptionsPlist "$work/ExportOptions.plist" \
  -exportPath "$work/export" \
  -allowProvisioningUpdates \
  -authenticationKeyPath "$key" \
  -authenticationKeyID "$ASC_KEY_ID" \
  -authenticationKeyIssuerID "$ASC_ISSUER_ID" \
  >"$work/export.log" 2>&1; then
  echo "Uploaded build $BUILD_NUMBER. It shows in TestFlight once Apple has processed it."
else
  echo 'The upload failed. Error lines, with identities removed:'
  perl "$(dirname "$0")/redact.pl" <"$work/export.log" >"$work/errors.log"
  [ -s "$work/errors.log" ] || echo '(no error lines found)'
  cut -c1-600 "$work/errors.log" | sed -n '1,40p'
  exit 1
fi

#!/usr/bin/env bash
# Checks that the archived app is the one meant for TestFlight
set -euo pipefail
: "${BUILD_NUMBER:?}" "${RUNNER_TEMP:?}"

apps=("$RUNNER_TEMP"/UpUpUp.xcarchive/Products/Applications/*.app)
app=${apps[0]}
failed=0

# expect <plist> <key> <value>
expect() {
  local actual
  actual=$(/usr/libexec/PlistBuddy -c "Print :$2" "$app/$1" 2>/dev/null) || actual='(missing)'
  if [ "$actual" = "$3" ]; then
    echo "ok: $2 = $actual"
  else
    echo "WRONG: $2 is $actual, expected $3"
    failed=1
  fi
}

# present <file>
present() {
  if [ -s "$app/$1" ]; then
    echo "ok: $1"
  else
    echo "WRONG: $1 is missing"
    failed=1
  fi
}

expect Info.plist CFBundleIdentifier com.partydadindustries.upupup
expect Info.plist CFBundleDisplayName 'Up Up Up'
expect Info.plist CFBundleVersion "$BUILD_NUMBER"
expect Info.plist ITSAppUsesNonExemptEncryption false
expect Info.plist CFBundleIcons:CFBundlePrimaryIcon:CFBundleIconName AppIcon
expect Expo.plist EXUpdatesEnabled false
present Assets.car
present 'AppIcon60x60@2x.png'
present main.jsbundle

exit "$failed"

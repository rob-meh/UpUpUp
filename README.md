# Up Up Up

A personal iPhone gym app for PRs, workout counting and barbell math. See [SPEC.md](SPEC.md).

## Open the app

This address opens the latest version of `main` in Expo Go. Copy it, paste it into Safari and allow it to open Expo Go:

```
exp://u.expo.dev/a22da6ba-6be0-4d0a-82ac-e5c412babf00?runtime-version=exposdk:58.0.0&channel-name=main
```

A new version is published each time `main` changes, once lint, type check and tests pass. The `58.0.0` in the address is the Expo SDK version, so it changes when the SDK is upgraded.

**Data logged in Expo Go is test data.** It will not carry over to the real app.

## The real app

The real app comes from TestFlight. To build the latest `main`:

1. On GitHub, open **Actions**, then **TestFlight**, then **Run workflow** on `main`
2. Wait for the run to finish, then for Apple to process the build
3. Open the TestFlight app and tap **Update**

- A build **expires after 90 days**. Run the workflow again before then
- There are **no over-the-air updates**: merging to `main` changes Expo Go, not the installed app
- Install new builds over the old one. **Deleting the app deletes its data**, and there is no backup yet

The workflow signs and uploads with an App Store Connect API key, stored as the secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` and `APPLE_TEAM_ID` in the `testflight` environment, which only `main` can use.

## Update history

[Published updates of `main` on expo.dev](https://expo.dev/accounts/party-dad-industries/projects/upupup/branches/main) (needs an Expo sign-in). This page is the history, not the way to open the app.

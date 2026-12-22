# Passport Mac Screen Sharing device preview

This is an opt-in, unsigned development path, not a shipping feature. The
ordinary iOS build, Android, Expo Go, and web do not load the native module.

The Settings button presents native UI. React Native never receives the Mac
password, any screen data, or input events. The user enters a private IPv4
address and an account they have allowed in macOS Screen Sharing. Passport
does not enable Screen Sharing, install a Mac companion, open a public port,
or store the password. It does not add a relay, file transfer or clipboard UI.
The session ends when the user disconnects, dismisses, or leaves the app.

## Build the preview

From a clean checkout with the repo's pinned tools and Xcode:

```sh
bun install --frozen-lockfile
PASSPORT_MAC_ACCESS_PREVIEW=1 bunx expo prebuild --clean --platform ios
```

Use the generated Xcode workspace to build to a test iPhone. For ordinary iOS
builds, regenerate with that environment variable unset; never distribute a
build from the generated preview project.

The app uses the pinned [MIT-licensed rootshellVNC SDK](https://github.com/kitknox/rootshell-vnc).
No custom authentication or encryption implementation is added. The client
chooses Apple account authentication, keeps the remote screen and input
unavailable until the SDK reports encrypted content, and stops if that state
does not arrive. A private IP alone does not establish endpoint trust or prove
that the network route is private. Use trusted Wi-Fi and only a Mac you control.

## Required before release

- Check from an iPhone on the same trusted network, using a Mac test account
  that is allowed to use Screen Sharing.
- Accept local network access, connect, see a test window, click it and type a
  non-sensitive string, then verify disconnect and background termination.
- Reject wrong credentials and an account not on the Mac's allowlist; decline
  local network access, then re-enable and retry without a stale session.
- Confirm with a test Mac that display traffic is encrypted from the first
  frame, not only hidden from Passport until encryption is reported. The
  present UI gate is insufficient proof of the SDK's behavior on the wire.
- Verify dependency resolution/lockfile, notices and distribution
  requirements before expanding beyond internal development.

# Signing and notarizing the macOS app

The build pipeline is already wired for this. What it cannot do is obtain the certificate —
that requires an Apple Developer Program membership, which is tied to a real identity and a
paid account. **Only you can do steps 1–3.** Once the six secrets exist, every build signs
and notarizes itself with no further work.

Until then the workflow still produces a working `.dmg`, marked UNSIGNED with a warning in
the job log. Nothing breaks; Gatekeeper just complains on first open.

---

## 1. Join the Apple Developer Program

<https://developer.apple.com/programs/> — **$99/year**. Individual membership is enough.
Approval usually takes 24–48 hours.

## 2. Create a Developer ID Application certificate

This is the certificate for apps distributed *outside* the Mac App Store. It is not the same
as "Apple Development" or "Mac App Distribution", and picking the wrong one is the usual
first mistake.

1. Xcode → **Settings → Accounts**, sign in, select your team.
2. **Manage Certificates → + → Developer ID Application**.
3. In **Keychain Access**, find the new certificate, expand it so the private key shows,
   right-click → **Export** → `.p12`. Set a password and remember it.

Then base64 it, because GitHub secrets hold text:

```bash
base64 -i DeveloperID.p12 | pbcopy     # now on your clipboard
security find-identity -v -p codesigning   # prints your signing identity string
```

## 3. Create an app-specific password for notarization

Your Apple ID password will not work here.

<https://appleid.apple.com> → **Sign-In and Security → App-Specific Passwords → +**.
Copy the `xxxx-xxxx-xxxx-xxxx` value.

Your Team ID is the 10-character code at <https://developer.apple.com/account> under
Membership.

## 4. Add the six secrets

Repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `APPLE_CERTIFICATE` | the base64 blob from step 2 |
| `APPLE_CERTIFICATE_PASSWORD` | the `.p12` password you chose |
| `APPLE_SIGNING_IDENTITY` | e.g. `Developer ID Application: Your Name (TEAMID)` |
| `APPLE_ID` | your Apple ID email |
| `APPLE_PASSWORD` | the app-specific password from step 3 |
| `APPLE_TEAM_ID` | your 10-character Team ID |

## 5. Push anything

The next run signs, notarizes, staples, and verifies. The workflow runs
`codesign --verify --deep --strict` and `spctl --assess` afterwards, so a build that claims
to be signed has been checked rather than assumed.

Expect notarization to add **5–15 minutes** — the job waits on Apple's service.

---

## Checking it worked

On any Mac, against the downloaded `.dmg`:

```bash
spctl --assess --type open --context context:primary-signature -v Legend-of-Litiguh.dmg
# accepted   source=Notarized Developer ID
```

`source=Notarized Developer ID` is the only result that means a stranger can open it without
a warning.

## If you skip this

The unsigned `.dmg` is completely fine for your own machines. To open it the first time:
**right-click the app → Open**, then confirm. That bypass is per-app and per-machine, so
anyone you send it to has to do the same — which is the actual reason to sign.

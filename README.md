# QR Code · Dawn

[Open the generator](https://eduai-okmpu.github.io/qr-code-clean/) · [Support](mailto:qrcode.support@gmail.com)

The site runs from the root of the main branch on GitHub Pages. It uses relative assets and browser modules. No build step, Firebase Hosting, Functions, billing setup or client-side routing is needed.

## Features

- Create static website, text, Wi-Fi, vCard 3.0, email, phone and location codes without signing in. Replace the example address before downloading.
- Choose square, rounded or round modules, colors, a four-module or larger margin, size, and an optional raster logo. Check contrast and scan a test copy before printing. PNG and SVG use the same generated artwork.
- Pause the landscape or use the operating system's reduced motion preference.
- Sign in with email and password, create an account, request a reset, verify an email and sign out. The existing Firebase project is qr-code-4e32c. Its web API key identifies the client. No private credentials belong in this repository.
- Save, search, filter, rename, edit, duplicate, download and delete codes once Firestore is configured. Editing changes the saved copy only. Printed codes remain static. Dynamic redirects and analytics require a secure server and are not included.

## Enable private cloud storage

1. Open the [Firebase console](https://console.firebase.google.com/project/qr-code-4e32c/firestore) using the project owner account. Complete Google two-step verification if required.
2. Check for an existing default Cloud Firestore database. If absent, create the Standard edition default database in production mode on the Spark plan, choosing the region appropriate for your users. Stop if a billing upgrade is requested.
3. Review [firestore.rules](firestore.rules) against any existing rules. Preserve unrelated rules and remove overlapping permissive grants. Publish the reviewed rules in Firestore Database → Rules. Do not use test mode. Alternatively, with an authenticated Firebase CLI and a reviewed ruleset, run `firebase deploy --only firestore:rules --project qr-code-4e32c`. This repository has no Hosting target.
4. Reload the site and sign in. Check My codes, save a non-sensitive sample, edit it, sign out, confirm isolation using a second account, then delete the sample. No frontend switch is required. The client checks a permitted setup read and a denied control read before enabling cloud operations. These are configuration checks, not a substitute for enforcing or reviewing rules.
5. Keep Email/Password enabled and eduai-okmpu.github.io in Authentication → Settings → Authorized domains. Review the email templates and sender in Authentication. App Check enforcement is not configured by this release.

## Data handling

QR payloads are processed locally. No QR history or Wi-Fi password is written to localStorage. The Firebase Auth SDK manages session persistence. Private documents live under users/{uid}/codes/{codeId}. Content, title, export settings, optional small PNG logo and timestamps are stored when explicitly saved. Database rules isolate accounts, constrain schemas and sizes, and reject password-bearing Wi-Fi records. Protected Wi-Fi exports embed the password, so share them carefully. The app does not log payloads or passwords. Admin status is shown only for verified users with a signed admin claim. There are no privileged client operations.

## Development

Serve this directory with `python3 -m http.server 8000` and visit http://localhost:8000/. Run `node tests/qr.test.mjs` with Node.js 22.12+ for encoding and validation checks. With a local Cloud Firestore emulator running at 127.0.0.1:8919 for demo-qr-code and this rules file loaded, run `node tests/rules.test.mjs`. That test targets only the loopback emulator.

The local [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) module supplies the QR matrix under the [MIT license](vendor/LICENSE.txt). It is pinned and bundled to keep generation independent of external QR services. TextEncoder supplies UTF-8. The existing Firebase 11.10.0 browser modules provide Authentication and Firestore Lite. Cloud modules are loaded separately so an authentication network failure does not block generation.

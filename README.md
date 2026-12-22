# QR Code · Dawn

[Open the generator](https://eduai-okmpu.github.io/qr-code-clean/) · [Support](mailto:qrcode.support@gmail.com)

The site runs from the root of the main branch on GitHub Pages. It uses relative assets and browser modules. No build step, Firebase Hosting, Functions, billing setup or client-side routing is needed.

## Features

- Create static website, text, Wi-Fi, vCard 3.0, email, phone and location codes without signing in. Replace the example address before downloading.
- Choose square, rounded or round modules, colors, a four-module or larger margin, size, and an optional raster logo. Check contrast and scan a test copy before printing. PNG and SVG use the same generated artwork.
- Pause the landscape or use the operating system's reduced motion preference.
- Owner-only email/password sign-in, password reset, verification and sign-out. There is no public registration form. The existing Firebase project is qr-code-4e32c. Its web API key identifies the client. No private credentials belong in this repository.
- Only the configured, verified owner can save, search, filter, rename, edit, duplicate, download and delete private codes. Editing changes the saved copy only. Printed codes remain static. Dynamic redirects and analytics require a secure server and are not included.

## Enable the owner library

The public editor works regardless of Firebase availability. The site rejects account access until it can verify the owner in Firestore. GitHub Pages deploys the site, not the Firebase rules.

1. Open [Firebase Authentication](https://console.firebase.google.com/project/qr-code-4e32c/authentication/users) with the Google account that manages the project. Complete Google two-step verification if required.
2. Keep Email/Password enabled and eduai-okmpu.github.io in Authentication → Settings → Authorized domains. Use the existing owner account if available, otherwise create it privately via Users → Add user. Copy its Firebase **User UID**, not an email or a Google ID. Do not paste a password or private key into the repository. Review other users before disabling any unwanted accounts. In Authentication → Settings → User actions, turn off end-user account creation if available. Do not upgrade billing. Removing the public form alone cannot disable direct Firebase Auth registration.
3. In [Cloud Firestore](https://console.firebase.google.com/project/qr-code-4e32c/firestore), check for the default database first. If needed, create a Standard edition database in production mode on Spark in an appropriate region. Stop if a billing upgrade is required.
4. Review [firestore.rules](firestore.rules), preserve unrelated policies, remove overlapping permissive grants, and publish the rules in Firestore Database → Rules. With an authenticated CLI, the equivalent rules-only command is `firebase deploy --only firestore:rules --project qr-code-4e32c`. No Hosting target is configured.
5. In Firestore Data, create the collection **access**, document ID **owner**, with one string field **uid** containing the exact owner UID. Only trusted Firebase administrators can set this value. No website user can assign ownership, including the first person to sign in. Never enable test rules. No frontend changes are needed when assigning the owner.
6. Use Owner sign in at the bottom of the website. If needed, request a verification email and then select Check verification. Test saving and deleting a non-sensitive code. Verify another account cannot access the library. A user without a matching owner UID is signed out. A matching owner can verify their email, but cannot read or write codes until verified.
7. App Check enforcement is not configured. Enabling it without setting up an appropriate provider first can block sign-in.

## Data handling

QR payloads are processed locally. No QR history or Wi-Fi password is written to localStorage. The Firebase Auth SDK uses browser-session persistence. Private documents live under users/{uid}/codes/{codeId}. Content, title, export settings, optional small PNG logo and timestamps are stored when explicitly saved. Database rules isolate accounts, constrain schemas and sizes, and reject password-bearing Wi-Fi records. Protected Wi-Fi exports embed the password, so share them carefully. The app does not log payloads or passwords. Admin status is shown only for verified users with a signed admin claim. There are no privileged client operations.

## Development

Serve this directory with `python3 -m http.server 8000` and visit http://localhost:8000/. Run `node tests/qr.test.mjs` with Node.js 22.12+ for encoding and validation checks. With a local Cloud Firestore emulator running at 127.0.0.1:8919 for demo-qr-code and this rules file loaded, run `node tests/rules.test.mjs`. That test targets only the loopback emulator.

The local [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) module supplies the QR matrix under the [MIT license](vendor/LICENSE.txt). It is pinned and bundled to keep generation independent of external QR services. TextEncoder supplies UTF-8. The existing Firebase 11.10.0 browser modules provide Authentication and Firestore Lite. Cloud modules are loaded separately so an authentication network failure does not block generation.

The bundled Latin DM Sans and Newsreader web fonts come from @fontsource-variable 5.3.1. Their SIL Open Font Licenses are in fonts/. The animated landscape is drawn locally with Canvas. No external font or image service is required.

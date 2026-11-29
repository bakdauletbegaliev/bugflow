# BugFlow

A personal issue tracker by **Bakdaulet Begaliev**. A four-stage board and a searchable list share the same tickets. Work in the browser immediately or connect a private Firebase account.

![BugFlow issue board interface preview](docs/issue-board.webp)

## Open the local board

Extract the archive and open **demo.html** in a modern browser. The example board starts with seven issues. Create one, edit its priority, and move it from **Inbox** to **Done**. Drag between columns or change **Status** in the issue editor. Refresh to see the saved change.

The standalone file stores its board in the current browser. Keep the file in the same location when returning to it. Browsers that restrict local file storage can run the source edition below.

## Run the source

Use Node.js 22.14 or newer and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL printed in the terminal, usually `http://localhost:5173`. With an empty environment, the app uses the local board.

## Use a Firebase project

1. Register a web app in the Firebase console. Create a Cloud Firestore database and enable **Email/Password** in **Authentication → Sign-in method**.
2. Copy `.env.example` to `.env.local`. Fill in `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` from the web app settings. Leave `VITE_USE_EMULATORS=false`. These are the Firebase browser SDK settings.
3. Publish the supplied `firestore.rules` in **Firestore Database → Rules** for that project. For a hosted web app, add its domain under **Authentication → Settings → Authorized domains**.
4. Restart Vite. Choose **Sign in to Firebase → Create an account**, or sign in to an existing account.

Each account starts with an empty private board. The browser-local board and its sample tickets stay separate. Signing out returns to the local board. Firestore listeners update other sessions signed in to the same account.

## Run Firebase locally

For the emulator suite, install Java 21 or newer. Use two terminals in the project directory.

1. In `.env.local`, set `VITE_USE_EMULATORS=true`. The app uses the demo project ID and built-in local config.
2. In the first terminal, start Firebase Authentication and Firestore.

```sh
npx --yes firebase-tools@15.37.0 emulators:start --only auth,firestore --project demo-bugflow
```

3. In the second terminal, run `npm run dev` and create an emulator account through the sign-in dialog. Auth listens on 9099 and Firestore on 8185. Emulator data lasts for the current emulator run by default.

## Data model

Tickets live at `users/{uid}/tickets/{id}`. Each ticket has a title, description, status, priority, area, and two server timestamps. Firestore rules check ownership, field types, allowed values, and the immutable creation timestamp. Editing a ticket sends only changed fields.

## Verify and build

```sh
npm run build
npm run typecheck
npm run preview
```

The Vite production build is written to `dist/`. `npm run build:demo` regenerates the standalone local board. The embedded library and font notices are in `THIRD-PARTY-NOTICES.txt`.

To run the access-rule tests, stop any running emulator suite first, then run this command in the project directory.

```sh
npx --yes firebase-tools@15.37.0 emulators:exec --only firestore --project demo-bugflow "npm run test:rules"
```

The suite exercises owner access, cross-account and signed-out denials, field validation, and timestamp protection.

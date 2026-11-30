# BugFlow

A personal issue tracker by **Bakdaulet Begaliev**. A four-stage board and a searchable list share the same tickets. Try the local board immediately or connect a private Firebase account.

**Live demo:** https://bugflow-pi-nine.vercel.app/  
**Source code:** https://github.com/bakdauletbegaliev/bugflow

![BugFlow issue board interface preview](docs/issue-board.webp)

## Try it

Open the [live demo](https://bugflow-pi-nine.vercel.app/) and create an issue. Change its priority, move it between columns, then refresh the page to check that your work was saved.

The browser-local board works without an account. To use a private board synced through Firebase, choose **Sign in to Firebase** and create an account.

You can also open `demo.html` in a modern browser for a standalone version with sample issues.

## Run locally

Use Node.js 22.14 or newer:

```bash
npm ci
npm run dev
```

Open the Vite URL printed in the terminal, usually http://localhost:5173. Without Firebase configuration, the app uses the browser-local board.

On Windows PowerShell, use `npm.cmd` if PowerShell blocks `npm.ps1`:

```powershell
npm.cmd ci
npm.cmd run dev
```

## Connect Firebase

1. Register a web app in the Firebase console. Create a Cloud Firestore database and enable **Email/Password** under **Authentication → Sign-in method**.
2. Copy `.env.example` to `.env.local`. Fill in `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` from the Firebase web app settings. Leave `VITE_USE_EMULATORS=false`.
3. Publish the supplied `firestore.rules` under **Firestore Database → Rules**.
4. For a hosted app, add its domain under **Authentication → Settings → Authorized domains**.
5. Restart Vite and choose **Sign in to Firebase → Create an account**.

Each account gets a separate private board. Signing out returns to the browser-local board. Firestore listeners update other sessions signed in to the same account.

## Features

- Four-stage issue board and searchable list.
- Create, edit, move, and delete issues.
- Priority, status, and area fields.
- Browser-local board that works without an account.
- Optional private workspaces with Firebase Authentication and Firestore.
- Live updates between sessions signed in to the same account.

## Run Firebase locally

The Firebase emulator suite requires Java 21 or newer. In `.env.local`, set `VITE_USE_EMULATORS=true`, then run:

```bash
npx --yes firebase-tools@15.37.0 emulators:start --only auth,firestore --project demo-bugflow
```

In a second terminal, run `npm run dev` and create an emulator account. Authentication listens on port 9099 and Firestore on port 8185.

## Data model

Tickets live at `users/{uid}/tickets/{id}`. Firestore rules check ownership, field types, allowed values, and the immutable creation timestamp. Editing a ticket sends only changed fields.

## Verify and build

```bash
npm run build
npm run typecheck
npm run preview
```

The production build is written to `dist/`. Run `npm run build:demo` to regenerate the standalone `demo.html`.

To run the Firestore rule tests, stop any running emulator suite first, then run:

```bash
npx --yes firebase-tools@15.37.0 emulators:exec --only firestore --project demo-bugflow "npm run test:rules"
```

Third-party library and font notices are in `THIRD-PARTY-NOTICES.txt`.

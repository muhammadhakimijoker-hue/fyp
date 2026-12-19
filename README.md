# MathSmart

University maths learning app: lessons, quiz, quick-math challenge, progress, leaderboard and an **AI tutor** (Gemini) that can read a photo of a problem.

This repository contains two versions of the same app:

| Folder | What it is | Runs on |
|---|---|---|
| `public/` + `api/` | **Web app / PWA** with a built-in **phone simulator** and a switch between **Android (Material)** and **iOS** UI | Any browser, Vercel, installable on Android/iOS home screen |
| `maui/` | Original **.NET MAUI** app (bug-fixed) | Android emulator/device (iOS needs a Mac) |

## How the Android / iOS UI choice works

* On a computer the app is shown inside a phone frame (status bar, punch-hole or dynamic island, gesture bar). A switch next to the phone toggles **Android UI ↔ iOS UI** instantly.
* On a real phone (or when installed as an app) the frame disappears and the app is full-screen; the choice is in **Profile → Interface style**.
* First visit asks which style you want; it is remembered. `?ui=ios` or `?ui=android` in the URL forces a style (handy for demos/screenshots).
* The two styles differ in app bar (left title + back arrow vs. large title + "‹ Back"), navigation bar (pill indicator vs. tab bar), buttons, inputs, lists and dialogs (Material dialog vs. iOS alert).

## Run locally

```bash
npm run dev                  # http://localhost:3000  (needs .env.local with GEMINI_API_KEY)
MOCK_GEMINI=1 GEMINI_API_KEY=x npm run dev   # fake AI answers, no key/network needed
npm test                     # unit tests (logic + API handler)
```
Copy `.env.example` to `.env.local` and put your key from <https://aistudio.google.com/apikey>.

## Put it on GitHub

```bash
git init
git add .
git commit -m "MathSmart: web app + MAUI source"
git branch -M main
git remote add origin https://github.com/<your-username>/mathsmart.git
git push -u origin main
```
(Create the empty repo on github.com first. `.gitignore` already excludes `bin/`, `obj/`, `.vs/`, `*.apk`, `.env*`.)

## Deploy on Vercel

1. <https://vercel.com/new> → import the GitHub repo.
2. Framework Preset: **Other**. Leave build/output settings empty (`vercel.json` sets the output folder).
3. **Settings → Environment Variables**: add `GEMINI_API_KEY` = your key (Production + Preview). Optional: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`).
4. Deploy. Every `git push` redeploys.

CLI alternative: `npm i -g vercel && vercel && vercel env add GEMINI_API_KEY && vercel --prod`

The key lives only on the server (`api/solve.js`); the browser never sees it. The function validates input, limits image size, and rate-limits the shared key per IP (10 requests/minute, best-effort). Students can also paste their own key in **Profile**.

## Run as a phone simulator on Android

* **Quickest:** open the Vercel URL in Chrome on the Android phone → ⋮ → *Install app*. It launches full-screen like a native app.
* **Android Studio emulator:** Device Manager → start a Pixel emulator → open Chrome inside it → visit the Vercel URL.
* **Desktop demo (for presentation):** open the URL on a laptop – the phone frame is the simulator; use the Android/iOS switch live.
* **Native MAUI build:** in `maui/`, open `MathSmart.slnx` in Visual Studio, choose an *Android Emulator* target and press F5, or run `dotnet build -t:Run -f net11.0-android`. In the native app set your Gemini key in **My Profile → Set Gemini API Key**.

## Bugs found and fixed in the original project

| # | Problem | Fix |
|---|---|---|
| 1 | **Gemini API key hard-coded** in `TutorPage` (and therefore inside every APK/DLL in `bin/`). Publishing the repo would leak it. | Removed. Web: key is a server env var. MAUI: user enters it (stored in on-device Preferences). **Revoke the old key** in Google AI Studio. |
| 2 | API key was sent in the URL query string (ends up in logs). | Sent in the `x-goog-api-key` header (MAUI + web). |
| 3 | `QuizPage` existed but was never reachable from any screen. | Linked from the Math Challenge screen. |
| 4 | Tutor gave **+5 points even when the request failed**. | Points only on a successful answer. |
| 5 | Pressing **Skip** in the maths game counted as a wrong answer and showed "Incorrect". | Skip is now just skipped; answers are trimmed. |
| 6 | Leaderboard showed the user at a fixed position regardless of score. | Sorted by points, with medals/ranks. |
| 7 | `maxOutputTokens = 2048` could cut long step-by-step answers. | Raised to 4096. |
| 8 | Stray `<None Update="Main.xaml">` in the `.csproj`, stray `*Backup.csproj.user`. | Removed / ignored. |

Quiz questions were also extended from 5 to a bank of 10 (5 random ones per attempt, options shuffled).

> The MAUI changes are small and were made without compiling (no .NET SDK in the editing environment) – build once in Visual Studio to confirm.

## Project layout

```
public/            index.html, styles.css, app.js (UI), logic.mjs (points, quiz, state), manifest, icons
api/solve.js       Vercel serverless function (Gemini proxy)
dev-server.js      local server (static files + /api/solve)
test/              node:test unit tests
maui/              .NET MAUI source (Android/iOS/Windows/macOS targets)
vercel.json        output directory, function timeout, security headers
```

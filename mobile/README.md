# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Web (react-native-web)

The same Expo app runs in the browser via **react-native-web** (no separate Next.js app).

```bash
cd mobile
npm install
cp .env.example .env   # optional: EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
npm run web            # or: npx expo start --web
```

- Dev server: **http://localhost:8081** (ensure backend `CORS_ORIGINS` includes this origin — see `backend/.env.example`).
- Static export: `npm run export:web` → `dist/`
- Desktop layout: content is centered with a max width (~720px).
- File evidence in API mode uses the browser file picker + presigned PUT.
- Supabase sessions persist in **localStorage** on web.
- **Push:** web does not register Expo push tokens; the settings toggle still syncs notification prefs to the API.

## Backend API mode (optional)

By default the app uses **offline local storage** with seed data (`LocalFactfulnessRepository`). To use the FastAPI backend:

1. Start Postgres + API — see [`../backend/README.md`](../backend/README.md) (`uvicorn --host 0.0.0.0 --port 8000`).
2. Copy `.env.example` → `.env` and set `EXPO_PUBLIC_API_URL` (restart Expo after changes).
3. Complete nickname onboarding — dev auth headers identify your user to the API, or log in with Supabase when configured (see below).

### Supabase login (optional)

Without Supabase env vars, the app uses **offline mode** or **dev headers** against `AUTH_MODE=dev` (see backend README). To enable real login:

1. Create a Supabase project and copy keys — step-by-step: [`../backend/README.md`](../backend/README.md#auth) (**Create your Supabase project**).
2. Copy `mobile/.env.example` → `.env` and set:
   - `EXPO_PUBLIC_SUPABASE_URL` — Project URL from Supabase **Project Settings → API**
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — **anon public** key (same page)
3. Set backend `AUTH_MODE=supabase` and `SUPABASE_URL` when you want the API to verify JWTs (local dev can stay on `dev` until then).
4. Restart Expo after env changes: `npx expo start -c`.
5. **Login** screen: email **OTP** (6-digit code from email) is the default; password login is available as a secondary option. After first sign-up, set your **nickname** (synced via `PATCH /v1/users/me`).
6. **Settings** → log out clears the Supabase session.

Email OTP works in **Expo Go** without native OAuth configuration. No redirect URLs are required for OTP-only flows.

**Nickname onboarding** follows the server flag `nicknameConfirmed` from `GET /v1/users/me` / bootstrap `me` (not device-only storage).

### Push notifications (API mode + Expo Go)

1. Set `EXPO_PUBLIC_API_URL` and run the backend (`PUSH_SENDER=expo` to deliver real pushes).
2. In the app **Settings**, turn on **판정 변경 알림** and allow notification permission when prompted.
3. The app registers an Expo push token and sends it to `POST /v1/users/me/push-token`.
4. Participate on a claim (vote, comment, evidence, or trust), then wait for a verdict change after scoring updates — you should receive a push with Korean title/body. Tap it to open the claim screen.

**Tips:** use a **physical phone** with Expo Go; emulators often do not show remote notifications. Turning the toggle off calls `DELETE /v1/users/me/push-token` on the API.

**Production:** store builds need EAS push credentials (FCM/APNs); Expo Go is for development only.

| Where you run the app | `EXPO_PUBLIC_API_URL` |
|-----------------------|------------------------|
| Android emulator | `http://10.0.2.2:8000` |
| iOS simulator | `http://127.0.0.1:8000` |
| Physical device | `http://<your-PC-LAN-IP>:8000` |

**WSL2:** run the backend in Ubuntu, bind `0.0.0.0`, and use WSL/Windows port forwarding or mirrored networking so the emulator or phone can reach port 8000 (details in `backend/README.md`).

**Still local-only when `EXPO_PUBLIC_API_URL` is set:**

- Persisting the full app blob to AsyncStorage (API reloads from `/v1/bootstrap`)
- `claimScoreHistory` / local report ledger mirrors
- Actual push delivery (token is stored via API stub only)
- Public CDN file URLs (presigned download only in API mode)

**File evidence in API mode:** pick image/PDF → presigned upload → poll scan status on claim screen. Requires backend MinIO/R2 + ClamAV (see `backend/README.md`).

Failed network/API calls show a **retry** banner; there is no offline mutation queue.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

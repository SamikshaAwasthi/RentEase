# RentEase

RentEase is scaffolded as two separate applications: an Express backend and a React Native mobile app built with Expo and TypeScript.

## Backend

The backend uses Express for HTTP requests, dotenv for environment variables, and cors to allow cross-origin requests during development. Its only endpoint at this stage is `GET /api/health`, which confirms the server is running. The `.env` file sets the local port; use `.env.example` as a template when configuring another environment.

```bash
cd backend
npm install
npm run dev
```

Open `http://localhost:5000/api/health` to see the health-check response. Use `npm start` to run the backend without the development file watcher.

## Mobile app

The mobile app uses Expo and TypeScript. Its initial screen only displays the RentEase name.

```bash
cd mobile
npm install
npm start
```

Follow Expo's terminal instructions to open the app in an emulator or on a device. No mobile to backend connection or business features have been added.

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

The mobile app uses Expo, TypeScript, and Expo Router. It contains mock owner and tenant flows for property management, rent billing, invoices, and payment history. All information is local sample data; authentication and payment actions are demos.

```bash
cd mobile
npm install
npm start
```

Follow Expo's terminal instructions to open the app in an emulator or on a device. Start at the welcome screen, then explore owner and tenant demo sign-in.

### Suggested screens to try first

1. Welcome → choose owner → owner dashboard.
2. Buildings → Maple Residency → room list.
3. Tenants → switch between Active and Vacated, then open a tenant to see retained history.
4. Generate monthly bill → edit readings and review the calculated total → invoice preview.
5. Choose tenant login → inspect the tenant dashboard and My Bills.
6. Add building or tenant → inspect the registration fee and mock payment status.

The reusable UI and sample records are in `mobile/src`; individual Expo Router screens are in `mobile/app`.

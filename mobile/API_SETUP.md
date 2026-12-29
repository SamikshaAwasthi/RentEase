# RentEase mobile API setup

Create `mobile/.env` from `.env.example` and set `EXPO_PUBLIC_API_URL` to the backend origin (no `/api` suffix):

- Expo web on the same computer: `http://localhost:5000`
- Android emulator: `http://10.0.2.2:5000`
- Physical phone: `http://<computer-LAN-IP>:5000` (phone and computer must share a network; allow the backend port through the firewall)

Restart Expo after changing the environment variable. Native builds use Expo SecureStore for the JWT. Expo web keeps the token in tab-scoped `sessionStorage`, since SecureStore is not available in browsers.

From `backend`, run `npm run dev`. From `mobile`, run `npx expo start` (or `npx expo start --web`).

## Owner profile and buildings

Run the backend database migrations from the `backend` directory with `npm run db:migrate` before using the owner profile update and building registration APIs. The migration runner applies `backend/migrations/002_create_buildings.sql` once and records its version in PostgreSQL.

Authenticated endpoints added for these screens:

- `PATCH /api/auth/me` updates the signed-in owner's name, email, and mobile number.
- `POST /api/buildings` creates a building owned by the signed-in owner. Send a UUID `Idempotency-Key` header to safely retry a submission.
- `GET /api/buildings` lists the signed-in owner's buildings.
- `GET /api/buildings/:id` returns a building only if it belongs to the signed-in owner.
- `GET /api/buildings/:id/status` returns that owner's building and its payment/activation status.

Building registrations start with payment `PENDING` and building `PENDING_ACTIVATION`. There is no payment gateway or configured payment instruction in this project; the app does not collect or mark a payment as successful.

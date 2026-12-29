# Manual UPI payment review

## Database and first administrator

From `backend`, apply the additive migrations:

```powershell
npm run db:migrate
```

Migration 004 adds payment proof columns. Migration 005 adds per-building payment intents, transaction metadata, persistent owner notifications, and building status audit history. After all migrations finish successfully, provision the first ADMIN interactively:

```powershell
npm run admin:create
```

The command prompts for the administrator's name, email, mobile number, and password. Password input is hidden, confirmation is required, and bcrypt hashes the password. It refuses to create a second ADMIN. Run it only from an authorized backend machine/terminal, after migrations 003, 004, and 005 have been applied. There is no public administrator registration endpoint.

## Verified UPI destination configuration

Set only payment details verified by the RentEase operator in the local backend `.env`, then restart the backend:

```dotenv
UPI_ID=
UPI_PAYEE_NAME=
UPI_QR_IMAGE_URL=
UPI_PAYMENT_LINK=
UPI_PAYMENT_INSTRUCTIONS=
```

`UPI_ID` can generate a UPI deep link with amount and currency fixed by the backend. `UPI_PAYMENT_LINK` may provide a verified `upi://pay?pa=...` destination; the backend replaces its amount, currency, and transaction note with the registration charge, INR, and building name. `UPI_QR_IMAGE_URL` must be an HTTPS URL to an actual QR image with no embedded credentials or signed-token query. Leave unset details blank. When no valid details are configured, the owner app displays a setup message and does not offer a fabricated payment destination.

UPI values are destination data, not bank credentials. Never place passwords, UPI PINs, OTPs, account login tokens, or secret URLs in these settings. The application does not handle or store those values.

## API

Owner routes require an OWNER Bearer token:

- `GET /api/buildings/:id/payment-config`
- `POST /api/buildings/:id/payments` with `{ "utr_number": "...", "transaction_id": "...", "transaction_date": "YYYY-MM-DD", "proof_base64": "...", "proof_mime_type": "image/jpeg|image/png|image/webp" }`
- `GET /api/buildings/:id/payments`
- `GET /api/buildings/:id/payments/:paymentId/proof` (owner-scoped, authenticated)
- `GET /api/notifications?limit=50&offset=0`
- `PATCH /api/notifications/:id/read`

Admin routes require an ADMIN Bearer token:

- `GET /api/admin/dashboard`
- `GET /api/admin/owners?search=&limit=50&offset=0`
- `GET /api/admin/owners/:id`
- `GET /api/admin/buildings?search=&status=ALL|ACTIVE|PENDING_ACTIVATION|INACTIVE&limit=50&offset=0`
- `GET /api/admin/buildings/:id`
- `POST /api/admin/buildings/:id/disable` with `{ "reason": "..." }`
- `POST /api/admin/buildings/:id/reenable` with `{ "reason": "..." }`
- `GET /api/admin/payments?status=PENDING|PAID|REJECTED|ALL&search=&limit=50&offset=0`
- `GET /api/admin/payments/:id`
- `GET /api/admin/payments/:id/proof` (ADMIN authenticated)
- `POST /api/admin/payments/:id/approve`
- `POST /api/admin/payments/:id/reject` with `{ "rejection_reason": "..." }`

Creating a building creates its own fixed INR 1,000 payment record in the same transaction. The owner app accepts JPEG, PNG, or WebP proof images up to 5 MB and requires a UTR, transaction ID, and actual transaction date. Proof bytes are stored in PostgreSQL `BYTEA`, never in a public upload directory. Access is restricted by owner/building scope or ADMIN role and responses disable caching. Submission fills that building's pending payment intent; neither the UTR nor screenshot proves payment. An authorized admin must independently verify the transaction using the operator's bank/UPI records before approving. Approval and activation of only that building are committed together with an audit entry and owner notification. Rejection keeps the building pending and permits another payment attempt; earlier submissions and decisions remain in history. Admin disable/re-enable applies only to an already paid building and records the admin, reason, and timestamp while retaining payment history.

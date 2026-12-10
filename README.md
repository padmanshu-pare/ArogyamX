# ArogyamX

ArogyamX is a MERN healthcare discovery application. Its first working release includes role-based patient, doctor, and admin dashboards; secure cookie-based login; verified-doctor discovery; a non-diagnostic specialty guide; and patient appointment requests persisted in MongoDB.

## Requirements

- Node.js 20+
- MongoDB (local instance or a MongoDB Atlas connection string)

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Install dependencies from the repository root:

   ```sh
   npm install
   ```

3. Load clearly labeled development accounts, doctors, and a sample appointment:

   ```sh
   npm run seed
   ```

   The seed script creates the demo accounts below and a future sample appointment for the patient and doctor dashboards.

4. Start the frontend and API:

   ```sh
   npm run dev
   ```

   Open `http://localhost:5173`. The API listens at `http://localhost:5000`; `GET /api/v1/health` is its health check.

## What works in this release

- Patient registration and login; doctor self-registration creates a pending, non-public profile.
- Three separate role dashboards with protected routes and role-checked API endpoints.
- Doctor appointment inbox with accept, reject (reason required), and complete actions.
- Admin overview metrics and a doctor verification queue.
- Password hashing, HttpOnly session cookie, authentication middleware, patient-only appointment and symptom endpoints, and rate limits on authentication and symptom analysis.
- Search and filtering across active, verified doctors stored in MongoDB.
- Patient-consented symptom text is processed locally using a controlled specialty keyword map. It is not sent to an external AI provider. The service does not diagnose or prescribe, and urgent warning terms return emergency guidance rather than routine matches.
- Recommendations are drawn exclusively from verified doctor records; matching explanations describe the registered specialty.
- Patient appointment requests are validated on the server against doctor availability. A unique database index on doctor, normalized appointment date, and start time prevents concurrent duplicate slot bookings.
- Patient dashboard lists and cancels upcoming appointments.

## Local trial accounts

Run `npm run seed` after configuring MongoDB. These accounts use development-only credentials:

| Dashboard | Email | Password |
| --- | --- | --- |
| Patient | `patient@arogyamx.local` | `DevPass123!` |
| Doctor | `ananya@arogyamx.local` | `DevPass123!` |
| Admin | `admin@arogyamx.local` | `DevPass123!` |

Other seeded verified doctor accounts are `rohan@arogyamx.local`, `sara@arogyamx.local`, and `vikram@arogyamx.local`; they use the same demo password. In development, the login page also has role buttons that fill the trial credentials. The patient and Dr. Ananya accounts share a seeded future appointment so both dashboards have something to review. Never use these accounts or this password outside local trials.

## Not yet implemented

This is a functional foundation, not the complete platform described in the original product brief. Admin verification currently changes profile status only; document upload and verification evidence are not implemented. Email verification and password reset, medical records, prescriptions, reviews, payment processing, notifications, uploads, external AI integration, detailed analytics, and deployment hardening still need implementation. Razorpay, Cloudinary, SMTP, and Gemini variables are placeholders only; no integration is claimed to be active.

Before handling real health information or deploying, add appropriate consent and retention policies, audit logging, tested data-access controls, security review, Indian legal/privacy compliance, production cookie/TLS configuration, and backups. Seed records are demonstration data, not real clinician recommendations.

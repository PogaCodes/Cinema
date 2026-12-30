# Poga Cinema

Poga Cinema is a fictional cinema website. It is an online project only: it does not represent a real cinema, venue or ticket provider. Reservations are free and no payments are collected.

## Features

- Original, cinema-inspired dark interface with a featured movie banner, Now Showing and Coming Soon sections.
- Latvian, English and Russian interface.
- Customer accounts with email/password registration and login.
- Optional Google sign-in using Google Identity Services.
- Movie search and admin-editable categories.
- Two fictional halls, each with a standard 40-seat map (5 rows × 8 seats).
- Admin-controlled movie listings and individual showtimes.
- Seat availability stored in PostgreSQL and locked inside a database transaction to prevent double bookings.
- Free reservations and digital QR tickets.
- Customer booking history and cancellation up to 1 hour before a showtime.
- Single administrator account configured through server environment variables.
- Admin dashboard for movies, showtimes and reservations.

## Run locally

Requirements: Node.js 20+ and a PostgreSQL database.

1. Clone the repository.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL` to your PostgreSQL connection string.
4. Set `SESSION_SECRET` to a random secret with at least 32 characters.
5. Set `ADMIN_USERNAME` and a unique `ADMIN_PASSWORD` of at least 12 characters.
6. Run `npm install`.
7. Run `npm test` to check JavaScript syntax.
8. Run `npm start` and open `http://localhost:3000`.

The server creates its Poga Cinema tables and the initial administrator on first start. It seeds a few fictional sample movies so the site is not empty. You can edit or remove those from the admin dashboard.

## Google sign-in (optional)

Email/password sign-in works without Google configuration. To enable Google sign-in:

1. Create a Google OAuth 2.0 **Web application** client in Google Cloud Console.
2. Add the deployed website origin to the authorised JavaScript origins (for local development, add `http://localhost:3000`).
3. Copy the client ID into the server's `GOOGLE_CLIENT_ID` environment variable.
4. Restart/redeploy the server.

Only the public client ID is used by the browser. The server verifies each Google ID token and requires a verified email address.

## Admin dashboard

Open the website and use the **Admin** link in the footer. Sign in with the username and password from the server environment:

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`

The initial admin password is hashed before it is stored. Changing the environment variable later does not automatically change an already-created admin password; configure the database/admin account deliberately if you need to rotate it. Do not share administrator credentials or commit them to GitHub. There is intentionally no staff-account creation screen.

## Deployment

Deploy this repository to a Node.js host with a PostgreSQL database. Configure the environment variables from `.env.example`, set the build command to `npm install`, and the start command to `npm start`. GitHub Pages alone cannot run the booking API or PostgreSQL-backed accounts.

The app itself has no payment integration and never charges users. Hosting and database providers may have their own free-tier limits, sleeping behaviour or charges, so check the provider's current terms before deploying. Keep database backups and use HTTPS in production.

## Data and privacy notes

The new Poga Cinema application uses tables prefixed with `pc_` and a separate session table named `poga_sessions`. This avoids colliding with the previous Dancing Fruit Cinema schema if it already exists in the same database. The old tables are not automatically deleted.

Customer passwords are hashed with bcrypt. Sessions use HTTP-only, same-site cookies. Booking requests are rate-limited, and seat selection is checked again inside a transaction before a reservation is confirmed. The fictional demo movies and showtimes are editable and are not real listings.

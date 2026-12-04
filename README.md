# Smart Diet and Nutrition Management System

A locally hosted, single-role nutrition and wellness journal built with Node.js, Express, MySQL, EJS, Bootstrap, jQuery, and AJAX. Every personal record is scoped to the signed-in user. Nutrition targets are personal tracking aids and are not medical advice.

## Requirements

- Node.js 18 or newer and npm
- XAMPP with its MySQL service
- A browser

## Run locally

1. Start **MySQL** in the XAMPP Control Panel.
2. Open phpMyAdmin at `http://localhost/phpmyadmin`, choose **Import**, and import `database/schema.sql`.
3. Import `database/seed.sql` to add the starter food library.
4. Copy `.env.example` to `.env`. For a default XAMPP installation, `localhost`, port `3306`, user `root`, and an empty database password are commonly used. Update these values if your MySQL setup differs. Set `SESSION_SECRET` to a long, random value.
5. From this project directory, run:

   ```sh
   npm install
   npm run dev
   ```

6. Visit `http://localhost:3000` and create an account.

The server logs whether the MySQL pool connected. If it reports a connection error, check that XAMPP MySQL is running, the schema was imported, and `.env` matches your MySQL settings.

## Included modules

- Account registration, login/logout, show/hide password controls, password changes, personal profile, and per-user access controls
- Seeded Rwandan and international foods, searchable food library, and custom food CRUD
- Meal journal with portion-based nutrient calculations performed on the server
- Nutrition and weight goals, weekly meal plans, water history, and weight history
- Database-backed dashboard and daily, weekly, and monthly reports with simple rule-based observations
- Responsive desktop and mobile navigation, input validation, loading states, and delete confirmations

## Database and security notes

- `database/schema.sql` creates `sndms_db`, its tables, keys, and indexes.
- `database/seed.sql` inserts the shared starter foods. Run it once unless additional catalog copies are wanted.
- MySQL access uses the callback API and connection pool from the `mysql` package. Queries are parameterized.
- Passwords use bcrypt hashing. Sessions use `express-session`'s in-memory store, suitable for local development only; they expire after eight hours and are cleared when the server restarts.
- Authenticated responses are marked `no-store`; returning to an authenticated page from browser history reloads it and requires an active session.
- Keep `.env` private. The development session-secret fallback is only for local startup; production requires `SESSION_SECRET` and a production-grade session store, but deployment is outside this project scope.
- Shared catalog foods have no owner. Custom foods and all logs, goals, plans, and profile information are scoped to their owner's user ID.

## Local verification checklist

After MySQL has started and the schema and seed have been imported:

1. Register two accounts; verify each dashboard starts with empty personal logs.
2. Add a custom food, edit it, and delete it when it has no meal/plan references.
3. Add a meal with multiple foods and portions; check dashboard totals and edit/delete the meal.
4. Change daily nutrition and water targets; record and remove water for a selected date.
5. Add and remove weight measurements; set a target weight.
6. Create a weekly plan, edit/delete an item, and compare planned with actual meal calories.
7. Review daily, weekly, and monthly reports and update profile/password settings.
8. While signed in as either account, confirm the other account's records are never returned or editable.

## Application structure

```text
config/       MySQL pool and session configuration
controllers/  Authentication, dashboard, foods, meals, goals, water, weight, reports
database/     MySQL schema and starter food data
middleware/   Session authentication and request validation
public/       Custom responsive CSS and AJAX application
routes/       Page and JSON API routes
services/     Nutrition calculations, report aggregation, date helpers
views/        EJS application, authentication, and error pages
server.js     Express application entry point
```

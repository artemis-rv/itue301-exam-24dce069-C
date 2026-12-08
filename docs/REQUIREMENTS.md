# SwiftParcel: Requirements and Design

## 1. The core problem

SwiftParcel books parcels by phone and tracks them in one shared spreadsheet. That causes three problems:

| Problem today | How the platform addresses it |
| :--- | :--- |
| Customers cannot see where their parcel is | Customers log in and see their own parcels with a live status badge |
| Agents overwrite each other's updates | Every status change is one API call that only moves a parcel one step forward; the server rejects backward or skipped moves |
| The hub list slows down at peak hours | The hub list is served from an in-memory cache (60 s), and slow work (SMS notification) runs in the background so the API is never blocked |

## 2. Users and their panels (RBAC)

| Role | Panel (frontend) | What they can do |
| :--- | :--- | :--- |
| Customer | Book Parcel, My Parcels | Book a parcel, list own parcels, cancel own parcel while it is `booked` |
| Agent | Agent Panel (lazy-loaded) | See every parcel, move a parcel to its next status, switch a hub on or off |
| Admin | Agent Panel | Same tools as the agent. No separate admin screens were asked for |

Access matrix for the API (`/api/v1`):

| Method | Endpoint | Public | Customer | Agent / Admin |
| :--- | :--- | :---: | :---: | :---: |
| POST | `/auth/register` | yes | | |
| POST | `/auth/login` | yes | | |
| GET | `/hubs` | yes | | |
| PATCH | `/hubs/:id` | | | yes |
| POST | `/parcels` | | yes | |
| GET | `/parcels/my` | | yes | |
| GET | `/parcels` | | | yes |
| PATCH | `/parcels/:id/cancel` | | owner only | |
| PATCH | `/parcels/:id/status` | | | yes |

Rules are enforced on the server by `authGuard` (who are you) and `authorize(role)` (are you allowed). The frontend only hides links; it is never the security boundary.

## 3. Functional requirements

**Authentication**
- FR1. A visitor can register as a customer. The role is always `customer`, whatever the client sends.
- FR2. Passwords are stored as bcrypt hashes and are never returned by the API.
- FR3. A user can log in and receives a JWT (id and role, 1 hour expiry).
- FR4. The frontend keeps `{ customer, token, role }` in a global AuthContext with `login()` and `logout()`. The session is saved in `localStorage` and survives a refresh until the token expires or the user logs out.

**Hubs**
- FR5. Anyone can list hubs. The response is cached for 60 seconds and carries an `X-Cache: HIT | MISS` header.
- FR6. An agent can toggle a hub's `isOperational` flag. This clears the cache.

**Parcels**
- FR7. A customer can book a parcel from an operational hub. The server calculates the charge and generates the tracking id.
- FR8. Charge rule: `₹50 + ₹20 × weightKg`, multiplied by 1.5 for express, rounded to the nearest rupee.
- FR9. The booking form shows a live estimated charge using the same rule.
- FR10. A customer can list their own parcels, newest first, with the origin hub name and city.
- FR11. A customer can filter the list by status without a new API call.
- FR12. A customer can cancel their own parcel only while it is `booked`.
- FR13. An agent can list every parcel and move a parcel one step forward: `booked → in-transit → out-for-delivery → delivered`. The customer sees the new status in My Parcels.
- FR14. After a booking is saved, a `parcel-booked` event triggers a simulated 2-second SMS in the background. The API response does not wait for it.

**Frontend**
- FR15. Routes: `/` login, `/book` and `/my-parcels` (customer), `/agent` (agent or admin, loaded lazily). A logged-in user who opens another role's page is redirected to their own.
- FR16. Loading and error states are shown for every API call. A 401 logs the user out.

**Errors**
- FR17. All errors are JSON `{ success: false, message }` with no stack trace. Validation errors are 400, duplicate email is 409, bad ObjectId is 400, unknown route is 404.

## 4. Folder structure

```
backend/
  server.js            entry point: load .env, connect DB, start listening
  app.js               Express pipeline (logger → json → routers → 404 → error handler)
  config/db.js         MongoDB connection
  models/              Customer, Hub, Parcel (Mongoose schemas)
  controllers/         request handlers, one file per resource
  routes/              URL → middleware → controller wiring
  middleware/          requestLogger, authGuard, authorize, validateParcel, notFound, errorHandler
  utils/               charge.js (charge rule), cache.js (node-cache instance)
  events/              parcelEvents.js (shared EventEmitter)
  listeners/           notificationListener.js (background SMS simulation)
  seed.js              seeds 3 hubs and the agent account
frontend/
  src/
    api/client.js      one fetch helper used by every page
    context/           AuthContext
    components/        NavBar, ParcelCard, ProtectedRoute
    pages/             LoginPage, BookParcelPage, MyParcelsPage, AgentPanel
    utils/charge.js    charge rule for the live estimate
```

## 5. Security notes (OWASP Top 10)

| Risk | What is done |
| :--- | :--- |
| Broken access control | `authGuard` + `authorize` on every protected route; cancel checks ownership (403); role cannot be set at registration |
| Cryptographic failures | bcrypt hashing; password field is `select: false`; JWT secret comes from `.env` |
| Injection | Login and register accept only string values (blocks `{ "$gt": "" }` style NoSQL injection); Mongoose casts and validates every field; React escapes all output |
| Insecure design | Charge and tracking id are computed on the server; status can only move forward; status changes are atomic, so simultaneous updates cannot overwrite each other (409) |
| Security misconfiguration | CORS limited to the frontend origin; JSON body limited to 10 kb; no stack traces in responses |
| Identification and authentication failures | Same message for wrong email and wrong password; tokens expire in 1 hour; minimum password length 8 |
| Logging and monitoring | `requestLogger` records method, path, status and time for every request |

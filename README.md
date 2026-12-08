# SwiftParcel: Courier Booking & Tracking System

ITUE301 Advanced Web Development Frameworks, Open-Book Practical Examination, **Set A**.

Customers book and track parcels, delivery agents move parcels through their statuses, and frequently read data (the hub list) is served from a cache without blocking the API.

**Stack:** React (Vite) + React Router · Express.js · MongoDB with Mongoose · jsonwebtoken · bcrypt · node-cache · Node.js EventEmitter

Requirements, the RBAC matrix and security notes are in [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Folder structure

```
backend/     Express API  (models, controllers, routes, middleware, events, listeners, utils)
frontend/    React app    (pages, components, context, api, utils)
docs/        Requirements and design notes
```

## How to run

Follow the steps in order. The commands are the same on Windows, macOS and Linux unless two versions are shown.

### 1. What you need installed

| Tool | Version | Check with |
| :--- | :--- | :--- |
| Node.js | 20.19 or newer (22 LTS recommended) | `node -v` |
| npm | comes with Node.js | `npm -v` |
| MongoDB Community Server | 6 or newer, running locally | see step 2 |
| Git | any | `git --version` |

### 2. Start MongoDB

The app expects MongoDB at `mongodb://127.0.0.1:27017`.

- **Windows:** the installer registers a service called "MongoDB" that starts automatically. If it is stopped, open Services and start it, or run `net start MongoDB` in an administrator terminal.
- **macOS (Homebrew):** `brew services start mongodb-community`
- **Linux:** `sudo systemctl start mongod`

You do not create the database or any collections by hand. The `swiftparcel` database is created automatically in step 4.

Using MongoDB Atlas instead: create a free cluster, allow your IP address, and paste its connection string as `MONGO_URI` in step 3 (end it with `/swiftparcel`).

### 3. Get the code and configure the backend

```
git clone https://github.com/artemis-rv/itue301-exam-24dce069-C-batch.git
cd itue301-exam-24dce069-C-batch/backend
npm install
```

Create the backend `.env` file from the example:

```
copy .env.example .env        (Windows)
cp .env.example .env          (macOS / Linux)
```

Open `backend/.env` in an editor and set two values. Leave the others as they are.

| Variable | What to put |
| :--- | :--- |
| `JWT_SECRET` | Any long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `AGENT_PASSWORD` | The password you want for the agent login |
| `PORT` | Leave as `5000` |
| `MONGO_URI` | Leave as `mongodb://127.0.0.1:27017/swiftparcel` (or your Atlas string) |
| `CLIENT_ORIGIN` | Leave as `http://localhost:5173` |
| `AGENT_EMAIL` | Leave as `agent@swiftparcel.test` (this is the agent's login email) |

### 4. Seed the database (run once)

Still inside `backend/`:

```
npm run seed
```

Expected output:

```
MongoDB connected
Seeded 3 hubs
Agent account ready: agent@swiftparcel.test
```

This creates 3 hubs (one of them not operational) and the agent account. It is safe to run again; it updates the same records.

### 5. Start the backend

Still inside `backend/`:

```
npm start
```

Expected output:

```
MongoDB connected
SwiftParcel API running on http://localhost:5000
```

Leave this terminal open. To check the API, open `http://localhost:5000/api/v1/hubs` in a browser; it shows the 3 hubs as JSON.

### 6. Start the frontend

Open a **second terminal** in the project folder:

```
cd frontend
npm install
```

```
copy .env.example .env        (Windows)
cp .env.example .env          (macOS / Linux)
```

```
npm run dev
```

The frontend `.env` needs no editing; it already points to `http://localhost:5000/api/v1`. Open **http://localhost:5173** in a browser.

### 7. Try it

1. **Customer:** click "Create an account", register with any email and a password of at least 8 characters, then log in. Book a parcel on **Book Parcel** and see it on **My Parcels**.
2. **Agent:** log out, then log in with `agent@swiftparcel.test` and the `AGENT_PASSWORD` you set in step 3. The **Agent Panel** lists every parcel with a button to move it to the next status, and the hubs with an open/close button.

The register endpoint always creates a `customer`. Only the seed script can create the agent, because it writes `role: 'agent'` directly to MongoDB.

### If something goes wrong

| What you see | Cause and fix |
| :--- | :--- |
| `MONGO_URI and JWT_SECRET must be set in .env` | `backend/.env` is missing. Do the copy command in step 3. |
| `Could not connect to MongoDB` or `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Do step 2. |
| `Could not start the API on port 5000: listen EADDRINUSE` | Another program uses port 5000. Change `PORT` in `backend/.env` to, say, `5001`, change the port in `frontend/.env` to match, and restart both. |
| Vite says "Port 5173 is in use" and picks 5174 | Either close the other program, or set `CLIENT_ORIGIN=http://localhost:5174` in `backend/.env` and restart the backend. Otherwise the browser blocks the requests (CORS). |
| The origin hub list on Book Parcel is empty | The seed was not run. Do step 4. |
| Agent login says "Invalid email or password" | `AGENT_PASSWORD` was changed after seeding. Run `npm run seed` again. |
| Login page shows a network error | The backend is not running, or `frontend/.env` is missing. Do steps 5 and 6. Restart `npm run dev` after creating or editing `frontend/.env`. |
| You are logged out after an hour | Expected. The token lasts 1 hour; log in again. |
| `npm install` fails with an "Unsupported engine" warning or a syntax error | Node.js is too old. Install version 20.19 or newer. |

**Roles and screens.** A customer gets Book Parcel and My Parcels. An agent gets the Agent Panel, which lists every parcel with a button to move it to its next status, and the hubs with an open/close button. The admin role uses the same Agent Panel. Opening a page that belongs to another role redirects you to your own (a customer opening `/agent` lands on `/my-parcels`).

**Session.** After login the JWT is kept in `localStorage`, so the session survives a refresh, a new tab and a browser restart. It ends on logout or when the 1-hour token expires; an expired token is discarded on page load, and any 401 from the API logs the user out.

## API endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| POST | `/api/v1/auth/register` | Public | Register a customer (bcrypt hash, role always `customer`) |
| POST | `/api/v1/auth/login` | Public | Verify password, issue JWT with `id` and `role` (1 h) |
| GET | `/api/v1/hubs` | Public | List hubs (cached 60 s, `X-Cache` header) |
| PATCH | `/api/v1/hubs/:id` | Agent, Admin | Toggle `isOperational`, clears the cache |
| POST | `/api/v1/parcels` | Customer | Book a parcel |
| GET | `/api/v1/parcels/my` | Customer | List the logged-in customer's parcels |
| GET | `/api/v1/parcels` | Agent, Admin | List every parcel, newest first (used by the Agent Panel) |
| PATCH | `/api/v1/parcels/:id/cancel` | Owner only | Cancel own parcel while it is `booked` |
| PATCH | `/api/v1/parcels/:id/status` | Agent, Admin | Move parcel to the next status, body `{ "status": "in-transit" }` |

Status changes and cancels are written with a conditional `findOneAndUpdate` that matches the parcel's current status, so two simultaneous updates cannot overwrite each other: one succeeds and the other gets `409`.

Middleware order in `app.js`: `requestLogger` → `cors` → `express.json()` → routers → 404 handler → error handler.

Example request bodies:

```json
POST /api/v1/auth/register   { "name": "Riya Shah", "email": "riya@example.com", "password": "at-least-8-chars", "phone": "9876543210" }
POST /api/v1/auth/login      { "email": "riya@example.com", "password": "at-least-8-chars" }
POST /api/v1/parcels         { "originHubId": "<hub _id>", "destinationCity": "Surat", "weightKg": 2, "serviceType": "express" }
```

## Task 3: Richardson Maturity Model

The API reaches **Level 2**. Each resource has its own URI (`/hubs`, `/parcels/:id`), and the HTTP verbs and status codes carry the meaning (GET reads, POST creates with 201, PATCH updates, errors use 400/401/403/404/409).
It is not Level 3 because responses do not include hypermedia links (HATEOAS) that tell the client which actions are possible next.

## Task 2: Bundle size before and after lazy loading

Measured with `npm run build` (Vite 8.4.1).

| Build | Main JS bundle | Gzip | Separate AgentPanel chunk |
| :--- | :--- | :--- | :--- |
| Before lazy loading (static `import AgentPanel`) | `index-DGGZM61q.js` 270.90 kB | 85.57 kB | none |
| After `React.lazy` + `Suspense` | `index-DlO1a2Mg.js` 269.80 kB | 85.71 kB | `AgentPanel-CQxMMCNy.js` 3.04 kB (gzip 1.16 kB) |

Build output after lazy loading:

```
dist/index.html                       0.39 kB │ gzip:  0.26 kB
dist/assets/index-C4mf06ze.css        5.23 kB │ gzip:  1.67 kB
dist/assets/AgentPanel-CQxMMCNy.js    3.04 kB │ gzip:  1.16 kB
dist/assets/index-DlO1a2Mg.js       269.80 kB │ gzip: 85.71 kB
```

**Analysis.** Lazy loading moved AgentPanel (3.04 kB) into its own chunk, which the browser downloads only when `/agent` is opened, so customers never download agent code. The main bundle shrank by 1.10 kB (270.90 → 269.80 kB). The saving is smaller than the chunk itself because Vite adds a little loader code to the main bundle to fetch chunks on demand, and the gzip size is practically unchanged (+0.14 kB). The gain is small because the panel is small next to React and React Router; it grows as more agent-only code is added.

## Task 5(b): Cache response times for GET /api/v1/hubs

Client-side response times on a local MongoDB. A MISS was forced before each pair by calling `PATCH /hubs/:id`, which deletes the cache key.

| Request | X-Cache | Time 1 | Time 2 | Time 3 | Average |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Served from MongoDB | MISS | 2.82 ms | 2.65 ms | 2.37 ms | **2.61 ms** |
| Served from node-cache | HIT | 1.24 ms | 1.12 ms | 0.93 ms | **1.10 ms** |

**Interpretation.** A HIT is about 2.4 times faster than a MISS because the response comes straight from memory and skips the round trip to MongoDB; the gap will be larger with a remote database such as Atlas, where every MISS also pays network latency.

## Task 5(c): Event-driven background work

`POST /parcels` saves the parcel, sends the 201 response, then emits `parcel-booked`. The listener in `listeners/notificationListener.js` simulates a 2-second SMS. Server console:

```
[NOTIFY] start 2026-12-08T08:08:10.926Z SP1796717290924643 -> demo.customer@example.test
[POST] [/api/v1/parcels] [201] [6.7 ms]
[NOTIFY] done  2026-12-08T08:08:12.930Z SP1796717290924643 SMS sent (parcel to Surat)
```

The request finished in 6.7 ms. `[NOTIFY] done` appears 2 seconds later, after the `requestLogger` line, so the customer did not wait for the notification.

## Task 5(d): Scaling analysis (3 instances behind a load balancer)

- **node-cache** lives inside one process. With 3 instances there are 3 separate caches: a `PATCH /hubs/:id` handled by instance A deletes only A's key, so B and C keep serving the old hub list for up to 60 seconds, and a client can see HIT and MISS flip depending on which instance answers. Replace it with a shared cache such as **Redis**, so all instances read and invalidate the same key.
- **The in-process EventEmitter** keeps events only in the memory of the instance that emitted them. If that instance crashes or restarts during the 2-second job, the notification is lost, and the work cannot be shared with or retried by another instance. Replace it with a **message queue** (for example BullMQ on Redis, or RabbitMQ) and a separate worker that consumes the jobs.
- **Stateless service design:** an instance should keep no data in its own memory that other instances need. Authentication already follows this, because the JWT is verified with a shared secret and no server-side session exists. Moving the cache and the events to shared external services makes every instance interchangeable, so the load balancer can send any request to any instance.

## Task 4: Database errors mapped to JSON

| Case | Raw error | Response |
| :--- | :--- | :--- |
| `weightKg: 50` | Mongoose `ValidationError` | `400 { "success": false, "message": "Validation failed", "errors": ["Weight cannot be more than 30 kg"] }` |
| Email already registered | Duplicate key, code `11000` | `409 { "success": false, "message": "This email is already registered" }` |
| `/parcels/abc/cancel` | `CastError` | `400 { "success": false, "message": "Invalid _id: abc" }` |

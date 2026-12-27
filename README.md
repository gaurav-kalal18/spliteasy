# SplitEasy

A full-stack expense splitter. Make a group, add what each person paid, and SplitEasy shows each person's share, who is owed money, and **exactly who should pay whom** to square everything up.

Built during the CodGen MERN virtual internship: a React frontend, an Express API and a MongoDB database, with login, private groups and a settle-up feature.
## Live links

- **Live app:** [https://spliteasy-tau-two.vercel.app](https://spliteasy-tau-two.vercel.app)
- **Backend health check:** [https://spliteasy-gguc.onrender.com/api/health](https://spliteasy-gguc.onrender.com/api/health)

> **The first load can take about a minute.** The backend runs on Render's free plan, which puts the server to sleep when nobody has used it for a while. The first request after a break wakes it up. If the page seems stuck on "Loading", give it a minute and it will come to life. After that it is fast.

## Screenshots

| Group page: balances and settle-up | Your groups |
| --- | --- |
| ![Group page](docs/screenshots/group-desktop.png) | ![Groups list](docs/screenshots/groups.png) |

| On a phone | Login |
| --- | --- |
| ![Group page on a phone](docs/screenshots/group-mobile.png) | ![Login](docs/screenshots/login.png) |

## What it does

- **Accounts:** register and log in. Passwords are hashed with bcrypt and a login lasts 7 days (JWT).
- **Private groups:** every group belongs to the user who made it. Another user cannot see it, and guessing its id gets a 404.
- **Expenses:** add what someone paid, delete it, and the numbers update straight away.
- **Totals and balances:** total spent, each person's equal share, and who is owed or owes money.
- **Settle up:** a short list of payments, like "Karan pays Aman 400", or "All settled" when nobody owes anything.
- **Works on a phone**, with loading and error states everywhere, and logged-out visitors are always sent to the login screen.

## How settle-up works

1. Each member's **balance** is what they paid minus their equal share. Positive means they are owed money, negative means they owe money.
2. The person who owes the most pays the person who is owed the most, the smaller of the two amounts.
3. Update both balances and repeat until everyone is at zero. That is at most (members − 1) payments.

Example: Aman paid 900, Riya paid 300, Karan paid 0. The total is 1200, so each share is 400. Aman is owed 500, Riya owes 100, Karan owes 400, which gives **Karan pays Aman 400** and **Riya pays Aman 100**.

The maths lives in [`server/src/settlements.js`](server/src/settlements.js) as pure functions (`calculateBalances` and `calculateSettlements`) with no database or Express code in them. Amounts are counted in paise (whole numbers) inside, so rounding can never create a fake payment. If a total does not divide evenly, such as 100 between 3 people, the leftover paise are handed out so the shares add up exactly.

## Tech

React 18, Vite, React Router, Node.js, Express 5, MongoDB Atlas, Mongoose, bcryptjs, jsonwebtoken. Deployed on Vercel (frontend) and Render (backend).

## Folders

```
client/   React app (Vite)
server/   Express API
  src/models/        User, Group, Expense
  src/routes/        auth, groups, expenses
  src/middleware/    login check, group ownership check
  src/settlements.js the settle-up maths
  test/              unit tests and API tests
docs/     screenshots
```

## Run it on your own computer

You need Node.js 18 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (create a database user, allow your IP under Network Access, and copy the connection string).

### 1. Server

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Open `server/.env` and fill in:

| Variable | What to put |
| --- | --- |
| `MONGO_URI` | Your Atlas connection string, with your password and `/spliteasy` as the database name |
| `JWT_SECRET` | A long random value. Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_URL` | `http://localhost:5173` (the address of the React app) |
| `PORT` | `5000` |

```bash
npm run dev
```

You should see `Connected to MongoDB`. Check http://localhost:5000/api/health.

### 2. Client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. To point the client at a different API, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

## API

Send the token on every protected request: `Authorization: Bearer <token>`.

| Method and path | What it does | Login needed |
| --- | --- | --- |
| `GET /api/health` | Is the server awake? | No |
| `POST /api/auth/register` | Create an account. Body: `{ name, email, password }`. Returns `{ token, user }` | No |
| `POST /api/auth/login` | Body: `{ email, password }`. Returns `{ token, user }` | No |
| `GET /api/auth/me` | The logged-in user | Yes |
| `GET /api/groups` | Only your groups | Yes |
| `POST /api/groups` | Create a group. Body: `{ name, members }` (2 to 6 names) | Yes |
| `GET /api/groups/:id` | One group | Yes |
| `DELETE /api/groups/:id` | Delete a group and its expenses | Yes |
| `GET /api/groups/:id/expenses` | A group's expenses, newest first | Yes |
| `POST /api/groups/:id/expenses` | Add an expense. Body: `{ description, amount, paidBy }`. `paidBy` must be a member | Yes |
| `PUT /api/groups/:id/expenses/:expenseId` | Edit an expense (send any of `description`, `amount`, `paidBy`, `date`) | Yes |
| `DELETE /api/groups/:id/expenses/:expenseId` | Delete an expense | Yes |
| `GET /api/groups/:id/settlements` | `{ total, share, balances, payments }` | Yes |

Status codes: `200` and `201` for success, `400` for bad input (with a clear `{ "error": "..." }`), `401` for a missing or wrong token or password, `404` when something does not exist **or belongs to someone else**.

An importable Postman collection is in [`server/SplitEasy.postman_collection.json`](server/SplitEasy.postman_collection.json). Run it top to bottom: it registers two accounts, calls every route, and checks the status code written in each request's name.

## Tests

```bash
cd server
npm run test:unit   # settle-up maths only, no database needed
npm test            # unit tests plus the API tests (needs MONGO_URI in .env)
```

The tests cover the four settle-up cases from the brief (three people, four people, already even, no expenses), rounding, the rule that applying the payments brings every balance to zero, registration and login, `401` on every protected route, one user being unable to reach another's group, validation, and CORS. The API tests use a separate `spliteasy_test` database, so your real data is never touched.

## Deploying

Do these in order.

**1. Database (Atlas).** Under Network Access, allow access from anywhere (`0.0.0.0/0`), because Render's address changes.

**2. Backend (Render).** New → Web Service → pick this repo, then:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Environment variables | `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (add the real value in step 4) |

Open `https://<your-service>.onrender.com/api/health`. It should answer `{"status":"ok","database":"connected"}`.

**3. Frontend (Vercel).** Add New → Project → pick this repo, then set Root Directory to `client` and add the environment variable `VITE_API_URL` = your Render URL (no trailing slash). `client/vercel.json` makes page refreshes work. `VITE_API_URL` is read when the app is built, so **redeploy after changing it**.

**4. Connect them.** Put your Vercel URL into `CLIENT_URL` on Render (exactly the same, no trailing slash) and let Render redeploy. The API only accepts browser requests from `CLIENT_URL`.

## Security notes

- Passwords are stored only as bcrypt hashes and are never sent back in any response.
- Every group and expense route checks the token **and** that the group belongs to the logged-in user. Someone else's group looks exactly like a group that does not exist.
- The API only accepts browser requests from `CLIENT_URL` (CORS).
- Secrets live in `.env` files that are never committed. `server/.env.example` and `client/.env.example` hold fake values.
- The login token is kept in the browser's local storage. That is fine for a learning project, though a production app would usually use an httpOnly cookie.

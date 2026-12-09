# SplitEasy
**Live demo:** https://spliteasy-tau-two.vercel.app

Add your friends, log shared expenses, and see who owes whom. Your data is saved in MongoDB, so it is still there after a refresh.

Built for the CodGen MERN internship.

- **Week 1:** React frontend (data in the browser)
- **Week 2:** Express API + MongoDB Atlas, and the React app connected to it (this version)

**Live demo (Week 1 version):** https://spliteasy-tau-two.vercel.app

## Folders

```
client/   React (Vite) app
server/   Express API, Mongoose models, API tests, Postman collection
```

## What you need

- Node.js 18 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

## Run it

### 1. Database (once)

1. In Atlas, create a free cluster.
2. **Database Access:** add a database user with a password.
3. **Network Access:** add your current IP address.
4. **Database -> Connect -> Drivers:** copy the connection string.

### 2. Server

```bash
cd server
npm install
cp .env.example .env     # on Windows: copy .env.example .env
```

Open `server/.env` and paste your connection string into `MONGO_URI` (replace `<username>`, `<password>` and `<cluster>`; if the password has special characters, encode them, for example `@` becomes `%40`).

```bash
npm run dev
```

You should see `Connected to MongoDB` and `SplitEasy API running on http://localhost:5000`.

### 3. Client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The client talks to `http://localhost:5000` by default. To point it somewhere else, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

## API

| Method and path | What it does | Success |
| --- | --- | --- |
| `GET /api/people` | List all people | 200 |
| `POST /api/people` | Add a person. Body: `{ "name": "Aman" }`. Duplicates are rejected (ignoring capital letters) | 201 |
| `DELETE /api/people/:id` | Remove a person and every expense they paid | 200 |
| `GET /api/expenses` | List all expenses, newest first | 200 |
| `POST /api/expenses` | Add an expense. Body: `{ "description": "Dinner", "amount": 900, "paidBy": "Aman" }` (`date` is optional) | 201 |
| `PUT /api/expenses/:id` | Edit an expense. Send any of `description`, `amount`, `paidBy`, `date` | 200 |
| `DELETE /api/expenses/:id` | Delete an expense | 200 |

Errors come back as `{ "error": "message" }`:

- **400** for bad input: missing description, amount that is not above 0, unknown person (`paidBy` must be someone in the people list), duplicate name, malformed id, invalid JSON
- **404** when an id does not exist, or the URL is not a route

`paidBy` is the person's **name**, matching the example in the brief. Names are unique, so the name works as the link between a person and their expenses.

### Try it in Postman or Thunder Client

Import `server/SplitEasy.postman_collection.json`. It has every route plus the error cases, in order. Run the requests top to bottom (the collection saves ids for you in Postman).

Or with curl:

```bash
curl -X POST http://localhost:5000/api/people -H "Content-Type: application/json" -d '{"name":"Aman"}'
curl -X POST http://localhost:5000/api/expenses -H "Content-Type: application/json" -d '{"description":"Dinner","amount":900,"paidBy":"Aman"}'
curl http://localhost:5000/api/expenses
```

## Tests

```bash
cd server && npm test     # all 7 routes and the error cases (uses a separate "spliteasy_test" database)
cd client && npm test     # the balance maths, using the brief's example
```

The example: Aman paid 900, Riya 300, Karan 0. Total 1200, share 400. Aman is owed 500, Riya owes 100, Karan owes 400.

## Notes

- **Secrets:** `.env` is in `.gitignore` and is never committed. `.env.example` has fake values.
- **Removing a person** also deletes the expenses they paid (the app asks first).
- **Totals, shares and balances** are calculated in the browser from the people and expenses lists on every render. They are never stored.
- **Group title** ("Our trip") is stored in the browser only.
- **Server down?** The app shows a message with a "Try again" button instead of a blank page.

## Deploying (optional)

The client can go on Vercel or Netlify (root directory `client`, build command `npm run build`, output `dist`). It needs a deployed API to work: host `server/` on a Node host such as Render, set `MONGO_URI` there, allow that host in Atlas Network Access, and set `VITE_API_URL` on the client host to the API's public URL.

## Tech

React 18, Vite, Node.js, Express 5, MongoDB, Mongoose.

# SplitEasy
**Live demo:** https://spliteasy-tau-two.vercel.app

Add your friends, log shared expenses, and see who owes whom.

Built for Week 1 of the CodGen MERN internship. This week is frontend only: the data lives in the browser (it is saved in `localStorage`, so a refresh keeps it). The backend comes in Week 2.

## What it does

- Group box: add 2 to 6 people (names must be unique, people who paid for something can't be removed until that expense is deleted)
- Expense form: description, amount, and who paid
- Expense list with a delete button
- Totals: total spent and the equal share per person
- Balances: what each person paid, and whether they are owed money or owe money (paid minus equal share)
- Settle up: the short list of "X pays Y" payments that squares everyone
- Works on laptop and phone

## Check the numbers

Click **Try it with an example** on the first screen, or add this by hand:

| Person | Paid |
| ------ | ---- |
| Aman   | 900 (dinner) |
| Riya   | 300 (snacks) |
| Karan  | 0 |

Total 1200, share 400. Aman is owed 500, Riya owes 100, Karan owes 400.

The same check runs as a test:

```bash
npm test
```

## Run it locally

```bash
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

## Deploy

**Vercel:** import the GitHub repo. Vite is detected automatically. Click Deploy.

**Netlify:** import the GitHub repo. Build command `npm run build`, publish directory `dist`.

## How the code is organised

```
src/
  App.jsx              state (people, expenses) and the add/remove handlers
  calculations.js      all the money logic, no React in it
  calculations.test.js checks the brief's example
  constants.js         limits (2 to 6 people) and person colours
  components/          GroupBox, ExpenseForm, Summary, Balances, SettleUp, ExpenseList, Welcome, Avatar
```

Totals, shares and balances are calculated from the `expenses` array on every render. They are never stored separately.

## Tech

React 18, Vite. No other libraries.

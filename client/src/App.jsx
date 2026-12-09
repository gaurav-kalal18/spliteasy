import { useState, useEffect } from "react";
import GroupBox from "./components/GroupBox.jsx";
import ExpenseForm from "./components/ExpenseForm.jsx";
import Welcome from "./components/Welcome.jsx";
import Summary from "./components/Summary.jsx";
import Balances from "./components/Balances.jsx";
import SettleUp from "./components/SettleUp.jsx";
import ExpenseList from "./components/ExpenseList.jsx";
import { MAX_PEOPLE, MAX_NAME_LENGTH, PERSON_COLORS, GROUP_NAME_KEY } from "./constants.js";
import {
  fetchPeople,
  createPerson,
  removePerson as removePersonOnServer,
  fetchExpenses,
  createExpense,
  removeExpense as removeExpenseOnServer,
} from "./api.js";
import {
  getTotalSpent,
  getSharePerPerson,
  getBalances,
  getSettlements,
} from "./calculations.js";

const DEFAULT_GROUP_NAME = "Our trip";

// The group name is just a title, so it stays in the browser.
// People and expenses live in the database.
function loadGroupName() {
  try {
    return localStorage.getItem(GROUP_NAME_KEY) || DEFAULT_GROUP_NAME;
  } catch (error) {
    return DEFAULT_GROUP_NAME;
  }
}

// Colours are handed out by position, so no two people share one.
function addColors(people) {
  const coloured = [];
  for (let i = 0; i < people.length; i++) {
    coloured.push({
      id: people[i].id,
      name: people[i].name,
      color: PERSON_COLORS[i % PERSON_COLORS.length],
    });
  }
  return coloured;
}

export default function App() {
  const [groupName, setGroupName] = useState(loadGroupName);
  const [savedPeople, setSavedPeople] = useState([]);
  const [expenses, setExpenses] = useState([]);

  const [status, setStatus] = useState("loading"); // loading, ready or error
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const people = addColors(savedPeople);

  useEffect(() => {
    try {
      localStorage.setItem(GROUP_NAME_KEY, groupName);
    } catch (error) {
      // Storage can be blocked (private mode). The title just won't be remembered.
    }
  }, [groupName]);

  // First load. Shows the loading screen, or the error screen if the server is down.
  async function loadData() {
    setStatus("loading");
    try {
      const [loadedPeople, loadedExpenses] = await Promise.all([fetchPeople(), fetchExpenses()]);
      setSavedPeople(loadedPeople);
      setExpenses(loadedExpenses);
      setStatus("ready");
    } catch (error) {
      setLoadError(error.message);
      setStatus("error");
    }
  }

  // Re-reads everything from the server without a loading screen.
  async function syncFromServer() {
    try {
      const [loadedPeople, loadedExpenses] = await Promise.all([fetchPeople(), fetchExpenses()]);
      setSavedPeople(loadedPeople);
      setExpenses(loadedExpenses);
    } catch (error) {
      setActionError(error.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Everything below is calculated from the arrays on every render.
  const total = getTotalSpent(expenses);
  const share = getSharePerPerson(total, people.length);
  const balanceRows = getBalances(people, expenses);
  const payments = getSettlements(balanceRows);

  // The add and remove handlers return an error message, or null when it worked.
  async function addPerson(rawName) {
    const name = rawName.trim().replace(/\s+/g, " ");

    if (name === "") {
      return "Type a name first.";
    }
    if (name.length > MAX_NAME_LENGTH) {
      return "Keep names under " + MAX_NAME_LENGTH + " characters.";
    }
    if (people.length >= MAX_PEOPLE) {
      return "You can add up to " + MAX_PEOPLE + " people.";
    }

    try {
      const saved = await createPerson(name);
      setSavedPeople((current) => [...current, saved]);
      return null;
    } catch (error) {
      return error.message;
    }
  }

  async function removePerson(personId) {
    let person = null;
    let expenseCount = 0;
    for (const candidate of people) {
      if (candidate.id === personId) {
        person = candidate;
      }
    }
    if (!person) {
      return null;
    }
    for (const expense of expenses) {
      if (expense.paidBy === person.name) {
        expenseCount++;
      }
    }

    if (expenseCount > 0) {
      const question =
        person.name +
        " paid for " +
        expenseCount +
        (expenseCount === 1 ? " expense" : " expenses") +
        ". Removing them deletes those too. Continue?";
      if (!window.confirm(question)) {
        return null;
      }
    }

    try {
      await removePersonOnServer(personId);
      setSavedPeople((current) => current.filter((p) => p.id !== personId));
      setExpenses((current) => current.filter((e) => e.paidBy !== person.name));
      return null;
    } catch (error) {
      return error.message;
    }
  }

  async function addExpense(details) {
    try {
      const saved = await createExpense(details);
      setExpenses((current) => [saved, ...current]);
      return null;
    } catch (error) {
      return error.message;
    }
  }

  async function deleteExpense(expenseId) {
    setActionError("");
    try {
      await removeExpenseOnServer(expenseId);
      setExpenses((current) => current.filter((e) => e.id !== expenseId));
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function loadExample() {
    setActionError("");
    setBusy(true);
    try {
      const aman = await createPerson("Aman");
      const riya = await createPerson("Riya");
      const karan = await createPerson("Karan");
      const dinner = await createExpense({ description: "Dinner", amount: 900, paidBy: "Aman" });
      const snacks = await createExpense({ description: "Snacks", amount: 300, paidBy: "Riya" });

      setGroupName("Weekend trip");
      setSavedPeople([aman, riya, karan]);
      setExpenses([snacks, dinner]);
    } catch (error) {
      setActionError(error.message);
      await syncFromServer();
    }
    setBusy(false);
  }

  async function startOver() {
    if (!window.confirm("Delete all people and expenses?")) {
      return;
    }

    setActionError("");
    setBusy(true);
    try {
      // Removing a person also removes their expenses on the server.
      for (const person of savedPeople) {
        await removePersonOnServer(person.id);
      }
      setSavedPeople([]);
      setExpenses([]);
      setGroupName(DEFAULT_GROUP_NAME);
    } catch (error) {
      setActionError(error.message);
      await syncFromServer();
    }
    setBusy(false);
  }

  const isEmpty = people.length === 0 && expenses.length === 0;

  return (
    <div className="page">
      <header className="top">
        <p className="brand">
          <span className="brand-mark" aria-hidden="true" />
          SplitEasy
        </p>
        <label className="visually-hidden" htmlFor="group-name">
          Group name
        </label>
        <input
          id="group-name"
          className="group-name"
          type="text"
          value={groupName}
          onChange={(event) => setGroupName(event.target.value)}
          maxLength={40}
          placeholder="Name your group"
        />
      </header>

      {actionError && (
        <div className="banner" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="banner-close"
            onClick={() => setActionError("")}
            aria-label="Dismiss message"
          >
            &times;
          </button>
        </div>
      )}

      {status === "loading" && (
        <section className="card state-card" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Loading your group...</p>
        </section>
      )}

      {status === "error" && (
        <section className="card state-card" role="alert">
          <h2>Can't reach the server</h2>
          <p>{loadError}</p>
          <button type="button" className="button button-primary" onClick={loadData}>
            Try again
          </button>
        </section>
      )}

      {status === "ready" && (
        <>
          <main className="layout">
            <div className="column">
              <GroupBox people={people} onAddPerson={addPerson} onRemovePerson={removePerson} />
              <ExpenseForm people={people} onAddExpense={addExpense} />
            </div>

            <div className="column">
              {isEmpty ? (
                <Welcome onLoadExample={loadExample} busy={busy} />
              ) : (
                <>
                  <Summary total={total} share={share} peopleCount={people.length} />
                  {people.length > 0 && <Balances rows={balanceRows} />}
                  {expenses.length > 0 && people.length > 1 && <SettleUp payments={payments} />}
                  <ExpenseList expenses={expenses} people={people} onDeleteExpense={deleteExpense} />
                </>
              )}
            </div>
          </main>

          <footer className="foot">
            <p>Saved to your database, so it is still here after a refresh.</p>
            {!isEmpty && (
              <button type="button" className="text-button" onClick={startOver} disabled={busy}>
                Start over
              </button>
            )}
          </footer>
        </>
      )}
    </div>
  );
}

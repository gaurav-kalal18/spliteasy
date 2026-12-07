import { useState, useEffect } from "react";
import GroupBox from "./components/GroupBox.jsx";
import ExpenseForm from "./components/ExpenseForm.jsx";
import Welcome from "./components/Welcome.jsx";
import Summary from "./components/Summary.jsx";
import Balances from "./components/Balances.jsx";
import SettleUp from "./components/SettleUp.jsx";
import ExpenseList from "./components/ExpenseList.jsx";
import { MAX_PEOPLE, MAX_NAME_LENGTH, PERSON_COLORS, STORAGE_KEY } from "./constants.js";
import {
  getTotalSpent,
  getSharePerPerson,
  getBalances,
  getSettlements,
  makeId,
} from "./calculations.js";

// Data lives in the browser this week. Week 2 moves it to a backend.
function loadSavedGroup() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.people) || !Array.isArray(saved.expenses)) {
      return null;
    }
    return saved;
  } catch (error) {
    return null;
  }
}

const savedGroup = loadSavedGroup();

function pickColor(people) {
  for (const color of PERSON_COLORS) {
    let alreadyUsed = false;
    for (const person of people) {
      if (person.color === color) {
        alreadyUsed = true;
      }
    }
    if (!alreadyUsed) {
      return color;
    }
  }
  return PERSON_COLORS[0];
}

export default function App() {
  const [groupName, setGroupName] = useState(savedGroup ? savedGroup.groupName : "Our trip");
  const [people, setPeople] = useState(savedGroup ? savedGroup.people : []);
  const [expenses, setExpenses] = useState(savedGroup ? savedGroup.expenses : []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ groupName, people, expenses }));
    } catch (error) {
      // Storage can be blocked (private mode). The app still works without it.
    }
  }, [groupName, people, expenses]);

  // Everything below is calculated from the arrays on every render.
  const total = getTotalSpent(expenses);
  const share = getSharePerPerson(total, people.length);
  const balanceRows = getBalances(people, expenses);
  const payments = getSettlements(balanceRows);

  // Each handler returns an error message, or null when it worked.
  function addPerson(rawName) {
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
    for (const person of people) {
      if (person.name.toLowerCase() === name.toLowerCase()) {
        return name + " is already in the group.";
      }
    }

    const newPerson = { id: makeId(), name: name, color: pickColor(people) };
    setPeople([...people, newPerson]);
    return null;
  }

  function removePerson(personId) {
    for (const expense of expenses) {
      if (expense.paidBy === personId) {
        return "They paid for an expense. Delete that expense first, then remove them.";
      }
    }
    setPeople(people.filter((person) => person.id !== personId));
    return null;
  }

  function addExpense(details) {
    const newExpense = {
      id: makeId(),
      description: details.description,
      amount: details.amount,
      paidBy: details.paidBy,
    };
    setExpenses([...expenses, newExpense]);
  }

  function deleteExpense(expenseId) {
    setExpenses(expenses.filter((expense) => expense.id !== expenseId));
  }

  function loadExample() {
    const aman = { id: makeId(), name: "Aman", color: PERSON_COLORS[0] };
    const riya = { id: makeId(), name: "Riya", color: PERSON_COLORS[1] };
    const karan = { id: makeId(), name: "Karan", color: PERSON_COLORS[2] };

    setGroupName("Weekend trip");
    setPeople([aman, riya, karan]);
    setExpenses([
      { id: makeId(), description: "Dinner", amount: 900, paidBy: aman.id },
      { id: makeId(), description: "Snacks", amount: 300, paidBy: riya.id },
    ]);
  }

  function startOver() {
    if (window.confirm("Clear all people and expenses?")) {
      setGroupName("Our trip");
      setPeople([]);
      setExpenses([]);
    }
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

      <main className="layout">
        <div className="column">
          <GroupBox people={people} onAddPerson={addPerson} onRemovePerson={removePerson} />
          <ExpenseForm people={people} onAddExpense={addExpense} />
        </div>

        <div className="column">
          {isEmpty ? (
            <Welcome onLoadExample={loadExample} />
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
        <p>Your data stays in this browser for now.</p>
        {!isEmpty && (
          <button type="button" className="text-button" onClick={startOver}>
            Start over
          </button>
        )}
      </footer>
    </div>
  );
}

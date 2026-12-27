import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AppHeader from "../components/AppHeader.jsx";
import Avatar from "../components/Avatar.jsx";
import Loading from "../components/Loading.jsx";
import ExpenseForm from "../components/ExpenseForm.jsx";
import Summary from "../components/Summary.jsx";
import Balances from "../components/Balances.jsx";
import SettleUp from "../components/SettleUp.jsx";
import ExpenseList from "../components/ExpenseList.jsx";
import { colorForMember } from "../format.js";
import {
  fetchGroup,
  fetchExpenses,
  fetchSettlements,
  createExpense,
  removeExpense,
} from "../api.js";

export default function GroupPage() {
  const { groupId } = useParams();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [settlement, setSettlement] = useState(null); // { total, share, balances, payments }
  const [status, setStatus] = useState("loading"); // loading, ready or error
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  async function loadEverything() {
    setStatus("loading");
    try {
      const [loadedGroup, loadedExpenses, loadedSettlement] = await Promise.all([
        fetchGroup(groupId),
        fetchExpenses(groupId),
        fetchSettlements(groupId),
      ]);
      setGroup(loadedGroup);
      setExpenses(loadedExpenses);
      setSettlement(loadedSettlement);
      setStatus("ready");
    } catch (error) {
      setLoadError(error.message);
      setStatus("error");
    }
  }

  useEffect(() => {
    loadEverything();
  }, [groupId]);

  // After an expense is added or deleted, the server recalculates the totals.
  async function refreshNumbers() {
    const [loadedExpenses, loadedSettlement] = await Promise.all([
      fetchExpenses(groupId),
      fetchSettlements(groupId),
    ]);
    setExpenses(loadedExpenses);
    setSettlement(loadedSettlement);
  }

  // Returns an error message, or null when it worked.
  async function addExpense(details) {
    try {
      await createExpense(groupId, details);
      await refreshNumbers();
      return null;
    } catch (error) {
      return error.message;
    }
  }

  async function deleteExpense(expenseId) {
    setActionError("");
    try {
      await removeExpense(groupId, expenseId);
      await refreshNumbers();
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <div className="page">
      <AppHeader />

      <Link to="/" className="back-link">
        &larr; All groups
      </Link>

      {status === "loading" && <Loading message="Loading your group..." />}

      {status === "error" && (
        <section className="card state-card" role="alert">
          <h2>Couldn't open this group</h2>
          <p>{loadError}</p>
          <div className="state-actions">
            <button type="button" className="button button-primary" onClick={loadEverything}>
              Try again
            </button>
            <Link to="/" className="button">
              Back to groups
            </Link>
          </div>
        </section>
      )}

      {status === "ready" && (
        <>
          <h1 className="page-title">{group.name}</h1>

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

          <main className="layout">
            <div className="column">
              <section className="card" aria-labelledby="members-heading">
                <div className="card-head">
                  <h2 id="members-heading">Who's in</h2>
                  <span className="count">{group.members.length} people</span>
                </div>
                <ul className="chip-list chip-list-flush">
                  {group.members.map((member) => (
                    <li key={member} className="chip chip-plain">
                      <Avatar name={member} color={colorForMember(group.members, member)} size="small" />
                      <span className="chip-name">{member}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <ExpenseForm members={group.members} onAddExpense={addExpense} />
            </div>

            <div className="column">
              <Summary
                total={settlement.total}
                share={settlement.share}
                peopleCount={group.members.length}
              />
              <Balances rows={settlement.balances} members={group.members} />
              <SettleUp
                payments={settlement.payments}
                members={group.members}
                hasExpenses={expenses.length > 0}
              />
              <ExpenseList
                expenses={expenses}
                members={group.members}
                onDeleteExpense={deleteExpense}
              />
            </div>
          </main>
        </>
      )}
    </div>
  );
}

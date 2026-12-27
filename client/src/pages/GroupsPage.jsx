import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppHeader from "../components/AppHeader.jsx";
import Avatar from "../components/Avatar.jsx";
import Loading from "../components/Loading.jsx";
import MembersInput from "../components/MembersInput.jsx";
import { colorForMember } from "../format.js";
import { MIN_MEMBERS } from "../constants.js";
import { fetchGroups, createGroup, removeGroup, createExpense } from "../api.js";

export default function GroupsPage() {
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, ready or error
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState([]);
  const [formError, setFormError] = useState("");

  async function loadGroups() {
    setStatus("loading");
    try {
      setGroups(await fetchGroups());
      setStatus("ready");
    } catch (error) {
      setLoadError(error.message);
      setStatus("error");
    }
  }

  useEffect(() => {
    loadGroups();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setFormError("");

    if (groupName.trim() === "") {
      setFormError("Give the group a name, like Goa trip.");
      return;
    }
    if (members.length < MIN_MEMBERS) {
      setFormError("Add at least " + MIN_MEMBERS + " people.");
      return;
    }

    setBusy(true);
    try {
      const group = await createGroup(groupName.trim(), members);
      navigate("/groups/" + group.id);
    } catch (error) {
      setFormError(error.message);
      setBusy(false);
    }
  }

  async function handleDelete(group) {
    if (!window.confirm("Delete " + group.name + " and all of its expenses?")) {
      return;
    }

    setActionError("");
    try {
      await removeGroup(group.id);
      setGroups((current) => current.filter((g) => g.id !== group.id));
    } catch (error) {
      setActionError(error.message);
    }
  }

  // The example from the project brief, so you can see settle-up working in one click.
  async function handleExample() {
    setActionError("");
    setBusy(true);
    try {
      const group = await createGroup("Weekend trip", ["Aman", "Riya", "Karan"]);
      await createExpense(group.id, { description: "Dinner", amount: 900, paidBy: "Aman" });
      await createExpense(group.id, { description: "Snacks", amount: 300, paidBy: "Riya" });
      navigate("/groups/" + group.id);
    } catch (error) {
      setActionError(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <AppHeader />
      <h1 className="page-title">Your groups</h1>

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
          <section className="card" aria-labelledby="new-group-heading">
            <h2 id="new-group-heading">New group</h2>

            <form onSubmit={handleCreate} className="form-fields">
              <div className="field">
                <label htmlFor="group-name">Group name</label>
                <input
                  id="group-name"
                  type="text"
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  placeholder="Goa trip, Flat 4B, Friday dinner"
                  maxLength={40}
                  autoComplete="off"
                />
              </div>

              <MembersInput members={members} onChange={setMembers} disabled={busy} />

              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? "Creating..." : "Create group"}
              </button>
            </form>

            {formError && (
              <p className="message error" role="alert">
                {formError}
              </p>
            )}
          </section>
        </div>

        <div className="column">
          {status === "loading" && <Loading message="Loading your groups..." />}

          {status === "error" && (
            <section className="card state-card" role="alert">
              <h2>Couldn't load your groups</h2>
              <p>{loadError}</p>
              <button type="button" className="button button-primary" onClick={loadGroups}>
                Try again
              </button>
            </section>
          )}

          {status === "ready" && groups.length === 0 && (
            <section className="card welcome">
              <h2>Share the bill, skip the awkward maths</h2>
              <p>
                Create a group on the left, add what each person paid, and SplitEasy works out who
                pays whom. Or see it working first.
              </p>
              <button type="button" className="button" onClick={handleExample} disabled={busy}>
                {busy ? "Setting up..." : "Try it with an example"}
              </button>
            </section>
          )}

          {status === "ready" && groups.length > 0 && (
            <ul className="group-list">
              {groups.map((group) => (
                <li key={group.id} className="card group-card">
                  <div className="group-card-head">
                    <h2>
                      <Link to={"/groups/" + group.id} className="group-link">
                        {group.name}
                      </Link>
                    </h2>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => handleDelete(group)}
                      aria-label={"Delete " + group.name}
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                      </svg>
                    </button>
                  </div>
                  <ul className="chip-list">
                    {group.members.map((member) => (
                      <li key={member} className="chip chip-plain">
                        <Avatar name={member} color={colorForMember(group.members, member)} size="small" />
                        <span className="chip-name">{member}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to={"/groups/" + group.id} className="button group-open">
                    Open group
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

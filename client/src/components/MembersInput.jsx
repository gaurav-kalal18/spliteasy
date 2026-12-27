import { useState } from "react";
import Avatar from "./Avatar.jsx";
import { colorForMember } from "../format.js";
import { MIN_MEMBERS, MAX_MEMBERS, MAX_NAME_LENGTH } from "../constants.js";

// Lets the user type 2 to 6 names, shown as chips. The list lives in the
// parent (members / onChange), so the parent can send it to the server.
export default function MembersInput({ members, onChange, disabled }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const isFull = members.length >= MAX_MEMBERS;

  function addMember() {
    const clean = name.trim().replace(/\s+/g, " ");

    if (clean === "") {
      setMessage("Type a name first.");
      return;
    }
    if (clean.length > MAX_NAME_LENGTH) {
      setMessage("Keep names under " + MAX_NAME_LENGTH + " characters.");
      return;
    }
    for (const existing of members) {
      if (existing.toLowerCase() === clean.toLowerCase()) {
        setMessage(clean + " is already in the list.");
        return;
      }
    }

    onChange([...members, clean]);
    setName("");
    setMessage("");
  }

  function removeMember(memberName) {
    onChange(members.filter((m) => m !== memberName));
    setMessage("");
  }

  function handleKeyDown(event) {
    // Enter adds the name instead of submitting the whole form.
    if (event.key === "Enter") {
      event.preventDefault();
      addMember();
    }
  }

  let hint = "";
  if (members.length < MIN_MEMBERS) {
    hint = "Add at least " + MIN_MEMBERS + " people. Include yourself if you're splitting too.";
  } else if (isFull) {
    hint = "That's the full group of " + MAX_MEMBERS + ".";
  }

  return (
    <div className="members-input">
      <div className="card-head">
        <label htmlFor="member-name">Who's in</label>
        <span className="count">
          {members.length} of {MAX_MEMBERS}
        </span>
      </div>

      {members.length > 0 && (
        <ul className="chip-list">
          {members.map((member) => (
            <li key={member} className="chip">
              <Avatar name={member} color={colorForMember(members, member)} size="small" />
              <span className="chip-name">{member}</span>
              <button
                type="button"
                className="chip-remove"
                onClick={() => removeMember(member)}
                disabled={disabled}
                aria-label={"Remove " + member}
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="inline-form">
        <input
          id="member-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isFull ? "Group is full" : "Friend's name"}
          disabled={isFull || disabled}
          autoComplete="off"
        />
        <button type="button" className="button" onClick={addMember} disabled={isFull || disabled}>
          Add
        </button>
      </div>

      {message && (
        <p className="message error" role="alert">
          {message}
        </p>
      )}
      {!message && hint && <p className="message">{hint}</p>}
    </div>
  );
}

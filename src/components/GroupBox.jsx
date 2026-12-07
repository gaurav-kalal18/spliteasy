import { useState } from "react";
import Avatar from "./Avatar.jsx";
import { MIN_PEOPLE, MAX_PEOPLE } from "../constants.js";

export default function GroupBox({ people, onAddPerson, onRemovePerson }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const groupIsFull = people.length >= MAX_PEOPLE;

  function handleSubmit(event) {
    event.preventDefault();
    const problem = onAddPerson(name);
    if (problem) {
      setMessage(problem);
      return;
    }
    setName("");
    setMessage("");
  }

  function handleRemove(person) {
    const problem = onRemovePerson(person.id);
    setMessage(problem || "");
  }

  let hint = "";
  if (people.length < MIN_PEOPLE) {
    hint = "Add at least " + MIN_PEOPLE + " people to start splitting.";
  } else if (groupIsFull) {
    hint = "That's the full group of " + MAX_PEOPLE + ".";
  }

  return (
    <section className="card" aria-labelledby="people-heading">
      <div className="card-head">
        <h2 id="people-heading">Who's in</h2>
        <span className="count">
          {people.length} of {MAX_PEOPLE}
        </span>
      </div>

      {people.length > 0 && (
        <ul className="chip-list">
          {people.map((person) => (
            <li key={person.id} className="chip">
              <Avatar person={person} size="small" />
              <span className="chip-name">{person.name}</span>
              <button
                type="button"
                className="chip-remove"
                onClick={() => handleRemove(person)}
                aria-label={"Remove " + person.name}
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="inline-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="person-name">
          Friend's name
        </label>
        <input
          id="person-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={groupIsFull ? "Group is full" : "Friend's name"}
          disabled={groupIsFull}
          autoComplete="off"
        />
        <button type="submit" className="button" disabled={groupIsFull}>
          Add
        </button>
      </form>

      {message && (
        <p className="message error" role="alert">
          {message}
        </p>
      )}
      {!message && hint && <p className="message">{hint}</p>}
    </section>
  );
}

// Every call to the Express server goes through this file.
// The rest of the app never uses fetch directly.

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (error) {
    throw new Error("Cannot reach the server. Check that it is running.");
  }

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    const message = data && data.error ? data.error : "Request failed (" + response.status + ")";
    throw new Error(message);
  }
  return data;
}

// MongoDB sends "_id". The components use "id", so we rename it here once.
function toPerson(doc) {
  return { id: doc._id, name: doc.name };
}

function toExpense(doc) {
  return {
    id: doc._id,
    description: doc.description,
    amount: doc.amount,
    paidBy: doc.paidBy,
    date: doc.date,
  };
}

export async function fetchPeople() {
  const docs = await request("/api/people");
  return docs.map(toPerson);
}

export async function createPerson(name) {
  const doc = await request("/api/people", {
    method: "POST",
    body: JSON.stringify({ name: name }),
  });
  return toPerson(doc);
}

export async function removePerson(id) {
  await request("/api/people/" + id, { method: "DELETE" });
}

export async function fetchExpenses() {
  const docs = await request("/api/expenses");
  return docs.map(toExpense);
}

export async function createExpense(details) {
  const doc = await request("/api/expenses", {
    method: "POST",
    body: JSON.stringify(details),
  });
  return toExpense(doc);
}

export async function removeExpense(id) {
  await request("/api/expenses/" + id, { method: "DELETE" });
}

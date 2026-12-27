// Every call to the Express server goes through this file.
// The rest of the app never uses fetch directly.

import { TOKEN_KEY } from "./constants.js";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// ---------- the login token ----------

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    return null;
  }
}

export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    // Storage blocked (private mode). The login just won't survive a refresh.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    // nothing to clear
  }
}

// App.jsx registers a function here. It is called when the server says our
// token is no longer good (a 401), so the app can log out automatically.
let sessionExpiredHandler = null;

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
}

// ---------- one function that does the fetching ----------

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status; // 0 means the server could not be reached
  }
}

async function request(path, options) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  let response;
  try {
    response = await fetch(API_URL + path, { ...options, headers: headers });
  } catch (error) {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  const isLoginAttempt = path === "/api/auth/login" || path === "/api/auth/register";
  if (response.status === 401 && token && !isLoginAttempt) {
    clearToken();
    if (sessionExpiredHandler) {
      sessionExpiredHandler();
    }
    throw new ApiError("Your session has ended. Please log in again.", 401);
  }

  if (!response.ok) {
    const message = data && data.error ? data.error : "Request failed (" + response.status + ")";
    throw new ApiError(message, response.status);
  }
  return data;
}

// MongoDB sends "_id". The components use "id", so we rename it here once.
function toUser(doc) {
  return { id: doc.id, name: doc.name, email: doc.email };
}

function toGroup(doc) {
  return { id: doc._id, name: doc.name, members: doc.members };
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

// ---------- account ----------

export async function register(name, email, password) {
  const data = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: name, email: email, password: password }),
  });
  return { token: data.token, user: toUser(data.user) };
}

export async function login(email, password) {
  const data = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email, password: password }),
  });
  return { token: data.token, user: toUser(data.user) };
}

export async function fetchMe() {
  const data = await request("/api/auth/me");
  return toUser(data.user);
}

// ---------- groups ----------

export async function fetchGroups() {
  const docs = await request("/api/groups");
  return docs.map(toGroup);
}

export async function fetchGroup(groupId) {
  return toGroup(await request("/api/groups/" + groupId));
}

export async function createGroup(name, members) {
  const doc = await request("/api/groups", {
    method: "POST",
    body: JSON.stringify({ name: name, members: members }),
  });
  return toGroup(doc);
}

export async function removeGroup(groupId) {
  await request("/api/groups/" + groupId, { method: "DELETE" });
}

// ---------- expenses inside a group ----------

export async function fetchExpenses(groupId) {
  const docs = await request("/api/groups/" + groupId + "/expenses");
  return docs.map(toExpense);
}

export async function createExpense(groupId, details) {
  const doc = await request("/api/groups/" + groupId + "/expenses", {
    method: "POST",
    body: JSON.stringify(details),
  });
  return toExpense(doc);
}

export async function removeExpense(groupId, expenseId) {
  await request("/api/groups/" + groupId + "/expenses/" + expenseId, { method: "DELETE" });
}

// ---------- settle up ----------

export async function fetchSettlements(groupId) {
  return request("/api/groups/" + groupId + "/settlements");
}

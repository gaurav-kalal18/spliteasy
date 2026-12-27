import { PERSON_COLORS } from "./constants.js";

export function formatMoney(amount) {
  return (
    "\u20B9" +
    amount.toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

// A member's colour comes from their position in the group's member list.
export function colorForMember(members, name) {
  const index = members.indexOf(name);
  if (index === -1) {
    return PERSON_COLORS[0];
  }
  return PERSON_COLORS[index % PERSON_COLORS.length];
}

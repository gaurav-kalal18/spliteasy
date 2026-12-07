export default function Avatar({ person, size = "medium" }) {
  const initial = person.name.charAt(0).toUpperCase();
  return (
    <span
      className={"avatar avatar-" + size}
      style={{ backgroundColor: person.color }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}

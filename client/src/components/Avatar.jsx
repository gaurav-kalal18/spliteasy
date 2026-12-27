export default function Avatar({ name, color, size = "medium" }) {
  const initial = name.charAt(0).toUpperCase();
  return (
    <span className={"avatar avatar-" + size} style={{ backgroundColor: color }} aria-hidden="true">
      {initial}
    </span>
  );
}

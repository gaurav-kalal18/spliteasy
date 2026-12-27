import { useEffect, useState } from "react";

// A spinner. If it takes a while, explains why: the free server sleeps when
// nobody has used it for a bit and needs about a minute to wake up.
export default function Loading({ message }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="card state-card" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{message || "Loading..."}</p>
      {slow && (
        <p className="slow-hint">
          Still working on it. The free server goes to sleep when it's idle, so the first request can
          take up to a minute.
        </p>
      )}
    </section>
  );
}

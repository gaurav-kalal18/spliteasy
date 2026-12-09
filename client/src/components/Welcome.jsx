export default function Welcome({ onLoadExample, busy }) {
  return (
    <section className="card welcome">
      <h2>Share the bill, skip the awkward maths</h2>
      <p>
        Add your friends on the left, then log every expense and who paid for it. SplitEasy works
        out each person's share and who owes whom.
      </p>
      <button type="button" className="button" onClick={onLoadExample} disabled={busy}>
        {busy ? "Setting up..." : "Try it with an example"}
      </button>
    </section>
  );
}

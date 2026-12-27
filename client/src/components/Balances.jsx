import Avatar from "./Avatar.jsx";
import { colorForMember, formatMoney } from "../format.js";

// rows come from the server: [{ name, paid, balance }]
export default function Balances({ rows, members }) {
  // The biggest balance fills half of the bar. Everyone else is scaled to it.
  let biggest = 0;
  for (const row of rows) {
    if (Math.abs(row.balance) > biggest) {
      biggest = Math.abs(row.balance);
    }
  }

  return (
    <section className="card" aria-labelledby="balances-heading">
      <div className="card-head">
        <h2 id="balances-heading">Balances</h2>
        <span className="count">paid minus an equal share</span>
      </div>

      <ul className="balance-list">
        {rows.map((row) => {
          const isOwed = row.balance > 0;
          const owes = row.balance < 0;
          const fillPercent = biggest === 0 ? 0 : (Math.abs(row.balance) / biggest) * 50;

          let statusText = "Settled up";
          let statusClass = "status status-even";
          if (isOwed) {
            statusText = "Is owed " + formatMoney(row.balance);
            statusClass = "status status-owed";
          } else if (owes) {
            statusText = "Owes " + formatMoney(-row.balance);
            statusClass = "status status-owes";
          }

          return (
            <li key={row.name} className="balance-row">
              <div className="balance-who">
                <Avatar name={row.name} color={colorForMember(members, row.name)} />
                <div>
                  <p className="balance-name">{row.name}</p>
                  <p className="balance-paid">Paid {formatMoney(row.paid)}</p>
                </div>
              </div>

              <div className="bar" aria-hidden="true">
                {isOwed && <span className="bar-fill bar-owed" style={{ width: fillPercent + "%" }} />}
                {owes && <span className="bar-fill bar-owes" style={{ width: fillPercent + "%" }} />}
              </div>

              <p className={statusClass}>{statusText}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

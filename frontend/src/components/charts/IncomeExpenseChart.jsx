import { useState } from "react";
import { inr, inrShort, monthLabel } from "../../utils/format";

// Validated (dataviz validator, dark mode on #131d2e): CVD ΔE 30, contrast ≥ 3:1
export const INCOME_COLOR = "#3b82f6";
export const EXPENSE_COLOR = "#e8740c";

const W = 760;
const H = 250;
const PAD = { top: 12, right: 8, bottom: 28, left: 52 };

function niceMax(v) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/** Bar with 4px rounded top, flat on the baseline. */
function barPath(x, y, w, h) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** Grouped monthly bars: income vs expense, with hover tooltip and a table view. */
export default function IncomeExpenseChart({ data = [] }) {
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);

  const max = niceMax(Math.max(...data.flatMap((d) => [d.income, d.expense]), 0));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const groupW = plotW / Math.max(data.length, 1);
  const barW = Math.min(18, groupW * 0.32);
  const y = (v) => PAD.top + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div className="chart-legend">
          <span><i style={{ background: INCOME_COLOR }} />Income (payments received)</span>
          <span><i style={{ background: EXPENSE_COLOR }} />Expenses</span>
        </div>
        <div className="segmented">
          <button className={!asTable ? "active" : ""} onClick={() => setAsTable(false)}>Chart</button>
          <button className={asTable ? "active" : ""} onClick={() => setAsTable(true)}>Table</button>
        </div>
      </div>

      {asTable ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Month</th><th style={{ textAlign: "right" }}>Income</th><th style={{ textAlign: "right" }}>Expenses</th><th style={{ textAlign: "right" }}>Profit</th></tr></thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.month}>
                  <td>{monthLabel(d.month)}</td>
                  <td style={{ textAlign: "right" }}>{inr(d.income)}</td>
                  <td style={{ textAlign: "right" }}>{inr(d.expense)}</td>
                  <td style={{ textAlign: "right", fontWeight: 600 }} className={d.profit < 0 ? "text-red" : "text-green"}>{inr(d.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart-wrap" onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Monthly income and expenses, last 12 months">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.06)" />
                <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{inrShort(t)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const gx = PAD.left + i * groupW;
              const cx = gx + groupW / 2;
              const active = hover === i;
              return (
                <g key={d.month}>
                  {active && <rect x={gx + 2} y={PAD.top} width={groupW - 4} height={plotH} rx="6" fill="rgba(255,255,255,0.04)" />}
                  <path d={barPath(cx - barW - 1, y(d.income), barW, plotH + PAD.top - y(d.income))} fill={INCOME_COLOR} opacity={hover === null || active ? 1 : 0.55} />
                  <path d={barPath(cx + 1, y(d.expense), barW, plotH + PAD.top - y(d.expense))} fill={EXPENSE_COLOR} opacity={hover === null || active ? 1 : 0.55} />
                  <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill={active ? "#f0f4fc" : "#94a3b8"}>{monthLabel(d.month)}</text>
                  {/* Hit target: the whole column */}
                  <rect x={gx} y={0} width={groupW} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
                </g>
              );
            })}
            <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,0.18)" />
          </svg>
          {hover !== null && data[hover] && (
            <div
              className="chart-tooltip"
              style={{
                left: `${((PAD.left + (hover + 0.5) * groupW) / W) * 100}%`,
                top: `${(Math.min(y(data[hover].income), y(data[hover].expense)) / H) * 100}%`,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{monthLabel(data[hover].month)}</div>
              <div className="row"><span><i style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: INCOME_COLOR, marginRight: 6 }} />Income</span><span>{inr(data[hover].income)}</span></div>
              <div className="row"><span><i style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: EXPENSE_COLOR, marginRight: 6 }} />Expenses</span><span>{inr(data[hover].expense)}</span></div>
              <div className="row" style={{ borderTop: "1px solid rgba(255,255,255,0.1)", marginTop: 4, paddingTop: 4, fontWeight: 700 }}>
                <span>Profit</span><span>{inr(data[hover].profit)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

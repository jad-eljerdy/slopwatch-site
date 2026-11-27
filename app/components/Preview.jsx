"use client";
import { useId, useState } from "react";
import { Timer, Wifi, BatteryFull, SlidersHorizontal } from "lucide-react";

const samples = [
  {
    period: "12h",
    total: 1_160_000,
    cost: "$4.07",
    start: "12 hours ago",
    bars: [4, 8, 12, 9, 6, 13, 21, 14, 11, 8, 10, 15, 22, 28, 19, 11, 9, 14, 23, 31, 36, 30, 18, 12],
  },
  {
    period: "24h",
    total: 2_480_000,
    cost: "$8.62",
    start: "24 hours ago",
    bars: [
      4, 7, 9, 6, 12, 13, 21, 28, 16, 12, 7, 8, 12, 16, 25, 30, 23, 16, 27, 38,
      44, 32, 24, 16,
    ],
  },
  {
    period: "7d",
    total: 16_320_000,
    cost: "$54.80",
    start: "7 days ago",
    bars: [
      5, 8, 13, 22, 28, 18, 8, 12, 25, 16, 21, 29, 24, 19, 27, 33, 16, 19, 29,
      40, 34, 24, 21, 16,
    ],
  },
  {
    period: "30d",
    total: 68_140_000,
    cost: "$231.46",
    start: "30 days ago",
    bars: [
      5, 8, 6, 14, 9, 13, 4, 15, 12, 11, 26, 24, 18, 12, 6, 9, 28, 30, 26, 22,
      12, 14, 30, 42,
    ],
  },
];
const rows = [
  { name: "Codex", icon: "codex", plan: "Pro Lite",
    limits: [{ label: "Weekly", left: 68, reset: "Fri 2:30 PM" }] },
  { name: "Claude", icon: "claude", plan: "Ultra",
    limits: [{ label: "Fable", left: 74, reset: "Fri 2:30 PM" }, { label: "Weekly", left: 42, reset: "Fri 2:30 PM" }] },
];
const modelNames = ["GPT-6.2 Sol", "GPT-6.2 Astra", "Fable 5.2", "Opus 5"];
const colors = ["#86d8b3", "#a9bdf9", "#f3aa74", "#d7a7e7"];
const periodsInHours = [12, 24, 168, 720];
const exampleEnd = Date.UTC(2026, 10, 24, 10, 42);
const timeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC",
});
const countFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

function modelCounts(data) {
  const sum = data.bars.reduce((a, b) => a + b, 0);
  let cumulative = 0;
  return data.bars.map((weight, i) => {
    const before = Math.round(data.total * cumulative / sum);
    cumulative += weight;
    const count = Math.round(data.total * cumulative / sum) - before;
    const claude = Math.round(count * (0.15 + (i % 6) * 0.12));
    const fable = Math.round(claude * (0.2 + (i % 4) * 0.15));
    const sol = Math.round((count - claude) * (0.4 + (i % 3) * 0.15));
    return [sol, count - claude - sol, fable, claude - fable];
  });
}

function Bars({ counts, models }) {
  const totals = counts.map(bin => models.reduce((n, m) => n + bin[m], 0));
  const peak = Math.max(1, ...totals);
  return <div className="bars" aria-hidden="true">
    {counts.map((bin, i) => <i key={i} style={{ height: totals[i] / peak * 100 + "%" }}>
      {models.map(m => <span key={m} style={{ height: bin[m] / Math.max(1, totals[i]) * 100 + "%", background: colors[m] }} />)}
    </i>)}
  </div>;
}

function UsageMeter({ row, limit, data, counts, hours, active, select }) {
  const id = row.icon + "-" + limit.label;
  const tooltipId = useId();
  const open = active === id;
  const [bin, setBin] = useState(null);
  const models = row.icon === "codex" ? [0, 1] : limit.label === "Fable" ? [2] : [2, 3];
  const duration = hours * 3600000 / counts.length;
  function close() {
    select(current => current === id ? null : current);
    setBin(null);
  }
  return <div className="usage-meter" onPointerLeave={close}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}
    onKeyDown={e => { if (e.key === "Escape") close(); }}>
    <button type="button" className="meter-trigger" aria-describedby={open ? tooltipId : undefined}
      aria-label={row.name + " " + limit.label + ", " + limit.left + "% left. Show model usage."}
      onPointerEnter={() => select(id)} onFocus={() => select(id)} onClick={() => select(id)}>
      <span className="meter-label"><span>{limit.label}</span><span>{limit.left}% left</span></span>
      <span className="progress"><i style={{width: limit.left + "%"}} /></span>
      <span className="meter-reset">Resets {limit.reset}</span>
    </button>
    {open && <div className="chart-reading" role="tooltip" id={tooltipId}>
      <strong>{row.name} · {limit.label}</strong><span className="reading-period">{data.period}</span>
      <div>Local tokens by model</div>
      <div onPointerMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        setBin(Math.min(counts.length - 1, Math.max(0, Math.floor((e.clientX - rect.left) / rect.width * counts.length))));
      }} onPointerLeave={() => setBin(null)}>
        <Bars counts={counts} models={models} />
      </div>
      <div className="axis"><span>{data.start}</span><span>Now</span></div>
      {bin !== null && <div>{timeFormat.formatRange(exampleEnd - (counts.length - bin) * duration, exampleEnd - (counts.length - 1 - bin) * duration)}</div>}
      <table><thead><tr><th>Model</th>{bin !== null && <th>Bar tokens</th>}<th>{data.period} tokens</th></tr></thead>
        <tbody>{models.map(m => <tr key={m}><th scope="row"><i style={{background: colors[m]}}/>{modelNames[m]}</th>
          {bin !== null && <td>{countFormat.format(counts[bin][m])}</td>}
          <td>{countFormat.format(counts.reduce((n, b) => n + b[m], 0))}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}

export default function Preview() {
  const [index, setIndex] = useState(1);
  const data = samples[index];
  const counts = modelCounts(data);
  const [active, select] = useState(null);
  return (
    <figure
      className="preview"
      aria-label="Interactive Slopwatch preview with example data"
    >
      <div className="blueprint" aria-hidden="true">
        <div className="dial" />
        <div className="crosshair" />
      </div>
      <div className="macbar" aria-hidden="true">
        <div className="preview-glance">
          {rows.map(row => <span key={row.icon}><img src={"/" + row.icon + ".png"} width="16" height="16" alt="" /><span className="glance-values">{row.limits.map(l => <small key={l.label}>{l.left}%</small>)}</span></span>)}
        </div>
        <Wifi size={17} />
        <BatteryFull size={20} />
        <SlidersHorizontal size={15} />
        <span>Tue 10:42 AM</span>
      </div>
      <div className="popover">
        <div className="pophead">
          <b>
            <Timer size={19} /> Slopwatch
          </b>
          <div
            className="range"
            role="group"
            aria-label="Preview history period"
          >
            {samples.map((s, i) => (
              <button
                key={s.period}
                aria-pressed={i === index}
                onClick={() => { setIndex(i); select(null); }}
              >
                {s.period}
              </button>
            ))}
          </div>
        </div>
        <div className="screen">
          <div className="metrics" aria-live="polite">
            <div>
              <small>Tokens</small>
              <strong>{countFormat.format(data.total)}</strong>
            </div>
            <div>
              <small>API value</small>
              <strong>{data.cost}</strong>
            </div>
          </div>
          <Bars counts={counts} models={[0, 1, 2, 3]} />
          <div className="axis"><span>{data.start}</span><span>Now</span></div>
        </div>
        <div className="quotatitle">Subscription limits</div>
        {rows.map((row) => (
          <div className="provider" key={row.name}>
            <div>
              <b>
                <img
                  src={"/" + row.icon + ".png"}
                  width="17"
                  height="17"
                  alt=""
                />
                {row.name} <small className="plan-pill">{row.plan}</small>
              </b>
            </div>
            {row.limits.map(limit => <UsageMeter key={data.period + limit.label} row={row} limit={limit} data={data}
              counts={counts} hours={periodsInHours[index]} active={active} select={select} />)}
          </div>
        ))}
      </div>
      <figcaption>
        <span>
          <i /> Interactive preview
        </span>
        <span>Example data</span>
      </figcaption>
    </figure>
  );
}

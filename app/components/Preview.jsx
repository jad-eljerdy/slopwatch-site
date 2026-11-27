"use client";
import { useRef, useState } from "react";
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
  {
    name: "Codex",
    plan: "Pro Lite",
    icon: "codex",
    used: 32,
    label: "Weekly",
    reset: "Fri 2:30 PM",
  },
  {
    name: "Claude",
    plan: "Max 5x",
    icon: "claude",
    used: 58,
    label: "5-hour",
    reset: "4:10 PM",
  },
];
const periodsInHours = [12, 24, 168, 720];
const exampleEnd = Date.UTC(2026, 10, 24, 10, 42);
const timeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC",
});
const countFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

function ActivityBars({ data, hours }) {
  const [selected, setSelected] = useState(null);
  const buttons = useRef([]);
  const sum = data.bars.reduce((a, b) => a + b, 0);
  const tokens = data.total;
  let cumulative = 0;
  const counts = data.bars.map((weight, i) => {
    const before = Math.round(tokens * cumulative / sum);
    cumulative += weight;
    const count = Math.round(tokens * cumulative / sum) - before;
    const fable = Math.round(count * (0.15 + (i % 6) * 0.12));
    return [count - fable, fable];
  });
  const fableTotal = counts.reduce((total, pair) => total + pair[1], 0);
  const totals = [tokens - fableTotal, fableTotal];
  const binDuration = hours * 3600000 / counts.length;
  function timeRange(i) {
    const start = exampleEnd - (counts.length - i) * binDuration;
    return timeFormat.formatRange(start, start + binDuration);
  }

  return (
    <div className="chart-preview" onPointerLeave={() => setSelected(null)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSelected(null); }}>
      <div className="bars" role="group" aria-label="Token activity by model">
        {data.bars.map((weight, i) => (
          <button type="button" key={i} ref={el => { buttons.current[i] = el; }}
            aria-label={timeRange(i) + ", GPT " + counts[i][0] + " tokens, Fable " + counts[i][1] + " tokens"}
            tabIndex={i === (selected ?? 0) ? 0 : -1} data-active={selected === i}
            onPointerEnter={() => setSelected(i)} onFocus={() => setSelected(i)} onClick={() => setSelected(i)}
            onKeyDown={event => {
              if (event.key === "Escape") setSelected(null);
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const next = Math.min(counts.length - 1, Math.max(0, i + (event.key === "ArrowRight" ? 1 : -1)));
              buttons.current[next].focus();
            }}>
            <i style={{ height: weight / Math.max(...data.bars) * 100 + "%" }}>
              <span style={{ height: counts[i][1] / (counts[i][0] + counts[i][1]) * 100 + "%" }} />
            </i>
          </button>
        ))}
      </div>
      <div className="axis"><span>{data.start}</span><span>Now</span></div>
      {selected !== null && (
        <div className="chart-reading" aria-live="polite">
          <strong>{timeRange(selected)}</strong>
          <table><thead><tr><th>Model</th><th>Bar tokens</th><th>{data.period} tokens</th></tr></thead>
            <tbody>{["GPT-6.2 Sol", "Fable 5.2"].map((model, i) => (
              <tr key={model}><th scope="row">{model}</th><td>{countFormat.format(counts[selected][i])}</td><td>{countFormat.format(totals[i])}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Preview() {
  const [index, setIndex] = useState(1);
  const data = samples[index];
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
          {rows.map(row => <span key={row.icon}><img src={"/" + row.icon + ".png"} width="16" height="16" alt="" />{100 - row.used}%</span>)}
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
                onClick={() => setIndex(i)}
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
          <ActivityBars key={data.period} data={data} hours={periodsInHours[index]} />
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
              <span>{row.label}</span>
            </div>
            <div className="progress">
              <i style={{ width: (100 - row.used) + "%" }} />
            </div>
            <div className="reset">
              <span>{100 - row.used}% left</span>
              <span>Resets {row.reset}</span>
            </div>
            {row.icon === "claude" && (
              <div className="fable-meter">
                <div className="reset"><span>Weekly · Fable</span><span>74% left</span></div>
                <div className="progress"><i style={{ width: "74%" }} /></div>
              </div>
            )}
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

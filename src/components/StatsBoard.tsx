import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useVault } from "@/components/VaultProvider";
import { clearHistory } from "@/games/session";
import { GAME_IDS, summarize, type GameId, type Summary } from "@/lib/stats";
import { formatChips, formatPercent } from "@utils/format";

const GAME_LABEL: Record<GameId, string> = {
  blackjack: "Blackjack",
  poker: "Hold'em",
  roulette: "Roulette",
};

export function StatsBoard() {
  const { vault, update } = useVault();
  const [filter, setFilter] = useState<GameId | "all">("all");
  const overall = summarize(vault.history);
  const focused = summarize(vault.history, filter === "all" ? undefined : filter);

  return (
    <section className="game">
      <header className="game-head">
        <div>
          <p className="eyebrow">The night so far</p>
          <h1>Stats</h1>
        </div>
        <p>
          Win percentage is wins divided by every finished hand, including pushes. The tallest bar is the hand or number
          you have seen most.
        </p>
      </header>
      <div className="chip-row" role="group" aria-label="Filter charts">
        <button type="button" className={`chip ${filter === "all" ? "selected" : ""}`} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          All
        </button>
        {GAME_IDS.map((game) => (
          <button
            key={game}
            type="button"
            className={`chip ${filter === game ? "selected" : ""}`}
            aria-pressed={filter === game}
            onClick={() => setFilter(game)}
          >
            {GAME_LABEL[game]}
          </button>
        ))}
      </div>
      <div className="stat-grid">
        <article className="panel stat-card">
          <h2>Win percentage</h2>
          <p className="stat-callout">{formatPercent(focused.winPercentage)}</p>
          <p>
            {focused.wins} wins · {focused.losses} losses · {focused.pushes} pushes · net {formatChips(focused.net)}
          </p>
          <Donut summary={focused} />
        </article>
        <article className="panel stat-card">
          <h2>Won and lost</h2>
          <p>Each table, counted separately.</p>
          <GameBars summary={overall} />
        </article>
        <article className="panel stat-card wide">
          <h2>Most common</h2>
          <p>
            {focused.mostCommon
              ? `${focused.mostCommon.detail} leads with ${focused.mostCommon.count}.`
              : "Play a hand and the chart will fill in."}
          </p>
          <DetailBars summary={focused} />
        </article>
      </div>
      <div className="panel">
        <h2>Recent hands</h2>
        {vault.history.length === 0 ? (
          <p>No hands yet.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Result</th>
                  <th>Hand / number</th>
                  <th>Profit</th>
                </tr>
              </thead>
              <tbody>
                {[...vault.history].reverse().slice(0, 12).map((entry) => (
                  <tr key={entry.id}>
                    <td>{GAME_LABEL[entry.game]}</td>
                    <td>{entry.result}</td>
                    <td>{entry.detail}</td>
                    <td>{formatChips(entry.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => update(clearHistory)}>
          Clear stats
        </button>
      </div>
    </section>
  );
}

function Donut({ summary }: { summary: Summary }) {
  const ref = useRef<SVGSVGElement>(null);
  useChart(ref, () => {
    const svg = d3.select(ref.current);
    const width = 280;
    const height = 220;
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    const chart = svg.append("g").attr("transform", `translate(${width / 2},${height / 2 + 8})`);
    const slices = [
      { label: "Wins", value: summary.wins },
      { label: "Losses", value: summary.losses },
      { label: "Pushes", value: summary.pushes },
    ].filter((slice) => slice.value > 0);
    if (slices.length === 0) {
      chart.append("text").attr("text-anchor", "middle").attr("fill", "#fff6ea").text("No hands yet");
      return;
    }
    const pie = d3.pie<{ label: string; value: number }>().value((slice) => slice.value).sort(null);
    const arc = d3.arc<d3.PieArcDatum<{ label: string; value: number }>>().innerRadius(58).outerRadius(86);
    const color = d3.scaleOrdinal<string, string>().domain(["Wins", "Losses", "Pushes"]).range(["#2de2e6", "#ff2bd6", "#ffd166"]);
    chart
      .selectAll("path")
      .data(pie(slices))
      .join("path")
      .attr("d", arc)
      .attr("fill", (datum) => color(datum.data.label));
    chart
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("fill", "#fff6ea")
      .attr("font-size", "22")
      .text(formatPercent(summary.winPercentage));
  }, [summary]);
  return <svg ref={ref} className="chart" role="img" aria-label={`Win rate ${formatPercent(summary.winPercentage)} from ${summary.wins} wins, ${summary.losses} losses, and ${summary.pushes} pushes`} />;
}

function GameBars({ summary }: { summary: Summary }) {
  const ref = useRef<SVGSVGElement>(null);
  useChart(ref, () => {
    const svg = d3.select(ref.current);
    const width = 420;
    const height = 220;
    const margin = { top: 12, right: 8, bottom: 32, left: 28 };
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    const rows = GAME_IDS.map((game) => ({
      game: GAME_LABEL[game],
      wins: summary.byGame[game].wins,
      losses: summary.byGame[game].losses,
    }));
    const chart = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const x = d3.scaleBand().domain(rows.map((row) => row.game)).range([0, innerWidth]).padding(0.28);
    const max = d3.max(rows, (row) => Math.max(row.wins, row.losses)) ?? 1;
    const y = d3.scaleLinear().domain([0, Math.max(1, max)]).nice().range([innerHeight, 0]);
    chart.append("g").attr("transform", `translate(0,${innerHeight})`).call(d3.axisBottom(x)).attr("color", "#fff6ea");
    chart.append("g").call(d3.axisLeft(y).ticks(4).tickFormat(d3.format("d"))).attr("color", "#fff6ea");
    const series = [
      { key: "wins" as const, color: "#2de2e6" },
      { key: "losses" as const, color: "#ff2bd6" },
    ];
    for (const [index, item] of series.entries()) {
      chart
        .selectAll(`.bar-${item.key}`)
        .data(rows)
        .join("rect")
        .attr("class", `bar-${item.key}`)
        .attr("x", (row) => (x(row.game) ?? 0) + (index * x.bandwidth()) / 2)
        .attr("y", (row) => y(row[item.key]))
        .attr("width", x.bandwidth() / 2 - 2)
        .attr("height", (row) => innerHeight - y(row[item.key]))
        .attr("fill", item.color)
        .attr("rx", 4);
    }
  }, [summary]);
  const caption = GAME_IDS.map((game) => `${GAME_LABEL[game]} ${summary.byGame[game].wins} wins and ${summary.byGame[game].losses} losses`).join(". ");
  return <svg ref={ref} className="chart" role="img" aria-label={caption} />;
}

function DetailBars({ summary }: { summary: Summary }) {
  const ref = useRef<SVGSVGElement>(null);
  const rows = summary.byDetail.slice(0, 8);
  useChart(ref, () => {
    const svg = d3.select(ref.current);
    const width = 640;
    const height = Math.max(160, rows.length * 36 + 16);
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    if (rows.length === 0) {
      svg.append("text").attr("x", 8).attr("y", 28).attr("fill", "#fff6ea").text("Nothing recorded yet");
      return;
    }
    const chart = svg.append("g").attr("transform", "translate(128,8)");
    const innerWidth = width - 140;
    const y = d3.scaleBand().domain(rows.map((row) => row.detail)).range([0, height - 16]).padding(0.25);
    const x = d3
      .scaleLinear()
      .domain([0, d3.max(rows, (row) => row.count) ?? 1])
      .range([0, innerWidth]);
    chart
      .selectAll("rect")
      .data(rows)
      .join("rect")
      .attr("y", (row) => y(row.detail) ?? 0)
      .attr("height", y.bandwidth())
      .attr("width", (row) => x(row.count))
      .attr("fill", "#ff8a3d")
      .attr("rx", 6);
    chart
      .selectAll("text.label")
      .data(rows)
      .join("text")
      .attr("class", "label")
      .attr("x", -8)
      .attr("y", (row) => (y(row.detail) ?? 0) + y.bandwidth() / 2)
      .attr("text-anchor", "end")
      .attr("dominant-baseline", "middle")
      .attr("fill", "#fff6ea")
      .attr("font-size", "13")
      .text((row) => row.detail);
    chart
      .selectAll("text.value")
      .data(rows)
      .join("text")
      .attr("x", (row) => x(row.count) + 6)
      .attr("y", (row) => (y(row.detail) ?? 0) + y.bandwidth() / 2)
      .attr("dominant-baseline", "middle")
      .attr("fill", "#ffd166")
      .attr("font-size", "13")
      .text((row) => String(row.count));
  }, [summary]);
  return <svg ref={ref} className="chart" role="img" aria-label={rows.map((row) => `${row.detail} ${row.count}`).join(", ") || "No hand types yet"} />;
}

function useChart(ref: React.RefObject<SVGSVGElement | null>, draw: () => void, deps: unknown[]) {
  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    draw();
    // The draw callback closes over the latest summary. deps lists that data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

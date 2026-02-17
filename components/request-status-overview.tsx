"use client";

import { useMemo } from "react";
import type { ServiceRequest } from "@/lib/types";

type Props = {
  title: string;
  subtitle?: string;
  requests: ServiceRequest[];
  statusLookup: Map<number, string>;
};

function ratioPercent(value: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

function getStatusName(statusLookup: Map<number, string>, statusId: number): string {
  return (statusLookup.get(statusId) ?? "unknown").toLowerCase();
}

export default function RequestStatusOverview({
  title,
  subtitle,
  requests,
  statusLookup,
}: Props) {
  const summary = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let closed = 0;

    const priorityCounts = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };

    requests.forEach((request) => {
      const name = getStatusName(statusLookup, request.statusId);
      if (name.includes("pending")) {
        pending += 1;
      } else if (name.includes("progress")) {
        inProgress += 1;
      } else if (name.includes("completed")) {
        completed += 1;
      } else if (name.includes("closed")) {
        closed += 1;
      }

      const priority = request.priority.toLowerCase();
      if (priority in priorityCounts) {
        priorityCounts[priority as keyof typeof priorityCounts] += 1;
      }
    });

    return {
      total: requests.length,
      pending,
      inProgress,
      completed,
      closed,
      priorityCounts,
    };
  }, [requests, statusLookup]);

  const barRows = [
    { label: "Pending", value: summary.pending, tone: "pending" },
    { label: "In Progress", value: summary.inProgress, tone: "progress" },
    { label: "Completed", value: summary.completed, tone: "completed" },
    { label: "Closed", value: summary.closed, tone: "closed" },
  ];

  const priorityTotal =
    summary.priorityCounts.low +
    summary.priorityCounts.medium +
    summary.priorityCounts.high +
    summary.priorityCounts.critical;

  const lowPercent = ratioPercent(summary.priorityCounts.low, priorityTotal);
  const mediumPercent = ratioPercent(summary.priorityCounts.medium, priorityTotal);
  const highPercent = ratioPercent(summary.priorityCounts.high, priorityTotal);

  const pieStyle = {
    background: `conic-gradient(
      #1d4ed8 0% ${lowPercent}%,
      #0ea5e9 ${lowPercent}% ${lowPercent + mediumPercent}%,
      #f59e0b ${lowPercent + mediumPercent}% ${
        lowPercent + mediumPercent + highPercent
      }%,
      #dc2626 ${lowPercent + mediumPercent + highPercent}% 100%
    )`,
  };

  return (
    <div className="panel stack">
      <div>
        <h2>{title}</h2>
        {subtitle ? <p className="muted-text">{subtitle}</p> : null}
      </div>

      <section className="metrics">
        <article className="metric">
          Total Requests
          <b>{summary.total}</b>
        </article>
        <article className="metric">
          Pending
          <b>{summary.pending}</b>
        </article>
        <article className="metric">
          Completed
          <b>{summary.completed}</b>
        </article>
        <article className="metric">
          Closed
          <b>{summary.closed}</b>
        </article>
      </section>

      <div className="analytics-grid">
        <article className="analytics-card">
          <h3>Status Distribution</h3>
          <div className="chart-bars">
            {barRows.map((row) => (
              <div key={row.label} className="bar-row">
                <span>{row.label}</span>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${row.tone}`}
                    style={{
                      width: `${ratioPercent(row.value, summary.total)}%`,
                    }}
                  />
                </div>
                <b>{row.value}</b>
              </div>
            ))}
          </div>
        </article>

        <article className="analytics-card">
          <h3>Priority Mix</h3>
          <div className="priority-wrap">
            <div className="priority-donut" style={pieStyle} />
            <div className="priority-legend">
              <p>
                <span className="legend-dot low" /> Low: {summary.priorityCounts.low}
              </p>
              <p>
                <span className="legend-dot medium" /> Medium:{" "}
                {summary.priorityCounts.medium}
              </p>
              <p>
                <span className="legend-dot high" /> High: {summary.priorityCounts.high}
              </p>
              <p>
                <span className="legend-dot critical" /> Critical:{" "}
                {summary.priorityCounts.critical}
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

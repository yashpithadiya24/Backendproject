"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { fetchList } from "@/lib/api";
import type {
  Department,
  ServiceRequest,
  ServiceRequestType,
  Status,
} from "@/lib/types";
import RequestStatusOverview from "@/components/request-status-overview";

type TrendMode = "days" | "months" | "years";

const trendRangeOptions: Record<TrendMode, number[]> = {
  days: [7, 30, 90],
  months: [6, 12, 24],
  years: [3, 5, 10],
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function parseRequestDate(request: ServiceRequest): Date | null {
  const candidates = [request.createdAt, request.updatedAt];

  for (const candidate of candidates) {
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

function buildBuckets(mode: TrendMode, range: number) {
  if (mode === "days") {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Array.from({ length: range }, (_, index) => {
      const offset = range - 1 - index;
      const date = new Date(today);
      date.setDate(today.getDate() - offset);

      return {
        key: toDayKey(date),
        label: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
      };
    });
  }

  if (mode === "months") {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);

    return Array.from({ length: range }, (_, index) => {
      const offset = range - 1 - index;
      const date = new Date(start.getFullYear(), start.getMonth() - offset, 1);

      return {
        key: toMonthKey(date),
        label: date.toLocaleDateString("en-US", {
          month: "short",
          year: "2-digit",
        }),
      };
    });
  }

  const currentYear = new Date().getFullYear();
  return Array.from({ length: range }, (_, index) => {
    const year = currentYear - (range - 1 - index);
    return {
      key: String(year),
      label: String(year),
    };
  });
}

function toBucketKey(date: Date, mode: TrendMode): string {
  if (mode === "days") {
    return toDayKey(date);
  }

  if (mode === "months") {
    return toMonthKey(date);
  }

  return String(date.getFullYear());
}

function buildSparklinePoints(values: number[]) {
  const width = 520;
  const height = 120;
  const padding = 14;
  const maxValue = Math.max(...values, 1);

  const coordinates = values.map((value, index) => {
    const x =
      padding + (index * (width - padding * 2)) / Math.max(values.length - 1, 1);
    const y = height - padding - (value / maxValue) * (height - padding * 2);
    return { x, y, value };
  });

  return {
    width,
    height,
    coordinates,
    points: coordinates.map((point) => `${point.x},${point.y}`).join(" "),
  };
}

export default function HomePage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requestTypes, setRequestTypes] = useState<ServiceRequestType[]>([]);
  const [trendMode, setTrendMode] = useState<TrendMode>("days");
  const [trendRange, setTrendRange] = useState<number>(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const [requestData, statusData, departmentData, requestTypeData] =
        await Promise.all([
          fetchList<ServiceRequest>("/requests"),
          fetchList<Status>("/statuses"),
          fetchList<Department>("/departments"),
          fetchList<ServiceRequestType>("/request-types"),
        ]);

      setRequests(requestData);
      setStatuses(statusData);
      setDepartments(departmentData);
      setRequestTypes(requestTypeData);
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : "Failed to load dashboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    const allowedRanges = trendRangeOptions[trendMode];
    if (!allowedRanges.includes(trendRange)) {
      setTrendRange(allowedRanges[0]);
    }
  }, [trendMode, trendRange]);

  const statusLookup = useMemo(
    () => new Map(statuses.map((status) => [status.id, status.name])),
    [statuses],
  );
  const departmentLookup = useMemo(
    () => new Map(departments.map((department) => [department.id, department.name])),
    [departments],
  );
  const requestTypeLookup = useMemo(
    () =>
      new Map(requestTypes.map((requestType) => [requestType.id, requestType.name])),
    [requestTypes],
  );

  const recentRequests = useMemo(() => {
    return [...requests]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 8);
  }, [requests]);

  const departmentLoad = useMemo(() => {
    const map = new Map<string, number>();
    requests.forEach((request) => {
      const name = departmentLookup.get(request.departmentId) ?? "Unknown";
      map.set(name, (map.get(name) ?? 0) + 1);
    });

    return Array.from(map.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count);
  }, [requests, departmentLookup]);

  const trend = useMemo(() => {
    const buckets = buildBuckets(trendMode, trendRange);
    const counts = new Map(buckets.map((bucket) => [bucket.key, 0]));

    requests.forEach((request) => {
      const requestDate = parseRequestDate(request);
      if (!requestDate) {
        return;
      }

      const key = toBucketKey(requestDate, trendMode);
      if (counts.has(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    });

    const values = buckets.map((bucket) => counts.get(bucket.key) ?? 0);
    const sparkline = buildSparklinePoints(values);

    return {
      buckets,
      values,
      total: values.reduce((sum, value) => sum + value, 0),
      highest: Math.max(...values, 0),
      hasData: values.some((value) => value > 0),
      sparkline,
    };
  }, [requests, trendMode, trendRange]);

  const trendPreview = useMemo(() => {
    const step = Math.max(Math.floor(trend.buckets.length / 8), 1);
    return trend.buckets
      .map((bucket, index) => ({
        label: bucket.label,
        value: trend.values[index],
        index,
      }))
      .filter(
        (row, index, array) =>
          row.index % step === 0 || index === array.length - 1,
      );
  }, [trend.buckets, trend.values]);

  const maxDepartmentCount = Math.max(...departmentLoad.map((row) => row.count), 1);

  return (
    <section className="page stack">
      <header className="page-header">
        <h1>Overview Dashboard</h1>
        <p>
          Unified operations view with request status counters, trends, department
          load, and recent ticket activity.
        </p>
      </header>

      {error ? <p className="status error">{error}</p> : null}
      {loading ? <p className="status info">Loading overview analytics...</p> : null}

      <RequestStatusOverview
        title="Request Status Summary"
        subtitle="Real-time count of Pending, Completed, Closed and total requests"
        requests={requests}
        statusLookup={statusLookup}
      />

      <div className="analytics-grid">
        <article className="panel analytics-card">
          <div className="panel-head">
            <h2>Request Trend Analysis</h2>
            <div className="toolbar">
              <select
                value={trendMode}
                onChange={(event) => setTrendMode(event.target.value as TrendMode)}
              >
                <option value="days">Days</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
              <select
                value={trendRange}
                onChange={(event) => setTrendRange(Number(event.target.value))}
              >
                {trendRangeOptions[trendMode].map((rangeValue) => (
                  <option key={rangeValue} value={rangeValue}>
                    Last {rangeValue} {trendMode}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="muted-text">
            Built from request timestamps. Total in range: {trend.total} | Highest
            bucket: {trend.highest}
          </p>
          <svg
            className="sparkline"
            viewBox={`0 0 ${trend.sparkline.width} ${trend.sparkline.height}`}
            preserveAspectRatio="none"
          >
            <polyline
              points={trend.sparkline.points}
              fill="none"
              stroke="#0f766e"
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {trend.sparkline.coordinates.map((point, index) => (
              <circle
                key={`${point.x}-${index}`}
                cx={point.x}
                cy={point.y}
                r="3.2"
                fill="#0d9488"
              />
            ))}
          </svg>
          {!trend.hasData ? (
            <p className="muted-text">
              No requests were created in this range. Switch to a larger range for a
              better trend view.
            </p>
          ) : null}
          <div className="sparkline-labels">
            {trendPreview.map((row) => (
              <p key={row.label}>
                {row.label}: <b>{row.value}</b>
              </p>
            ))}
          </div>
        </article>

        <article className="panel analytics-card">
          <h2>Department Load</h2>
          <p className="muted-text">
            Department-wise distribution of total service requests.
          </p>
          <div className="mini-bars">
            {departmentLoad.map((row) => (
              <div key={row.department} className="mini-bar-row">
                <span>{row.department}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill progress"
                    style={{
                      width: `${Math.round((row.count / maxDepartmentCount) * 100)}%`,
                    }}
                  />
                </div>
                <b>{row.count}</b>
              </div>
            ))}
            {departmentLoad.length === 0 ? (
              <p className="muted-text">No department data available.</p>
            ) : null}
          </div>
        </article>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent Request Activity</h2>
          <div className="actions">
            <Link href="/dashboard/requestor" className="button-link secondary">
              Raise Request
            </Link>
            <Link href="/dashboard/hod" className="button-link">
              Go to HOD Dashboard
            </Link>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Department</th>
                <th>Request Type</th>
                <th>Status</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((request) => (
                <tr key={request.id}>
                  <td>{request.id}</td>
                  <td>{request.title}</td>
                  <td>{departmentLookup.get(request.departmentId) ?? "-"}</td>
                  <td>{requestTypeLookup.get(request.requestTypeId) ?? "-"}</td>
                  <td>
                    <span className="pill">
                      {statusLookup.get(request.statusId) ?? "Unknown"}
                    </span>
                  </td>
                  <td>{request.priority}</td>
                </tr>
              ))}
              {recentRequests.length === 0 ? (
                <tr>
                  <td colSpan={6}>No recent requests available.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

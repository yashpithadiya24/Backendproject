"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchList, postAction } from "@/lib/api";
import RequestStatusOverview from "@/components/request-status-overview";
import type { DepartmentPerson, ServiceRequest, Status } from "@/lib/types";

export default function HodDashboardPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [persons, setPersons] = useState<DepartmentPerson[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [assignees, setAssignees] = useState<Record<number, string>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [approvalFilter, setApprovalFilter] = useState("All");

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const [requestData, personData, statusData] = await Promise.all([
        fetchList<ServiceRequest>("/requests"),
        fetchList<DepartmentPerson>("/persons"),
        fetchList<Status>("/statuses"),
      ]);

      setRequests(requestData);
      setPersons(personData);
      setStatuses(statusData);
    } catch (loadError) {
      const loadMessage =
        loadError instanceof Error ? loadError.message : "Failed to load data";
      setError(loadMessage);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const technicians = useMemo(
    () => persons.filter((person) => person.role === "Technician"),
    [persons],
  );

  const personLookup = useMemo(
    () => new Map(persons.map((person) => [person.id, person.name])),
    [persons],
  );

  const statusLookup = useMemo(
    () => new Map(statuses.map((status) => [status.id, status.name])),
    [statuses],
  );

  const summary = useMemo(() => {
    const approved = requests.filter((request) => request.approvedByHod).length;
    const pendingApproval = requests.length - approved;
    const closed = requests.filter(
      (request) => statusLookup.get(request.statusId) === "Closed",
    ).length;

    return { total: requests.length, approved, pendingApproval, closed };
  }, [requests, statusLookup]);

  const filteredRequests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return requests.filter((request) => {
      const statusName = statusLookup.get(request.statusId) ?? "Unknown";
      const statusMatch = statusFilter === "All" || statusName === statusFilter;
      if (!statusMatch) {
        return false;
      }

      const approvalMatch =
        approvalFilter === "All" ||
        (approvalFilter === "Approved" && request.approvedByHod) ||
        (approvalFilter === "Pending" && !request.approvedByHod);
      if (!approvalMatch) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return (
        String(request.id).includes(normalizedSearch) ||
        request.title.toLowerCase().includes(normalizedSearch) ||
        request.description.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [requests, searchTerm, statusFilter, approvalFilter, statusLookup]);

  const technicianPerformance = useMemo(() => {
    const performanceMap = new Map<
      number,
      { assigned: number; completed: number; name: string }
    >();

    technicians.forEach((technician) => {
      performanceMap.set(technician.id, {
        name: technician.name,
        assigned: 0,
        completed: 0,
      });
    });

    requests.forEach((request) => {
      if (!request.assignedPersonId) {
        return;
      }

      const row = performanceMap.get(request.assignedPersonId);
      if (!row) {
        return;
      }

      row.assigned += 1;
      if (statusLookup.get(request.statusId) === "Closed") {
        row.completed += 1;
      }
    });

    return Array.from(performanceMap.values());
  }, [requests, statusLookup, technicians]);

  function setAssignee(requestId: number, technicianId: string) {
    setAssignees((prev) => ({ ...prev, [requestId]: technicianId }));
  }

  async function handleApprove(requestId: number) {
    setError(null);
    setMessage(null);

    try {
      await postAction(`/requests/${requestId}/approve`, { hodName: "HOD" });
      setMessage(`Request #${requestId} approved.`);
      await loadData();
    } catch (approveError) {
      const approveMessage =
        approveError instanceof Error ? approveError.message : "Approval failed";
      setError(approveMessage);
    }
  }

  async function handleAssign(requestId: number) {
    setError(null);
    setMessage(null);

    const assignedId = assignees[requestId];
    if (!assignedId) {
      setError("Select a technician before assignment.");
      return;
    }

    try {
      await postAction(`/requests/${requestId}/assign`, {
        personId: Number(assignedId),
      });

      setMessage(`Request #${requestId} assigned successfully.`);
      await loadData();
    } catch (assignError) {
      const assignMessage =
        assignError instanceof Error ? assignError.message : "Assignment failed";
      setError(assignMessage);
    }
  }

  return (
    <section className="page stack">
      <header className="page-header">
        <h1>HOD Dashboard</h1>
        <p>
          Approve, assign, and monitor department service requests with
          technician performance visibility.
        </p>
      </header>

      {error ? <p className="status error">{error}</p> : null}
      {message ? <p className="status info">{message}</p> : null}
      {loading ? <p className="status info">Loading dashboard data...</p> : null}

      <RequestStatusOverview
        title="Request Status Overview"
        subtitle="Real-time status insights across all department requests"
        requests={requests}
        statusLookup={statusLookup}
      />

      <section className="metrics">
        <article className="metric">
          Total Requests
          <b>{summary.total}</b>
        </article>
        <article className="metric">
          Approved by HOD
          <b>{summary.approved}</b>
        </article>
        <article className="metric">
          Pending Approval
          <b>{summary.pendingApproval}</b>
        </article>
        <article className="metric">
          Closed
          <b>{summary.closed}</b>
        </article>
      </section>

      <div className="panel">
        <div className="panel-head">
          <h2>Incoming Requests</h2>
          <div className="toolbar">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by id/title..."
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Statuses</option>
              {statuses.map((status) => (
                <option key={status.id} value={status.name}>
                  {status.name}
                </option>
              ))}
            </select>
            <select
              value={approvalFilter}
              onChange={(event) => setApprovalFilter(event.target.value)}
            >
              <option value="All">All Approval</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Assigned Technician</th>
                <th>Approval</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => (
                <tr key={request.id}>
                  <td>{request.id}</td>
                  <td>
                    <b>{request.title}</b>
                    <p className="muted-text">{request.description}</p>
                  </td>
                  <td>{statusLookup.get(request.statusId) ?? "Unknown"}</td>
                  <td>
                    {request.assignedPersonId
                      ? personLookup.get(request.assignedPersonId)
                      : "-"}
                  </td>
                  <td>{request.approvedByHod ? "Approved" : "Pending"}</td>
                  <td>
                    <div className="stack">
                      <div className="actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => void handleApprove(request.id)}
                          disabled={request.approvedByHod}
                        >
                          {request.approvedByHod ? "Approved" : "Approve"}
                        </button>
                      </div>

                      <div className="actions">
                        <select
                          value={assignees[request.id] ?? ""}
                          onChange={(event) =>
                            setAssignee(request.id, event.target.value)
                          }
                        >
                          <option value="">Select Technician</option>
                          {technicians.map((technician) => (
                            <option key={technician.id} value={technician.id}>
                              {technician.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleAssign(request.id)}
                        >
                          Assign / Reassign
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6}>No requests available for selected filters.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Technician Performance Snapshot</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Technician</th>
                <th>Assigned Requests</th>
                <th>Closed Requests</th>
              </tr>
            </thead>
            <tbody>
              {technicianPerformance.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{row.assigned}</td>
                  <td>{row.completed}</td>
                </tr>
              ))}
              {technicianPerformance.length === 0 ? (
                <tr>
                  <td colSpan={3}>No technician data.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

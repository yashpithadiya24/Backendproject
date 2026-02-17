"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchList, postAction, updateItem } from "@/lib/api";
import RequestStatusOverview from "@/components/request-status-overview";
import type { DepartmentPerson, ServiceRequest, Status } from "@/lib/types";

export default function TechnicianDashboardPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [technicians, setTechnicians] = useState<DepartmentPerson[]>([]);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string>("");
  const [statusUpdates, setStatusUpdates] = useState<Record<number, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const [requestData, statusData, personData] = await Promise.all([
        fetchList<ServiceRequest>("/requests"),
        fetchList<Status>("/statuses"),
        fetchList<DepartmentPerson>("/persons"),
      ]);

      const technicianData = personData.filter(
        (person) => person.role === "Technician",
      );

      setRequests(requestData);
      setStatuses(statusData);
      setTechnicians(technicianData);
      setSelectedTechnicianId((prev) =>
        prev || technicianData.length === 0 ? prev : String(technicianData[0].id),
      );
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

  const statusLookup = useMemo(
    () => new Map(statuses.map((status) => [status.id, status.name])),
    [statuses],
  );

  const selectedTechnician = useMemo(
    () =>
      technicians.find(
        (technician) => technician.id === Number(selectedTechnicianId),
      ) ?? null,
    [selectedTechnicianId, technicians],
  );

  const assignedRequests = useMemo(
    () =>
      requests.filter(
        (request) => request.assignedPersonId === Number(selectedTechnicianId),
      ),
    [requests, selectedTechnicianId],
  );

  const filteredAssignedRequests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return assignedRequests.filter((request) => {
      const statusName = statusLookup.get(request.statusId) ?? "Unknown";
      const statusMatch = statusFilter === "All" || statusName === statusFilter;
      if (!statusMatch) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return (
        request.title.toLowerCase().includes(normalizedSearch) ||
        request.description.toLowerCase().includes(normalizedSearch) ||
        String(request.id).includes(normalizedSearch)
      );
    });
  }, [assignedRequests, searchTerm, statusFilter, statusLookup]);

  function setStatusDraft(requestId: number, value: string) {
    setStatusUpdates((prev) => ({ ...prev, [requestId]: value }));
  }

  function setReplyDraft(requestId: number, value: string) {
    setReplyDrafts((prev) => ({ ...prev, [requestId]: value }));
  }

  async function handleStatusUpdate(requestId: number) {
    setError(null);
    setMessage(null);

    const statusId = statusUpdates[requestId];
    if (!statusId) {
      setError("Select a status before updating.");
      return;
    }

    try {
      await updateItem(`/requests/${requestId}`, { statusId: Number(statusId) });
      setMessage(`Request #${requestId} status updated.`);
      await loadData();
    } catch (statusError) {
      const statusMessage =
        statusError instanceof Error ? statusError.message : "Status update failed";
      setError(statusMessage);
    }
  }

  async function handleReply(requestId: number) {
    setError(null);
    setMessage(null);

    const replyText = (replyDrafts[requestId] ?? "").trim();
    if (!replyText) {
      setError("Reply cannot be empty.");
      return;
    }

    try {
      await postAction(`/requests/${requestId}/replies`, {
        authorRole: "Technician",
        authorName: selectedTechnician?.name ?? "Technician",
        message: replyText,
      });

      setReplyDrafts((prev) => ({ ...prev, [requestId]: "" }));
      setMessage(`Reply added for request #${requestId}.`);
      await loadData();
    } catch (replyError) {
      const replyMessage =
        replyError instanceof Error ? replyError.message : "Reply failed";
      setError(replyMessage);
    }
  }

  async function handleClose(requestId: number) {
    setError(null);
    setMessage(null);

    try {
      await postAction(`/requests/${requestId}/close`, {});
      setMessage(`Request #${requestId} closed successfully.`);
      await loadData();
    } catch (closeError) {
      const closeMessage =
        closeError instanceof Error ? closeError.message : "Close failed";
      setError(closeMessage);
    }
  }

  return (
    <section className="page stack">
      <header className="page-header">
        <h1>Technician Dashboard</h1>
        <p>
          View assigned requests, update progress, post replies, and close
          completed tasks.
        </p>
      </header>

      {error ? <p className="status error">{error}</p> : null}
      {message ? <p className="status info">{message}</p> : null}
      {loading ? <p className="status info">Loading dashboard data...</p> : null}

      <div className="panel">
        <h2>Technician Selection</h2>
        <div className="form-control" style={{ maxWidth: "360px" }}>
          <label htmlFor="technician">Technician</label>
          <select
            id="technician"
            value={selectedTechnicianId}
            onChange={(event) => setSelectedTechnicianId(event.target.value)}
          >
            <option value="">Select Technician</option>
            {technicians.map((technician) => (
              <option key={technician.id} value={technician.id}>
                {technician.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <RequestStatusOverview
        title="My Assigned Request Status"
        subtitle="Pending, completed, closed and total for selected technician"
        requests={assignedRequests}
        statusLookup={statusLookup}
      />

      <div className="panel">
        <div className="panel-head">
          <h2>Assigned Requests ({selectedTechnician?.name ?? "No technician"})</h2>
          <div className="toolbar">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search assigned requests..."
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
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Progress Update</th>
                <th>Reply</th>
                <th>Close</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssignedRequests.map((request) => (
                <tr key={request.id}>
                  <td>{request.id}</td>
                  <td>
                    <b>{request.title}</b>
                    <p className="muted-text">{request.description}</p>
                  </td>
                  <td>{statusLookup.get(request.statusId) ?? "Unknown"}</td>
                  <td>
                    <div className="stack">
                      <select
                        value={statusUpdates[request.id] ?? ""}
                        onChange={(event) =>
                          setStatusDraft(request.id, event.target.value)
                        }
                      >
                        <option value="">Select Status</option>
                        {statuses.map((status) => (
                          <option key={status.id} value={status.id}>
                            {status.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => void handleStatusUpdate(request.id)}
                      >
                        Update Status
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="stack">
                      <textarea
                        value={replyDrafts[request.id] ?? ""}
                        onChange={(event) =>
                          setReplyDraft(request.id, event.target.value)
                        }
                        placeholder="Write update for requestor..."
                      />
                      <button
                        type="button"
                        className="light"
                        onClick={() => void handleReply(request.id)}
                      >
                        Post Reply
                      </button>
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => void handleClose(request.id)}
                    >
                      Close Request
                    </button>
                  </td>
                </tr>
              ))}

              {filteredAssignedRequests.length === 0 ? (
                <tr>
                  <td colSpan={6}>No requests match current filters.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

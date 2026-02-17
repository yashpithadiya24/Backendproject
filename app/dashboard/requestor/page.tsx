"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createItem, fetchList } from "@/lib/api";
import RequestStatusOverview from "@/components/request-status-overview";
import type {
  Department,
  Priority,
  ServiceRequest,
  ServiceRequestType,
  Status,
} from "@/lib/types";

type RequestCreateForm = {
  requesterName: string;
  title: string;
  description: string;
  departmentId: string;
  requestTypeId: string;
  priority: Priority;
};

const initialForm: RequestCreateForm = {
  requesterName: "",
  title: "",
  description: "",
  departmentId: "",
  requestTypeId: "",
  priority: "Medium",
};

export default function RequestorDashboardPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requestTypes, setRequestTypes] = useState<ServiceRequestType[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [form, setForm] = useState<RequestCreateForm>(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const [requestData, departmentData, requestTypeData, statusData] =
        await Promise.all([
          fetchList<ServiceRequest>("/requests"),
          fetchList<Department>("/departments"),
          fetchList<ServiceRequestType>("/request-types"),
          fetchList<Status>("/statuses"),
        ]);

      setRequests(requestData);
      setDepartments(departmentData);
      setRequestTypes(requestTypeData);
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

  const departmentLookup = useMemo(
    () => new Map(departments.map((department) => [department.id, department.name])),
    [departments],
  );
  const requestTypeLookup = useMemo(
    () =>
      new Map(requestTypes.map((requestType) => [requestType.id, requestType.name])),
    [requestTypes],
  );
  const statusLookup = useMemo(
    () => new Map(statuses.map((status) => [status.id, status.name])),
    [statuses],
  );

  const filteredRequests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return requests.filter((request) => {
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
        request.requesterName.toLowerCase().includes(normalizedSearch) ||
        String(request.id).includes(normalizedSearch)
      );
    });
  }, [requests, searchTerm, statusFilter, statusLookup]);

  function handleChange(field: keyof RequestCreateForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCreateRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    try {
      await createItem<ServiceRequest>("/requests", {
        requesterName: form.requesterName,
        title: form.title,
        description: form.description,
        departmentId: Number(form.departmentId),
        requestTypeId: Number(form.requestTypeId),
        priority: form.priority,
      });

      setForm(initialForm);
      setMessage("Service request created successfully.");
      await loadData();
    } catch (createError) {
      const createMessage =
        createError instanceof Error
          ? createError.message
          : "Unable to create request";
      setError(createMessage);
    }
  }

  return (
    <section className="page stack">
      <header className="page-header">
        <h1>Requestor Dashboard</h1>
        <p>Raise new requests and track status updates with communication history.</p>
      </header>

      {error ? <p className="status error">{error}</p> : null}
      {message ? <p className="status info">{message}</p> : null}
      {loading ? <p className="status info">Loading dashboard data...</p> : null}

      <RequestStatusOverview
        title="Request Health"
        subtitle="Complete status visibility for all requestor tickets"
        requests={requests}
        statusLookup={statusLookup}
      />

      <div className="panel">
        <h2>Raise New Service Request</h2>
        <form className="stack" onSubmit={handleCreateRequest}>
          <div className="form-grid">
            <div className="form-control">
              <label htmlFor="requesterName">Requester Name</label>
              <input
                id="requesterName"
                value={form.requesterName}
                onChange={(event) => handleChange("requesterName", event.target.value)}
                required
              />
            </div>

            <div className="form-control">
              <label htmlFor="title">Request Title</label>
              <input
                id="title"
                value={form.title}
                onChange={(event) => handleChange("title", event.target.value)}
                required
              />
            </div>

            <div className="form-control">
              <label htmlFor="departmentId">Department</label>
              <select
                id="departmentId"
                value={form.departmentId}
                onChange={(event) => handleChange("departmentId", event.target.value)}
                required
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label htmlFor="requestTypeId">Request Type</label>
              <select
                id="requestTypeId"
                value={form.requestTypeId}
                onChange={(event) => handleChange("requestTypeId", event.target.value)}
                required
              >
                <option value="">Select Request Type</option>
                {requestTypes.map((requestType) => (
                  <option key={requestType.id} value={requestType.id}>
                    {requestType.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                value={form.priority}
                onChange={(event) =>
                  handleChange("priority", event.target.value as Priority)
                }
                required
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="form-control">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={form.description}
              onChange={(event) => handleChange("description", event.target.value)}
              required
            />
          </div>

          <div className="actions">
            <button type="submit">Create Request</button>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>My Requests</h2>
          <div className="toolbar">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by id, title, requester..."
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
                <th>Department</th>
                <th>Request Type</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Updates</th>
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
                  <td>{departmentLookup.get(request.departmentId) ?? "-"}</td>
                  <td>{requestTypeLookup.get(request.requestTypeId) ?? "-"}</td>
                  <td>
                    <span className="pill">
                      {statusLookup.get(request.statusId) ?? "Unknown"}
                    </span>
                  </td>
                  <td>{request.priority}</td>
                  <td>
                    <details>
                      <summary>{request.replies.length} replies</summary>
                      {request.replies.length === 0 ? (
                        <p className="muted-text">No updates yet.</p>
                      ) : (
                        request.replies.map((reply) => (
                          <p key={reply.id} className="muted-text">
                            [{reply.authorRole}] {reply.authorName}: {reply.message}
                          </p>
                        ))
                      )}
                    </details>
                  </td>
                </tr>
              ))}
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7}>No requests found for current filters.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

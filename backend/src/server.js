/* eslint-disable @typescript-eslint/no-require-imports */
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { connectDatabase } = require("./db");
const { runSeeding } = require("./seed");
const {
  Department,
  Person,
  RequestType,
  RequestTypePersonMapping,
  ServiceRequest,
  ServiceType,
  Status,
  getNextSequence,
} = require("./models");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

const nowIso = () => new Date().toISOString();

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isFinite(id) ? id : null;
}

function ensureFields(payload, requiredFields) {
  return requiredFields.filter((field) => {
    const value = payload[field];
    return value === undefined || value === null || value === "";
  });
}

function notFoundResponse(res, entity) {
  return res.status(404).json({ message: `${entity} not found` });
}

function routeError(res, error) {
  return res.status(500).json({
    message: "Unexpected server error",
    details: error.message,
  });
}

async function getStatusIdByName(statusName) {
  const status = await Status.findOne({ name: statusName }).lean();
  return status ? status.id : null;
}

async function autoAssignPerson(requestTypeId) {
  const mapping = await RequestTypePersonMapping.findOne({ requestTypeId })
    .sort({ escalationLevel: 1, id: 1 })
    .lean();

  return mapping ? mapping.personId : null;
}

function sanitizeUpdatePayload(payload, allowedFields) {
  const sanitized = {};
  allowedFields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      sanitized[field] = payload[field];
    }
  });
  return sanitized;
}

function createCrudRoutes({ route, model, sequenceName, requiredFields, numericFields }) {
  app.get(`/api/${route}`, async (_req, res) => {
    try {
      const rows = await model.find().sort({ id: 1 }).lean();
      return res.json(rows);
    } catch (error) {
      return routeError(res, error);
    }
  });

  app.get(`/api/${route}/:id`, async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid id" });
    }

    try {
      const row = await model.findOne({ id }).lean();
      if (!row) {
        return notFoundResponse(res, route);
      }
      return res.json(row);
    } catch (error) {
      return routeError(res, error);
    }
  });

  app.post(`/api/${route}`, async (req, res) => {
    const payload = { ...req.body };
    const missing = ensureFields(payload, requiredFields);
    if (missing.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missing.join(", ")}`,
      });
    }

    numericFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(payload, field)) {
        payload[field] = Number(payload[field]);
      }
    });

    try {
      const id = await getNextSequence(sequenceName);
      const created = await model.create({ ...payload, id });
      return res.status(201).json(created.toObject());
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      return routeError(res, error);
    }
  });

  app.put(`/api/${route}/:id`, async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const payload = { ...req.body };
    delete payload.id;
    numericFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(payload, field)) {
        payload[field] = Number(payload[field]);
      }
    });

    try {
      const row = await model.findOneAndUpdate({ id }, payload, {
        new: true,
        runValidators: true,
      });
      if (!row) {
        return notFoundResponse(res, route);
      }
      return res.json(row.toObject());
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      return routeError(res, error);
    }
  });

  app.delete(`/api/${route}/:id`, async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid id" });
    }

    try {
      const row = await model.findOneAndDelete({ id });
      if (!row) {
        return notFoundResponse(res, route);
      }
      return res.status(204).send();
    } catch (error) {
      return routeError(res, error);
    }
  });
}

createCrudRoutes({
  route: "statuses",
  model: Status,
  sequenceName: "statuses",
  requiredFields: ["name"],
  numericFields: [],
});

createCrudRoutes({
  route: "departments",
  model: Department,
  sequenceName: "departments",
  requiredFields: ["name"],
  numericFields: [],
});

createCrudRoutes({
  route: "persons",
  model: Person,
  sequenceName: "persons",
  requiredFields: ["name", "email", "departmentId", "role"],
  numericFields: ["departmentId"],
});

createCrudRoutes({
  route: "service-types",
  model: ServiceType,
  sequenceName: "serviceTypes",
  requiredFields: ["name"],
  numericFields: [],
});

createCrudRoutes({
  route: "request-types",
  model: RequestType,
  sequenceName: "requestTypes",
  requiredFields: ["name", "description", "serviceTypeId"],
  numericFields: ["serviceTypeId"],
});

createCrudRoutes({
  route: "request-type-person-mappings",
  model: RequestTypePersonMapping,
  sequenceName: "requestTypePersonMappings",
  requiredFields: ["requestTypeId", "personId", "escalationLevel"],
  numericFields: ["requestTypeId", "personId", "escalationLevel"],
});

app.get("/api/requests", async (_req, res) => {
  try {
    const requests = await ServiceRequest.find().sort({ id: -1 }).lean();
    return res.json(requests);
  } catch (error) {
    return routeError(res, error);
  }
});

app.get("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  try {
    const request = await ServiceRequest.findOne({ id }).lean();
    if (!request) {
      return notFoundResponse(res, "request");
    }
    return res.json(request);
  } catch (error) {
    return routeError(res, error);
  }
});

app.post("/api/requests", async (req, res) => {
  const payload = { ...req.body };
  const required = [
    "requesterName",
    "title",
    "description",
    "departmentId",
    "requestTypeId",
    "priority",
  ];
  const missing = ensureFields(payload, required);
  if (missing.length > 0) {
    return res.status(400).json({
      message: `Missing required fields: ${missing.join(", ")}`,
    });
  }

  try {
    const pendingStatusId = (await getStatusIdByName("Pending")) || 1;
    const requestTypeId = Number(payload.requestTypeId);
    const departmentId = Number(payload.departmentId);

    const record = await ServiceRequest.create({
      id: await getNextSequence("requests"),
      requesterName: payload.requesterName,
      title: payload.title,
      description: payload.description,
      departmentId,
      requestTypeId,
      statusId: pendingStatusId,
      assignedPersonId:
        payload.assignedPersonId !== undefined && payload.assignedPersonId !== null
          ? Number(payload.assignedPersonId)
          : await autoAssignPerson(requestTypeId),
      priority: payload.priority,
      approvedByHod: false,
      replies: [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });

    return res.status(201).json(record.toObject());
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return routeError(res, error);
  }
});

app.put("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const payload = sanitizeUpdatePayload(req.body, [
    "requesterName",
    "title",
    "description",
    "departmentId",
    "requestTypeId",
    "statusId",
    "assignedPersonId",
    "priority",
    "approvedByHod",
  ]);

  [
    "departmentId",
    "requestTypeId",
    "statusId",
    "assignedPersonId",
  ].forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      payload[field] =
        payload[field] === null || payload[field] === ""
          ? null
          : Number(payload[field]);
    }
  });

  try {
    const record = await ServiceRequest.findOneAndUpdate(
      { id },
      { ...payload, updatedAt: nowIso() },
      { new: true, runValidators: true },
    );

    if (!record) {
      return notFoundResponse(res, "request");
    }

    return res.json(record.toObject());
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return routeError(res, error);
  }
});

app.delete("/api/requests/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  try {
    const deleted = await ServiceRequest.findOneAndDelete({ id });
    if (!deleted) {
      return notFoundResponse(res, "request");
    }
    return res.status(204).send();
  } catch (error) {
    return routeError(res, error);
  }
});

app.post("/api/requests/:id/assign", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const personId = Number(req.body.personId);
  if (!Number.isFinite(personId)) {
    return res.status(400).json({ message: "personId is required" });
  }

  try {
    const person = await Person.findOne({ id: personId }).lean();
    if (!person) {
      return res.status(400).json({ message: "Invalid personId" });
    }

    const inProgressStatusId = await getStatusIdByName("In Progress");
    const updated = await ServiceRequest.findOneAndUpdate(
      { id },
      {
        assignedPersonId: personId,
        ...(inProgressStatusId ? { statusId: inProgressStatusId } : {}),
        updatedAt: nowIso(),
      },
      { new: true },
    );

    if (!updated) {
      return notFoundResponse(res, "request");
    }

    return res.json(updated.toObject());
  } catch (error) {
    return routeError(res, error);
  }
});

app.post("/api/requests/:id/approve", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  try {
    const request = await ServiceRequest.findOne({ id });
    if (!request) {
      return notFoundResponse(res, "request");
    }

    request.approvedByHod = true;
    request.updatedAt = nowIso();
    request.replies.push({
      id: await getNextSequence("replies"),
      authorRole: "HOD",
      authorName: req.body.hodName || "HOD",
      message: "Request approved for execution.",
      createdAt: nowIso(),
    });

    await request.save();
    return res.json(request.toObject());
  } catch (error) {
    return routeError(res, error);
  }
});

app.post("/api/requests/:id/replies", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const missing = ensureFields(req.body, ["authorRole", "authorName", "message"]);
  if (missing.length > 0) {
    return res.status(400).json({
      message: `Missing required fields: ${missing.join(", ")}`,
    });
  }

  try {
    const request = await ServiceRequest.findOne({ id });
    if (!request) {
      return notFoundResponse(res, "request");
    }

    const reply = {
      id: await getNextSequence("replies"),
      authorRole: req.body.authorRole,
      authorName: req.body.authorName,
      message: req.body.message,
      createdAt: nowIso(),
    };

    request.replies.push(reply);
    request.updatedAt = nowIso();
    await request.save();

    return res.status(201).json(reply);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return routeError(res, error);
  }
});

app.post("/api/requests/:id/close", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  try {
    const request = await ServiceRequest.findOne({ id });
    if (!request) {
      return notFoundResponse(res, "request");
    }

    const closedStatusId = await getStatusIdByName("Closed");
    if (closedStatusId) {
      request.statusId = closedStatusId;
    }

    request.updatedAt = nowIso();
    request.replies.push({
      id: await getNextSequence("replies"),
      authorRole: "Technician",
      authorName: req.body.authorName || "Technician",
      message: req.body.message || "Request closed after completion.",
      createdAt: nowIso(),
    });

    await request.save();
    return res.json(request.toObject());
  } catch (error) {
    return routeError(res, error);
  }
});

app.get("/api/health", (_req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({
    status: "ok",
    service: "service-request-backend",
    database: states[mongoose.connection.readyState] || "unknown",
  });
});

async function startServer() {
  await connectDatabase();
  await runSeeding();

  app.listen(PORT, () => {
    console.log(`Service Request backend running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Backend startup failed:", error.message);
  process.exit(1);
});

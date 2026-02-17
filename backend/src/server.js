/* eslint-disable @typescript-eslint/no-require-imports */
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

const nowIso = () => new Date().toISOString();

const db = {
  statuses: [
    { id: 1, name: "Pending" },
    { id: 2, name: "In Progress" },
    { id: 3, name: "Completed" },
    { id: 4, name: "Closed" },
  ],
  departments: [
    { id: 1, name: "IT" },
    { id: 2, name: "Maintenance" },
    { id: 3, name: "Housekeeping" },
  ],
  persons: [
    {
      id: 1,
      name: "Rakesh IT",
      email: "rakesh.it@company.com",
      departmentId: 1,
      role: "Technician",
    },
    {
      id: 2,
      name: "Neha Facility",
      email: "neha.facility@company.com",
      departmentId: 2,
      role: "Technician",
    },
    {
      id: 3,
      name: "Aman HOD IT",
      email: "aman.hod@company.com",
      departmentId: 1,
      role: "HOD",
    },
  ],
  serviceTypes: [
    { id: 1, name: "Technical" },
    { id: 2, name: "Facility" },
    { id: 3, name: "Administrative" },
  ],
  requestTypes: [
    {
      id: 1,
      name: "Computer Issue",
      description: "Laptop, desktop, or system issue",
      serviceTypeId: 1,
    },
    {
      id: 2,
      name: "AC Repair",
      description: "Cooling and AC maintenance issue",
      serviceTypeId: 2,
    },
  ],
  requestTypePersonMappings: [
    { id: 1, requestTypeId: 1, personId: 1, escalationLevel: 1 },
    { id: 2, requestTypeId: 2, personId: 2, escalationLevel: 1 },
  ],
  requests: [
    {
      id: 1,
      title: "System Not Booting",
      description: "Desktop system in lab is not booting.",
      requesterName: "Rahul",
      departmentId: 1,
      requestTypeId: 1,
      statusId: 2,
      assignedPersonId: 1,
      priority: "High",
      approvedByHod: true,
      replies: [
        {
          id: 1,
          authorRole: "Technician",
          authorName: "Rakesh IT",
          message: "Initial troubleshooting started.",
          createdAt: nowIso(),
        },
      ],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
  ],
};

const idCounters = {
  statuses: db.statuses.length + 1,
  departments: db.departments.length + 1,
  persons: db.persons.length + 1,
  serviceTypes: db.serviceTypes.length + 1,
  requestTypes: db.requestTypes.length + 1,
  requestTypePersonMappings: db.requestTypePersonMappings.length + 1,
  requests: db.requests.length + 1,
  replies: 2,
};

function parseId(rawId) {
  return Number(rawId);
}

function notFoundResponse(res, entity) {
  return res.status(404).json({ message: `${entity} not found` });
}

function ensureFields(payload, requiredFields) {
  const missing = requiredFields.filter((field) => {
    const value = payload[field];
    return value === undefined || value === null || value === "";
  });

  return missing;
}

function getStatusIdByName(statusName) {
  const status = db.statuses.find((row) => row.name === statusName);
  return status ? status.id : null;
}

function autoAssignPerson(requestTypeId) {
  const mapping = db.requestTypePersonMappings
    .filter((row) => row.requestTypeId === requestTypeId)
    .sort((a, b) => a.escalationLevel - b.escalationLevel)[0];

  return mapping ? mapping.personId : null;
}

function createCrudRoutes(config) {
  const { route, key, requiredFields } = config;

  app.get(`/api/${route}`, (_req, res) => {
    res.json(db[key]);
  });

  app.get(`/api/${route}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    const record = db[key].find((row) => row.id === id);

    if (!record) {
      return notFoundResponse(res, route);
    }

    return res.json(record);
  });

  app.post(`/api/${route}`, (req, res) => {
    const payload = req.body;
    const missingFields = ensureFields(payload, requiredFields);

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    const record = {
      id: idCounters[key]++,
      ...payload,
    };

    db[key].push(record);
    return res.status(201).json(record);
  });

  app.put(`/api/${route}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    const index = db[key].findIndex((row) => row.id === id);

    if (index < 0) {
      return notFoundResponse(res, route);
    }

    db[key][index] = {
      ...db[key][index],
      ...req.body,
      id,
    };

    return res.json(db[key][index]);
  });

  app.delete(`/api/${route}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    const index = db[key].findIndex((row) => row.id === id);

    if (index < 0) {
      return notFoundResponse(res, route);
    }

    db[key].splice(index, 1);
    return res.status(204).send();
  });
}

createCrudRoutes({
  route: "statuses",
  key: "statuses",
  requiredFields: ["name"],
});
createCrudRoutes({
  route: "departments",
  key: "departments",
  requiredFields: ["name"],
});
createCrudRoutes({
  route: "persons",
  key: "persons",
  requiredFields: ["name", "email", "departmentId", "role"],
});
createCrudRoutes({
  route: "service-types",
  key: "serviceTypes",
  requiredFields: ["name"],
});
createCrudRoutes({
  route: "request-types",
  key: "requestTypes",
  requiredFields: ["name", "description", "serviceTypeId"],
});
createCrudRoutes({
  route: "request-type-person-mappings",
  key: "requestTypePersonMappings",
  requiredFields: ["requestTypeId", "personId", "escalationLevel"],
});

app.get("/api/requests", (_req, res) => {
  res.json(db.requests);
});

app.get("/api/requests/:id", (req, res) => {
  const id = parseId(req.params.id);
  const request = db.requests.find((row) => row.id === id);

  if (!request) {
    return notFoundResponse(res, "request");
  }

  return res.json(request);
});

app.post("/api/requests", (req, res) => {
  const payload = req.body;
  const required = [
    "requesterName",
    "title",
    "description",
    "departmentId",
    "requestTypeId",
    "priority",
  ];
  const missingFields = ensureFields(payload, required);

  if (missingFields.length > 0) {
    return res.status(400).json({
      message: `Missing required fields: ${missingFields.join(", ")}`,
    });
  }

  const pendingStatusId = getStatusIdByName("Pending") || 1;
  const assignedPersonId =
    payload.assignedPersonId ?? autoAssignPerson(Number(payload.requestTypeId));

  const requestRecord = {
    id: idCounters.requests++,
    requesterName: payload.requesterName,
    title: payload.title,
    description: payload.description,
    departmentId: Number(payload.departmentId),
    requestTypeId: Number(payload.requestTypeId),
    statusId: pendingStatusId,
    assignedPersonId,
    priority: payload.priority,
    approvedByHod: false,
    replies: [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  db.requests.push(requestRecord);
  return res.status(201).json(requestRecord);
});

app.put("/api/requests/:id", (req, res) => {
  const id = parseId(req.params.id);
  const index = db.requests.findIndex((row) => row.id === id);

  if (index < 0) {
    return notFoundResponse(res, "request");
  }

  db.requests[index] = {
    ...db.requests[index],
    ...req.body,
    id,
    updatedAt: nowIso(),
  };

  return res.json(db.requests[index]);
});

app.delete("/api/requests/:id", (req, res) => {
  const id = parseId(req.params.id);
  const index = db.requests.findIndex((row) => row.id === id);

  if (index < 0) {
    return notFoundResponse(res, "request");
  }

  db.requests.splice(index, 1);
  return res.status(204).send();
});

app.post("/api/requests/:id/assign", (req, res) => {
  const id = parseId(req.params.id);
  const requestRecord = db.requests.find((row) => row.id === id);

  if (!requestRecord) {
    return notFoundResponse(res, "request");
  }

  const personId = Number(req.body.personId);
  const personExists = db.persons.some((person) => person.id === personId);

  if (!personExists) {
    return res.status(400).json({ message: "Invalid personId" });
  }

  const inProgressStatusId = getStatusIdByName("In Progress");
  requestRecord.assignedPersonId = personId;
  if (inProgressStatusId) {
    requestRecord.statusId = inProgressStatusId;
  }
  requestRecord.updatedAt = nowIso();

  return res.json(requestRecord);
});

app.post("/api/requests/:id/approve", (req, res) => {
  const id = parseId(req.params.id);
  const requestRecord = db.requests.find((row) => row.id === id);

  if (!requestRecord) {
    return notFoundResponse(res, "request");
  }

  requestRecord.approvedByHod = true;
  requestRecord.updatedAt = nowIso();
  requestRecord.replies.push({
    id: idCounters.replies++,
    authorRole: "HOD",
    authorName: req.body.hodName || "HOD",
    message: "Request approved for execution.",
    createdAt: nowIso(),
  });

  return res.json(requestRecord);
});

app.post("/api/requests/:id/replies", (req, res) => {
  const id = parseId(req.params.id);
  const requestRecord = db.requests.find((row) => row.id === id);

  if (!requestRecord) {
    return notFoundResponse(res, "request");
  }

  const missingFields = ensureFields(req.body, [
    "authorRole",
    "authorName",
    "message",
  ]);
  if (missingFields.length > 0) {
    return res.status(400).json({
      message: `Missing required fields: ${missingFields.join(", ")}`,
    });
  }

  const reply = {
    id: idCounters.replies++,
    authorRole: req.body.authorRole,
    authorName: req.body.authorName,
    message: req.body.message,
    createdAt: nowIso(),
  };

  requestRecord.replies.push(reply);
  requestRecord.updatedAt = nowIso();

  return res.status(201).json(reply);
});

app.post("/api/requests/:id/close", (req, res) => {
  const id = parseId(req.params.id);
  const requestRecord = db.requests.find((row) => row.id === id);

  if (!requestRecord) {
    return notFoundResponse(res, "request");
  }

  const closedStatusId = getStatusIdByName("Closed");
  if (closedStatusId) {
    requestRecord.statusId = closedStatusId;
  }

  requestRecord.updatedAt = nowIso();
  requestRecord.replies.push({
    id: idCounters.replies++,
    authorRole: "Technician",
    authorName: req.body.authorName || "Technician",
    message: req.body.message || "Request closed after completion.",
    createdAt: nowIso(),
  });

  return res.json(requestRecord);
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "service-request-backend" });
});

app.listen(PORT, () => {
  console.log(`Service Request backend running on http://localhost:${PORT}`);
});

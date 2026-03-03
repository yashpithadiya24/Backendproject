/* eslint-disable @typescript-eslint/no-require-imports */
const {
  Department,
  Person,
  RequestType,
  RequestTypePersonMapping,
  ServiceRequest,
  ServiceType,
  Status,
  syncSequence,
} = require("./models");

const nowIso = () => new Date().toISOString();

const defaultData = {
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
  mappings: [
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

async function seedCollection(Model, rows) {
  const count = await Model.countDocuments();
  if (count > 0) {
    return;
  }

  await Model.insertMany(rows);
}

async function syncReplySequence() {
  const requests = await ServiceRequest.find({}, { replies: 1, _id: 0 }).lean();
  const maxReplyId = requests.reduce((maxValue, request) => {
    const localMax = (request.replies || []).reduce(
      (local, reply) => Math.max(local, reply.id || 0),
      0,
    );
    return Math.max(maxValue, localMax);
  }, 0);

  await syncSequence("replies", maxReplyId);
}

async function syncAllSequences() {
  const [maxStatusId] = await Status.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxDepartmentId] = await Department.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxPersonId] = await Person.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxServiceTypeId] = await ServiceType.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxRequestTypeId] = await RequestType.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxMappingId] = await RequestTypePersonMapping.find().sort({ id: -1 }).limit(1).select("id").lean();
  const [maxRequestId] = await ServiceRequest.find().sort({ id: -1 }).limit(1).select("id").lean();

  await syncSequence("statuses", maxStatusId?.id || 0);
  await syncSequence("departments", maxDepartmentId?.id || 0);
  await syncSequence("persons", maxPersonId?.id || 0);
  await syncSequence("serviceTypes", maxServiceTypeId?.id || 0);
  await syncSequence("requestTypes", maxRequestTypeId?.id || 0);
  await syncSequence("requestTypePersonMappings", maxMappingId?.id || 0);
  await syncSequence("requests", maxRequestId?.id || 0);
  await syncReplySequence();
}

async function runSeeding() {
  await seedCollection(Status, defaultData.statuses);
  await seedCollection(Department, defaultData.departments);
  await seedCollection(Person, defaultData.persons);
  await seedCollection(ServiceType, defaultData.serviceTypes);
  await seedCollection(RequestType, defaultData.requestTypes);
  await seedCollection(RequestTypePersonMapping, defaultData.mappings);
  await seedCollection(ServiceRequest, defaultData.requests);
  await syncAllSequences();
}

module.exports = {
  runSeeding,
};

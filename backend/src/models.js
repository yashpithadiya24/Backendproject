/* eslint-disable @typescript-eslint/no-require-imports */
const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema(
  {
    entity: { type: String, required: true, unique: true, trim: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

const Counter = mongoose.model("Counter", counterSchema);

const commonNumericId = {
  id: { type: Number, required: true, unique: true, index: true },
};

const statusSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false },
);

const departmentSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false },
);

const personSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    departmentId: { type: Number, required: true },
    role: { type: String, enum: ["Technician", "HOD"], required: true },
  },
  { versionKey: false },
);

const serviceTypeSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false },
);

const requestTypeSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    serviceTypeId: { type: Number, required: true },
  },
  { versionKey: false },
);

const requestTypePersonMappingSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    requestTypeId: { type: Number, required: true },
    personId: { type: Number, required: true },
    escalationLevel: { type: Number, required: true, min: 1, default: 1 },
  },
  { versionKey: false },
);

const replySchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    authorRole: {
      type: String,
      enum: ["Requestor", "Technician", "HOD"],
      required: true,
    },
    authorName: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    createdAt: { type: String, required: true },
  },
  { _id: false, versionKey: false },
);

const requestSchema = new mongoose.Schema(
  {
    ...commonNumericId,
    requesterName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    departmentId: { type: Number, required: true },
    requestTypeId: { type: Number, required: true },
    statusId: { type: Number, required: true },
    assignedPersonId: { type: Number, default: null },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      required: true,
    },
    approvedByHod: { type: Boolean, default: false },
    replies: { type: [replySchema], default: [] },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const Status = mongoose.model("Status", statusSchema);
const Department = mongoose.model("Department", departmentSchema);
const Person = mongoose.model("Person", personSchema);
const ServiceType = mongoose.model("ServiceType", serviceTypeSchema);
const RequestType = mongoose.model("RequestType", requestTypeSchema);
const RequestTypePersonMapping = mongoose.model(
  "RequestTypePersonMapping",
  requestTypePersonMappingSchema,
);
const ServiceRequest = mongoose.model("ServiceRequest", requestSchema);

async function getNextSequence(entity) {
  const counter = await Counter.findOneAndUpdate(
    { entity },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();

  return counter.seq;
}

async function syncSequence(entity, maxUsedId) {
  const safeMax = Number(maxUsedId) || 0;
  await Counter.updateOne(
    { entity },
    { $max: { seq: safeMax } },
    { upsert: true },
  );
}

module.exports = {
  Counter,
  Department,
  Person,
  RequestType,
  RequestTypePersonMapping,
  ServiceRequest,
  ServiceType,
  Status,
  getNextSequence,
  syncSequence,
};

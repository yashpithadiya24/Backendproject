/* eslint-disable @typescript-eslint/no-require-imports */
const mongoose = require("mongoose");

const DEFAULT_URI = "mongodb://127.0.0.1:27017/service_request_management";

async function connectDatabase() {
  const mongoUri = process.env.MONGODB_URI || DEFAULT_URI;
  await mongoose.connect(mongoUri);
  return mongoose.connection;
}

module.exports = {
  connectDatabase,
};

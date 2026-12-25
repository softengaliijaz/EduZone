import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import User from "../../src/models/auth.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../../.env") });

const command = process.argv[2] || "dry-run";
const databaseUrl = process.env.DB_CONFIGURATION;

if (!databaseUrl) {
  console.error("DB_CONFIGURATION is required.");
  process.exit(1);
}

await mongoose.connect(databaseUrl);

const usersMissingSecurityFields = await User.countDocuments({
  $or: [
    { account_status: { $exists: false } },
    { session_version: { $exists: false } },
    { password_changed_at: { $exists: false } },
  ],
});

if (command === "status") {
  const total = await User.countDocuments({});
  console.log(
    JSON.stringify({ totalUsers: total, usersMissingSecurityFields }, null, 2),
  );
} else if (command === "dry-run") {
  console.log(
    JSON.stringify({ dryRun: true, usersMissingSecurityFields }, null, 2),
  );
} else if (command === "apply") {
  const result = await User.updateMany(
    { account_status: { $exists: false } },
    { $set: { account_status: "active" } },
  );
  const sessionResult = await User.updateMany(
    { session_version: { $exists: false } },
    { $set: { session_version: 1 } },
  );
  console.log(
    JSON.stringify(
      {
        applied: true,
        accountStatusUpdated: result.modifiedCount,
        sessionVersionUpdated: sessionResult.modifiedCount,
      },
      null,
      2,
    ),
  );
} else {
  console.error("Use dry-run, apply, or status.");
  process.exitCode = 1;
}

await mongoose.disconnect();

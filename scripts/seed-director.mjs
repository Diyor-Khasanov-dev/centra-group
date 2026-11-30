import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { directorAccountId, initialDirectorUsername, hashPassword, verifyPassword } from "../lib/director.mjs";

const { MONGODB_URI, MONGODB_DB, DIRECTOR_PASSWORD } = process.env;
if (!MONGODB_URI || !MONGODB_DB || !DIRECTOR_PASSWORD) {
  console.error("Set MONGODB_URI, MONGODB_DB, and DIRECTOR_PASSWORD before seeding.");
  process.exit(1);
}
if (DIRECTOR_PASSWORD.length < 12 || DIRECTOR_PASSWORD.length > 256) {
  console.error("DIRECTOR_PASSWORD must be between 12 and 256 characters.");
  process.exit(1);
}

let client;
try {
  client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const db = client.db(MONGODB_DB);
  await db.collection("login_windows").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  const accounts = db.collection("accounts");
  await accounts.createIndex({ username: 1 }, {
    unique: true,
    partialFilterExpression: { username: { $type: "string" } },
  });
  const existing = await accounts.findOne({ _id: directorAccountId });

  if (existing && await verifyPassword(DIRECTOR_PASSWORD, existing.passwordHash)) {
    console.log("Director account already provisioned.");
  } else {
    const credentials = {
      passwordHash: await hashPassword(DIRECTOR_PASSWORD),
      sessionVersion: randomUUID(),
    };
    if (existing) {
      const result = await accounts.updateOne(
        { _id: directorAccountId, sessionVersion: existing.sessionVersion },
        { $set: credentials },
      );
      if (!result.matchedCount) throw new Error("Director account changed during provisioning.");
    } else {
      await accounts.insertOne({ _id: directorAccountId, username: initialDirectorUsername, ...credentials });
    }
    console.log("Director account provisioned.");
  }
} catch (error) {
  console.error("Director provisioning failed", error instanceof Error ? error.name : "Unknown error");
  process.exitCode = 1;
} finally {
  await client?.close();
}

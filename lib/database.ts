import "server-only";

import { MongoClient } from "mongodb";

type Account = {
  _id: string;
  username?: string;
  passwordHash: string;
  sessionVersion: string;
};

type LoginWindow = {
  _id: number | string;
  attempts: number;
  expiresAt: Date;
};

let client: MongoClient | undefined;

export function authCollections() {
  const uri = process.env.MONGODB_URI;
  const database = process.env.MONGODB_DB;

  if (!uri || !database) {
    throw new Error("MongoDB authentication settings are missing.");
  }

  client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const db = client.db(database);
  return {
    accounts: db.collection<Account>("accounts"),
    loginWindows: db.collection<LoginWindow>("login_windows"),
    // Session revocations share the existing expiresAt TTL index.
    revocations: db.collection<{ _id: string; expiresAt: Date }>("login_windows"),
  };
}

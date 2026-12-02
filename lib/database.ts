import "server-only";

import { MongoClient, type ClientSession } from "mongodb";
import type { WorkerRole } from "./workers";

export type Account = {
  _id: string;
  username?: string;
  fullName?: string;
  role?: WorkerRole;
  startDate?: string;
  endDate?: string | null;
  blocked?: boolean;
  revision?: number;
  passwordHash: string;
  sessionVersion: string;
};

type LoginWindow = {
  _id: number | string;
  attempts: number;
  expiresAt: Date;
};

let client: MongoClient | undefined;

export function getDatabaseClient() {
  const uri = process.env.MONGODB_URI;
  const database = process.env.MONGODB_DB;

  if (!uri || !database) {
    throw new Error("MongoDB settings are missing.");
  }

  client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  return client;
}

export function getDatabase() {
  return getDatabaseClient().db(process.env.MONGODB_DB);
}

export function authCollections() {
  const db = getDatabase();
  return {
    accounts: db.collection<Account>("accounts"),
    loginWindows: db.collection<LoginWindow>("login_windows"),
    // Session revocations share the existing expiresAt TTL index.
    revocations: db.collection<{ _id: string; expiresAt: Date }>("login_windows"),
  };
}

export function databaseTransaction<T>(work: (session: ClientSession) => Promise<T>) {
  return getDatabaseClient().withSession((session) => session.withTransaction(() => work(session)));
}

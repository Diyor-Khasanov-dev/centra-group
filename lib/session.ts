import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import { cache } from "react";
import { cookies } from "next/headers";
import { authCollections } from "./database";
import { directorAccountId } from "./director.mjs";
import { isWorkerRole, workerStatus } from "./workers";

const issuer = "centra-group";
const audience = "centra-director";
const sessionLifetime = 60 * 60 * 8;
const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-centra_session" : "centra_session";
const cookieOptions = { httpOnly: true, secure, sameSite: "lax", path: "/" } as const;

function signingKey() {
  const value = process.env.JWT_SECRET;
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) {
    throw new Error("JWT_SECRET must contain 32 random bytes encoded as base64url.");
  }
  return Buffer.from(value, "base64url");
}

export async function createSession(accountId: string, sessionVersion: string) {
  const token = await new SignJWT({ sessionVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(accountId)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetime}s`)
    .sign(signingKey());

  (await cookies()).set(cookieName, token, { ...cookieOptions, maxAge: sessionLifetime });
}

async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"],
      issuer,
      audience,
      typ: "JWT",
      requiredClaims: ["sub", "iat", "exp"],
      maxTokenAge: sessionLifetime,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.sessionVersion !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    const signature = Buffer.from(token.split(".")[2], "base64url");
    return {
      accountId: payload.sub,
      sessionVersion: payload.sessionVersion,
      expiresAt: new Date(payload.exp * 1000),
      revocationId: `revoked:${createHash("sha256").update(signature).digest("hex")}`,
    };
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}

export const getSession = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  const verified = token && await verifySessionToken(token);
  if (!verified) return null;

  const { accounts, revocations } = authCollections();
  const [account, revoked] = await Promise.all([
    accounts.findOne(
      { _id: verified.accountId, sessionVersion: verified.sessionVersion },
      { projection: { passwordHash: 0 } },
    ),
    revocations.findOne({ _id: verified.revocationId }),
  ]);
  if (!account || revoked) return null;
  if (account._id === directorAccountId) return { ...account, role: "director" as const };
  if (!isWorkerRole(account.role) || workerStatus(account) !== "active") return null;
  return { ...account, role: account.role };
});

export async function endSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  const verified = token && await verifySessionToken(token);

  if (verified) {
    const { revocations } = authCollections();
    await revocations.updateOne(
      { _id: verified.revocationId },
      { $set: { expiresAt: verified.expiresAt } },
      { upsert: true },
    );
  }

  cookieStore.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}

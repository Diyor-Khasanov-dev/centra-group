import "server-only";

import { errors, jwtVerify, SignJWT } from "jose";
import { cache } from "react";
import { cookies } from "next/headers";
import { authCollections } from "./database";
import { directorAccountId } from "./director.mjs";

const issuer = "centra-group";
const audience = "centra-director";
const sessionLifetime = 60 * 60 * 8;
const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-centra_session" : "centra_session";

function signingKey() {
  const value = process.env.JWT_SECRET;
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) {
    throw new Error("JWT_SECRET must contain 32 random bytes encoded as base64url.");
  }
  return Buffer.from(value, "base64url");
}

export async function createSession(sessionVersion: string) {
  const token = await new SignJWT({ sessionVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(directorAccountId)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetime}s`)
    .sign(signingKey());

  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime,
  });
}

export const getDirectorSession = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;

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
      payload.sub !== directorAccountId ||
      typeof payload.sessionVersion !== "string"
    ) {
      return null;
    }

    const { accounts } = authCollections();
    return await accounts.findOne(
      { _id: directorAccountId, sessionVersion: payload.sessionVersion },
      { projection: { username: 1, sessionVersion: 1 } },
    );
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
});

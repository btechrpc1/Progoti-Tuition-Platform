import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "tuitionhub_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

type AdminSessionPayload = {
  purpose: "tuitionhub-admin";
  userId: string;
  role: "ADMIN";
  sessionVersion: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short");
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret())
    .update(value)
    .digest("base64url");
}

export function createAdminSessionToken(
  userId: string,
  sessionVersion: number
): string {
  if (!Number.isSafeInteger(sessionVersion) || sessionVersion < 0) {
    throw new Error("Invalid admin session version");
  }

  const payload: AdminSessionPayload = {
    purpose: "tuitionhub-admin",
    userId,
    role: "ADMIN",
    sessionVersion,
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8")
    .toString("base64url");

  return `${encoded}.${sign(encoded)}`;
}

export function verifyAdminSessionToken(
  token: string
): AdminSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encoded, receivedSignature] = parts;
    if (!encoded || !receivedSignature) return null;

    const expectedSignature = sign(encoded);
    const received = Buffer.from(receivedSignature, "utf8");
    const expected = Buffer.from(expectedSignature, "utf8");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const payload: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("purpose" in payload) ||
      payload.purpose !== "tuitionhub-admin" ||
      !("role" in payload) ||
      payload.role !== "ADMIN" ||
      !("userId" in payload) ||
      typeof payload.userId !== "string" ||
      !payload.userId.trim() ||
      !("sessionVersion" in payload) ||
      typeof payload.sessionVersion !== "number" ||
      !Number.isSafeInteger(payload.sessionVersion) ||
      payload.sessionVersion < 0 ||
      !("exp" in payload) ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload as AdminSessionPayload;
  } catch {
    return null;
  }
}

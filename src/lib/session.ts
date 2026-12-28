import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "tuitionhub_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

type SessionPayload = {
  userId: string;
  role: "TUTOR" | "STUDENT" | "PARENT";
  sessionVersion: number;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short");
  }

  return secret;
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(
    value.replace(/-/g, "+").replace(/_/g, "/"),
    "base64"
  ).toString("utf8");
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export function createSessionToken(
  userId: string,
  role: SessionPayload["role"],
  sessionVersion: number
): string {
  const payload: SessionPayload = {
    userId,
    role,
    sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string
): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) {
      return null;
    }

    const [encodedPayload, signature] = parts;
    if (!encodedPayload || !signature) {
      return null;
    }

    const expectedSignature = sign(encodedPayload);
    const received = Buffer.from(signature, "utf8");
    const expected = Buffer.from(expectedSignature, "utf8");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const payload: unknown = JSON.parse(
      base64UrlDecode(encodedPayload)
    );

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("userId" in payload) ||
      typeof payload.userId !== "string" ||
      !payload.userId.trim() ||
      !("role" in payload) ||
      !["TUTOR", "STUDENT", "PARENT"].includes(
        payload.role as string
      ) ||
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

    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
};

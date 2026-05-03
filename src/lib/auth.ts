import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const secretKey = process.env.JWT_SECRET || "default_secret";
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ["HS256"],
  });
  return payload;
}

export async function setSession(userId: string) {
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ userId, expires });

  const cookieStore = await cookies();
  cookieStore.set("session", session, {
    expires,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch (error) {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set("session", "", {
    expires: new Date(0),
    httpOnly: true,
  });
}

export async function setChallengeCookie(challenge: string) {
  const cookieStore = await cookies();
  cookieStore.set("webauthn_challenge", challenge, {
    httpOnly: true,
    maxAge: 300, // 5 minutes
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
}

export async function getChallengeCookie() {
  const cookieStore = await cookies();
  return cookieStore.get("webauthn_challenge")?.value;
}

export async function clearChallengeCookie() {
  const cookieStore = await cookies();
  cookieStore.set("webauthn_challenge", "", {
    maxAge: 0,
    httpOnly: true,
  });
}

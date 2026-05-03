import { NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { getChallengeCookie, clearChallengeCookie, setSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username, response } = body;

    if (!username || !response) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const expectedChallenge = await getChallengeCookie();
    if (!expectedChallenge) {
      return NextResponse.json({ error: "Session expired" }, { status: 400 });
    }

    const rpID = process.env.RP_ID || "localhost";
    const origin = process.env.NODE_ENV === "production" ? `https://${rpID}` : `http://localhost:3000`;

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified && verification.registrationInfo) {
      const { credential } = verification.registrationInfo;

      await connectToDatabase();
      
      const newUser = await User.create({
        username,
        credentials: [{
          credentialID: credential.id,
          publicKey: Buffer.from(credential.publicKey).toString('base64url'),
          counter: credential.counter,
          transports: response.response.transports || [],
        }]
      });

      await clearChallengeCookie();
      await setSession(newUser._id.toString());

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || "Server error" }, { status: 500 });
  }
}

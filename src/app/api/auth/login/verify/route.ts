import { NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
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

    await connectToDatabase();
    const user = await User.findOne({ username });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const authenticator = user.credentials.find(
      (cred) => cred.credentialID === response.id
    );

    if (!authenticator) {
      return NextResponse.json({ error: "Authenticator not registered" }, { status: 400 });
    }

    const rpID = process.env.RP_ID || "localhost";
    const origin = process.env.NODE_ENV === "production" ? `https://${rpID}` : `http://localhost:3000`;

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: authenticator.credentialID,
        publicKey: Buffer.from(authenticator.publicKey, 'base64url'),
        counter: authenticator.counter,
      },
    });

    if (verification.verified && verification.authenticationInfo) {
      const { newCounter } = verification.authenticationInfo;

      // Update counter
      await User.updateOne(
        { _id: user._id, "credentials.credentialID": authenticator.credentialID },
        { $set: { "credentials.$.counter": newCounter } }
      );

      await clearChallengeCookie();
      await setSession(user._id.toString());

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || "Server error" }, { status: 500 });
  }
}

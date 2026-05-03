import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { setChallengeCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username } = body;

    if (!username) {
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    await connectToDatabase();
    
    const user = await User.findOne({ username });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const rpID = process.env.RP_ID || "localhost";
    
    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: user.credentials.map(cred => ({
        id: cred.credentialID,
        transports: cred.transports as any,
      })),
      userVerification: "preferred",
    });

    await setChallengeCookie(options.challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate options" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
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
    
    // Check if user already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return NextResponse.json({ error: "Username already taken" }, { status: 400 });
    }

    const rpID = process.env.RP_ID || "localhost";
    
    const options = await generateRegistrationOptions({
      rpName: "Real-Time Polling App",
      rpID,
      userID: new TextEncoder().encode(username),
      userName: username,
      attestationType: "none",
      excludeCredentials: [],
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
    });

    await setChallengeCookie(options.challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate options" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Poll } from "@/models/Poll";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    await connectToDatabase();
    const polls = await Poll.find().sort({ createdAt: -1 }).limit(50);
    return NextResponse.json({ polls });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch polls" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, options } = body;

    if (!title || !options || !Array.isArray(options) || options.length < 2 || options.length > 10) {
      return NextResponse.json({ error: "Invalid poll data. Title and 2-10 options are required." }, { status: 400 });
    }

    // Check for duplicate options
    const optionTexts = options.map((opt: string) => opt.trim().toLowerCase());
    const uniqueOptions = new Set(optionTexts);
    if (uniqueOptions.size !== options.length) {
      return NextResponse.json({ error: "Duplicate options are not allowed" }, { status: 400 });
    }

    await connectToDatabase();
    
    const newPoll = await Poll.create({
      title: title.trim(),
      creatorId: session.userId,
      options: options.map((opt: string) => ({ text: opt.trim(), votes: 0 })),
      totalVotes: 0,
    });

    return NextResponse.json({ poll: newPoll }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create poll" }, { status: 500 });
  }
}

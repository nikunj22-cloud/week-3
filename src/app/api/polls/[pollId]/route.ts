import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Poll } from "@/models/Poll";
import mongoose from "mongoose";

export async function GET(req: Request, { params }: { params: Promise<{ pollId: string }> }) {
  try {
    const resolvedParams = await params;
    const { pollId } = resolvedParams;

    if (!mongoose.Types.ObjectId.isValid(pollId)) {
      return NextResponse.json({ error: "Invalid poll ID" }, { status: 400 });
    }

    await connectToDatabase();
    
    // Using populate if we wanted to show creator info, but let's keep it simple
    const poll = await Poll.findById(pollId).select("-voters"); // Hide voters array from public API

    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    return NextResponse.json({ poll });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch poll" }, { status: 500 });
  }
}

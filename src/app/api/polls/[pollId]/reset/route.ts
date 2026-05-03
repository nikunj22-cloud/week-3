import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Poll } from "@/models/Poll";
import { getSession } from "@/lib/auth";
import mongoose from "mongoose";

export async function POST(req: Request, { params }: { params: Promise<{ pollId: string }> }) {
  try {
    const resolvedParams = await params;
    const session = await getSession();
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { pollId } = resolvedParams;
    if (!mongoose.Types.ObjectId.isValid(pollId)) {
      return NextResponse.json({ error: "Invalid poll ID" }, { status: 400 });
    }

    await connectToDatabase();

    const poll = await Poll.findById(pollId);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    if (poll.creatorId.toString() !== session.userId) {
      return NextResponse.json({ error: "Forbidden. Only creator can reset this poll." }, { status: 403 });
    }

    // Reset votes
    poll.options.forEach((opt) => {
      opt.votes = 0;
    });
    poll.totalVotes = 0;
    poll.voters = [];
    poll.isClosed = false;

    await poll.save();

    const updatedPollData = {
      _id: poll._id,
      title: poll.title,
      totalVotes: poll.totalVotes,
      options: poll.options,
      isClosed: poll.isClosed
    };

    if ((global as any).io) {
      (global as any).io.to(`poll_${pollId}`).emit("poll_updated", updatedPollData);
    }

    return NextResponse.json({ success: true, poll: updatedPollData });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to reset poll" }, { status: 500 });
  }
}

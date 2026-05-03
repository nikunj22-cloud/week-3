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
      return NextResponse.json({ error: "Unauthorized. You must be logged in to vote." }, { status: 401 });
    }

    const { pollId } = resolvedParams;
    if (!mongoose.Types.ObjectId.isValid(pollId)) {
      return NextResponse.json({ error: "Invalid poll ID" }, { status: 400 });
    }

    const body = await req.json();
    const { optionId } = body;

    if (!optionId || !mongoose.Types.ObjectId.isValid(optionId)) {
      return NextResponse.json({ error: "Invalid option ID" }, { status: 400 });
    }

    await connectToDatabase();

    const poll = await Poll.findById(pollId);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    if (poll.isClosed) {
      return NextResponse.json({ error: "Poll is closed" }, { status: 400 });
    }

    // Check if user has already voted
    const hasVoted = poll.voters.some((voterId) => voterId.toString() === session.userId);
    if (hasVoted) {
      return NextResponse.json({ error: "You have already voted" }, { status: 400 });
    }

    // Check if option exists
    const optionIndex = poll.options.findIndex((opt) => opt._id.toString() === optionId);
    if (optionIndex === -1) {
      return NextResponse.json({ error: "Option not found in this poll" }, { status: 400 });
    }

    // Update poll: increment option vote, add user to voters, increment total votes
    poll.options[optionIndex].votes += 1;
    poll.voters.push(new mongoose.Types.ObjectId(session.userId));
    poll.totalVotes += 1;

    await poll.save();

    // Prepare updated poll data to emit
    const updatedPollData = {
      _id: poll._id,
      title: poll.title,
      totalVotes: poll.totalVotes,
      options: poll.options,
      isClosed: poll.isClosed
    };

    // Emit socket.io event
    if ((global as any).io) {
      (global as any).io.to(`poll_${pollId}`).emit("poll_updated", updatedPollData);
    }

    return NextResponse.json({ success: true, poll: updatedPollData });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to vote" }, { status: 500 });
  }
}

"use client";

import { useEffect, useState, use } from "react";
import { usePollStore } from "@/store/usePollStore";
import { useAuthStore } from "@/store/useAuthStore";
import { motion } from "framer-motion";
import { CheckCircle2, Lock, Loader2, RotateCcw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export default function PollDetails({ params }: { params: Promise<{ pollId: string }> }) {
  const resolvedParams = use(params);
  const pollId = resolvedParams.pollId;
  const { currentPoll, setCurrentPoll, connectSocket, disconnectSocket, isConnected } = usePollStore();
  const { user, isAuthenticated } = useAuthStore();
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [isVoting, setIsVoting] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isAdminActionLoading, setIsAdminActionLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Fetch initial poll data
    fetch(`/api/polls/${pollId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.poll) {
          setCurrentPoll(data.poll);
        } else {
          setError(data.error || "Failed to load poll");
        }
        setIsLoading(false);
      })
      .catch(() => {
        setError("Failed to load poll");
        setIsLoading(false);
      });

    // Connect to socket for live updates
    connectSocket(pollId);

    return () => {
      disconnectSocket(pollId);
    };
  }, [pollId, setCurrentPoll, connectSocket, disconnectSocket]);

  const handleVote = async () => {
    if (!selectedOption) return;
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    setIsVoting(true);
    setError("");

    try {
      const res = await fetch(`/api/polls/${pollId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId: selectedOption }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to vote");
      
      // Update local state is handled by socket, but we can do it optimistically or just wait
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsVoting(false);
    }
  };

  const handleAdminAction = async (action: 'close' | 'reset') => {
    if (!confirm(`Are you sure you want to ${action} this poll?`)) return;
    
    setIsAdminActionLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/polls/${pollId}/${action}`, {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to ${action} poll`);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsAdminActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error && !currentPoll) {
    return (
      <div className="text-center py-20">
        <div className="text-red-400 mb-4">{error}</div>
        <button onClick={() => router.push("/")} className="text-indigo-400 hover:underline">
          Go back home
        </button>
      </div>
    );
  }

  if (!currentPoll) return null;

  const isCreator = user && currentPoll.creatorId === user._id;

  return (
    <div className="max-w-3xl mx-auto w-full py-8">
      <div className="bg-gray-900/50 p-6 sm:p-8 rounded-2xl border border-white/10 shadow-2xl backdrop-blur-sm">
        <div className="flex items-start justify-between mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
            {currentPoll.title}
          </h1>
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`}></span>
              Live
            </span>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        {currentPoll.isClosed && (
          <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 p-4 rounded-lg mb-8">
            <Lock className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">This poll has been closed by the creator. Voting is disabled.</p>
          </div>
        )}

        <div className="space-y-4 mb-8">
          {currentPoll.options.map((option: any) => {
            const percentage = currentPoll.totalVotes === 0 ? 0 : Math.round((option.votes / currentPoll.totalVotes) * 100);
            const isSelected = selectedOption === option._id;

            return (
              <div
                key={option._id}
                onClick={() => !currentPoll.isClosed && setSelectedOption(option._id)}
                className={`relative overflow-hidden rounded-xl border transition-all ${currentPoll.isClosed ? 'cursor-default opacity-90' : 'cursor-pointer hover:border-indigo-500/50'} ${isSelected ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-white/10 bg-black/30'}`}
              >
                {/* Animated Background Bar */}
                <motion.div
                  className="absolute inset-y-0 left-0 bg-indigo-600/20"
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
                
                <div className="relative p-4 flex items-center justify-between z-10">
                  <div className="flex items-center gap-3">
                    {!currentPoll.isClosed && (
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-gray-500'}`}>
                        {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                      </div>
                    )}
                    <span className={`font-medium ${isSelected ? 'text-white' : 'text-gray-200'}`}>
                      {option.text}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm font-medium text-gray-400 shrink-0 pl-4">
                    <span>{option.votes} votes</span>
                    <span className="w-12 text-right">{percentage}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/5">
          <div className="text-gray-400 font-medium">
            Total Votes: <span className="text-white">{currentPoll.totalVotes}</span>
          </div>

          {!currentPoll.isClosed && (
            <button
              onClick={handleVote}
              disabled={isVoting || !selectedOption}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
            >
              {isVoting ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Submit Vote
                </>
              )}
            </button>
          )}
        </div>

        {isCreator && (
          <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-end gap-3">
            {!currentPoll.isClosed && (
              <button
                onClick={() => handleAdminAction('close')}
                disabled={isAdminActionLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-yellow-500 hover:bg-yellow-500/10 rounded-lg transition-colors border border-yellow-500/20"
              >
                <XCircle size={16} /> Close Poll
              </button>
            )}
            <button
              onClick={() => handleAdminAction('reset')}
              disabled={isAdminActionLoading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-400/10 rounded-lg transition-colors border border-red-400/20"
            >
              <RotateCcw size={16} /> Reset Votes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Users, ChevronRight } from "lucide-react";

export default function Home() {
  const [pollsData, setPollsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/polls")
      .then((res) => res.json())
      .then((data) => {
        if (data.polls) setPollsData(data.polls);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, []);

  return (
    <div className="flex flex-col gap-8 py-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
            Live Polls
          </h1>
          <p className="text-gray-400 mt-1">Vote in real-time or create your own poll.</p>
        </div>
        <Link
          href="/polls/new"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-500/20"
        >
          Create Poll
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-gray-900/50 rounded-xl p-6 border border-white/5 animate-pulse h-40"></div>
          ))}
        </div>
      ) : pollsData.length === 0 ? (
        <div className="text-center py-20 bg-gray-900/30 rounded-xl border border-white/5">
          <BarChart3 className="mx-auto h-12 w-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-gray-300">No polls found</h3>
          <p className="text-gray-500 mt-1">Be the first one to create a poll!</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pollsData.map((poll) => (
            <Link
              key={poll._id}
              href={`/polls/${poll._id}`}
              className="bg-gray-900/50 hover:bg-gray-800/80 rounded-xl p-6 border border-white/5 hover:border-white/10 transition-all group flex flex-col"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="font-semibold text-lg line-clamp-2 leading-tight group-hover:text-indigo-400 transition-colors">
                  {poll.title}
                </h3>
                {poll.isClosed && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-red-500/20 text-red-400 rounded-md shrink-0 ml-2">
                    Closed
                  </span>
                )}
              </div>
              
              <div className="mt-auto pt-4 flex items-center justify-between text-sm text-gray-500 border-t border-white/5">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Users size={14} />
                    <span>{poll.totalVotes} votes</span>
                  </div>
                </div>
                <div className="flex items-center text-indigo-500/0 group-hover:text-indigo-400 transition-colors">
                  <ChevronRight size={16} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

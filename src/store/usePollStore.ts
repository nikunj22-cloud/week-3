import { create } from "zustand";
import { io, Socket } from "socket.io-client";

interface PollState {
  currentPoll: any | null;
  socket: Socket | null;
  isConnected: boolean;
  connectSocket: (pollId: string) => void;
  disconnectSocket: (pollId: string) => void;
  setCurrentPoll: (poll: any) => void;
  updatePoll: (poll: any) => void;
}

export const usePollStore = create<PollState>((set, get) => ({
  currentPoll: null,
  socket: null,
  isConnected: false,
  setCurrentPoll: (poll) => set({ currentPoll: poll }),
  updatePoll: (poll) => {
    const current = get().currentPoll;
    if (current && current._id === poll._id) {
      set({ currentPoll: poll });
    }
  },
  connectSocket: (pollId) => {
    let socket = get().socket;
    if (!socket) {
      socket = io(); // Connects to the same host
      set({ socket });

      socket.on("connect", () => {
        set({ isConnected: true });
      });

      socket.on("disconnect", () => {
        set({ isConnected: false });
      });

      socket.on("poll_updated", (updatedPoll) => {
        get().updatePoll(updatedPoll);
      });
    }

    socket.emit("join_poll", pollId);
  },
  disconnectSocket: (pollId) => {
    const socket = get().socket;
    if (socket) {
      socket.emit("leave_poll", pollId);
    }
  }
}));

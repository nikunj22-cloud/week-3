"use client";

import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import { useEffect } from "react";
import { LogOut, PlusCircle, LayoutDashboard } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const { user, isAuthenticated, checkAuth, logout } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <nav className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
          RealTimePoll
        </Link>

        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <span className="text-sm text-gray-400 hidden sm:block">
                Welcome, {user?.username}
              </span>
              <Link
                href="/polls/new"
                className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors"
              >
                <PlusCircle size={18} />
                <span className="hidden sm:inline">New Poll</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-gray-300 hover:text-white transition-colors">
                Login
              </Link>
              <Link href="/register" className="text-sm bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md transition-colors">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

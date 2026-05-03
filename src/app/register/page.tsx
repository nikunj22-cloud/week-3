"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Fingerprint, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

export default function Register() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { checkAuth } = useAuthStore();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // 1. Get options from server
      const optionsRes = await fetch("/api/auth/register/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      const options = await optionsRes.json();
      if (!optionsRes.ok) throw new Error(options.error || "Failed to get options");

      // 2. Pass options to authenticator
      const attResp = await startRegistration(options);

      // 3. Send response back to server for verification
      const verifyRes = await fetch("/api/auth/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, response: attResp }),
      });

      const verification = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verification.error || "Failed to verify registration");

      if (verification.success) {
        await checkAuth();
        router.push("/");
      }
    } catch (err: any) {
      setError(err.message || "Registration failed. Try using a passkey compatible device.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-12">
      <div className="bg-gray-900/50 p-8 rounded-2xl border border-white/10 w-full max-w-md shadow-2xl backdrop-blur-sm">
        <div className="text-center mb-8">
          <div className="bg-indigo-500/10 p-3 rounded-full w-fit mx-auto mb-4 border border-indigo-500/20">
            <Fingerprint className="w-8 h-8 text-indigo-400" />
          </div>
          <h2 className="text-2xl font-bold">Create Account</h2>
          <p className="text-gray-400 mt-2 text-sm">Register with a Passkey (Touch ID, Face ID, or Security Key)</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              placeholder="e.g. johndoe"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !username}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2.5 font-medium transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Register with Passkey"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

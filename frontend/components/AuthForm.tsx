"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { supabase } from "@/lib/supabase";

export default function AuthForm({
  mode
}: {
  mode: "login" | "register";
}) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = new FormData(e.currentTarget);

    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));

    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (isRegister) {
        const name = String(form.get("name")).trim();

        if (!name) {
          throw new Error("Name is required");
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              role: form.get("role")
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/dashboard");
        } else {
          setMessage("Check your email to confirm your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        router.replace("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 p-3";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-xl bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold">
          {isRegister ? "Create account" : "Welcome back"}
        </h1>

        {isRegister && (
          <input
            name="name"
            placeholder="Full name"
            maxLength={100}
            className={inputClass}
            required
          />
        )}

        <input
          name="email"
          type="email"
          placeholder="Email address"
          className={inputClass}
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          minLength={isRegister ? 8 : undefined}
          className={inputClass}
          required
        />

        {isRegister && (
          <select name="role" className={inputClass}>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
          </select>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        {message && (
          <p className="text-sm text-green-600">{message}</p>
        )}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 text-white disabled:opacity-50"
        >
          {loading
            ? "Please wait..."
            : isRegister
              ? "Register"
              : "Login"}
        </button>

        <p className="text-center text-sm">
          {isRegister ? "Already registered? " : "New user? "}

          <Link
            href={isRegister ? "/login" : "/register"}
            className="text-blue-600"
          >
            {isRegister ? "Login" : "Register"}
          </Link>
        </p>
      </form>
    </main>
  );
}
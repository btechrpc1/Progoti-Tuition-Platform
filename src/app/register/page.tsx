"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Role = "Tutor" | "Student" | "Parent";
type ApiRole = "TUTOR" | "STUDENT" | "PARENT";

const roles: { name: Role; icon: string; description: string }[] = [
  {
    name: "Tutor",
    icon: "👨‍🏫",
    description: "Manage students, batches, classes and fees",
  },
  {
    name: "Student",
    icon: "🎓",
    description: "Find tutors, join classes and track learning",
  },
  {
    name: "Parent",
    icon: "👨‍👩‍👧",
    description: "Monitor your child's tuition and progress",
  },
];

const roleMap: Record<Role, ApiRole> = {
  Tutor: "TUTOR",
  Student: "STUDENT",
  Parent: "PARENT",
};

export default function RegisterPage() {
  const router = useRouter();

  const [role, setRole] = useState<Role>("Tutor");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name,
          phone,
          email,
          password,
          role: roleMap[role],
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || "Registration failed. Please try again.");
        return;
      }

      router.replace("/login");
    } catch (error) {
      console.error("REGISTER REQUEST FAILED:", error);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center p-5 md:p-10">
        <div className="grid w-full overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="hidden bg-slate-900 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
            <div>
              <p className="text-2xl font-black">
                Tuition<span className="text-teal-400">Hub</span>
              </p>

              <div className="mt-24">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-400">
                  Join the platform
                </p>

                <h1 className="mt-5 text-4xl font-black leading-tight xl:text-5xl">
                  One platform.
                  <br />
                  Every tuition need.
                </h1>

                <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
                  Connect tutors, students and parents with a structured,
                  transparent tuition experience.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-lg font-black">Tutor</p>
                <p className="mt-1 text-xs text-slate-400">Teach & manage</p>
              </div>

              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-lg font-black">Student</p>
                <p className="mt-1 text-xs text-slate-400">Learn & grow</p>
              </div>

              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-lg font-black">Parent</p>
                <p className="mt-1 text-xs text-slate-400">Stay informed</p>
              </div>
            </div>
          </section>

          <section className="p-7 md:p-10 xl:p-14">
            <div className="mb-8 lg:hidden">
              <p className="text-2xl font-black">
                Tuition<span className="text-teal-700">Hub</span>
              </p>
            </div>

            <div className="max-w-xl">
              <p className="text-sm font-bold text-teal-700">GET STARTED</p>

              <h2 className="mt-2 text-3xl font-black">
                Create your account
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Choose how you want to use TuitionHub.
              </p>

              <div className="mt-7 grid gap-3">
                {roles.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setRole(item.name)}
                    className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      role === item.name
                        ? "border-teal-600 bg-teal-50 ring-2 ring-teal-100"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                      {item.icon}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-slate-900">
                        {item.name}
                      </span>

                      <span className="mt-1 block text-xs leading-5 text-slate-500">
                        {item.description}
                      </span>
                    </span>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                        role === item.name
                          ? "border-teal-600 bg-teal-600 text-xs text-white"
                          : "border-slate-300"
                      }`}
                    >
                      {role === item.name ? "✓" : ""}
                    </span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="name"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Full name
                    </label>

                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Phone number
                    </label>

                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Create password
                  </label>

                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-teal-700 px-4 py-3.5 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? "Creating account..."
                    : `Create ${role} account`}
                </button>
              </form>

              <p className="mt-7 text-center text-sm text-slate-500">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-teal-700 hover:text-teal-800"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

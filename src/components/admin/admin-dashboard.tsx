"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Achievement = {
  id: string;
  category: string;
  title: string;
  institution: string | null;
  examName: string | null;
  year: number | null;
  result: string | null;
  description: string | null;
  verificationStatus: string;
  createdAt: string;
  hasEvidence: boolean;
  tutor: { id: string; name: string; email: string } | null;
};

type AdminOverview = {
  users: {
    total: number;
    tutors: number;
    students: number;
    parents: number;
    admins: number;
    tutorProfiles: number;
    studentProfiles: number;
    parentProfiles: number;
  };
  profileHealth: {
    status: "HEALTHY" | "ATTENTION_REQUIRED";
    totalRoleUsers: number;
    usersWithProfile: number;
    missingProfiles: number;
    byRole: {
      tutors: number;
      students: number;
      parents: number;
    };
  };
  academics: {
    totalBatches: number;
    activeBatches: number;
    attendance: {
      totalRecords: number;
      present: number;
      absent: number;
    };
  };
  achievements: {
    pending: number;
    verified: number;
    unverified: number;
  };
  payments: {
    total: number;
    pending: number;
    confirmed: number;
    rejected: number;
  };
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  createdAt: string;
};

type UserRoleFilter = "ALL" | "TUTOR" | "STUDENT" | "PARENT" | "ADMIN";

type AdminUsersResult = {
  success?: boolean;
  error?: string;
  users?: AdminUser[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

type AdminUserProfileResult = {
  success?: boolean;
  error?: string;
  user?: AdminUser & { updatedAt?: string };
  profile?: Record<string, unknown> | null;
};

type ApiResult = {
  success?: boolean;
  error?: string;
  achievements?: Achievement[];
  signedUrl?: string;
};

export default function AdminDashboard() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activeView, setActiveView] = useState<"overview" | "reviews">("overview");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showUsers, setShowUsers] = useState(false);
  const [userRole, setUserRole] = useState<UserRoleFilter>("ALL");
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userTotalPages, setUserTotalPages] = useState(0);
  const [usersLoading, setUsersLoading] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUserProfile, setSelectedUserProfile] =
    useState<AdminUserProfileResult | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");


  const loadOverview = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/overview", {
        credentials: "include",
        cache: "no-store",
      });
      const data: { success?: boolean; error?: string; overview?: AdminOverview } =
        await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        setOverview(null);
        return;
      }
      if (!response.ok || !data.success || !data.overview) {
        throw new Error(data.error || "Unable to load Admin overview.");
      }
      setOverview(data.overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load Admin overview.");
    }
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/achievements", {
        credentials: "include",
        cache: "no-store",
      });
      const data: ApiResult = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        setAchievements([]);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load the review queue.");
      }

      setLoggedIn(true);
      setAchievements(data.achievements || []);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the queue.");
    } finally {
      setLoading(false);
    }
  }, [loadOverview]);


  const loadUsers = useCallback(async (
    role: UserRoleFilter,
    search: string,
    page: number,
  ) => {
    setUsersLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        role: role === "ALL" ? "" : role,
        search: search.trim(),
        page: String(page),
        pageSize: "10",
      });

      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data: AdminUsersResult = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        setUsers([]);
        throw new Error("Your Admin session expired. Please sign in again.");
      }
      if (!response.ok || !data.success || !data.pagination) {
        throw new Error(data.error || "Unable to load users.");
      }

      setUsers(data.users || []);
      setUserTotal(data.pagination.total);
      setUserTotalPages(data.pagination.totalPages);
      setUserPage(data.pagination.page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  function openUsers(role: UserRoleFilter) {
    setShowUsers(true);
    setUserRole(role);
    setUserSearch("");
    setUserPage(1);
    setSelectedUserId("");
    setSelectedUserProfile(null);
    setProfileError("");
    void loadUsers(role, "", 1);
  }

  async function viewUserProfile(userId: string) {
    setSelectedUserId(userId);
    setSelectedUserProfile(null);
    setProfileError("");
    setProfileLoading(true);

    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(userId)}`,
        { credentials: "include", cache: "no-store" },
      );
      const data: AdminUserProfileResult = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        throw new Error("Admin session expired. Please sign in again.");
      }
      if (!response.ok || !data.success || !data.user) {
        throw new Error(data.error || "Unable to load this user profile.");
      }

      setSelectedUserProfile(data);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Unable to load this user profile.",
      );
    } finally {
      setProfileLoading(false);
    }
  }

  async function updateUserStatus(user: AdminUser) {
    if (user.role === "ADMIN" || user.status === "DELETED" || statusUpdatingId) return;

    const nextStatus = user.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const action = nextStatus === "SUSPENDED" ? "suspend" : "reactivate";

    if (!window.confirm(`Are you sure you want to ${action} ${user.name}'s account?`)) {
      return;
    }

    setStatusUpdatingId(user.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(user.id)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data: { success?: boolean; error?: string } = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        throw new Error("Admin session expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to update account status.");
      }

      setNotice(
        nextStatus === "SUSPENDED"
          ? `${user.name}'s account has been suspended.`
          : `${user.name}'s account has been reactivated.`
      );

      await loadUsers(userRole, userSearch, userPage);

      if (selectedUserId === user.id) {
        await viewUserProfile(user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update account status.");
    } finally {
      setStatusUpdatingId("");
    }
  }

  async function deleteUser(user: AdminUser) {
    if (
      user.role === "ADMIN" ||
      user.status === "DELETED" ||
      statusUpdatingId
    ) return;

    const confirmed = window.confirm(
      `Move ${user.name}'s account to Deleted? They will lose sign-in access. Their academic, payment and message records will be retained.`
    );
    if (!confirmed) return;

    setStatusUpdatingId(user.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(user.id)}/delete`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data: { success?: boolean; error?: string } = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        throw new Error("Admin session expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete account.");
      }

      setNotice(`${user.name}'s account was moved to Deleted. Historical records are retained.`);
      await loadUsers(userRole, userSearch, userPage);

      if (selectedUserId === user.id) {
        await viewUserProfile(user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete account.");
    } finally {
      setStatusUpdatingId("");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadQueue();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadQueue]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ identifier, password }),
      });
      const data: ApiResult = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Admin login failed.");
      }

      setPassword("");
      setLoggedIn(true);
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin login failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to end the Admin session.");
      setLoggedIn(false);
      setAchievements([]);
      setOverview(null);
      setPassword("");
      setNotice("You have signed out.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
    } finally {
      setLoading(false);
    }
  }

  async function openCertificate(id: string) {
    setActiveId(id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/achievements/${encodeURIComponent(id)}/certificate`,
        { credentials: "include", cache: "no-store" }
      );
      const data: ApiResult = await response.json();

      if (!response.ok || !data.success || !data.signedUrl) {
        throw new Error(data.error || "Unable to access the certificate.");
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Certificate access failed.");
    } finally {
      setActiveId("");
    }
  }

  async function reviewAchievement(id: string, status: "VERIFIED" | "UNVERIFIED") {
    const note = notes[id]?.trim() || "";
    if (status === "UNVERIFIED" && !note) {
      setError("Please add a review note before rejecting an achievement.");
      return;
    }

    const action = status === "VERIFIED" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${action} this achievement?`)) {
      return;
    }

    setActiveId(id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/achievements/${encodeURIComponent(id)}/verification`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status, note }),
        }
      );
      const data: ApiResult = await response.json();

      if (response.status === 401) {
        setLoggedIn(false);
        throw new Error("Your Admin session expired. Please sign in again.");
      }
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save the review decision.");
      }

      setNotice(status === "VERIFIED" ? "Achievement approved and audited." : "Achievement rejected and audited.");
      setNotes((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed.");
    } finally {
      setActiveId("");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-8">
          <div>
            <p className="text-xl font-black tracking-tight">
              Tuition<span className="text-teal-400">Hub</span>
              <span className="ml-2 text-sm font-medium text-slate-400">Admin</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">Trust & verification console</p>
          </div>
          {loggedIn && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              Sign out
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        {(error || notice) && (
          <div
            role={error ? "alert" : "status"}
            className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-teal-200 bg-teal-50 text-teal-900"
            }`}
          >
            {error || notice}
          </div>
        )}

        {!loggedIn ? (
          <section className="mx-auto mt-8 max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm md:mt-16 md:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Restricted access
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight">Admin sign in</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Sign in with your authorised Admin account to review tutor achievements.
            </p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div>
                <label htmlFor="admin-identifier" className="mb-2 block text-sm font-semibold">
                  Email or phone
                </label>
                <input
                  id="admin-identifier"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  placeholder="Admin email or phone"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  placeholder="Enter Admin password"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-teal-700 px-4 py-3.5 font-bold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign in securely"}
              </button>
            </form>
            <p className="mt-5 text-xs leading-5 text-slate-400">
              Admin privileges are checked on the server for every protected request.
            </p>
          </section>
        ) : (
          <>
            <nav aria-label="Admin sections" className="mb-8 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
              <button
                type="button"
                onClick={() => setActiveView("overview")}
                aria-current={activeView === "overview" ? "page" : undefined}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  activeView === "overview"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveView("reviews")}
                aria-current={activeView === "reviews" ? "page" : undefined}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  activeView === "reviews"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Achievement reviews
                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                  {achievements.length}
                </span>
              </button>
              <div className="ml-auto flex items-center">
                <button
                  type="button"
                  onClick={() => void (activeView === "overview" ? loadOverview() : loadQueue())}
                  disabled={loading}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </nav>

            {activeView === "overview" ? (
              <div>
                <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                  <div>
                    <p className="text-sm font-bold tracking-wider text-teal-700">PLATFORM COMMAND CENTER</p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">
                      Admin Overview
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                      Monitor platform users, academic activity, tutor trust and payment workflow from one place.
                    </p>
                  </div>
                  {overview && (
                    <p className="text-xs text-slate-400">
                      Updated {new Date().toLocaleTimeString()}
                    </p>
                  )}
                </section>

                {!overview ? (
                  <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8">
                    <p className="font-semibold text-slate-700">Loading platform overview…</p>
                    <p className="mt-2 text-sm text-slate-500">
                      If the data does not appear, use Refresh or sign in again.
                    </p>
                  </div>
                ) : (
                  <>
                    <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {[
                        { label: "Total users", value: overview.users.total, detail: `${overview.users.admins} admins`, tone: "border-slate-200", role: "ALL" as UserRoleFilter },
                        { label: "Tutors", value: overview.users.tutors, detail: `${overview.users.tutorProfiles} tutor profiles`, tone: "border-teal-200", role: "TUTOR" as UserRoleFilter },
                        { label: "Students", value: overview.users.students, detail: `${overview.users.studentProfiles} student profiles`, tone: "border-sky-200", role: "STUDENT" as UserRoleFilter },
                        { label: "Parents", value: overview.users.parents, detail: `${overview.users.parentProfiles} parent profiles`, tone: "border-violet-200", role: "PARENT" as UserRoleFilter },
                      ].map((metric) => (
                        <button
                          key={metric.label}
                          type="button"
                          onClick={() => openUsers(metric.role)}
                          aria-label={`View ${metric.label.toLowerCase()}`}
                          className={`rounded-2xl border ${metric.tone} bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2`}
                        >
                          <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                          <p className="mt-3 text-3xl font-black tracking-tight tabular-nums">{metric.value.toLocaleString()}</p>
                          <p className="mt-2 text-xs text-slate-400">{metric.detail}</p>
                          <p className="mt-3 text-xs font-bold text-teal-700">View users →</p>
                        </button>
                      ))}
                    </section>

                    <section
                      aria-labelledby="profile-health-heading"
                      className={`mt-6 rounded-2xl border p-5 shadow-sm ${
                        overview.profileHealth.status === "HEALTHY"
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-amber-300 bg-amber-50"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                            Data integrity
                          </p>
                          <h2
                            id="profile-health-heading"
                            className="mt-1 text-lg font-black text-slate-900"
                          >
                            {overview.profileHealth.status === "HEALTHY"
                              ? "All profiles consistent"
                              : "Profile attention required"}
                          </h2>
                          <p className="mt-1 text-sm text-slate-700">
                            {overview.profileHealth.usersWithProfile} of{" "}
                            {overview.profileHealth.totalRoleUsers} tutor,
                            student and parent accounts have matching profiles.
                          </p>
                        </div>
                        <div
                          role="status"
                          className="rounded-xl bg-white/80 px-4 py-3 text-sm font-bold text-slate-800"
                        >
                          {overview.profileHealth.missingProfiles} missing
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3">
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-xs text-slate-500">Tutors missing</p>
                          <p className="mt-1 text-xl font-black">
                            {overview.profileHealth.byRole.tutors}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-xs text-slate-500">Students missing</p>
                          <p className="mt-1 text-xl font-black">
                            {overview.profileHealth.byRole.students}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-xs text-slate-500">Parents missing</p>
                          <p className="mt-1 text-xl font-black">
                            {overview.profileHealth.byRole.parents}
                          </p>
                        </div>
                      </div>
                    </section>

                    {showUsers && (
                      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                          <div>
                            <h2 className="text-xl font-black">User Management</h2>
                            <p className="mt-1 text-sm text-slate-500">
                              Search accounts and filter by platform role.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowUsers(false)}
                            className="self-start rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                          >
                            Close
                          </button>
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="admin-user-role" className="mb-1.5 block text-sm font-semibold">Role</label>
                            <select
                              id="admin-user-role"
                              value={userRole}
                              disabled={usersLoading}
                              onChange={(event) => {
                                const role = event.target.value as UserRoleFilter;
                                setUserRole(role);
                                setUserPage(1);
                                void loadUsers(role, userSearch, 1);
                              }}
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                            >
                              <option value="ALL">All users</option>
                              <option value="TUTOR">Tutors</option>
                              <option value="STUDENT">Students</option>
                              <option value="PARENT">Parents</option>
                              <option value="ADMIN">Admins</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="admin-user-search" className="mb-1.5 block text-sm font-semibold">Search users</label>
                            <input
                              id="admin-user-search"
                              type="search"
                              value={userSearch}
                              placeholder="Name, email, phone or role"
                              onChange={(event) => {
                                const search = event.target.value;
                                setUserSearch(search);
                                setUserPage(1);
                                void loadUsers(userRole, search, 1);
                              }}
                              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                            />
                          </div>
                        </div>

                        <div className="mt-5 overflow-x-auto">
                          <table className="w-full min-w-[760px] text-left text-sm">
                            <thead>
                              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                                <th className="px-3 py-3 font-bold">User</th>
                                <th className="px-3 py-3 font-bold">Phone</th>
                                <th className="px-3 py-3 font-bold">Role</th>
                                <th className="px-3 py-3 font-bold">Status</th>
                                <th className="px-3 py-3 font-bold">Joined</th>
                                <th className="px-3 py-3 font-bold">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {users.map((user) => (
                                <tr key={user.id} className="border-b border-slate-100 last:border-0">
                                  <td className="px-3 py-3">
                                    <p className="font-semibold text-slate-800">{user.name}</p>
                                    <p className="mt-0.5 text-xs text-slate-500">{user.email}</p>
                                  </td>
                                  <td className="px-3 py-3 text-slate-600">{user.phone || "—"}</td>
                                  <td className="px-3 py-3">
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">{user.role}</span>
                                  </td>
                                  <td className="px-3 py-3">
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                      user.status === "DELETED"
                                        ? "bg-slate-200 text-slate-700"
                                        : user.status === "SUSPENDED"
                                          ? "bg-red-100 text-red-700"
                                          : "bg-emerald-100 text-emerald-700"
                                    }`}>
                                      {user.status === "DELETED"
                                        ? "Deleted"
                                        : user.status === "SUSPENDED"
                                          ? "Suspended"
                                          : "Active"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-3 text-slate-600">
                                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                                  </td>
                                  <td className="px-3 py-3">
                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() => void viewUserProfile(user.id)}
                                        className="whitespace-nowrap rounded-lg border border-teal-200 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
                                      >
                                        View Profile
                                      </button>
                                      {user.role !== "ADMIN" && user.status !== "DELETED" && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={statusUpdatingId !== ""}
                                            onClick={() => void updateUserStatus(user)}
                                            className={`whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                                              user.status === "SUSPENDED"
                                                ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                : "border-red-200 text-red-700 hover:bg-red-50"
                                            }`}
                                          >
                                            {statusUpdatingId === user.id
                                              ? "Updating…"
                                              : user.status === "SUSPENDED"
                                                ? "Reactivate"
                                                : "Suspend"}
                                          </button>
                                          <button
                                            type="button"
                                            disabled={statusUpdatingId !== ""}
                                            onClick={() => void deleteUser(user)}
                                            className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                                          >
                                            {statusUpdatingId === user.id ? "Updating…" : "Delete"}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                              {!usersLoading && users.length === 0 && (
                                <tr>
                                  <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                                    No users found for this filter.
                                  </td>
                                </tr>
                              )}
                              {usersLoading && (
                                <tr>
                                  <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                                    Loading users…
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>

                        {selectedUserId && (
                          <section
                            aria-live="polite"
                            className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/50 p-5 sm:p-6"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h3 className="text-lg font-black text-slate-900">
                                  User Profile
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                  Account and role-specific details
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUserId("");
                                  setSelectedUserProfile(null);
                                  setProfileError("");
                                }}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold hover:bg-slate-50"
                              >
                                Close
                              </button>
                            </div>

                            {profileLoading && (
                              <p className="mt-4 text-sm text-slate-600">
                                Loading profile…
                              </p>
                            )}

                            {!profileLoading && profileError && (
                              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                {profileError}
                              </p>
                            )}

                            {!profileLoading && selectedUserProfile?.user && (
                              <>
                                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                  {[
                                    ["Name", selectedUserProfile.user.name],
                                    ["Email", selectedUserProfile.user.email],
                                    ["Phone", selectedUserProfile.user.phone],
                                    ["Role", selectedUserProfile.user.role],
                                    [
                                      "Registered",
                                      selectedUserProfile.user.createdAt
                                        ? new Date(selectedUserProfile.user.createdAt).toLocaleString()
                                        : null,
                                    ],
                                    [
                                      "Last updated",
                                      selectedUserProfile.user.updatedAt
                                        ? new Date(selectedUserProfile.user.updatedAt).toLocaleString()
                                        : null,
                                    ],
                                  ].map(([label, value]) => (
                                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-3">
                                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                        {label}
                                      </p>
                                      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                                        {value || "Not provided"}
                                      </p>
                                    </div>
                                  ))}
                                </div>

                                <h4 className="mt-6 text-sm font-black uppercase tracking-wide text-slate-700">
                                  {selectedUserProfile.user.role} Details
                                </h4>

                                {selectedUserProfile.profile == null && (
                                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                    No profile record exists for this account yet.
                                  </p>
                                )}

                                {selectedUserProfile.profile != null && (
                                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {Object.entries(selectedUserProfile.profile).length === 0 && (
                                      <p className="text-sm text-slate-600">
                                        Profile record exists, but no additional fields are defined.
                                      </p>
                                    )}
                                    {Object.entries(selectedUserProfile.profile).map(([key, value]) => (
                                      <div key={key} className="rounded-xl border border-slate-200 bg-white p-3">
                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                          {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">
                                          {value === null || value === undefined || value === ""
                                            ? "Not provided"
                                            : typeof value === "object"
                                              ? JSON.stringify(value)
                                              : String(value)}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </>
                            )}
                          </section>
                        )}

                        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-slate-500">
                            {userTotal} user{userTotal === 1 ? "" : "s"} · Page {userPage} of {Math.max(1, userTotalPages)}
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={usersLoading || userPage <= 1}
                              onClick={() => void loadUsers(userRole, userSearch, userPage - 1)}
                              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <button
                              type="button"
                              disabled={usersLoading || userPage >= userTotalPages}
                              onClick={() => void loadUsers(userRole, userSearch, userPage + 1)}
                              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      </section>
                    )}

                    <section className="mt-8 grid gap-5 lg:grid-cols-2">
                      <article className="rounded-2xl border border-slate-200 bg-white p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Academic operations</p>
                            <h2 className="mt-2 text-xl font-black">Classes & attendance</h2>
                          </div>
                          <span className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-bold text-teal-800">
                            {overview.academics.activeBatches} active
                          </span>
                        </div>
                        <div className="mt-6 grid grid-cols-2 gap-4">
                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-sm text-slate-500">Total batches</p>
                            <p className="mt-2 text-2xl font-black">{overview.academics.totalBatches}</p>
                          </div>
                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-sm text-slate-500">Attendance records</p>
                            <p className="mt-2 text-2xl font-black">{overview.academics.attendance.totalRecords}</p>
                          </div>
                          <div className="rounded-xl border border-teal-100 p-4">
                            <p className="text-sm text-slate-500">Present</p>
                            <p className="mt-2 text-xl font-bold text-teal-700">{overview.academics.attendance.present}</p>
                          </div>
                          <div className="rounded-xl border border-red-100 p-4">
                            <p className="text-sm text-slate-500">Absent</p>
                            <p className="mt-2 text-xl font-bold text-red-700">{overview.academics.attendance.absent}</p>
                          </div>
                        </div>
                      </article>

                      <article className="rounded-2xl border border-slate-200 bg-white p-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-violet-700">Trust & finance</p>
                        <h2 className="mt-2 text-xl font-black">Verification & payments</h2>
                        <div className="mt-5 space-y-3">
                          <div className="flex items-center justify-between rounded-xl bg-amber-50 p-4">
                            <span className="text-sm font-semibold text-amber-900">Pending achievements</span>
                            <span className="text-xl font-black text-amber-900">{overview.achievements.pending}</span>
                          </div>
                          <div className="flex items-center justify-between rounded-xl bg-teal-50 p-4">
                            <span className="text-sm font-semibold text-teal-900">Verified achievements</span>
                            <span className="text-xl font-black text-teal-900">{overview.achievements.verified}</span>
                          </div>
                          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                            <span className="text-sm font-semibold text-slate-700">Unverified achievements</span>
                            <span className="text-xl font-black">{overview.achievements.unverified}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div className="rounded-xl border border-slate-200 p-4">
                              <p className="text-sm text-slate-500">Payment records</p>
                              <p className="mt-2 text-2xl font-black">{overview.payments.total}</p>
                              <p className="mt-1 text-xs text-slate-400">{overview.payments.pending} pending</p>
                            </div>
                            <div className="rounded-xl border border-slate-200 p-4">
                              <p className="text-sm text-slate-500">Confirmed payments</p>
                              <p className="mt-2 text-2xl font-black">{overview.payments.confirmed}</p>
                              <p className="mt-1 text-xs text-slate-400">{overview.payments.rejected} rejected</p>
                            </div>
                          </div>
                        </div>
                      </article>
                    </section>

                    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Action required</p>
                          <h2 className="mt-2 text-xl font-black">Achievement review queue</h2>
                          <p className="mt-2 text-sm text-slate-500">
                            {achievements.length} item{achievements.length === 1 ? "" : "s"} awaiting review.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveView("reviews")}
                          className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
                        >
                          Open review queue
                        </button>
                      </div>
                    </section>
                  </>
                )}
              </div>
            ) : (
              <>
                <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                  <div>
                    <p className="text-sm font-bold text-teal-700">VERIFICATION WORKSPACE</p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">
                      Achievement reviews
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                      Review tutor-submitted claims, inspect supporting evidence and record a decision.
                      Every decision is saved with an audit entry.
                    </p>
                  </div>
                  <div className="text-sm text-slate-500">
                    {achievements.length} pending review{achievements.length === 1 ? "" : "s"}
                  </div>
                </section>

                <section className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm font-medium text-slate-500">Pending reviews</p>
                    <p className="mt-2 text-3xl font-black tabular-nums">{achievements.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm font-medium text-slate-500">Evidence attached</p>
                    <p className="mt-2 text-3xl font-black tabular-nums">
                      {achievements.filter((item) => item.hasEvidence).length}
                    </p>
                  </div>
                </section>
              </>
            )}

            {activeView === "reviews" && (
            <section className="mt-8 space-y-5">
              {achievements.map((item) => (
                <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                  <div className="flex flex-col justify-between gap-4 md:flex-row">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                          PENDING
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                          {item.category.replaceAll("_", " ")}
                        </span>
                      </div>
                      <h2 className="mt-4 text-xl font-black">{item.title}</h2>
                      <p className="mt-2 text-sm text-slate-500">
                        Submitted {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <button
                        type="button"
                        disabled={!item.hasEvidence || activeId === item.id}
                        onClick={() => void openCertificate(item.id)}
                        className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold hover:bg-slate-50 disabled:opacity-40"
                      >
                        {activeId === item.id ? "Opening..." : item.hasEvidence ? "View certificate" : "No evidence"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tutor</p>
                      <p className="mt-1 font-semibold">{item.tutor?.name || "Tutor unavailable"}</p>
                      <p className="break-all text-sm text-slate-500">{item.tutor?.email || ""}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Institution / exam</p>
                      <p className="mt-1 text-sm font-semibold">{item.institution || "—"}</p>
                      <p className="text-sm text-slate-500">{item.examName || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Year / result</p>
                      <p className="mt-1 text-sm font-semibold">{item.year ?? "—"} / {item.result || "—"}</p>
                    </div>
                  </div>

                  {item.description && (
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-6">
                    <label htmlFor={`note-${item.id}`} className="mb-2 block text-sm font-semibold">
                      Review note
                    </label>
                    <textarea
                      id={`note-${item.id}`}
                      rows={3}
                      maxLength={500}
                      value={notes[item.id] || ""}
                      onChange={(event) =>
                        setNotes((current) => ({ ...current, [item.id]: event.target.value }))
                      }
                      placeholder="Record evidence checked, reason for rejection, or other review details..."
                      className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                    <div className="mt-4 flex flex-wrap justify-end gap-3">
                      <button
                        type="button"
                        disabled={activeId === item.id}
                        onClick={() => void reviewAchievement(item.id, "UNVERIFIED")}
                        className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={activeId === item.id}
                        onClick={() => void reviewAchievement(item.id, "VERIFIED")}
                        className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                      >
                        {activeId === item.id ? "Saving..." : "Approve achievement"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              {!loading && achievements.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <h2 className="text-xl font-black">Queue is clear</h2>
                  <p className="mt-2 text-sm text-slate-500">
                    There are no pending achievements to review right now.
                  </p>
                </div>
              )}
            </section>
            )}

          </>
        )}
      </div>
    </main>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type LoginRole = "Requestor" | "HOD" | "Technician";

const routeByRole: Record<LoginRole, string> = {
  Requestor: "/dashboard/requestor",
  HOD: "/dashboard/hod",
  Technician: "/dashboard/technician",
};

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<LoginRole>("Requestor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password.trim()) {
      setError("Username and password are required.");
      return;
    }

    if (password.trim().length < 4) {
      setError("Password must contain at least 4 characters.");
      return;
    }

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    router.push(routeByRole[role]);
  }

  return (
    <section className="page stack login-page">
      <header className="page-header">
        <h1>Secure Login</h1>
        <p>
          Sign in with your credentials and choose your role to access the correct
          dashboard workflow.
        </p>
      </header>

      {error ? <p className="status error">{error}</p> : null}

      <div className="login-grid">
        <article className="panel login-showcase">
          <h2>Welcome Back</h2>
          <p>
            Centralized service operations with transparent tracking, approvals, and
            technician updates.
          </p>
          <ul className="login-points">
            <li>Role-based access for Requestor, HOD, and Technician</li>
            <li>Live status tracking with pending and closure analytics</li>
            <li>Fast assignment and communication workflow</li>
          </ul>
        </article>

        <article className="panel">
          <h2>Sign In</h2>
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-control">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            </div>

            <div className="form-control">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="form-control">
              <label htmlFor="role">Login Role</label>
              <select
                id="role"
                value={role}
                onChange={(event) => setRole(event.target.value as LoginRole)}
              >
                <option value="Requestor">Requestor</option>
                <option value="HOD">HOD</option>
                <option value="Technician">Technician</option>
              </select>
            </div>

            <div className="login-meta">
              <label className="remember-row">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <p className="muted-text">Demo mode: any valid credentials accepted.</p>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Signing In..." : `Sign In as ${role}`}
            </button>
          </form>
        </article>
      </div>
    </section>
  );
}

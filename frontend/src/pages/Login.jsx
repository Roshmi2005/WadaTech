import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { redirectAfterLogin } from "../utils/routes";
import {
  loginCitizen,
  loginStaff,
  getApiErrorMessage,
} from "../api/auth";
import "../styles/auth.css";

const Login = () => {
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const goNext = ({ user }) =>
    navigate(redirectAfterLogin(user?.role, from), { replace: true });

  const [role, setRole] = useState(/^\/(staff|admin)/.test(from || "") ? "staff" : "citizen");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      if (role === "staff") {
        goNext(await loginStaff({ email, password }));
        return;
      }

      try {
        goNext(await loginCitizen({ email, password }));
      } catch (citizenErr) {
        const message = getApiErrorMessage(citizenErr, "");
        const isStaffAccount =
          citizenErr.response?.status === 403 &&
          /citizen accounts only/i.test(message);

        if (!isStaffAccount) {
          throw citizenErr;
        }

        goNext(await loginStaff({ email, password }));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Login failed. Please check your credentials."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">फेरि स्वागत छ</p>

        <div className="role-toggle">
          <button
            type="button"
            className={role === "citizen" ? "role-btn active" : "role-btn"}
            onClick={() => setRole("citizen")}
          >
            Citizen
          </button>
          <button
            type="button"
            className={role === "staff" ? "role-btn active" : "role-btn"}
            onClick={() => setRole("staff")}
          >
            Staff
          </button>
        </div>
        <p className="auth-switch" style={{ marginTop: 0, marginBottom: 8 }}>
          {role === "staff"
            ? "Staff login for employee and admin accounts."
            : "Citizens use this tab. Ward staff can also log in here, or switch to Staff."}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
          />

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? "Signing in..." : "Log In"}
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account? <Link to="/register" state={{ from }}>Register</Link>
        </p>
        <p className="auth-switch">
          <Link to="/">&larr; Back to Home</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

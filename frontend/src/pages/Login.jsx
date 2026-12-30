import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  loginCitizen,
  loginStaff,
  getApiErrorMessage,
} from "../api/auth";
import "../styles/auth.css";

const Login = () => {
  const navigate = useNavigate();

  const [role, setRole] = useState("citizen");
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
      if (role === "citizen") {
        await loginCitizen({ email, password });
        navigate("/citizen");
      } else {
        await loginStaff({ email, password });
        navigate("/staff");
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
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, LockKeyhole, Mail } from "lucide-react";
import "./login.css";
import api from "../../api/axiosClient";
import studentService from "../../api/studentService";

export default function Login() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    function handleChange(event) {
        setForm((current) => ({
            ...current,
            [event.target.name]: event.target.value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setBusy(true);

        try {
            const response = await api.post("/auth/login", form);
            const result = response?.data?.data ?? response?.data ?? {};

            const token =
                result.accessToken ??
                result.token ??
                result.jwt ??
                result.jwtToken;

            const user =
                result.user ??
                result.admin ??
                result.student ??
                result;

            if (!token) {
                throw new Error("Login response did not include an access token.");
            }

            const role = String(user?.role ?? result.role ?? "STUDENT")
                .replace(/^ROLE_/i, "")
                .toUpperCase();

            localStorage.setItem("accessToken", token);
            localStorage.setItem(
                "portalUser",
                JSON.stringify({ ...user, role })
            );

            let attendanceNotice = "";

            if (role === "STUDENT") {
                try {
                    await studentService.markAttendanceAtLogin();
                } catch (attendanceError) {
                    attendanceNotice =
                        attendanceError.response?.data?.message ||
                        "Login succeeded, but attendance could not be marked.";
                }
            }

            navigate(
                role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard",
                {
                    replace: true,
                    state: { attendanceNotice },
                }
            );
        } catch (loginError) {
            setError(
                loginError.response?.data?.message ||
                loginError.message ||
                "Login failed. Check your email and password."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card">
                <div className="auth-brand">
          <span className="brand-icon">
            <GraduationCap size={24} />
          </span>
                    <span>
            <b>Placement Prep</b>
            <small>Placement Preparation Portal</small>
          </span>
                </div>

                <p className="eyebrow">WELCOME BACK</p>
                <h1>Sign in to your account</h1>
                <p className="auth-subtitle">
                    Continue your placement preparation journey.
                </p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <label>
                        Email address
                        <span className="input-icon">
              <Mail size={16} />
              <input
                  required
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@college.edu"
                  autoComplete="username"
              />
            </span>
                    </label>

                    <label>
                        Password
                        <span className="input-icon">
              <LockKeyhole size={16} />
              <input
                  required
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
              />
            </span>
                    </label>

                    {error && (
                        <div className="form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <button
                        className="btn btn-primary auth-submit"
                        type="submit"
                        disabled={busy}
                    >
                        {busy ? "Signing in…" : "Sign in"}
                    </button>
                </form>

                <p className="auth-footer">
                    New to the portal? <Link to="/register">Create an account</Link>
                </p>
            </section>
        </main>
    );
}
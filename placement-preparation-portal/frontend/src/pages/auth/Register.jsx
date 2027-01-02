import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    GraduationCap,
    LockKeyhole,
    Mail,
    Phone,
    UserRound,
} from "lucide-react";

import api from "../../api/axiosClient";
import "./register.css";

export default function Register() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function updateField(event) {
        setForm((current) => ({
            ...current,
            [event.target.name]: event.target.value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            await api.post("/auth/register", form);
            navigate("/", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Registration failed. Check the details and try again."
            );
        } finally {
            setLoading(false);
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

                <p className="eyebrow">GET STARTED</p>
                <h1>Create your account</h1>
                <p className="auth-subtitle">
                    Create a student account to begin your placement preparation.
                </p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <label>
                        Full name
                        <span className="input-icon">
              <UserRound size={16} />
              <input
                  required
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Your full name"
                  autoComplete="name"
              />
            </span>
                    </label>

                    <label>
                        Email address
                        <span className="input-icon">
              <Mail size={16} />
              <input
                  required
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="you@college.edu"
                  autoComplete="email"
              />
            </span>
                    </label>

                    <label>
                        Phone number
                        <span className="input-icon">
              <Phone size={16} />
              <input
                  required
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={updateField}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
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
                  onChange={updateField}
                  placeholder="At least 8 characters"
                  minLength={8}
                  autoComplete="new-password"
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
                        disabled={loading}
                    >
                        {loading ? "Creating account…" : "Create account"}
                    </button>
                </form>

                <p className="auth-footer">
                    Already registered? <Link to="/">Sign in</Link>
                </p>
            </section>
        </main>
    );
}
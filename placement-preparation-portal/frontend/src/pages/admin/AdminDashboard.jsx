import { useEffect, useState } from "react";
import {
    Activity,
    BookOpen,
    BriefcaseBusiness,
    GraduationCap,
    Users,
} from "lucide-react";

import "./AdminDashboard.css";

const emptyDashboard = {
    totalStudents: 0,
    totalCourses: 0,
    totalDrives: 0,
    attendanceRate: 0,
    recentActivities: [],
};

export default function AdminDashboard() {
    const [dashboard, setDashboard] = useState(emptyDashboard);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchDashboard() {
            try {
                const token =
                    localStorage.getItem("accessToken") ||
                    localStorage.getItem("token");

                const response = await fetch("/api/admin/dashboard", {
                    headers: {
                        Accept: "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                });

                if (!response.ok) {
                    throw new Error(`Could not load admin dashboard (${response.status}).`);
                }

                const result = await response.json();
                const data = result.data ?? result;

                setDashboard({
                    ...emptyDashboard,
                    ...data,
                    recentActivities: Array.isArray(data.recentActivities)
                        ? data.recentActivities
                        : [],
                });
            } catch (requestError) {
                setError(requestError.message || "Could not load admin dashboard.");
            } finally {
                setLoading(false);
            }
        }

        fetchDashboard();
    }, []);

    const metrics = [
        {
            label: "Total Students",
            value: dashboard.totalStudents,
            icon: Users,
            color: "purple",
        },
        {
            label: "Courses",
            value: dashboard.totalCourses,
            icon: BookOpen,
            color: "blue",
        },
        {
            label: "Placement Drives",
            value: dashboard.totalDrives,
            icon: BriefcaseBusiness,
            color: "green",
        },
        {
            label: "Attendance Rate",
            value: `${dashboard.attendanceRate}%`,
            icon: Activity,
            color: "orange",
        },
    ];

    return (
        <main className="admin-dashboard">
            <header className="admin-dashboard-heading">
                <div>
          <span className="admin-dashboard-eyebrow">
            <GraduationCap size={15} />
            ADMINISTRATION
          </span>
                    <h1>Admin Dashboard</h1>
                    <p>Manage students, courses, attendance, and placement drives.</p>
                </div>
            </header>

            {error && (
                <div className="admin-dashboard-error" role="alert">
                    {error}
                </div>
            )}

            <section className="admin-metrics">
                {metrics.map(({ label, value, icon: Icon, color }) => (
                    <article className="admin-metric-card" key={label}>
            <span className={`admin-metric-icon ${color}`}>
              <Icon size={20} />
            </span>
                        <div>
                            <p>{label}</p>
                            <strong>{loading ? "…" : value}</strong>
                        </div>
                    </article>
                ))}
            </section>

            <section className="admin-activity-card">
                <div className="admin-section-heading">
                    <div>
                        <h2>Recent Activity</h2>
                        <p>Latest updates from the portal</p>
                    </div>
                </div>

                {loading ? (
                    <p className="admin-dashboard-message">Loading activity…</p>
                ) : dashboard.recentActivities.length === 0 ? (
                    <p className="admin-dashboard-message">No recent activity available.</p>
                ) : (
                    <ul className="admin-activity-list">
                        {dashboard.recentActivities.map((activity, index) => (
                            <li key={activity.id ?? index}>
                                <span className="admin-activity-dot" />
                                <div>
                                    <strong>
                                        {activity.title ?? activity.message ?? "Portal activity"}
                                    </strong>
                                    <small>
                                        {activity.createdAt
                                            ? new Date(activity.createdAt).toLocaleString()
                                            : "Recent"}
                                    </small>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}
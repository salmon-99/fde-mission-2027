import { useEffect, useState } from "react";
import { Flame } from "lucide-react";

import dashboardService from "../../api/dashboardService";
import "./Dashboard.css";

function percent(part = 0, total = 0) {
    return total > 0 ? Math.round((part / total) * 100) : 0;
}

function timeLabel(date) {
    if (!date) return "";

    const days = Math.floor(
        (Date.now() - new Date(date).getTime()) / 86_400_000
    );

    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";

    return `${days} days ago`;
}

export default function Dashboard() {
    const [dashboard, setDashboard] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        dashboardService
            .getDashboard()
            .then(setDashboard)
            .catch((requestError) => setError(requestError.message))
            .finally(() => setLoading(false));
    }, []);

    async function handleAction(action, successMessage) {
        setError("");

        try {
            const updatedDashboard = await action();
            setDashboard(updatedDashboard);
            setMessage(successMessage);
            window.setTimeout(() => setMessage(""), 2500);
        } catch (requestError) {
            setError(requestError.message);
        }
    }

    if (loading) {
        return (
            <main className="dashboard-loading">
                Loading student dashboard…
            </main>
        );
    }

    if (error && !dashboard) {
        return (
            <main className="dashboard-error">
                Could not load dashboard: {error}
            </main>
        );
    }

    if (!dashboard) return null;

    const drive = dashboard.featuredDrive || {};
    const problem = dashboard.problemOfDay || {};
    const activities = dashboard.activities || [];
    const heatmap = dashboard.heatmap || [];

    return (
        <div className="placement-dashboard">
            <main className="dashboard-content">
                <section className="student-banner">
                    <span className="banner-dot" />

                    <p>
                        Track your preparation progress, review placement drives, and
                        stay on top of your attendance.
                    </p>
                </section>

                <section className="dashboard-stats">
                    <StatCard
                        title="Course Progress"
                        value={`${percent(
                            dashboard.courseProgress?.completed,
                            dashboard.courseProgress?.total
                        )}%`}
                        note={`${dashboard.courseProgress?.completed || 0}/${
                            dashboard.courseProgress?.total || 0
                        } topics completed`}
                    />

                    <StatCard
                        title="Problems Solved"
                        value={`${dashboard.problemsSolved?.completed || 0}/${
                            dashboard.problemsSolved?.total || 0
                        }`}
                        note={
                            <>
                                <Flame size={13} className="flame-icon" />{" "}
                                {dashboard.streak || 0}-day streak • {dashboard.xp || 0} XP
                            </>
                        }
                        valueClass="mint-text"
                    />

                    <StatCard
                        title="Drives Applied"
                        value={dashboard.drivesApplied || 0}
                        note="Applications recorded in your profile"
                        valueClass="purple-text"
                    />

                    <StatCard
                        title="Attendance"
                        value={`${percent(
                            dashboard.attendance?.completed,
                            dashboard.attendance?.total
                        )}%`}
                        note={`${dashboard.attendance?.completed || 0}/${
                            dashboard.attendance?.total || 0
                        } sessions present`}
                        valueClass="mint-text"
                    />
                </section>

                <section className="dashboard-feature-row">
                    <article className="drive-spotlight">
                        <span className="drive-label">Drive Spotlight</span>

                        <h1>
                            {drive.company} — {drive.role}
                        </h1>

                        <p>
                            Package: <strong>{drive.package}</strong>
                            <span className="drive-separator">•</span>
                            Deadline: {drive.deadline}
                        </p>

                        <small>{drive.eligibility}</small>

                        <div className="drive-buttons">
                            <button
                                className="secondary-button"
                                type="button"
                                onClick={() =>
                                    handleAction(
                                        () => dashboardService.applyToFeaturedDrive(),
                                        "Application recorded"
                                    )
                                }
                            >
                                Apply to Drive
                            </button>
                        </div>
                    </article>
                </section>

                <section className="recent-activity">
                    <div className="activity-heading">
                        <h2>Recent Activity</h2>
                        <span>Persisted in MongoDB</span>
                    </div>

                    <div className="activity-list">
                        {activities.slice(0, 3).map((item, index) => (
                            <div
                                className="activity-item"
                                key={`${item.text}-${index}`}
                            >
                                <span>{item.text}</span>
                                <time>{timeLabel(item.date)}</time>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="dashboard-bottom-row">
                    <article className="problem-card">
                        <span className="problem-label">PROBLEM OF THE DAY</span>

                        <h2>{problem.title}</h2>

                        <p>
                            {problem.topic} <span>•</span> {problem.difficulty}
                        </p>

                        <button
                            className="solve-button"
                            type="button"
                            onClick={() =>
                                handleAction(
                                    () => dashboardService.solveProblem(),
                                    "Challenge solved! +20 XP"
                                )
                            }
                        >
                            Solve Today’s Challenge
                        </button>
                    </article>

                    <article className="streak-card">
                        <div className="streak-heading">
                            <h2>28-Day Coding Streak Heatmap</h2>

                            <span>
                <Flame size={13} /> {dashboard.streak || 0}-day streak
              </span>
                        </div>

                        <div className="streak-heatmap">
                            {heatmap.slice(0, 28).map((level, index) => (
                                <span
                                    className={`heat-cell heat-level-${level}`}
                                    key={index}
                                    title={`${level} coding sessions`}
                                />
                            ))}
                        </div>
                    </article>
                </section>

                {error && <p className="dashboard-inline-error">{error}</p>}
                {message && <div className="dashboard-toast">{message}</div>}
            </main>
        </div>
    );
}

function StatCard({ title, value, note, valueClass = "" }) {
    return (
        <article className="stat-card">
            <span>{title}</span>
            <strong className={`stat-value ${valueClass}`}>{value}</strong>
            <small>{note}</small>
        </article>
    );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Circle,
    Clock3,
    Rocket,
    Sparkles,
    Target,
} from "lucide-react";

import "./PlacementRoadmap.css";

function normalizeMilestone(item, index) {
    const status = String(item.status || "").toLowerCase();

    return {
        id: item.id ?? item._id ?? `milestone-${index}`,
        title: item.title ?? item.name ?? `Milestone ${index + 1}`,
        description:
            item.description ??
            "Complete this step in your placement preparation.",
        category: item.category ?? item.track ?? "Preparation",
        duration: item.duration ?? item.estimatedDuration ?? "Set your pace",
        completed: item.completed === true || status === "completed",
    };
}

export default function PlacementRoadmap() {
    const navigate = useNavigate();
    const [milestones, setMilestones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchRoadmap = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const token =
                localStorage.getItem("accessToken") ||
                localStorage.getItem("token");

            const response = await fetch("/api/student/roadmap", {
                headers: {
                    Accept: "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            if (!response.ok) {
                throw new Error(`Could not load roadmap (${response.status}).`);
            }

            const result = await response.json();
            const items = Array.isArray(result)
                ? result
                : result.milestones ??
                result.roadmap?.milestones ??
                result.data?.milestones ??
                result.data ??
                [];

            if (!Array.isArray(items)) {
                throw new Error("The backend did not return a roadmap list.");
            }

            setMilestones(items.map(normalizeMilestone));
        } catch (requestError) {
            setError(requestError.message || "Could not load roadmap.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRoadmap();
    }, [fetchRoadmap]);

    const completedCount = useMemo(
        () => milestones.filter((milestone) => milestone.completed).length,
        [milestones]
    );

    const progress =
        milestones.length > 0
            ? Math.round((completedCount / milestones.length) * 100)
            : 0;

    if (loading) {
        return (
            <main className="roadmap-page">
                <p className="roadmap-message">Loading your placement roadmap…</p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="roadmap-page">
                <h1>Roadmap could not be loaded</h1>
                <p className="roadmap-message">{error}</p>

                <button
                    className="roadmap-primary-button"
                    type="button"
                    onClick={fetchRoadmap}
                >
                    Try again
                </button>
            </main>
        );
    }

    return (
        <main className="roadmap-page">
            <header className="roadmap-heading">
                <div>
          <span className="roadmap-eyebrow">
            <Sparkles size={15} />
            YOUR PLACEMENT JOURNEY
          </span>

                    <h1>Placement Roadmap</h1>

                    <p>
                        Follow each step to prepare for your next placement opportunity.
                    </p>
                </div>

                <button
                    className="roadmap-primary-button"
                    type="button"
                    onClick={() => navigate("/student/courses")}
                >
                    Explore courses
                    <ArrowRight size={16} />
                </button>
            </header>

            <section className="roadmap-overview">
                <div className="roadmap-overview-icon">
                    <Target size={21} />
                </div>

                <div className="roadmap-overview-copy">
                    <span>Overall roadmap progress</span>
                    <strong>{progress}%</strong>
                    <small>
                        {completedCount} of {milestones.length} steps completed
                    </small>
                </div>

                <div
                    className="roadmap-progress-track"
                    aria-label={`${progress}% complete`}
                >
                    <span style={{ width: `${progress}%` }} />
                </div>
            </section>

            {milestones.length === 0 ? (
                <section className="roadmap-empty">
                    <BookOpen size={27} />
                    <h2>Your roadmap is being prepared</h2>
                    <p>The backend returned no roadmap milestones.</p>
                </section>
            ) : (
                <section className="roadmap-list">
                    {milestones.map((milestone, index) => (
                        <article
                            className={`roadmap-step ${
                                milestone.completed ? "completed" : ""
                            }`}
                            key={milestone.id}
                        >
                            <div className="roadmap-step-marker">
                                {milestone.completed ? (
                                    <CheckCircle2 size={21} />
                                ) : (
                                    <Circle size={21} />
                                )}
                            </div>

                            <div className="roadmap-step-card">
                                <div className="roadmap-step-topline">
                  <span className="roadmap-step-number">
                    STEP {String(index + 1).padStart(2, "0")}
                  </span>

                                    <span className="roadmap-step-category">
                    {milestone.category}
                  </span>
                                </div>

                                <h2>{milestone.title}</h2>
                                <p>{milestone.description}</p>

                                <div className="roadmap-step-footer">
                  <span>
                    <Clock3 size={14} />
                      {milestone.duration}
                  </span>

                                    <span className="roadmap-step-status">
                    {milestone.completed ? "Completed" : "In progress"}
                  </span>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>
            )}

            <section className="roadmap-next-card">
                <div className="roadmap-next-icon">
                    <Rocket size={20} />
                </div>

                <div>
                    <h2>Keep your preparation moving</h2>
                    <p>Continue with your courses and build your placement skills.</p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/student/courses")}
                    aria-label="Go to courses"
                >
                    <ArrowRight size={18} />
                </button>
            </section>
        </main>
    );
}
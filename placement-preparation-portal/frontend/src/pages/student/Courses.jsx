import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    BookOpen,
    Clock3,
    PlayCircle,
    Search,
    Sparkles,
} from "lucide-react";

import "./Courses.css";

const filters = ["All Courses", "BEGINNER", "INTERMEDIATE", "ADVANCED"];

function normalizeCourse(course, index) {
    return {
        id: course.id ?? course._id ?? `course-${index}`,
        title: course.title ?? "Untitled course",
        category: course.category ?? "General",
        description: course.description ?? "Course details are not available yet.",
        instructorName: course.instructorName ?? "",
        level: String(course.level ?? "BEGINNER").toUpperCase(),
    };
}

export default function Courses() {
    const navigate = useNavigate();
    const [courses, setCourses] = useState([]);
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState("All Courses");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadCourses() {
        setLoading(true);
        setError("");

        try {
            const token =
                localStorage.getItem("accessToken") ||
                localStorage.getItem("token");

            const response = await fetch("/api/student/courses", {
                headers: {
                    Accept: "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            if (!response.ok) {
                throw new Error(`Could not load courses (${response.status}).`);
            }

            const result = await response.json();
            const courseList = Array.isArray(result)
                ? result
                : result.courses ?? result.data?.courses ?? result.data ?? [];

            if (!Array.isArray(courseList)) {
                throw new Error("The courses API did not return a course list.");
            }

            setCourses(courseList.map(normalizeCourse));
        } catch (requestError) {
            setError(requestError.message || "Could not load courses.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadCourses();
    }, []);

    const filteredCourses = useMemo(() => {
        const query = search.trim().toLowerCase();

        return courses.filter((course) => {
            const matchesSearch =
                course.title.toLowerCase().includes(query) ||
                course.category.toLowerCase().includes(query) ||
                course.description.toLowerCase().includes(query) ||
                course.instructorName.toLowerCase().includes(query);
            const matchesLevel =
                activeFilter === "All Courses" || course.level === activeFilter;

            return matchesSearch && matchesLevel;
        });
    }, [courses, search, activeFilter]);

    if (loading) {
        return (
            <main className="courses-page">
                <p>Loading courses…</p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="courses-page">
                <h1>Courses could not be loaded</h1>
                <p role="alert">{error}</p>
                <button className="courses-video-button" type="button" onClick={loadCourses}>
                    Try again
                </button>
            </main>
        );
    }

    return (
        <main className="courses-page">
            <header className="courses-heading">
                <div>
                    <span className="courses-eyebrow">
                        <Sparkles size={15} />
                        YOUR LEARNING SPACE
                    </span>
                    <h1>Courses</h1>
                    <p>Browse the courses published by your placement team.</p>
                </div>

                <button
                    className="courses-video-button"
                    type="button"
                    onClick={() => navigate("/student/videos")}
                >
                    <PlayCircle size={17} />
                    Browse Videos
                </button>
            </header>

            <section className="courses-toolbar">
                <div className="courses-filters" aria-label="Filter courses by level">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            type="button"
                            className={`courses-filter ${activeFilter === filter ? "active" : ""}`}
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter === "All Courses"
                                ? filter
                                : filter.charAt(0) + filter.slice(1).toLowerCase()}
                        </button>
                    ))}
                </div>

                <label className="courses-search">
                    <Search size={16} />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search courses"
                        aria-label="Search courses"
                    />
                </label>
            </section>

            <section className="course-grid">
                {filteredCourses.length > 0 ? (
                    filteredCourses.map((course) => (
                        <article className="course-card" key={course.id}>
                            <div className="course-card-icon">
                                <BookOpen size={21} />
                            </div>
                            <div className="course-card-topline">
                                <span className="course-category">{course.category}</span>
                                <span className="course-level">{course.level}</span>
                            </div>
                            <h2>{course.title}</h2>
                            <p className="course-description">{course.description}</p>
                            <div className="course-meta">
                                <span><Clock3 size={14} />Self-paced</span>
                                {course.instructorName && (
                                    <span>Instructor: {course.instructorName}</span>
                                )}
                            </div>
                            <button
                                className="course-continue-button"
                                type="button"
                                onClick={() => navigate("/student/videos")}
                            >
                                View Video Lessons
                                <PlayCircle size={15} />
                            </button>
                        </article>
                    ))
                ) : (
                    <div className="courses-empty">
                        <BookOpen size={25} />
                        <h2>No courses found</h2>
                        <p>
                            {courses.length
                                ? "Try another search or select a different course level."
                                : "No published courses are available yet."}
                        </p>
                        <button
                            className="course-continue-button"
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setActiveFilter("All Courses");
                            }}
                        >
                            Show all courses
                        </button>
                    </div>
                )}
            </section>
        </main>
    );
}
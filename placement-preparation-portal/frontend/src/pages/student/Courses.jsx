// import { useMemo, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//     ArrowRight,
//     BookOpen,
//     CheckCircle2,
//     Clock3,
//     PlayCircle,
//     Search,
//     Sparkles,
// } from "lucide-react";
//
// import "./Courses.css";
//
// const courses = [
//     {
//         id: 1,
//         title: "Full Stack Web Development",
//         category: "Development",
//         description: "Build modern web applications with frontend and backend tools.",
//         completed: 8,
//         total: 12,
//         duration: "24 hours",
//         level: "Intermediate",
//         color: "purple",
//     },
//     {
//         id: 2,
//         title: "Data Structures and Algorithms",
//         category: "Programming",
//         description: "Practise core data structures and problem-solving techniques.",
//         completed: 18,
//         total: 30,
//         duration: "32 hours",
//         level: "Intermediate",
//         color: "green",
//     },
//     {
//         id: 3,
//         title: "Database Management Systems",
//         category: "Computer Science",
//         description: "Learn SQL, normalization, transactions, and database design.",
//         completed: 6,
//         total: 10,
//         duration: "16 hours",
//         level: "Beginner",
//         color: "blue",
//     },
//     {
//         id: 4,
//         title: "Aptitude and Logical Reasoning",
//         category: "Placement Preparation",
//         description: "Prepare for quantitative aptitude and reasoning assessments.",
//         completed: 4,
//         total: 8,
//         duration: "12 hours",
//         level: "Beginner",
//         color: "orange",
//     },
// ];
//
// const filters = ["All Courses", "In Progress", "Completed"];
//
// function getPercent(completed, total) {
//     return total > 0 ? Math.round((completed / total) * 100) : 0;
// }
//
// export default function Courses() {
//     const navigate = useNavigate();
//     const [search, setSearch] = useState("");
//     const [activeFilter, setActiveFilter] = useState("All Courses");
//
//     const filteredCourses = useMemo(() => {
//         const searchValue = search.trim().toLowerCase();
//
//         return courses.filter((course) => {
//             const matchesSearch =
//                 course.title.toLowerCase().includes(searchValue) ||
//                 course.category.toLowerCase().includes(searchValue);
//
//             const progress = getPercent(course.completed, course.total);
//
//             const matchesFilter =
//                 activeFilter === "All Courses" ||
//                 (activeFilter === "In Progress" &&
//                     progress > 0 &&
//                     progress < 100) ||
//                 (activeFilter === "Completed" && progress === 100);
//
//             return matchesSearch && matchesFilter;
//         });
//     }, [search, activeFilter]);
//
//     const completedTopics = courses.reduce(
//         (total, course) => total + course.completed,
//         0
//     );
//
//     const totalTopics = courses.reduce(
//         (total, course) => total + course.total,
//         0
//     );
//
//     const overallProgress = getPercent(completedTopics, totalTopics);
//
//     return (
//         <div className="courses-page">
//             <header className="courses-heading">
//                 <div>
//           <span className="courses-eyebrow">
//             <Sparkles size={15} />
//             YOUR LEARNING SPACE
//           </span>
//                     <h1>My Courses</h1>
//                     <p>Keep learning and build the skills you need for placement.</p>
//                 </div>
//
//                 <button
//                     className="courses-video-button"
//                     type="button"
//                     onClick={() => navigate("/student/videos")}
//                 >
//                     <PlayCircle size={17} />
//                     Browse Videos
//                 </button>
//             </header>
//
//             <section className="courses-summary">
//                 <div className="courses-summary-icon">
//                     <BookOpen size={21} />
//                 </div>
//
//                 <div className="courses-summary-copy">
//                     <span>Overall learning progress</span>
//                     <strong>{overallProgress}%</strong>
//                     <small>
//                         {completedTopics} of {totalTopics} topics completed
//                     </small>
//                 </div>
//
//                 <div
//                     className="courses-summary-track"
//                     aria-label={`${overallProgress}% complete`}
//                 >
//                     <span style={{ width: `${overallProgress}%` }} />
//                 </div>
//             </section>
//
//             <section className="courses-toolbar">
//                 <div className="courses-filters" aria-label="Filter courses">
//                     {filters.map((filter) => (
//                         <button
//                             key={filter}
//                             type="button"
//                             className={`courses-filter ${
//                                 activeFilter === filter ? "active" : ""
//                             }`}
//                             onClick={() => setActiveFilter(filter)}
//                         >
//                             {filter}
//                         </button>
//                     ))}
//                 </div>
//
//                 <label className="courses-search">
//                     <Search size={16} />
//                     <input
//                         type="search"
//                         value={search}
//                         onChange={(event) => setSearch(event.target.value)}
//                         placeholder="Search courses"
//                         aria-label="Search courses"
//                     />
//                 </label>
//             </section>
//
//             <section className="course-grid">
//                 {filteredCourses.length > 0 ? (
//                     filteredCourses.map((course) => {
//                         const progress = getPercent(course.completed, course.total);
//                         const isComplete = progress === 100;
//
//                         return (
//                             <article className="course-card" key={course.id}>
//                                 <div className={`course-card-icon ${course.color}`}>
//                                     <BookOpen size={21} />
//                                 </div>
//
//                                 <div className="course-card-topline">
//                                     <span className="course-category">{course.category}</span>
//                                     {isComplete && (
//                                         <span className="course-completed">
//                       <CheckCircle2 size={13} />
//                       Completed
//                     </span>
//                                     )}
//                                 </div>
//
//                                 <h2>{course.title}</h2>
//                                 <p className="course-description">{course.description}</p>
//
//                                 <div className="course-meta">
//                   <span>
//                     <Clock3 size={14} />
//                       {course.duration}
//                   </span>
//                                     <span>{course.level}</span>
//                                 </div>
//
//                                 <div className="course-progress-label">
//                   <span>
//                     {course.completed}/{course.total} topics
//                   </span>
//                                     <strong>{progress}%</strong>
//                                 </div>
//
//                                 <div
//                                     className="course-progress-track"
//                                     aria-label={`${progress}% complete`}
//                                 >
//                   <span
//                       className={course.color}
//                       style={{ width: `${progress}%` }}
//                   />
//                                 </div>
//
//                                 <button
//                                     className="course-continue-button"
//                                     type="button"
//                                     onClick={() => navigate("/student/videos")}
//                                 >
//                                     {isComplete ? "Review Course" : "Continue Learning"}
//                                     <ArrowRight size={16} />
//                                 </button>
//                             </article>
//                         );
//                     })
//                 ) : (
//                     <div className="courses-empty">
//                         <BookOpen size={25} />
//                         <h2>No courses found</h2>
//                         <p>Try a different search or select another course filter.</p>
//                     </div>
//                 )}
//             </section>
//         </div>
//     );
// }

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Clock3,
    PlayCircle,
    Search,
    Sparkles,
} from "lucide-react";

import "./Courses.css";

const filters = ["All Courses", "In Progress", "Completed"];
const colors = ["purple", "green", "blue", "orange"];

function getPercent(completed = 0, total = 0) {
    return total > 0 ? Math.round((completed / total) * 100) : 0;
}

function normalizeCourse(course, index) {
    return {
        id: course.id ?? course._id ?? `course-${index}`,
        title: course.title ?? course.name ?? "Untitled course",
        category: course.category ?? "General",
        description: course.description ?? "Course details are not available yet.",
        completed: Number(course.completed ?? course.completedTopics ?? 0),
        total: Number(
            course.total ??
            course.totalTopics ??
            course.totalLessons ??
            course.lessons?.length ??
            0
        ),
        duration: course.duration ?? "Self-paced",
        level: course.level ?? "All levels",
        color: course.color ?? colors[index % colors.length],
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
        const searchValue = search.trim().toLowerCase();

        return courses.filter((course) => {
            const matchesSearch =
                course.title.toLowerCase().includes(searchValue) ||
                course.category.toLowerCase().includes(searchValue);

            const progress = getPercent(course.completed, course.total);

            const matchesFilter =
                activeFilter === "All Courses" ||
                (activeFilter === "In Progress" && progress > 0 && progress < 100) ||
                (activeFilter === "Completed" && progress === 100);

            return matchesSearch && matchesFilter;
        });
    }, [courses, search, activeFilter]);

    const completedTopics = courses.reduce(
        (total, course) => total + course.completed,
        0
    );

    const totalTopics = courses.reduce(
        (total, course) => total + course.total,
        0
    );

    const overallProgress = getPercent(completedTopics, totalTopics);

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
                <p>{error}</p>
                <button
                    className="courses-video-button"
                    type="button"
                    onClick={loadCourses}
                >
                    Try again
                </button>
            </main>
        );
    }

    return (
        <div className="courses-page">
            <header className="courses-heading">
                <div>
          <span className="courses-eyebrow">
            <Sparkles size={15} />
            YOUR LEARNING SPACE
          </span>
                    <h1>My Courses</h1>
                    <p>Keep learning and build the skills you need for placement.</p>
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

            <section className="courses-summary">
                <div className="courses-summary-icon">
                    <BookOpen size={21} />
                </div>

                <div className="courses-summary-copy">
                    <span>Overall learning progress</span>
                    <strong>{overallProgress}%</strong>
                    <small>
                        {completedTopics} of {totalTopics} topics completed
                    </small>
                </div>

                <div
                    className="courses-summary-track"
                    aria-label={`${overallProgress}% complete`}
                >
                    <span style={{ width: `${overallProgress}%` }} />
                </div>
            </section>

            <section className="courses-toolbar">
                <div className="courses-filters" aria-label="Filter courses">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            type="button"
                            className={`courses-filter ${
                                activeFilter === filter ? "active" : ""
                            }`}
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter}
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
                    filteredCourses.map((course) => {
                        const progress = getPercent(course.completed, course.total);
                        const isComplete = progress === 100;

                        return (
                            <article className="course-card" key={course.id}>
                                <div className={`course-card-icon ${course.color}`}>
                                    <BookOpen size={21} />
                                </div>

                                <div className="course-card-topline">
                                    <span className="course-category">{course.category}</span>

                                    {isComplete && (
                                        <span className="course-completed">
                      <CheckCircle2 size={13} />
                      Completed
                    </span>
                                    )}
                                </div>

                                <h2>{course.title}</h2>
                                <p className="course-description">{course.description}</p>

                                <div className="course-meta">
                  <span>
                    <Clock3 size={14} />
                      {course.duration}
                  </span>
                                    <span>{course.level}</span>
                                </div>

                                <div className="course-progress-label">
                  <span>
                    {course.completed}/{course.total} topics
                  </span>
                                    <strong>{progress}%</strong>
                                </div>

                                <div
                                    className="course-progress-track"
                                    aria-label={`${progress}% complete`}
                                >
                  <span
                      className={course.color}
                      style={{ width: `${progress}%` }}
                  />
                                </div>

                                <button
                                    className="course-continue-button"
                                    type="button"
                                    onClick={() => navigate("/student/videos")}
                                >
                                    {isComplete ? "Review Course" : "Continue Learning"}
                                    <ArrowRight size={16} />
                                </button>
                            </article>
                        );
                    })
                ) : (
                    <div className="courses-empty">
                        <BookOpen size={25} />
                        <h2>No courses found</h2>
                        <p>Try a different search or select another course filter.</p>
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
        </div>
    );
}


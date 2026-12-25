import { Link } from "react-router-dom";
import {
    BookOpen,
    BriefcaseBusiness,
    CalendarDays,
    ClipboardCheck,
    GraduationCap,
    Video,
} from "lucide-react";
import "./Dashboard.css";

const learningLinks = [
    {
        title: "Courses",
        description: "Browse your available placement preparation courses.",
        path: "/student/courses",
        icon: BookOpen,
    },
    {
        title: "Placement Drives",
        description: "Review current openings, requirements, and deadlines.",
        path: "/student/drives",
        icon: BriefcaseBusiness,
    },
    {
        title: "Roadmap",
        description: "View the steps in your placement preparation journey.",
        path: "/student/roadmap",
        icon: GraduationCap,
    },
    {
        title: "Attendance",
        description: "Check your attendance summary and recent records.",
        path: "/student/attendance",
        icon: ClipboardCheck,
    },
    {
        title: "Calendar",
        description: "See your scheduled events for a selected day.",
        path: "/student/calendar",
        icon: CalendarDays,
    },
    {
        title: "Video Lessons",
        description: "Find and watch learning videos by title or category.",
        path: "/student/videos",
        icon: Video,
    },
];

export default function Dashboard() {
    return (
        <main className="placement-dashboard">
            <div className="dashboard-content">
                <section className="student-banner">
                    <span className="banner-dot" />
                    <p>
                        Welcome to your Placement Preparation Portal. Choose a section
                        below to continue your learning and placement preparation.
                    </p>
                </section>

                <header className="dashboard-heading">
                    <p className="dashboard-eyebrow">STUDENT WORKSPACE</p>
                    <h1>Your dashboard</h1>
                    <p>Access the learning and placement tools available in the portal.</p>
                </header>

                <section className="dashboard-module-grid" aria-label="Portal sections">
                    {learningLinks.map(({ title, description, path, icon: Icon }) => (
                        <Link className="dashboard-module-card" to={path} key={path}>
                            <span className="dashboard-module-icon">
                                <Icon size={21} />
                            </span>
                            <span className="dashboard-module-copy">
                                <strong>{title}</strong>
                                <small>{description}</small>
                            </span>
                        </Link>
                    ))}
                </section>
            </div>
        </main>
    );
}
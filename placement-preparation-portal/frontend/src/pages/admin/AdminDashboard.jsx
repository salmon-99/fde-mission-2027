import {
    BookOpen,
    BriefcaseBusiness,
    GraduationCap,
    Video,
    ClipboardCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./AdminDashboard.css";

const sections = [
    {
        title: "Attendance",
        description: "Record and review student attendance.",
        path: "/admin/attendance",
        icon: ClipboardCheck,
    },
    {
        title: "Courses",
        description: "Create, edit, and publish learning courses.",
        path: "/admin/courses",
        icon: BookOpen,
    },
    {
        title: "Placement Drives",
        description: "Manage company opportunities and deadlines.",
        path: "/admin/drives",
        icon: BriefcaseBusiness,
    },
    {
        title: "Video Lessons",
        description: "Manage learning videos available to students.",
        path: "/admin/videos",
        icon: Video,
    },
];

export default function AdminDashboard() {
    return (
        <main className="admin-dashboard">
            <header className="admin-dashboard-heading">
                <div>
                    <span className="admin-dashboard-eyebrow">
                        <GraduationCap size={15} />
                        ADMINISTRATION
                    </span>
                    <h1>Admin Dashboard</h1>
                    <p>Choose a section to manage the placement preparation portal.</p>
                </div>
            </header>

            <section className="admin-metrics admin-section-links">
                {sections.map(({ title, description, path, icon: Icon }) => (
                    <Link className="admin-metric-card admin-section-card" to={path} key={path}>
                        <span className="admin-metric-icon purple">
                            <Icon size={20} />
                        </span>
                        <div>
                            <strong>{title}</strong>
                            <p>{description}</p>
                        </div>
                    </Link>
                ))}
            </section>
        </main>
    );
}
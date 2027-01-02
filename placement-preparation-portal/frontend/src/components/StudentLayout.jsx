import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    BookOpen,
    BriefcaseBusiness,
    CalendarDays,
    LayoutDashboard,
    LogOut,
    Zap,
    Video,
} from "lucide-react";

import "../App.css";

const studentLinks = [
    { label: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
    { label: "Courses", path: "/student/courses", icon: BookOpen },
    { label: "Drives", path: "/student/drives", icon: BriefcaseBusiness },
    { label: "Roadmaps", path: "/student/roadmap", icon: CalendarDays },
    { label: "Calendar", path: "/student/calendar", icon: CalendarDays },
    { label: "Videos", path: "/student/videos", icon: Video },
    { label: "Attendance", path: "/student/attendance", icon: CalendarDays },
];

export default function StudentLayout() {
    const navigate = useNavigate();

    function handleLogout() {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("token");
        localStorage.removeItem("portalUser");
        navigate("/", { replace: true });
    }

    return (
        <div className="student-layout">
            <header className="student-topbar">
                <div className="student-brand">
                    <span className="student-brand-icon">
                        <Zap size={20} fill="currentColor" />
                    </span>
                    <span className="student-brand-dot" />
                </div>

                <span className="student-role">Student</span>

                <div className="student-account">
                    <button
                        className="student-sign-out"
                        type="button"
                        onClick={handleLogout}
                    >
                        <LogOut size={15} />
                        Sign out
                    </button>
                </div>
            </header>

            <nav className="student-navigation" aria-label="Student pages">
                {studentLinks.map(({ label, path, icon: Icon }) => (
                    <NavLink
                        key={label}
                        to={path}
                        end={label === "Dashboard"}
                        className={({ isActive }) =>
                            `student-nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <Icon size={14} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            <main className="student-page-content">
                <Outlet />
            </main>
        </div>
    );
}

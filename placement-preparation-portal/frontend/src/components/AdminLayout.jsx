import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    BookOpen,
    BriefcaseBusiness,
    GraduationCap,
    LayoutDashboard,
    LogOut,
    Video,
} from "lucide-react";

import "./AdminLayout.css";

const adminLinks = [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Attendance", path: "/admin/attendance", icon: GraduationCap },
    { label: "Courses", path: "/admin/courses", icon: BookOpen },
    { label: "Drives", path: "/admin/drives", icon: BriefcaseBusiness },
    { label: "Videos", path: "/admin/videos", icon: Video },
];

export default function AdminLayout() {
    const navigate = useNavigate();

    function handleLogout() {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("token");
        localStorage.removeItem("portalUser");
        navigate("/", { replace: true });
    }

    return (
        <div className="admin-layout">
            <header className="admin-topbar">
                <div className="admin-brand">
                    <span className="admin-brand-icon">
                        <GraduationCap size={20} />
                    </span>
                    <span className="admin-brand-name">Placement Prep</span>
                </div>

                <span className="admin-role">Administrator</span>

                <div className="admin-account">
                    <button
                        className="admin-logout"
                        type="button"
                        onClick={handleLogout}
                    >
                        <LogOut size={15} />
                        Sign out
                    </button>
                </div>
            </header>

            <nav className="admin-navigation" aria-label="Admin pages">
                {adminLinks.map(({ label, path, icon: Icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={label === "Dashboard"}
                        className={({ isActive }) =>
                            `admin-nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <Icon size={15} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            <main className="admin-page-content">
                <Outlet />
            </main>
        </div>
    );
}

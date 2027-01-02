import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Dashboard from "./pages/student/Dashboard";
import Attendance from "./pages/student/Attendance";
import Calendar from "./pages/student/Calendar";
import Courses from "./pages/student/Courses";
import Drives from "./pages/student/Drives";
import Videos from "./pages/student/Videos";
import PlacementRoadmap from "./pages/student/PlacementRoadmap";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAttendance from "./pages/admin/AdminAttendance";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminDrives from "./pages/admin/AdminDrives";
import AdminVideos from "./pages/admin/AdminVideos";

import ProtectedRoute from "./components/ProtectedRoute";
import StudentLayout from "./components/StudentLayout";
import AdminLayout from "./components/AdminLayout";

export default function App() {
  return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="attendance" element={<Attendance />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="courses" element={<Courses />} />
              <Route path="drives" element={<Drives />} />
              <Route path="videos" element={<Videos />} />
              <Route path="roadmap" element={<PlacementRoadmap />} />
            </Route>

            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="attendance" element={<AdminAttendance />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="drives" element={<AdminDrives />} />
              <Route path="videos" element={<AdminVideos />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
  );
}
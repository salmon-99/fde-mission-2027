import api from "./axiosClient";

const studentService = {
    getDashboard: () => api.get("/student/dashboard"),

    getCourses: () => api.get("/student/courses"),

    getAttendance: (period = "THIS_MONTH") =>
        api.get("/student/attendance", {
            params: { period },
        }),

    markAttendanceAtLogin: () =>
        api.post("/student/attendance/check-in"),

    getCalendarEvents: (params = {}) =>
        api.get("/student/calendar", {
            params,
        }),

    getVideos: (params = {}) =>
        api.get("/student/videos", {
            params,
        }),

    getRoadmap: () =>
        api.get("/student/roadmap"),
};

export default studentService;
import api from "./axiosClient";

function toLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getAttendanceRange(period) {
    const today = new Date();
    const to = toLocalDateString(today);

    if (period === "THIS_MONTH") {
        return {
            from: toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1)),
            to,
        };
    }

    if (period === "LAST_MONTH") {
        return {
            from: toLocalDateString(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
            to: toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 0)),
        };
    }

    return {};
}

const studentService = {
    getDashboard: () => api.get("/student/dashboard"),

    getCourses: () => api.get("/student/courses"),

    getAttendance: (period = "ALL_TIME") =>
        api.get("/student/attendance", {
            params: getAttendanceRange(period),
        }),

    getCalendarEvents: (params = {}) =>
        api.get("/calendar/events", {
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
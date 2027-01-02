const BASE_URL = "/api/student";

async function request(path, options = {}) {
    const token = localStorage.getItem("accessToken");

    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed (${response.status})`);
    }

    return response.json();
}

const dashboardService = {
    getDashboard() {
        return request("/dashboard");
    },

    solveProblem() {
        return request("/solve", { method: "POST" });
    },

    applyToFeaturedDrive() {
        return request("/apply", { method: "POST" });
    },

    addActivity(text) {
        return request("/activity", {
            method: "POST",
            body: JSON.stringify({ text }),
        });
    },
};

export default dashboardService;
import { useCallback, useEffect, useState } from "react";
import { BriefcaseBusiness, Plus, Trash2 } from "lucide-react";

import "./AdminDrives.css";

const emptyForm = {
    company: "",
    role: "",
    packageName: "",
    location: "",
    deadline: "",
    description: "",
    eligibility: "",
    active: true,
};

export default function AdminDrives() {
    const [drives, setDrives] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const request = useCallback(async (url, options = {}) => {
        const token =
            localStorage.getItem("accessToken") ||
            localStorage.getItem("token");

        const response = await fetch(url, {
            ...options,
            headers: {
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...options.headers,
            },
        });

        if (!response.ok) {
            throw new Error(`Request failed (${response.status}).`);
        }

        if (response.status === 204) return null;
        return response.json();
    }, []);

    const loadDrives = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const result = await request("/api/admin/drives");
            setDrives(Array.isArray(result) ? result : []);
        } catch (err) {
            setError(err.message || "Could not load drives.");
        } finally {
            setLoading(false);
        }
    }, [request]);

    useEffect(() => {
        loadDrives();
    }, [loadDrives]);

    function updateField(event) {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            await request("/api/admin/drives", {
                method: "POST",
                body: JSON.stringify(form),
            });

            setForm(emptyForm);
            await loadDrives();
        } catch (err) {
            setError(err.message || "Could not save the drive.");
        } finally {
            setSaving(false);
        }
    }

    async function toggleDrive(drive) {
        try {
            await request(`/api/admin/drives/${encodeURIComponent(drive.id)}`, {
                method: "PUT",
                body: JSON.stringify({ ...drive, active: !drive.active }),
            });
            await loadDrives();
        } catch (err) {
            setError(err.message || "Could not update the drive.");
        }
    }

    async function deleteDrive(id) {
        if (!window.confirm("Delete this placement drive?")) return;

        try {
            await request(`/api/admin/drives/${encodeURIComponent(id)}`, {
                method: "DELETE",
            });
            await loadDrives();
        } catch (err) {
            setError(err.message || "Could not delete the drive.");
        }
    }

    return (
        <main className="admin-drives-page">
            <header className="admin-drives-heading">
                <div>
          <span className="admin-drives-eyebrow">
            <BriefcaseBusiness size={15} />
            PLACEMENT MANAGEMENT
          </span>
                    <h1>Manage Drives</h1>
                    <p>Add and manage placement opportunities for students.</p>
                </div>
            </header>

            {error && <p className="admin-drives-error" role="alert">{error}</p>}

            <section className="admin-drive-form-card">
                <h2><Plus size={18} /> Add a drive</h2>

                <form className="admin-drive-form" onSubmit={handleSubmit}>
                    <label>
                        Company
                        <input name="company" value={form.company} onChange={updateField} required />
                    </label>

                    <label>
                        Role
                        <input name="role" value={form.role} onChange={updateField} required />
                    </label>

                    <label>
                        Package
                        <input
                            name="packageName"
                            value={form.packageName}
                            onChange={updateField}
                            placeholder="e.g. 8 LPA"
                        />
                    </label>

                    <label>
                        Location
                        <input name="location" value={form.location} onChange={updateField} />
                    </label>

                    <label>
                        Deadline
                        <input
                            type="date"
                            name="deadline"
                            value={form.deadline}
                            onChange={updateField}
                        />
                    </label>

                    <label>
                        Eligibility
                        <input
                            name="eligibility"
                            value={form.eligibility}
                            onChange={updateField}
                        />
                    </label>

                    <label className="admin-drive-wide">
                        Description
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={updateField}
                            rows="3"
                        />
                    </label>

                    <label className="admin-drive-checkbox">
                        <input
                            type="checkbox"
                            name="active"
                            checked={form.active}
                            onChange={updateField}
                        />
                        Active and visible to students
                    </label>

                    <button className="admin-drive-submit" type="submit" disabled={saving}>
                        {saving ? "Saving…" : "Add drive"}
                    </button>
                </form>
            </section>

            <section className="admin-drive-list-card">
                <h2>Placement drives</h2>

                {loading ? (
                    <p className="admin-drives-message">Loading drives…</p>
                ) : drives.length === 0 ? (
                    <p className="admin-drives-message">No drives have been added.</p>
                ) : (
                    <div className="admin-drive-list">
                        {drives.map((drive) => (
                            <article className="admin-drive-row" key={drive.id}>
                                <div className="admin-drive-info">
                                    <strong>{drive.company} — {drive.role}</strong>
                                    <span>
                    {drive.packageName || "Package not set"} ·{" "}
                                        {drive.location || "Location not set"}
                  </span>
                                </div>

                                <span className={`admin-drive-status ${drive.active ? "active" : ""}`}>
                  {drive.active ? "Active" : "Inactive"}
                </span>

                                <button
                                    type="button"
                                    className="admin-drive-action"
                                    onClick={() => toggleDrive(drive)}
                                >
                                    {drive.active ? "Deactivate" : "Activate"}
                                </button>

                                <button
                                    type="button"
                                    className="admin-drive-delete"
                                    aria-label={`Delete ${drive.company} drive`}
                                    onClick={() => deleteDrive(drive.id)}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
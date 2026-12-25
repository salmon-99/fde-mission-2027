import { useEffect, useMemo, useState } from "react";
import {
    BriefcaseBusiness,
    CalendarDays,
    MapPin,
    Search,
    Sparkles,
} from "lucide-react";

import "./Drives.css";

export default function Drives() {
    const [drives, setDrives] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchDrives() {
            try {
                const token =
                    localStorage.getItem("accessToken") ||
                    localStorage.getItem("token");

                const response = await fetch("/api/student/drives", {
                    headers: {
                        Accept: "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                });

                if (!response.ok) {
                    throw new Error(`Could not load drives (${response.status}).`);
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error("The backend response is not a drives list.");
                }

                setDrives(data);
            } catch (requestError) {
                setError(requestError.message || "Could not load drives.");
            } finally {
                setLoading(false);
            }
        }

        fetchDrives();
    }, []);

    const filteredDrives = useMemo(() => {
        const query = search.trim().toLowerCase();

        return drives.filter((drive) =>
            `${drive.company ?? ""} ${drive.role ?? ""} ${drive.location ?? ""}`
                .toLowerCase()
                .includes(query)
        );
    }, [drives, search]);

    if (loading) {
        return (
            <main className="drives-page">
                <p>Loading placement drives…</p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="drives-page">
                <h1>Drives could not be loaded</h1>
                <p>{error}</p>
            </main>
        );
    }

    return (
        <main className="drives-page">
            <header className="drives-heading">
                <div>
          <span className="drives-eyebrow">
            <Sparkles size={15} />
            PLACEMENT OPPORTUNITIES
          </span>
                    <h1>Placement Drives</h1>
                    <p>Explore current opportunities and review their requirements.</p>
                </div>

                <label className="drives-search">
                    <Search size={16} />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search drives"
                        aria-label="Search drives"
                    />
                </label>
            </header>

            {filteredDrives.length === 0 ? (
                <section className="drives-empty">
                    <BriefcaseBusiness size={28} />
                    <h2>{drives.length ? "No matching drives" : "No drives available"}</h2>
                    <p>
                        {drives.length
                            ? "Try another search."
                            : "Drives will appear here when they are available."}
                    </p>
                </section>
            ) : (
                <section className="drives-grid">
                    {filteredDrives.map((drive) => (
                        <article className="drive-card" key={drive.id}>
                            <div className="drive-card-top">
                <span className="drive-icon">
                  <BriefcaseBusiness size={20} />
                </span>
                                <span className="drive-package">
                  {drive.packageName || "Package not specified"}
                </span>
                            </div>

                            <p className="drive-company">{drive.company}</p>
                            <h2>{drive.role}</h2>
                            <p className="drive-description">{drive.description}</p>

                            <div className="drive-details">
                <span>
                  <MapPin size={14} />
                    {drive.location || "Location not specified"}
                </span>
                                <span>
                  <CalendarDays size={14} />
                  Deadline: {drive.deadline || "Not specified"}
                </span>
                            </div>

                            <p className="drive-eligibility">
                                <strong>Eligibility:</strong>{" "}
                                {drive.eligibility || "Check with the placement office."}
                            </p>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}
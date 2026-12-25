import { useEffect, useState } from "react";
import api from "../../api/axiosClient";

function getLocalToday() {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
}

export default function Calendar() {
    const [date, setDate] = useState(getLocalToday());
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadEvents() {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/calendar/events", {
                    params: { date },
                });

                if (active) setEvents(response.data);
            } catch {
                if (active) setError("Could not load calendar events.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadEvents();

        return () => {
            active = false;
        };
    }, [date]);

    return (
        <main>
            <h1>Day-wise Calendar</h1>

            <label htmlFor="calendar-date">Choose a date</label>
            <input
                id="calendar-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
            />

            {loading && <p>Loading events…</p>}
            {error && <p role="alert">{error}</p>}

            {!loading && !error && events.length === 0 && (
                <p>No events are scheduled for this date.</p>
            )}

            {!loading && !error && events.length > 0 && (
                <section>
                    {events.map((event) => (
                        <article key={event.id}>
                            <h2>{event.title}</h2>
                            <p>
                                {new Date(event.startsAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                })}
                                {" – "}
                                {new Date(event.endsAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                })}
                            </p>
                            <p>Type: {event.type}</p>
                            {event.description && <p>{event.description}</p>}
                            {event.meetingUrl && (
                                <a href={event.meetingUrl} target="_blank" rel="noreferrer">
                                    Open meeting
                                </a>
                            )}
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}
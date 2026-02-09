import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Icon from "@mdi/react";
import {
  mdiCalendar,
  mdiCheckCircle,
  mdiCloseCircle,
  mdiHumanFemale,
  mdiHumanMale,
  mdiHumanMaleFemale,
  mdiMapMarker,
} from "@mdi/js";
import PlayerList from "./PlayerList";
import DrawSettings from "./DrawSettings";
import Draw from "./Draw";
import OrderOfPlay from "./OrderOfPlay";
import { useToast } from "../../../components/Toast";

type EventItem = {
  name: string;
  gender: "male" | "female" | "any";
  registrationFees: number;
  averagePoints?: number | null;
  earlyBirdFees?: number | null;
  players: Array<Record<string, unknown>>;
  draw: Record<string, unknown>;
  matches: Array<Record<string, unknown>>;
  orderOfPlay?: Record<string, Record<string, string[]>>;
  roundTimes?: Record<string, string>;
  matchNotes?: Record<string, { type: string; time?: string }>;
};

type EventSection = "players" | "settings" | "draw" | "orderOfPlay";

type Court = {
  name: string;
  active: boolean;
};

export type Tournament = {
  _id: string;
  title?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  registrationOpens?: string;
  registrationEnds?: string;
  gender?: string;
  published?: boolean;
  events?: EventItem[];
  clientId?: string;
  client_id?: string;
  courts?: Court[];
  scoreSystem?: number;
};
// API endpoint for clients
const CLIENTS_API_URL = "http://localhost:5050/clients";
const API_URL = "http://localhost:5050/tournaments";

export default function TournamentDetails() {
  const toast = useToast();
  const { tournamentId } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Score system state
  const [scoreSystem, setScoreSystem] = useState<number | null>(null);
  // Set score system from tournament data
  useEffect(() => {
    if (tournament && typeof tournament.scoreSystem === "number") {
      setScoreSystem(tournament.scoreSystem);
    }
  }, [tournament]);
  // Persist score system to backend
  async function persistScoreSystem(newScoreSystem: number) {
    if (!tournamentId) return;
    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scoreSystem: newScoreSystem }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournament((prev) =>
        prev ? { ...prev, scoreSystem: newScoreSystem } : prev,
      );
      toast.success({
        title: "success",
        message: "Score system updated successfully!",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save score system",
      );
    }
  }
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [currency, setCurrency] = useState("");
  // Fetch client currency when tournament changes
  useEffect(() => {
    const rawClientId = tournament?.clientId || tournament?.client_id;
    if (!rawClientId) {
      setCurrency("");
      return;
    }
    let isMounted = true;
    async function loadCurrency() {
      try {
        const response = await fetch(`${CLIENTS_API_URL}/${rawClientId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as { currency?: string };
        if (isMounted) {
          setCurrency(data.currency || "");
        }
      } catch {
        if (isMounted) setCurrency("");
      }
    }
    loadCurrency();
    return () => {
      isMounted = false;
    };
  }, [tournament?.clientId]);
  const [eventName, setEventName] = useState("");
  const [eventGender, setEventGender] = useState<"male" | "female" | "any">(
    "any",
  );
  const [registrationFees, setRegistrationFees] = useState("");
  const [averagePoints, setAveragePoints] = useState("");
  const [earlyBirdFees, setEarlyBirdFees] = useState("");
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<EventSection>("players");
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isEditEventModalOpen, setIsEditEventModalOpen] = useState(false);
  const [editEventName, setEditEventName] = useState("");
  const [editEventGender, setEditEventGender] = useState<
    "male" | "female" | "any"
  >("any");
  const [editRegistrationFees, setEditRegistrationFees] = useState("");
  const [editAveragePoints, setEditAveragePoints] = useState("");
  const [editEarlyBirdFees, setEditEarlyBirdFees] = useState("");

  const [isCourtsModalOpen, setIsCourtsModalOpen] = useState(false);
  const [courts, setCourts] = useState<Court[]>(tournament?.courts || []);
  const [newCourtName, setNewCourtName] = useState("");

  useEffect(() => {
    setCourts(tournament?.courts || []);
  }, [tournament?.courts]);

  const activeEvent = useMemo(
    () => events.find((event) => event.name === activeEventId) || null,
    [events, activeEventId],
  );

  async function persistEvents(updatedEvents: EventItem[]) {
    if (!tournamentId) return;
    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save events");
    }
  }

  async function persistCourts(updatedCourts: Court[]) {
    if (!tournamentId) return;
    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courts: updatedCourts }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setCourts(updatedCourts);
      setTournament((prev) =>
        prev ? { ...prev, courts: updatedCourts } : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save courts");
    }
  }

  useEffect(() => {
    if (!tournamentId) return;
    let isMounted = true;

    async function fetchTournament() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/${tournamentId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as Tournament;
        if (isMounted) {
          setTournament(data);
          const storedEvents = Array.isArray(data.events) ? data.events : [];
          setEvents(storedEvents);
          setActiveEventId(storedEvents[0]?.name ?? null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load tournament",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchTournament();
    return () => {
      isMounted = false;
    };
  }, [tournamentId]);

  function handleAddEvent() {
    const trimmed = eventName.trim();
    if (!trimmed) return;
    const normalized = trimmed.toLowerCase();
    const exists = events.some(
      (event) => event.name.toLowerCase() === normalized,
    );
    if (exists) return;
    if (!registrationFees.trim()) return;

    const feesValue = Number(registrationFees);
    if (Number.isNaN(feesValue) || feesValue < 0) return;

    const avgPointsValue = averagePoints.trim() ? Number(averagePoints) : null;
    if (
      avgPointsValue !== null &&
      (Number.isNaN(avgPointsValue) || avgPointsValue < 0)
    ) {
      return;
    }

    const earlyBirdValue = earlyBirdFees.trim() ? Number(earlyBirdFees) : null;
    if (
      earlyBirdValue !== null &&
      (Number.isNaN(earlyBirdValue) || earlyBirdValue < 0)
    ) {
      return;
    }

    const newEvent: EventItem = {
      name: trimmed,
      gender: eventGender,
      registrationFees: feesValue,
      averagePoints: avgPointsValue,
      earlyBirdFees: earlyBirdValue,
      players: [],
      draw: {},
      matches: [],
    };
    const updatedEvents = [...events, newEvent];
    setEvents(updatedEvents);
    setActiveEventId(newEvent.name);
    setActiveSection("players");
    setEventName("");
    setEventGender("any");
    setRegistrationFees("");
    setAveragePoints("");
    setEarlyBirdFees("");
    persistEvents(updatedEvents);
    setIsEventModalOpen(false);
  }

  function handleRemoveEvent(eventName: string) {
    const updatedEvents = events.filter((event) => event.name !== eventName);
    setEvents(updatedEvents);
    if (activeEventId === eventName) {
      setActiveEventId(updatedEvents[0]?.name ?? null);
    }
    persistEvents(updatedEvents);
  }

  function openEditEventModal() {
    if (!activeEvent) return;
    setEditEventName(activeEvent.name);
    setEditEventGender(activeEvent.gender);
    setEditRegistrationFees(activeEvent.registrationFees.toString());
    setEditAveragePoints(
      activeEvent.averagePoints !== null &&
        activeEvent.averagePoints !== undefined
        ? activeEvent.averagePoints.toString()
        : "",
    );
    setEditEarlyBirdFees(
      activeEvent.earlyBirdFees !== null &&
        activeEvent.earlyBirdFees !== undefined
        ? activeEvent.earlyBirdFees.toString()
        : "",
    );
    setIsEditEventModalOpen(true);
  }

  function handleUpdateEvent() {
    if (!activeEvent) return;
    const trimmed = editEventName.trim();
    if (!trimmed) return;
    const normalized = trimmed.toLowerCase();
    const exists = events.some(
      (event) =>
        event.name.toLowerCase() === normalized &&
        event.name !== activeEvent.name,
    );
    if (exists) return;
    if (!editRegistrationFees.trim()) return;

    const feesValue = Number(editRegistrationFees);
    if (Number.isNaN(feesValue) || feesValue < 0) return;

    const avgPointsValue = editAveragePoints.trim()
      ? Number(editAveragePoints)
      : null;
    if (
      avgPointsValue !== null &&
      (Number.isNaN(avgPointsValue) || avgPointsValue < 0)
    ) {
      return;
    }

    const earlyBirdValue = editEarlyBirdFees.trim()
      ? Number(editEarlyBirdFees)
      : null;
    if (
      earlyBirdValue !== null &&
      (Number.isNaN(earlyBirdValue) || earlyBirdValue < 0)
    ) {
      return;
    }

    const updatedEvents = events.map((event) =>
      event.name === activeEvent.name
        ? {
            ...event,
            name: trimmed,
            gender: editEventGender,
            registrationFees: feesValue,
            averagePoints: avgPointsValue,
            earlyBirdFees: earlyBirdValue,
          }
        : event,
    );

    setEvents(updatedEvents);
    setActiveEventId(trimmed);
    persistEvents(updatedEvents);
    setIsEditEventModalOpen(false);
  }

  function handleAddCourt() {
    const trimmed = newCourtName.trim();
    if (!trimmed) return;
    if (courts.some((c) => c.name.toLowerCase() === trimmed.toLowerCase()))
      return;
    const updatedCourts = [...courts, { name: trimmed, active: true }];
    persistCourts(updatedCourts);
    setNewCourtName("");
  }

  function handleDeleteCourt(name: string) {
    const updatedCourts = courts.filter((c) => c.name !== name);
    persistCourts(updatedCourts);
  }

  function handleToggleCourt(name: string) {
    const updatedCourts = courts.map((c) =>
      c.name === name ? { ...c, active: !c.active } : c,
    );
    persistCourts(updatedCourts);
  }

  return (
    <div className="space-y-2">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {tournament?.title || "Tournament"}
          </h1>
          {isLoading ? (
            <p className="text-sm text-slate-600">Loading tournament…</p>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : (
            <div className="text-sm text-slate-600">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1">
                  <Icon path={mdiMapMarker} size={0.8} />
                  <span>{tournament?.location || "No location specified"}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Icon
                    path={
                      tournament?.gender === "male"
                        ? mdiHumanMale
                        : tournament?.gender === "female"
                          ? mdiHumanFemale
                          : mdiHumanMaleFemale
                    }
                    size={0.8}
                  />
                  <span className="capitalize">{tournament?.gender || ""}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Icon
                    path={
                      tournament?.published ? mdiCheckCircle : mdiCloseCircle
                    }
                    size={0.8}
                    className={
                      tournament?.published
                        ? "text-emerald-600"
                        : "text-rose-500"
                    }
                  />
                  <span>
                    {tournament?.published ? "Published" : "Unpublished"}
                  </span>
                </span>
              </div>
              <p className="flex items-center gap-1">
                <Icon path={mdiCalendar} size={0.8} />
                {"Duration:"}{" "}
                <span>
                  {tournament?.startDate || "—"} {"to"}{" "}
                  {tournament?.endDate || "—"}
                </span>
              </p>
              <p className="flex items-center gap-1">
                <Icon path={mdiCalendar} size={0.8} /> {"Registeration"}
                <span>
                  {tournament?.registrationOpens || "—"} {"to"}{" "}
                  {tournament?.registrationEnds || "—"}
                </span>
              </p>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 items-end">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            onClick={() => setIsEventModalOpen(true)}
          >
            Events
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            onClick={() => setIsCourtsModalOpen(true)}
          >
            Courts
          </button>
          {/* Score System Select beside buttons */}
          <div className="ml-2">
            <label
              htmlFor="score-system-select"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Score System
            </label>
            <select
              id="score-system-select"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={scoreSystem ?? ""}
              onChange={(e) => {
                const val = Number(e.target.value);
                setScoreSystem(val);
                persistScoreSystem(val);
              }}
            >
              <option value="" disabled>
                Select score system
              </option>
              <option value={1}>One set 6 games</option>
              <option value={2}>Best of 3 sets</option>
              <option value={3}>2 sets - final Set 10 points</option>
              <option value={4}>2 short sets - final set 10 points</option>
            </select>
          </div>
        </div>
      </header>

      <section className="space-y-4">
        {events.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No events yet. Add one to start managing players and draws.
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {events.map((event) => (
              <div
                key={event.name}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  event.name === activeEventId
                    ? "bg-slate-900 text-white border-slate-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveEventId(event.name)}
                  className="focus:outline-none"
                >
                  {event.name}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {activeEvent ? (
        <section className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">
                  {activeEvent.name}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase text-slate-600">
                  {activeEvent.gender}
                </span>
                <span>
                  Registration fees: {activeEvent.registrationFees}
                  {currency ? ` ${currency}` : ""}
                </span>

                <span>
                  Early bird fees: {activeEvent.earlyBirdFees ?? "—"}
                  {activeEvent.earlyBirdFees != null && currency
                    ? ` ${currency}`
                    : ""}
                </span>
                <span>Average points: {activeEvent.averagePoints ?? "—"}</span>
              </div>
              <button
                type="button"
                className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                onClick={openEditEventModal}
              >
                Edit
              </button>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeSection === "players"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              onClick={() => setActiveSection("players")}
            >
              Player List
            </button>
            <button
              type="button"
              className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeSection === "settings"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              onClick={() => setActiveSection("settings")}
            >
              Draw Settings
            </button>
            <button
              type="button"
              className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeSection === "draw"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              onClick={() => setActiveSection("draw")}
            >
              Draw
            </button>
            <button
              type="button"
              className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeSection === "orderOfPlay"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              onClick={() => setActiveSection("orderOfPlay")}
            >
              Order of Play
            </button>
          </nav>

          {activeSection === "players" && (
            <PlayerList
              tournament={tournament?._id || ""}
              event={activeEventId || ""}
            />
          )}
          {activeSection === "settings" && (
            <DrawSettings
              tournament={tournament?._id || ""}
              event={activeEventId || ""}
            />
          )}
          {activeSection === "draw" && (
            <Draw
              tournament={tournament?._id || ""}
              event={activeEventId || ""}
            />
          )}
          {activeSection === "orderOfPlay" && (
            <OrderOfPlay tournament={tournament ?? undefined} />
          )}
        </section>
      ) : null}

      {isEventModalOpen && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setIsEventModalOpen(false)}
          />
          <div className="absolute left-1/2 top-10 w-full max-w-2xl -translate-x-1/2 rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Add Event
              </h2>
              <button
                type="button"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
                onClick={() => setIsEventModalOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="event-name"
                >
                  Event name
                </label>
                <input
                  id="event-name"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={eventName}
                  onChange={(event) => setEventName(event.target.value)}
                  placeholder="e.g. Open Singles"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="event-gender"
                >
                  Gender
                </label>
                <select
                  id="event-gender"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={eventGender}
                  onChange={(event) =>
                    setEventGender(
                      event.target.value as "male" | "female" | "any",
                    )
                  }
                >
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="event-fees"
                >
                  Registration fees
                </label>
                <input
                  id="event-fees"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={registrationFees}
                  onChange={(event) => setRegistrationFees(event.target.value)}
                  placeholder="0"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="event-average-points"
                >
                  Average points (optional)
                </label>
                <input
                  id="event-average-points"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={averagePoints}
                  onChange={(event) => setAveragePoints(event.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="event-early-bird"
                >
                  Early bird fees (optional)
                </label>
                <input
                  id="event-early-bird"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={earlyBirdFees}
                  onChange={(event) => setEarlyBirdFees(event.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                onClick={() => setIsEventModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
                onClick={handleAddEvent}
                disabled={!eventName.trim() || !registrationFees.trim()}
              >
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditEventModalOpen && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setIsEditEventModalOpen(false)}
          />
          <div className="absolute left-1/2 top-10 w-full max-w-2xl -translate-x-1/2 rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Edit event
              </h2>
              <button
                type="button"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
                onClick={() => setIsEditEventModalOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="edit-event-name"
                >
                  Event name
                </label>
                <input
                  id="edit-event-name"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={editEventName}
                  onChange={(event) => setEditEventName(event.target.value)}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="edit-event-gender"
                >
                  Gender
                </label>
                <select
                  id="edit-event-gender"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={editEventGender}
                  onChange={(event) =>
                    setEditEventGender(
                      event.target.value as "male" | "female" | "any",
                    )
                  }
                >
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="edit-event-fees"
                >
                  Registration fees
                </label>
                <input
                  id="edit-event-fees"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={editRegistrationFees}
                  onChange={(event) =>
                    setEditRegistrationFees(event.target.value)
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="edit-event-average-points"
                >
                  Average points (optional)
                </label>
                <input
                  id="edit-event-average-points"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={editAveragePoints}
                  onChange={(event) => setEditAveragePoints(event.target.value)}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="edit-event-early-bird"
                >
                  Early bird fees (optional)
                </label>
                <input
                  id="edit-event-early-bird"
                  type="number"
                  min="0"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={editEarlyBirdFees}
                  onChange={(event) => setEditEarlyBirdFees(event.target.value)}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                onClick={() => setIsEditEventModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
                onClick={handleUpdateEvent}
                disabled={!editEventName.trim() || !editRegistrationFees.trim()}
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {isCourtsModalOpen && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setIsCourtsModalOpen(false)}
          />
          <div className="absolute left-1/2 top-10 w-full max-w-md -translate-x-1/2 rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Manage Courts
              </h2>
              <button
                type="button"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
                onClick={() => setIsCourtsModalOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mt-4">
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Court name"
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddCourt();
                  }}
                />
                <button
                  type="button"
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
                  onClick={handleAddCourt}
                  disabled={!newCourtName.trim()}
                >
                  Add
                </button>
              </div>
              <ul className="divide-y divide-slate-200">
                {courts.length === 0 && (
                  <li className="py-2 text-slate-500 text-sm">
                    No courts added yet.
                  </li>
                )}
                {courts.map((court) => (
                  <li
                    key={court.name}
                    className="flex items-center justify-between py-2"
                  >
                    <span
                      className={
                        court.active ? "" : "line-through text-slate-400"
                      }
                    >
                      {court.name}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={`rounded px-2 py-1 text-xs font-medium ${court.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}
                        onClick={() => handleToggleCourt(court.name)}
                      >
                        {court.active ? "Active" : "Inactive"}
                      </button>
                      <button
                        type="button"
                        className="rounded bg-rose-100 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-200"
                        onClick={() => handleDeleteCourt(court.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

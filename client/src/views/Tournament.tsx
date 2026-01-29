// --- TeamListDisplay: fetch player points, sum, sort, and display ---
function TeamListDisplay({ teams }: { teams: TeamItem[] }) {
  const [playerPoints, setPlayerPoints] = useState<Record<string, number>>({});
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, { name?: string; uid?: string | number }>
  >({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchPlayerData() {
      setLoading(true);
      const ids = Array.from(
        new Set(
          teams.flatMap((team) =>
            team.players
              .map((p) => (p._id ? String(p._id) : null))
              .filter(Boolean),
          ),
        ),
      );
      if (ids.length === 0) {
        setPlayerPoints({});
        setPlayerInfoMap({});
        setLoading(false);
        return;
      }
      try {
        const response = await fetch("http://localhost:5050/players/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        if (!response.ok) throw new Error("Failed to fetch players");
        const players = await response.json(); // [{_id, name, uid, points}]
        const pointsMap: Record<string, number> = {};
        const infoMap: Record<
          string,
          { name?: string; uid?: string | number }
        > = {};
        players.forEach((p: any) => {
          pointsMap[String(p._id)] = p.points ?? 0;
          infoMap[String(p._id)] = { name: p.name, uid: p.uid };
        });
        setPlayerPoints(pointsMap);
        setPlayerInfoMap(infoMap);
      } catch {
        setPlayerPoints({});
        setPlayerInfoMap({});
      } finally {
        setLoading(false);
      }
    }
    fetchPlayerData();
  }, [teams]);

  // Calculate team points and sort descending
  const teamsWithPoints = teams.map((team) => {
    const total = team.players.reduce(
      (sum, p) => sum + (p._id ? playerPoints[String(p._id)] || 0 : 0),
      0,
    );
    return { ...team, totalPoints: total };
  });
  const sortedTeams = [...teamsWithPoints].sort(
    (a, b) => b.totalPoints - a.totalPoints,
  );

  if (loading) {
    return <div className="text-xs text-slate-500">Loading team points…</div>;
  }

  return (
    <div className="mt-3 space-y-3">
      {sortedTeams.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
          No registered teams yet.
        </div>
      ) : (
        sortedTeams.map((team, index) => (
          <div
            key={team.createdAt + index}
            className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-3"
          >
            <div className="self-center flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
              {index + 1}
            </div>
            <div className="flex flex-1 items-start gap-4">
              <div className="flex-1 space-y-1">
                {team.players.map((player) => {
                  const info = player._id
                    ? playerInfoMap[String(player._id)]
                    : undefined;
                  return (
                    <div
                      key={player._id || `${player.uid}-${index}`}
                      className="text-sm font-semibold text-slate-700 flex items-center"
                    >
                      {info?.name || "Unnamed player"}
                      {info?.uid !== undefined && info?.uid !== null && (
                        <span className="ml-2 text-xs font-medium text-slate-500">
                          #{info.uid}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="w-72 text-center self-center">
                <p className="self-center text-sm font-semibold text-slate-700">
                  <span className="text-xs ml-2 font-semibold text-slate-500">
                    Team points:{" "}
                  </span>
                  {team.totalPoints}
                </p>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
import {
  mdiCalendar,
  mdiCash,
  mdiIdentifier,
  mdiHumanFemale,
  mdiHumanMale,
  mdiHumanMaleFemale,
  mdiPound,
} from "@mdi/js";
import Icon from "@mdi/react";
import { useEffect, useState } from "react";
import { useToast } from "../components/Toast";
import { NavLink, useParams } from "react-router-dom";

type TournamentDetails = {
  _id?: string;
  clientId?: string;
  client_id?: string;
  title?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  registrationOpens?: string;
  registrationEnds?: string;
  photo?: string;
  prizeMoney?: string;
  gender?: string;
  mainRefereeName?: string;
  mainRefereeEmail?: string;
  mainRefereeMobile?: string;
  tournamentDirectorName?: string;
  tournamentDirectorEmail?: string;
  tournamentDirectorMobile?: string;
  generalInfo?: string;
  general_info?: string;
  events?: EventItem[];
};

type EventItem = {
  name: string;
  gender?: "male" | "female" | "any";
  registrationFees?: number;
  averagePoints?: number | null;
  earlyBirdFees?: number | null;
  playersList?: TeamItem[];
  players?: Array<Record<string, unknown>>;
};

type PlayerSummary = {
  _id?: string;
  name?: string;
  email?: string;
  mobile?: string;
  uid?: number | string;
  gender?: "male" | "female";
};

type PlayerMinimal = {
  _id?: string;
  name?: string;
  uid?: number | string;
  email?: string;
  mobile?: string;
};

type TeamItem = {
  players: PlayerMinimal[];
  createdAt: string;
};

const API_URL = "http://localhost:5050/tournaments";
const CLIENTS_API_URL = "http://localhost:5050/clients";

export default function Tournament() {
  const { tournamentId } = useParams();
  const [tournament, setTournament] = useState<TournamentDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<string | null>(null);
  const [isRegistrationClosed, setIsRegistrationClosed] = useState(false);
  const [isGeneralInfoOpen, setIsGeneralInfoOpen] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [currency, setCurrency] = useState<string>("");
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [playerProfile, setPlayerProfile] = useState<PlayerSummary | null>(
    null,
  );
  const [partnerQuery, setPartnerQuery] = useState("");
  const [partnerResults, setPartnerResults] = useState<PlayerSummary[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<PlayerSummary | null>(
    null,
  );
  const [isSearching, setIsSearching] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const userType = localStorage.getItem("user_type");
  const userId = localStorage.getItem("user_id");
  const toast = useToast();

  useEffect(() => {
    if (!tournamentId) return;
    let isMounted = true;

    async function loadTournament() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/${tournamentId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as TournamentDetails;
        if (isMounted) {
          setTournament(data);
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

    loadTournament();
    return () => {
      isMounted = false;
    };
  }, [tournamentId]);

  useEffect(() => {
    if (!tournament?.registrationEnds) {
      setCountdown(null);
      setIsRegistrationClosed(false);
      return;
    }

    const endTime = Date.parse(tournament.registrationEnds);
    if (Number.isNaN(endTime)) {
      setCountdown(null);
      setIsRegistrationClosed(false);
      return;
    }

    function updateCountdown() {
      const now = Date.now();
      const diff = endTime - now;
      if (diff <= 0) {
        setCountdown("0d 0h 0m 0s");
        setIsRegistrationClosed(true);
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setCountdown(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      setIsRegistrationClosed(false);
    }

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [tournament?.registrationEnds]);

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
  }, [tournament?.clientId, tournament?.client_id]);

  useEffect(() => {
    if (userType !== "player" || !userId) return;
    let isMounted = true;
    async function loadPlayerProfile() {
      try {
        const response = await fetch(`http://localhost:5050/players/${userId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as PlayerSummary;
        if (isMounted) {
          setPlayerProfile({
            _id: data._id,
            name: data.name,
            email: data.email,
            mobile: data.mobile,
            uid: data.uid,
            gender: data.gender as "male" | "female" | undefined,
          });
        }
      } catch {
        if (isMounted) setPlayerProfile(null);
      }
    }

    loadPlayerProfile();
    return () => {
      isMounted = false;
    };
  }, [userId, userType]);

  useEffect(() => {
    if (!isRegisterModalOpen) return;
    const clientId = tournament?.clientId || tournament?.client_id;
    if (!clientId || !partnerQuery.trim()) {
      setPartnerResults([]);
      setIsSearching(false);
      return;
    }

    let isMounted = true;
    setIsSearching(true);
    const handle = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          clientId: String(clientId),
          q: partnerQuery.trim(),
          pageSize: "10",
        });
        const response = await fetch(
          `http://localhost:5050/players?${params.toString()}`,
        );
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as { items?: PlayerSummary[] };
        if (isMounted) {
          const items = Array.isArray(data.items) ? data.items : [];
          const filtered = items.filter((item) => item._id !== userId);
          setPartnerResults(filtered);
        }
      } catch {
        if (isMounted) setPartnerResults([]);
      } finally {
        if (isMounted) setIsSearching(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      window.clearTimeout(handle);
    };
  }, [
    partnerQuery,
    isRegisterModalOpen,
    tournament?.clientId,
    tournament?.client_id,
    userId,
  ]);

  const generalInfo =
    tournament?.generalInfo || tournament?.general_info || "—";

  function formatFee(value?: number | null) {
    if (value === null || value === undefined) return "—";
    if (!currency) return String(value);
    return `${value} ${currency}`;
  }

  function isPlayerRegistered(event: EventItem) {
    if (!userId) return false;
    const teams = Array.isArray(event.playersList) ? event.playersList : [];
    return teams.some((team) =>
      team.players?.some((player) => player._id === userId),
    );
  }

  function isPartnerRegistered(event: EventItem, partnerId?: string) {
    if (!partnerId) return false;
    const teams = Array.isArray(event.playersList) ? event.playersList : [];
    return teams.some((team) =>
      team.players?.some((player) => player._id === partnerId),
    );
  }

  function isGenderMismatch(event: EventItem) {
    if (!playerProfile?.gender) return false;
    if (!event.gender || event.gender === "any") return false;
    return event.gender !== playerProfile.gender;
  }

  function openRegisterModal(event: EventItem) {
    setSelectedEvent(event);
    setSelectedPartner(null);
    setPartnerQuery("");
    setPartnerResults([]);
    setRegisterError(null);
    setIsRegisterModalOpen(true);
  }

  function toMinimal(player: PlayerSummary): PlayerMinimal {
    return {
      _id: player._id,
      name: player.name,
      uid: player.uid,
      email: player.email,
      mobile: player.mobile,
    };
  }

  async function handleRegisterTeam() {
    if (!tournament || !selectedEvent) return;
    if (!playerProfile?._id) {
      setRegisterError("Player profile not found.");
      return;
    }
    if (!selectedPartner?._id) {
      setRegisterError("Select a partner to register.");
      return;
    }

    setRegisterError(null);
    const updatedEvents = (tournament.events || []).map((event) => {
      if (event.name !== selectedEvent.name) return event;
      const existingTeams = Array.isArray(event.playersList)
        ? event.playersList
        : [];
      const team: TeamItem = {
        players: [toMinimal(playerProfile), toMinimal(selectedPartner)],
        createdAt: new Date().toISOString(),
      };
      return {
        ...event,
        playersList: [...existingTeams, team],
      };
    });

    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournament((prev) =>
        prev ? { ...prev, events: updatedEvents } : prev,
      );
      setIsRegisterModalOpen(false);
      toast.success({
        title: "Registration successful",
        message: "You have been registered for the event.",
      });
    } catch (err) {
      setRegisterError(
        err instanceof Error ? err.message : "Failed to register team",
      );
    }
  }

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading tournament…
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-600">
          {error}
        </div>
      ) : !tournament ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Tournament not found.
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {countdown && (
            <div className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
              {isRegistrationClosed
                ? "Registration closed"
                : `Registration ends in ${countdown}`}
            </div>
          )}
          <div className="flex flex-col lg:flex-row">
            <div className="w-full lg:w-1/3">
              {tournament.photo ? (
                <button
                  type="button"
                  className="h-80 w-full lg:h-full"
                  onClick={() => setIsImageOpen(true)}
                >
                  <img
                    src={tournament.photo}
                    alt={tournament.title || "Tournament"}
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ) : (
                <div className="flex h-44 items-center justify-center bg-slate-100 text-sm text-slate-500 lg:h-full">
                  No image
                </div>
              )}
            </div>

            <div className="flex-1 space-y-6 p-6">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">
                  {tournament.title || "Tournament"}
                </h1>
                <p className="text-sm text-slate-500">
                  {tournament.location || "No location"}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Schedule
                  </p>
                  <p className="text-sm text-slate-700 flex items-center gap-1">
                    <Icon path={mdiCalendar} size={0.8} />{" "}
                    {tournament.startDate || "—"} {"to"}{" "}
                    {tournament.endDate || "—"}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                    Registration
                  </p>
                  <p className="text-sm text-slate-700 flex items-center gap-1">
                    <Icon path={mdiCalendar} size={0.8} />{" "}
                    {tournament.registrationOpens || "—"} {"to"}{" "}
                    {tournament.registrationEnds || "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Prize money
                  </p>
                  <p className="text-sm text-slate-700 flex items-center gap-1">
                    <Icon path={mdiCash} size={0.8} />{" "}
                    {tournament.prizeMoney || "—"}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                    Gender
                  </p>
                  <p className="text-xs font-semibold uppercase text-slate-500 flex items-center">
                    <Icon
                      path={
                        tournament?.gender === "male"
                          ? mdiHumanMale
                          : tournament?.gender === "female"
                            ? mdiHumanFemale
                            : mdiHumanMaleFemale
                      }
                      size={0.8}
                    />{" "}
                    {tournament.gender || "—"}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Main referee
                  </p>
                  <p className="text-sm text-slate-700">
                    {tournament.mainRefereeName || "—"}
                  </p>
                  <p className="text-sm text-slate-600">
                    {tournament.mainRefereeEmail || "—"}
                  </p>
                  <p className="text-sm text-slate-600">
                    {tournament.mainRefereeMobile || "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Tournament director
                  </p>
                  <p className="text-sm text-slate-700">
                    {tournament.tournamentDirectorName || "—"}
                  </p>
                  <p className="text-sm text-slate-600">
                    {tournament.tournamentDirectorEmail || "—"}
                  </p>
                  <p className="text-sm text-slate-600">
                    {tournament.tournamentDirectorMobile || "—"}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <button
                  type="button"
                  className="flex w-full items-center justify-between text-left"
                  onClick={() => setIsGeneralInfoOpen((prev) => !prev)}
                >
                  <span className="text-xs font-semibold uppercase text-slate-500">
                    General info
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {isGeneralInfoOpen ? "Hide" : "Show"}
                  </span>
                </button>
                {isGeneralInfoOpen && (
                  <p className="mt-2 text-sm text-slate-700 whitespace-pre-line">
                    {generalInfo}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Events
                  </p>
                  <span className="text-xs text-slate-400">
                    {Array.isArray(tournament.events)
                      ? `${tournament.events.length} events`
                      : "0 events"}
                  </span>
                </div>
                {Array.isArray(tournament.events) &&
                tournament.events.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {tournament.events.map((event) => {
                      const isSelected = selectedEvent?.name === event.name;

                      return (
                        <div
                          key={event.name}
                          className={`cursor-pointer rounded-lg border p-3 transition ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-50"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            const target = e.target as HTMLElement;
                            if (target.closest("button, a")) return;
                            setSelectedEvent((prev) =>
                              prev?.name === event.name ? null : event,
                            );
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedEvent((prev) =>
                                prev?.name === event.name ? null : event,
                              );
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {event.name}
                              </p>
                              <p className="text-xs text-slate-500 capitalize flex items-center gap-1">
                                <Icon
                                  path={
                                    event?.gender === "male"
                                      ? mdiHumanMale
                                      : event?.gender === "female"
                                        ? mdiHumanFemale
                                        : mdiHumanMaleFemale
                                  }
                                  size={0.8}
                                />{" "}
                                {event.gender || "—"}
                              </p>
                            </div>
                            {userType === "player" ? (
                              isPlayerRegistered(event) ? (
                                <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                                  Already registered
                                </span>
                              ) : isGenderMismatch(event) ? (
                                <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                                  Gender not eligible
                                </span>
                              ) : !isRegistrationClosed ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openRegisterModal(event);
                                  }}
                                >
                                  Register
                                </button>
                              ) : null
                            ) : !userType ? (
                              <NavLink
                                to="/login"
                                className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Login to register
                              </NavLink>
                            ) : null}
                          </div>
                          <div className="mt-2 text-xs text-slate-600">
                            <p>
                              Registration fees:{" "}
                              {formatFee(event.registrationFees)}
                            </p>
                            <p>
                              Early bird fees: {formatFee(event.earlyBirdFees)}
                            </p>
                            <p>Average points: {event.averagePoints ?? "—"}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Tournament has no events yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {selectedEvent && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Selected event
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {selectedEvent.name}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Player List
            </p>
            {Array.isArray(selectedEvent.playersList) &&
            selectedEvent.playersList.length > 0 ? (
              <TeamListDisplay teams={selectedEvent.playersList} />
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No registered teams yet.
              </p>
            )}
          </div>
        </div>
      )}
      {isImageOpen && tournament?.photo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6">
          <div className="relative">
            <button
              type="button"
              className="absolute -right-3 -top-3 rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow"
              onClick={() => setIsImageOpen(false)}
              aria-label="Close image"
            >
              ✕
            </button>
            <img
              src={tournament.photo}
              alt={tournament.title || "Tournament"}
              className="max-h-[85vh] max-w-[90vw] rounded-lg"
            />
          </div>
          <button
            type="button"
            className="absolute inset-0"
            onClick={() => setIsImageOpen(false)}
            aria-label="Close image"
          />
        </div>
      )}
      {isRegisterModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Register team
                </h2>
                <p className="text-sm text-slate-500">
                  {tournament?.title || "Tournament"} • {selectedEvent.name}
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-semibold text-slate-500"
                onClick={() => setIsRegisterModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Your details
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {playerProfile?.name ||
                    localStorage.getItem("user_name") ||
                    "—"}
                </p>
                <p className="text-xs text-slate-500">
                  {playerProfile?.email ||
                    localStorage.getItem("user_email") ||
                    "—"}
                </p>
                <p className="text-xs text-slate-500">
                  UID: {playerProfile?.uid ?? "—"}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Partner search
                </label>
                <input
                  type="text"
                  className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Search by name, email, mobile, or UID"
                  value={partnerQuery}
                  onChange={(event) => setPartnerQuery(event.target.value)}
                />
                <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                  {isSearching ? (
                    <p className="text-xs text-slate-500">Searching…</p>
                  ) : partnerResults.length === 0 ? (
                    <p className="text-xs text-slate-500">No partners found.</p>
                  ) : (
                    partnerResults.map((player) => {
                      const alreadyRegistered = selectedEvent
                        ? isPartnerRegistered(selectedEvent, player._id)
                        : false;
                      const isSelected = selectedPartner?._id === player._id;

                      return (
                        <button
                          key={player._id}
                          type="button"
                          disabled={alreadyRegistered}
                          className={`w-full rounded-md border px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-50"
                              : "border-slate-200"
                          } ${
                            alreadyRegistered
                              ? "cursor-not-allowed bg-slate-50 text-slate-400"
                              : "hover:bg-slate-50"
                          }`}
                          onClick={() =>
                            !alreadyRegistered && setSelectedPartner(player)
                          }
                        >
                          <p className="text-sm font-semibold">
                            {player.name || "Unnamed player"}
                          </p>
                          <p className="text-xs">
                            {player.email || "—"} • {player.mobile || "—"} •
                            UID: {player.uid ?? "—"}
                          </p>
                          {alreadyRegistered && (
                            <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                              Already registered
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {registerError && (
              <p className="mt-3 text-sm text-red-600">{registerError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                onClick={() => setIsRegisterModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                onClick={handleRegisterTeam}
              >
                Confirm registration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

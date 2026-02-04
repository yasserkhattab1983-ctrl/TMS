import { useEffect, useState } from "react";
import { useToast } from "../../../components/Toast";

type PlayerMinimal = {
  _id?: string;
  name?: string;
  uid?: number | string;
  gender?: string;
  points?: number | null;
};

type TeamItem = {
  players: PlayerMinimal[];
  createdAt?: string;
};

type EventItem = {
  name: string;
  gender: string;
  playersList?: TeamItem[];
};

type TournamentResponse = {
  clientId?: string;
  client_id?: string;
  events?: EventItem[];
};

const API_URL = "http://localhost:5050/tournaments";

export default function PlayerList({
  event,
  tournament,
}: {
  event: string;
  tournament: string;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [tournamentEvents, setTournamentEvents] = useState<EventItem[]>([]);
  const [clientId, setClientId] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PlayerMinimal[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [playerOne, setPlayerOne] = useState<PlayerMinimal | null>(null);
  const [playerTwo, setPlayerTwo] = useState<PlayerMinimal | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [playerPointsMap, setPlayerPointsMap] = useState<
    Record<string, number>
  >({});
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, PlayerMinimal>
  >({});

  const toast = useToast();

  useEffect(() => {
    if (!tournament || !event) return;
    let isMounted = true;

    async function loadPlayers() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/${tournament}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as TournamentResponse;
        setTournamentEvents(Array.isArray(data.events) ? data.events : []);
        setClientId(
          typeof data.clientId === "string"
            ? data.clientId
            : typeof data.client_id === "string"
              ? data.client_id
              : "",
        );
        const matchedEvent = (data.events || []).find(
          (item) => item.name === event,
        );
        const list = Array.isArray(matchedEvent?.playersList)
          ? matchedEvent?.playersList
          : [];
        if (isMounted) {
          setTeams(list);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load players",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadPlayers();
    return () => {
      isMounted = false;
    };
  }, [event, tournament]);

  useEffect(() => {
    if (!isModalOpen) return;
    if (!clientId || !searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let isMounted = true;
    setIsSearching(true);
    const handle = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          clientId,
          q: searchQuery.trim(),
          pageSize: "10",
        });
        const response = await fetch(
          `http://localhost:5050/players?${params.toString()}`,
        );
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as { items?: PlayerMinimal[] };
        if (isMounted) {
          setSearchResults(Array.isArray(data.items) ? data.items : []);
        }
      } catch {
        if (isMounted) setSearchResults([]);
      } finally {
        if (isMounted) setIsSearching(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      window.clearTimeout(handle);
    };
  }, [clientId, isModalOpen, searchQuery]);

  useEffect(() => {
    // Fetch player details for all unique player IDs in teams using bulk API
    const playerIds = Array.from(
      new Set(
        teams.flatMap((team) =>
          (team.players || [])
            .map((player) => player._id)
            .filter((id): id is string => Boolean(id)),
        ),
      ),
    );
    if (playerIds.length === 0) {
      setPlayerInfoMap({});
      return;
    }
    let isMounted = true;
    async function fetchPlayerInfo() {
      try {
        const response = await fetch("http://localhost:5050/players/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: playerIds }),
        });
        if (!response.ok) throw new Error("Failed to fetch players");
        const players = await response.json(); // [{_id, name, uid, points}]
        const infoMap: Record<string, PlayerMinimal> = {};
        players.forEach((p: any) => {
          infoMap[String(p._id)] = {
            _id: p._id,
            name: p.name,
            uid: p.uid,
          };
        });
        if (isMounted) setPlayerInfoMap(infoMap);
      } catch {
        if (isMounted) setPlayerInfoMap({});
      }
    }
    fetchPlayerInfo();
    return () => {
      isMounted = false;
    };
  }, [teams]);

  useEffect(() => {
    // Fetch player points for all unique player IDs in teams using bulk API
    const playerIds = Array.from(
      new Set(
        teams.flatMap((team) =>
          (team.players || [])
            .map((player) => player._id)
            .filter((id): id is string => Boolean(id)),
        ),
      ),
    );
    if (playerIds.length === 0) {
      setPlayerPointsMap({});
      return;
    }
    let isMounted = true;
    async function loadPoints() {
      try {
        const response = await fetch("http://localhost:5050/players/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: playerIds }),
        });
        if (!response.ok) throw new Error("Failed to fetch players");
        const players = await response.json(); // [{_id, name, uid, points}]
        if (isMounted) {
          const nextMap = players.reduce(
            (acc: Record<string, number>, p: any) => {
              acc[String(p._id)] = p.points ?? 0;
              return acc;
            },
            {},
          );
          setPlayerPointsMap(nextMap);
        }
      } catch {
        if (isMounted) setPlayerPointsMap({});
      }
    }
    loadPoints();
    return () => {
      isMounted = false;
    };
  }, [teams]);

  async function handleAddTeam() {
    if (!playerOne?._id || !playerTwo?._id) {
      setSaveError("Select two players to create a team.");
      return;
    }
    if (playerOne._id === playerTwo._id) {
      setSaveError("Players must be different.");
      return;
    }

    setSaveError(null);
    const updatedEvents = tournamentEvents.map((item) => {
      if (item.name !== event) return item;
      const existingTeams = Array.isArray(item.playersList)
        ? item.playersList
        : [];
      const newTeam: TeamItem = {
        players: [{ _id: playerOne._id }, { _id: playerTwo._id }],
        createdAt: new Date().toISOString(),
      };
      return {
        ...item,
        playersList: [...existingTeams, newTeam],
      };
    });

    try {
      const response = await fetch(`${API_URL}/${tournament}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournamentEvents(updatedEvents);
      const updatedList = updatedEvents.find((item) => item.name === event);
      setTeams(
        Array.isArray(updatedList?.playersList) ? updatedList.playersList : [],
      );
      setPlayerOne(null);
      setPlayerTwo(null);
      setSearchQuery("");
      setSearchResults([]);
      setIsModalOpen(false);
      toast.success({
        title: "Team Added",
        message: "Team has been added successfully!",
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to add team");
    }
  }

  async function handleRemoveTeam(indexToRemove: number) {
    const confirmDelete = window.confirm("Remove this team from the event?");
    if (!confirmDelete) return;

    const updatedEvents = tournamentEvents.map((item) => {
      if (item.name !== event) return item;
      const existingTeams = Array.isArray(item.playersList)
        ? item.playersList
        : [];
      return {
        ...item,
        playersList: existingTeams.filter((_, idx) => idx !== indexToRemove),
      };
    });

    try {
      const response = await fetch(`${API_URL}/${tournament}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournamentEvents(updatedEvents);
      const updatedList = updatedEvents.find((item) => item.name === event);
      setTeams(
        Array.isArray(updatedList?.playersList) ? updatedList.playersList : [],
      );
      toast.success({
        title: "Team removed",
        message: "Team has been removed.",
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to remove team",
      );
    }
  }

  const registeredPlayerIds = new Set(
    teams.flatMap((team) =>
      (team.players || [])
        .map((player) => player._id)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const currentEvent = tournamentEvents.find((item) => item.name === event);

  function normalizeGender(value?: string) {
    const normalized = (value || "").toLowerCase();
    if (normalized === "m") return "male";
    if (normalized === "f") return "female";
    return normalized;
  }

  function isGenderIneligible(playerGender?: string) {
    if (!currentEvent || currentEvent.gender === "any") return false;
    const eventGender = normalizeGender(currentEvent.gender);
    const normalizedPlayer = normalizeGender(playerGender);
    if (!normalizedPlayer) return false;
    return eventGender !== normalizedPlayer;
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading player list…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-600">
        {error}
      </div>
    );
  }

  // Sort teams by total points descending
  const sortedTeams = [...teams].sort((a, b) => {
    const pointsA =
      a.players?.reduce(
        (sum, player) =>
          sum + (player._id ? playerPointsMap[player._id] || 0 : 0),
        0,
      ) ?? 0;
    const pointsB =
      b.players?.reduce(
        (sum, player) =>
          sum + (player._id ? playerPointsMap[player._id] || 0 : 0),
        0,
      ) ?? 0;
    return pointsB - pointsA;
  });

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Players list</h3>
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          onClick={() => {
            setIsModalOpen(true);
            setSearchQuery("");
            setSearchResults([]);
            setPlayerOne(null);
            setPlayerTwo(null);
            setSaveError(null);
          }}
        >
          + Add Team
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {sortedTeams.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
            No registered teams yet.
          </div>
        ) : (
          sortedTeams.map((team, index) => (
            <div
              key={`${event}-team-${index}`}
              className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-3"
            >
              <div className="self-center flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {index + 1}
              </div>
              <div className="flex flex-1 items-start gap-4">
                <div className="flex-1 space-y-1">
                  {team.players?.map((player) => {
                    const info = player._id
                      ? playerInfoMap[player._id]
                      : undefined;
                    return (
                      <div
                        key={player._id || `${index}`}
                        className="text-sm font-semibold text-slate-700"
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
                    {team.players?.reduce(
                      (sum, player) =>
                        sum +
                        (player._id ? playerPointsMap[player._id] || 0 : 0),
                      0,
                    ) ?? 0}
                  </p>
                </div>
                <div className="w-12 text-right self-center">
                  <button
                    type="button"
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    onClick={() => handleRemoveTeam(index)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Add Team
                </h2>
                <p className="text-sm text-slate-500">
                  Search and select two players.
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-semibold text-slate-500"
                onClick={() => setIsModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Selected players
                </p>
                <div className="mt-3 space-y-2">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-sm text-slate-600">
                    {playerOne?.name || "Player 1 not selected"}
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-sm text-slate-600">
                    {playerTwo?.name || "Player 2 not selected"}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Player search
                </label>
                <input
                  type="text"
                  className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Search by name, email, mobile, or UID"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
                <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {isSearching ? (
                    <p className="text-xs text-slate-500">Searching…</p>
                  ) : searchResults.length === 0 ? (
                    <p className="text-xs text-slate-500">No players found.</p>
                  ) : (
                    searchResults.map((player) => {
                      const alreadyRegistered = player._id
                        ? registeredPlayerIds.has(player._id)
                        : false;
                      const genderIneligible = isGenderIneligible(
                        player.gender,
                      );
                      const isDisabled = alreadyRegistered || genderIneligible;

                      return (
                        <button
                          key={player._id}
                          type="button"
                          disabled={isDisabled}
                          className={`w-full rounded-md border px-3 py-2 text-left text-xs transition ${
                            isDisabled
                              ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                          onClick={() => {
                            if (isDisabled) return;
                            if (!playerOne || playerOne._id === player._id) {
                              setPlayerOne(player);
                              return;
                            }
                            if (!playerTwo || playerTwo._id === player._id) {
                              setPlayerTwo(player);
                              return;
                            }
                            setPlayerOne(player);
                          }}
                        >
                          <p className="text-sm font-semibold">
                            {player.name || "Unnamed player"}
                          </p>
                          {player.uid !== undefined && player.uid !== null && (
                            <p className="text-xs">#{player.uid}</p>
                          )}
                          {alreadyRegistered && (
                            <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                              Already registered
                            </p>
                          )}
                          {genderIneligible && (
                            <p className="mt-1 text-[11px] font-semibold text-amber-700">
                              Gender not eligible
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {saveError && (
              <p className="mt-3 text-sm text-red-600">{saveError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                onClick={handleAddTeam}
              >
                Add Team
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

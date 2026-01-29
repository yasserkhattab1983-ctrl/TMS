import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Icon from "@mdi/react";
import { mdiHumanFemale, mdiHumanMale, mdiPound } from "@mdi/js";
import SavePlayer from "./SavePlayer";

type Player = {
  _id?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  dob?: string;
  mobile?: string;
  gender?: string;
  active?: boolean;
  photo?: string;
  idDocument?: string;
  clientId?: string;
  client_id?: string;
  uid?: string;
  points?: number | null;
};

const API_URL = "http://localhost:5050/players";

function getDisplayName(player: Player) {
  if (player.name) return player.name;
  const fullName = `${player.firstName || ""} ${player.lastName || ""}`.trim();
  return fullName || player.email || "Unnamed player";
}

export default function Players() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activePlayerId, setActivePlayerId] = useState<string | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const pageSize = 5;

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    const userName = localStorage.getItem("user_name");
    const userType = localStorage.getItem("user_type");
    if (!userName || (userType !== "client_admin" && userType !== "referee")) {
      navigate("/login");
      return;
    }

    if (!id) {
      navigate("/login");
      return;
    }

    const clientId = id;
    let isMounted = true;
    async function loadPlayers() {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          clientId: clientId,
          page: currentPage.toString(),
          pageSize: pageSize.toString(),
          q: debouncedQuery,
          gender: genderFilter,
        });
        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as {
          items?: Player[];
          total?: number;
        };
        if (isMounted) {
          setPlayers(Array.isArray(data.items) ? data.items : []);
          setTotalPlayers(typeof data.total === "number" ? data.total : 0);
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
  }, [id, navigate, currentPage, debouncedQuery, genderFilter]);

  const totalPages = Math.max(1, Math.ceil(totalPlayers / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, genderFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function refreshPlayers() {
    if (!id) return;
    const clientId = id;
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        clientId: clientId,
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
        q: debouncedQuery,
        gender: genderFilter,
      });
      const response = await fetch(`${API_URL}?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      const data = (await response.json()) as {
        items?: Player[];
        total?: number;
      };
      setPlayers(Array.isArray(data.items) ? data.items : []);
      setTotalPlayers(typeof data.total === "number" ? data.total : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load players");
    } finally {
      setIsLoading(false);
    }
  }

  function openDrawer(playerId?: string) {
    setActivePlayerId(playerId);
    setIsDrawerOpen(true);
  }

  function closeDrawer() {
    setIsDrawerOpen(false);
    setActivePlayerId(undefined);
  }

  async function deletePlayer(playerId?: string, playerName?: string) {
    if (!playerId) return;
    const confirmDelete = window.confirm(
      `Delete ${playerName || "this player"}? This action cannot be undone.`,
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${playerId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setPlayers((prev) => prev.filter((player) => player._id !== playerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete player");
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Players</h1>
          <p className="text-sm text-slate-600">
            {players.length} of {totalPlayers} players
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="player-search"
            >
              Search
            </label>
            <input
              id="player-search"
              type="text"
              className="mt-1 w-64 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Search by name, email, or mobile"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="gender-filter"
            ></label>
            <select
              id="gender-filter"
              className="mt-1 w-40 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={genderFilter}
              onChange={(event) => setGenderFilter(event.target.value)}
            >
              <option value="">Any Gender</option>
              <option value="m">Male</option>
              <option value="f">Female</option>
            </select>
          </div>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            onClick={() => openDrawer()}
          >
            + New Player
          </button>
        </div>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-600">Loading players…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : players.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">No players found.</div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {players.map((player) => (
              <li key={player._id || getDisplayName(player)} className="p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        <span>{getDisplayName(player)}</span>
                        {player.gender && (
                          <Icon
                            path={
                              player.gender === "m"
                                ? mdiHumanMale
                                : mdiHumanFemale
                            }
                            size={0.8}
                          />
                        )}
                        <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                          <Icon path={mdiPound} size={0.6} />
                          {player.uid || "—"}
                        </span>
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          player.active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {player.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {player.email || "No email"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Points: {player.points ?? 0}
                    </p>
                    <p className="text-xs text-slate-500">
                      DOB: {player.dob || "—"} Mobile:{" "}
                      {player.mobile || "—"}{" "}
                    </p>
                  </div>
                  <div className="mt-3 flex justify-end sm:mt-0">
                    <div className="flex items-center gap-2">
                      {player.photo ? (
                        <a
                          href={player.photo}
                          download
                          className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        >
                          Download photo
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No photo</span>
                      )}
                      {player.idDocument ? (
                        <a
                          href={player.idDocument}
                          download
                          className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        >
                          Download ID
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No ID</span>
                      )}
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        onClick={() => openDrawer(player._id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 shadow-sm transition hover:bg-red-100"
                        onClick={() =>
                          deletePlayer(player._id, getDisplayName(player))
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {totalPlayers > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Page {safePage} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage(1)}
              disabled={safePage === 1}
            >
              First
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={safePage === 1}
            >
              Prev
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={safePage === totalPages}
            >
              Next
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage(totalPages)}
              disabled={safePage === totalPages}
            >
              Last
            </button>
          </div>
        </div>
      )}
      {isDrawerOpen && id && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={closeDrawer}
          />
          <div className="absolute right-0 top-0 h-full w-full max-w-2xl overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {activePlayerId ? "Update player" : "Create player"}
              </h2>
              <button
                type="button"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
                onClick={closeDrawer}
              >
                Close
              </button>
            </div>
            <div className="p-6">
              <SavePlayer
                clientId={id}
                playerId={activePlayerId}
                onClose={closeDrawer}
                onSaved={async () => {
                  await refreshPlayers();
                  closeDrawer();
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

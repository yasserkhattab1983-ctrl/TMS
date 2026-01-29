import { useEffect, useMemo, useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import SaveTournament from "./SaveTournament";
import Icon from "@mdi/react";
import { mdiCancel, mdiCheckBold } from "@mdi/js";

type Tournament = {
  _id?: string;
  title?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  registrationOpens?: string;
  registrationEnds?: string;
  prizeMoney?: string;
  photo?: string;
  mainRefereeName?: string;
  mainRefereeEmail?: string;
  mainRefereeMobile?: string;
  tournamentDirectorName?: string;
  tournamentDirectorEmail?: string;
  tournamentDirectorMobile?: string;
  generalInfo?: string;
  gender?: string;
  published?: boolean;
};

const API_URL = "http://localhost:5050/tournaments";

export default function Tournaments() {
  const { id, tournamentId } = useParams();
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTournamentId, setActiveTournamentId] = useState<
    string | undefined
  >();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalTournaments, setTotalTournaments] = useState(0);
  const pageSize = 10;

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

    const handle = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [query, id, navigate]);

  useEffect(() => {
    if (tournamentId) return;
    if (!id) return;
    const clientId = id;
    let isMounted = true;

    async function loadTournaments() {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          clientId: clientId,
          page: currentPage.toString(),
          pageSize: pageSize.toString(),
          q: debouncedQuery,
        });
        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as {
          items?: Tournament[];
          total?: number;
        };
        if (isMounted) {
          setTournaments(Array.isArray(data.items) ? data.items : []);
          setTotalTournaments(typeof data.total === "number" ? data.total : 0);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load tournaments",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadTournaments();
    return () => {
      isMounted = false;
    };
  }, [id, currentPage, debouncedQuery, tournamentId]);

  const totalPages = Math.max(1, Math.ceil(totalTournaments / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function refreshTournaments() {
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
      });
      const response = await fetch(`${API_URL}?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      const data = (await response.json()) as {
        items?: Tournament[];
        total?: number;
      };
      setTournaments(Array.isArray(data.items) ? data.items : []);
      setTotalTournaments(typeof data.total === "number" ? data.total : 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tournaments",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function openDrawer(tournamentId?: string) {
    setActiveTournamentId(tournamentId);
    setIsDrawerOpen(true);
  }

  function closeDrawer() {
    setIsDrawerOpen(false);
    setActiveTournamentId(undefined);
  }

  async function deleteTournament(tournamentId?: string, title?: string) {
    if (!tournamentId) return;
    const confirmDelete = window.confirm(
      `Delete ${title || "this tournament"}? This action cannot be undone.`,
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournaments((prev) => prev.filter((t) => t._id !== tournamentId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete tournament",
      );
    }
  }

  async function togglePublish(tournamentId?: string, published?: boolean) {
    if (!tournamentId) return;
    const nextValue = !published;
    try {
      const response = await fetch(`${API_URL}/${tournamentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: nextValue }),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setTournaments((prev) =>
        prev.map((tournament) =>
          tournament._id === tournamentId
            ? { ...tournament, published: nextValue }
            : tournament,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update tournament",
      );
    }
  }

  if (tournamentId) {
    return <Outlet />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Tournaments</h1>
          <p className="text-sm text-slate-600">
            {tournaments.length} of {totalTournaments} tournaments
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="tournament-search"
            >
              Search
            </label>
            <input
              id="tournament-search"
              type="text"
              className="mt-1 w-64 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Search by title or location"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            onClick={() => openDrawer()}
          >
            + New Tournament
          </button>
        </div>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-600">Loading tournaments…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : tournaments.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            No tournaments found.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {tournaments.map((tournament) => (
              <li key={tournament._id || tournament.title} className="p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {tournament.photo ? (
                    <img
                      src={tournament.photo}
                      alt={tournament.title || "Tournament"}
                      className="h-52 w-40 rounded object-cover"
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col gap-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {tournament.title || "Untitled tournament"}
                        </p>
                        <p className="text-xs text-slate-500">
                          Status: {tournament.published ? "Published" : "Draft"}{" "}
                          <Icon
                            path={
                              tournament.published ? mdiCheckBold : mdiCancel
                            }
                            size={0.75}
                            className="inline-block ml-1 text-slate-400"
                          />
                        </p>
                        <p className="text-xs text-slate-500">
                          {tournament.location || "No location"}
                        </p>
                        <p className="text-xs text-slate-500">
                          Duration: {tournament.startDate || "—"} {" to "}
                          {tournament.endDate || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          Registration: {tournament.registrationOpens || "—"}
                          {" to "}
                          {tournament.registrationEnds || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          Prize: {tournament.prizeMoney}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">
                          Gender: {tournament.gender}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-slate-500">
                      <p>
                        Main referee: {tournament.mainRefereeName || "—"} ·{" "}
                        {tournament.mainRefereeEmail || "—"} ·{" "}
                        {tournament.mainRefereeMobile || "—"}
                      </p>
                      <p>
                        Director: {tournament.tournamentDirectorName || "—"} ·{" "}
                        {tournament.tournamentDirectorEmail || "—"} ·{" "}
                        {tournament.tournamentDirectorMobile || "—"}
                      </p>
                      {tournament.generalInfo ? (
                        <p className="mt-2">{tournament.generalInfo}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold shadow-sm transition ${
                          tournament.published
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                        onClick={() =>
                          togglePublish(tournament._id, tournament.published)
                        }
                      >
                        {tournament.published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        onClick={() =>
                          navigate(`/${id}/tournaments/${tournament._id}`)
                        }
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        onClick={() => openDrawer(tournament._id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 shadow-sm transition hover:bg-red-100"
                        onClick={() =>
                          deleteTournament(tournament._id, tournament.title)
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

      {totalTournaments > 0 && (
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
                {activeTournamentId ? "Update tournament" : "Create tournament"}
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
              <SaveTournament
                clientId={id}
                tournamentId={activeTournamentId}
                onClose={closeDrawer}
                onSaved={async () => {
                  await refreshTournaments();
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

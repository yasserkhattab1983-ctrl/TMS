import {
  mdiCalendar,
  mdiCash,
  mdiHumanFemale,
  mdiHumanMale,
  mdiHumanMaleFemale,
  mdiMapMarker,
} from "@mdi/js";
import Icon from "@mdi/react";
import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";

type Tournament = {
  _id?: string;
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
};

const API_URL = "http://localhost:5050/tournaments/public";

export default function Home() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const userType = localStorage.getItem("user_type");

  useEffect(() => {
    if (!expandedId) return;
    function handleClickOutside(event: MouseEvent) {
      const activePopover = document.querySelector(
        `[data-popover-id="${expandedId}"]`,
      );
      if (!activePopover) {
        setExpandedId(null);
        return;
      }
      if (
        event.target instanceof Node &&
        activePopover.contains(event.target)
      ) {
        return;
      }
      setExpandedId(null);
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [expandedId]);

  useEffect(() => {
    if (!id) return;
    const clientId = id;
    let isMounted = true;
    async function loadTournaments() {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ clientId });
        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as {
          items?: Tournament[];
        };
        if (isMounted) {
          setTournaments(Array.isArray(data.items) ? data.items : []);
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
  }, [id]);

  function handleCardClick(tournamentId?: string) {
    if (!id || !tournamentId) return;
    navigate(`/${id}/home/${tournamentId}`);
  }

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading tournaments…
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-600">
          {error}
        </div>
      ) : tournaments.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No published tournaments yet.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((tournament, index) => {
            const cardId = tournament._id || tournament.title || `${index}`;
            const isExpanded = expandedId === cardId;
            const generalInfo =
              tournament.generalInfo || tournament.general_info || "—";

            return (
              <article
                key={cardId}
                className="relative flex h-full cursor-pointer flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
                onClick={() => handleCardClick(tournament._id)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleCardClick(tournament._id);
                  }
                }}
              >
                {tournament.photo ? (
                  <img
                    src={tournament.photo}
                    alt={tournament.title || "Tournament"}
                    className="h-96 w-full rounded-t-xl object-cover object-top"
                  />
                ) : (
                  <div className="flex h-44 items-center justify-center rounded-t-xl bg-slate-100 text-sm text-slate-500">
                    No image
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1 p-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {tournament.title || "Tournament"}
                    </h2>
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <Icon path={mdiMapMarker} size={0.8} />{" "}
                      {tournament.location || "No location"}
                    </p>
                  </div>
                  <div className="text-xs text-slate-500">
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <Icon path={mdiCalendar} size={0.8} />{" "}
                      {tournament.startDate || "—"} {"to"}{" "}
                      {tournament.endDate || "—"}
                    </p>
                    <p className="capitalize flex items-center gap-1">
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
                    <p className="flex items-center gap-1">
                      <Icon path={mdiCash} size={0.8} />{" "}
                      {tournament.prizeMoney || "—"}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

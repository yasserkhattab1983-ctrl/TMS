import { useEffect, useState } from "react";
import { mdiPound } from "@mdi/js";
import Icon from "@mdi/react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { useToast } from "../../../components/Toast";

const API_URL = "http://localhost:5050/tournaments";
const ItemTypes = { TEAM: "team" };

type PlayerMinimal = {
  _id?: string;
  name?: string;
  uid?: number | string;
  email?: string;
  mobile?: string;
};
type TeamItem = {
  playerIds: string[];
  players: PlayerMinimal[];
  createdAt: string;
};

export default function Draw({
  event,
  tournament,
}: {
  event: string;
  tournament: string;
}) {
  const [tournamentData, setTournamentData] = useState<any>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [draw, setDraw] = useState<any>(null);
  const [numSeeds, setNumSeeds] = useState<number | "">("");
  const [playerPoints, setPlayerPoints] = useState<Record<string, number>>({});
  const [groups, setGroups] = useState<any[]>([]);
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, PlayerMinimal>
  >({});
  const toast = useToast();

  useEffect(() => {
    async function fetchTournament() {
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/${tournament}`);
        if (!response.ok) throw new Error("Failed to fetch tournament");
        const data = await response.json();
        setTournamentData(data);
        const ev = (data.events || []).find((e: any) => e.name === event);
        setEventData(ev);
        setDraw(ev?.draw || null);
        // Fetch player points for all players in all teams using bulk API
        const teams = Array.isArray(ev?.playersList) ? ev.playersList : [];
        const playerIds = Array.from(
          new Set(
            teams
              .flatMap((team: TeamItem) =>
                (team.players || []).map((p) => p._id),
              )
              .filter(Boolean),
          ),
        );
        if (playerIds.length > 0) {
          const bulkRes = await fetch("http://localhost:5050/players/bulk", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: playerIds }),
          });
          if (!bulkRes.ok) throw new Error("Failed to fetch players");
          const players = await bulkRes.json(); // [{_id, name, uid, points}]
          const pointsMap: Record<string, number> = {};
          players.forEach((p: any) => {
            pointsMap[String(p._id)] = p.points ?? 0;
          });
          setPlayerPoints(pointsMap);
        } else {
          setPlayerPoints({});
        }
      } catch {
        setTournamentData(null);
        setEventData(null);
        setDraw(null);
        setPlayerPoints({});
      } finally {
        setLoading(false);
      }
    }
    fetchTournament();
  }, [event, tournament]);

  useEffect(() => {
    // Fetch player details for all unique player IDs in all groups using bulk API
    const playerIds = Array.from(
      new Set(
        groups.flatMap((group) =>
          group.teams.flatMap((team: any) =>
            (team.playerIds || team.players || []).filter(Boolean),
          ),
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
        const pointsMap: Record<string, number> = {};
        players.forEach((p: any) => {
          infoMap[String(p._id)] = {
            _id: p._id,
            name: p.name,
            uid: p.uid,
          };
          pointsMap[String(p._id)] = p.points ?? 0;
        });
        if (isMounted) {
          setPlayerInfoMap(infoMap);
          setPlayerPoints(pointsMap);
        }
      } catch {
        if (isMounted) {
          setPlayerInfoMap({});
          setPlayerPoints({});
        }
      }
    }
    fetchPlayerInfo();
    return () => {
      isMounted = false;
    };
  }, [groups]);

  // Fetch player info for Player List (initial load)
  useEffect(() => {
    if (!eventData || !Array.isArray(eventData.playersList)) {
      setPlayerInfoMap({});
      return;
    }
    const teams = eventData.playersList;
    const playerIds = Array.from(
      new Set(
        teams.flatMap((team: TeamItem) =>
          (team.players || []).map((p) => p._id).filter(Boolean),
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
        const players = await response.json();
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
  }, [eventData]);

  // Fetch player info for draw.groups (saved draw)
  useEffect(() => {
    if (!draw?.groups || !Array.isArray(draw.groups)) return;
    const playerIds = Array.from(
      new Set(
        draw.groups.flatMap((group: any) =>
          group.teams.flatMap((team: any) =>
            (
              team.playerIds ||
              (team.players ? team.players.map((p: any) => p._id) : [])
            ).filter(Boolean),
          ),
        ),
      ),
    );
    if (playerIds.length === 0) return;
    let isMounted = true;
    async function fetchPlayerInfo() {
      try {
        const response = await fetch("http://localhost:5050/players/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: playerIds }),
        });
        if (!response.ok) throw new Error("Failed to fetch players");
        const players = await response.json();
        const infoMap: Record<string, PlayerMinimal> = {};
        players.forEach((p: any) => {
          infoMap[String(p._id)] = {
            _id: p._id,
            name: p.name,
            uid: p.uid,
          };
        });
        if (isMounted) setPlayerInfoMap((prev) => ({ ...prev, ...infoMap }));
      } catch {
        // ignore
      }
    }
    fetchPlayerInfo();
    return () => {
      isMounted = false;
    };
  }, [draw?.groups]);

  function TeamListDisplay({ teams }: { teams: TeamItem[] }) {
    const teamsWithPoints = teams.map((team) => {
      const playerIds = team.players ? team.players.map((p: any) => p._id) : [];
      const total = playerIds.reduce(
        (sum, id) => sum + (id ? playerPoints[String(id)] || 0 : 0),
        0,
      );
      return { ...team, totalPoints: total, playerIds };
    });
    const sortedTeams = [...teamsWithPoints].sort(
      (a, b) => b.totalPoints - a.totalPoints,
    );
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
                  {team.playerIds.map((id: string, idx: number) => {
                    const info = playerInfoMap[id];
                    return (
                      <div
                        key={id || idx}
                        className="text-sm font-semibold text-slate-700 flex items-center"
                      >
                        {info?.name || "Unnamed player"}
                        {info?.uid !== undefined && info?.uid !== null && (
                          <span className="ml-2 text-xs font-medium text-slate-500 flex items-center">
                            <Icon path={mdiPound} size={0.55} />
                            {info.uid}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="w-72 text-center self-center">
                <p className="self-center text-sm font-semibold text-slate-700">
                  <span className="text-xs ml-2 font-semibold text-slate-500">
                    Team points: {team.totalPoints}
                  </span>
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  function handleMakeDraw() {
    if (
      !draw ||
      draw.type !== "group_knockout" ||
      !Array.isArray(eventData.playersList)
    )
      return;
    // Ensure each team has a playerIds array
    const teams = [...eventData.playersList].map((team: any) => ({
      ...team,
      playerIds: team.players ? team.players.map((p: any) => p._id) : [],
    }));
    const numGroups = Number(draw.numGroups) || 2;
    // Shuffle teams for random group assignment
    for (let i = teams.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [teams[i], teams[j]] = [teams[j], teams[i]];
    }
    // Distribute teams into groups
    const groupArr: any[] = Array.from({ length: numGroups }, (_, i) => ({
      name: `Group ${String.fromCharCode(65 + i)}`,
      teams: [],
    }));
    teams.forEach((team, idx) => {
      groupArr[idx % numGroups].teams.push(team);
    });
    setGroups(groupArr);
    // Only clear draw.groups if it exists
    if (draw.groups) {
      setDraw((prev: any) => {
        if (!prev) return prev;
        const { groups, ...rest } = prev;
        return { ...rest };
      });
    }
  }

  // Drag and drop logic
  function DraggableTeamCard({
    team,
    groupIdx,
    teamIdx,
    moveTeam,
  }: {
    team: TeamItem;
    groupIdx: number;
    teamIdx: number;
    moveTeam: (fromGroup: number, fromIdx: number, toGroup: number) => void;
  }) {
    const [{ isDragging }, drag] = useDrag(
      () => ({
        type: ItemTypes.TEAM,
        item: { groupIdx, teamIdx },
        collect: (monitor) => ({
          isDragging: monitor.isDragging(),
        }),
      }),
      [groupIdx, teamIdx],
    );

    const [, drop] = useDrop({
      accept: ItemTypes.TEAM,
      drop: (item: any) => {
        if (item.groupIdx !== groupIdx) {
          moveTeam(item.groupIdx, item.teamIdx, groupIdx);
        }
      },
    });

    // Display player names and uids
    // Support both .players (array of objects) and .playerIds (array of ids)
    let playerIds: string[] = [];
    if (
      team.players &&
      Array.isArray(team.players) &&
      team.players.length > 0
    ) {
      playerIds = team.players.map((p: any) => p._id).filter(Boolean);
    } else if (team.playerIds && Array.isArray(team.playerIds)) {
      playerIds = team.playerIds.filter(Boolean);
    }
    return (
      <div
        ref={(node) => drag(drop(node))}
        className={`rounded shadow border border-slate-300 bg-white p-3 mb-2 transition ${isDragging ? "opacity-50" : ""}`}
        style={{ cursor: "move" }}
      >
        {playerIds.length === 0 ? (
          <div className="text-sm text-slate-500">No players</div>
        ) : (
          playerIds.map((id: string, idx: number) => {
            const info = playerInfoMap[id];
            return (
              <div key={id || idx} className="text-sm text-slate-700">
                {info?.name || "Unnamed player"}
                {info?.uid !== undefined && info?.uid !== null && (
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    #{info.uid}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    );
  }

  function moveTeam(fromGroup: number, fromIdx: number, toGroup: number) {
    setGroups((prev) => {
      const newGroups = prev.map((g) => ({ ...g, teams: [...g.teams] }));
      const [moved] = newGroups[fromGroup].teams.splice(fromIdx, 1);
      newGroups[toGroup].teams.push(moved);
      return newGroups;
    });
  }

  function renderTeamNames(team: TeamItem) {
    const playerIds = team.players ? team.players.map((p: any) => p._id) : [];
    return (
      <div className="py-2">
        {playerIds.map((id: string, idx: number) => {
          const info = playerInfoMap[id];
          return (
            <div key={id || idx} className="text-sm text-slate-700">
              {info?.name || "Unnamed player"}
            </div>
          );
        })}
      </div>
    );
  }

  // Generate round-robin matches for a group
  function generateGroupMatches(group: any) {
    const matches = [];
    const teams = group.teams;
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        matches.push({
          teamA: teams[i].playerIds,
          teamB: teams[j].playerIds,
          result: null, // { scoreA: number, scoreB: number, winner: teamA|teamB|null }
        });
      }
    }
    return matches;
  }

  // Save draw with matches and results structure
  async function handleSaveDraw() {
    if (!draw || groups.length === 0) return;
    // Build draw object with groups and matches
    const drawToSave = {
      ...draw,
      groups: groups.map((group) => ({
        name: group.name,
        teams: group.teams.map((t: TeamItem) => ({
          playerIds: t.players.map((p) => p._id),
          createdAt: t.createdAt,
        })),
        matches: generateGroupMatches(group),
        qualified: [], // to be filled after results
      })),
    };
    // Save to backend (patch event)
    try {
      const response = await fetch(`${API_URL}/${tournament}`);
      if (!response.ok) throw new Error("Failed to fetch tournament");
      const data = await response.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const updatedEvents = events.map((item: any) => {
        if (item.name !== event) return item;
        return {
          ...item,
          draw: drawToSave,
        };
      });
      const patch = await fetch(`${API_URL}/${tournament}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!patch.ok) throw new Error("Failed to save draw");
      setDraw(drawToSave);
      setGroups([]);
      toast.success({
        title: "Draw saved",
        message: "Draw saved with matches!",
      });
    } catch (err: any) {
      toast.error({
        title: "Save failed",
        message: err.message || "Failed to save draw",
      });
    }
  }

  // Delete draw from event
  async function handleDeleteDraw() {
    if (!draw) return;
    if (
      !window.confirm(
        "Are you sure you want to delete the draw? This will remove all groups but keep the draw settings.",
      )
    )
      return;
    try {
      const response = await fetch(`${API_URL}/${tournament}`);
      if (!response.ok) throw new Error("Failed to fetch tournament");
      const data = await response.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const updatedEvents = events.map((item: any) => {
        if (item.name !== event) return item;
        // Remove only the groups property from draw
        if (!item.draw) return item;
        const { groups, ...drawRest } = item.draw;
        return { ...item, draw: { ...drawRest } };
      });
      const patch = await fetch(`${API_URL}/${tournament}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!patch.ok) throw new Error("Failed to delete draw groups");
      setDraw((prev: any) => {
        if (!prev) return prev;
        const { groups, ...rest } = prev;
        return { ...rest };
      });
      setGroups([]);
      setEventData((prev: any) =>
        prev ? { ...prev, draw: { ...prev.draw, groups: undefined } } : prev,
      );
      toast.success({ title: "Draw deleted", message: "Draw groups deleted!" });
    } catch (err: any) {
      toast.error({
        title: "Delete failed",
        message: err.message || "Failed to delete draw groups",
      });
    }
  }

  if (loading) {
    return <div className="p-6 text-slate-600">Loading draw…</div>;
  }
  if (!eventData) {
    return <div className="p-6 text-red-600">Event not found.</div>;
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">
      <div className="flex-1 min-w-0 space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-6 mb-4">
            <h2 className="text-lg font-semibold mb-0">Draw Settings</h2>
            {draw ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <div>
                  {draw.type === "knockout"
                    ? "Type: Knockout"
                    : draw.type === "group_knockout"
                      ? "Type: Group + Knockout"
                      : draw.type}
                </div>
                {draw.type === "group_knockout" && (
                  <>
                    <div>
                      <span className="font-medium"> | Groups:</span>{" "}
                      {draw.numGroups}
                    </div>
                    <div>
                      <span className="font-medium"> | Knockout Size:</span>{" "}
                      {draw.knockoutSize}
                    </div>
                  </>
                )}
                {draw.type === "knockout" && (
                  <div>
                    <span className="font-medium">Draw Size:</span> {draw.size}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 ml-4">
                No draw settings found for this event.
              </div>
            )}
          </div>
          {/* Move action buttons here */}
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <label className="block text-sm font-medium text-slate-700 mb-0"></label>
              <input
                type="number"
                min={0}
                value={numSeeds}
                onChange={(e) =>
                  setNumSeeds(
                    e.target.value === "" ? "" : Number(e.target.value),
                  )
                }
                className="w-40 rounded border border-slate-300 px-3 py-2 text-sm"
                placeholder="Number of Seeds"
                style={{ marginBottom: 0 }}
              />
            </div>
            {(() => {
              const noDrawSettings = !draw?.type;
              const noTeams =
                !Array.isArray(eventData.playersList) ||
                eventData.playersList.length === 0;
              const disableAll = noDrawSettings || noTeams;
              return (
                <>
                  <button
                    className={`rounded border px-4 py-2 font-semibold ${
                      disableAll || (draw?.groups && draw.groups.length > 0)
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-slate-900 text-white hover:bg-slate-700"
                    }`}
                    type="button"
                    disabled={
                      disableAll || (draw?.groups && draw.groups.length > 0)
                    }
                  >
                    Select Seeds
                  </button>
                  <button
                    className={`rounded border px-4 py-2 font-semibold ${
                      disableAll || (draw?.groups && draw.groups.length > 0)
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                    type="button"
                    onClick={handleMakeDraw}
                    disabled={
                      disableAll || (draw?.groups && draw.groups.length > 0)
                    }
                  >
                    Make Draw
                  </button>
                  <button
                    className={`rounded border px-4 py-2 font-semibold ${
                      disableAll || (draw?.groups && draw.groups.length > 0)
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-slate-900 text-white hover:bg-slate-700"
                    }`}
                    type="button"
                    onClick={handleSaveDraw}
                    disabled={
                      disableAll || (draw?.groups && draw.groups.length > 0)
                    }
                  >
                    Save Draw
                  </button>
                  <button
                    className={`rounded border px-4 py-2 font-semibold ${
                      disableAll || !draw?.groups || draw.groups.length === 0
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-rose-600 text-white hover:bg-rose-700"
                    }`}
                    type="button"
                    disabled={
                      disableAll || !draw?.groups || draw.groups.length === 0
                    }
                    onClick={handleDeleteDraw}
                  >
                    Delete Draw
                  </button>
                </>
              );
            })()}
          </div>
        </div>

        {/* Groups on the left, above Player List */}
        {(draw?.groups?.length > 0 || groups.length > 0) && (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-md font-semibold mb-2">Groups</h3>
            <DndProvider backend={HTML5Backend}>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {(draw?.groups?.length > 0 ? draw.groups : groups).map(
                  (group: any, groupIdx: number) => (
                    <div
                      key={group.name}
                      className="border rounded p-3 min-h-[80px] max-w-full md:max-w-[340px] lg:max-w-[33vw]"
                    >
                      <div className="font-semibold mb-2">{group.name}</div>
                      {group.teams.length === 0 ? (
                        <div className="text-slate-500 text-sm">No teams</div>
                      ) : (
                        <div>
                          {group.teams.map(
                            (team: TeamItem, teamIdx: number) => (
                              <DraggableTeamCard
                                key={team.createdAt + teamIdx}
                                team={team}
                                groupIdx={groupIdx}
                                teamIdx={teamIdx}
                                moveTeam={moveTeam}
                              />
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </DndProvider>
          </div>
        )}
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold mb-2">
            Player List
            {Array.isArray(eventData.playersList)
              ? ` (${eventData.playersList.length}) teams`
              : " (0)"}
          </h2>
          <TeamListDisplay
            teams={
              Array.isArray(eventData.playersList) ? eventData.playersList : []
            }
          />
        </div>
      </div>
      {/* Remove groups from right column */}
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Tournament } from "./TournamentDetails";
import { useToast } from "../../../components/Toast";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

type PlayerMinimal = {
  _id?: string;
  name?: string;
  uid?: number | string;
  points?: number;
};

export default function OrderOfPlay({
  event,
  tournament,
}: {
  event: string;
  tournament?: Tournament;
}) {
  // Helper to get all days between start and end
  const days = useMemo(() => {
    if (!tournament?.startDate || !tournament?.endDate) return [];
    const start = new Date(tournament.startDate);
    const end = new Date(tournament.endDate);
    const result: string[] = [];
    let current = new Date(start);
    while (current <= end) {
      result.push(current.toISOString().slice(0, 10));
      current.setDate(current.getDate() + 1);
    }
    return result;
  }, [tournament?.startDate, tournament?.endDate]);

  const [activeDay, setActiveDay] = useState(days[0] || "");
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [orderOfPlay, setOrderOfPlay] = useState<
    Record<string, Record<string, string[]>>
  >({});
  const [roundTimes, setRoundTimes] = useState<
    Record<string, Record<number, string>>
  >({});
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, PlayerMinimal>
  >({});

  const toast = useToast();

  const selectedEvent = useMemo(
    () => tournament?.events?.find((e) => e.name === selectedEventId),
    [tournament?.events, selectedEventId],
  );

  const activeCourts = useMemo(
    () => tournament?.courts?.filter((c) => c.active) || [],
    [tournament?.courts],
  );

  // Fetch player info when selectedEvent changes
  useEffect(() => {
    if (
      !selectedEvent ||
      !selectedEvent.draw ||
      typeof selectedEvent.draw !== "object" ||
      !("groups" in selectedEvent.draw)
    ) {
      setPlayerInfoMap({});
      return;
    }
    const groups = selectedEvent.draw.groups as any[];
    const playerIds = Array.from(
      new Set(
        groups
          .flatMap(
            (group) =>
              group.matches?.flatMap((match: any) => [
                ...(match.teamA || []),
                ...(match.teamB || []),
              ]) || [],
          )
          .filter(Boolean),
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
            points: p.points ?? 0,
          };
        });
        if (isMounted) {
          setPlayerInfoMap(infoMap);
        }
      } catch {
        if (isMounted) {
          setPlayerInfoMap({});
        }
      }
    }
    fetchPlayerInfo();
    return () => {
      isMounted = false;
    };
  }, [selectedEvent]);

  // Load saved orderOfPlay and roundTimes
  useEffect(() => {
    const event = selectedEvent as any;
    if (event?.orderOfPlay) {
      setOrderOfPlay(event.orderOfPlay);
    } else {
      setOrderOfPlay({});
    }
    if (event?.roundTimes) {
      setRoundTimes(event.roundTimes);
    } else {
      setRoundTimes({});
    }
  }, [selectedEvent]);

  const handleDrop = (e: React.DragEvent, courtName: string) => {
    e.preventDefault();
    const matchId = e.dataTransfer.getData("text/plain");
    if (!matchId) return;

    setOrderOfPlay((prev) => {
      const newOrder = { ...prev };
      // Remove matchId from all courts on this day
      Object.keys(newOrder[activeDay] || {}).forEach((c) => {
        newOrder[activeDay][c] = (newOrder[activeDay][c] || []).filter(
          (id) => id !== matchId,
        );
      });
      // Add to the target court
      newOrder[activeDay] = {
        ...newOrder[activeDay],
        [courtName]: [...(newOrder[activeDay]?.[courtName] || []), matchId],
      };
      return newOrder;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDeleteMatch = (courtName: string, matchId: string) => {
    setOrderOfPlay((prev) => {
      const newOrder = { ...prev };
      if (newOrder[activeDay]) {
        newOrder[activeDay] = { ...newOrder[activeDay] };
        newOrder[activeDay][courtName] = (
          newOrder[activeDay][courtName] || []
        ).filter((id) => id !== matchId);
      }
      return newOrder;
    });
  };

  const isMatchScheduled = (groupIndex: number, matchIndex: number) => {
    const matchId = `match-${groupIndex}-${matchIndex}`;
    return Object.values(orderOfPlay)
      .flatMap((dayObj) => Object.values(dayObj))
      .some((matches: string[]) => matches.includes(matchId));
  };

  const handleDragStart = (e: React.DragEvent, matchId: string) => {
    e.dataTransfer.setData("text/plain", matchId);
  };

  const renderMatch = (match: any, groupIndex: number, matchIndex: number) => {
    const teamAIds = match.teamA || [];
    const teamBIds = match.teamB || [];
    const teamAPlayers = teamAIds
      .map((id: string) => playerInfoMap[id])
      .filter(Boolean);
    const teamBPlayers = teamBIds
      .map((id: string) => playerInfoMap[id])
      .filter(Boolean);
    const teamATotal = teamAPlayers.reduce(
      (sum: number, p: PlayerMinimal) => sum + (p.points ?? 0),
      0,
    );
    const teamBTotal = teamBPlayers.reduce(
      (sum: number, p: PlayerMinimal) => sum + (p.points ?? 0),
      0,
    );
    const matchLabel = `Group ${groupIndex + 1} - Match ${matchIndex + 1}`;
    return (
      <div className="text-xs py-2">
        {/* <div className="font-medium mb-1">{matchLabel}</div> */}
        <div className="space-y-1">
          {teamAPlayers.map((p: PlayerMinimal, idx: number) => (
            <div key={idx}>
              <strong>{p.name}</strong>
            </div>
          ))}
          {/* <div className="text-slate-600">Team points: {teamATotal}</div> */}
          <div className="font-semibold text-center">VS</div>
          {teamBPlayers.map((p: PlayerMinimal, idx: number) => (
            <div key={idx}>
              <strong>{p.name}</strong>
            </div>
          ))}
          {/* <div className="text-slate-600">Team points: {teamBTotal}</div> */}
        </div>
      </div>
    );
  };

  const handleSaveOrderOfPlay = async () => {
    if (!tournament || !selectedEventId) return;
    try {
      const response = await fetch(
        `http://localhost:5050/tournaments/${tournament._id}`,
      );
      if (!response.ok) throw new Error("Failed to fetch tournament");
      const data = await response.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const updatedEvents = events.map((event: any) => {
        if (event.name === selectedEventId) {
          return { ...event, orderOfPlay, roundTimes };
        }
        return event;
      });
      const patchResponse = await fetch(
        `http://localhost:5050/tournaments/${tournament._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ events: updatedEvents }),
        },
      );
      if (!patchResponse.ok) throw new Error("Failed to save order of play");
      toast.success({
        title: "Saved",
        message: "Order of play saved successfully!",
      });
    } catch (error: any) {
      toast.error({
        title: "Save failed",
        message: error.message || "Failed to save order of play",
      });
    }
  };

  const handleExportPDF = async () => {
    const element = document.getElementById("courts-section");
    if (!element) return;
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        ignoreElements: (el) => el.classList.contains("no-pdf"),
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 20; // Start below title

      // Add title
      const title = `${tournament?.title || "Tournament"} - ${selectedEvent?.name || "Event"} - ${new Date(activeDay).toLocaleDateString()}`;
      pdf.setFontSize(16);
      pdf.text(title, 10, 10);

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      pdf.setFontSize(10);
      pdf.text("Generated by Tournament Management System", 9, pageHeight - 10);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + 20;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        pdf.setFontSize(10);
        pdf.text(
          "Generated by Tournament Management System",
          9,
          pageHeight - 10,
        );
        heightLeft -= pageHeight;
      }

      pdf.save(
        `${tournament?.title || "Tournament"}_${selectedEvent?.name || "Event"}_${activeDay}.pdf`,
      );
      toast.success({
        title: "Exported",
        message: "PDF exported successfully!",
      });
    } catch (error: any) {
      toast.error({
        title: "Export failed",
        message: error.message || "Failed to export PDF",
      });
    }
  };

  const formatTime = (time: string) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getMatchFromId = (matchId: string) => {
    const parts = matchId.split("-");
    if (parts[0] === "match" && parts.length === 3) {
      const groupIndex = parseInt(parts[1]);
      const matchIndex = parseInt(parts[2]);
      const match = (selectedEvent?.draw?.groups as any[])?.[groupIndex]
        ?.matches?.[matchIndex];
      return { match, groupIndex, matchIndex };
    }
    return null;
  };

  return (
    <div className="bg-white border border-slate-300 rounded-lg shadow-sm p-6">
      <div>
        <div className="flex flex-wrap gap-2 mb-4">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              className={`px-4 py-2 rounded-full text-sm font-semibold transition border ${
                activeDay === day
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
              onClick={() => setActiveDay(day)}
            >
              {new Date(day).toLocaleDateString()}
            </button>
          ))}
        </div>
        <div className="p-4">
          <div className="mb-4">
            <select
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="">Select an event</option>
              {tournament?.events?.map((e) => (
                <option key={e.name} value={e.name}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          {selectedEvent && (
            <div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  Matches
                </h3>
                {selectedEvent.draw &&
                typeof selectedEvent.draw === "object" &&
                "groups" in selectedEvent.draw ? (
                  <div className="space-y-4">
                    {(selectedEvent.draw.groups as any[]).map(
                      (group, groupIndex) => (
                        <div
                          key={groupIndex}
                          className="p-4 bg-white border border-slate-300 rounded"
                        >
                          <h4 className="font-medium text-slate-700 mb-2">
                            {group.name || `Group ${groupIndex + 1}`}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {group.matches?.map(
                              (match: any, matchIndex: number) => {
                                const scheduled = isMatchScheduled(
                                  groupIndex,
                                  matchIndex,
                                );
                                return (
                                  <div
                                    key={matchIndex}
                                    className={`p-2 bg-blue-100 border border-blue-300 rounded ${scheduled ? "opacity-50 cursor-not-allowed" : "cursor-move"}`}
                                    draggable={!scheduled}
                                    onDragStart={(e) =>
                                      !scheduled &&
                                      handleDragStart(
                                        e,
                                        `match-${groupIndex}-${matchIndex}`,
                                      )
                                    }
                                  >
                                    {renderMatch(match, groupIndex, matchIndex)}
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                ) : (
                  <p className="text-slate-500">
                    No draw data available for this event.
                  </p>
                )}
              </div>

              <div className="mb-4 mt-4" id="courts-section">
                <h3 className="text-lg font-semibold text-slate-900 mb-2 no-pdf">
                  Courts
                </h3>
                {(() => {
                  const maxRounds = Math.max(
                    6,
                    ...activeCourts.map(
                      (c) => orderOfPlay[activeDay]?.[c.name]?.length || 0,
                    ),
                  );
                  return (
                    <div className="overflow-x-auto">
                      <div className="inline-flex gap-2">
                        <div className="w-24">
                          <div className="h-8"></div>
                          <div className="space-y-1">
                            {Array.from({ length: maxRounds }, (_, i) => (
                              <div
                                key={i}
                                className="h-28 flex flex-col items-center justify-center font-medium text-slate-600"
                              >
                                <div>Round {i + 1}</div>
                                <div className="relative mt-1">
                                  <div className="text-sm w-24 bg-white p-1 flex items-start justify-center min-h-6">
                                    {formatTime(
                                      roundTimes[activeDay]?.[i] || "",
                                    ) || "\u00A0"}
                                  </div>
                                  <input
                                    type="time"
                                    value={roundTimes[activeDay]?.[i] || ""}
                                    onChange={(e) => {
                                      const time = e.target.value;
                                      setRoundTimes((prev) => ({
                                        ...prev,
                                        [activeDay]: {
                                          ...prev[activeDay],
                                          [i]: time,
                                        },
                                      }));
                                    }}
                                    className="no-pdf absolute inset-0 mt-0 pt-0 text-sm w-24 border rounded"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        {activeCourts.map((court) => (
                          <div key={court.name} className="min-w-48">
                            <h4 className="text-center font-medium text-slate-700 h-8 flex items-center justify-center">
                              {court.name}
                            </h4>
                            <div className="space-y-1">
                              {Array.from({ length: maxRounds }, (_, i) => {
                                const matchId =
                                  orderOfPlay[activeDay]?.[court.name]?.[i];
                                if (!matchId)
                                  return (
                                    <div
                                      key={i}
                                      className="h-28 border-2 border-dashed border-slate-200 rounded flex items-center justify-center text-slate-400 text-sm no-pdf"
                                      onDrop={(e) => handleDrop(e, court.name)}
                                      onDragOver={handleDragOver}
                                    >
                                      Drop here
                                    </div>
                                  );
                                const matchData = getMatchFromId(matchId);
                                return (
                                  <div
                                    key={i}
                                    className="p-2 bg-slate-100 rounded text-sm h-28 flex items-center cursor-move"
                                    draggable
                                    onDragStart={(e) =>
                                      handleDragStart(e, matchId)
                                    }
                                  >
                                    <div className="flex-1">
                                      {matchData
                                        ? renderMatch(
                                            matchData.match,
                                            matchData.groupIndex,
                                            matchData.matchIndex,
                                          )
                                        : matchId}
                                    </div>
                                    <button
                                      className="no-pdf ml-2 text-red-500 hover:text-red-700 font-bold"
                                      onClick={() =>
                                        handleDeleteMatch(court.name, matchId)
                                      }
                                    >
                                      ×
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  className="rounded border px-4 py-2 font-semibold bg-slate-900 text-white hover:bg-slate-700"
                  onClick={handleSaveOrderOfPlay}
                >
                  Save Order of Play
                </button>
                <button
                  className="rounded border px-4 py-2 font-semibold bg-slate-900 text-white hover:bg-slate-700"
                  onClick={handleExportPDF}
                >
                  Export as PDF
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

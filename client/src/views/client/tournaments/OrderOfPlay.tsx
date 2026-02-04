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
  const [selectedGroupIndex, setSelectedGroupIndex] = useState<number>(0);
  const [orderOfPlay, setOrderOfPlay] = useState<
    Record<string, Record<string, string[]>>
  >({});
  const [roundTimes, setRoundTimes] = useState<
    Record<string, Record<number, string>>
  >({});
  const [allOrderOfPlay, setAllOrderOfPlay] = useState<
    Record<string, Record<string, Record<string, string[]>>>
  >({});
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, PlayerMinimal>
  >({});

  const toast = useToast();

  // Load all orderOfPlay from all events
  useEffect(() => {
    if (!tournament?.events) {
      setAllOrderOfPlay({});
      return;
    }
    const aop = tournament.events.reduce(
      (acc, e) => {
        acc[e.name] = e.orderOfPlay || {};
        return acc;
      },
      {} as Record<string, Record<string, Record<string, string[]>>>,
    );
    setAllOrderOfPlay(aop);
  }, [tournament?.events]);

  const selectedEvent = useMemo(
    () => tournament?.events?.find((e) => e.name === selectedEventId),
    [tournament?.events, selectedEventId],
  );

  const mergedOrderOfPlay = useMemo(() => {
    const merged: Record<string, string[]> = {};
    // Include current orderOfPlay for selected event
    const combinedAllOrderOfPlay = {
      ...allOrderOfPlay,
      [selectedEventId]: orderOfPlay,
    };
    Object.values(combinedAllOrderOfPlay).forEach((eventOop) => {
      const dayOop = eventOop[activeDay] || {};
      Object.keys(dayOop).forEach((court) => {
        merged[court] = [...(merged[court] || []), ...dayOop[court]];
      });
    });
    return merged;
  }, [allOrderOfPlay, activeDay, orderOfPlay, selectedEventId]);

  const activeCourts = useMemo(
    () => tournament?.courts?.filter((c) => c.active) || [],
    [tournament?.courts],
  );

  // Fetch player info when selectedEvent or selectedGroupIndex changes
  useEffect(() => {
    if (!tournament?.events) {
      setPlayerInfoMap({});
      return;
    }

    // Collect all player IDs from all events/groups that have matches in courts
    const allPlayerIds = new Set<string>();

    tournament.events.forEach((event) => {
      if (
        event.draw &&
        typeof event.draw === "object" &&
        "groups" in event.draw
      ) {
        const groups = event.draw.groups as any[];
        groups.forEach((group) => {
          group.matches?.forEach((match: any) => {
            (match.teamA || []).forEach((id: string) => allPlayerIds.add(id));
            (match.teamB || []).forEach((id: string) => allPlayerIds.add(id));
          });
        });
      }
    });

    const playerIds = Array.from(allPlayerIds);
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
  }, [tournament?.events]);

  // Load saved orderOfPlay and roundTimes
  useEffect(() => {
    setOrderOfPlay(allOrderOfPlay[selectedEventId] || {});
  }, [allOrderOfPlay, selectedEventId]);

  // Load roundTimes from any event that has them (round times are shared across events)
  useEffect(() => {
    if (!tournament?.events) {
      setRoundTimes({});
      return;
    }
    // Find the first event that has roundTimes set
    const eventWithRoundTimes = tournament.events.find(
      (e: any) => e.roundTimes && Object.keys(e.roundTimes).length > 0,
    );
    if (eventWithRoundTimes?.roundTimes) {
      setRoundTimes(eventWithRoundTimes.roundTimes);
    } else {
      setRoundTimes({});
    }
  }, [tournament?.events]);

  const handleDrop = (e: React.DragEvent, courtName: string) => {
    e.preventDefault();
    const matchId = e.dataTransfer.getData("text/plain");
    if (!matchId || !matchId.startsWith(`match-${selectedEventId}-`)) return;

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
    // Extract the event ID from the matchId (format: match-EventName-GroupIndex-MatchIndex)
    const parts = matchId.split("-");
    if (parts.length < 4 || parts[0] !== "match") return;
    const matchEventId = parts[1];

    // If deleting from the currently selected event, update local orderOfPlay
    if (matchEventId === selectedEventId) {
      setOrderOfPlay((prev) => {
        const newOrder = { ...prev };
        if (!newOrder[activeDay]) {
          newOrder[activeDay] = {};
        }
        newOrder[activeDay] = { ...newOrder[activeDay] };
        if (!newOrder[activeDay][courtName]) {
          newOrder[activeDay][courtName] = [];
        }
        newOrder[activeDay][courtName] = newOrder[activeDay][courtName].filter(
          (id) => id !== matchId,
        );
        return newOrder;
      });
    } else {
      // Update allOrderOfPlay for other events
      setAllOrderOfPlay((prev) => {
        const newAllOrder = { ...prev };
        if (!newAllOrder[matchEventId]) {
          newAllOrder[matchEventId] = {};
        }
        newAllOrder[matchEventId] = { ...newAllOrder[matchEventId] };
        if (!newAllOrder[matchEventId][activeDay]) {
          newAllOrder[matchEventId][activeDay] = {};
        }
        newAllOrder[matchEventId][activeDay] = {
          ...newAllOrder[matchEventId][activeDay],
        };
        if (!newAllOrder[matchEventId][activeDay][courtName]) {
          newAllOrder[matchEventId][activeDay][courtName] = [];
        }
        newAllOrder[matchEventId][activeDay][courtName] = newAllOrder[
          matchEventId
        ][activeDay][courtName].filter((id) => id !== matchId);
        return newAllOrder;
      });
    }
  };

  const isMatchScheduled = (groupIndex: number, matchIndex: number) => {
    const matchId = `match-${selectedEventId}-${groupIndex}-${matchIndex}`;
    return Object.values(mergedOrderOfPlay).some((matches: string[]) =>
      matches.includes(matchId),
    );
  };

  const handleDragStart = (e: React.DragEvent, matchId: string) => {
    e.dataTransfer.setData("text/plain", matchId);
  };

  const renderMatch = (
    match: any,
    groupIndex: number,
    matchIndex: number,
    eventName?: string,
    groupName?: string,
  ) => {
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
      <div className="text-sm">
        {eventName && (
          <div className="font-medium p-1 text-slate-500 truncate text-center leading-tight">
            {eventName} - {groupName || `Group ${groupIndex + 1}`}
            <hr className="mt-2" />
          </div>
        )}
        <div className="space-y-0">
          {teamAPlayers.map((p: PlayerMinimal, idx: number) => (
            <div key={idx}>
              <strong>{p.name}</strong>
            </div>
          ))}
          <div className="font-semibold text-center">VS</div>
          {teamBPlayers.map((p: PlayerMinimal, idx: number) => (
            <div key={idx}>
              <strong>{p.name}</strong>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const handleSaveOrderOfPlay = async () => {
    if (!tournament) return;
    try {
      const response = await fetch(
        `http://localhost:5050/tournaments/${tournament._id}`,
      );
      if (!response.ok) throw new Error("Failed to fetch tournament");
      const data = await response.json();
      const events = Array.isArray(data.events) ? data.events : [];

      // Combine allOrderOfPlay with the current orderOfPlay for the selected event
      const combinedOrderOfPlay = {
        ...allOrderOfPlay,
        ...(selectedEventId ? { [selectedEventId]: orderOfPlay } : {}),
      };

      const updatedEvents = events.map((event: any) => {
        // Save roundTimes to all events (they're shared)
        let updatedEvent = { ...event, roundTimes };

        // Update orderOfPlay for this event from combined data
        const eventOrderOfPlay = combinedOrderOfPlay[event.name];
        if (eventOrderOfPlay) {
          // Filter orderOfPlay to only include matches from this event
          const filteredOrderOfPlay = Object.keys(eventOrderOfPlay).reduce(
            (acc, day) => {
              acc[day] = Object.keys(eventOrderOfPlay[day] || {}).reduce(
                (dayAcc, court) => {
                  dayAcc[court] = (eventOrderOfPlay[day][court] || []).filter(
                    (matchId) => matchId.startsWith(`match-${event.name}-`),
                  );
                  return dayAcc;
                },
                {} as Record<string, string[]>,
              );
              return acc;
            },
            {} as Record<string, Record<string, string[]>>,
          );
          updatedEvent = { ...updatedEvent, orderOfPlay: filteredOrderOfPlay };
        }
        return updatedEvent;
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

      // Update allOrderOfPlay with the saved data so switching events shows correct data
      const newAllOrderOfPlay = updatedEvents.reduce(
        (
          acc: Record<string, Record<string, Record<string, string[]>>>,
          event: any,
        ) => {
          acc[event.name] = event.orderOfPlay || {};
          return acc;
        },
        {} as Record<string, Record<string, Record<string, string[]>>>,
      );
      setAllOrderOfPlay(newAllOrderOfPlay);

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

  const handleDeleteOrderOfPlay = () => {
    if (!confirm("Are you sure you want to delete all matches for this day?"))
      return;

    // Clear orderOfPlay for the active day
    setOrderOfPlay((prev) => {
      const newOrder = { ...prev };
      newOrder[activeDay] = {};
      return newOrder;
    });

    // Clear allOrderOfPlay for the active day for all events
    setAllOrderOfPlay((prev) => {
      const newAllOrder = { ...prev };
      Object.keys(newAllOrder).forEach((eventId) => {
        if (newAllOrder[eventId] && newAllOrder[eventId][activeDay]) {
          newAllOrder[eventId] = { ...newAllOrder[eventId] };
          newAllOrder[eventId][activeDay] = {};
        }
      });
      return newAllOrder;
    });

    toast.success({
      title: "Deleted",
      message:
        "Order of play for this day has been deleted. Don't forget to save!",
    });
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
      let position = 30; // Start below title and sub-header

      // Add title (tournament name)
      const title = tournament?.title || "Tournament";
      pdf.setFontSize(18);
      pdf.text(title, 10, 12);

      // Add sub-header (Order of Play - selected day)
      const dayFormatted = new Date(activeDay).toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const subHeader = `Order of Play - ${dayFormatted}`;
      pdf.setFontSize(12);
      pdf.text(subHeader, 10, 20);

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

      pdf.save(`${tournament?.title || "Tournament"}_${activeDay}.pdf`);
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
    if (parts[0] === "match" && parts.length === 4) {
      const eventId = parts[1];
      const groupIndex = parseInt(parts[2]);
      const matchIndex = parseInt(parts[3]);
      const event = tournament?.events?.find((e) => e.name === eventId);
      const match = (event?.draw?.groups as any[])?.[groupIndex]?.matches?.[
        matchIndex
      ];
      return { match, groupIndex, matchIndex, event };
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
          <div className="mb-4 flex gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Event
              </label>
              <select
                className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setSelectedGroupIndex(0); // Reset group selection
                }}
              >
                <option value="">Select an event</option>
                {tournament?.events?.map((e) => (
                  <option key={e.name} value={e.name}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            {selectedEvent &&
              selectedEvent.draw &&
              typeof selectedEvent.draw === "object" &&
              "groups" in selectedEvent.draw &&
              (selectedEvent.draw.groups as any[]).length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Group
                  </label>
                  <select
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    value={selectedGroupIndex}
                    onChange={(e) =>
                      setSelectedGroupIndex(parseInt(e.target.value))
                    }
                  >
                    {(selectedEvent.draw.groups as any[]).map((group, idx) => (
                      <option key={idx} value={idx}>
                        {group.name || `Group ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            <div className="flex items-end gap-2">
              <button
                className="rounded border px-4 py-2 font-semibold bg-slate-900 text-white hover:bg-slate-700"
                onClick={handleSaveOrderOfPlay}
              >
                Save
              </button>
              <button
                className="rounded border px-4 py-2 font-semibold bg-slate-900 text-white hover:bg-slate-700"
                onClick={handleExportPDF}
              >
                Export PDF
              </button>
              <button
                className="rounded border px-4 py-2 font-semibold bg-red-600 text-white hover:bg-red-700"
                onClick={handleDeleteOrderOfPlay}
              >
                Delete
              </button>
            </div>
          </div>

          {selectedEvent && (
            <div>
              <div>
                {selectedEvent.draw &&
                typeof selectedEvent.draw === "object" &&
                "groups" in selectedEvent.draw ? (
                  <div className="space-y-4">
                    {(() => {
                      const groups = selectedEvent.draw.groups as any[];
                      if (
                        selectedGroupIndex < 0 ||
                        selectedGroupIndex >= groups.length
                      ) {
                        return (
                          <p className="text-slate-500">No group selected.</p>
                        );
                      }
                      const group = groups[selectedGroupIndex];
                      return (
                        <div className="p-4 bg-white border border-slate-300 rounded">
                          <h4 className="font-medium text-slate-700 mb-2">
                            {group.name || `Group ${selectedGroupIndex + 1}`}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {group.matches?.map(
                              (match: any, matchIndex: number) => {
                                const scheduled = isMatchScheduled(
                                  selectedGroupIndex,
                                  matchIndex,
                                );
                                return (
                                  <div
                                    key={matchIndex}
                                    className={`p-2 bg-blue-100 border border-blue-300 rounded ${
                                      scheduled
                                        ? "opacity-50 cursor-not-allowed"
                                        : "cursor-move"
                                    }`}
                                    draggable={!scheduled}
                                    onDragStart={(e) =>
                                      !scheduled &&
                                      handleDragStart(
                                        e,
                                        `match-${selectedEventId}-${selectedGroupIndex}-${matchIndex}`,
                                      )
                                    }
                                  >
                                    {renderMatch(
                                      match,
                                      selectedGroupIndex,
                                      matchIndex,
                                    )}
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <p className="text-slate-500">
                    No draw data available for this event.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="mb-4 mt-4" id="courts-section">
            {(() => {
              const maxRounds = Math.max(
                6,
                ...activeCourts.map(
                  (c) => mergedOrderOfPlay[c.name]?.length || 0,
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
                            className="h-36 flex flex-col items-center justify-center font-medium text-slate-600"
                          >
                            <div>Round {i + 1}</div>
                            <div className="relative mt-1">
                              <div className="text-sm w-24 bg-white p-1 flex items-start justify-center min-h-6">
                                {formatTime(roundTimes[activeDay]?.[i] || "") ||
                                  "\u00A0"}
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
                            const matchId = mergedOrderOfPlay[court.name]?.[i];
                            if (!matchId)
                              return (
                                <div
                                  key={i}
                                  className="h-36 border-2 border-dashed border-slate-200 rounded flex items-center justify-center text-slate-400 text-sm no-pdf"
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
                                className="p-1 pt-0 bg-slate-100 rounded text-sm h-36 flex items-start cursor-move overflow-hidden"
                                draggable={matchId.startsWith(
                                  `match-${selectedEventId}-`,
                                )}
                                onDragStart={(e) => handleDragStart(e, matchId)}
                              >
                                <div className="flex-1">
                                  {matchData
                                    ? renderMatch(
                                        matchData.match,
                                        matchData.groupIndex,
                                        matchData.matchIndex,
                                        matchData.event?.name,
                                        (
                                          matchData.event?.draw?.groups as any[]
                                        )?.[matchData.groupIndex]?.name,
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
        </div>
      </div>
    </div>
  );
}

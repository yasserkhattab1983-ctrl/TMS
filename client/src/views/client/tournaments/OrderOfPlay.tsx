import { Fragment, useEffect, useMemo, useState } from "react";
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

type MatchNote = {
  type: string;
  time?: string;
};

const MATCH_NOTE_OPTIONS = [
  { value: "", label: "" },
  { value: "starting_at", label: "Starting at", requiresTime: true },
  { value: "followed_by", label: "Followed by", requiresTime: false },
  { value: "not_before", label: "Not before", requiresTime: true },
  { value: "after_rest", label: "After suitable rest", requiresTime: false },
  {
    value: "after_rest_not_before",
    label: "After rest not before",
    requiresTime: true,
  },
];

export default function OrderOfPlay({
  tournament,
}: {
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
  // Unified orderOfPlay for all courts: { day: { court: [matchIds] } }
  const [courtsOrderOfPlay, setCourtsOrderOfPlay] = useState<
    Record<string, Record<string, string[]>>
  >({});
  const [roundTimes, setRoundTimes] = useState<
    Record<string, Record<number, string>>
  >({});
  const [playerInfoMap, setPlayerInfoMap] = useState<
    Record<string, PlayerMinimal>
  >({});
  // Match notes: { matchId: { type, time? } }
  const [matchNotes, setMatchNotes] = useState<Record<string, MatchNote>>({});

  const toast = useToast();

  // Load unified orderOfPlay from all events on mount
  useEffect(() => {
    if (!tournament?.events) {
      setCourtsOrderOfPlay({});
      setMatchNotes({});
      return;
    }
    // Merge all events' orderOfPlay into a single structure by position
    const unified: Record<string, Record<string, string[]>> = {};
    const notes: Record<string, MatchNote> = {};
    tournament.events.forEach((event) => {
      const eventOop = event.orderOfPlay || {};
      const eventNotes = event.matchNotes || {};
      // Merge match notes
      Object.assign(notes, eventNotes);
      Object.keys(eventOop).forEach((day) => {
        if (!unified[day]) unified[day] = {};
        Object.keys(eventOop[day] || {}).forEach((court) => {
          if (!unified[day][court]) unified[day][court] = [];
          (eventOop[day][court] || []).forEach((matchId, idx) => {
            if (matchId && matchId !== "") {
              // Ensure array is long enough
              while (unified[day][court].length <= idx) {
                unified[day][court].push("");
              }
              // Only set if slot is empty
              if (
                !unified[day][court][idx] ||
                unified[day][court][idx] === ""
              ) {
                unified[day][court][idx] = matchId;
              }
            }
          });
        });
      });
    });
    setCourtsOrderOfPlay(unified);
    setMatchNotes(notes);
  }, [tournament?.events]);

  const selectedEvent = useMemo(
    () => tournament?.events?.find((e) => e.name === selectedEventId),
    [tournament?.events, selectedEventId],
  );

  // Get current day's order of play
  const currentDayOrderOfPlay = useMemo(() => {
    return courtsOrderOfPlay[activeDay] || {};
  }, [courtsOrderOfPlay, activeDay]);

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

  const handleDrop = (
    e: React.DragEvent,
    courtName: string,
    roundIndex?: number,
  ) => {
    e.preventDefault();
    const matchId = e.dataTransfer.getData("text/plain");
    if (!matchId || !matchId.startsWith("match-")) return;

    setCourtsOrderOfPlay((prev) => {
      const newOrder = { ...prev };
      if (!newOrder[activeDay]) {
        newOrder[activeDay] = {};
      }
      newOrder[activeDay] = { ...newOrder[activeDay] };

      // Track original position for potential swap
      let originalCourt = "";
      let originalIdx = -1;

      // Remove matchId from all courts on this day
      Object.keys(newOrder[activeDay]).forEach((c) => {
        newOrder[activeDay][c] = [...(newOrder[activeDay][c] || [])];
        const idx = newOrder[activeDay][c].indexOf(matchId);
        if (idx !== -1) {
          originalCourt = c;
          originalIdx = idx;
          newOrder[activeDay][c][idx] = "";
        }
      });

      // Ensure target court array exists
      if (!newOrder[activeDay][courtName]) {
        newOrder[activeDay][courtName] = [];
      }
      newOrder[activeDay][courtName] = [...newOrder[activeDay][courtName]];

      // If roundIndex provided, place at specific position
      if (roundIndex !== undefined) {
        // Pad array to reach the target round index
        while (newOrder[activeDay][courtName].length <= roundIndex) {
          newOrder[activeDay][courtName].push("");
        }

        // Check if there's already a match at this position
        const existingMatch = newOrder[activeDay][courtName][roundIndex];

        // Place the match
        newOrder[activeDay][courtName][roundIndex] = matchId;

        // If swapping, put existing match at original position
        if (
          existingMatch &&
          existingMatch !== "" &&
          originalCourt &&
          originalIdx !== -1
        ) {
          while (newOrder[activeDay][originalCourt].length <= originalIdx) {
            newOrder[activeDay][originalCourt].push("");
          }
          newOrder[activeDay][originalCourt][originalIdx] = existingMatch;
        }
      } else {
        // Append to end of court
        newOrder[activeDay][courtName].push(matchId);
      }

      // Clean up trailing empty strings from all courts
      Object.keys(newOrder[activeDay]).forEach((c) => {
        while (
          newOrder[activeDay][c].length > 0 &&
          (newOrder[activeDay][c][newOrder[activeDay][c].length - 1] === "" ||
            newOrder[activeDay][c][newOrder[activeDay][c].length - 1] ===
              undefined)
        ) {
          newOrder[activeDay][c].pop();
        }
      });

      return newOrder;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDeleteMatch = (courtName: string, matchId: string) => {
    setCourtsOrderOfPlay((prev) => {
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
  };

  const isMatchScheduled = (groupIndex: number, matchIndex: number) => {
    const matchId = `match-${selectedEventId}-${groupIndex}-${matchIndex}`;
    return Object.values(currentDayOrderOfPlay).some((matches: string[]) =>
      matches.includes(matchId),
    );
  };

  const handleDragStart = (e: React.DragEvent, matchId: string) => {
    e.dataTransfer.setData("text/plain", matchId);
  };

  const handleMatchNoteChange = (matchId: string, type: string) => {
    setMatchNotes((prev) => ({
      ...prev,
      [matchId]: {
        ...prev[matchId],
        type,
        time: type ? prev[matchId]?.time : undefined,
      },
    }));
  };

  const handleMatchNoteTimeChange = (matchId: string, time: string) => {
    setMatchNotes((prev) => ({
      ...prev,
      [matchId]: { ...prev[matchId], time },
    }));
  };

  const formatTime = (time: string) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const renderMatch = (
    match: any,
    groupIndex: number,
    matchIndex: number,
    eventName?: string,
    groupName?: string,
    matchId?: string,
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
    const currentNote = matchId ? matchNotes[matchId] : undefined;
    const selectedOption = MATCH_NOTE_OPTIONS.find(
      (o) => o.value === currentNote?.type,
    );
    const requiresTime = selectedOption?.requiresTime || false;

    return (
      <div className="text-sm">
        {eventName && (
          <div className="font-medium h-7 p-1 text-slate-500 truncate text-center leading-tight">
            {eventName} - {groupName || `Group ${groupIndex + 1}`}
          </div>
        )}
        {/* Display-only version for PDF */}
        {eventName && matchId && currentNote?.type && (
          <div className="pdf-only text-xs text-center text-slate-600 mb-1 px-1">
            {selectedOption?.label}
            {requiresTime &&
              currentNote?.time &&
              ` ${formatTime(currentNote.time)}`}
          </div>
        )}
        {/* Interactive version hidden from PDF */}
        {eventName && matchId && (
          <div className="flex gap-1 items-center px-1 mb-1 no-pdf">
            <select
              className="text-xs border rounded px-1 py-0.5 flex-1 min-w-0"
              value={currentNote?.type || ""}
              onChange={(e) => handleMatchNoteChange(matchId, e.target.value)}
              onClick={(e) => e.stopPropagation()}
            >
              {MATCH_NOTE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {requiresTime && (
              <input
                type="time"
                className="text-xs border rounded px-1 py-0.5 w-21"
                value={currentNote?.time || ""}
                onChange={(e) =>
                  handleMatchNoteTimeChange(matchId, e.target.value)
                }
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
        )}
        <hr className="my-2" />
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

      const updatedEvents = events.map((event: any) => {
        // Save roundTimes to all events (they're shared)
        let updatedEvent = { ...event, roundTimes };

        // Filter courtsOrderOfPlay to only include matches from this event
        // Use map to preserve positions (keep empty strings for other events' matches)
        const filteredOrderOfPlay = Object.keys(courtsOrderOfPlay).reduce(
          (acc, day) => {
            acc[day] = Object.keys(courtsOrderOfPlay[day] || {}).reduce(
              (dayAcc, court) => {
                dayAcc[court] = (courtsOrderOfPlay[day][court] || []).map(
                  (matchId) =>
                    matchId.startsWith(`match-${event.name}-`) ? matchId : "",
                );
                // Trim trailing empty strings
                while (
                  dayAcc[court].length > 0 &&
                  dayAcc[court][dayAcc[court].length - 1] === ""
                ) {
                  dayAcc[court].pop();
                }
                return dayAcc;
              },
              {} as Record<string, string[]>,
            );
            return acc;
          },
          {} as Record<string, Record<string, string[]>>,
        );

        // Filter matchNotes to only include matches from this event
        const filteredMatchNotes = Object.keys(matchNotes).reduce(
          (acc, matchId) => {
            if (matchId.startsWith(`match-${event.name}-`)) {
              acc[matchId] = matchNotes[matchId];
            }
            return acc;
          },
          {} as Record<string, MatchNote>,
        );

        updatedEvent = {
          ...updatedEvent,
          orderOfPlay: filteredOrderOfPlay,
          matchNotes: filteredMatchNotes,
        };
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

    // Clear courtsOrderOfPlay for the active day
    setCourtsOrderOfPlay((prev) => {
      const newOrder = { ...prev };
      newOrder[activeDay] = {};
      return newOrder;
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
      // Temporarily show pdf-only elements and hide no-pdf elements
      const pdfOnlyElements = element.querySelectorAll(".pdf-only");
      const noPdfElements = element.querySelectorAll(".no-pdf");

      pdfOnlyElements.forEach((el) => {
        (el as HTMLElement).style.display = "block";
      });
      noPdfElements.forEach((el) => {
        (el as HTMLElement).style.display = "none";
      });

      const canvas = await html2canvas(element, {
        scale: 2,
      });

      // Restore original display states
      pdfOnlyElements.forEach((el) => {
        (el as HTMLElement).style.display = "";
      });
      noPdfElements.forEach((el) => {
        (el as HTMLElement).style.display = "";
      });

      const imgData = canvas.toDataURL("image/png");

      // Use landscape orientation for better fit with multiple courts
      const pdf = new jsPDF("l", "mm", "a4");
      const pageWidth = 297; // A4 landscape width
      const pageHeight = 210; // A4 landscape height
      const imgWidth = pageWidth - 10; // Leave some margin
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

      pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
      pdf.setFontSize(10);
      pdf.text("Generated by Tournament Management System", 10, pageHeight - 5);
      heightLeft -= pageHeight - position;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + 20;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
        pdf.setFontSize(10);
        pdf.text(
          "Generated by Tournament Management System",
          10,
          pageHeight - 5,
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
                  (c) => currentDayOrderOfPlay[c.name]?.length || 0,
                ),
              );

              // Check if a round has any match across all courts
              const roundHasMatch = (roundIndex: number) => {
                return activeCourts.some((court) => {
                  const matchId =
                    currentDayOrderOfPlay[court.name]?.[roundIndex];
                  return matchId && matchId !== "";
                });
              };

              return (
                <div className="overflow-x-auto">
                  {/* Header row with court names */}
                  <div className="flex gap-2 mb-2">
                    <div className="w-24 flex-shrink-0 h-8"></div>
                    {activeCourts.map((court) => (
                      <div key={court.name} className="w-64 flex-shrink-0">
                        <h4 className="text-center font-medium text-slate-700 h-8 flex items-center justify-center">
                          {court.name}
                        </h4>
                      </div>
                    ))}
                  </div>

                  {/* Round rows */}
                  {Array.from({ length: maxRounds }, (_, i) => {
                    const hasMatch = roundHasMatch(i);
                    return (
                      <div
                        key={i}
                        className={`flex gap-2 mb-2 ${!hasMatch ? "no-pdf" : ""}`}
                      >
                        {/* Round label column */}
                        <div className="w-24 flex-shrink-0">
                          <div className="h-48 flex flex-col items-center justify-center font-medium text-slate-600">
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
                            <button
                              className="no-pdf mt-1 text-xs bg-blue-500 text-white px-2 py-0.5 rounded hover:bg-blue-600 w-full"
                              onClick={() => {
                                const roundTime =
                                  roundTimes[activeDay]?.[i] || "";
                                if (!roundTime) return;
                                const matchIds = activeCourts
                                  .map(
                                    (court) =>
                                      currentDayOrderOfPlay[court.name]?.[i],
                                  )
                                  .filter((id) => id && id !== "");
                                if (matchIds.length === 0) return;
                                setMatchNotes((prev) => {
                                  const updated = { ...prev };
                                  matchIds.forEach((matchId) => {
                                    updated[matchId] = {
                                      type: "starting_at",
                                      time: roundTime,
                                    };
                                  });
                                  return updated;
                                });
                              }}
                            >
                              Apply to all
                            </button>
                          </div>
                        </div>

                        {/* Court cells for this round */}
                        {activeCourts.map((court) => {
                          const matchId =
                            currentDayOrderOfPlay[court.name]?.[i];
                          if (!matchId || matchId === "") {
                            return (
                              <div
                                key={court.name}
                                className="w-64 flex-shrink-0"
                              >
                                <div
                                  className="h-48 border-2 border-dashed border-slate-200 rounded flex items-center justify-center text-slate-400 text-sm no-pdf"
                                  onDrop={(e) => handleDrop(e, court.name, i)}
                                  onDragOver={handleDragOver}
                                >
                                  Drop here
                                </div>
                              </div>
                            );
                          }
                          const matchData = getMatchFromId(matchId);
                          return (
                            <div
                              key={court.name}
                              className="w-64 flex-shrink-0"
                            >
                              <div
                                className="p-2 pt-0 bg-slate-100 rounded text-sm h-48 flex items-start cursor-move overflow-hidden relative"
                                draggable={true}
                                onDragStart={(e) => handleDragStart(e, matchId)}
                                onDrop={(e) => handleDrop(e, court.name, i)}
                                onDragOver={handleDragOver}
                              >
                                <div className="flex-1 min-w-0 ">
                                  {matchData
                                    ? renderMatch(
                                        matchData.match,
                                        matchData.groupIndex,
                                        matchData.matchIndex,
                                        matchData.event?.name,
                                        (
                                          matchData.event?.draw?.groups as any[]
                                        )?.[matchData.groupIndex]?.name,
                                        matchId,
                                      )
                                    : matchId}
                                </div>
                                <button
                                  className="no-pdf absolute top-1 right-1 text-red-500 hover:text-red-700 font-bold text-lg leading-none"
                                  onClick={() =>
                                    handleDeleteMatch(court.name, matchId)
                                  }
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

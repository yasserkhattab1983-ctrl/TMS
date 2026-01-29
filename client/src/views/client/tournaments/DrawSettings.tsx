import { useToast } from "../../../components/Toast";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5050/tournaments";
const DRAW_SIZES = [2, 4, 8, 16, 32, 64, 128];

export default function DrawSettings({
  event,
  tournament,
}: {
  event: string;
  tournament: string;
}) {
  const [teamCount, setTeamCount] = useState<number>(0);
  const [drawType, setDrawType] = useState<"knockout" | "group_knockout">(
    "knockout",
  );
  const [knockoutSize, setKnockoutSize] = useState<number>(0);
  const [numGroups, setNumGroups] = useState<number>(2);
  const [customKnockoutSize, setCustomKnockoutSize] = useState<number>(4);
  const [drawLoaded, setDrawLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    async function fetchTeamCountAndDraw() {
      try {
        const response = await fetch(`${API_URL}/${tournament}`);
        if (!response.ok) throw new Error("Failed to fetch tournament");
        const data = await response.json();
        const matchedEvent = (data.events || []).find(
          (item: any) => item.name === event,
        );
        const teams = Array.isArray(matchedEvent?.playersList)
          ? matchedEvent.playersList
          : [];
        setTeamCount(teams.length);
        // Initialize draw fields if draw object exists and not already loaded
        if (matchedEvent?.draw && !drawLoaded) {
          if (matchedEvent.draw.type === "knockout") {
            setDrawType("knockout");
            setKnockoutSize(Number(matchedEvent.draw.size) || 0);
          } else if (matchedEvent.draw.type === "group_knockout") {
            setDrawType("group_knockout");
            setNumGroups(Number(matchedEvent.draw.numGroups) || 2);
            setCustomKnockoutSize(Number(matchedEvent.draw.knockoutSize) || 4);
          }
          setDrawLoaded(true);
        }
      } catch {
        setTeamCount(0);
      }
    }
    fetchTeamCountAndDraw();
  }, [event, tournament, drawLoaded]);

  useEffect(() => {
    if (drawType === "knockout") {
      // Find nearest draw size >= teamCount
      const size = DRAW_SIZES.find((n) => n >= teamCount) || 128;
      setKnockoutSize(size);
    }
  }, [drawType, teamCount]);

  async function handleSave() {
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/${tournament}`);
      if (!response.ok) throw new Error("Failed to fetch tournament");
      const data = await response.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const updatedEvents = events.map((item: any) => {
        if (item.name !== event) return item;
        return {
          ...item,
          draw:
            drawType === "knockout"
              ? { type: "knockout", size: knockoutSize }
              : {
                  type: "group_knockout",
                  numGroups,
                  knockoutSize: customKnockoutSize,
                },
        };
      });
      const patch = await fetch(`${API_URL}/${tournament}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: updatedEvents }),
      });
      if (!patch.ok) throw new Error("Failed to save draw settings");
      toast.success({ title: "Success", message: "Draw settings saved!" });
    } catch (err: any) {
      toast.error({ title: "Error", message: err.message || "Failed to save" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Player List Size (Teams)
          </label>
          <input
            type="number"
            value={teamCount}
            readOnly
            className="w-full rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Draw Type
          </label>
          <select
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            value={drawType}
            onChange={(e) => setDrawType(e.target.value as any)}
          >
            <option value="knockout">Knockout</option>
            <option value="group_knockout">Group + Knockout</option>
          </select>
        </div>
        {drawType === "knockout" ? (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Draw Size
            </label>
            <input
              type="number"
              value={knockoutSize}
              readOnly
              className="w-full rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Number of Groups
              </label>
              <input
                type="number"
                min={2}
                value={numGroups}
                disabled={teamCount < 2}
                onChange={(e) => setNumGroups(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Knockout Size
              </label>
              <input
                type="number"
                min={2}
                value={customKnockoutSize}
                disabled={teamCount < 2}
                onChange={(e) => setCustomKnockoutSize(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
        <button
          type="button"
          className="mt-4 rounded bg-slate-900 px-4 py-2 text-white font-semibold hover:bg-slate-800 disabled:opacity-60"
          onClick={handleSave}
          disabled={saving || teamCount === 0}
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}

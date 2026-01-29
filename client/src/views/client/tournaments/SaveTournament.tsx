import { useEffect, useState } from "react";
import { useToast } from "../../../components/Toast";

type TournamentForm = {
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  registrationOpens: string;
  registrationEnds: string;
  prizeMoney: string;
  gender: "any" | "male" | "female" | "";
  photo: string;
  mainRefereeName: string;
  mainRefereeEmail: string;
  mainRefereeMobile: string;
  tournamentDirectorName: string;
  tournamentDirectorEmail: string;
  tournamentDirectorMobile: string;
  generalInfo: string;
};

type SaveTournamentProps = {
  clientId: string;
  tournamentId?: string;
  onClose?: () => void;
  onSaved?: () => void | Promise<void>;
};

const API_URL = "http://localhost:5050/tournaments";

export default function SaveTournament({
  clientId,
  tournamentId,
  onClose,
  onSaved,
}: SaveTournamentProps) {
  const [form, setForm] = useState<TournamentForm>({
    title: "",
    location: "",
    startDate: "",
    endDate: "",
    registrationOpens: "",
    registrationEnds: "",
    prizeMoney: "",
    gender: "",
    photo: "",
    mainRefereeName: "",
    mainRefereeEmail: "",
    mainRefereeMobile: "",
    tournamentDirectorName: "",
    tournamentDirectorEmail: "",
    tournamentDirectorMobile: "",
    generalInfo: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const isNew = !tournamentId;

  useEffect(() => {
    if (!tournamentId) return;

    let isMounted = true;
    async function fetchTournament() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/${tournamentId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as TournamentForm;
        if (isMounted) {
          setForm({
            title: data.title || "",
            location: data.location || "",
            startDate: data.startDate || "",
            endDate: data.endDate || "",
            registrationOpens: data.registrationOpens || "",
            registrationEnds: data.registrationEnds || "",
            prizeMoney: data.prizeMoney || "",
            gender:
              data.gender === "male" || data.gender === "female"
                ? data.gender
                : data.gender === "any"
                  ? "any"
                  : "",
            photo: data.photo || "",
            mainRefereeName: data.mainRefereeName || "",
            mainRefereeEmail: data.mainRefereeEmail || "",
            mainRefereeMobile: data.mainRefereeMobile || "",
            tournamentDirectorName: data.tournamentDirectorName || "",
            tournamentDirectorEmail: data.tournamentDirectorEmail || "",
            tournamentDirectorMobile: data.tournamentDirectorMobile || "",
            generalInfo: data.generalInfo || "",
          });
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

    fetchTournament();
    return () => {
      isMounted = false;
    };
  }, [tournamentId]);

  function updateForm(value: Partial<TournamentForm>) {
    setForm((prev) => ({ ...prev, ...value }));
  }

  function readFileAsBase64(file: File, onLoad: (result: string) => void) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      onLoad(result);
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      updateForm({ photo: "" });
      return;
    }
    readFileAsBase64(file, (result) => updateForm({ photo: result }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!form.title || !form.location) {
      setError("Title and location are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        clientId,
        title: form.title,
        location: form.location,
        startDate: form.startDate,
        endDate: form.endDate,
        registrationOpens: form.registrationOpens,
        registrationEnds: form.registrationEnds,
        prizeMoney: form.prizeMoney,
        gender: form.gender,
        photo: form.photo,
        mainRefereeName: form.mainRefereeName,
        mainRefereeEmail: form.mainRefereeEmail,
        mainRefereeMobile: form.mainRefereeMobile,
        tournamentDirectorName: form.tournamentDirectorName,
        tournamentDirectorEmail: form.tournamentDirectorEmail,
        tournamentDirectorMobile: form.tournamentDirectorMobile,
        generalInfo: form.generalInfo,
      };

      const response = await fetch(
        isNew ? API_URL : `${API_URL}/${tournamentId}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      toast.success({
        title: "Tournament saved",
        message: isNew
          ? "Tournament created successfully."
          : "Tournament updated successfully.",
      });

      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save tournament",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!onClose && (
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isNew ? "Create Tournament" : "Update Tournament"}
          </h1>
          <p className="text-sm text-slate-600">
            Add tournament details and contacts.
          </p>
        </header>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading tournament…</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="tournament-title"
                >
                  Title
                </label>
                <input
                  id="tournament-title"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.title}
                  onChange={(event) =>
                    updateForm({ title: event.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="tournament-location"
                >
                  Location
                </label>
                <input
                  id="tournament-location"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.location}
                  onChange={(event) =>
                    updateForm({ location: event.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="tournament-start"
                >
                  Start date
                </label>
                <input
                  id="tournament-start"
                  type="date"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.startDate}
                  onChange={(event) =>
                    updateForm({ startDate: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="tournament-end"
                >
                  End date
                </label>
                <input
                  id="tournament-end"
                  type="date"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.endDate}
                  onChange={(event) =>
                    updateForm({ endDate: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="registration-opens"
                >
                  Registration opens
                </label>
                <input
                  id="registration-opens"
                  type="date"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.registrationOpens}
                  onChange={(event) =>
                    updateForm({ registrationOpens: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="registration-ends"
                >
                  Registration ends
                </label>
                <input
                  id="registration-ends"
                  type="date"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.registrationEnds}
                  onChange={(event) =>
                    updateForm({ registrationEnds: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="prize-money"
                >
                  Prize money
                </label>
                <input
                  id="prize-money"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.prizeMoney}
                  onChange={(event) =>
                    updateForm({ prizeMoney: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="tournament-gender"
                >
                  Gender
                </label>
                <select
                  id="tournament-gender"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.gender}
                  onChange={(event) =>
                    updateForm({
                      gender: event.target.value as
                        | "any"
                        | "male"
                        | "female"
                        | "",
                    })
                  }
                >
                  <option value="">Select gender</option>
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-slate-700"
                htmlFor="tournament-photo"
              >
                Tournament photo
              </label>
              <input
                id="tournament-photo"
                type="file"
                accept="image/*"
                className="mt-1 block w-full text-sm text-slate-600"
                onChange={handleFileChange}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="main-referee-name"
                >
                  Main referee name
                </label>
                <input
                  id="main-referee-name"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.mainRefereeName}
                  onChange={(event) =>
                    updateForm({ mainRefereeName: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="main-referee-email"
                >
                  Email
                </label>
                <input
                  id="main-referee-email"
                  type="email"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.mainRefereeEmail}
                  onChange={(event) =>
                    updateForm({ mainRefereeEmail: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="main-referee-mobile"
                >
                  Mobile
                </label>
                <input
                  id="main-referee-mobile"
                  type="tel"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.mainRefereeMobile}
                  onChange={(event) =>
                    updateForm({ mainRefereeMobile: event.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="director-name"
                >
                  Tournament director name
                </label>
                <input
                  id="director-name"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.tournamentDirectorName}
                  onChange={(event) =>
                    updateForm({ tournamentDirectorName: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="director-email"
                >
                  Email
                </label>
                <input
                  id="director-email"
                  type="email"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.tournamentDirectorEmail}
                  onChange={(event) =>
                    updateForm({ tournamentDirectorEmail: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="director-mobile"
                >
                  Mobile
                </label>
                <input
                  id="director-mobile"
                  type="tel"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.tournamentDirectorMobile}
                  onChange={(event) =>
                    updateForm({ tournamentDirectorMobile: event.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-slate-700"
                htmlFor="general-info"
              >
                General information
              </label>
              <textarea
                id="general-info"
                rows={4}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.generalInfo}
                onChange={(event) =>
                  updateForm({ generalInfo: event.target.value })
                }
              />
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-3">
          {onClose && (
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting || isLoading}
          >
            {isSubmitting ? "Saving…" : "Save tournament"}
          </button>
        </div>
      </form>
    </div>
  );
}

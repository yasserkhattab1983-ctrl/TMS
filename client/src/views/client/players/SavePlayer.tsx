import { useEffect, useState } from "react";
import { useToast } from "../../../components/Toast";

type PlayerForm = {
  name: string;
  mobile: string;
  dob: string;
  gender: "m" | "f" | "";
  email: string;
  points: string;
  active: boolean;
  password: string;
  confirmPassword: string;
  photo: string;
  idDocument: string;
};

type SavePlayerProps = {
  clientId: string;
  playerId?: string;
  onClose?: () => void;
  onSaved?: () => void | Promise<void>;
};

const API_URL = "http://localhost:5050/players";

export default function SavePlayer({
  clientId,
  playerId,
  onClose,
  onSaved,
}: SavePlayerProps) {
  const [form, setForm] = useState<PlayerForm>({
    name: "",
    mobile: "",
    dob: "",
    gender: "",
    email: "",
    points: "",
    active: false,
    password: "",
    confirmPassword: "",
    photo: "",
    idDocument: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const isNew = !playerId;

  useEffect(() => {
    if (!playerId) return;

    let isMounted = true;
    async function fetchPlayer() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/${playerId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as PlayerForm & {
          gender?: string;
          points?: number | null;
        };
        if (isMounted) {
          setForm({
            name: data.name || "",
            mobile: data.mobile || "",
            dob: data.dob || "",
            gender: (data.gender === "m" || data.gender === "f"
              ? data.gender
              : "") as "m" | "f" | "",
            email: data.email || "",
            points:
              data.points !== undefined && data.points !== null
                ? String(data.points)
                : "",
            active: data.active ?? false,
            password: "",
            confirmPassword: "",
            photo: data.photo || "",
            idDocument: data.idDocument || "",
          });
        }
      } catch (err) {
        if (isMounted) {
          const message =
            err instanceof Error ? err.message : "Failed to load player";
          setError(message);
          toast.error({ title: "Load failed", message });
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchPlayer();
    return () => {
      isMounted = false;
    };
  }, [playerId]);

  function updateForm(value: Partial<PlayerForm>) {
    setForm((prev) => ({ ...prev, ...value }));
  }

  function reportError(message: string) {
    setError(message);
    toast.error({ title: "Save failed", message });
  }

  function readFileAsBase64(file: File, onLoad: (result: string) => void) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      onLoad(result);
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
    field: "photo" | "idDocument",
  ) {
    const file = event.target.files?.[0];
    if (!file) {
      updateForm({ [field]: "" });
      return;
    }
    readFileAsBase64(file, (result) => updateForm({ [field]: result }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (
      !form.name ||
      !form.mobile ||
      !form.dob ||
      !form.gender ||
      !form.email
    ) {
      reportError("All fields are required.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      reportError("Passwords do not match.");
      return;
    }

    if (isNew && !form.password) {
      reportError("Password is required.");
      return;
    }

    if (form.points.trim()) {
      const pointsValue = Number(form.points);
      if (Number.isNaN(pointsValue)) {
        reportError("Points must be a valid number.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const pointsValue = form.points.trim() ? Number(form.points) : null;

      const payload = {
        clientId,
        name: form.name,
        mobile: form.mobile,
        dob: form.dob,
        gender: form.gender,
        email: form.email,
        points: pointsValue,
        active: form.active,
        password: form.password,
        photo: form.photo,
        idDocument: form.idDocument,
      };

      const response = await fetch(isNew ? API_URL : `${API_URL}/${playerId}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.json();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      toast.success({
        title: "Player saved",
        message: isNew
          ? "Player created successfully."
          : "Player updated successfully.",
      });

      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      reportError(err instanceof Error ? err.message : "Failed to save player");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!onClose && (
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isNew ? "Create Player" : "Update Player"}
          </h1>
          <p className="text-sm text-slate-600">
            Add player details and documents.
          </p>
        </header>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading player…</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-name"
                >
                  Full name
                </label>
                <input
                  id="player-name"
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.name}
                  onChange={(event) => updateForm({ name: event.target.value })}
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-mobile"
                >
                  Mobile number
                </label>
                <input
                  id="player-mobile"
                  type="tel"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.mobile}
                  onChange={(event) =>
                    updateForm({ mobile: event.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-dob"
                >
                  Date of birth
                </label>
                <input
                  id="player-dob"
                  type="date"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.dob}
                  onChange={(event) => updateForm({ dob: event.target.value })}
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-gender"
                >
                  Gender
                </label>
                <select
                  id="player-gender"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.gender}
                  onChange={(event) =>
                    updateForm({ gender: event.target.value as "m" | "f" | "" })
                  }
                  required
                >
                  <option value="">Select gender</option>
                  <option value="m">Male</option>
                  <option value="f">Female</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-email"
                >
                  Email
                </label>
                <input
                  id="player-email"
                  type="email"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.email}
                  onChange={(event) =>
                    updateForm({ email: event.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-points"
                >
                  Points
                </label>
                <input
                  id="player-points"
                  type="number"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.points}
                  onChange={(event) =>
                    updateForm({ points: event.target.value })
                  }
                  min={0}
                  step="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Active
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.active}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                      form.active ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                    onClick={() => updateForm({ active: !form.active })}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                        form.active ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-password"
                >
                  Password
                </label>
                <input
                  id="player-password"
                  type="password"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.password}
                  onChange={(event) =>
                    updateForm({ password: event.target.value })
                  }
                  placeholder={isNew ? "" : "Leave blank to keep"}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-confirm-password"
                >
                  Confirm password
                </label>
                <input
                  id="player-confirm-password"
                  type="password"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={form.confirmPassword}
                  onChange={(event) =>
                    updateForm({ confirmPassword: event.target.value })
                  }
                  placeholder={isNew ? "" : "Leave blank to keep"}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-photo"
                >
                  Profile photo
                </label>
                <input
                  id="player-photo"
                  type="file"
                  accept="image/*"
                  className="mt-1 block w-full text-sm text-slate-600"
                  onChange={(event) => handleFileChange(event, "photo")}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="player-id-document"
                >
                  ID document
                </label>
                <input
                  id="player-id-document"
                  type="file"
                  accept="image/*,application/pdf"
                  className="mt-1 block w-full text-sm text-slate-600"
                  onChange={(event) => handleFileChange(event, "idDocument")}
                />
              </div>
            </div>
          </>
        )}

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
            {isSubmitting ? "Saving…" : "Save player"}
          </button>
        </div>
      </form>
    </div>
  );
}

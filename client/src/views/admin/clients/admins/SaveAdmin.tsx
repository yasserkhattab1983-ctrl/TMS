import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../../../components/Toast";

type SaveAdminPayload = {
  name: string;
  userName: string;
  password: string;
};

type SaveAdminProps = {
  adminId?: string;
  onClose?: () => void;
  onSaved?: () => void | Promise<void>;
};

const API_URL = "http://localhost:5050/admins";

export default function SaveAdmin({
  adminId,
  onClose,
  onSaved,
}: SaveAdminProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const isNew = !adminId;

  useEffect(() => {
    if (!adminId) return;
    let isMounted = true;

    async function fetchAdmin() {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/${adminId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as {
          name?: string;
          userName?: string;
        };
        if (isMounted) {
          setName(data.name || "");
          setEmail(data.userName || "");
          setPassword("");
          setConfirmPassword("");
        }
      } catch (err) {
        toast.error({
          title: "Load failed",
          message: err instanceof Error ? err.message : "Failed to load admin",
        });
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchAdmin();
    return () => {
      isMounted = false;
    };
  }, [adminId, toast]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    if (isNew && !password) {
      toast.error({
        title: "Save failed",
        message: "Password is required.",
      });
      setIsSubmitting(false);
      return;
    }

    if (password || confirmPassword) {
      if (password !== confirmPassword) {
        toast.error({
          title: "Save failed",
          message: "Passwords do not match.",
        });
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const basePayload = {
        name,
        userName: email,
      };
      const payload = {
        ...basePayload,
        ...(password ? { password } : {}),
      } as SaveAdminPayload | Omit<SaveAdminPayload, "password">;

      const response = await fetch(isNew ? API_URL : `${API_URL}/${adminId}`, {
        method: isNew ? "POST" : "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      if (onSaved) {
        await onSaved();
      }

      toast.success({
        title: "Admin saved",
        message: isNew
          ? "Admin created successfully."
          : "Admin updated successfully.",
      });
    } catch (err) {
      toast.error({
        title: "Save failed",
        message: err instanceof Error ? err.message : "Failed to save admin",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!onClose && (
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isNew ? "Create admin" : "Update admin"}
          </h1>
          <p className="text-sm text-slate-600">Add an admin account.</p>
        </header>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading admin…</p>
        ) : (
          <>
            <div>
              <label
                htmlFor="admin-name"
                className="block text-sm font-medium text-slate-700"
              >
                Name
              </label>
              <input
                id="admin-name"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required={isNew}
                placeholder={isNew ? "" : "Leave blank to keep"}
              />
            </div>

            <div>
              <label
                htmlFor="admin-confirm-password"
                className="block text-sm font-medium text-slate-700"
              >
                Confirm password
              </label>
              <input
                id="admin-confirm-password"
                type="password"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required={isNew}
                placeholder={isNew ? "" : "Leave blank to keep"}
              />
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
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save admin"}
          </button>
        </div>
      </form>
    </div>
  );
}

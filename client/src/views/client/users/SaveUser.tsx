import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../../components/Toast";

type SaveUserPayload = {
  name: string;
  email: string;
  password: string;
  role: "referee" | "admin" | "";
  mobile: string;
  clientId?: string;
};

type SaveUserProps = {
  userId?: string;
  onClose?: () => void;
  onSaved?: () => void | Promise<void>;
};

const API_URL = "http://localhost:5050/users";

export default function SaveUser({ userId, onClose, onSaved }: SaveUserProps) {
  const [name, setName] = useState("");
  const [userName, setUserName] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState<"referee" | "admin" | "">("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const isNew = !userId;

  useEffect(() => {
    if (!userId) return;
    let isMounted = true;

    async function fetchUser() {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/${userId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as {
          name?: string;
          email?: string;
          userName?: string;
          mobile?: string;
          role?: string;
        };
        if (isMounted) {
          setName(data.name || "");
          setUserName(data.email || data.userName || "");
          setMobile(data.mobile || "");
          setRole((data.role as "referee" | "admin" | "") || "");
          setPassword("");
          setConfirmPassword("");
        }
      } catch (err) {
        toast.error({
          title: "Load failed",
          message: err instanceof Error ? err.message : "Failed to load user",
        });
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchUser();
    return () => {
      isMounted = false;
    };
  }, [toast, userId]);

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

    if (!role) {
      toast.error({
        title: "Save failed",
        message: "Role is required.",
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const clientId = localStorage.getItem("client_id") || undefined;
      const basePayload = {
        name,
        email: userName,
        role,
        mobile,
        clientId,
      };

      const payload = {
        ...basePayload,
        ...(password ? { password } : {}),
      } as SaveUserPayload | Omit<SaveUserPayload, "password">;

      const response = await fetch(isNew ? API_URL : `${API_URL}/${userId}`, {
        method: isNew ? "POST" : "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.json();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      if (onSaved) {
        await onSaved();
      } else {
        navigate("/clients/users");
      }
      toast.success({
        title: "User saved",
        message: isNew
          ? "User created successfully."
          : "User updated successfully.",
      });
    } catch (err) {
      toast.error({
        title: "Save failed",
        message: err instanceof Error ? err.message : "Failed to save user",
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
            {isNew ? "Create user" : "Update user"}
          </h1>
          <p className="text-sm text-slate-600">Add a user for this client.</p>
        </header>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading user…</p>
        ) : (
          <>
            <div>
              <label
                htmlFor="user-full-name"
                className="block text-sm font-medium text-slate-700"
              >
                Full Name
              </label>
              <input
                id="user-full-name"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="user-name"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="user-name"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={userName}
                onChange={(event) => setUserName(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="user-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="user-password"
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
                htmlFor="user-confirm-password"
                className="block text-sm font-medium text-slate-700"
              >
                Confirm password
              </label>
              <input
                id="user-confirm-password"
                type="password"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required={isNew}
                placeholder={isNew ? "" : "Leave blank to keep"}
              />
            </div>

            <div>
              <label
                htmlFor="user-mobile"
                className="block text-sm font-medium text-slate-700"
              >
                Mobile number
              </label>
              <input
                id="user-mobile"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="user-role"
                className="block text-sm font-medium text-slate-700"
              >
                Role
              </label>
              <select
                id="user-role"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as "referee" | "admin" | "")
                }
                required
              >
                <option value="">Select role</option>
                <option value="referee">Referee</option>
                <option value="admin">Admin</option>
              </select>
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
            {isSubmitting ? "Saving…" : "Save user"}
          </button>
        </div>
      </form>
    </div>
  );
}

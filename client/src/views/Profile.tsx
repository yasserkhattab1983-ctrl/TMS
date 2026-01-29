import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/Toast";

const API_URL = "http://localhost:5050/login";

export default function Profile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [playerGender, setPlayerGender] = useState("");
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const userType = localStorage.getItem("user_type") || "";
    const userName = localStorage.getItem("user_name") || "";
    if (!userType || !userName) {
      navigate("/login");
      return;
    }

    const storedEmail =
      localStorage.getItem("user_email") || localStorage.getItem("user_name");
    const storedName = localStorage.getItem("user_name");

    setEmail(storedEmail || "");
    setName(storedName || "");
  }, [navigate]);

  useEffect(() => {
    const userType = localStorage.getItem("user_type") || "";
    const userId = localStorage.getItem("user_id") || "";
    if (userType !== "player" || !userId) {
      setPlayerGender("");
      return;
    }

    let isMounted = true;
    async function loadPlayerGender() {
      try {
        const response = await fetch(`http://localhost:5050/players/${userId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as { gender?: string };
        if (isMounted) {
          setPlayerGender(data.gender || "");
        }
      } catch {
        if (isMounted) setPlayerGender("");
      }
    }

    loadPlayerGender();
    return () => {
      isMounted = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const userType = localStorage.getItem("user_type") || "";
    const clientId = localStorage.getItem("client_id") || "";
    const userId = localStorage.getItem("user_id") || "";

    if (!name.trim()) {
      toast.error({
        title: "Update failed",
        message: "Full name is required.",
      });
      return;
    }

    if (password || confirmPassword) {
      if (password !== confirmPassword) {
        toast.error({
          title: "Update failed",
          message: "Passwords do not match.",
        });
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        _id: userId,
        name: name.trim(),
        password,
        user_type: userType,
        clientId,
      };

      const response = await fetch(API_URL, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed: ${response.status}`);
      }

      localStorage.setItem("user_name", name.trim());

      setPassword("");
      setConfirmPassword("");

      toast.success({
        title: "Profile updated",
        message: "Your profile has been updated successfully.",
      });
    } catch (err) {
      toast.error({
        title: "Update failed",
        message:
          err instanceof Error ? err.message : "Failed to update profile",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Profile</h1>
        <p className="text-sm text-slate-600">Update your account details.</p>
      </header>

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {localStorage.getItem("player_uid") && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="player-uid"
                className="block text-sm font-medium text-slate-700"
              >
                Player ID
              </label>
              <input
                id="player-uid"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={localStorage.getItem("player_uid") || ""}
                readOnly
              />
            </div>
            <div>
              <label
                htmlFor="player-gender"
                className="block text-sm font-medium text-slate-700"
              >
                Gender
              </label>
              <input
                id="player-gender"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={
                  playerGender === "m"
                    ? "Male"
                    : playerGender === "f"
                      ? "Female"
                      : ""
                }
                readOnly
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="profile-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="profile-email"
            type="email"
            className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={email}
            readOnly
          />
        </div>

        <div>
          <label
            htmlFor="profile-name"
            className="block text-sm font-medium text-slate-700"
          >
            Full name
          </label>
          <input
            id="profile-name"
            type="text"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>

        <div>
          <label
            htmlFor="profile-password"
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="profile-password"
            type="password"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Leave blank to keep"
          />
        </div>

        <div>
          <label
            htmlFor="profile-confirm-password"
            className="block text-sm font-medium text-slate-700"
          >
            Confirm password
          </label>
          <input
            id="profile-confirm-password"
            type="password"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Leave blank to keep"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

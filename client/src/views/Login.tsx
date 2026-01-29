import { useState } from "react";
import { useNavigate } from "react-router-dom";

type LoginResponse = {
  user_type?: "admin" | "client_admin" | "referee" | "player";
  client_logo?: string;
  client_name?: string;
  client_id?: string;
  user_id?: string;
  user_name?: string;
  user_email?: string;
  message?: string;
  player_uid?: string;
};

const API_URL = "http://localhost:5050/login";

export default function Login() {
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userName, password }),
      });

      const data = (await response.json()) as LoginResponse;
      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.user_type) {
        localStorage.setItem("user_type", data.user_type);
        localStorage.setItem("user_email", data.user_email || userName);
        if (data.user_name) {
          localStorage.setItem("user_name", data.user_name);
        } else {
          localStorage.setItem("user_name", userName);
        }
        if (data.user_id) {
          localStorage.setItem("user_id", data.user_id);
        }
        if (
          (data.user_type === "client_admin" ||
            data.user_type === "referee" ||
            data.user_type === "player") &&
          data.client_logo
        ) {
          localStorage.setItem("client_logo", data.client_logo);
        }
        if (
          (data.user_type === "client_admin" ||
            data.user_type === "referee" ||
            data.user_type === "player") &&
          data.client_name
        ) {
          localStorage.setItem("client_name", data.client_name);
        }
        if (
          (data.user_type === "client_admin" ||
            data.user_type === "referee" ||
            data.user_type === "player") &&
          data.client_id
        ) {
          localStorage.setItem("client_id", data.client_id);
        }
        if (data.player_uid) {
          localStorage.setItem("player_uid", data.player_uid);
        }
        setSuccess(true);
        if (data.user_type === "admin") {
          navigate("/clients");
        } else if (data.user_type === "client_admin") {
          const clientId = data.client_id || localStorage.getItem("client_id");
          navigate(`/${clientId}/tournaments`);
        } else if (data.user_type === "referee") {
          const clientId = data.client_id || localStorage.getItem("client_id");
          navigate(`/${clientId}/tournaments`);
        } else if (data.user_type === "player") {
          const clientId = data.client_id || localStorage.getItem("client_id");
          navigate(`/${clientId}/home`);
        }
        return;
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6 mt-12">
      <header className="text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Log in</h1>
      </header>

      <form
        onSubmit={onSubmit}
        className="space-y-5 rounded-lg border border-slate-200 bg-white p-6"
      >
        <div>
          <label
            htmlFor="login-username"
            className="block text-sm font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="login-username"
            type="email"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={userName}
            onChange={(event) => setUserName(event.target.value)}
            required
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && (
          <p className="text-sm text-emerald-600">Login successful.</p>
        )}

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Loging in…" : "Log in"}
        </button>
      </form>
    </div>
  );
}

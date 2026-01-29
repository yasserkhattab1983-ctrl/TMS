import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SaveUser from "./SaveUser";

type User = {
  _id?: string;
  name?: string;
  userName?: string;
  username?: string;
  email?: string;
  mobile?: string;
  role?: string;
  clientId?: string;
  client_id?: string;
};

const API_URL = "http://localhost:5050/users";

function getDisplayName(user: User) {
  return user.name || user.userName || user.username || user.email || "Unknown";
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeUserId, setActiveUserId] = useState<string | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const navigate = useNavigate();
  const pageSize = 5;

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  const refreshUsers = useCallback(async () => {
    const clientId = localStorage.getItem("client_id");
    if (!clientId) {
      navigate("/login");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        clientId,
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
        q: debouncedQuery,
      });
      const response = await fetch(`${API_URL}?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      const data = (await response.json()) as {
        items?: User[];
        total?: number;
      };
      setUsers(Array.isArray(data.items) ? data.items : []);
      setTotalUsers(typeof data.total === "number" ? data.total : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, [navigate, currentPage, debouncedQuery]);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery]);

  const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  function openDrawer(userId?: string) {
    setActiveUserId(userId);
    setIsDrawerOpen(true);
  }

  function closeDrawer() {
    setIsDrawerOpen(false);
    setActiveUserId(undefined);
  }

  async function deleteUser(userId?: string, userName?: string) {
    if (!userId) return;
    const confirmDelete = window.confirm(
      `Delete ${userName || "this user"}? This action cannot be undone.`,
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      await refreshUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Users</h1>
          <p className="text-sm text-slate-600">
            {users.length} of {totalUsers} users
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="user-search"
            >
              Search
            </label>
            <input
              id="user-search"
              type="text"
              className="mt-1 w-64 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Search by name or email"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            onClick={() => openDrawer()}
          >
            + Create User
          </button>
        </div>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-600">Loading users…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : users.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">No users found.</div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {users.map((user) => (
              <li key={user._id || getDisplayName(user)} className="p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {getDisplayName(user)}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          (user.role || "").toLowerCase() === "admin"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-sky-100 text-sky-700"
                        }`}
                      >
                        {user.role || "Referee"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 py-0.5">
                      Email: {user.email || "No email"}
                    </p>
                    <p className="text-xs text-slate-500 py-0.5">
                      Mobile: {user.mobile || "—"}
                    </p>
                  </div>
                  <div className="mt-3 flex justify-end sm:mt-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                        onClick={() => openDrawer(user._id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 shadow-sm transition hover:bg-red-100"
                        onClick={() =>
                          deleteUser(user._id, getDisplayName(user))
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {totalUsers > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Page {safePage} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage(1)}
              disabled={safePage === 1}
            >
              First
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={safePage === 1}
            >
              Prev
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={safePage === totalPages}
            >
              Next
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              onClick={() => setCurrentPage(totalPages)}
              disabled={safePage === totalPages}
            >
              Last
            </button>
          </div>
        </div>
      )}

      {isDrawerOpen && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={closeDrawer}
          />
          <div className="absolute right-0 top-0 h-full w-full max-w-2xl overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {activeUserId ? "Update user" : "Create user"}
              </h2>
              <button
                type="button"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
                onClick={closeDrawer}
              >
                Close
              </button>
            </div>
            <div className="p-6">
              <SaveUser
                userId={activeUserId}
                onClose={closeDrawer}
                onSaved={async () => {
                  await refreshUsers();
                  closeDrawer();
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

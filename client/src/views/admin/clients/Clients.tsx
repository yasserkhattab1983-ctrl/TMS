import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import SaveClient from "./SaveClient";

type Client = {
  _id?: string;
  name?: string;
  logo?: string;
  logoUrl?: string;
  logoImage?: string;
  active?: boolean;
  superAdminName?: string;
  superAdminUsername?: string;
};

const API_URL = "http://localhost:5050/clients";

function getLogoSrc(client: Client) {
  return client.logoUrl || client.logoImage || client.logo || "";
}

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [withLogoOnly, setWithLogoOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeClientId, setActiveClientId] = useState<string | undefined>();
  const navigate = useNavigate();

  useEffect(() => {
    const userName = localStorage.getItem("user_name");
    if (!userName || localStorage.getItem("user_type") !== "admin") {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    let isMounted = true;
    async function loadClients() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(API_URL);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as Client[];
        if (isMounted) {
          setClients(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load clients",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadClients();
    return () => {
      isMounted = false;
    };
  }, []);

  async function refreshClients() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      const data = (await response.json()) as Client[];
      setClients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients");
    } finally {
      setIsLoading(false);
    }
  }

  async function deleteClient(clientId?: string, clientName?: string) {
    if (!clientId) return;
    const confirmDelete = window.confirm(
      `Delete ${clientName || "this client"}? This action cannot be undone.`,
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${clientId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setClients((prev) => prev.filter((client) => client._id !== clientId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete client");
    }
  }

  function openDrawer(clientId?: string) {
    setActiveClientId(clientId);
    setIsDrawerOpen(true);
  }

  function closeDrawer() {
    setIsDrawerOpen(false);
    setActiveClientId(undefined);
  }

  const filteredClients = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return clients.filter((client) => {
      const name = (client.name || "").toLowerCase();
      const matchesQuery = normalizedQuery
        ? name.includes(normalizedQuery)
        : true;
      const hasLogo = Boolean(getLogoSrc(client));
      const matchesLogo = withLogoOnly ? hasLogo : true;
      return matchesQuery && matchesLogo;
    });
  }, [clients, query, withLogoOnly]);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Clients</h1>
          <p className="text-sm text-slate-600">
            {filteredClients.length} of {clients.length} clients
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="client-search"
            >
              Search
            </label>
            <input
              id="client-search"
              type="text"
              className="mt-1 w-64 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Search by name"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="mt-2 inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 sm:mt-6"
            onClick={() => openDrawer()}
          >
            New Client
          </button>
        </div>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-600">Loading clients…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : filteredClients.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">No clients found.</div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {filteredClients.map((client) => {
              const logoSrc = getLogoSrc(client);
              return (
                <li
                  key={client._id || client.name}
                  className="flex items-center gap-4 p-4"
                >
                  <div className="flex h-20 w-20 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={`${client.name ?? "Client"} logo`}
                        className="h-20 w-20 rounded object-contain"
                      />
                    ) : (
                      <span className="text-xs font-medium text-slate-400">
                        No logo
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {client.name || "Unnamed client"}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          client.active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {client.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 py-0.5">
                      Super admin name: {client.superAdminName || "—"}
                    </p>
                    <p className="text-xs text-slate-500 py-0.5">
                      Super admin: {client.superAdminUsername || "—"}
                    </p>
                    <p className="text-xs text-slate-500 py-0.5">
                      Client ID: {client._id ?? "—"}
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
                      onClick={() => openDrawer(client._id)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 shadow-sm transition hover:bg-red-100"
                      onClick={() => deleteClient(client._id, client.name)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={closeDrawer}
          />
          <div className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {activeClientId ? "Update client" : "Create client"}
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
              <SaveClient
                clientId={activeClientId}
                onClose={closeDrawer}
                onSaved={async () => {
                  await refreshClients();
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

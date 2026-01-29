import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "../../../components/Toast";

type Client = {
  _id?: string;
  name?: string;
  currency?: string;
  logo?: string;
  logoUrl?: string;
  logoImage?: string;
  superAdminName?: string;
  superAdminUsername?: string;
  superAdminPassword?: string;
  active?: boolean;
};

type SaveClientProps = {
  clientId?: string;
  onClose?: () => void;
  onSaved?: () => void | Promise<void>;
};

const API_URL = "http://localhost:5050/clients";

function getLogoSrc(client: Client) {
  return client.logoUrl || client.logoImage || client.logo || "";
}

export default function SaveClient({
  clientId,
  onClose,
  onSaved,
}: SaveClientProps) {
  const [form, setForm] = useState<Client>({
    name: "",
    currency: "",
    logo: "",
    superAdminName: "",
    superAdminUsername: "",
    superAdminPassword: "",
    active: false,
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const resolvedId = clientId ?? params.id;
  const isNew = !resolvedId;

  useEffect(() => {
    if (!resolvedId) return;

    let isMounted = true;
    async function fetchClient() {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/${resolvedId}`);
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        const data = (await response.json()) as Client;
        if (isMounted) {
          setForm({
            _id: data._id,
            name: data.name || "",
            currency: data.currency || "",
            logo: getLogoSrc(data),
            superAdminName: data.superAdminName || "",
            superAdminUsername: data.superAdminUsername || "",
            superAdminPassword: data.superAdminPassword || "",
            active: data.active ?? false,
          });
          setConfirmPassword("");
        }
      } catch (err) {
        if (isMounted) {
          toast.error({
            title: "Load failed",
            message:
              err instanceof Error ? err.message : "Failed to load client",
          });
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchClient();
    return () => {
      isMounted = false;
    };
  }, [resolvedId]);

  function updateForm(value: Partial<Client>) {
    setForm((prev) => ({ ...prev, ...value }));
  }

  async function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      updateForm({ logo: "" });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      updateForm({ logo: result });
    };
    reader.readAsDataURL(file);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const superAdminEmail = form.superAdminUsername ?? "";

      if (!superAdminEmail) {
        toast.error({
          title: "Save failed",
          message: "Super admin email is required",
        });
        return;
      }

      if (isNew && !form.superAdminPassword) {
        toast.error({
          title: "Save failed",
          message: "Super admin password is required",
        });
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(superAdminEmail)) {
        toast.error({
          title: "Save failed",
          message: "Super admin email must be a valid email address",
        });
        return;
      }

      if (form.superAdminPassword || confirmPassword) {
        if (form.superAdminPassword !== confirmPassword) {
          toast.error({
            title: "Save failed",
            message: "Passwords do not match",
          });
          return;
        }
      }

      const payload: Client = {
        name: form.name?.trim() || "",
        currency: form.currency || "",
        logo: form.logo || "",
        superAdminName: form.superAdminName?.trim() || "",
        superAdminUsername: superAdminEmail,
        active: form.active ?? false,
        ...(form.superAdminPassword
          ? { superAdminPassword: form.superAdminPassword }
          : {}),
      };

      const response = await fetch(
        isNew ? API_URL : `${API_URL}/${resolvedId}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      if (onSaved) {
        await onSaved();
      } else {
        navigate("/admin/clients");
      }
      toast.success({
        title: "Client saved",
        message: isNew
          ? "Client created successfully."
          : "Client updated successfully.",
      });
    } catch (err) {
      toast.error({
        title: "Save failed",
        message: err instanceof Error ? err.message : "Failed to save client",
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
            {isNew ? "Create Client" : "Update Client"}
          </h1>
          <p className="text-sm text-slate-600">
            Provide the client name and logo.
          </p>
        </header>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading client…</p>
        ) : (
          <>
            <div>
              <label
                htmlFor="client-name"
                className="block text-sm font-medium text-slate-700"
              >
                Client name
              </label>
              <input
                id="client-name"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.name || ""}
                onChange={(event) => updateForm({ name: event.target.value })}
                required
              />
            </div>

            <div>
              <label
                htmlFor="client-currency"
                className="block text-sm font-medium text-slate-700"
              >
                Currency
              </label>
              <select
                id="client-currency"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.currency || ""}
                onChange={(event) =>
                  updateForm({ currency: event.target.value })
                }
                required
              >
                <option value="">Select currency</option>
                <option value="EGP">EGP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="AED">AED</option>
                <option value="SAR">SAR</option>
                <option value="GBP">GBP</option>
                <option value="KWD">KWD</option>
                <option value="QAR">QAR</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="client-logo"
                className="block text-sm font-medium text-slate-700"
              >
                Client logo
              </label>
              <input
                id="client-logo"
                type="file"
                accept="image/*"
                className="mt-1 block w-full text-sm text-slate-600"
                onChange={handleLogoChange}
              />
              <p className="mt-1 text-xs text-slate-500">
                PNG or JPG. Max size: 2MB.
              </p>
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

            <div>
              <label
                htmlFor="super-admin-name"
                className="block text-sm font-medium text-slate-700"
              >
                Super admin name
              </label>
              <input
                id="super-admin-name"
                type="text"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.superAdminName || ""}
                onChange={(event) =>
                  updateForm({ superAdminName: event.target.value })
                }
                required
              />
            </div>

            <div>
              <label
                htmlFor="super-admin-username"
                className="block text-sm font-medium text-slate-700"
              >
                Super admin email
              </label>
              <input
                id="super-admin-username"
                type="email"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.superAdminUsername || ""}
                onChange={(event) =>
                  updateForm({ superAdminUsername: event.target.value })
                }
                placeholder="admin@example.com"
                required
              />
            </div>

            <div>
              <label
                htmlFor="super-admin-password"
                className="block text-sm font-medium text-slate-700"
              >
                Super admin password
              </label>
              <input
                id="super-admin-password"
                type="password"
                required={isNew}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={form.superAdminPassword || ""}
                onChange={(event) =>
                  updateForm({ superAdminPassword: event.target.value })
                }
                placeholder={isNew ? "" : "Leave blank to keep"}
              />
            </div>

            <div>
              <label
                htmlFor="super-admin-confirm-password"
                className="block text-sm font-medium text-slate-700"
              >
                Confirm password
              </label>
              <input
                id="super-admin-confirm-password"
                type="password"
                required={isNew}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={isNew ? "" : "Leave blank to keep"}
              />
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                {form.logo ? (
                  <img
                    src={form.logo}
                    alt="Client logo preview"
                    className="h-14 w-14 rounded object-contain"
                  />
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    No logo
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500">
                Preview updates after selecting a file.
              </span>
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
            {isSubmitting ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

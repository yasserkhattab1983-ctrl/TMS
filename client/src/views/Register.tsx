import { useEffect, useState } from "react";
import { useToast } from "../components/Toast";
import { useParams } from "react-router-dom";

type RegisterForm = {
  name: string;
  mobile: string;
  dob: string;
  gender: "male" | "female" | "";
  email: string;
  password: string;
  confirmPassword: string;
  photo: string;
  idDocument: string;
};

const API_URL = "http://localhost:5050/players";
const CLIENTS_URL = "http://localhost:5050/clients";

export default function Register() {
  const { id } = useParams();
  const [form, setForm] = useState<RegisterForm>({
    name: "",
    mobile: "",
    dob: "",
    gender: "",
    email: "",
    password: "",
    confirmPassword: "",
    photo: "",
    idDocument: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientName, setClientName] = useState<string>("");
  const [clientLogo, setClientLogo] = useState<string>("");
  const toast = useToast();

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    async function loadClient() {
      try {
        const response = await fetch(`${CLIENTS_URL}/${id}`);
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as {
          name?: string;
          logo?: string;
          logoUrl?: string;
          logoImage?: string;
        };
        if (isMounted) {
          setClientName(data.name || "");
          setClientLogo(data.logo || data.logoUrl || data.logoImage || "");
        }
      } catch {
        // ignore client info load errors
      }
    }

    loadClient();
    return () => {
      isMounted = false;
    };
  }, [id]);

  function updateForm(value: Partial<RegisterForm>) {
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

    if (!id) {
      toast.error({
        title: "Registration failed",
        message: "Missing client id in route.",
      });
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error({
        title: "Registration failed",
        message: "Passwords do not match.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        clientId: id,
        name: form.name,
        mobile: form.mobile,
        dob: form.dob,
        gender: form.gender,
        email: form.email,
        password: form.password,
        photo: form.photo,
        idDocument: form.idDocument,
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.json();
        throw new Error(
          message.message || `Request failed: ${response.status}`,
        );
      }

      const data = await response.json();
      const playerUid = data.uid || data.player?.uid || "";

      setForm({
        name: "",
        mobile: "",
        dob: "",
        gender: "",
        email: "",
        password: "",
        confirmPassword: "",
        photo: "",
        idDocument: "",
      });

      toast.success({
        title: "Registration successful",
        message: playerUid
          ? `Your profile has been created. Your unique ID is: ${playerUid}`
          : "Your profile has been created.",
        duration: 15000,
      });
    } catch (err: any) {
      console.log(err);

      toast.error({
        title: "Registration failed",
        message: err?.message || "Registration failed",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[90rem] space-y-6">
      <header className="space-y-3">
        {!localStorage.getItem("user_name") && (clientLogo || clientName) && (
          <div className="flex items-center gap-3">
            {clientLogo ? (
              <img
                src={clientLogo}
                alt={clientName || "Client logo"}
                className="h-12 w-12 rounded object-contain"
              />
            ) : null}
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                {clientName || "Client"}
              </h1>
            </div>
          </div>
        )}
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Register</h2>
          <p className="text-sm text-slate-600">Create a player account.</p>
        </div>
      </header>

      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="name"
            >
              Full name
            </label>
            <input
              id="name"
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
              htmlFor="mobile"
            >
              Mobile number
            </label>
            <input
              id="mobile"
              type="tel"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.mobile}
              onChange={(event) => updateForm({ mobile: event.target.value })}
              required
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="dob"
            >
              Date of birth
            </label>
            <input
              id="dob"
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
              htmlFor="gender"
            >
              Gender
            </label>
            <select
              id="gender"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.gender}
              onChange={(event) =>
                updateForm({
                  gender: event.target.value as "male" | "female" | "",
                })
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
              htmlFor="email"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.email}
              onChange={(event) => updateForm({ email: event.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="password"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.password}
              onChange={(event) => updateForm({ password: event.target.value })}
              required
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="confirmPassword"
            >
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.confirmPassword}
              onChange={(event) =>
                updateForm({ confirmPassword: event.target.value })
              }
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="photo"
            >
              Profile photo
            </label>
            <input
              id="photo"
              type="file"
              accept="image/*"
              className="mt-1 block w-full text-sm text-slate-600"
              onChange={(event) => handleFileChange(event, "photo")}
              required
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="idDocument"
            >
              ID document
            </label>
            <input
              id="idDocument"
              type="file"
              accept="image/*,application/pdf"
              className="mt-1 block w-full text-sm text-slate-600"
              onChange={(event) => handleFileChange(event, "idDocument")}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Submitting…" : "Register"}
        </button>
      </form>
    </div>
  );
}

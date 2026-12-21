import React, { useState } from "react";
import { KeyRound, ShieldAlert, UserPlus } from "lucide-react";
import { ApiError } from "../api";
import { FormField, inputBaseClass } from "../components/ui/FormField";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { UserRole } from "../types/domain";
import { FieldErrors, FormValidator } from "../utils/validators";

interface AuthPageProps {
  districts: string[];
  onAuthenticated: () => void;
}

const DEMO_ACCOUNTS: {
  label: string;
  role: string;
  email: string;
  password: string;
}[] = [
  {
    label: "Demo Farmer (Dambulla)",
    role: "farmer",
    email: "farmer.demo@govilink.lk",
    password: "DemoPass123!",
  },
  {
    label: "Demo Buyer (Colombo)",
    role: "buyer",
    email: "buyer.demo@govilink.lk",
    password: "DemoPass123!",
  },
  {
    label: "Demo Storage Operator",
    role: "storage_operator",
    email: "storage.demo@govilink.lk",
    password: "DemoPass123!",
  },
];

export const AuthPage: React.FC<AuthPageProps> = ({ districts, onAuthenticated }) => {
  const { login, register } = useAuth();
  const { pushToast } = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("farmer");
  const [district, setDistrict] = useState(districts[0] || "Matale");
  const [phoneMock, setPhoneMock] = useState("070-0001999");
  const [errors, setErrors] = useState<FieldErrors<string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setServerError("Enter both email and password.");
      return;
    }
    setServerError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      pushToast(`Signed in as ${user.full_name}`, "success");
      onAuthenticated();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = FormValidator.validateRegister({
      full_name: fullName,
      email,
      password,
      district,
      phone_mock: phoneMock,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        district,
        phone_mock: phoneMock.trim(),
      });
      pushToast(`Welcome to GoviLink, ${user.full_name}!`, "success");
      onAuthenticated();
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setServerError(err instanceof Error ? err.message : "Registration failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setServerError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: demoEmail, password: demoPassword });
      pushToast(`Signed in with demo account: ${user.full_name}`, "success");
      onAuthenticated();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
        <div className="mb-6 flex gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setServerError(null);
              setErrors({});
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setServerError(null);
              setErrors({});
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Create Account
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <FormField label="Email Address" htmlFor="login-email">
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer.demo@govilink.lk"
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="Password" htmlFor="login-password">
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputBaseClass}
              />
            </FormField>

            {serverError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-paddy-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700 disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <FormField label="Full Name" htmlFor="reg-name" error={errors.full_name}>
              <input
                id="reg-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Mock Farmer / Buyer Name"
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="Email Address" htmlFor="reg-email" error={errors.email}>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.lk"
                className={inputBaseClass}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Account Role" htmlFor="reg-role">
                <select
                  id="reg-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className={inputBaseClass}
                >
                  <option value="farmer">Farmer</option>
                  <option value="buyer">Wholesale Buyer</option>
                  <option value="storage_operator">Cold-Storage Operator</option>
                </select>
              </FormField>

              <FormField label="District" htmlFor="reg-dist" error={errors.district}>
                <select
                  id="reg-dist"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={inputBaseClass}
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Password (min 8 chars)"
                htmlFor="reg-pass"
                error={errors.password}
              >
                <input
                  id="reg-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                label="Mock Contact Number"
                htmlFor="reg-phone"
                error={errors.phone_mock}
              >
                <input
                  id="reg-phone"
                  value={phoneMock}
                  onChange={(e) => setPhoneMock(e.target.value)}
                  placeholder="070-0001999"
                  className={inputBaseClass}
                />
              </FormField>
            </div>

            {serverError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-paddy-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700 disabled:opacity-60"
            >
              {submitting ? "Creating account..." : "Register Account"}
            </button>
          </form>
        )}
      </div>

      {/* Mock Demo Credentials Panel */}
      <aside className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          <h2 className="text-base font-bold">Instant Competition Demo Accounts</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
          All demo accounts below use fictional mock data and seeded local SQLite records.
          Click any role to sign in and test full CRUD workflows immediately.
        </p>

        <div className="mt-4 space-y-3">
          {DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin(acct.email, acct.password)}
              className="w-full rounded-2xl border border-amber-200 bg-white p-3.5 text-left shadow-sm transition hover:border-paddy-500 hover:bg-paddy-50/50"
            >
              <span className="block text-sm font-bold text-slate-900">{acct.label}</span>
              <span className="mt-0.5 block text-xs text-slate-500">
                {acct.email} • Password: <code className="font-mono">{acct.password}</code>
              </span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
};

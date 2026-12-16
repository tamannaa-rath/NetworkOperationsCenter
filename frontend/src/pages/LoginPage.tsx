import { useState, type CSSProperties, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Activity, Eye, ShieldCheck, Wrench } from "lucide-react";

import { ApiError } from "../services/api";
import { isLoggedIn, login } from "../services/auth.service";

// Accounts created by backend/src/db/seed.js. All share one password.
// Set VITE_SHOW_DEMO_ACCOUNTS=false in frontend/.env to hide this panel.
const SHOW_DEMO_ACCOUNTS = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== "false";

const DEMO_PASSWORD = "ChangeMe123!";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "admin@noc.local",
    description: "Full access to everything",
    icon: ShieldCheck,
    color: "var(--red)",
  },
  {
    role: "Operator",
    email: "operator@noc.local",
    description: "Acknowledge alerts, handle incidents",
    icon: Wrench,
    color: "var(--orange)",
  },
  {
    role: "Viewer",
    email: "viewer@noc.local",
    description: "Read-only access",
    icon: Eye,
    color: "var(--green)",
  },
];

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already logged in: skip the form.
  if (isLoggedIn()) {
    return <Navigate to="/" replace />;
  }

  async function signIn(loginEmail: string, loginPassword: string) {
    setError(null);
    setSubmitting(true);

    try {
      await login(loginEmail.trim(), loginPassword);
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
        setError("Invalid email or password");
      } else {
        setError("Could not reach the server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signIn(email, password);
  }

  // Fills the form so the credentials stay visible, then signs in.
  function signInAsDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    signIn(demoEmail, DEMO_PASSWORD);
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <form style={styles.form} onSubmit={handleSubmit}>
          <div style={styles.brand}>
            <Activity size={22} color="var(--blue)" />
            <span>Network Operations Center</span>
          </div>

          <div>
            <h1 style={styles.title}>Sign in</h1>
            <p style={styles.subtitle}>
              Monitor devices, alerts and incidents in real time.
            </p>
          </div>

          <div style={styles.field}>
            <label style={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label} htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
            />
          </div>

          {error && (
            <p role="alert" style={styles.error}>{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{ ...styles.button, opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {SHOW_DEMO_ACCOUNTS && (
          <section style={styles.demo} aria-labelledby="demo-heading">
            <h2 id="demo-heading" style={styles.demoTitle}>Demo accounts</h2>
            <p style={styles.demoHint}>
              Pick a role to sign in. Each one sees different actions.
            </p>

            <ul style={styles.demoList}>
              {DEMO_ACCOUNTS.map((account) => {
                const Icon = account.icon;

                return (
                  <li key={account.email}>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => signInAsDemo(account.email)}
                      style={styles.demoButton}
                      aria-label={`Sign in as ${account.role} (${account.email})`}
                    >
                      <span style={{ ...styles.demoIcon, color: account.color }}>
                        <Icon size={18} />
                      </span>

                      <span style={styles.demoText}>
                        <span style={styles.demoRole}>{account.role}</span>
                        <span style={styles.demoEmail}>{account.email}</span>
                        <span style={styles.demoDescription}>{account.description}</span>
                      </span>

                      <span style={styles.demoAction}>Sign in →</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <p style={styles.demoPassword}>
              Password for all demo accounts:{" "}
              <code style={styles.code}>{DEMO_PASSWORD}</code>
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  // The card centres itself with margin: auto, so when the window is shorter
  // than the card the page scrolls instead of cutting off the top.
  page: {
    height: "100%",
    overflowY: "auto",
    display: "flex",
    padding: 24,
    background:
      "radial-gradient(circle at 50% 0%, rgba(32, 169, 237, 0.12), transparent 60%), var(--background)",
  },
  // Form and demo panel sit side by side when there is room (each needs
  // about 340px) and wrap into one column on narrow screens.
  card: {
    margin: "auto",
    width: "100%",
    maxWidth: 840,
    display: "flex",
    flexWrap: "wrap",
    background: "var(--panel)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    overflow: "hidden",
  },
  form: {
    flex: "1 1 340px",
    padding: 32,
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "var(--muted)",
    fontSize: 13,
    fontWeight: 600,
  },
  title: {
    margin: 0,
    fontSize: 24,
    color: "var(--text)",
  },
  subtitle: {
    margin: "6px 0 0",
    fontSize: 14,
    color: "var(--muted)",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  label: {
    fontSize: 13,
    color: "var(--muted)",
  },
  input: {
    padding: "10px 12px",
    fontSize: 14,
    color: "var(--text)",
    background: "var(--background)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    outline: "none",
  },
  error: {
    margin: 0,
    padding: "8px 12px",
    fontSize: 13,
    color: "var(--red)",
    background: "rgba(232, 59, 69, 0.1)",
    border: "1px solid rgba(232, 59, 69, 0.4)",
    borderRadius: 6,
  },
  button: {
    padding: "11px 12px",
    fontSize: 14,
    fontWeight: 600,
    color: "#fff",
    background: "var(--blue)",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
  },
  demo: {
    flex: "1 1 340px",
    padding: 32,
    background: "var(--panel-header)",
  },
  demoTitle: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: "var(--text)",
  },
  demoHint: {
    margin: "4px 0 12px",
    fontSize: 13,
    color: "var(--muted)",
  },
  demoList: {
    listStyle: "none",
    margin: 0,
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  demoButton: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "10px 12px",
    textAlign: "left",
    font: "inherit",
    color: "var(--text)",
    background: "var(--background)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    cursor: "pointer",
  },
  demoIcon: {
    flexShrink: 0,
    width: 32,
    height: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--panel)",
    borderRadius: 6,
  },
  demoText: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  demoRole: {
    fontSize: 14,
    fontWeight: 600,
  },
  demoEmail: {
    fontSize: 12,
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
    color: "var(--blue)",
  },
  demoDescription: {
    fontSize: 12,
    color: "var(--muted)",
  },
  demoAction: {
    flexShrink: 0,
    fontSize: 12,
    fontWeight: 600,
    color: "var(--blue)",
  },
  demoPassword: {
    margin: "12px 0 0",
    fontSize: 13,
    color: "var(--muted)",
  },
  code: {
    padding: "2px 6px",
    fontSize: 12,
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
    color: "var(--text)",
    background: "var(--background)",
    border: "1px solid var(--border)",
    borderRadius: 4,
  },
};

export default LoginPage;
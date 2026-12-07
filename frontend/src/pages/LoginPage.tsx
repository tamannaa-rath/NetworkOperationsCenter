import { useState, type CSSProperties, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Activity } from "lucide-react";

import { ApiError } from "../services/api";
import { isLoggedIn, login } from "../services/auth.service";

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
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

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={handleSubmit}>
        <div style={styles.brand}>
          <Activity size={22} color="var(--blue)" />
          <span>Network Operations Center</span>
        </div>

        <h1 style={styles.title}>Sign in</h1>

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

        {error && (
          <p role="alert" style={styles.error}>{error}</p>
        )}

        <button type="submit" disabled={submitting} style={styles.button}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--background)",
  },
  card: {
    width: 360,
    padding: 32,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    background: "var(--panel)",
    border: "1px solid var(--border)",
    borderRadius: 10,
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
    margin: "8px 0 12px",
    fontSize: 22,
    color: "var(--text)",
  },
  label: {
    fontSize: 13,
    color: "var(--muted)",
  },
  input: {
    padding: "10px 12px",
    marginBottom: 6,
    fontSize: 14,
    color: "var(--text)",
    background: "var(--background)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    outline: "none",
  },
  error: {
    margin: 0,
    fontSize: 13,
    color: "var(--red)",
  },
  button: {
    marginTop: 8,
    padding: "10px 12px",
    fontSize: 14,
    fontWeight: 600,
    color: "#fff",
    background: "var(--blue)",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
  },
};

export default LoginPage;
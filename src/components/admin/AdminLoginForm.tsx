"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        company,
        redirect: false,
      });

      if (!res || res.error) {
        if (res?.code === "RATE_LIMITED" || res?.error === "RATE_LIMITED") {
          setError("Prea multe încercări. Așteaptă câteva minute înainte să încerci din nou.");
        } else {
          setError("Email sau parolă incorectă.");
        }
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Nu am putut verifica autentificarea. Încearcă din nou.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 480 }}>
        <Link className="btn" href="/">
          ← Înapoi la site
        </Link>

        <h1 style={{ marginTop: 24 }}>Autentificare atelier</h1>
        <p className="lead">Acces rezervat lui Markus pentru administrarea catalogului și a cererilor.</p>

        <form className="edit" onSubmit={onSubmit} style={{ marginTop: 24 }}>
          <div>
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div style={{ marginTop: 14 }}>
            <label htmlFor="login-password">Parolă</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
            <label htmlFor="login-company">Companie</label>
            <input
              id="login-company"
              name="company"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>

          {error && (
            <p role="alert" style={{ color: "#9e2a2b", fontWeight: 600, marginTop: 14, marginBottom: 0 }}>
              {error}
            </p>
          )}

          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn fill" type="submit" disabled={loading}>
              {loading ? "Se verifică..." : "Intră în panou"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

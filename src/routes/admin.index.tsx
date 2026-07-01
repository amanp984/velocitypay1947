import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Lock, Loader2 } from "lucide-react";
import { adminLogin, adminCheck } from "@/lib/admin-auth.functions";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin — FreedomPay" }, { name: "robots", content: "noindex" }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const nav = useNavigate();
  const login = useServerFn(adminLogin);
  const check = useServerFn(adminCheck);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    check().then((r) => {
      if (r.admin) nav({ to: "/admin/dashboard" });
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(false);
    try {
      const r = await login({ data: { password } });
      if (r.ok) nav({ to: "/admin/dashboard" });
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-muted/40 px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-3xl border border-border bg-card p-7 shadow-card"
      >
        <div className="mx-auto h-14 w-14 rounded-2xl bg-primary grid place-items-center text-primary-foreground">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center text-xl font-bold">Admin Access</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          Enter the admin password to continue.
        </p>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="mt-6 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
        />
        {error && <p className="mt-2 text-sm text-destructive">Incorrect password.</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground font-semibold py-3 disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Unlock
        </button>
      </form>
    </div>
  );
}

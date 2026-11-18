import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { persistDisplayName } from "@/lib/identity";
import { useServerFn } from "@tanstack/react-start";
import { adminLogout } from "@/lib/admin-auth.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — PayFlow" },
    { name: "description", content: "Sign in to your PayFlow account." },
    { property: "og:title", content: "Sign in — PayFlow" },
    { property: "og:description", content: "Sign in to your PayFlow account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAdminSession = useServerFn(adminLogout);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [anonymousSession, setAnonymousSession] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const anonymous = data.user?.is_anonymous === true;
      setAnonymousSession(anonymous);
      setSignedInEmail(data.user?.email ?? "");
      if (anonymous) setMode("signup");
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const signOut = async () => {
    setBusy(true);
    setError("");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await clearAdminSession();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setSignedInEmail("");
      setAnonymousSession(false);
      setMode("signin");
      await navigate({ to: "/auth", replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign out.");
    } finally { setBusy(false); }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        const metadata = { display_name: name.trim() };
        const { data, error: authError } = anonymousSession
          ? await supabase.auth.updateUser({ email, password, data: metadata })
          : await supabase.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo: window.location.origin } });
        if (authError) throw authError;
        if (!data.user) throw new Error("The account could not be updated.");
        const resultingSession = "session" in data ? data.session : null;
        if (resultingSession) await persistDisplayName(data.user.id, name);
        setMessage(anonymousSession
          ? "Check your email to confirm. This device’s accounts, transactions, and Admin role stay attached to the same account."
          : "Check your email to confirm your new account, then sign in.");
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        if (!data.user) throw new Error("Sign-in was not completed.");
        const existingName = typeof data.user.user_metadata.display_name === "string" ? data.user.user_metadata.display_name : "";
        if (existingName) await persistDisplayName(data.user.id, existingName);
        await navigate({ to: "/pay-anyone" });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete the account request.");
    } finally { setBusy(false); }
  };

  return <main className="grid min-h-screen place-items-center bg-muted/40 px-4 py-10">
    <form onSubmit={submit} className="w-full max-w-sm space-y-4">
      <div className="text-center"><ShieldCheck className="mx-auto h-9 w-9 text-primary" /><h1 className="mt-3 text-xl font-bold">{mode === "signup" ? anonymousSession ? "Link this device to email" : "Create your account" : "Sign in to PayFlow"}</h1><p className="mt-1 text-sm text-muted-foreground">{anonymousSession ? "Add an email and password to keep this device’s account and Admin access across devices." : "Sign in across devices to access the same account."}</p></div>
      {signedInEmail && <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2 text-sm"><span className="min-w-0 truncate text-muted-foreground">Signed in as {signedInEmail}</span><Button type="button" variant="outline" size="sm" onClick={() => void signOut()} disabled={busy}><LogOut className="h-4 w-4" />Sign out</Button></div>}
      {mode === "signup" && <label className="block text-sm font-medium">Display name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={80} required className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground" /></label>}
      <label className="block text-sm font-medium">Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground" /></label>
      <label className="block text-sm font-medium">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground" /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{message && <p role="status" className="text-sm text-success">{message}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{mode === "signup" ? "Create account" : "Sign in"}</Button>
      <button type="button" className="w-full text-sm text-primary" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); setMessage(""); }}>{mode === "signup" ? "Already have an account? Sign in" : "New account? Create one"}</button>
      <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-foreground">Return home</Link>
    </form>
  </main>;
}
import { useEffect, useState } from "react";
import type { Assumptions, Profile } from "./types";

/* Save and reload a plan by share code.
 *
 * The server stores the INPUTS, not the computed output, so a reloaded plan
 * is recomputed by the current engine rather than replaying numbers from an
 * older version of the maths. A small summary of the headline figures at
 * save time comes back too, so you can see what it said then.
 *
 * There are no accounts. The code is the only thing protecting the row, so
 * the UI says that plainly rather than implying the data is private. */

type Props = {
  profile: Profile;
  assumptions: Assumptions;
  summary: Record<string, unknown>;
  onLoad: (profile: Profile, assumptions: Assumptions) => void;
};

type Mode = "unknown" | "ready" | "unavailable";

export function SavedPlans({ profile, assumptions, summary, onLoad }: Props) {
  const [mode, setMode] = useState<Mode>("unknown");
  const [code, setCode] = useState("");
  const [entry, setEntry] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadedAt, setLoadedAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  /* One cheap probe tells us whether this deployment has a database at all,
     so the panel can hide rather than offer a button that cannot work. */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/health");
        if (!res.ok) throw new Error("no health route");
        const data = await res.json();
        if (alive) setMode(data?.databaseConfigured ? "ready" : "unavailable");
      } catch {
        if (alive) setMode("unavailable");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const save = async () => {
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profile, assumptions, summary }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save the plan");
      setCode(data.code);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const load = async () => {
    const wanted = entry.trim().toUpperCase();
    if (!wanted) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/plans/${encodeURIComponent(wanted)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not load that plan");
      onLoad(data.profile as Profile, data.assumptions as Assumptions);
      setLoadedAt(data.createdAt ?? null);
      setEntry("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Could not copy — select the code and copy it by hand.");
    }
  };

  if (mode === "unknown") return null;

  if (mode === "unavailable") {
    return (
      <div className="ai-off">
        <p>
          Saving is not switched on for this deployment. Everything on this page still works — it is simply all held in
          your browser, and clears when you close the tab.
        </p>
      </div>
    );
  }

  return (
    <div className="saveload">
      <div className="saveload-col">
        <h3>Save this plan</h3>
        <p>You get a short code. Keep it — it is the only way back to this plan.</p>
        <button className="cta" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save plan"}
        </button>
        {code ? (
          <div className="code-out">
            <code>{code}</code>
            <button className="ghost" onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : null}
      </div>

      <div className="saveload-col">
        <h3>Load a saved plan</h3>
        <p>Enter a code to bring back the inputs. The figures are recalculated with today's engine.</p>
        <form
          className="code-in"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <input
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            placeholder="e.g. 7KMQ3BXR9T"
            maxLength={10}
            aria-label="Saved plan code"
            spellCheck={false}
          />
          <button className="ghost" type="submit" disabled={busy || !entry.trim()}>
            Load
          </button>
        </form>
        {loadedAt ? (
          <p className="hint">Loaded a plan saved on {new Date(loadedAt).toLocaleDateString()}.</p>
        ) : null}
      </div>

      {error ? <p className="assistant-error saveload-error">{error}</p> : null}

      <p className="saveload-note">
        Anyone with the code can open the plan, so treat it like a password and don't post it publicly. Saved plans hold
        the figures you entered — income, savings, goals — so only save what you are comfortable storing.
      </p>
    </div>
  );
}

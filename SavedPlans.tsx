import { useEffect, useState } from "react";
import type { Assumptions, Profile } from "./types";

/* Save and reload a plan.
 *
 * The server stores the INPUTS, not the computed output, so a reloaded plan
 * is recomputed by the current engine rather than replaying numbers from an
 * older version of the maths.
 *
 * Nobody should have to memorise a random code, so this browser keeps a list
 * of the ones you have saved, with your own label on each. The code itself
 * only matters when moving to a different device — and it is still what
 * protects the row, so the UI says so plainly rather than implying privacy
 * it does not have. */

type Props = {
  profile: Profile;
  assumptions: Assumptions;
  summary: Record<string, unknown>;
  onLoad: (profile: Profile, assumptions: Assumptions) => void;
};

type Mode = "unknown" | "ready" | "unavailable";
type Saved = { code: string; label: string; savedAt: string };

const STORE_KEY = "corpus.savedPlans.v1";

/* localStorage belongs to one browser, can be absent, and throws in a few
   contexts — every touch is guarded and the panel works without it. */
function readStore(): Saved[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p) => p && typeof p.code === "string") : [];
  } catch {
    return [];
  }
}

function writeStore(items: Saved[]) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(items.slice(0, 20)));
  } catch {
    /* private mode, or storage full — the code is still shown on screen */
  }
}

export function SavedPlans({ profile, assumptions, summary, onLoad }: Props) {
  const [mode, setMode] = useState<Mode>("unknown");
  const [mine, setMine] = useState<Saved[]>([]);
  const [label, setLabel] = useState("");
  const [code, setCode] = useState("");
  const [entry, setEntry] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => setMine(readStore()), []);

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

  const remember = (saved: Saved) => {
    const next = [saved, ...mine.filter((m) => m.code !== saved.code)];
    setMine(next);
    writeStore(next);
  };

  const forget = (c: string) => {
    const next = mine.filter((m) => m.code !== c);
    setMine(next);
    writeStore(next);
    setNote("Removed from this device. The saved plan itself still exists if you kept the code.");
  };

  const save = async () => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profile, assumptions, summary }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save the plan");
      setCode(data.code);
      remember({
        code: data.code,
        label: label.trim() || `Plan from ${new Date().toLocaleDateString()}`,
        savedAt: new Date().toISOString(),
      });
      setLabel("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const load = async (wanted: string) => {
    const want = wanted.trim().toUpperCase();
    if (!want) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      const res = await fetch(`/api/plans/${encodeURIComponent(want)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not load that plan");
      onLoad(data.profile as Profile, data.assumptions as Assumptions);
      setEntry("");
      setNote(
        `Loaded the plan saved on ${new Date(data.createdAt).toLocaleDateString()}. Figures recalculated with today's engine.`,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (c: string) => {
    try {
      await navigator.clipboard.writeText(c);
      setCopied(c);
      setTimeout(() => setCopied(""), 2500);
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
        <p>Give it a name you'll recognise. This browser remembers it for you.</p>
        <div className="code-in">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. House deposit plan"
            maxLength={60}
            aria-label="Name for this plan"
          />
          <button className="cta" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
        {code ? (
          <div className="code-out">
            <code>{code}</code>
            <button className="ghost" onClick={() => copy(code)}>
              {copied === code ? "Copied" : "Copy"}
            </button>
          </div>
        ) : null}
      </div>

      <div className="saveload-col">
        <h3>Open a plan from another device</h3>
        <p>Only needed if you saved it somewhere else. On this browser, use the list below.</p>
        <form
          className="code-in"
          onSubmit={(e) => {
            e.preventDefault();
            load(entry);
          }}
        >
          <input
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            placeholder="e.g. 7KMQ3BXR9T"
            maxLength={10}
            aria-label="Saved plan code"
            spellCheck={false}
            className="mono"
          />
          <button className="ghost" type="submit" disabled={busy || !entry.trim()}>
            Open
          </button>
        </form>
      </div>

      {mine.length ? (
        <div className="saved-list">
          <h4>Saved on this device</h4>
          <ul>
            {mine.map((m) => (
              <li key={m.code}>
                <div className="saved-meta">
                  <strong>{m.label}</strong>
                  <span>
                    <code>{m.code}</code> · {new Date(m.savedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="saved-actions">
                  <button className="ghost" onClick={() => load(m.code)} disabled={busy}>
                    Open
                  </button>
                  <button className="ghost" onClick={() => copy(m.code)}>
                    {copied === m.code ? "Copied" : "Copy code"}
                  </button>
                  <button className="ghost" onClick={() => forget(m.code)} aria-label={`Remove ${m.label} from this device`}>
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? <p className="assistant-error saveload-error">{error}</p> : null}
      {note ? <p className="hint saveload-error">{note}</p> : null}

      <p className="saveload-note">
        This list lives in this browser only — clearing site data loses it, so keep the code somewhere if the plan
        matters. Anyone with the code can open the plan, and plans hold the figures you entered, so treat a code like a
        password.
      </p>
    </div>
  );
}

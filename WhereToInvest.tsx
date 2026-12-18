import { useEffect, useState } from "react";
import { AMFI_LOOKUP, KIND_LABEL, PROCESS_OF, SEBI_LOOKUP, platformsFor, rankPlatforms } from "./platforms";
import { GUIDES, JOURNEY_STEPS, eligibilityNotes } from "./howto";
import type { Product, Profile } from "./types";

/* "Where can I invest?" and "How do I invest?" for one recommended product.
 *
 * Everything links out to the provider's own site. The app never collects a
 * credential and never transacts, so no step here asks for an OTP, PIN or
 * password, and the checklist tracks understanding — never that money moved. */

type Props = { product: Product; profile: Profile };

const STORE_KEY = "corpus.journey.v1";

function readJourney(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeJourney(data: Record<string, string[]>) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    /* private mode — the checklist still works for this visit */
  }
}

export function WhereToInvest({ product, profile }: Props) {
  const [tab, setTab] = useState<"where" | "how" | "track">("where");
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    setDone(readJourney()[product.id] ?? []);
  }, [product.id]);

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    const all = readJourney();
    all[product.id] = next;
    writeJourney(all);
  };

  const family = PROCESS_OF[product.id];
  const guide = family ? GUIDES[family] : null;
  const available = platformsFor(product.id, profile.country);
  const ranked = rankPlatforms(available, { wantsSimple: profile.preferences.includes("no_lockin") || profile.age < 25 });
  const notes = family ? eligibilityNotes(profile.age, family) : [];

  if (profile.country !== "IN") {
    return (
      <div className="wti wti--none">
        <h4>Where can I invest?</h4>
        <p>
          The provider directory currently covers India only. For {profile.country}, look for a regulated broker or fund
          platform supervised by your own market regulator, and verify its registration on the regulator's own website
          before opening an account.
        </p>
      </div>
    );
  }

  return (
    <div className="wti">
      <div className="wti-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "where"} className={tab === "where" ? "is-on" : ""} onClick={() => setTab("where")}>
          Where can I invest?
        </button>
        <button role="tab" aria-selected={tab === "how"} className={tab === "how" ? "is-on" : ""} onClick={() => setTab("how")}>
          How to invest
        </button>
        <button role="tab" aria-selected={tab === "track"} className={tab === "track" ? "is-on" : ""} onClick={() => setTab("track")}>
          My checklist {done.length ? `(${done.length}/${JOURNEY_STEPS.length})` : ""}
        </button>
      </div>

      {/* ------------------------------------------------------- where */}
      {tab === "where" ? (
        ranked.length === 0 ? (
          <p className="wti-empty">No provider in this directory offers {product.name}. That does not mean none exists — it means this list does not cover it.</p>
        ) : (
          <>
            <p className="wti-lede">
              {ranked.length} provider{ranked.length === 1 ? "" : "s"} in this directory offer {product.name}. Ordered by
              how directly and cheaply they give access — never by any commercial arrangement, because there are none.
            </p>

            <div className="wti-platforms">
              {ranked.map((p) => (
                <article className="wti-card" key={p.id}>
                  <header>
                    <div>
                      <strong>{p.name}</strong>
                      <span className="tag">{KIND_LABEL[p.kind]}</span>
                    </div>
                    <a className="btn btn--glass wti-visit" href={p.url} target="_blank" rel="noopener noreferrer">
                      Official site ↗
                    </a>
                  </header>

                  <dl className="wti-facts">
                    <div><dt>Regulated as</dt><dd>{p.regulator}</dd></div>
                    <div><dt>To open an account</dt><dd>{p.opening.join(" · ")}</dd></div>
                    <div><dt>Charges</dt><dd>{p.feeModel}{p.feesUrl ? <> <a href={p.feesUrl} target="_blank" rel="noopener noreferrer">Charges page ↗</a></> : null}</dd></div>
                    <div><dt>Getting money out</dt><dd>{p.withdrawal}</dd></div>
                    <div><dt>Verify it yourself</dt><dd>{p.verify}</dd></div>
                  </dl>

                  {p.note ? <p className="wti-note">{p.note}</p> : null}
                </article>
              ))}
            </div>

            <div className="wti-verify">
              <h4>Check any provider before you trust it</h4>
              <p>
                Do not take this list as proof that a provider is legitimate — including the entries above. Look the
                registration up yourself:
              </p>
              <div className="wti-verify-links">
                <a className="btn btn--glass" href={SEBI_LOOKUP} target="_blank" rel="noopener noreferrer">
                  SEBI intermediary list ↗
                </a>
                <a className="btn btn--glass" href={AMFI_LOOKUP} target="_blank" rel="noopener noreferrer">
                  AMFI distributor list ↗
                </a>
              </div>
              <p className="wti-warn">
                No legitimate provider will ever ask for your OTP, PIN, password or card details to let you invest, and
                none will ask you to transfer money to a personal account. This app never asks for any of them either.
              </p>
            </div>
          </>
        )
      ) : null}

      {/* --------------------------------------------------------- how */}
      {tab === "how" && guide ? (
        <>
          <p className="wti-lede">{guide.intro}</p>

          {notes.length ? (
            <div className="callout callout--warn wti-eligibility">
              <strong>Eligibility</strong>
              <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          ) : null}

          <ol className="wti-steps">
            {guide.steps.map((s, i) => (
              <li key={s.title}>
                <span className="wti-step-no">{i + 1}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="wti-watch">
            <h4>What catches people out</h4>
            <ul>{guide.watch.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>

          <p className="wti-warn">
            Corpus does not place investments. Every step above ends at the provider's own authorised channel, where you
            act for yourself.
          </p>
        </>
      ) : null}

      {/* ------------------------------------------------------- track */}
      {tab === "track" ? (
        <>
          <p className="wti-lede">
            A checklist of what to understand before investing in {product.name}. It records your own reading — it does
            not mean any money has been invested, and Corpus cannot know whether it has.
          </p>
          <ul className="wti-journey">
            {JOURNEY_STEPS.map((s) => (
              <li key={s.id}>
                <label>
                  <input type="checkbox" checked={done.includes(s.id)} onChange={() => toggle(s.id)} />
                  <span>{s.label}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="hint">Saved in this browser for this product.</p>
        </>
      ) : null}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
type Locale = "en" | "ne";
const pill = "support-button";

type Turnstile = {
  render: (node: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
type Details = { qr: string; fields: [string, string][] };
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

// Labels as the API sends them. Primary fields lead; the rest follow in this
// order, then anything unknown. Copy is offered where people paste the value.
const PRIMARY = ["Name", "Account number"];
const SECONDARY = ["Bank", "Branch", "Account type", "Currency"];
const COPYABLE = new Set(["Name", "Account number", "Bank", "Branch"]);
const WIDE = new Set(["Bank", "Branch"]);

function CopyIcon({ done }: { done: boolean }) {
  return (
    <svg className="bank__icon" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {done ? <path d="m3.5 8.5 3 3 6-7" /> : <><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></>}
    </svg>
  );
}

/** A value that copies itself on click, with a brief, quiet confirmation. */
function CopyValue({ label, value, ne }: { label: string; value: string; ne: boolean }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Long digit strings read easier in groups of four; the copy stays raw.
  const shown = /^\d{12,}$/.test(value) ? value.match(/.{1,4}/g)!.flatMap((g, i) => [i ? " " : null, <span key={i} className="bank__group">{g}</span>]) : value;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1600);
    } catch { /* Clipboard blocked: the value is still selectable. */ }
  };
  return (
    <button type="button" className="bank__copy" data-copied={done || undefined} onClick={copy} aria-label={`${ne ? "कपी गर्नुहोस्" : "Copy"} ${label}: ${value}`}>
      <span className="bank__value">{shown}</span>
      <CopyIcon done={done} />
      <span className="bank__copied" aria-live="polite">{done ? (ne ? "कपी भयो" : "Copied") : ""}</span>
    </button>
  );
}

function Field({ label, value, ne, wide }: { label: string; value: string; ne: boolean; wide?: boolean }) {
  return (
    <div className={wide ? "bank__item bank__item--wide" : "bank__item"}>
      <dt className="bank__label">{label}</dt>
      <dd>{COPYABLE.has(label) ? <CopyValue label={label} value={value} ne={ne} /> : <span className="bank__value">{value}</span>}</dd>
    </div>
  );
}

function BankDetails({ details, ne }: { details: Details; ne: boolean }) {
  const map = new Map(details.fields);
  const primary = PRIMARY.filter((l) => map.has(l));
  const rest = [...SECONDARY.filter((l) => map.has(l)), ...details.fields.map(([l]) => l).filter((l) => !PRIMARY.includes(l) && !SECONDARY.includes(l))];
  return (
    <div className="bank">
      <div className="bank__qr">
        {/* The data URL is returned only after server verification; no public image URL. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={details.qr} alt={ne ? "सहयोगका लागि बैंक QR" : "Bank QR for contributions"} width={640} height={640} className="support-qr" />
        <a href={details.qr} download="bibek-aryal-bank-qr.png" className={pill}>{ne ? "QR सेभ गर्नुहोस्" : "Save QR"}</a>
      </div>
      <div className="bank__info" lang="en">
        <dl className="bank__primary">
          {primary.map((l) => <Field key={l} label={l} value={map.get(l)!} ne={ne} />)}
        </dl>
        {rest.length > 0 && (
          <dl className="bank__secondary">
            {rest.map((l) => <Field key={l} label={l} value={map.get(l)!} ne={ne} wide={WIDE.has(l)} />)}
          </dl>
        )}
      </div>
    </div>
  );
}

export function BankSupport({ locale }: { locale: Locale }) {
  const ne = locale === "ne";
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [details, setDetails] = useState<Details | null>(null);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !started || !container.current || !api || !siteKey || details) return;
    let active = true;
    const id = api.render(container.current, {
      sitekey: siteKey,
      action: "support",
      theme: "dark",
      // "compact" (150x140) clips its own footer; use the full-width layout
      // whenever it fits (Turnstile needs at least 300px), compact otherwise.
      size: container.current.offsetWidth >= 300 ? "flexible" : "compact",
      language: ne ? "ne" : "en",
      callback: async (token: string) => {
        setBusy(true);
        setError(false);
        try {
          const response = await fetch("/api/support", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
            cache: "no-store",
          });
          if (!response.ok) throw new Error("Verification failed");
          const data: Details = await response.json();
          if (active) setDetails(data);
        } catch { if (active) setError(true); }
        finally { if (active) setBusy(false); }
      },
      "error-callback": () => { if (active) setError(true); },
      "expired-callback": () => { if (active) setError(true); },
    });
    return () => { active = false; api.remove(id); };
  }, [ready, started, attempt, details, ne]);

  return (
    <section className="support-card" aria-label={ne ? "बैंकमार्फत सहयोग" : "Bank contribution"}>
      <h2 className="support-card-title">{ne ? "बैंकमार्फत सहयोग" : "Bank contribution"}</h2>
      {details ? (
        <BankDetails details={details} ne={ne} />
      ) : !siteKey ? (
        <p className="support-muted">{ne ? "बैंक विवरण अहिले उपलब्ध छैन। कृपया पछि प्रयास गर्नुहोस्।" : "Bank details are temporarily unavailable. Please check back soon."}</p>
      ) : (
        <>
          <p className="support-muted">{ne ? "बैंक विवरण हेर्न Cloudflare को मानव प्रमाणीकरण पूरा गर्नुहोस्।" : "Complete a human check by Cloudflare to reveal the bank QR and account details."}</p>
          {!started ? (
            <button type="button" className={pill} onClick={() => setStarted(true)}>{ne ? "बैंक विवरण हेर्नुहोस्" : "Show bank details"}</button>
          ) : (
            <>
              <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} onError={() => setError(true)} />
              <div ref={container} className="bank__widget" />
              {busy && <p role="status" className="text-sm">{ne ? "प्रमाणीकरण हुँदैछ…" : "Verifying…"}</p>}
              {error && <div className="support-feedback"><p role="alert" className="support-error">{ne ? "प्रमाणीकरण हुन सकेन। फेरि प्रयास गर्नुहोस्।" : "Verification could not finish. Please try again."}</p><button type="button" disabled={busy} className={pill} onClick={() => { if (!ready) { window.location.reload(); return; } setError(false); setAttempt((n) => n + 1); }}>{ne ? "फेरि प्रयास गर्नुहोस्" : "Try again"}</button></div>}
            </>
          )}
        </>
      )}
    </section>
  );
}

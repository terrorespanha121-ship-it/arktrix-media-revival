import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RITUALS, LIBRARY, moonInfo, type Ritual } from "@/lib/vault-data";
import { DailyOracle, FrequencyPlayer, Prelude, BurnIntention, useSound, playSound, stopSound } from "@/components/vault/extras";

const TITLE = "The Coven Vault – Your Realifestation Members App";
const DESC = "Your private vault: interactive rituals, live moon calendar, your grimoires and a manifestation journal.";

export const Route = createFileRoute("/vault")({
  validateSearch: (s: Record<string, unknown>): { plan?: string | undefined } => ({
    plan: typeof s["plan"] === "string" || typeof s["plan"] === "number" ? String(s["plan"]) : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Cormorant+Garamond:wght@400;600&display=swap" },
    ],
  }),
  component: Vault,
});

type Tab = "today" | "rituals" | "library" | "journal";
const PLAN_MAP: Record<string, number> = { starter: 1, "1": 1, manifester: 2, "2": 2, library: 3, "3": 3 };

function Vault() {
  const { plan } = Route.useSearch();
  const [tab, setTab] = useState<Tab>("today");
  const [tier, setTier] = useState(1);
  const [open, setOpen] = useState<Ritual | null>(null);

  useEffect(() => {
    const fromUrl = plan ? PLAN_MAP[plan] : undefined;
    if (fromUrl) { localStorage.setItem("vault_tier", String(fromUrl)); setTier(fromUrl); }
    else setTier(Number(localStorage.getItem("vault_tier")) || 1);
  }, [plan]);

  return (
    <div className="vault min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-28 pt-8">
        <header className="mb-6 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Welcome to</p>
          <h1 className="font-display text-3xl font-bold text-primary sm:text-4xl">The Coven Vault</h1>
          <p className="mt-2 text-lg text-muted-foreground">Your grimoire is on its way. Your digital vault is open now.</p>
        </header>
        {open ? <RitualView r={open} onBack={() => setOpen(null)} /> : (
          <>
            {tab === "today" && <Today onOpen={(x) => { setOpen(x); window.scrollTo(0, 0); }} />}
            {tab === "rituals" && <Rituals onOpen={setOpen} />}
            {tab === "library" && <Library tier={tier} />}
            {tab === "journal" && <Journal />}
          </>
        )}
      </div>
      <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {([["today", "🌙", "Tonight"], ["rituals", "🕯️", "Rituals"], ["library", "📖", "My Books"], ["journal", "✍️", "Journal"]] as const).map(([k, i, l]) => (
            <button key={k} onClick={() => { setTab(k); setOpen(null); window.scrollTo(0, 0); }}
              className={`flex flex-col items-center py-3 text-sm ${tab === k ? "text-primary" : "text-muted-foreground"}`}>
              <span className="text-xl">{i}</span>{l}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border bg-card p-5 ${className}`}>{children}</div>;
}

function Today({ onOpen }: { onOpen: (r: Ritual) => void }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const m = now ? moonInfo(now) : null;
  const picks = m ? RITUALS.filter((r) => r.moon === m.group) : [];
  const week = useMemo(() => now ? Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return { d, m: moonInfo(d) }; }) : [], [now]);
  return (
    <div className="space-y-5">
      <Card className="text-center">
        <div className="text-7xl">{m?.emoji ?? "🌙"}</div>
        <h2 className="font-display mt-2 text-2xl text-primary">{m?.name ?? "Reading the sky…"}</h2>
        {m && <p className="text-muted-foreground">{m.illum}% illuminated · day {Math.floor(m.age) + 1} of the cycle</p>}
        {m && <p className="mt-3 text-lg">{m.advice}</p>}
      </Card>
      <DailyOracle onRitual={(id) => { const x = RITUALS.find((y) => y.id === id); if (x) onOpen(x); }} />
      <div className="grid grid-cols-7 gap-1 text-center">
        {week.map(({ d, m }) => (
          <div key={d.toISOString()} className="rounded-lg border border-border bg-card py-2">
            <div className="text-xs text-muted-foreground">{d.toLocaleDateString("en", { weekday: "short" })}</div>
            <div className="text-xl">{m.emoji}</div>
          </div>
        ))}
      </div>
      {picks[0] && (
        <button onClick={() => onOpen(picks[0]!)} className="w-full rounded-xl bg-primary p-5 text-left text-primary-foreground shadow-lg">
          <div className="text-sm uppercase tracking-widest opacity-80">Tonight's ritual · {picks[0].minutes} min</div>
          <div className="font-display mt-1 text-2xl">{picks[0].title}</div>
          <div className="mt-2 text-lg font-semibold">▶ Do it live with me</div>
        </button>
      )}
      {picks.length > 1 && <h3 className="font-display text-xl text-primary">Also perfect tonight</h3>}
      {picks.slice(1).map((r) => <RitualRow key={r.id} r={r} onOpen={onOpen} />)}
      <FrequencyPlayer />
    </div>
  );
}

function RitualRow({ r, onOpen }: { r: Ritual; onOpen: (r: Ritual) => void }) {
  return (
    <button onClick={() => onOpen(r)} className="w-full rounded-xl border border-border bg-card p-4 text-left transition hover:border-primary">
      <div className="text-xs uppercase tracking-widest text-primary">{r.category} · {r.minutes} min</div>
      <div className="flex items-center justify-between gap-3">
        <div className="font-display mt-1 text-lg">{r.title}</div>
        <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">▶ Live</span>
      </div>
    </button>
  );
}

function Rituals({ onOpen }: { onOpen: (r: Ritual) => void }) {
  const cats = ["All", ...Array.from(new Set(RITUALS.map((r) => r.category)))];
  const [c, setC] = useState("All");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {cats.map((x) => (
          <button key={x} onClick={() => setC(x)} className={`rounded-full border px-3 py-1 text-sm ${c === x ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>{x}</button>
        ))}
      </div>
      {RITUALS.filter((r) => c === "All" || r.category === c).map((r) => <RitualRow key={r.id} r={r} onOpen={onOpen} />)}
    </div>
  );
}

function RitualView({ r, onBack }: { r: Ritual; onBack: () => void }) {
  const [live, setLive] = useState(false);
  const [prelude, setPrelude] = useState(false);
  const [have, setHave] = useState<boolean[]>(() => r.materials.map(() => false));
  if (prelude) return <Prelude onReady={() => { setPrelude(false); setLive(true); }} />;
  if (live) return <LiveRitual r={r} onExit={() => setLive(false)} onDone={onBack} />;
  const ready = have.every(Boolean);
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="text-lg text-primary">← Back</button>
      <div className="text-center">
        <div className="text-sm uppercase tracking-widest text-primary">{r.category} · {r.minutes} minutes</div>
        <h2 className="font-display mt-1 text-3xl">{r.title}</h2>
      </div>
      <Card>
        <h3 className="font-display mb-1 text-xl text-primary">Step 1 — Gather your materials</h3>
        <p className="mb-3 text-muted-foreground">Tap each item once you have it with you.</p>
        {r.materials.map((x, i) => (
          <button key={x} onClick={() => setHave(have.map((v, j) => (j === i ? !v : v)))}
            className={`mb-2 flex w-full items-center gap-3 rounded-lg border p-3 text-left text-lg ${have[i] ? "border-primary bg-primary/10" : "border-border"}`}>
            <span className="text-2xl">{have[i] ? "✅" : "⬜"}</span>
            <span className={have[i] ? "text-muted-foreground line-through" : ""}>{x}</span>
          </button>
        ))}
      </Card>
      <button onClick={() => setPrelude(true)}
        className="w-full rounded-xl bg-primary py-5 text-xl font-semibold text-primary-foreground shadow-lg">
        ▶ Start ritual live
      </button>
      <p className="text-center text-sm text-muted-foreground">
        {ready ? "You're ready. Turn your sound on." : "You can start anyway — a guiding voice will lead you step by step."}
      </p>
    </div>
  );
}

function speak(text: string, enabled: boolean) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  if (!enabled) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.85; u.pitch = 0.9; u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

function LiveRitual({ r, onExit, onDone }: { r: Ritual; onExit: () => void; onDone: () => void }) {
  const stepSecs = Math.max(30, Math.round((r.minutes * 60) / (r.steps.length + 1)));
  const scenes = [
    { label: "Prepare", text: "Find a quiet place. Breathe in slowly... and breathe out. We begin " + r.title + ".", secs: 20, chant: false },
    ...r.steps.map((s, i) => ({ label: `Step ${i + 1} of ${r.steps.length}`, text: s, secs: stepSecs, chant: false })),
    { label: "Speak the words", text: r.words, secs: 30, chant: true },
  ];
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(20);
  const [paused, setPaused] = useState(false);
  const [voice, setVoice] = useState(true);
  const [done, setDone] = useState(false);
  const scene = scenes[i] ?? scenes[0]!;
  const hz = useSound();

  useEffect(() => {
    setLeft(scene.secs);
    speak(scene.chant ? "Now say these words with me, three times. " + scene.text : scene.text, voice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    if (paused || done) return;
    if (left <= 0) { if (i < scenes.length - 1) setI(i + 1); else { setDone(true); speak("Your ritual is complete. So it is.", voice); } return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, paused, done]);

  const total = scenes.length;
  const pct = done ? 100 : ((i + (1 - left / scene.secs)) / total) * 100;
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  if (done) return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center space-y-5 text-center">
      <div className="text-7xl">✨</div>
      <h2 className="font-display text-3xl text-primary">Ritual complete</h2>
      <p className="text-lg text-muted-foreground">Seal it now, then write how you feel in your Journal.</p>
      <BurnIntention />
      <button onClick={() => { stopSound(); onDone(); }} className="w-full rounded-xl bg-primary py-4 text-lg text-primary-foreground">Finish</button>
    </div>
  );

  return (
    <div className="flex min-h-[75vh] flex-col">
      <div className="flex items-center justify-between">
        <button onClick={() => { speak("", false); stopSound(); onExit(); }} className="text-lg text-primary">✕ Exit</button>
        <span className="flex items-center gap-2 text-sm text-primary"><span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />LIVE</span>
        <button onClick={() => (hz ? stopSound() : playSound(432))} className="rounded-full border border-border px-2 text-sm">{hz ? "🎶 On" : "🎶 Off"}</button>
        <button onClick={() => { const v = !voice; setVoice(v); speak(scene.text, v); }} className="text-lg">{voice ? "🔊" : "🔇"}</button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-all duration-1000" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="relative mb-6 flex h-40 w-40 items-center justify-center">
          <div className={`absolute inset-0 rounded-full bg-primary/20 ${paused ? "" : "animate-ping"}`} style={{ animationDuration: "4s" }} />
          <div className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full border-2 border-primary bg-card">
            <span className="text-4xl">🕯️</span>
            <span className="font-display text-2xl">{mmss}</span>
          </div>
        </div>
        <div className="text-sm uppercase tracking-widest text-primary">{scene.label}</div>
        <p className={`font-display mt-3 text-2xl leading-snug ${scene.chant ? "italic text-primary" : ""}`}>
          {scene.chant ? `“${scene.text}”` : scene.text}
        </p>
        {scene.chant && <p className="mt-2 text-muted-foreground">Repeat 3 times, slowly.</p>}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <button disabled={i === 0} onClick={() => setI(i - 1)} className="rounded-xl border border-border py-4 text-lg disabled:opacity-30">⏮</button>
        <button onClick={() => { setPaused(!paused); if (!paused) speak("", false); }} className="rounded-xl bg-primary py-4 text-lg text-primary-foreground">{paused ? "▶ Resume" : "⏸ Pause"}</button>
        <button onClick={() => (i < total - 1 ? setI(i + 1) : setLeft(0))} className="rounded-xl border border-border py-4 text-lg">⏭</button>
      </div>
    </div>
  );
}

function Library({ tier }: { tier: number }) {
  return (
    <div className="space-y-3">
      <h2 className="font-display text-xl text-primary">Your Grimoires</h2>
      {LIBRARY.filter((b) => b.tier <= tier).map((b) => (
        <Card key={b.file} className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-primary">{b.tag}</div>
            <div className="font-display">{b.title}</div>
          </div>
          <a href={`/downloads/${b.file}`} target="_blank" rel="noreferrer" className="shrink-0 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Open PDF</a>
        </Card>
      ))}
    </div>
  );
}

type Entry = { id: string; date: string; intention: string; signs: string };

function Journal() {
  const [list, setList] = useState<Entry[]>([]);
  const [intention, setIntention] = useState("");
  const [signs, setSigns] = useState("");
  useEffect(() => { setList(JSON.parse(localStorage.getItem("vault_journal") || "[]")); }, []);
  const save = (l: Entry[]) => { setList(l); localStorage.setItem("vault_journal", JSON.stringify(l)); };
  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl text-primary">My Personal Grimoire</h2>
      <Card className="space-y-3">
        <textarea value={intention} onChange={(e) => setIntention(e.target.value)} placeholder="Ritual performed & intention set…" className="w-full rounded-md border border-input bg-background p-3 text-lg" rows={3} />
        <textarea value={signs} onChange={(e) => setSigns(e.target.value)} placeholder="Signs & synchronicities noticed…" className="w-full rounded-md border border-input bg-background p-3 text-lg" rows={2} />
        <button disabled={!intention.trim()} onClick={() => { save([{ id: String(Date.now()), date: new Date().toLocaleDateString(), intention, signs }, ...list]); setIntention(""); setSigns(""); }}
          className="w-full rounded-md bg-primary py-3 text-primary-foreground disabled:opacity-40">Save entry</button>
      </Card>
      {list.map((e) => (
        <Card key={e.id}>
          <div className="flex justify-between text-sm text-muted-foreground"><span>{e.date}</span>
            <button onClick={() => save(list.filter((x) => x.id !== e.id))}>Delete</button></div>
          <p className="mt-1 text-lg">{e.intention}</p>
          {e.signs && <p className="mt-1 italic text-muted-foreground">✨ {e.signs}</p>}
        </Card>
      ))}
    </div>
  );
}

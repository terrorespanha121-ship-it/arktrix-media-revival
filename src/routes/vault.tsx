import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RITUALS, LIBRARY, moonInfo, type Ritual } from "@/lib/vault-data";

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
            {tab === "today" && <Today onOpen={setOpen} />}
            {tab === "rituals" && <Rituals onOpen={setOpen} />}
            {tab === "library" && <Library tier={tier} />}
            {tab === "journal" && <Journal />}
          </>
        )}
      </div>
      <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {([["today", "🌙", "Today"], ["rituals", "🕯️", "Rituals"], ["library", "📖", "Library"], ["journal", "✍️", "Journal"]] as const).map(([k, i, l]) => (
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
      <div className="grid grid-cols-7 gap-1 text-center">
        {week.map(({ d, m }) => (
          <div key={d.toISOString()} className="rounded-lg border border-border bg-card py-2">
            <div className="text-xs text-muted-foreground">{d.toLocaleDateString("en", { weekday: "short" })}</div>
            <div className="text-xl">{m.emoji}</div>
          </div>
        ))}
      </div>
      <h3 className="font-display text-xl text-primary">Recommended tonight</h3>
      {picks.map((r) => <RitualRow key={r.id} r={r} onOpen={onOpen} />)}
    </div>
  );
}

function RitualRow({ r, onOpen }: { r: Ritual; onOpen: (r: Ritual) => void }) {
  return (
    <button onClick={() => onOpen(r)} className="w-full rounded-xl border border-border bg-card p-4 text-left transition hover:border-primary">
      <div className="text-xs uppercase tracking-widest text-primary">{r.category} · {r.moon} moon · {r.minutes} min</div>
      <div className="font-display mt-1 text-lg">{r.title}</div>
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
  const [have, setHave] = useState<boolean[]>(() => r.materials.map(() => false));
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="text-primary">← Back</button>
      <div>
        <div className="text-xs uppercase tracking-widest text-primary">{r.category} · {r.moon} moon</div>
        <h2 className="font-display text-2xl">{r.title}</h2>
      </div>
      <Card>
        <h3 className="font-display mb-2 text-primary">Gather your materials</h3>
        {r.materials.map((x, i) => (
          <label key={x} className="flex items-center gap-3 py-1 text-lg">
            <input type="checkbox" className="h-5 w-5 accent-primary" checked={have[i]} onChange={() => setHave(have.map((v, j) => j === i ? !v : v))} />
            <span className={have[i] ? "line-through text-muted-foreground" : ""}>{x}</span>
          </label>
        ))}
      </Card>
      <Card>
        <h3 className="font-display mb-2 text-primary">Step {step + 1} of {r.steps.length}</h3>
        <p className="min-h-16 text-xl">{r.steps[step]}</p>
        <div className="mt-4 flex justify-between">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="rounded-md border border-border px-4 py-2 disabled:opacity-40">Previous</button>
          <button disabled={step === r.steps.length - 1} onClick={() => setStep(step + 1)} className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-40">Next step</button>
        </div>
      </Card>
      <Card className="text-center">
        <h3 className="font-display text-primary">Speak the words</h3>
        <p className="mt-2 text-xl italic">“{r.words}”</p>
      </Card>
      <Card className="text-center">
        <h3 className="font-display text-primary">Focus timer</h3>
        <p className="font-display my-2 text-4xl">{left === null ? `${r.minutes}:00` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</p>
        <button onClick={() => setLeft(r.minutes * 60)} className="rounded-md bg-primary px-5 py-2 text-primary-foreground">{left ? "Restart" : "Begin"}</button>
      </Card>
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

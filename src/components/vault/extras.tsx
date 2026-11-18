import { useEffect, useRef, useState } from "react";

/* ---------- Sacred sound (Web Audio, no files needed) ---------- */
type Drone = { ctx: AudioContext; gain: GainNode; stop: () => void; hz: number };
let drone: Drone | null = null;
const listeners = new Set<(hz: number | null) => void>();
const emit = () => listeners.forEach((l) => l(drone?.hz ?? null));

export function stopSound() {
  if (!drone) return;
  const d = drone; drone = null; emit();
  d.gain.gain.setTargetAtTime(0, d.ctx.currentTime, 0.4);
  setTimeout(d.stop, 1500);
}

export function playSound(hz: number) {
  stopSound();
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
  const oscs = [1, 1.5, 2, 3].map((mult, k) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = "sine"; o.frequency.value = hz * mult + (k ? 0.7 * k : 0);
    g.gain.value = [0.5, 0.18, 0.12, 0.05][k]!;
    o.connect(g); g.connect(gain); o.start(); return o;
  });
  // slow "breathing" swell like a singing bowl
  const lfo = ctx.createOscillator(); const lg = ctx.createGain();
  lfo.frequency.value = 0.12; lg.gain.value = 0.06; lfo.connect(lg); lg.connect(gain.gain); lfo.start();
  gain.gain.setTargetAtTime(0.14, ctx.currentTime, 1.2);
  drone = { ctx, gain, hz, stop: () => { oscs.forEach((o) => o.stop()); lfo.stop(); void ctx.close(); } };
  emit();
}

export function useSound() {
  const [hz, setHz] = useState<number | null>(null);
  useEffect(() => { setHz(drone?.hz ?? null); listeners.add(setHz); return () => { listeners.delete(setHz); }; }, []);
  return hz;
}

export const FREQS = [
  { hz: 432, name: "432 Hz", note: "Peace & cleansing" },
  { hz: 528, name: "528 Hz", note: "Miracles & attraction" },
  { hz: 888, name: "888 Hz", note: "Fast abundance" },
];

export function FrequencyPlayer() {
  const hz = useSound();
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="font-display text-xl text-primary">🎶 Sacred frequencies</h3>
      <p className="mb-3 text-muted-foreground">Tap to play while you meditate, journal or sleep.</p>
      <div className="grid grid-cols-3 gap-2">
        {FREQS.map((f) => (
          <button key={f.hz} onClick={() => (hz === f.hz ? stopSound() : playSound(f.hz))}
            className={`rounded-lg border p-3 text-center transition ${hz === f.hz ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
            <div className="text-lg font-semibold">{hz === f.hz ? "❚❚ " : "▶ "}{f.name}</div>
            <div className="text-xs opacity-80">{f.note}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Daily oracle ---------- */
const CARDS = [
  { name: "The Abundance Portal", icon: "💰", msg: "Money is looking for a door. Say yes to every small opportunity today.", ritual: "bay-leaf-money" },
  { name: "The Silver Shield", icon: "🛡️", msg: "Protect your energy. Not every conversation deserves your light today.", ritual: "salt-ring" },
  { name: "The Open Road", icon: "🗝️", msg: "A blocked path is about to open. Take one bold step before sunset.", ritual: "road-opener" },
  { name: "The Rose Heart", icon: "🌹", msg: "Love returns to those who are soft with themselves. Be gentle today.", ritual: "rose-honey" },
  { name: "The Severing Blade", icon: "✂️", msg: "Something is draining you. Today you are allowed to let it go.", ritual: "cord-cut" },
  { name: "The Hearth", icon: "🏡", msg: "Your home holds old energy. Clear it and new blessings will enter.", ritual: "home-cleanse" },
  { name: "The Full Moon Mirror", icon: "🌕", msg: "What you focus on tonight grows. Write your wish with total clarity.", ritual: "full-moon-water" },
  { name: "The Star Seed", icon: "⭐", msg: "You are closer than you think. The universe is arranging the details.", ritual: "" },
];
const ANGELS = [
  { n: "111", m: "New beginnings — your thoughts are manifesting fast." },
  { n: "222", m: "Trust the timing. Everything is aligning." },
  { n: "333", m: "Your guides are near and supporting you." },
  { n: "444", m: "You are protected. Keep going." },
  { n: "555", m: "A big change is arriving — welcome it." },
  { n: "777", m: "Luck and divine alignment are on your side." },
  { n: "888", m: "Abundance and money flow are opening now." },
  { n: "999", m: "A chapter closes so a better one can begin." },
];
const todayKey = () => new Date().toISOString().slice(0, 10);

export function DailyOracle({ onRitual }: { onRitual: (id: string) => void }) {
  const [pick, setPick] = useState<{ c: number; a: number; slot: number } | null>(null);
  const [flipping, setFlipping] = useState<number | null>(null);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("vault_oracle") || "null"); if (s?.day === todayKey()) setPick(s); } catch { /* ignore */ }
  }, []);
  const choose = (slot: number) => {
    if (pick || flipping !== null) return;
    setFlipping(slot);
    setTimeout(() => {
      const p = { c: Math.floor(Math.random() * CARDS.length), a: Math.floor(Math.random() * ANGELS.length), slot };
      localStorage.setItem("vault_oracle", JSON.stringify({ ...p, day: todayKey() }));
      setPick(p); setFlipping(null);
    }, 900);
  };
  const card = pick ? CARDS[pick.c]! : null;
  const angel = pick ? ANGELS[pick.a]! : null;
  return (
    <div className="rounded-xl border border-border bg-card p-5 text-center">
      <h3 className="font-display text-xl text-primary">🔮 Your daily oracle</h3>
      {!pick && <p className="text-muted-foreground">Breathe, think of your question, and tap one card.</p>}
      {!pick ? (
        <div className="mt-4 flex justify-center gap-3">
          {[0, 1, 2].map((s) => (
            <button key={s} onClick={() => choose(s)} aria-label={`Card ${s + 1}`}
              className={`oracle-back flex h-36 w-24 items-center justify-center rounded-lg border-2 border-primary text-3xl transition duration-700 ${flipping === s ? "scale-110 [transform:rotateY(180deg)]" : "hover:-translate-y-2"} ${flipping !== null && flipping !== s ? "opacity-30" : ""}`}>
              ✦
            </button>
          ))}
        </div>
      ) : card && angel && (
        <div className="oracle-reveal mt-3 space-y-3">
          <div className="text-6xl">{card.icon}</div>
          <div className="font-display text-2xl text-primary">{card.name}</div>
          <p className="text-lg">{card.msg}</p>
          <div className="rounded-lg border border-primary/50 bg-primary/10 p-3">
            <div className="text-xs uppercase tracking-widest text-primary">Your angel number today</div>
            <div className="font-display text-4xl text-primary">{angel.n}</div>
            <div className="text-muted-foreground">{angel.m}</div>
          </div>
          {card.ritual && <button onClick={() => onRitual(card.ritual)} className="w-full rounded-lg bg-primary py-3 text-lg text-primary-foreground">▶ Do the ritual for this card</button>}
          <p className="text-sm text-muted-foreground">A new card waits for you tomorrow.</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Ritual prelude: candle + breathing ---------- */
export function Candle({ lit, small = false }: { lit: boolean; small?: boolean }) {
  return (
    <div className={`relative mx-auto flex flex-col items-center ${small ? "scale-75" : ""}`}>
      <div className="h-12">{lit && <div className="candle-flame" />}</div>
      <div className="h-24 w-10 rounded-t-md bg-gradient-to-b from-secondary to-muted border border-border" />
      {lit && <div className="candle-glow" />}
    </div>
  );
}

export function Prelude({ onReady }: { onReady: () => void }) {
  const [lit, setLit] = useState(false);
  const [hold, setHold] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [phase, setPhase] = useState<"candle" | "breath">("candle");
  const [b, setB] = useState(0); // seconds into breathing
  const start = () => { if (lit) return; timer.current = setInterval(() => setHold((h) => { if (h >= 100) { clearInterval(timer.current!); setLit(true); return 100; } return h + 5; }), 60); };
  const end = () => { if (timer.current) clearInterval(timer.current); if (!lit) setHold(0); };
  useEffect(() => { if (phase !== "breath") return; const t = setInterval(() => setB((x) => x + 1), 1000); return () => clearInterval(t); }, [phase]);
  useEffect(() => { if (b >= 24) onReady(); }, [b, onReady]);
  if (phase === "breath") {
    const s = b % 12; const label = s < 4 ? "Breathe in…" : s < 8 ? "Hold…" : "Breathe out…";
    const scale = s < 4 ? 1 + s * 0.15 : s < 8 ? 1.6 : 1.6 - (s - 8) * 0.15;
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-8 text-center">
        <h2 className="font-display text-2xl text-primary">Center yourself</h2>
        <div className="flex h-56 w-56 items-center justify-center">
          <div className="flex h-32 w-32 items-center justify-center rounded-full border-2 border-primary bg-primary/20 transition-transform duration-1000 ease-in-out" style={{ transform: `scale(${scale})` }}>
            <span className="font-display text-lg">{label}</span>
          </div>
        </div>
        <p className="text-muted-foreground">Two slow breaths · {Math.max(0, 24 - b)}s</p>
        <button onClick={onReady} className="text-primary underline">Skip</button>
      </div>
    );
  }
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-6 text-center">
      <h2 className="font-display text-2xl text-primary">{lit ? "Your flame is lit" : "Light your sacred candle"}</h2>
      <button onPointerDown={start} onPointerUp={end} onPointerLeave={end} className="select-none touch-none" aria-label="Hold to light the candle">
        <Candle lit={lit} />
      </button>
      {!lit ? (
        <>
          <div className="h-2 w-48 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${hold}%` }} /></div>
          <p className="text-muted-foreground">Press and hold the candle</p>
        </>
      ) : (
        <button onClick={() => { if (!useSoundOn()) playSound(432); setPhase("breath"); }} className="w-full rounded-xl bg-primary py-4 text-lg text-primary-foreground">Continue →</button>
      )}
    </div>
  );
}
const useSoundOn = () => drone !== null;

/* ---------- Burn intention ---------- */
export function BurnIntention() {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "burning" | "sealed">("idle");
  const burn = () => {
    if (!text.trim()) return;
    setState("burning");
    try { const l = JSON.parse(localStorage.getItem("vault_intentions") || "[]"); l.unshift({ t: text, d: new Date().toISOString() }); localStorage.setItem("vault_intentions", JSON.stringify(l.slice(0, 50))); } catch { /* ignore */ }
    setTimeout(() => setState("sealed"), 2200);
  };
  return (
    <div className="w-full rounded-xl border border-border bg-card p-5 text-left">
      <h3 className="font-display text-xl text-primary">🔥 Seal your intention</h3>
      {state === "sealed" ? (
        <p className="mt-2 text-center text-lg">✨ Your intention has been released to the universe. So it is.</p>
      ) : (
        <>
          <p className="mb-2 text-muted-foreground">Write exactly what you are calling in, then burn it.</p>
          <div className="relative">
            <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={state !== "idle"} rows={3}
              placeholder="I receive $5,000 this month with ease…"
              className={`w-full rounded-lg border border-border bg-background p-3 text-lg transition-all duration-[2000ms] ${state === "burning" ? "burn-paper" : ""}`} />
            {state === "burning" && <div className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: 14 }, (_, k) => <span key={k} className="ember" style={{ left: `${(k * 7) % 100}%`, animationDelay: `${(k % 5) * 0.2}s` }} />)}</div>}
          </div>
          <button onClick={burn} disabled={!text.trim() || state !== "idle"} className="mt-2 w-full rounded-lg bg-primary py-3 text-lg text-primary-foreground disabled:opacity-50">🔥 Burn to manifest</button>
        </>
      )}
    </div>
  );
}

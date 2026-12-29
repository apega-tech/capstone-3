import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";

// One smooth crate-switch motion: a single progress value drives every
// transform, so nothing hard-stops at a phase boundary.
const smoother = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = (t: number, a: number, b: number) => smoother((t - a) / (b - a));
// Sleeve height through the switch: cubic Hermite down/up with NONZERO
// velocity at the bottom (matched -0.9/+0.9 per half), so it turns around
// in one arc instead of dwelling. up(0)=up(1)=1, up(.5)=.18.
const bounceUp = (p: number) => { const h = p < .5 ? p * 2 : (1 - p) * 2; return 1 - 1.56 * h * h + .74 * h * h * h; };

const products = [
  { id: "OTR-001", title: "Midnight Sessions", artist: "The Blue Hour Quartet", genre: "Jazz / Blues", price: 32, year: 1972, badge: "STAFF PICK", stock: 8, tracks: ["Blue in the Dark", "Last Call", "A Room Upstairs"], note: "Smoky sax, brushed drums and the unmistakable sound of a room settling in for the night." },
  { id: "OTR-002", title: "Softly, After Dark", artist: "Nina Vale", genre: "Soul / R&B", price: 34, year: 1978, badge: "NEW", stock: 5, tracks: ["Softly", "The Other Side of Love", "After Dark"], note: "An unhurried blend of velvet vocals and deep-pocket soul. A record for the last light in the room." },
  { id: "OTR-003", title: "Concrete Rhythms", artist: "The Borough Tapes", genre: "Hip-Hop", price: 30, year: 1996, badge: "LTD", stock: 3, tracks: ["Corner Store", "Stairwell Echo", "No Transfers"], note: "Dusty breaks and looped fragments of city life, cut with the warmth of an old sampler." },
  { id: "OTR-004", title: "The Quiet Divide", artist: "North of Nowhere", genre: "Rock / Alternative", price: 29, year: 1994, badge: "", stock: 7, tracks: ["Ridgeline", "Fever Map", "The Quiet Divide"], note: "Fuzzed-out guitars and wide-open arrangements that sound bigger with the speakers turned up." },
  { id: "OTR-005", title: "Electric Blue", artist: "Jules Mercer", genre: "Jazz / Blues", price: 27, year: 1968, badge: "", stock: 4, tracks: ["Electric Blue", "Two Stops Home", "Mercy Street"], note: "Loose, expressive electric blues that leave plenty of room for the strings to ring." },
  { id: "OTR-006", title: "Night Transit", artist: "Violet Circuit", genre: "Hip-Hop", price: 31, year: 2001, badge: "NEW", stock: 6, tracks: ["Platform Four", "Night Transit", "Through the Glass"], note: "Bass-heavy late-night instrumentals for watching the city slide past a rain-streaked window." },
  { id: "OTR-007", title: "In Good Time", artist: "Cedar Ensemble", genre: "Jazz / Blues", price: 36, year: 1981, badge: "", stock: 0, tracks: ["In Good Time", "Low Ceiling", "Cedar Walk"], note: "A spacious, percussion-led session with the intimate feel of a seat right beside the kit." },
  { id: "OTR-008", title: "Feedback Theory", artist: "Public Static", genre: "Rock / Alternative", price: 28, year: 1983, badge: "LTD", stock: 2, tracks: ["Dead Air", "Fast Hands", "Feedback Theory"], note: "Urgent, frayed-at-the-edges punk that never waits for the room to catch up." },
].map((product, index) => ({ ...product, image: `/media/cover-${index}.webp` }));

type Product = (typeof products)[number];
const moods = [
  { name: "After Hours", genre: "Soul / R&B", note: "Warm grooves for late nights." },
  { name: "The Basement", genre: "Hip-Hop", note: "Heavy beats and dusty breaks." },
  { name: "Slow Sundays", genre: "Jazz / Blues", note: "Unhurried and expressive." },
  { name: "Loud & Clear", genre: "Rock / Alternative", note: "Raw energy. Turn it up." },
];
type Panel = "search" | "cart" | "checkout" | "order" | "product" | "contact" | null;
const nav = [["Discover", "#discover"], ["Shop", "#shop"], ["Listening Room", "#listening"]];
const genres = moods.map((mood) => mood.genre);
const money = (amount: number) => `$${amount.toFixed(2)}`;
const wrap = "mx-auto w-full max-w-[1440px] px-5 sm:px-9 lg:px-16";
const label = "font-mono text-[13px] font-medium uppercase tracking-[.08em]";
const eyebrow = "font-editorial text-xl italic text-amber";
const heading = "font-display font-bold uppercase leading-[.87] tracking-[-.02em]";
const primary = "inline-flex min-h-12 items-center justify-center gap-3 border border-amber bg-amber px-5 text-sm font-semibold text-ink transition hover:border-paper hover:bg-paper disabled:cursor-not-allowed disabled:border-line disabled:bg-panel disabled:text-muted";
const outline = "inline-flex min-h-12 items-center justify-center gap-3 border border-line bg-ink/60 px-5 text-sm font-medium text-paper transition hover:border-amber hover:text-amber";
const iconButton = "inline-flex size-11 shrink-0 items-center justify-center border border-line text-paper transition hover:border-amber hover:text-amber disabled:cursor-not-allowed disabled:text-muted";
const field = "min-h-11 w-full border border-line bg-panel px-3 text-sm text-paper placeholder:text-muted";

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
    right: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    left: <path d="M20 12H5m6-6-6 6 6 6"/>,
    diagonal: <path d="M5 19 19 5M8 5h11v11"/>,
    down: <path d="M12 4v15m-6-6 6 6 6-6"/>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    plus: <path d="M5 12h14m-7-7v14"/>,
    minus: <path d="M5 12h14"/>,
    play: <path d="m9 5 11 7-11 7V5Z"/>,
    pause: <path d="M9 5v14m6-14v14"/>,
    volume: <><path d="M3 9h4l4-4v14l-4-4H3z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></>,
    disc: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M6 12a6 6 0 0 1 6-6m0 12a6 6 0 0 0 6-6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Photo({ src, alt, className, eager = false, style }: { src: string; alt: string; className?: string; eager?: boolean; style?: CSSProperties }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span role={alt ? "img" : undefined} aria-label={alt || undefined} className={`${className} grid place-items-center bg-panel p-2 text-center font-mono text-sm text-muted`}>Image unavailable</span>;
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} className={className} style={style} />;
}

// CSS-built vinyl: grooves, cover-art center label and hole are all drawn
// around the exact 50%/50% center, so rotation never wobbles off-track
// (the old vinyl photo had its hole off-center).
function Disc({ className = "", spinning = false, angle = 0, style, image = "/media/cover-0.webp", fadeImage, fadeOpacity = 0 }: { className?: string; spinning?: boolean; angle?: number; style?: CSSProperties; image?: string; fadeImage?: string; fadeOpacity?: number }) {
  return <div aria-hidden="true" style={style} className={`pointer-events-none aspect-square rounded-full bg-[#0d0d0c] shadow-[0_5px_14px_#000c] ${className}`}>
    <div className="absolute inset-0 origin-center overflow-hidden rounded-full motion-safe:animate-[platter-spin_1.8s_linear_infinite]" style={{ transform: `rotate(${angle}deg)`, animationPlayState: spinning ? "running" : "paused", background: "repeating-radial-gradient(circle at 50% 50%, #1a1917 0px, #1a1917 1.5px, #0b0b0a 1.5px, #0b0b0a 3.5px)" }}>
      <span className="absolute inset-[7%] rounded-full border border-white/[.05]" />
      <span className="absolute inset-[16%] rounded-full border border-white/[.04]" />
      <span className="absolute inset-[25%] rounded-full border border-white/[.05]" />
      <Photo src={image} alt="" className="absolute top-1/2 left-1/2 aspect-square w-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full object-cover ring-2 ring-[#d6b48b55]" />
      {fadeImage && fadeOpacity > 0 && <Photo src={fadeImage} alt="" className="absolute top-1/2 left-1/2 aspect-square w-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full object-cover ring-2 ring-[#d6b48b55]" style={{ opacity: fadeOpacity }} />}
      <span className="absolute top-1/2 left-1/2 aspect-square w-[4%] min-w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e9dec9] shadow-[inset_0_0_2px_#0009,0_0_0_1.5px_#00000088]" />
    </div>
    <span className="absolute inset-0 rounded-full opacity-[.12]" style={{ background: "conic-gradient(from 210deg at 50% 50%, transparent 0deg, rgba(255,241,224,.14) 24deg, transparent 62deg, transparent 180deg, rgba(255,241,224,.08) 205deg, transparent 245deg)" }} />
    <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-[#d6b48b35]" />
  </div>;
}


// Generated preview audio: a warm chord/bass loop per genre plus vinyl crackle.
// No audio files and no copyrighted recordings — everything is synthesized live.
type AudioEngine = { ctx: AudioContext; master: GainNode; timer: number; step: number; next: number; startedAt: number; noise: AudioBufferSourceNode };
const midi = (note: number) => 440 * Math.pow(2, (note - 69) / 12);
const genreLoops: Record<string, { tempo: number; wave: OscillatorType; chords: number[][]; drums: boolean }> = {
  "Jazz / Blues": { tempo: 72, wave: "triangle", drums: false, chords: [[50, 53, 57, 60, 64], [43, 47, 53, 57, 64], [48, 52, 55, 59, 62], [45, 49, 52, 55, 59]] },
  "Soul / R&B": { tempo: 76, wave: "sine", drums: false, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]] },
  "Hip-Hop": { tempo: 86, wave: "triangle", drums: true, chords: [[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 53], [45, 48, 52, 55]] },
  "Rock / Alternative": { tempo: 112, wave: "sawtooth", drums: true, chords: [[40, 47, 52], [45, 52, 57], [47, 54, 59], [45, 52, 57]] },
};
function tone(engine: AudioEngine, freq: number, time: number, dur: number, gain: number, wave: OscillatorType, cutoff = 1800) {
  const osc = engine.ctx.createOscillator(), amp = engine.ctx.createGain(), filter = engine.ctx.createBiquadFilter();
  osc.type = wave; osc.frequency.value = freq; filter.type = "lowpass"; filter.frequency.value = cutoff;
  amp.gain.setValueAtTime(0, time); amp.gain.linearRampToValueAtTime(gain, time + .04);
  amp.gain.exponentialRampToValueAtTime(.0001, time + dur);
  osc.connect(filter).connect(amp).connect(engine.master); osc.start(time); osc.stop(time + dur + .05);
}
function noiseHit(engine: AudioEngine, time: number, dur: number, gain: number, freq: number, type: BiquadFilterType) {
  const src = engine.ctx.createBufferSource(), amp = engine.ctx.createGain(), filter = engine.ctx.createBiquadFilter();
  const buffer = engine.ctx.createBuffer(1, Math.max(1, engine.ctx.sampleRate * dur), engine.ctx.sampleRate);
  const data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  src.buffer = buffer; filter.type = type; filter.frequency.value = freq;
  amp.gain.setValueAtTime(gain, time); amp.gain.exponentialRampToValueAtTime(.0001, time + dur);
  src.connect(filter).connect(amp).connect(engine.master); src.start(time);
}
function scheduleStep(engine: AudioEngine, genre: string) {
  const loop = genreLoops[genre] || genreLoops["Jazz / Blues"];
  const stepDur = 60 / loop.tempo / 2, bar = Math.floor(engine.step / 8) % 4, eighth = engine.step % 8, time = engine.next;
  const chord = loop.chords[bar];
  if (eighth === 0) chord.forEach((note) => tone(engine, midi(note), time, stepDur * 8, .045, loop.wave, loop.wave === "sawtooth" ? 900 : 1600));
  if ([0, 3, 6].includes(eighth)) tone(engine, midi(chord[0] - 12), time, stepDur * 1.8, .16, "sine", 500);
  if ([2, 5, 7].includes(eighth)) tone(engine, midi(chord[(engine.step * 7) % chord.length] + 12), time, stepDur * 1.4, .05, "triangle", 2400);
  if (loop.drums) {
    if ([0, 3, 6].includes(eighth)) { const kick = engine.ctx.createOscillator(), amp = engine.ctx.createGain(); kick.frequency.setValueAtTime(130, time); kick.frequency.exponentialRampToValueAtTime(45, time + .12); amp.gain.setValueAtTime(.35, time); amp.gain.exponentialRampToValueAtTime(.0001, time + .16); kick.connect(amp).connect(engine.master); kick.start(time); kick.stop(time + .2); }
    if ([2, 6].includes(eighth)) noiseHit(engine, time, .12, .12, 1800, "bandpass");
    noiseHit(engine, time, .03, .025, 7000, "highpass");
  } else if (eighth % 2 === 0) noiseHit(engine, time, .08, .012, 6000, "highpass");
  if (Math.random() < .25) noiseHit(engine, time + Math.random() * stepDur, .012, .05, 3500, "highpass"); // crackle pop
  engine.step++; engine.next += stepDur;
}
function startEngine(genre: string, volume: number): AudioEngine {
  const ctx = new AudioContext(), master = ctx.createGain();
  master.gain.value = volume * volume * .9; master.connect(ctx.destination);
  const noise = ctx.createBufferSource(), crackle = ctx.createBiquadFilter(), crackleGain = ctx.createGain();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer; noise.loop = true; crackle.type = "highpass"; crackle.frequency.value = 4200; crackleGain.gain.value = .008;
  noise.connect(crackle).connect(crackleGain).connect(master); noise.start();
  const engine: AudioEngine = { ctx, master, timer: 0, step: 0, next: ctx.currentTime + .08, startedAt: ctx.currentTime + .08, noise };
  engine.timer = window.setInterval(() => { while (engine.next < ctx.currentTime + .35) scheduleStep(engine, genre); }, 100);
  return engine;
}

function SectionTitle({ number, title, description }: { number: string; title: string; description: string }) {
  return <div><p className={`${eyebrow} mb-3`}>{number}</p><h2 className={`${heading} text-[clamp(3rem,7vw,7rem)]`}>{title}</h2><p className="mt-4 max-w-lg text-base text-muted sm:text-lg">{description}</p></div>;
}

function Overlay({ title, onClose, children, drawer = false, receipt = false }: { title: string; onClose: () => void; children: ReactNode; drawer?: boolean; receipt?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    element.showModal();
    element.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className={`fixed border border-line backdrop:bg-black/75 ${drawer ? "inset-y-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-[470px] animate-[drawer-in_.25s_ease-out] bg-ink text-paper" : `inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${receipt ? "max-w-[640px] bg-[#efe3ca] text-[#221a14] [color-scheme:light]" : "max-w-[1000px] bg-panel text-paper"}`}`}>
    <div className="relative min-h-full p-5 sm:p-8">
      <button autoFocus onClick={onClose} className={`${iconButton} absolute top-4 right-4 z-10 ${receipt ? "!border-[#715d49] !text-[#221a14]" : ""}`} aria-label={`Close ${title}`}><Icon name="close" /></button>
      {children}
    </div>
  </dialog>;
}

function NeedleStory({ onCue, onStop }: { onCue: (item: Product) => void; onStop: () => void }) {
  // Tap-to-play: progress is driven by time (rAF), not scroll. One tap runs
  // the whole sleeve -> deck -> needle timeline; spin + 30s preview start
  // only once the needle has dropped (progress >= .97).
  const DURATION = 3800;
  const [selected, setSelected] = useState(products[0]); // record chosen for the deck
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "playing" | "done">("idle");
  const frameRef = useRef(0);
  const cuedRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;
  const onCueRef = useRef(onCue);
  onCueRef.current = onCue;
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);
  function play() {
    if (statusRef.current === "playing") return;
    onStop();
    cuedRef.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No animation, no autoplay: jump to the landed record; the Cue
      // button below starts the music manually.
      setProgress(1);
      setStatus("done");
      return;
    }
    setStatus("playing");
    setProgress(0);
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      setProgress(p);
      if (p >= .97 && !cuedRef.current) { cuedRef.current = true; onCueRef.current(selected); }
      if (p < 1) frameRef.current = requestAnimationFrame(tick);
      else setStatus("done");
    };
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(tick);
  }
  function choose(item: Product) {
    if (item.id === selected.id) return;
    cancelAnimationFrame(frameRef.current);
    onStop(); // stop any preview of the previous record; new one starts on tap
    setSelected(item);
    setProgress(0);
    setStatus("idle");
    cuedRef.current = false;
  }
  const step = (start: number, end: number) => {
    const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  const slide = step(.12, .36), move = step(.34, .67), drop = step(.58, .7), arm = step(.72, .88), needle = step(.88, .96);
  const phases = ["01 — The sleeve", "02 — The grooves", "03 — On the deck", "04 — Drop the needle"];
  const entry = step(0, .15);
  const phase = progress < .16 ? 0 : progress < .42 ? 1 : progress < .78 ? 2 : 3;
  const hint = status === "idle" ? "Tap the record to drop the needle" : status === "done" ? "Tap to replay" : null;
  return <section id="listening" aria-labelledby="needle-title" className="scroll-mt-18 bg-ink">
    <div className="mx-auto flex max-w-[1440px] flex-col items-start px-5 py-10 text-left sm:px-9 sm:py-14 lg:px-16">
      <p className={`${label} text-amber`}>Side A / The listening room</p>
      <h2 id="needle-title" className={`${heading} mt-2.5 text-[clamp(3rem,7.5vw,6.8rem)]`}>Drop the needle</h2>
      <p className="mt-3 max-w-lg text-base text-muted">Pick a record, then tap it to drop the needle.</p>
      <div role="group" aria-label="Choose a record to listen to" className="mt-4 grid w-full max-w-[60rem] grid-cols-4 gap-2 pb-2 self-center sm:grid-cols-8 sm:gap-3">
        {products.map((item) => <button key={item.id} type="button" onClick={() => choose(item)} aria-pressed={selected.id === item.id} aria-label={`Listen to ${item.title} by ${item.artist}, ${item.genre}`} className={`group min-w-0 text-left transition ${selected.id === item.id ? "" : "opacity-60 hover:opacity-100"}`}>
          <Photo src={item.image} alt="" className={`aspect-square w-full object-cover transition ${selected.id === item.id ? "ring-2 ring-amber" : "ring-1 ring-inset ring-paper/15 group-hover:ring-paper/40"}`} />
          <span className={`mt-2 block truncate text-sm font-semibold ${selected.id === item.id ? "text-amber" : "text-paper"}`}>{item.title}</span>
          <span className="block truncate font-mono text-xs text-muted">{item.artist} · {item.genre}</span>
        </button>)}
      </div>
      <div className="relative isolate mt-2 aspect-[3/2] w-full self-center max-w-[min(60rem,max(29rem,calc((100svh_-_18rem)*1.5)))] overflow-hidden">
        <Photo src="/media/listening-deck.webp" alt="Overhead view of a vintage turntable set into warm, worn walnut" className="absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 z-30 [box-shadow:inset_0_0_22px_10px_rgba(8,8,7,.55)] sm:[box-shadow:inset_0_0_40px_16px_rgba(8,8,7,.5)]" />
        <div className="absolute inset-0" style={{ opacity: .65 + entry * .35 }}>
          <div className="absolute aspect-square w-[36.4%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${23 + slide * 14 + move * 24.7 - (1 - entry) * 7}%`, top: `${51 - move * 3.6 - Math.sin(move * Math.PI) * 8}%`, scale: `${.86 + move * .26 - drop * .09}` }}>
            <Disc className="absolute inset-0" image={selected.image} spinning={progress >= .97} />
          </div>
          {/* Spindle pin poking through the center hole: fades in only as the
              disc center reaches the spindle (move -> 1), so before landing the
              photo's own pin shows and there is never a double pin. Dark outer
              ring reads as the hole, metallic center as the pin. */}
          <div aria-hidden="true" className="pointer-events-none absolute z-20 aspect-square w-[2.4%] min-w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: "61.7%", top: "47.4%", opacity: Math.min(1, Math.max(0, (move - .82) / .18)), scale: `${.55 + Math.min(1, Math.max(0, (move - .82) / .18)) * .45}`, background: "radial-gradient(circle at 38% 34%, #fff9ea 0 10%, #e3dac6 20%, #a49b88 36%, #57503f 48%, #171410 56%, #0a0908 100%)", boxShadow: "0 1px 3px #000d, inset 0 0 2px #000a, 0 0 0 1px #00000066" }} />
          <div className="absolute top-[51%] w-[32%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${23 - (1 - entry) * 7}%` }}><Photo src={selected.image} alt={`${selected.title} vinyl sleeve`} className="aspect-square w-full -rotate-7 border-r-2 border-b-2 border-[#473124] object-cover shadow-[0_8px_18px_rgba(0,0,0,.55)] brightness-[.94]" /></div>
          <div className="absolute top-[21.7%] left-[84.64%] w-[9.375%] origin-[46%_1%]" style={{ transform: `rotate(${arm * 31}deg) scaleY(${1 - arm * .021 + needle * .021})` }}>
            <Photo src="/media/tonearm.webp" alt="" className="block aspect-[2/7] w-full drop-shadow-[2px_3px_2px_#000c]" />
          </div>
        </div>
        <button type="button" onClick={play} aria-label={status === "playing" ? "Dropping the needle" : status === "done" ? "Replay: tap to drop the needle again" : "Tap the record to drop the needle and play"} className="absolute inset-0 z-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-amber">
          {hint && <span className="absolute bottom-[7%] left-1/2 flex min-h-11 -translate-x-1/2 items-center gap-2 bg-ink/60 px-3 text-sm whitespace-nowrap text-paper"><Icon name="disc" size={16} /> {hint}</span>}
        </button>
      </div>
      <div className="relative z-30 -mt-2 w-full max-w-[56rem] self-center">
        <div className="flex items-center gap-1.5" aria-hidden="true">{phases.map((name, index) => <span key={name} className={`h-px flex-1 ${index <= phase ? "bg-amber" : "bg-line"}`} />)}</div>
        <div className="mt-3 grid gap-x-6 gap-y-1 text-left sm:grid-cols-[1fr_auto] sm:items-start">
          <div className="min-h-[4.25rem]"><p className={`${label} text-amber`}>{phases[phase]}</p>{progress > .91 ? <div className="mt-1 text-sm"><p className="font-semibold">{selected.title} · {selected.artist}</p><p className="mt-1 text-muted">{selected.tracks.join(" / ")}</p></div> : <p className="mt-1 text-sm text-muted">{status === "idle" ? `Tap ${selected.title} — it slides out, lands on the deck, and the needle drops.` : "Following the record from sleeve to platter…"}</p>}</div>
          <div className="flex flex-wrap gap-x-4">{status === "done" && <><button onClick={play} className="min-h-11 text-sm text-amber underline underline-offset-4">Replay</button><button onClick={() => onCue(selected)} className="min-h-11 text-sm text-amber underline underline-offset-4">Cue it up</button></>}<a href="#shop" className="inline-flex min-h-11 items-center gap-2 text-sm text-paper underline underline-offset-4 hover:text-amber">Skip to the shop <Icon name="right" size={15} /></a></div>
        </div>
      </div>
    </div>
  </section>;
}

export default function App() {
  const [loader, setLoader] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches && sessionStorage.getItem("otr-intro") !== "seen");
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const [menu, setMenu] = useState(false);
  const [crate, setCrate] = useState(0);
  const [lift, setLift] = useState(false);
  const [swapP, setSwapP] = useState<number | null>(null); // 0..1 while switching, null idle
  const [swapFrom, setSwapFrom] = useState(0); // outgoing record, crossfaded at swap
  const swapRaf = useRef(0);
  const busy = swapP !== null;
  // Overlapping amounts derived from the one progress value.
  const upAmt = swapP === null ? (lift ? 1 : 0) : bounceUp(swapP);
  // Disc fully in before the bottom (p=.40), starts back out right after
  // the swap (p=.56) overlapping the rise — no closed-and-waiting stretch.
  const outAmt = swapP === null ? (lift ? 1 : 0) : swapP < .5 ? 1 - seg(swapP, 0, .40) : seg(swapP, .56, .98);
  const arc = swapP === null ? 0 : Math.sin(swapP * Math.PI); // gentle dip through the middle
  const touch = useRef<number | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [product, setProduct] = useState(products[0]);
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [genre, setGenre] = useState("");
  const [artist, setArtist] = useState("");
  const [budget, setBudget] = useState("");
  const [available, setAvailable] = useState(false);
  const [sort, setSort] = useState("featured");
  const [notice, setNotice] = useState("");
  const [suppressed, setSuppressed] = useState(""); // card whose vinyl stays in sleeve after Add, until mouse leaves
  const [player, setPlayer] = useState<Product | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(.8);
  const audio = useRef<AudioEngine | null>(null);
  const [delivery, setDelivery] = useState("standard");
  const [subscribed, setSubscribed] = useState(false);
  const [order, setOrder] = useState<{ id: string; lines: { product: Product; quantity: number }[]; subtotal: number; shipping: number; tax: number; total: number } | null>(null);
  const featured = products[crate];
  const lines = products.filter((item) => cart[item.id]).map((item) => ({ product: item, quantity: cart[item.id] }));
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const shipping = 0; // always $0.00
  const tax = 0;
  const total = subtotal;

  useEffect(() => {
    if (!loader) { sessionStorage.setItem("otr-intro", "seen"); return; }
    const timer = window.setTimeout(() => setLoader(false), 1550);
    return () => window.clearTimeout(timer);
  }, [loader]);
  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 24);
      const current = ["discover", "shop", "listening"].filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 170).at(-1);
      setActive(current ? `#${current}` : "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!menu) return;
    const closeMenu = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenu(false); document.getElementById("menu-toggle")?.focus(); } };
    window.addEventListener("keydown", closeMenu);
    return () => window.removeEventListener("keydown", closeMenu);
  }, [menu]);

  useEffect(() => () => cancelAnimationFrame(swapRaf.current), []);
  function goToCrate(next: number) {
    if (busy || next === crate) return;
    if (!lift) { setCrate(next); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCrate(next); return; }
    // Hero switching is silent: no preview, no mini player. Listening
    // happens in Drop the Needle, where the record is chosen there.
    setSwapFrom(crate);
    const DURATION = 900;
    let swapped = false;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      if (!swapped && p >= .5) { swapped = true; setCrate(next); } // swap at the lowest point
      if (p < 1) { setSwapP(p); swapRaf.current = requestAnimationFrame(tick); }
      else setSwapP(null); // vinyl back out, silent — no music from the hero
    };
    setSwapP(0);
    swapRaf.current = requestAnimationFrame(tick);
  }
  function changeCrate(direction: number) {
    goToCrate((crate + direction + products.length) % products.length); // cycles all 8 records
  }
  function view(item: Product) { setNotice(""); setProduct(item); setQuantity(1); setPanel("product"); }
  function adjust(item: Product, delta: number) { setCart((prev) => ({ ...prev, [item.id]: Math.max(0, Math.min(item.stock, (prev[item.id] || 0) + delta)) })); }
  function add(item: Product, amount = 1) {
    if ((cart[item.id] || 0) + amount > item.stock) { setNotice("That’s every copy in the shop."); return; }
    adjust(item, amount);
    (document.activeElement as HTMLElement | null)?.blur(); // release focus so vinyl slides back into sleeve
    setSuppressed(item.id);
    setNotice(`${item.title} added to your bag.`);
  }
  function resetFilters() { setGenre(""); setArtist(""); setBudget(""); setAvailable(false); setQuery(""); setSort("featured"); }
  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetFilters();
    setQuery(draft.trim());
    setPanel(null);
    window.location.hash = "shop";
  }
  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!count) return;
    setOrder({ id: `OTR-${Date.now().toString().slice(-6)}`, lines, subtotal, shipping, tax, total });
    setCart({});
    setPanel("order");
  }
  function openSearch() { setDraft(query); setMenu(false); setPanel("search"); }
  function stopAudio() { if (audio.current) { window.clearInterval(audio.current.timer); try { audio.current.noise.stop(); } catch { /* already stopped */ } void audio.current.ctx.close(); audio.current = null; } setPlaying(false); }
  function cue(item: Product) {
    stopAudio(); setPlayer(item); setPanel(null); setProgress(0);
    audio.current = startEngine(item.genre, volume); setPlaying(true);
    const engine = audio.current;
    if (engine.ctx.state === "suspended") {
      void engine.ctx.resume();
      const unlock = () => { void engine.ctx.resume(); window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
      window.addEventListener("pointerdown", unlock); window.addEventListener("keydown", unlock);
    }
  }
  function togglePlay() {
    if (!audio.current && player) { cue(player); return; }
    if (!audio.current) return;
    if (playing) { void audio.current.ctx.suspend(); setPlaying(false); }
    else { void audio.current.ctx.resume(); setPlaying(true); }
  }
  function closePlayer() { stopAudio(); setPlayer(null); setProgress(0); }
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => { if (!audio.current) return; const elapsed = audio.current.ctx.currentTime - audio.current.startedAt; if (elapsed >= 30) { stopAudio(); setProgress(30); } else setProgress(elapsed); }, 250);
    return () => window.clearInterval(timer);
  }, [playing]);
  useEffect(() => () => { if (audio.current) { window.clearInterval(audio.current.timer); void audio.current.ctx.close(); } }, []);

  const filtered = products.filter((item) =>
      (!genre || item.genre === genre) && (!artist || item.artist === artist) &&
      (!budget || (budget === "under" ? item.price < 30 : budget === "middle" ? item.price >= 30 && item.price <= 34 : item.price > 34)) &&
      (!available || item.stock > 0) &&
      query.toLowerCase().split(/\s+/).every((word) => `${item.title} ${item.artist} ${item.genre}`.toLowerCase().includes(word))
  ).sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : sort === "artist" ? a.artist.localeCompare(b.artist) : sort === "new" ? Number(b.badge === "NEW") - Number(a.badge === "NEW") || b.id.localeCompare(a.id) : 0);
  const searchMatches = products.filter((item) => draft.trim().toLowerCase().split(/\s+/).every((word) => `${item.title} ${item.artist} ${item.genre}`.toLowerCase().includes(word)));
  const totals = (summary: { subtotal: number; shipping: number; tax: number; total: number }) => <dl className="space-y-2 font-mono text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(summary.subtotal)}</dd></div><div className="flex justify-between"><dt>Shipping</dt><dd>{money(0)}</dd></div><div className="flex justify-between border-t border-current/35 pt-3 text-base font-semibold"><dt>Total</dt><dd>{money(summary.total)}</dd></div></dl>;

  return <>
    <a href="#main" className="fixed top-2 left-2 z-[100] -translate-y-24 bg-amber px-4 py-3 text-ink focus:translate-y-0">Skip to content</a>
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors ${scrolled || menu ? "border-line bg-ink/98" : "border-paper/10 bg-ink/90"}`}>
      <div className={`${wrap} flex h-[72px] items-center justify-between gap-1 sm:gap-4`}>
        <a href="#top" className="flex min-h-11 shrink-0 items-center gap-1.5 sm:gap-2.5" aria-label="Off the Record home"><Icon name="disc" size={25} /><span className={`font-display text-[23px] leading-none font-semibold tracking-[.01em] transition-opacity duration-300 sm:text-[27px] ${scrolled ? "lg:opacity-100" : "lg:opacity-0"}`}>OFF THE RECORD<span className="text-amber">.</span></span></a>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">{nav.map(([title, href]) => <a key={href} href={href} aria-current={active === href ? "location" : undefined} className={`flex min-h-11 items-center text-sm hover:text-amber ${active === href ? "text-amber" : "text-paper"}`}>{title}</a>)}</nav>
        <div className="flex items-center gap-1 sm:gap-3">
          <button onClick={openSearch} aria-label="Search records" className="hidden size-11 items-center justify-center hover:text-amber sm:inline-flex"><Icon name="search" /></button>
          <button onClick={() => { setMenu(false); setPanel("cart"); }} aria-label={`Open bag, ${count} items`} className="flex min-h-11 items-center gap-1.5 px-1 hover:text-amber sm:px-2"><Icon name="bag" /><span className="grid size-6 place-items-center border border-amber/60 font-mono text-xs text-amber">{count}</span></button>
          <button id="menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? "Close navigation" : "Open navigation"} aria-expanded={menu} aria-controls="mobile-nav" className="grid size-11 place-items-center lg:hidden"><Icon name={menu ? "close" : "menu"} /></button>
        </div>
      </div>
      {menu && <nav id="mobile-nav" aria-label="Mobile navigation" className={`${wrap} grid border-t border-line bg-ink pb-4 lg:hidden`}>{nav.map(([title, href]) => <a key={href} href={href} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-line text-base hover:text-amber">{title}</a>)}<button onClick={openSearch} className="flex min-h-12 items-center gap-3 text-left text-base hover:text-amber"><Icon name="search" /> Search records</button></nav>}
    </header>

    <main id="main">
      <section id="top" aria-labelledby="room-title" className="relative isolate flex min-h-[70svh] flex-col justify-center overflow-hidden bg-ink pt-[72px] pb-8">
        <div className="relative z-20 mx-auto w-full max-w-[90rem] px-4 pt-[clamp(1.75rem,5svh,3.75rem)] text-center">
          <p className={`${eyebrow} flex items-center justify-center gap-3`}><span aria-hidden="true" className="h-px w-4 bg-amber/55 sm:w-9" />Record shop<span aria-hidden="true" className="h-px w-4 bg-amber/55 sm:w-9" /></p>
          <h1 id="room-title" className="mt-4 whitespace-nowrap font-marquee text-[clamp(2rem,10.4vw,10rem)] leading-[.96] tracking-[-.035em] text-paper">OFF THE RECORD<span className="text-amber">.</span></h1>
          <p className="mt-3 font-editorial text-[clamp(1.25rem,2.45vw,2.35rem)] leading-tight text-paper italic sm:mt-4">Some things sound better on vinyl.</p>
        </div>

        <div role="region" aria-label="Interactive vinyl crate" className="relative mx-auto w-full focus-visible:outline-offset-[-4px]" onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); changeCrate(event.key === "ArrowRight" ? 1 : -1); } }}>
          <div className="relative mx-auto mt-1 w-full max-w-[min(90rem,max(53rem,calc((100svh_-_23rem)*2.12)))] overflow-hidden sm:mt-0">
            <div className="relative left-1/2 aspect-[1536/722] w-[149%] -translate-x-1/2 touch-pan-y sm:w-full" onTouchStart={(event) => { touch.current = event.touches[0].clientX; }} onTouchEnd={(event) => { if (touch.current !== null) { const distance = event.changedTouches[0].clientX - touch.current; if (Math.abs(distance) > 45) changeCrate(distance < 0 ? 1 : -1); touch.current = null; } }}>
              <Photo src="/media/after-hours-room.webp" alt="An industrial lamp lights a walnut crate of vinyl sleeves beside a brushed-metal turntable" eager className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 [clip-path:inset(0_0_25.2%_0)]">
                <div className={`absolute top-[57.2%] left-[39.2%] aspect-square w-[19.45%] origin-bottom ${crate === 0 && upAmt < .05 ? "opacity-0" : "opacity-100"}`} style={{ transform: `translate(${-5 * upAmt}%, ${-38 * upAmt}%) rotate(${-4 * upAmt - 1.2 * arc}deg) scale(${1 - .015 * arc})`, transition: busy ? "none" : "transform 500ms cubic-bezier(.22,1,.36,1), opacity 500ms cubic-bezier(.22,1,.36,1)" }}>
                  <Disc spinning={outAmt > .85} image={featured.image} fadeImage={busy && swapP !== null && swapP >= .5 ? products[swapFrom].image : undefined} fadeOpacity={busy && swapP !== null && swapP >= .5 ? Math.max(0, 1 - (swapP - .5) / .09) : 0} className="absolute inset-[3%] brightness-95" style={{ transform: `translateX(${50 * outAmt}%)`, transition: busy ? "none" : `transform 600ms cubic-bezier(.22,1,.36,1) ${lift ? "120ms" : "0ms"}` }} />
                  <Photo key={featured.id} src={featured.image} alt="" eager className="relative aspect-square w-full border-t border-r-2 border-[#9a7750] object-cover shadow-[3px_4px_14px_#000b] brightness-95" />
                  {busy && swapP !== null && swapP >= .5 && <Photo src={products[swapFrom].image} alt="" eager className="absolute inset-0 aspect-square w-full object-cover brightness-95" style={{ opacity: Math.max(0, 1 - (swapP - .5) / .09) }} />}
                </div>
              </div>
              <button onClick={() => { if (!busy) setLift(!lift); }} disabled={busy} aria-label={`${lift ? "Return" : "Lift"} ${featured.title} ${lift ? "to" : "from"} the crate`} aria-pressed={lift} className="absolute top-[39%] left-[35%] z-20 h-[36%] min-h-11 w-[28%] focus-visible:outline-amber" />
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(180deg,#080807_0%,#08080700_11%,#08080700_84%,#080807_100%)] sm:bg-[linear-gradient(180deg,#080807_0%,#08080700_11%,#08080700_84%,#080807_100%),linear-gradient(90deg,#080807_0%,#08080700_12%,#08080700_88%,#080807_100%)]" />
            <span aria-hidden="true" className="absolute bottom-[13%] left-[8%] z-20 hidden font-mono text-sm tracking-[.2em] text-paper xl:inline">SIDE A / 01</span>
            <span aria-hidden="true" className="absolute right-[8%] bottom-[13%] z-20 hidden font-mono text-sm tracking-[.2em] text-paper xl:inline">33⅓ RPM</span>
          </div>
          <div className="relative z-30 mx-auto -mt-2 max-w-lg px-5 sm:-mt-3">
            <div className="mx-auto grid max-w-sm grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 text-center sm:gap-3">
              <button onClick={() => changeCrate(-1)} disabled={busy} className={`${iconButton} rounded-full disabled:opacity-40`} aria-label="Previous record"><Icon name="left" size={17} /></button>
              <div className="relative" aria-live="polite">
                <p className="font-mono text-[13px] uppercase tracking-[.06em] text-amber">In the crate / {String(crate + 1).padStart(2, "0")} of {String(products.length).padStart(2, "0")}</p>
                <button onClick={() => view(featured)} disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-paper hover:text-amber disabled:opacity-60 sm:text-base" aria-label={`View ${featured.title}`}><span>{featured.title}</span><Icon name="diagonal" size={14} /></button>
              </div>
              <button onClick={() => changeCrate(1)} disabled={busy} className={`${iconButton} rounded-full disabled:opacity-40`} aria-label="Next record"><Icon name="right" size={17} /></button>
            </div>
            {(lift || busy) && <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-line py-2 text-center"><p className="font-mono text-sm text-muted">{featured.artist} / {featured.genre} / {featured.id} <span className="text-amber">{money(featured.price)}</span></p><button className={primary} onClick={() => add(featured)} disabled={!featured.stock || busy}>{featured.stock ? "Add to bag" : "Sold out"}</button></div>}
          </div>
        </div>
      </section>


      <section id="discover" className={`${wrap} scroll-mt-18 py-10 sm:py-14`}>
        <SectionTitle number="Discover" title="Find your frequency" description="Whatever your mood, there’s a record for it." />
        <div className="group/discover mt-0 grid snap-x snap-mandatory auto-cols-[minmax(270px,82%)] grid-flow-col gap-4 overflow-x-auto overflow-y-visible px-1 pt-40 pb-2 sm:grid-flow-row sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4 lg:gap-6">
          {moods.map((mood, index) => { const cover = products.find((item) => item.genre === mood.genre)?.image ?? "/media/cover-0.webp"; const crate = `/media/crate-${index}.webp`; const count = products.filter((item) => item.genre === mood.genre).length; const backs = products.filter((item) => item.genre === mood.genre); return <a key={mood.name} href="#shop" onClick={() => { resetFilters(); setGenre(mood.genre); }} aria-label={`Dig the ${mood.name} crate, ${mood.genre}`} className="group relative min-w-0 snap-start transition duration-700 hover:z-20 focus-visible:z-20 lg:group-hover/discover:opacity-55 lg:hover:!opacity-100 lg:focus-visible:!opacity-100">
            {/* Drawing composition/motion, real skins: photographic lamp crop
                hanging over the crate, photographic wood crate front. Sleeve
                sits in the box, lifts out on hover, vinyl rolls out smooth. */}
            <div aria-hidden="true" className="relative mx-auto aspect-[5/6] w-full max-w-[320px]">
              {/* Pendant lamp seated in the room, not a cutout: same tight
                  crop/size/position/brightness as before, but NO hard
                  clip-path silhouette. Screen blend drops the photo's dark
                  background into the section ink, a feathered mask fades
                  every edge of the crop into the page, a soft warm shadow
                  behind the dome and a cord fading up into the dark make
                  it hang in the space instead of floating as a sticker. */}
              <span aria-hidden="true" className="pointer-events-none absolute -top-[36%] left-1/2 z-[38] h-[20%] w-[2px] -translate-x-1/2" style={{ background: "linear-gradient(180deg, rgba(74,56,38,0), rgba(74,56,38,.85) 55%, rgba(46,34,22,.95))" }} />
              <span aria-hidden="true" className="pointer-events-none absolute -top-[19%] left-1/2 z-[38] aspect-[275/136] w-[56%] -translate-x-1/2 rounded-[50%] opacity-60 blur-2xl" style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,.55), rgba(0,0,0,0) 70%)" }} />
              <span className="absolute -top-[17%] left-1/2 z-40 aspect-[275/136] w-[47%] -translate-x-1/2 mix-blend-screen brightness-[.72] contrast-[1.08] saturate-[1.08] transition duration-500 group-hover:brightness-[1.12] group-focus-visible:brightness-[1.12] motion-safe:group-hover:animate-[lamp-flicker_.55s_ease-out_1] max-lg:brightness-[.92]" style={{ backgroundImage: "url(/media/after-hours-room.webp)", backgroundSize: "559% 531%", backgroundPosition: "48% 7.2%", WebkitMaskImage: "linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%), linear-gradient(180deg, transparent 0%, black 14%, black 86%, transparent 100%)", maskImage: "linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%), linear-gradient(180deg, transparent 0%, black 14%, black 86%, transparent 100%)", WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />
              {/* bulb glow: small, only at shade opening, ~20% */}
              <span aria-hidden="true" className="pointer-events-none absolute top-[3.5%] left-1/2 z-[39] h-[4%] w-[34%] -translate-x-1/2 rounded-[50%] opacity-25 blur-md transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-70" style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,196,120,.22), rgba(255,196,120,0) 72%)" }} />
              {/* 2700K ambient pool BEHIND the crate only: warm-white light
                  fading into the dark, never over the artwork. Hover =
                  lamp on: pool deepens slightly and the scene itself
                  brightens (brightness on sleeve/crate below). No cone,
                  no triangle, no spotlight circle, no yellow overlay. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-[-10%] top-[14%] bottom-[0%] z-0 opacity-70 blur-2xl transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-85" style={{ background: "radial-gradient(ellipse 72% 62% at 50% 56%, rgba(255,183,102,.10), rgba(255,170,88,.04) 55%, rgba(255,158,72,0) 78%)" }} />
              {/* subtle beam in the air: separate layer BEHIND records/crate,
                  from lamp opening spreading to ~120% crate width, 8-12%
                  warm amber-white, heavy blur, fades at lower end. Record
                  illumination above is untouched. */}
              <span aria-hidden="true" className="pointer-events-none absolute top-[2%] left-1/2 z-0 h-[58%] w-[120%] -translate-x-1/2 opacity-75 blur-[45px] transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-90"><span className="absolute inset-0" style={{ clipPath: "polygon(31% 0, 69% 0, 100% 100%, 0 100%)", background: "linear-gradient(180deg, rgba(255,186,105,.22), rgba(255,178,94,.13) 55%, rgba(255,168,82,0) 100%)" }} /></span>
              {/* back sleeves fanned in the box */}
              <Photo src={backs[1]?.image ?? cover} alt="" className="absolute top-[42%] left-[10%] z-0 aspect-square w-[58%] -rotate-6 object-cover brightness-[.82] contrast-[1.03] transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-x-[10%] group-hover:-rotate-[10deg] group-focus-visible:-translate-x-[10%] group-focus-visible:-rotate-[10deg] group-hover:brightness-[1.02] group-focus-visible:brightness-[1.02] max-lg:brightness-[.96]" />
              <Photo src={backs[2]?.image ?? cover} alt="" className="absolute top-[42%] right-[8%] z-0 aspect-square w-[58%] rotate-6 object-cover brightness-[.82] contrast-[1.03] transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-[10%] group-hover:rotate-[10deg] group-focus-visible:translate-x-[10%] group-focus-visible:rotate-[10deg] group-hover:brightness-[1.02] group-focus-visible:brightness-[1.02] max-lg:brightness-[.96]" />
              {/* vinyl inside the sleeve; once the sleeve lifts clear of the
                  box it slides straight out sideways, ending side by side
                  with the sleeve, same center, half-overlapping (shop style) */}
              <Disc spinning image={cover} className="absolute top-[40%] left-[21%] z-10 w-[58%] brightness-[1.0] transition delay-100 duration-700 group-hover:brightness-[1.16] group-focus-visible:brightness-[1.16] max-lg:brightness-[1.1] ease-[cubic-bezier(.18,.8,.24,1)] group-hover:translate-x-[28%] group-hover:-translate-y-[47%] group-focus-visible:translate-x-[28%] group-focus-visible:-translate-y-[47%] max-lg:translate-x-[32%] max-lg:-translate-y-[24%]" />
              {/* sleeve in the box; hover = hero tap in miniature: lifts, shifts
                  left and tilts at a mini angle (-4deg) as the vinyl comes off */}
              <Photo src={cover} alt="" className="absolute top-[38%] left-[19%] z-20 aspect-square w-[62%] -rotate-2 object-cover shadow-[5px_9px_20px_rgba(0,0,0,.6)] brightness-[1.0] contrast-[1.02] transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] origin-bottom group-hover:-translate-x-[23%] group-hover:-translate-y-[44%] group-hover:-rotate-4 group-hover:brightness-[1.22] group-hover:contrast-[1.04] group-focus-visible:-translate-x-[23%] group-focus-visible:-translate-y-[44%] group-focus-visible:-rotate-4 group-focus-visible:brightness-[1.22] group-focus-visible:contrast-[1.04] max-lg:-translate-x-[12%] max-lg:-translate-y-[22%] max-lg:-rotate-4 max-lg:brightness-[1.14]" />
              {/* top-lit falloff ON the sleeve surface (soft-light, clipped to
                  sleeve shape, moves with it): strongest at top edge under
                  lamp, fading down. Illumination on object, not air. */}
              <span aria-hidden="true" className="pointer-events-none absolute top-[38%] left-[19%] z-[21] aspect-square w-[62%] -rotate-2 opacity-55 mix-blend-soft-light transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] origin-bottom group-hover:-translate-x-[23%] group-hover:-translate-y-[44%] group-hover:-rotate-4 group-hover:opacity-100 group-focus-visible:-translate-x-[23%] group-focus-visible:-translate-y-[44%] group-focus-visible:-rotate-4 group-focus-visible:opacity-100 max-lg:-translate-x-[12%] max-lg:-translate-y-[22%] max-lg:-rotate-4 max-lg:opacity-80" style={{ background: "linear-gradient(180deg, rgba(255,240,222,1), rgba(255,240,222,.55) 42%, rgba(255,240,222,0) 78%)" }} />
              {/* real wood crate: photo texture on trapezoid front + rim */}
              <div className="absolute inset-x-[1%] bottom-[6%] z-30 h-[27%] brightness-[.98] saturate-[.98] transition duration-700 group-hover:brightness-[1.18] group-hover:saturate-[1.04] group-focus-visible:brightness-[1.18] max-lg:brightness-[1.1]" style={{ clipPath: "polygon(2.5% 0,97.5% 0,100% 100%,0 100%)", backgroundImage: `linear-gradient(180deg, rgba(255,204,140,.34), rgba(255,196,128,.10) 34%, rgba(0,0,0,.38)), url(${crate})`, backgroundSize: "100% 100%, 152% 370%", backgroundPosition: "50% 50%, 50% 94%", boxShadow: "inset 0 2px 0 rgba(255,214,158,.55), inset 0 14px 18px rgba(255,186,105,.22), inset 0 -16px 22px rgba(0,0,0,.5)" }}>
                <span className="absolute inset-x-0 top-[33%] h-px bg-black/35" /><span className="absolute inset-x-0 top-[66%] h-px bg-black/35" />
                <span className="absolute top-[16%] left-1/2 h-[13%] w-[34%] -translate-x-1/2 rounded-full bg-black/70 shadow-[inset_0_2px_5px_rgba(0,0,0,.8),0_1px_0_rgba(255,190,110,.14)]" />
                <span className="absolute inset-x-0 bottom-[13%] text-center font-mono text-[10px] tracking-[.3em] text-[#e8dcc4]/55 uppercase">{mood.genre}</span>
              </div>
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-[2%] bottom-[1%] z-0 h-[7%] rounded-[50%] opacity-50 blur-lg transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-80" style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,176,96,.18), rgba(255,164,80,0) 72%)" }} />
              <span className="pointer-events-none absolute inset-x-[10%] bottom-[2.5%] z-0 h-[5%] rounded-[50%] bg-black/70 blur-md" />
            </div>
            <div className="relative z-10 px-1 pt-1 pb-4 text-left"><p className={`${label} text-amber`}>Crate 0{index + 1} · {count} records</p><h3 className={`${heading} mt-2 text-4xl`}>{mood.name}</h3><p className="mt-2 text-sm text-muted">{mood.note}</p></div>
          </a>; })}
        </div>
      </section>
      <section id="shop" className={`${wrap} scroll-mt-18 py-10 sm:py-14`}>
        <SectionTitle number="In the shop" title="Dig through the crates" description="New arrivals, used pressings, and records we won't shut up about." />
        <p className="mt-3 font-editorial text-xl text-amber italic">In the shop now — cue one up before you take it home.</p>
        <div className="mt-7 grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
          <aside aria-label="Catalogue filters" className="lg:sticky lg:top-24 lg:self-start">
            <p className={`${label} mb-3 hidden text-amber lg:block`}>Filter the crates</p>
            <div className="grid grid-cols-2 gap-3 border-y border-line py-4 sm:grid-cols-3 lg:flex lg:flex-col lg:gap-4 lg:border-y-0 lg:py-0">
              <label className="col-span-2 flex items-center gap-2 border-b border-line px-1 sm:col-span-1 lg:col-span-auto"><Icon name="search" size={17} /><input className="min-h-11 w-full min-w-0 bg-transparent text-sm placeholder:text-muted" aria-label="Search catalogue" placeholder="Search records" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
              <label className="block"><span className={`${label} mb-1 hidden text-muted lg:block`}>Genre</span><select className="min-h-11 w-full border-0 border-b border-line bg-transparent px-1 text-sm text-paper" aria-label="Filter by genre" value={genre} onChange={(event) => setGenre(event.target.value)}><option value="">All genres</option>{genres.map((value) => <option key={value}>{value}</option>)}</select></label>
              <label className="block"><span className={`${label} mb-1 hidden text-muted lg:block`}>Artist</span><select className="min-h-11 w-full border-0 border-b border-line bg-transparent px-1 text-sm text-paper" aria-label="Filter by artist" value={artist} onChange={(event) => setArtist(event.target.value)}><option value="">All artists</option>{products.map((item) => <option key={item.id}>{item.artist}</option>)}</select></label>
              <label className="block"><span className={`${label} mb-1 hidden text-muted lg:block`}>Price</span><select className="min-h-11 w-full border-0 border-b border-line bg-transparent px-1 text-sm text-paper" aria-label="Filter by price" value={budget} onChange={(event) => setBudget(event.target.value)}><option value="">All prices</option><option value="under">Under $30</option><option value="middle">$30–$34</option><option value="above">Over $34</option></select></label>
              <label className="block"><span className={`${label} mb-1 hidden text-muted lg:block`}>Sort</span><select className="min-h-11 w-full border-0 border-b border-line bg-transparent px-1 text-sm text-paper" aria-label="Sort records" value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option><option value="artist">Artist: A–Z</option><option value="new">New arrivals</option></select></label>
              <label className="flex min-h-11 items-center gap-2 px-1 text-sm"><input type="checkbox" className="size-4 accent-amber" checked={available} onChange={(event) => setAvailable(event.target.checked)} /> In stock only</label>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="flex min-h-13 items-center justify-between gap-3"><p className={`${label} text-muted`} role="status">{filtered.length} {filtered.length === 1 ? "record" : "records"}</p>{(genre || artist || budget || available || query || sort !== "featured") && <button className="min-h-11 text-sm text-amber underline underline-offset-4" onClick={resetFilters}>Clear filters</button>}</div>
            {filtered.length ? <div className="grid grid-cols-1 gap-x-4 gap-y-12 overflow-visible min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-6">
              {filtered.map((item) => <article key={item.id} onMouseLeave={() => setSuppressed("")} className="group relative min-w-0 hover:z-30 focus-within:z-30">
                <button onClick={() => view(item)} aria-label={`View ${item.title}`} className="relative isolate block aspect-square w-full overflow-visible text-left">
                  <Disc spinning image={item.image} className={`absolute top-[6%] left-[6%] z-0 w-[88%] transition-all duration-700 ease-[cubic-bezier(.18,.8,.24,1)] ${suppressed === item.id ? "" : "group-hover:translate-x-[45%]"}`} />
                  <Photo src={item.image} alt={`${item.title} cover`} className={`relative z-10 aspect-square w-full ring-1 ring-inset ring-paper/10 object-cover transition-all duration-500 ease-[cubic-bezier(.23,1,.32,1)] ${suppressed === item.id ? "" : "group-hover:-translate-x-[10%] group-hover:-rotate-2 group-hover:brightness-[1.03] group-hover:shadow-[0_18px_34px_rgba(0,0,0,.55)]"}`} />
                  {(item.badge || !item.stock) && <span className="absolute top-2 left-2 z-20 border border-amber/70 bg-ink/85 px-2 py-1 font-mono text-xs font-semibold uppercase text-amber">{item.stock ? item.badge : "Sold out"}</span>}
                  <span className="absolute right-2 bottom-2 z-20 grid size-9 place-items-center border border-paper/45 bg-ink/90"><Icon name="diagonal" size={16} /></span>
                </button>
                <div className="relative z-30 border-b border-line bg-ink pt-3 pb-2"><p className="text-sm text-muted">{item.artist}</p><h3 className={`${heading} mt-1 text-xl sm:text-2xl leading-tight`}><button onClick={() => view(item)} className="min-h-11 text-left hover:text-amber">{item.title}</button></h3><p className="font-mono text-sm text-muted">{item.genre}</p></div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0 py-1"><div><p className="font-mono text-sm text-amber">{money(item.price)}</p><p className="text-sm text-muted">{item.stock ? "In stock" : "Unavailable"}</p></div><button onClick={() => add(item)} disabled={!item.stock || (cart[item.id] || 0) >= item.stock} className={`${iconButton} gap-1 min-[550px]:w-auto min-[550px]:px-2`} aria-label={`Add ${item.title} to cart`}><Icon name="plus" size={16} /><span className="hidden font-mono text-sm min-[550px]:inline">Add</span></button></div>
              </article>)}
            </div> : <div className="grid justify-items-center border border-line bg-panel px-5 py-12 text-center"><Icon name="disc" size={38} /><h3 className={`${heading} mt-4 text-4xl`}>Nothing in this crate.</h3><p className="mt-2 text-muted">Try another title, artist, or a different filter.</p><button onClick={resetFilters} className={`${outline} mt-4`}>Reset filters</button></div>}
          </div>
        </div>
      </section>
      <NeedleStory onCue={cue} onStop={closePlayer} />
      <section id="about" className={`${wrap} scroll-mt-18 py-10 sm:py-14`}>
        <div className="grid items-center gap-5 border-y border-line py-6 sm:grid-cols-[180px_1fr] sm:gap-8">
          <Photo src="/media/editorial-2.webp" alt="Warmly lit record shop lined with wooden shelves" className="hidden aspect-[4/3] w-full border border-line object-cover sm:block" />
          <div className="text-left"><p className={`${eyebrow} mb-2`}>About the shop</p><h2 className={`${heading} text-4xl sm:text-5xl`}>More than a record store</h2><p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">A small shop for people who still flip through crates. No algorithms, no filler—just clean pressings, loud speakers, and records worth taking home.</p></div>
        </div>
      </section>
    </main>

    <footer className={`border-t border-line bg-panel ${player ? "pb-24" : ""}`}>
      <div className={`${wrap} grid gap-8 py-12 md:grid-cols-2`}>
        <div><a href="#top" className={`${heading} inline-block text-[clamp(3rem,7vw,6.3rem)]`}>Off the Record<span className="text-amber">.</span></a><p className="mt-2 text-base text-muted">Good music. No skips.</p><nav aria-label="Footer navigation" className="mt-3 flex flex-wrap gap-x-4">{[...nav, ["About", "#about"]].map(([title, href]) => <a key={href} className="inline-flex min-h-11 items-center text-sm hover:text-amber" href={href}>{title}</a>)}<button onClick={() => setPanel("contact")} className="min-h-11 text-sm hover:text-amber">Contact</button></nav></div>
        <div className="md:justify-self-end"><h2 className={`${heading} text-4xl`}>New crates, first dibs.</h2><p className="mt-2 text-base text-muted">We send one email when fresh vinyl hits the floor.</p><form className="mt-4 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); setSubscribed(true); event.currentTarget.reset(); }}><input aria-label="Newsletter email" type="email" required placeholder="Email address" className={`${field} w-auto min-w-0 flex-1`} /><button className={primary}>Subscribe</button></form><p role="status" className="mt-2 text-sm text-muted">{subscribed ? "You’re on the list — first dibs on new arrivals." : "One note when new crates land. No noise."}</p><p className="mt-3 text-sm text-muted">Instagram / TikTok / Spotify · Links not yet available</p></div>
      </div>
      <div className={`${wrap} flex flex-wrap justify-between gap-3 border-t border-line py-5 text-sm text-muted`}><span>© Off the Record.</span><span>Stay off the record.</span></div>
    </footer>

    {player && <aside aria-label="Mini player" className="fixed inset-x-0 bottom-0 z-30 border-t border-amber/55 bg-ink motion-safe:animate-[player-in_.3s_ease-out]"><div className={`${wrap} flex min-h-17 items-center gap-3 py-2`}>
      <Photo key={player.id} src={player.image} alt="" className="size-11 object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{player.tracks[0]} · {player.artist}</p><p className="text-sm text-amber">{playing ? "Now playing" : "Paused"} · {player.genre}</p></div><button onClick={togglePlay} className={iconButton} aria-label={playing ? "Pause preview" : "Play preview"}><Icon name={playing ? "pause" : "play"} /></button><progress aria-label="Playback progress" value={progress} max={30} className="hidden w-20 accent-amber sm:block" /><label className="hidden items-center gap-1 text-muted sm:flex"><Icon name="volume" /><input type="range" min={0} max={1} step={.01} value={volume} aria-label="Preview volume" className="w-16 accent-amber" onChange={(event) => { const value = Number(event.target.value); setVolume(value); if (audio.current) audio.current.master.gain.value = value * value * .9; }} /></label><button onClick={closePlayer} className={iconButton} aria-label="Close mini player"><Icon name="close" /></button>
    </div></aside>}

    {panel && <Overlay key={panel} title={panel === "product" ? product.title : panel} onClose={() => setPanel(null)} drawer={panel === "cart"} receipt={panel === "checkout" || panel === "order"}>
      {panel === "search" && <>
        <p className={eyebrow}>The collection</p><h2 className={`${heading} mt-2 pr-12 text-5xl`}>Find a record</h2>
        <form onSubmit={applySearch} className="mt-5 flex flex-wrap gap-2"><input type="search" data-initial-focus aria-label="Search by title, artist, or genre" placeholder="Title, artist, or genre" className={`${field} min-w-[150px] flex-1`} value={draft} onChange={(event) => setDraft(event.target.value)} /><button className={primary}>Search <Icon name="right" size={15} /></button></form>
        <p className="mt-4 font-mono text-sm text-muted" role="status">{draft.trim() ? `${searchMatches.length} matching records` : "A few records to get started"}</p>
        <ul className="mt-2 divide-y divide-line">{searchMatches.slice(0, 4).map((item) => <li key={item.id}><button onClick={() => view(item)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:text-amber"><Photo src={item.image} alt="" className="size-10 object-cover" /><span className="flex-1">{item.title} <span className="block text-sm text-muted">{item.artist}</span></span><Icon name="diagonal" size={16} /></button></li>)}</ul>
      </>}
      {panel === "product" && <>
        <div className="grid gap-6 pt-10 md:grid-cols-2 md:pt-5">
          <div className="relative isolate aspect-square self-start overflow-hidden border border-line bg-ink">
            <Photo key={product.id} src={product.image} alt={`${product.title} cover`} className="relative aspect-square w-full object-cover" />
          </div>
          <div><p className={`${label} text-amber`}>{product.id} / 12″ LP</p><h2 className={`${heading} mt-3 text-[clamp(3.1rem,6vw,6rem)]`}>{product.title}</h2><p className="mt-2 text-lg text-muted">{product.artist}</p>
            <dl className="my-5 grid grid-cols-2 gap-3 border-y border-line py-4 font-mono text-sm">{[["Release year", product.year], ["Genre", product.genre], ["Format", "12″ LP / 33⅓ RPM"], ["Condition", "Near mint"], ["Catalogue", product.id], ["Availability", product.stock ? `${product.stock} in the shop` : "Sold out"]].map(([key, value]) => <div key={key}><dt className="text-muted">{key}</dt><dd className="mt-1">{value}</dd></div>)}</dl>
            <p className="font-mono text-2xl text-amber">{money(product.price)}</p>
            <div className="mt-4 flex flex-wrap gap-3"><label className="flex items-center gap-2 text-sm">Qty <input type="number" className={`${field} w-17`} min={1} max={Math.max(1, product.stock - (cart[product.id] || 0))} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(Number(event.target.value) || 1, Math.max(1, product.stock - (cart[product.id] || 0)))))} /></label><button className={primary} disabled={!product.stock || (cart[product.id] || 0) + quantity > product.stock} onClick={() => add(product, quantity)}>{!product.stock ? "Sold out" : "Add to cart"} <Icon name="bag" size={17} /></button><button className={outline} onClick={() => setPanel("cart")}>View bag ({count})</button></div>
            <p role="status" className="mt-2 text-sm text-amber">{notice}</p>
          </div>
        </div>
        <div className="mt-8 grid gap-6 border-t border-line pt-5 sm:grid-cols-2"><div><h3 className={`${heading} text-3xl`}>Side A / Track list</h3><ol className="mt-2 divide-y divide-line font-mono text-sm">{product.tracks.map((track, index) => <li key={track} className="py-2">0{index + 1} / {track}</li>)}</ol><button onClick={() => cue(product)} className={`${outline} mt-3`}><Icon name="play" size={15} /> Cue it up</button><p className="mt-2 text-sm text-muted">Thirty seconds from the listening room, crackle and all.</p></div><div><h3 className={`${heading} text-3xl`}>On this record</h3><p className="mt-2 text-base text-muted">{product.note}</p><h3 className={`${heading} mt-5 text-3xl`}>Related records</h3>{products.filter((item) => item.id !== product.id && item.genre === product.genre).concat(products.filter((item) => item.id !== product.id && item.genre !== product.genre)).slice(0, 2).map((item) => <button key={item.id} onClick={() => view(item)} className="flex min-h-11 items-center gap-2 text-left text-sm text-amber">{item.title} <Icon name="diagonal" size={14} /></button>)}</div></div>
      </>}
      {panel === "cart" && <>
        <p className={`${label} text-amber`}>Off the Record / {count} {count === 1 ? "record" : "records"}</p><h2 className={`${heading} mt-3 text-6xl`}>Your bag</h2>
        {!count ? <div className="mt-8 border-y border-line py-10"><Icon name="disc" size={42} /><p className="mt-4 text-lg">Your bag is empty.</p><p className="mt-2 text-sm text-muted">There’s always another record to discover.</p><a href="#shop" onClick={() => setPanel(null)} className={`${primary} mt-5`}>Continue digging <Icon name="right" size={16} /></a></div> : <>
          <ul className="my-6 divide-y divide-line border-y border-line">{lines.map(({ product: item, quantity: qty }) => <li key={item.id} className="grid grid-cols-[55px_1fr_auto] gap-3 py-4"><Photo src={item.image} alt="" className="size-[55px] object-cover" /><div><p className="font-semibold">{item.title}</p><p className="text-sm text-muted">{item.artist}</p><p className="mt-1 font-mono text-sm text-muted">{money(item.price)} each</p><div className="mt-2 flex flex-wrap items-center gap-2"><button className={iconButton} onClick={() => adjust(item, -1)} aria-label={`Decrease ${item.title} quantity`}><Icon name="minus" size={15} /></button><span className="font-mono text-sm">{qty}</span><button className={iconButton} disabled={qty >= item.stock} onClick={() => adjust(item, 1)} aria-label={`Increase ${item.title} quantity`}><Icon name="plus" size={15} /></button><button className="min-h-11 text-sm text-muted underline hover:text-amber" onClick={() => setCart((prev) => ({ ...prev, [item.id]: 0 }))}>Remove</button></div></div><p className="font-mono text-sm text-amber">{money(item.price * qty)}</p></li>)}</ul>
          {totals({ subtotal, shipping, tax, total })}<p className="mt-3 text-sm text-muted">Shipping is $0.00.</p><button onClick={() => { setDelivery("standard"); setPanel("checkout"); }} className={`${primary} mt-5 w-full`}>Checkout <Icon name="right" size={17} /></button><button onClick={() => setPanel(null)} className={`${outline} mt-2 w-full`}>Continue digging</button>
        </>}
      </>}
      {(panel === "checkout" || panel === "order") && <div className="font-mono">
        <p className="font-editorial text-lg italic">Off the Record.</p><h2 className={`${heading} mt-3 pr-10 text-5xl`}>{panel === "order" ? "Pulled from the crate." : "Thanks for digging."}</h2><p className="mt-3 border-b border-dashed border-[#715d49] pb-4 text-sm">{panel === "order" ? `Thanks for shopping OFF THE RECORD. Order ${order?.id ?? ""} — keep this receipt.` : "Receipt paper, real records. Fill it in and we’ll pull your stack from the crates."}</p>
        {panel === "checkout" && <form onSubmit={placeOrder} className="mt-4 grid gap-4 text-sm">
          <fieldset className="grid gap-2"><legend className="mb-2 font-bold">Contact</legend><label>Email<input required type="email" placeholder="you@example.com" className="mt-1 min-h-11 w-full border border-[#715d49] bg-[#fff7e8] px-3" /></label></fieldset>
          <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 font-bold">Shipping</legend><label>Name<input required placeholder="Your name" className="mt-1 min-h-11 w-full border border-[#715d49] bg-[#fff7e8] px-3" /></label><label>Postal code<input required placeholder="10001" className="mt-1 min-h-11 w-full border border-[#715d49] bg-[#fff7e8] px-3" /></label><label className="sm:col-span-2">Street address<input required placeholder="33 Record Row" className="mt-1 min-h-11 w-full border border-[#715d49] bg-[#fff7e8] px-3" /></label></fieldset>
          <label className="font-bold">Delivery<select className="mt-1 min-h-11 w-full border border-[#715d49] bg-[#fff7e8] px-3 font-normal normal-case" value={delivery} onChange={(event) => setDelivery(event.target.value)}><option value="standard">Standard shipping · $0.00</option><option value="pickup">In-store pickup · $0.00</option></select></label>
          <div className="border-t border-dashed border-[#715d49] pt-3"><h3 className="font-bold">Order summary</h3><ul className="my-3 space-y-2">{lines.map(({ product: item, quantity: qty }) => <li key={item.id} className="flex justify-between gap-2"><span>{qty} × {item.title}<br /><span>{item.id}</span></span><span>{money(item.price * qty)}</span></li>)}</ul>{totals({ subtotal, shipping, tax, total })}</div>
          <button disabled={!count} className={`${primary} !border-ink !bg-ink !text-paper hover:!bg-[#322417]`}>Place order <Icon name="right" size={16} /></button>
          <button type="button" className="min-h-11 underline" onClick={() => setPanel("cart")}>Back to bag</button>
        </form>}
        {panel === "order" && order && <><h3 className="mt-4 font-bold uppercase">Order summary</h3><ul className="my-4 space-y-2 text-sm">{order.lines.map(({ product: item, quantity: qty }) => <li key={item.id} className="flex justify-between gap-2"><span>{qty} × {item.title} / {item.id}</span><span>{money(item.price * qty)}</span></li>)}</ul>{totals(order)}<p className="mt-4 text-sm">Your records are being pulled from the crates.</p><a href="#shop" onClick={() => setPanel(null)} className={`${primary} mt-5 !border-ink !bg-ink !text-paper`}>Back to shop <Icon name="right" size={16} /></a></>}
      </div>}
      {panel === "contact" && <><p className={eyebrow}>Off the Record</p><h2 className={`${heading} mt-3 text-5xl`}>Contact</h2><p className="mt-4 max-w-prose text-base text-muted">Questions about a record? Ask at the counter — new crates land every week, and the listening room is always open.</p></>}
    </Overlay>}

    <div className={`pointer-events-none fixed right-4 z-40 max-w-[calc(100%-2rem)] ${player ? "bottom-22" : "bottom-4"}`} role="status">{notice && !panel && <span className="flex items-center gap-2 border border-amber bg-ink px-4 py-3 text-sm text-paper"><Icon name="check" size={16} />{notice}</span>}</div>
    {loader && <div className="fixed inset-0 z-[90] grid place-items-center bg-ink animate-[intro_1.55s_ease-in_both]" aria-label="Needle-drop introduction">
      <div className="relative grid justify-items-center gap-3"><div className="relative aspect-square w-40 sm:w-48"><Disc className="absolute inset-0" image={products[0].image} spinning /><span className="absolute -top-2 right-1 h-24 w-1 origin-top rounded bg-[#a99b87] animate-[needle_1.1s_ease-in-out_both]" /></div><p className={`${heading} mt-2 text-5xl`}>Off the Record</p><p className={eyebrow}>Drop the needle.</p><span className="mt-1 h-px w-20 origin-left bg-amber animate-[loader-bar_1.3s_linear_both]" /></div>
    </div>}
  </>;
}

import { useEffect, useState } from "react";
import { Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";

const prefersReduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export const ScripturePanel = ({ dark = false }) => {
  const [verses, setVerses] = useState([]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(prefersReduced());

  useEffect(() => {
    api.get("/public/scripture").then((r) => setVerses(r.data)).catch(() => setVerses([]));
  }, []);

  useEffect(() => {
    if (paused || verses.length < 2) {
      return undefined;
    }
    const t = setInterval(() => setI((n) => (n + 1) % verses.length), 9000);
    return () => clearInterval(t);
  }, [paused, verses.length]);

  if (!verses.length) return null;
  const v = verses[i % verses.length];
  const go = (d) => setI((n) => (n + d + verses.length) % verses.length);
  const btn = `rounded-full border p-2 transition-colors ${dark ? "border-paper/30 text-paper hover:bg-paper/10" : "border-line hover:bg-paper-deep"}`;

  return (
    <figure className={`rounded-xl p-7 sm:p-9 ${dark ? "bg-ink/70 text-paper backdrop-blur-xl" : "border border-line bg-white/60"}`} data-testid="scripture-panel" aria-roledescription="carousel" aria-label="Scripture">
      <div aria-live={paused ? "polite" : "off"} key={v.id} className="verse-in min-h-[150px]">
        <blockquote className="font-serif text-xl leading-relaxed sm:text-2xl" data-testid="scripture-text">“{v.text}”</blockquote>
        <figcaption className="mt-4 text-sm">
          <span className="font-semibold" data-testid="scripture-reference">{v.reference}</span>
          <span className={dark ? "text-paper/70" : "text-slate-muted"}> · {v.adapted ? v.adaptation_note : "King James Version"}</span>
        </figcaption>
      </div>
      <div className="mt-6 flex items-center gap-2">
        <button className={btn} onClick={() => go(-1)} aria-label="Previous verse" data-testid="scripture-prev-button"><ChevronLeft className="h-4 w-4" /></button>
        <button className={btn} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play rotation" : "Pause rotation"} data-testid="scripture-pause-button">
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        <button className={btn} onClick={() => go(1)} aria-label="Next verse" data-testid="scripture-next-button"><ChevronRight className="h-4 w-4" /></button>
        <span className={`ml-2 text-xs ${dark ? "text-paper/60" : "text-slate-muted"}`}>{(i % verses.length) + 1} / {verses.length}</span>
      </div>
      <div className={`mt-5 border-t pt-4 ${dark ? "border-paper/15" : "border-line"}`} data-testid="scripture-support-note">
        <p className={`font-serif text-base font-semibold italic ${dark ? "text-[#e9b6a5]" : "text-clay"}`}>Stop and Pray, calling on JESUS CHRIST.</p>
        <p className={`mt-1.5 text-xs leading-relaxed ${dark ? "text-paper/70" : "text-slate-muted"}`}>
          The Word of GOD is our help and our required support. When the Lord leads you to go further for emergency, medical, safeguarding or legal help, please do so without delay.
        </p>
      </div>
    </figure>
  );
};

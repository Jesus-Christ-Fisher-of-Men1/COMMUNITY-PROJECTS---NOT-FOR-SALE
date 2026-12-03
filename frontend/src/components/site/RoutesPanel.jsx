import { useEffect, useState } from "react";
import { Phone, ExternalLink, Siren, ShieldAlert, Building2, MessageSquareWarning, Landmark } from "lucide-react";
import { api } from "@/lib/api";

const DCF_URL = "https://www.myflfamilies.com/services/abuse/abuse-hotline/how-report-abuse";
const CS_URL = "https://www.southwestfloridacrimestoppers.com";
const FBI_URL = "https://tips.fbi.gov/";

export const useJurisdiction = () => {
  const [j, setJ] = useState(() => localStorage.getItem("jurisdiction") || "FL");
  const update = (v) => { localStorage.setItem("jurisdiction", v); setJ(v); };
  return [j, update];
};

const Tel = ({ number, label, testid, primary }) => (
  <a href={`tel:${number.replace(/\D/g, "")}`} data-testid={testid}
    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${primary ? "bg-clay text-white hover:bg-clay-dark" : "bg-ink text-paper hover:bg-ink-soft"}`}>
    <Phone className="h-4 w-4" aria-hidden="true" /> {label || number}
  </a>
);

const Ext = ({ href, label, testid }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" data-testid={testid}
    className="inline-flex items-center gap-1.5 rounded-full border border-ink/30 px-4 py-2 text-sm font-semibold hover:bg-paper-deep">
    <ExternalLink className="h-4 w-4" aria-hidden="true" /> {label}
  </a>
);

const Route = ({ icon: Icon, title, children, actions, testid, urgent }) => (
  <li className={`rounded-xl border p-5 ${urgent ? "border-clay bg-clay-light/60" : "border-line bg-white/60"}`} data-testid={testid}>
    <div className="flex items-start gap-3">
      <Icon className={`mt-1 h-5 w-5 shrink-0 ${urgent ? "text-clay" : "text-ink/70"}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-sans text-base font-semibold">{title}</p>
        <div className="mt-1 text-[15px] leading-relaxed text-ink/85">{children}</div>
        <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
      </div>
    </div>
  </li>
);

const LocalCrime = () => {
  const [entries, setEntries] = useState([]);
  const [county, setCounty] = useState("");
  const [kind, setKind] = useState("sheriff");
  useEffect(() => {
    api.get("/public/directory").then((r) => setEntries(r.data)).catch(() => setEntries([]));
  }, []);
  const counties = [...new Set(entries.map((e) => e.county))];
  const shown = entries.filter((e) => e.county === county && e.kind === kind);
  return (
    <div className="space-y-3">
      <p>Choose the city police or county sheriff serving the place where it happened.</p>
      {counties.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <select aria-label="County" className="field-input !w-auto !py-2 text-sm" value={county} onChange={(e) => setCounty(e.target.value)} data-testid="route-local-county-select">
            <option value="">Choose county</option>
            {counties.map((c) => <option key={c} value={c}>{c} County</option>)}
          </select>
          <select aria-label="Agency type" className="field-input !w-auto !py-2 text-sm" value={kind} onChange={(e) => setKind(e.target.value)} data-testid="route-local-kind-select">
            <option value="sheriff">County sheriff</option>
            <option value="police">City police</option>
          </select>
        </div>
      ) : (
        <p className="text-sm text-slate-muted" data-testid="route-local-pending">Verified local non-emergency numbers are being confirmed.</p>
      )}
      {county && (
        <ul className="space-y-2" data-testid="route-local-results">
          {shown.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-paper px-3 py-2">
              <span className="text-sm"><strong>{e.name}</strong>{e.area && <span className="block text-slate-muted">{e.area} · non-emergency</span>}</span>
              <Tel number={e.phone} testid={`route-local-call-${e.id}`} />
            </li>
          ))}
          {!shown.length && <li className="text-sm text-slate-muted">No verified {kind === "police" ? "city police" : "sheriff"} listing for this county yet. Try the sheriff's office.</li>}
        </ul>
      )}
      <p className="text-sm text-slate-muted" data-testid="route-local-unsure">Not sure which agency covers the place? Call the sheriff's office for that county. They can direct you. If it is urgent, call 911.</p>
    </div>
  );
};

const FloridaRoutes = () => (
  <ul className="grid gap-4 lg:grid-cols-2">
    <Route icon={Siren} urgent title="Immediate danger: call 911" testid="route-911"
      actions={<><Tel number="911" label="Call 911" primary testid="route-911-call" /><Tel number="18009622873" label="Then call 1-800-962-2873" testid="route-911-dcf-call" /></>}>
      For a child or vulnerable adult in immediate danger in Florida, call 911 first, then the Florida Abuse Hotline at 1-800-962-2873.
    </Route>
    <Route icon={ShieldAlert} title="Florida child or vulnerable-adult protection" testid="route-dcf"
      actions={<><Tel number="18009622873" label="Call 1-800-962-2873" primary testid="route-dcf-call" /><Ext href={DCF_URL} label="DCF reporting instructions" testid="route-dcf-link" /></>}>
      The Florida Abuse Hotline (DCF) is open 24/7, and it takes calls even when you only have some of the details. TTY: 711.
    </Route>
    <Route icon={Building2} title="Local crime (Southwest Florida)" testid="route-local"><LocalCrime /></Route>
    <Route icon={MessageSquareWarning} title="Anonymous Southwest Florida crime tip" testid="route-crimestoppers"
      actions={<><Ext href={CS_URL} label="Open Crime Stoppers" testid="route-crimestoppers-link" /><Tel number="18007808477" label="1-800-780-8477" testid="route-crimestoppers-call" /></>}>
      Go straight to the official Southwest Florida Crime Stoppers service. It is an independent service run separately from this program.
    </Route>
    <Route icon={Landmark} title="Suspected federal crime" testid="route-fbi" actions={<Ext href={FBI_URL} label="tips.fbi.gov" testid="route-fbi-link" />}>
      Submit a tip directly to the FBI. If a child or vulnerable adult is at risk, also use the Florida Abuse Hotline above.
    </Route>
  </ul>
);

const OtherRoutes = () => (
  <ul className="grid gap-4 lg:grid-cols-2">
    <Route icon={Siren} urgent title="Immediate danger: call 911" testid="route-911" actions={<Tel number="911" label="Call 911" primary testid="route-911-call" />}>
      If anyone is in danger right now, call 911 first.
    </Route>
    <Route icon={ShieldAlert} title="Child abuse or neglect" testid="route-childhelp" actions={<Tel number="18004224453" label="Childhelp 1-800-422-4453" primary testid="route-childhelp-call" />}>
      Childhelp can connect you to the child-protection agency in your state.
    </Route>
    <Route icon={Building2} title="Local crime" testid="route-local-other">Call the non-emergency number of the police or sheriff serving the place where it happened.</Route>
    <Route icon={Landmark} title="Suspected federal crime" testid="route-fbi" actions={<Ext href={FBI_URL} label="tips.fbi.gov" testid="route-fbi-link" />}>Submit a tip directly to the FBI.</Route>
  </ul>
);

export const FloridaIncompleteHelp = () => (
  <details className="rounded-xl border border-line bg-white/60 p-5" data-testid="florida-incomplete-help">
    <summary className="cursor-pointer font-sans text-base font-semibold">Can I speak up if I have incomplete information?</summary>
    <p className="mt-3 text-[15px] leading-relaxed">
      Yes. Share honestly how you learned about the concern. You can contact the Florida Abuse Hotline even if you have only some of the details.
      Florida law protects people from civil or criminal liability arising from good-faith reports of child abuse, abandonment, or neglect to DCF or law
      enforcement. Florida also provides protections for reporting suspected abuse, neglect, or exploitation of a vulnerable adult under its
      adult-protection law. The scope depends on the law and where the report is made. Entering information on this independent website does not
      itself guarantee legal protection.
    </p>
  </details>
);

export const RoutesPanel = ({ jurisdiction, setJurisdiction }) => {
  const [own, setOwn] = useJurisdiction();
  const j = jurisdiction ?? own;
  const setJ = setJurisdiction ?? setOwn;
  return (
    <section aria-labelledby="routes-title" className="space-y-5" data-testid="routes-panel">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Reporting routes · no form or account needed</p>
          <h2 id="routes-title" className="mt-2 text-3xl font-semibold">Contact the proper authority directly</h2>
        </div>
        <div className="flex rounded-full border border-line bg-white/60 p-1 text-sm" role="group" aria-label="Where did this happen?">
          {[["FL", "In Florida"], ["OTHER", "Somewhere else"]].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={j === v} onClick={() => setJ(v)} data-testid={`jurisdiction-${v.toLowerCase()}`}
              className={`rounded-full px-4 py-1.5 font-medium transition-colors ${j === v ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"}`}>{l}</button>
          ))}
        </div>
      </div>
      {j === "FL" ? <FloridaRoutes /> : <OtherRoutes />}
      {j === "FL" && <FloridaIncompleteHelp />}
    </section>
  );
};

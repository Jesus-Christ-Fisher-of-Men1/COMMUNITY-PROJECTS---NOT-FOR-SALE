import { Link } from "react-router-dom";
import { Callout } from "@/components/site/Layout";

export const EmergencyNotice = ({ testid = "emergency-notice" }) => (
  <Callout tone="clay" testid={testid} title="If someone is in immediate danger, call 911 now.">
    <p>
      This website does not send police, ambulance or any responder, and it does not give legal advice or promise a
      response time. If you suspect child abuse, you can also call the Childhelp National Child Abuse Hotline at{" "}
      <a href="tel:18004224453" className="font-semibold underline">1-800-422-4453</a> or your state's child-protection agency. Suspected
      crimes can be reported directly to local law enforcement.
    </p>
    <p className="mt-2">
      On a shared device? Use <strong>Quick exit</strong> at the top of the page, and see{" "}
      <Link to="/emergency#leave-safely" className="underline" data-testid={`${testid}-leave-safely-link`}>how to leave safely</Link>.
    </p>
  </Callout>
);

export const TruthReminder = () => (
  <p className="rounded-md bg-sage-light px-4 py-3 font-serif text-[17px] italic text-ink" data-testid="truth-reminder">
    “If you are not sure, say so. Do not add what you do not know.”
  </p>
);

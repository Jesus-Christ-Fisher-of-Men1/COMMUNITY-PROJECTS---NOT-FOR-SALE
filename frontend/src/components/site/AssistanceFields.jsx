import { Field } from "@/components/site/Layout";
import { CheckRow } from "@/components/site/Choice";

export const EMPTY_ASSISTANCE = { filed_with_assistance: false, helper_name: "", helper_relationship: "", person_consented: false, scope: "" };

export const AssistanceFields = ({ value, onChange }) => {
  const set = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5">
      <CheckRow id="assist-toggle" checked={value.filed_with_assistance} onChange={set("filed_with_assistance")} testid="assistance-toggle">
        I am helping someone file this because they cannot use a computer on their own (disability or access needs).
      </CheckRow>
      {value.filed_with_assistance && (
        <div className="space-y-5 rounded-lg border border-line bg-white/50 p-5" data-testid="assistance-fields">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your name (helper)" htmlFor="helper-name">
              <input id="helper-name" className="field-input" value={value.helper_name} onChange={(e) => set("helper_name")(e.target.value)} data-testid="assistance-helper-name-input" />
            </Field>
            <Field label="Your relationship to the person" htmlFor="helper-rel">
              <input id="helper-rel" className="field-input" placeholder="e.g. caregiver, interpreter, family member" value={value.helper_relationship} onChange={(e) => set("helper_relationship")(e.target.value)} data-testid="assistance-helper-relationship-input" />
            </Field>
          </div>
          <Field label="What you are authorized to do for them" htmlFor="helper-scope" optional>
            <input id="helper-scope" className="field-input" placeholder="e.g. type their words exactly as spoken" value={value.scope} onChange={(e) => set("scope")(e.target.value)} data-testid="assistance-scope-input" />
          </Field>
          <CheckRow id="assist-consent" checked={value.person_consented} onChange={set("person_consented")} testid="assistance-consent-checkbox">
            The person agreed to this being filed and to my help. (Leave unticked if they could not give consent. A reviewer will follow up carefully.)
          </CheckRow>
          <p className="text-sm text-slate-muted">This will be recorded as “filed with assistance”.</p>
        </div>
      )}
    </div>
  );
};

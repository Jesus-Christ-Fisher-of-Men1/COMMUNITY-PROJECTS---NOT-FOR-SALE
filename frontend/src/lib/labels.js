export const ORG_NAME = "JESUS CHRIST FISHER OF MEN";

export const CATEGORIES = [
  { value: "suspected_crime", label: "Suspected crime" },
  { value: "abuse_or_neglect", label: "Abuse or neglect" },
  { value: "unwanted_touching", label: "Unwanted touching" },
  { value: "persistent_advances", label: "Persistent sexual advances or contact" },
  { value: "inappropriate_messages", label: "Inappropriate letters or messages" },
  { value: "possible_incest", label: "Possible incest" },
  { value: "boundary_violation", label: "School or workplace boundary violation" },
  { value: "trusted_adult_misconduct", label: "Misconduct by clergy or another trusted adult" },
  { value: "other_safety", label: "Other serious safety concern" },
  { value: "unsure", label: "Not sure / other" },
];

export const SOURCE_LABELS = [
  { value: "observed", label: "I saw or heard it myself", hint: "Observed" },
  { value: "disclosed_to_me", label: "Someone told me it happened to them", hint: "Disclosed to me" },
  { value: "heard_from_another", label: "I heard about it from another person", hint: "Second-hand" },
  { value: "personally_experienced", label: "It happened to me", hint: "Personally experienced" },
];

export const YNU = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "I don't know" },
];

export const STATUS_LABELS = {
  received: "Received",
  in_review: "In review",
  escalated: "Escalated",
  referred: "Referred",
  closed: "Closed",
};

export const URGENCY_LABELS = { urgent: "Urgent", priority: "Priority", standard: "Standard" };

export const ROLE_LABELS = {
  admin: "Administrator",
  safeguarding_lead: "Safeguarding lead",
  reviewer: "Intake reviewer",
  prayer_moderator: "Prayer moderator",
};

export const FLAG_LABELS = {
  possible_duplicate: "Possible duplicate",
  minor_involved: "Minor involved",
  immediate_danger_reported: "Immediate danger reported",
  filed_with_assistance: "Filed with assistance",
  others_at_risk_reported: "Others may be at risk",
};

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label || value;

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

export const OBSERVATION_METHODS = [
  { value: "natural_sight", label: "With my natural eyes (natural sight)" },
  { value: "spiritual_sight", label: "With spiritual sight: I have a spiritual eye and saw something spiritual" },
  { value: "angel_of_god", label: "While operating as an angel of GOD" },
  { value: "present_in_person", label: "I was physically present" },
  { value: "from_a_distance", label: "I was away from them, but I still saw or witnessed it" },
  { value: "felt_in_body", label: "I felt something in my body" },
  { value: "smelled", label: "I smelled something" },
  { value: "heard", label: "I heard something" },
  { value: "other_way", label: "Another way (describe below)" },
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
  incomplete_submission: "Some fields left blank",
  spiritual_or_sensory_witness: "Spiritual / sensory witness",
};

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label || (value === "not_given" ? "Not given" : value);

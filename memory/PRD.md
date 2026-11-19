# PRD — Community Concerns & Support (JESUS CHRIST FISHER OF MEN)

## Original problem statement
The user supplied an HTML implementation brief, "Community Reporting Platform — Implementation Brief" (Common Ground / Project Notes): "A safer way to receive concerns, seek help, and respond responsibly." It has 19 sections: purpose and scope; user roles; navigation and pages (Home, Submit a Report, Confessions, Resources, Prayer Requests, About, Accessibility Help, Emergency Help, discreet Status Tracking, Agency Portal, Reviewer/Admin Dashboard); report types; reporting workflow; confession workflow; identity/PIN/auth/accessibility; anonymous reporting; review and false-report safeguards; privacy and security; school/family/community/clergy scenarios; prayer and support; KJV scripture display (GOD and divine-pronoun capitalization, "HOLY SPIRIT" in place of "Holy Ghost", adaptations labeled, pause controls); emergency and legal notices; administration and audit logs; data model; implementation logic; MVP recommendation; open decisions.

User choices: all extras (private prayer requests, status check with a secret code, confession path, rotating scripture panel); staff email and password login (public side needs no login); evidence attachments with type and size limits; jurisdiction USA; organization "JESUS CHRIST FISHER OF MEN"; admin owner f.b.fisher73@gmail.com.

## Architecture
- FastAPI (server.py, core.py, routes_auth.py, routes_public.py, routes_staff.py) + MongoDB + React (CRA, Tailwind, shadcn).
- Fernet field encryption for narratives, contacts, confessions, notes and prayer text. Contacts are kept in a separate collection.
- Emergent object storage for evidence: private, served through the backend only, with a sha256 digest and custody log.
- JWT httpOnly cookies (15 min access, 8 h refresh) with token_version revocation, plus brute-force lockout.
- Hash-chained audit_events (tamper-evident) with a verify endpoint.
- Per-IP (hashed) rate limits on public endpoints.

## Roles
admin; safeguarding_lead (reports, confessions and independent-handling cases); reviewer (reports only); prayer_moderator (prayer queue only).

## Implemented (2026-11-19)
- Public: safety bar with 911 and Quick exit (button, or press Escape twice); Home; Report wizard (category, source labels, "I don't know" options, safety questions with 911 alert, evidence upload of JPG/PNG/WEBP/PDF/TXT up to 10 MB each and max 5 per case with magic-byte check, anonymous or safe contact, assisted filing); Confessions (separate path, no-promise notice, two acknowledgements); receipt with case ID and high-entropy access code; Status page (limited status) with append-only supplements; private Prayer form; Resources; Emergency (US national contacts, how to leave safely); About; Accessibility; rotating scripture panel (pause, prev/next, reduced motion, adaptation label).
- Staff: login; case queue with stats and filters; case detail (read-only original, contact, evidence download with integrity check, notes, referrals, history); triage updates with a required, audited reason; safeguarding escalation; independent handling; conflict recusal; prayer moderation; audit log and chain verify; team and role management; scripture list with adaptation helper; change password.
- Auto-flags: possible duplicate, minor involved, immediate danger, filed with assistance. These are prompts only.

## Backlog
- P0 (before launch): legal and safeguarding sign-off; MFA for privileged roles; malware scanning of uploads (currently only type, size and signature checks); retention and deletion schedules; verified local contacts; non-digital assistance contact (placeholder).
- P1: agency portal with restricted, approved-case access; identity verification for confessions; translations; data-subject requests; export with audit.
- P2: public display of approved prayer requests; periodic permission review reminders; WCAG audit.

## Placeholders
- Accessibility page: assistance phone line and mailing address, "[to be added once approved]".

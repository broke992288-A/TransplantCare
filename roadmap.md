## Selected monitoring findings
- [x] Login visual redesign: official transparent watermark, unchanged organ icon, translucent card, mobile/desktop checks; no auth or backend changes.
- [ ] Agent integrations: OAuth server, consent/login return handling, own-role remote tool, visible-patient browser tools, tests and manifest; publishing required.
- [x] Localize historical alert reference, threshold, and mixed medication templates on read; stored data and clinician detail preserved. Translation tests 18/18; authenticated UZ/RU/EN alert views checked, no publishing.
- [x] Complete UZ/RU/EN presentation audit: fixed UI, machine clinical alerts, priority reasons, medication history, and authenticated browser checks (UZ/RU/EN, mobile alerts, RU/EN PDF downloads); no live data changes or publishing. Translation-focused tests 49/49; full suite 181/183 (two existing autoNotify source-regex failures).
- [ ] Historical pending-verification queue: confirmed; awaiting approval of safe review workflow (no inferred verification)
- [x] Normalization-before-validation finding is stale; current 90 µmol/L -> 1.02 mg/dL flow passes regression tests
- [x] Password-only reset no longer confirms email; explicit confirmation preserved; handler tests passed and function deployed
- [x] Realtime alert events refresh header unread count; callback regression passed
- [ ] Unsupported lab units: confirmed; awaiting approval of unit-selection and optional-field correction workflow
- [ ] Failed reminder claims: confirmed; awaiting approval of atomic retry-safe delivery workflow

- [x] Doctor dashboard: pending-verification list grouped per patient, collapsed by default (temporary measure; doctor expands a patient's rows; severity/actions unchanged)

- [x] Patient portal: translations, patient-safe alerts, collapsed alert list, unified high-risk display, and debug-control removal

- [x] Email infra for notify.transplantcare.uz: scaffolded auth email templates, styled with TransplantCare branding (Uzbek copy, medical cyan), deployed auth-email-hook

## Production-grade stability sprint

- [x] P0 AddLabDialog cursor/focus bug — LabField extracted to its own memoized module
- [x] P0 Unit normalization order — normalize (explicit source unit) → hard validation → save
- [x] P0 auto-notify 503 — AUTO_NOTIFY_SECRET configured, health check, idempotency log, bounded retry
- [x] P0 Doctor dashboard latest lab — DISTINCT ON RPC `get_latest_labs_for_patients`
- [x] P1 DB indexes (labs, meds, events, roles, patients, alerts, snapshots, schedules)
- [x] P1 Polling reduced (alerts 30s→5m, overdue labs 1m→5m, background polling off)
- [x] P1 PWA precache trimmed (heavy PDF/chart chunks moved to runtime CacheFirst)

### Open (not yet done)
- [ ] Offline last-known-safe read cache + stale/offline badge on patient data
- [ ] Local draft/queue for lab submission on unstable networks
- [ ] Pagination/infinite loading for large patient and lab lists
- [ ] AbortController-based cancellation for stale list/search requests
- [x] Unify dual risk engines (TypeScript v4/v5 vs SQL v5.1) — UI/DB score divergence risk
- [x] recalculate-risk edge function: add patient-ownership check at the edge layer
- [x] Remove remaining `any` casts in supabase/functions/recalculate-risk (pre-existing lint errors)
- [ ] clinical_thresholds seed file for reproducibility (production config not version controlled)

- [x] Admin password reset action on /admin/users (admin-set-user password branch, self-change blocked)
- [ ] Answer: sandbox_exec_uszimflqyqmhlxbizcre role privileges (user question, read-only)
- [x] Deliver patient insert_lab_and_recalculate exposure answer + await (a)/(b) choice

- [x] coalesce_recent_lab_values access check; trigger fn EXECUTE revoked; log_audit_event anon revoked
- [x] Doctor "confirm risk assessment" button (verify_risk_snapshot)

## Infrastructure & compliance audit (uploaded brief, read-only)
- [x] Full audit report delivered: TransplantCare-infratuzilma-auditi-2026-10-30.md (no code changes)

## Push bildirishnoma tekshiruvi (2026-12-08)
- [x] Notification copy now localized UZ/RU/EN from a kind token; no clinical values on the lock screen
- [x] Notification click now opens the intended app page (data.url), guarded to same-origin paths
- [x] Real send verified: 2 delivered / 1 expired (410) auto-cleaned; tests 205/205, lint, typecheck, build OK; send-push + auto-notify deployed
- [ ] Firefox/Safari real subscriptions still untested (only Chrome present); needs user to enable notifications there

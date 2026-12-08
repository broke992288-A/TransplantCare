import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The service worker copy table is a plain script that assigns onto `self`.
// Load it with a stubbed scope so the resolver can be exercised directly.
const source = readFileSync(resolve(process.cwd(), "public/push-texts.js"), "utf8");

type PushText = { title: string; body: string; lang: string; kind: string };
type Scope = {
  PUSH_TEXTS: Record<string, Record<string, { title: string; body: string }>>;
  pickPushLang: (explicitLang: unknown) => string;
  resolvePushText: (kind: unknown, explicitLang?: unknown) => PushText;
  navigator?: { language?: string };
};

function loadScope(browserLanguage?: string): Scope {
  const scope: Scope = {
    PUSH_TEXTS: {},
    pickPushLang: () => "en",
    resolvePushText: () => ({ title: "", body: "", lang: "en", kind: "default" }),
  };
  if (browserLanguage) scope.navigator = { language: browserLanguage };
  new Function("self", source)(scope);
  return scope;
}

const KINDS = ["med_reminder", "lab_reminder", "critical_alert", "doctor_note", "test", "default"];
const LANGS = ["uz", "ru", "en"];

describe("push notification copy (service worker)", () => {
  it("has localized copy for every kind in all three languages", () => {
    const scope = loadScope();
    for (const lang of LANGS) {
      for (const kind of KINDS) {
        const entry = scope.PUSH_TEXTS[lang][kind];
        expect(entry, `${lang}/${kind}`).toBeDefined();
        expect(entry.title.trim().length).toBeGreaterThan(0);
        expect(entry.body.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("resolves the requested language and kind", () => {
    const scope = loadScope();
    const uz = scope.resolvePushText("med_reminder", "uz");
    expect(uz.lang).toBe("uz");
    expect(uz.kind).toBe("med_reminder");
    expect(uz.title).toBe("Dori vaqti");

    const ru = scope.resolvePushText("lab_reminder", "ru");
    expect(ru.lang).toBe("ru");
    expect(ru.title).toBe("Время анализа");

    const en = scope.resolvePushText("doctor_note", "en-GB");
    expect(en.lang).toBe("en");
    expect(en.title).toBe("Doctor message");
  });

  it("falls back to generic copy for an unknown or missing kind", () => {
    const scope = loadScope();
    const unknown = scope.resolvePushText("totally_unknown", "uz");
    expect(unknown.kind).toBe("default");
    expect(unknown.title).toBe("TransplantCare");

    const missing = scope.resolvePushText(undefined, "uz");
    expect(missing.kind).toBe("default");
    expect(missing.body).toBe("Sizda yangi xabar bor.");
  });

  it("uses the browser language when the payload carries none", () => {
    const ruScope = loadScope("ru-RU");
    expect(ruScope.pickPushLang(undefined)).toBe("ru");

    const uzScope = loadScope("uz-UZ");
    expect(uzScope.pickPushLang(undefined)).toBe("uz");

    const trScope = loadScope("tr-TR");
    expect(trScope.pickPushLang(undefined)).toBe("en");

    const noNav = loadScope();
    expect(noNav.pickPushLang(undefined)).toBe("en");
  });

  it("lets an explicit payload language override the browser language", () => {
    const scope = loadScope("ru-RU");
    expect(scope.pickPushLang("uz")).toBe("uz");
    expect(scope.resolvePushText("test", "uz").lang).toBe("uz");
  });

  it("never puts clinical values, units or guideline codes in notification copy", () => {
    const scope = loadScope();
    const banned = ["µmol", "mg/dL", "ng/mL", "AASLD", "KDIGO", "ISHLT", "eGFR", "TITER"];
    for (const lang of LANGS) {
      for (const kind of KINDS) {
        const entry = scope.PUSH_TEXTS[lang][kind];
        const combined = `${entry.title} ${entry.body}`;
        for (const token of banned) {
          expect(combined, `${lang}/${kind} contains ${token}`).not.toContain(token);
        }
        // No measured value such as "87" or "1.4 mg/dL" may reach the lock screen.
        expect(/\d/.test(combined), `${lang}/${kind} contains a number`).toBe(false);
      }
    }
  });
});

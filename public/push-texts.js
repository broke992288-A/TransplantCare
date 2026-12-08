// Push notification copy — imported by the service worker before push-handler.js.
//
// PHI rule: notification copy must never contain patient names, lab values,
// units, guideline codes or citations. The server therefore sends only a
// `kind` token; the wording is resolved here, on the device, from this table.
// Any unknown or missing kind falls back to the generic `default` entry.

self.PUSH_TEXTS = {
  uz: {
    med_reminder: { title: "Dori vaqti", body: "Bugungi dorilaringizni qabul qilishni unutmang." },
    lab_reminder: { title: "Tahlil vaqti", body: "Navbatdagi laboratoriya tahlili sizni kutmoqda." },
    critical_alert: { title: "Muhim xabar", body: "Holatingiz bo'yicha yangi xabar bor." },
    doctor_note: { title: "Shifokor xabari", body: "Shifokoringiz sizga xabar yubordi." },
    test: { title: "Sinov bildirishnomasi", body: "Push bildirishnoma to'g'ri ishlayapti." },
    default: { title: "TransplantCare", body: "Sizda yangi xabar bor." },
  },
  ru: {
    med_reminder: { title: "Время лекарств", body: "Не забудьте принять сегодняшние лекарства." },
    lab_reminder: { title: "Время анализа", body: "Ожидается следующий лабораторный анализ." },
    critical_alert: { title: "Важное сообщение", body: "Есть новое сообщение о вашем состоянии." },
    doctor_note: { title: "Сообщение врача", body: "Ваш врач отправил сообщение." },
    test: { title: "Тестовое уведомление", body: "Push-уведомление работает." },
    default: { title: "TransplantCare", body: "У вас новое сообщение." },
  },
  en: {
    med_reminder: { title: "Medication time", body: "Remember to take today's medications." },
    lab_reminder: { title: "Lab test time", body: "Your next lab test is due." },
    critical_alert: { title: "Important message", body: "There is a new update about your condition." },
    doctor_note: { title: "Doctor message", body: "Your doctor sent you a message." },
    test: { title: "Test notification", body: "Push notification is working." },
    default: { title: "TransplantCare", body: "You have a new message." },
  },
};

/** Pick the UI language: explicit payload hint, then browser language, then English. */
self.pickPushLang = function (explicitLang) {
  const codes = self.PUSH_TEXTS;
  const normalize = function (value) {
    if (typeof value !== "string") return null;
    const base = value.toLowerCase().split("-")[0];
    return codes[base] ? base : null;
  };
  const fromPayload = normalize(explicitLang);
  if (fromPayload) return fromPayload;
  const nav = typeof self.navigator !== "undefined" ? self.navigator : null;
  const fromBrowser = normalize(nav && (nav.language || (nav.languages && nav.languages[0])));
  if (fromBrowser) return fromBrowser;
  return "en";
};

/** Safe, localized notification copy for a kind token. Never echoes server text. */
self.resolvePushText = function (kind, explicitLang) {
  const lang = self.pickPushLang(explicitLang);
  const table = self.PUSH_TEXTS[lang] || self.PUSH_TEXTS.en;
  const entry = table[kind] || table.default;
  return { title: entry.title, body: entry.body, lang: lang, kind: table[kind] ? kind : "default" };
};

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage, type Language } from "@/hooks/useLanguage";
import { getPushLanguage, setPushLanguage, syncPushLanguage, PUSH_LANGUAGES } from "@/lib/pushLanguage";

const NATIVE_NAMES: Record<Language, string> = { uz: "O'zbekcha", ru: "Русский", en: "English" };

export const PUSH_PERMISSION_GRANTED_EVENT = "push-permission-granted";

/** Asks once, after notifications are allowed, which language push messages should use. */
export default function PushLanguagePrompt() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const check = () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      if (getPushLanguage()) void syncPushLanguage();
      else setOpen(true);
    };
    check();
    window.addEventListener(PUSH_PERMISSION_GRANTED_EVENT, check);
    return () => window.removeEventListener(PUSH_PERMISSION_GRANTED_EVENT, check);
  }, [user]);

  const choose = async (lang: Language) => {
    await setPushLanguage(lang).catch(() => undefined);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => undefined}>
      <DialogContent className="max-w-sm [&>button]:hidden" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            {t("pushLang.title")}
          </DialogTitle>
          <DialogDescription>{t("pushLang.description")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {PUSH_LANGUAGES.map((lang) => (
            <Button key={lang} variant="outline" onClick={() => void choose(lang)}>
              {NATIVE_NAMES[lang]}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

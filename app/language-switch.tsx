"use client";

import { useTransition } from "react";
import { messages, type Locale } from "@/lib/messages";
import { changeLanguage } from "./language";
import { LanguageFlag } from "./ui/language-flag";
import { Dropdown } from "./ui/dropdown";

const languages = [
  { value: "ru", label: "Русский", lang: "ru", icon: <LanguageFlag locale="ru" /> },
  { value: "uz", label: "O‘zbekcha", lang: "uz", icon: <LanguageFlag locale="uz" /> },
] as const;

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const [pending, startTransition] = useTransition();

  return (
    <Dropdown label={messages[locale].language} value={locale} options={languages}
      compact disabled={pending}
      onChange={(value) => startTransition(async () => {
        const form = new FormData();
        form.set("locale", value);
        await changeLanguage(form);
      })} />
  );
}

"use client";

import { Globe2 } from "lucide-react";
import { useTransition } from "react";
import { messages, type Locale } from "@/lib/messages";
import { changeLanguage } from "./language";
import { Dropdown } from "./ui/dropdown";

const languages = [
  { value: "ru", label: "Русский", lang: "ru" },
  { value: "uz", label: "O‘zbekcha", lang: "uz" },
] as const;

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const [pending, startTransition] = useTransition();

  return (
    <Dropdown label={messages[locale].language} value={locale} options={languages}
      compact icon={<Globe2 size={17} aria-hidden="true" />} disabled={pending}
      onChange={(value) => startTransition(async () => {
        const form = new FormData();
        form.set("locale", value);
        await changeLanguage(form);
      })} />
  );
}

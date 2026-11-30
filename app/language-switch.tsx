import { changeLanguage } from "./language";
import { messages, type Locale } from "@/lib/messages";

export function LanguageSwitch({ locale }: { locale: Locale }) {
  return (
    <form action={changeLanguage} className="language-switch" aria-label={messages[locale].language}>
      <button name="locale" value="ru" lang="ru" aria-label="Русский" aria-pressed={locale === "ru"}>RU</button>
      <button name="locale" value="uz" lang="uz" aria-label="O‘zbekcha" aria-pressed={locale === "uz"}>UZ</button>
    </form>
  );
}

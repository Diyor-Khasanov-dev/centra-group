import "server-only";

import { cookies } from "next/headers";
import { apiSession } from "./session";
import { type Locale } from "./messages";

export const localeCookie = "dargoh_locale";

export async function getLocale(): Promise<Locale> {
  const context = apiSession.getStore();
  if (context) return context.locale;
  return (await cookies()).get(localeCookie)?.value === "uz" ? "uz" : "ru";
}

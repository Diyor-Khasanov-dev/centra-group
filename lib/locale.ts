import "server-only";

import { cookies } from "next/headers";
import { type Locale } from "./messages";

export const localeCookie = "dargoh_locale";

export async function getLocale(): Promise<Locale> {
  return (await cookies()).get(localeCookie)?.value === "uz" ? "uz" : "ru";
}

"use server";

import { cookies } from "next/headers";
import { localeCookie } from "@/lib/locale";

export async function changeLanguage(form: FormData) {
  const locale = form.get("locale");
  if (locale !== "ru" && locale !== "uz") return;

  (await cookies()).set(localeCookie, locale, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

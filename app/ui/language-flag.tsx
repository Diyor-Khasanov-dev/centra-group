import type { Locale } from "@/lib/messages";

const star = "M0-3 0.71-.97 2.85-.93 1.15.37 1.76 2.43 0 1.2-1.76 2.43-1.15.37-2.85-.93-.71-.97Z";

export function LanguageFlag({ locale }: { locale: Locale }) {
  if (locale === "ru") {
    return (
      <svg className="language-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
        <path fill="#fff" d="M0 0h30v20H0z" />
        <path fill="#0039a6" d="M0 6.667h30v6.666H0z" />
        <path fill="#d52b1e" d="M0 13.333h30V20H0z" />
      </svg>
    );
  }

  return (
    <svg className="language-flag" viewBox="0 0 250 125" aria-hidden="true" focusable="false">
      <path fill="#1eb53a" d="M0 0h250v125H0z" />
      <path fill="#0099b5" d="M0 0h250v62.5H0z" />
      <path fill="#ce1126" d="M0 40h250v45H0z" />
      <path fill="#fff" d="M0 42.5h250v40H0z" />
      <g fill="#fff">
        <path d="M40 6a15 15 0 1 0 0 28 14.5 14.5 0 0 1 0-28Z" />
        {[3, 4, 5].map((count, row) =>
          Array.from({ length: count }, (_, column) => (
            <path key={`${row}-${column}`} d={star}
              transform={`translate(${48 + (5 - count + column) * 7.5} ${8 + row * 8})`} />
          )),
        )}
      </g>
    </svg>
  );
}

const downloads = [
  ["Finance", "/dashboard/finance/excel", "Director, accountant", "kind, method, sort, start, end. The accountant can use template=1 for a blank import template."],
  ["Debts", "/dashboard/debts/excel", "Director, accountant", "q, status, order"],
  ["Future payments", "/dashboard/future-payments/excel", "Director, accountant", "q, category, status, method, from, to, min, max, order"],
  ["Warehouse", "/dashboard/warehouse/excel", "Director, accountant, warehouseman", "view (role-dependent), order"],
  ["Product movements", "/dashboard/warehouse/{id}/excel", "Director, accountant, warehouseman", "kind, order"],
  ["Workers", "/dashboard/workers/excel", "Director", "q, role, status, order"],
  ["Supplies", "/dashboard/supply/excel", "All staff, within their visible supplies", "status, order"],
  ["Warehouse requests", "/dashboard/requests/excel", "All staff", "order"],
] as const;

export function GET() {
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#faf9f6">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'">
  <title>API reference | Dargoh Residence</title>
  <link rel="icon" href="/brand/dargoh-mark.svg">
  <link rel="stylesheet" href="/api-docs.css">
</head>
<body>
  <a class="skip" href="#reference">Skip to reference</a>
  <header class="hero">
    <div class="wrap">
      <img src="/brand/dargoh-wordmark.svg" alt="Dargoh Residence" width="158" height="46">
      <h1>API reference</h1>
      <p>Service health, portal notification counts, invoices, and Excel downloads.</p>
      <a class="button" href="/api/health">Check service health</a>
    </div>
  </header>
  <main class="wrap" id="reference" tabindex="-1">
    <nav aria-label="On this page">
      <a href="#health">Service health</a>
      <a href="#session">Session access</a>
      <a href="#portal">Portal endpoints</a>
      <a href="#downloads">Excel downloads</a>
    </nav>
    <section id="health" aria-labelledby="health-title">
      <h2 id="health-title">Service health</h2>
      <p class="endpoint"><span>GET</span> <code>/api/health</code></p>
      <p>Public JSON endpoint. The server checks MongoDB with a bounded ping and returns a fresh UTC timestamp with each request. Use the HTTP code for uptime monitoring.</p>
      <dl class="status">
        <div><dt>200</dt><dd>The application responded and MongoDB was reachable.</dd></div>
        <div><dt>503</dt><dd>The application responded and the MongoDB check failed. The body reports <code>degraded</code>.</dd></div>
      </dl>
      <p>The check covers the application and MongoDB connectivity. Invoice storage and individual workflows have separate failure modes.</p>
      <pre><code>{
  "service": "Dargoh Residence",
  "status": "working",
  "timestamp": "2026-12-05T09:00:00.000Z",
  "checks": {
    "application": "working",
    "database": "reachable"
  }
}</code></pre>
    </section>
    <section id="session" aria-labelledby="session-title">
      <h2 id="session-title">Session access</h2>
      <p>Sign in through the portal on this deployment. Protected GET requests use the existing session cookie and apply the same role and record permissions as the portal. Use same-origin requests so the browser sends the cookie.</p>
      <p>Login and record changes currently use portal Server Actions. Public access is available for this reference and the health check.</p>
    </section>
    <section id="portal" aria-labelledby="portal-title">
      <h2 id="portal-title">Portal endpoints</h2>
      <article>
        <h3>Activity count</h3>
        <p class="endpoint"><span>GET</span> <code>/api/activity-count</code></p>
        <p>Director and accountant only. Returns <code>{"count": 3}</code> as JSON. The count includes payment reminders and, for the director, unread activity. Access failures return <code>404</code>.</p>
      </article>
      <article>
        <h3>Pending approval count</h3>
        <p class="endpoint"><span>GET</span> <code>/api/approval-count</code></p>
        <p>Director only. Returns <code>{"count": 2}</code> as JSON. Access failures return <code>404</code>.</p>
      </article>
      <article>
        <h3>Supply invoice</h3>
        <p class="endpoint"><span>GET</span> <code>/api/supply/{id}/invoice</code></p>
        <p>Use the supply record UUID. Returns a JPEG, PNG, or WebP image. Suppliers can open their own invoices, and warehousemen can open those assigned to them. Directors and accountants can open invoices for visible records. Unavailable records return <code>404</code>. An upstream storage failure returns <code>502</code>.</p>
      </article>
    </section>
    <section id="downloads" aria-labelledby="downloads-title">
      <h2 id="downloads-title">Excel downloads</h2>
      <p>These GET endpoints return an XLSX file for every matching row in the selected sort order. Use the Excel link on the filtered portal page to copy the exact query string. Dates use <code>YYYY-MM-DD</code>, and workbook headings follow the portal language.</p>
      <p>Unauthenticated downloads redirect to sign-in. A role without access receives <code>404</code>.</p>
      ${downloads.map(([name, route, roles, filters]) => `<article>
        <h3>${name}</h3>
        <p class="endpoint"><span>GET</span> <code>${route}</code></p>
        <p>${roles}</p>
        <p class="filters">${filters}</p>
      </article>`).join("")}
      <h3 class="example-title">Example finance filter</h3>
      <pre><code>GET /dashboard/finance/excel?method=transfer&amp;sort=newest&amp;start=2026-12-01&amp;end=2026-12-05</code></pre>
    </section>
  </main>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

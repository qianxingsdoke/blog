import { DurableObject } from "cloudflare:workers";

// Only aggregate numbers persist. Each page has one row, including the site total.
export class PageViews extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS views (page TEXT PRIMARY KEY, total INTEGER, day TEXT, today INTEGER)");
  }
  count(page) {
    const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    const increment = key => this.sql.exec(
      "INSERT INTO views VALUES (?, 1, ?, 1) ON CONFLICT(page) DO UPDATE SET " +
      "total=total+1, today=CASE WHEN day=excluded.day THEN today+1 ELSE 1 END, day=excluded.day " +
      "RETURNING total,today", key, day).one();
    const site = increment("site");
    const reads = page.startsWith("post/") ? increment(page).total : null;
    return {...site, page, reads};
  }
  totals() {
    const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    const rows = this.sql.exec("SELECT page,total,CASE WHEN day=? THEN today ELSE 0 END AS today FROM views",day);
    return Object.fromEntries(Array.from(rows, r=>[r.page,{total:r.total,today:r.today}]));
  }
}

let articles;
async function knownPage(page, env, url) {
  if (page === "home" || page === "about") return true;
  if (typeof page !== "string" || !/^post\/[a-z0-9-]{1,100}$/.test(page)) return false;
  if (!articles) {
    const file = await env.ASSETS.fetch(new URL("/posts.js",url).href);
    if (!file.ok) return false;
    const ids = (await file.text()).matchAll(/(?:^|[,{])\s*"?id"?\s*:\s*["']([a-z0-9-]+)["']/gm);
    articles = new Set(Array.from(ids, match=>"post/"+match[1]));
  }
  return articles.has(page);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/views") return env.ASSETS.fetch(request);
    const json = data => Response.json(data,{headers:{"Cache-Control":"no-store"}});
    const counter = env.COUNTER.getByName("blog");
    if (request.method === "GET") return json(await counter.totals());
    if (request.method !== "POST") return new Response(null,{status:405});
    if (request.headers.get("Origin") !== url.origin ||
        request.headers.get("Content-Type") !== "application/json" ||
        Number(request.headers.get("Content-Length")) > 256)
      return new Response(null,{status:403});
    const data = await request.json().catch(()=>null);
    if (!await knownPage(data?.page,env,url)) return new Response(null,{status:400});
    return json(await counter.count(data.page));
  }
};

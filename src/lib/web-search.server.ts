import { parseHTML } from "linkedom";
import { searchPlan, type WebResearch, type WebSource, type WebStatus } from "./search";
import { currencyCode, currencySources } from "./currency";

function plain(html: string) {
  return (parseHTML(`<html><body>${html}</body></html>`).document.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

const EXA_OBJECTIVE = "Responder em português à pergunta do usuário com fatos atuais e verificáveis; priorize páginas com dados concretos (valores, datas, nomes) e descarte genéricas.";

// 1. Parser do formato retornado pelo Exa MCP
export function parseExa(text: string): WebSource[] {
  const sources: WebSource[] = [];
  for (const raw of ("\n" + text.trim()).split(/\n(?=Title: )/)) {
    const block = raw.trim();
    if (!block.startsWith("Title:")) continue;
    const fields: Record<string, string> = {};
    const lines = block.split("\n");
    let i = 0;
    for (; i < lines.length; i++) {
      const m = /^(Title|URL|Published|Author):\s*(.*)$/.exec(lines[i] ?? "");
      if (!m) break;
      fields[(m[1] ?? "").toLowerCase()] = (m[2] ?? "").trim();
    }
    try {
      const url = new URL(fields["url"] ?? "");
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      if (sources.some((s) => s.url === url.href)) continue;
      const title = fields["title"] && fields["title"] !== "N/A" ? fields["title"] : url.hostname;
      const snippet = lines.slice(i).filter((l) => !/^(Highlights|Text):$/.test(l.trim())).join(" ").replace(/\s+/g, " ").trim();
      sources.push({ title: title.slice(0, 180), url: url.href, snippet: snippet.slice(0, 700), provider: "Exa" });
      if (sources.length === 5) break;
    } catch { /* descarta links inválidos */ }
  }
  return sources;
}

// Search credentials are supplied by the project's Exa connection.
async function exaSearch(query: string, signal: AbortSignal): Promise<WebSource[]> {
  const key = process.env["EXA_CONNECTION_KEY"];
  const auth = process.env["LOVABLE_API_KEY"];
  if (!key || !auth) throw new Error("search-not-configured");
  const response = await fetch("https://connector-gateway.lovable.dev/exa/search", {
    method: "POST",
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}`, "X-Connection-Api-Key": key },
    body: JSON.stringify({ query, objective: EXA_OBJECTIVE, type: "lite", numResults: 5, contents: { highlights: true } }),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`[Quitério] Exa HTTP ${response.status}: ${body}`);
    throw new Error([402, 403, 429].includes(response.status) ? "blocked" : "unavailable");
  }
  const data = (await response.json()) as { results?: { title?: string; url?: string; highlights?: string[]; text?: string }[] };
  return (data.results ?? []).flatMap((r): WebSource[] => {
    try {
      const url = new URL(r.url ?? "");
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return [];
      const snippet = (r.highlights?.join(" ") ?? r.text ?? "").replace(/\s+/g, " ").trim().slice(0, 700);
      if (!snippet) return [];
      return [{ title: (r.title || url.hostname).slice(0, 180), url: url.href, snippet, provider: "Exa" }];
    } catch { return []; }
  }).slice(0, 5);
}

// 4. Complemento enciclopédico da Wikipedia em português
async function wikipedia(query: string, signal: AbortSignal): Promise<WebSource[]> {
  const url = new URL("https://pt.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({ action: "query", list: "search", srsearch: query, srlimit: "2", format: "json", utf8: "1" }).toString();
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) });
  if (!response.ok) throw new Error("wikipedia-unavailable");
  const data = (await response.json()) as { query?: { search?: { title?: string; snippet?: string }[] } };
  return (data.query?.search ?? []).flatMap((item) =>
    typeof item.title === "string" && typeof item.snippet === "string"
      ? [{ title: item.title.slice(0, 180), snippet: plain(item.snippet).slice(0, 700), url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`, provider: "Wikipedia" as const }]
      : []
  );
}

// 5. Fallback web do DuckDuckGo HTML
export function parseDuckDuckGo(html: string): WebSource[] {
  const document = parseHTML(html).document;
  const sources: WebSource[] = [];
  for (const result of document.querySelectorAll(".result")) {
    const anchor = result.querySelector(".result__a");
    const href = anchor?.getAttribute("href");
    if (!href) continue;
    try {
      let url = new URL(href, "https://duckduckgo.com");
      const target = url.searchParams.get("uddg");
      if (target && (url.hostname === "duckduckgo.com" || url.hostname.endsWith(".duckduckgo.com"))) url = new URL(target);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || sources.some((s) => s.url === url.href)) continue;
      const title = anchor?.textContent?.trim();
      if (!title) continue;
      sources.push({
        title: title.slice(0, 180),
        url: url.href,
        snippet: (result.querySelector(".result__snippet")?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 700),
        provider: "DuckDuckGo",
      });
      if (sources.length === 5) break;
    } catch { /* descarta */ }
  }
  return sources;
}

async function duckDuckGo(query: string, signal: AbortSignal) {
  const url = new URL("https://html.duckduckgo.com/html/");
  url.searchParams.set("q", query);
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) });
  const html = (await response.text()).slice(0, 1_000_000);
  if ([403, 429].includes(response.status) || /anomaly\.js|challenge-form|confirm this search was made by a human/i.test(html)) {
    throw new Error("blocked");
  }
  if (!response.ok) throw new Error("unavailable");
  return parseDuckDuckGo(html);
}

/**
 * Função principal: orquestra a pesquisa completa na web com fallbacks.
 */
export async function researchWeb(text: string, signal: AbortSignal): Promise<WebResearch> {
  const plan = searchPlan(text);
  const code = currencyCode(text);

  // Cotação direta rápida
  if (code) {
    const sources = await currencySources(code, signal);
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    if (sources.length) {
      return {
        sources,
        status: "found",
        checkedAt: new Date().toISOString(),
        notice: sources[0]?.provider === "Frankfurter"
          ? "Usando referência diária do Banco Central Europeu; não é cotação em tempo real."
          : "Cotação obtida via AwesomeAPI.",
      };
    }
  }

  // Busca concorrente Exa + Wikipedia
  const [exa, wiki] = await Promise.allSettled([
    exaSearch(plan.query, signal),
    plan.wikipedia ? wikipedia(plan.query, signal) : Promise.resolve([]),
  ]);

  let fallback: PromiseSettledResult<WebSource[]> | null = null;
  if (exa.status === "rejected" || !exa.value.length) {
    try {
      fallback = { status: "fulfilled", value: await duckDuckGo(plan.query, signal) };
    } catch (reason) {
      fallback = { status: "rejected", reason };
    }
  }

  if (signal.aborted) throw new DOMException("Aborted", "AbortError");

  const sources = [
    ...(exa.status === "fulfilled" ? exa.value : []),
    ...(fallback?.status === "fulfilled" ? fallback.value : []),
    ...(wiki.status === "fulfilled" ? wiki.value : []),
  ]
    .filter((source, i, all) => all.findIndex((s) => s.url === source.url) === i)
    .slice(0, 7);

  let status: WebStatus = sources.length ? "found" : "empty";
  let notice = "Busca web realizada.";

  if (fallback) {
    const blocked = [exa, fallback].some(
      (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message === "blocked"
    );
    const foundWeb = fallback.status === "fulfilled" && fallback.value.length > 0;
    if (foundWeb) {
      notice = "Exa indisponível; usando DuckDuckGo como alternativa.";
    } else {
      status = sources.length ? "found" : blocked ? "blocked" : "error";
      notice = blocked ? "Provedores de busca bloquearam ou limitaram a consulta." : "Não foram encontrados resultados utilizáveis.";
    }
  }

  return { sources, notice, checkedAt: new Date().toISOString(), status };
}

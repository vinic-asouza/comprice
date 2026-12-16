const PROTECTION = /cf-challenge|just a moment|attention required|verify you are human|g-recaptcha|h-captcha|hcaptcha|acesso negado/i;

export function decodeHtml(text) {
  return String(text ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name) => {
      const map = {
        aacute: "á",
        agrave: "à",
        atilde: "ã",
        acirc: "â",
        eacute: "é",
        ecirc: "ê",
        iacute: "í",
        oacute: "ó",
        otilde: "õ",
        ocirc: "ô",
        uacute: "ú",
        ccedil: "ç",
        Aacute: "Á",
        Eacute: "É",
        Ccedil: "Ç",
      };
      return map[name] ?? match;
    });
}

export function stripTags(html) {
  return decodeHtml(String(html ?? "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function robotsDisallows(robotsText, pathname) {
  const lines = String(robotsText ?? "").split(/\r?\n/);
  let applies = false;
  const disallows = [];
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) {
      continue;
    }
    const [field, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (/^user-agent$/i.test(field)) {
      applies = value === "*";
      continue;
    }
    if (applies && /^disallow$/i.test(field) && value) {
      disallows.push(value);
    }
  }
  return disallows.some((rule) => {
    if (rule === "/") {
      return true;
    }
    if (rule.endsWith("$")) {
      return pathname === rule.slice(0, -1);
    }
    const pattern = rule.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp(`^${pattern}`).test(pathname);
  });
}

export async function assertAllowed(url) {
  const parsed = new URL(url);
  const robotsUrl = `${parsed.origin}/robots.txt`;
  const response = await fetch(robotsUrl, {
    headers: { "User-Agent": "CompriceLocalCollector/0.1" },
    redirect: "follow",
  });
  if (!response.ok) {
    return;
  }
  const robotsText = await response.text();
  if (robotsDisallows(robotsText, parsed.pathname)) {
    throw new Error("fonte pública bloqueada pelo robots.txt");
  }
}

export async function fetchPublic(url, { accept = "text/html,application/json" } = {}) {
  await assertAllowed(url);
  const headers = {
    "User-Agent": "CompriceLocalCollector/0.1",
    Accept: accept,
  };
  let response = await fetch(url, { headers, redirect: "follow" });
  if (!response.ok && new URL(response.url).host !== new URL(url).host) {
    response = await fetch(url, { headers, redirect: "manual" });
  }
  const body = await response.text();
  if (PROTECTION.test(body) || response.status === 401 || response.status === 403) {
    throw new Error("fonte pública exigiu proteção e a coleta parou");
  }
  if (!response.ok) {
    throw new Error(`fonte pública respondeu ${response.status}`);
  }
  return { url: response.url || url, status: response.status, body, contentType: response.headers.get("content-type") ?? "" };
}

export function looksLikeProtection(text) {
  return PROTECTION.test(String(text ?? ""));
}

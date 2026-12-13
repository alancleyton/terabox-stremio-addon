const axios = require("axios");

const linkCache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 90;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

function getShortUrl(shareUrl) {
  let parsedUrl;

  try {
    parsedUrl = new URL(shareUrl);
  } catch {
    throw new Error("Link de compartilhamento inválido.");
  }

  const parts = parsedUrl.pathname.split("/").filter(Boolean);
  const shareIndex = parts.findIndex((part) => part === "s");
  const shortUrl = shareIndex >= 0 ? parts[shareIndex + 1] : undefined;

  if (!shortUrl) {
    throw new Error("Link de compartilhamento inválido.");
  }

  return shortUrl;
}

async function getDirectStreamUrl(shareUrl, ndus) {
  if (!shareUrl || !ndus) {
    throw new Error("TERABOX_NDUS e shareUrl são obrigatórios.");
  }

  const cached = linkCache.get(shareUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const shortUrl = getShortUrl(shareUrl);
  const response = await axios.get("https://www.terabox.com/share/list", {
    params: { shorturl: shortUrl, root: 1 },
    headers: {
      Cookie: `ndus=${ndus}`,
      "User-Agent": USER_AGENT
    },
    timeout: 15_000
  });

  const files = response.data?.list;
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("Nenhum arquivo encontrado no link do TeraBox.");
  }

  const file = files.find((item) => item.dlink) || files[0];
  if (!file.dlink) {
    throw new Error("Não foi possível obter o link direto do TeraBox.");
  }

  linkCache.set(shareUrl, {
    url: file.dlink,
    expiresAt: Date.now() + CACHE_TTL_MS
  });

  return file.dlink;
}

module.exports = { getDirectStreamUrl };

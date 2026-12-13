require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const { addonBuilder, getRouter } = require("stremio-addon-sdk");
const { getDirectStreamUrl } = require("./terabox");

const PORT = Number.parseInt(process.env.PORT || "7000", 10);
const SECRET_TOKEN = process.env.SECRET_TOKEN;
const CATALOG_PATH = path.join(__dirname, "catalog.json");

if (!SECRET_TOKEN) {
  throw new Error("A variável SECRET_TOKEN é obrigatória.");
}

if (!process.env.TERABOX_NDUS) {
  throw new Error("A variável TERABOX_NDUS é obrigatória.");
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65_535) {
  throw new Error("A variável PORT deve ser uma porta válida.");
}

function loadCatalog() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(
      "catalog.json não encontrado. Copie catalog.example.json para catalog.json e preencha seu catálogo."
    );
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  if (!Array.isArray(catalog)) {
    throw new Error("catalog.json deve conter uma lista de títulos.");
  }

  return catalog.filter(
    (item) => item && item.imdbId && item.name && item.shareUrl
  );
}

const builder = new addonBuilder({
  id: "org.privado.terabox.acervo",
  version: "1.0.0",
  name: "Meu Acervo TeraBox",
  description: "Streaming privado dos meus filmes armazenados no TeraBox.",
  resources: ["catalog", "stream"],
  types: ["movie"],
  catalogs: [
    {
      type: "movie",
      id: "terabox_catalogo",
      name: "Acervo TeraBox"
    }
  ],
  idPrefixes: ["tt"]
});

builder.defineCatalogHandler(async () => {
  const items = loadCatalog();
  return {
    metas: items.map((item) => ({
      id: item.imdbId,
      type: "movie",
      name: item.name
    }))
  };
});

builder.defineStreamHandler(async ({ type, id }) => {
  if (type !== "movie") return { streams: [] };

  const movie = loadCatalog().find((item) => item.imdbId === id);
  if (!movie) return { streams: [] };

  try {
    const directUrl = await getDirectStreamUrl(
      movie.shareUrl,
      process.env.TERABOX_NDUS
    );

    return {
      streams: [
        {
          name: "TeraBox Cloud",
          title: `${movie.name}${movie.quality ? `\n🎬 ${movie.quality}` : ""}`,
          url: directUrl,
          behaviorHints: {
            notWebReady: false,
            proxyHeaders: {
              request: {
                "User-Agent":
                  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                Cookie: `ndus=${process.env.TERABOX_NDUS}`
              }
            }
          }
        }
      ]
    };
  } catch (error) {
    console.error(`Erro ao resolver ${movie.imdbId}:`, error.message);
    return { streams: [] };
  }
});

const app = express();
app.disable("x-powered-by");
app.get("/", (_request, response) => {
  response.type("text").send("Servidor do addon TeraBox ativo.");
});
app.use(`/${SECRET_TOKEN}`, getRouter(builder.getInterface()));

app.listen(PORT, () => {
  console.log(`Addon rodando na porta ${PORT}.`);
  console.log(
    `URL de instalação: http://127.0.0.1:${PORT}/${SECRET_TOKEN}/manifest.json`
  );
});

# Guia Passo a Passo: Criando um Addon Privado do Stremio com TeraBox

Este guia ensina como criar um microsserviço em **Node.js** que funciona como um addon privado para o **Stremio**, permitindo assistir aos seus filmes armazenados no **TeraBox** diretamente na TV, celular ou computador com interface estilo Netflix.

---

## 1. Pré-requisitos

Antes de começar, certifique-se de ter instalado e configurado:
* **Node.js** (versão 18 ou superior) instalado na sua máquina.
* **Conta no TeraBox** com os filmes armazenados (de preferência em pastas organizadas).
* **Conta no Stremio** (aplicativo instalado no PC, celular ou Smart TV).
* **Editor de Código** (como o VS Code).

---

## 2. Como Funciona a Arquitetura

O addon atua como um intermediário entre o Stremio e o TeraBox:

1. **Catálogo (`catalog`):** Envia ao Stremio a lista dos IDs do IMDb (ex: `tt0133093`) dos filmes que você possui. O próprio Stremio busca capas, sinopses e trailers automaticamente.
2. **Stream (`stream`):** Quando você clica em "Assistir", o Stremio solicita o link de vídeo ao seu addon. O addon consulta o TeraBox usando os cookies da sua conta, extrai a URL direta temporária (`.mp4` ou `.m3u8`) e devolve ao player.
3. **Cache:** Armazena o link direto na memória por 1 a 2 horas para evitar requisições repetidas e bloqueios por excesso de acesso.

---

## 3. Obtendo o Cookie de Autenticação do TeraBox (`ndus`)

Como o TeraBox exige autenticação para gerar links diretos de streaming sem limitações severas, você precisará do cookie `ndus` da sua sessão:

1. Abra o navegador (Chrome ou Edge) e faça login na sua conta em [terabox.com](https://www.terabox.com).
2. Pressione **F12** (ou clique com o botão direito > *Inspecionar*) para abrir o DevTools.
3. Vá até a aba **Application** (Aplicativo) > **Cookies** > `https://www.terabox.com`.
4. Procure pelo cookie chamado **`ndus`** e copie o seu valor.
   > **Aviso de Segurança:** Nunca compartilhe esse valor ou suba ele diretamente para repositórios públicos no GitHub. Ele dá acesso à sua sessão do TeraBox.

---

## 4. Inicializando o Projeto

Crie uma pasta para o projeto e inicialize o Node.js via terminal:

```bash
mkdir stremio-terabox-addon
cd stremio-terabox-addon
npm init -y
```

Instale as dependências necessárias:

```bash
npm install stremio-addon-sdk axios dotenv express
```

* `stremio-addon-sdk`: SDK oficial do Stremio para criar o manifest e as rotas.
* `axios`: Para fazer as requisições HTTP à API interna do TeraBox.
* `dotenv`: Para gerenciar variáveis de ambiente (como seu cookie `ndus` e token de segurança).

---

## 5. Estrutura de Pastas

Organize os arquivos do projeto da seguinte forma:

```text
stremio-terabox-addon/
├── .env                 # Variáveis secretas (Cookie e Token)
├── catalog.json         # Seu banco de dados simples de filmes
├── terabox.js           # Lógica de extração de link direto
├── index.js             # Servidor principal do Addon Stremio
└── package.json
```

---

## 6. Configurando os Arquivos

### A. Arquivo `.env`
Crie o arquivo `.env` na raiz do projeto:

```env
PORT=7000
TERABOX_NDUS=cole_aqui_o_valor_do_seu_cookie_ndus
SECRET_TOKEN=crie_uma_senha_forte_aqui
```

### B. Arquivo `catalog.json`
Mapeie os códigos do IMDb (você encontra na URL do filme no site `imdb.com`, ex: `https://www.imdb.com/title/tt0133093/`) com o link de compartilhamento ou ID do arquivo no TeraBox:

```json
[
  {
    "imdbId": "tt0133093",
    "name": "Matrix (1999)",
    "quality": "1080p Dublado",
    "shareUrl": "https://terabox.com/s/1SeuLinkDeCompartilhamentoAqui"
  },
  {
    "imdbId": "tt0816692",
    "name": "Interestelar (2014)",
    "quality": "1080p Legendado",
    "shareUrl": "https://terabox.com/s/1OutroLinkDeCompartilhamentoAqui"
  }
]
```

### C. Arquivo `terabox.js` (Extrator com Cache)
Este módulo extrai o link direto de download/streaming e guarda em cache para carregamento instantâneo:

```javascript
const axios = require("axios");
require("dotenv").config();

// Cache simples em memória: { [shareUrl]: { url, expiresAt } }
const linkCache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 90; // 1 hora e 30 minutos

async function getDirectStreamUrl(shareUrl) {
  // 1. Verifica se já existe um link válido no cache
  const cached = linkCache.get(shareUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  try {
    // Extrai o shorturl (ex: "1SeuLink..." da URL)
    const shortUrl = shareUrl.split("/s/")[1]?.split("?")[0];
    if (!shortUrl) throw new Error("Link de compartilhamento inválido.");

    // 2. Consulta metadados do compartilhamento na API do TeraBox
    const listResponse = await axios.get("https://www.terabox.com/share/list", {
      params: {
        shorturl: shortUrl,
        root: 1
      },
      headers: {
        Cookie: `ndus=${process.env.TERABOX_NDUS}`,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });

    const fileList = listResponse.data?.list;
    if (!fileList || fileList.length === 0) {
      throw new Error("Nenhum arquivo encontrado no link.");
    }

    // Pega o primeiro arquivo de vídeo da pasta/link
    const file = fileList[0];
    const directLink = file.dlink; // URL direta retornada pela API

    if (!directLink) {
      throw new Error("Não foi possível obter o dlink. Verifique o cookie ndus.");
    }

    // 3. Salva no cache e retorna
    linkCache.set(shareUrl, {
      url: directLink,
      expiresAt: Date.now() + CACHE_TTL_MS
    });

    return directLink;
  } catch (error) {
    console.error("Erro ao extrair link do TeraBox:", error.message);
    return null;
  }
}

module.exports = { getDirectStreamUrl };
```

> **Nota Técnica:** O TeraBox atualiza periodicamente os parâmetros de assinatura (`sign` e `timestamp`) da rota `/share/download`. Caso o `dlink` retorne erro `403 Forbidden`, basta integrar um pacote atualizado da comunidade (como `terabox-downloader` no npm) dentro da função `getDirectStreamUrl`.

### D. Arquivo `index.js` (Servidor do Addon)
Este arquivo cria as rotas do Stremio e protege o acesso usando o `SECRET_TOKEN`:

```javascript
const { addonBuilder, getRouter } = require("stremio-addon-sdk");
const express = require("express");
const fs = require("fs");
const path = require("path");
const { getDirectStreamUrl } = require("./terabox");
require("dotenv").config();

// Carrega o catálogo local
function loadCatalog() {
  const rawData = fs.readFileSync(path.join(__dirname, "catalog.json"), "utf-8");
  return JSON.parse(rawData);
}

// Configuração do Manifesto do Addon
const builder = new addonBuilder({
  id: "org.privado.terabox.acervo",
  version: "1.0.0",
  name: "Meu Acervo TeraBox",
  description: "Streaming privado dos meus filmes armazenados no TeraBox",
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

// Rota 1: Exibe seus filmes na tela inicial do Stremio
builder.defineCatalogHandler(async () => {
  const items = loadCatalog();
  const metas = items.map((item) => ({
    id: item.imdbId,
    type: "movie",
    name: item.name
  }));

  return { metas };
});

// Rota 2: Entrega o stream quando você dá play no filme
builder.defineStreamHandler(async ({ type, id }) => {
  if (type !== "movie") return { streams: [] };

  const items = loadCatalog();
  const movie = items.find((item) => item.imdbId === id);

  if (!movie) return { streams: [] };

  const directUrl = await getDirectStreamUrl(movie.shareUrl);

  if (!directUrl) return { streams: [] };

  return {
    streams: [
      {
        name: "TeraBox Cloud",
        title: `${movie.name}\n🎬 ${movie.quality}`,
        url: directUrl,
        behaviorHints: {
          notWebReady: false,
          proxyHeaders: {
            request: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
              Cookie: `ndus=${process.env.TERABOX_NDUS}`
            }
          }
        }
      }
    ]
  };
});

// Inicializa servidor Express com proteção por Token na URL
const app = express();
const addonInterface = builder.getInterface();
const token = process.env.SECRET_TOKEN;

app.use(`/${token}`, getRouter(addonInterface));

app.get("/", (_, res) => {
  res.send("Servidor ativo. Use a URL com o token secreto para instalar no Stremio.");
});

const PORT = process.env.PORT || 7000;
app.listen(PORT, () => {
  console.log(`Addon rodando! URL de instalação local:`);
  console.log(`http://127.0.0.1:${PORT}/${token}/manifest.json`);
});
```

---

## 7. Testando Localmente

1. No terminal, inicie o servidor:
   ```bash
   node index.js
   ```
2. Copie a URL exibida no terminal:
   `http://127.0.0.1:7000/crie_uma_senha_forte_aqui/manifest.json`
3. Abra o aplicativo **Stremio** no seu computador.
4. Vá até o ícone de **Quebra-cabeça (Addons)** no menu lateral.
5. Cole a URL na barra de pesquisa superior e pressione **Enter**.
6. Clique em **Instalar**.
7. Volte para a tela inicial (**Descobrir** > **Filmes** > **Acervo TeraBox**) e teste reproduzir um filme.

---

## 8. Colocando Online (Para Assistir na TV e Celular)

Para que o addon funcione na sua Smart TV ou celular fora do computador, você precisa hospedar esse código gratuitamente na nuvem:

1. Crie uma conta no **GitHub** e suba os arquivos do projeto (lembre-se de adicionar `.env` no arquivo `.gitignore` para não vazar seu cookie).
2. Crie uma conta gratuita em plataformas como **Render.com**, **Railway.app** ou **Fly.io**.
3. Conecte seu repositório do GitHub e configure as **Environment Variables** (`TERABOX_NDUS` e `SECRET_TOKEN`) no painel da hospedagem.
4. Após o deploy, você receberá um domínio público (ex: `https://meu-terabox.onrender.com`).
5. Instale no Stremio usando a nova URL:
   `https://meu-terabox.onrender.com/SEU_TOKEN_SECRETO/manifest.json`
6. Como o Stremio sincroniza addons pela sua conta, assim que instalar no PC ou celular, ele aparecerá automaticamente na sua **Smart TV**.

---

## 9. Dicas de Otimização

* **Automação de Catálogo:** Se você tiver centenas de filmes, pode criar um script que lê as pastas da sua conta via API do TeraBox, extrai o nome do arquivo, consulta a API gratuita do **TMDB** ou **OMDb** para descobrir o `imdbId` e gera o `catalog.json` automaticamente.
* **Formatos Recomendados:** Prefira arquivos `.mp4` (codec H.264 + áudio AAC) para garantir compatibilidade máxima com Smart TVs Samsung, LG e Android TV sem engasgos.
* **Legendas:** Como os filmes são identificados pelo `imdbId`, addons públicos de legendas (como **OpenSubtitles v3**) funcionarão automaticamente por cima dos seus vídeos do TeraBox.
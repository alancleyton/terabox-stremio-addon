# 🎬 Stremio TeraBox Addon

Addon privado desenvolvido em **Node.js** para o **Stremio**, permitindo transformar seu acervo pessoal de filmes e séries armazenados no **TeraBox** em uma plataforma de streaming sob demanda (VOD) acessível via Smart TV, celular e computador.

---

## 🎯 Proposta do Projeto

O objetivo deste projeto é utilizar o **Stremio** como cliente multiplataforma e atuar como uma ponte (**microsserviço HTTP**) que:
1. **Organiza o catálogo pessoal** mapeando arquivos do TeraBox.
2. **Enriquece metadados automaticamente** integrando-se ao ecossistema do Stremio (Cinemeta / Metahub) para exibir capas, banners, sinopses e legendas sem necessidade de hospedar imagens.
3. **Resolve streams sob demanda** extraindo links diretos temporários do TeraBox no momento em que o usuário inicia a reprodução, com suporte a cache em memória e proteção por token privado.

---

## ✨ Funcionalidades

* **Catálogo Privado:** Aba exclusiva na tela inicial do Stremio exibindo apenas os títulos disponíveis na sua nuvem.
* **Integração Universal:** Funciona em qualquer página de filme/série do Stremio desde que o título esteja mapeado no catálogo.
* **Cache de Links:** Armazena links diretos temporários em memória para evitar requisições excessivas e acelerar o início do vídeo.
* **Acesso Protegido:** Endpoints isolados por um token secreto na URL para impedir uso não autorizado da sua conta/banda.
* **Metadados Automáticos:** Suporte nativo a pôsteres e backgrounds via Metahub/Cinemeta e sincronização com addons externos de legendas (como OpenSubtitles).

---

## 🛠️ Tecnologias Utilizadas

* **Node.js** (v18+)
* **stremio-addon-sdk** — Protocolo oficial para construção de addons do Stremio
* **Express** — Roteamento HTTP e camada de autenticação por token
* **Axios** — Comunicação com os endpoints do TeraBox
---

## 🚀 Como Configurar e Executar

### 1. Pré-requisitos
* **Node.js** instalado (versão 18 ou superior).
* Conta ativa no **TeraBox** com o cookie de sessão `ndus`.
* Aplicativo **Stremio** instalado.

### 2. Instalação
Clone o repositório e instale as dependências:

```bash
git clone terabox-stremio-addon
cd terabox-stremio-addon
npm install
```

### 3. Configuração das Variáveis de Ambiente
Crie um arquivo `.env` na raiz do projeto com base no arquivo
`.env.example`:

```env
PORT=7000
TERABOX_NDUS=seu_cookie_ndus_aqui
SECRET_TOKEN=seu_token_secreto_aqui
```

> ⚠️ **Importante:** Nunca faça commit do arquivo `.env` nem exponha seu cookie `ndus` ou `SECRET_TOKEN` em repositórios públicos.

### 4. Mapeando o Catálogo (`catalog.json`)
Copie `catalog.example.json` para `catalog.json` e preencha seus títulos. O
arquivo `catalog.json` é ignorado pelo Git porque contém links privados do
TeraBox.

Adicione seus títulos no arquivo `catalog.json` vinculando o ID do IMDb ao link de compartilhamento no TeraBox:

```json
[
  {
    "imdbId": "tt0133093",
    "name": "Matrix (1999)",
    "quality": "1080p Dublado",
    "shareUrl": "https://terabox.com/s/1SeuLinkDeCompartilhamento"
  }
]
```

### 5. Executando o Servidor
Inicie a aplicação:

```bash
node index.js
```

O terminal exibirá a URL de instalação do manifesto:
```text
http://127.0.0.1:7000/SEU_TOKEN_SECRETO/manifest.json
```

### 6. Instalando no Stremio
1. Abra o **Stremio** e acesse a aba **Addons** (ícone de quebra-cabeça).
2. Cole a URL gerada acima na barra de busca superior e pressione **Enter**.
3. Clique em **Instalar**.

---

## 🗂️ Padrão Recomendado de Organização no TeraBox

Para um passo a passo de configuração e instalação no Stremio, consulte o
[guia de uso do addon](docs/como-usar-no-stremio.md).

Para facilitar futuras automações de indexação automática, recomenda-se organizar os arquivos na nuvem seguindo o padrão:

```text
/StremioAcervo/
├── Filmes/
│   └── Matrix (1999) [tt0133093] - 1080p Dublado.mp4
└── Series/
    └── Nome da Serie (Ano) [tt0000000]/
        └── Temporada 01/
            └── S01E01 - Nome do Episodio.mp4
```

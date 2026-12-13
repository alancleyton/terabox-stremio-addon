# Como usar o addon TeraBox no Stremio

Este guia mostra como configurar e instalar o addon privado do TeraBox no
Stremio.

## Pré-requisitos

- Node.js 18 ou superior;
- uma conta do TeraBox;
- o cookie de sessão `ndus` do TeraBox;
- o Stremio instalado no computador, celular ou Smart TV.

## 1. Instale as dependências

Na raiz do projeto, execute:

```bash
npm install
```

## 2. Configure as variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Edite o arquivo `.env`:

```env
PORT=7000
TERABOX_NDUS=seu_cookie_ndus
SECRET_TOKEN=um_token_secreto_forte
```

O cookie `ndus` pode ser encontrado nas ferramentas de desenvolvedor do
navegador, em **Application > Cookies > terabox.com**. Nunca compartilhe esse
cookie ou o arquivo `.env`.

## 3. Crie o catálogo

Copie o catálogo de exemplo:

```bash
cp catalog.example.json catalog.json
```

Edite `catalog.json` com seus filmes:

```json
[
  {
    "imdbId": "tt0133093",
    "name": "Matrix (1999)",
    "quality": "1080p Dublado",
    "shareUrl": "https://terabox.com/s/SEU_LINK"
  }
]
```

Campos obrigatórios:

- `imdbId`: identificador do filme no IMDb, como `tt0133093`;
- `name`: nome exibido no catálogo do Stremio;
- `shareUrl`: link de compartilhamento do arquivo no TeraBox.

O campo `quality` é opcional e aparece na descrição do stream.

O arquivo `catalog.json` contém links privados e já está protegido pelo
[`.gitignore`](/home/alancleyton/terabox-stremio-addon/.gitignore).

## 4. Inicie o addon

Execute:

```bash
npm start
```

Se a configuração estiver correta, o terminal mostrará uma URL semelhante a:

```text
http://127.0.0.1:7000/um_token_secreto_forte/manifest.json
```

Mantenha o processo rodando enquanto estiver usando o addon.

## 5. Instale no Stremio

1. Abra o Stremio.
2. Acesse **Addons** pelo ícone de quebra-cabeça.
3. Cole a URL do `manifest.json` na barra de busca.
4. Pressione **Enter**.
5. Clique em **Install**.

Depois da instalação, abra **Discover > Movies** e procure o catálogo
**Acervo TeraBox**.

Ao abrir um título, o Stremio solicitará o stream ao addon. O [index.js](/home/alancleyton/terabox-stremio-addon/index.js)
localiza o filme pelo `imdbId`, e o [terabox.js](/home/alancleyton/terabox-stremio-addon/terabox.js)
consulta o TeraBox usando o `shareUrl` e o cookie `ndus`.

## 6. Cache dos links

O arquivo [terabox.js](/home/alancleyton/terabox-stremio-addon/terabox.js)
mantém os links diretos em cache por 90 minutos. Isso reduz consultas
repetidas ao TeraBox e acelera a reprodução.

Quando o link expira, o addon consulta o TeraBox novamente de forma automática.

## 7. Usar em outros dispositivos

O endereço `127.0.0.1` funciona somente no computador onde o addon está
rodando. Para usar o Stremio em uma Smart TV ou celular:

1. hospede o addon em um serviço como Render, Railway ou Fly.io;
2. configure `PORT`, `TERABOX_NDUS` e `SECRET_TOKEN` nas variáveis do serviço;
3. use o domínio público na URL do manifesto:

```text
https://seu-dominio.com/SEU_TOKEN/manifest.json
```

Não publique o cookie `ndus` nem o `SECRET_TOKEN` no código ou no repositório.

## Solução de problemas

### O servidor não inicia

Confira se o arquivo `.env` existe e contém `TERABOX_NDUS` e
`SECRET_TOKEN`. Verifique também se a porta configurada está disponível.

### O catálogo não aparece

Confirme se `catalog.json` está na raiz do projeto e contém um array JSON
válido. Cada item deve possuir `imdbId`, `name` e `shareUrl`.

### O título aparece, mas não reproduz

Verifique se o link de compartilhamento ainda está válido e se o cookie `ndus`
não expirou. Também confirme se o arquivo compartilhado possui um link direto
de vídeo disponível no TeraBox.

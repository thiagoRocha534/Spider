# Spider Som e Filme — front-end

Controle de ordens de serviço (atendimentos), contas a receber, contas a pagar,
orçamentos e produtos/estoque. Consome a API REST do repositório
`oficina-spider-backend` (Spring Boot + JWT).

## Como rodar

1. Suba o backend localmente (ver a documentação do backend). Ele responde em
   `http://localhost:8081`.
2. O front chama `/api/...` e o proxy do Vite (`vite.config.ts`) repassa para
   esse backend, sem depender de CORS. `VITE_API_URL` só é necessária para
   apontar para outra API (ver `.env.example`).
3. Instale e rode:

```shell
npm install
npm run dev
```

Entre com um usuário cadastrado no backend (o administrador é criado na
inicialização a partir das variáveis `ADMIN_*` do `.env` do backend).

## Produção (Docker)

O `Dockerfile` gera o build com Node 22 e serve o `dist/` com nginx na porta 80
do container. O nginx (`nginx/default.conf.template`) repassa `/api/*` para
`API_UPSTREAM`, então o front fala com o backend pelo mesmo domínio.

`API_UPSTREAM` é lido ao subir o container; `VITE_API_URL` entra no bundle
durante o build. O jeito mais simples na VPS é colocar o front na rede Docker
do backend e usar o nome do container dele, na porta interna 8080:

```shell
docker build -t spider-front .
docker run -d --name spider-front --restart unless-stopped \
  --network oficina-spider-backend_default \
  -e API_UPSTREAM=http://spider-backend:8080 \
  -p 127.0.0.1:8082:80 \
  spider-front
```

- A rede é a que o `docker compose` do backend cria; o prefixo é o nome da
  pasta dele (confira com `docker network ls`).
- Outra opção é `-e API_UPSTREAM=https://api.spider.com.br`, passando pelo proxy
  externo. Não use `localhost` nem `host.docker.internal:8081` no Linux: o
  backend é publicado só em `127.0.0.1` do host, inacessível de dentro do container.
- Publique o container só em `127.0.0.1` e aponte o proxy externo da VPS
  (`spider.com.br`) para ele. A porta 8080 do host é do Saito e a 8081, do
  backend.
- Para o front chamar a API direto, sem o `/api` do nginx:
  `docker build --build-arg VITE_API_URL=https://api.spider.com.br ...`. Aí o
  domínio do front precisa estar em `CORS_ORIGINS` do backend.

## Páginas

| Rota                                         | Página                                                      |
| -------------------------------------------- | ----------------------------------------------------------- |
| `/atendimentos`                              | Ordens de serviço (grid paginado, filtros, imprimir OS)     |
| `/atendimentos/novo`                         | Nova OS (`?orcamento=ID` preenche a partir de um orçamento) |
| `/atendimentos/:id`                          | Editar OS                                                   |
| `/contas-a-receber`                          | OS "A receber", com filtro por período/cliente e quitação   |
| `/contas-a-pagar`                            | Contas a pagar com status colorido (Pago/Pendente/Vencido)  |
| `/orcamentos`                                | Orçamentos; a linha abre a pré-visualização                 |
| `/orcamentos/:id`                            | Pré-visualização, imprimir e "Gerar ordem de serviço"       |
| `/orcamentos/novo`, `/orcamentos/:id/editar` | Cadastro e edição de orçamento                              |
| `/produtos`                                  | Produtos, estoque e fotos                                   |

## Regras importantes

- Todas as chamadas levam `Authorization: Bearer <token>`, exceto o login. O
  token fica no `sessionStorage`; um 401 encerra a sessão.
- A OS baixa o estoque ao salvar. Quantidade acima do estoque é permitida: o
  backend zera o produto e devolve `avisos`, mostrados na tela.
- O orçamento não mexe no estoque e, ao salvar, é recalculado com o preço atual
  dos produtos. "Gerar ordem de serviço" só preenche o formulário da OS.
- Fotos de produto são baixadas com o token (blob), nunca por `<img src>` direto.

## Tecnologias

React 19, Vite, TypeScript, Material UI + MUI X DataGrid, Tailwind CSS,
TanStack Query, Jotai, React Router e `@react-pdf/renderer` (PDF da OS e do
orçamento).

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — checagem de tipos e build de produção
- `npm run lint` — oxlint
- `npm run format` — Prettier

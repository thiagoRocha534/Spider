# Spider Som e Filme — front-end

Controle de ordens de serviço (atendimentos), contas a receber, contas a pagar,
orçamentos e produtos/estoque. Consome a API REST do repositório
`oficina-spider-backend` (Spring Boot + JWT).

## Como rodar

1. Suba o backend localmente (ver a documentação do backend). Ele responde em
   `http://localhost:8081` e libera CORS para `localhost:5173`.
2. Opcional: copie `.env.example` para `.env.local` e ajuste `VITE_API_URL`
   (padrão: `http://localhost:8081`).
3. Instale e rode:

```shell
npm install
npm run dev
```

Entre com um usuário cadastrado no backend (o administrador é criado na
inicialização a partir das variáveis `ADMIN_*` do `.env` do backend).

## Páginas

| Rota                     | Página                                                        |
| ------------------------ | ------------------------------------------------------------- |
| `/atendimentos`          | Ordens de serviço (grid paginado, filtros, imprimir OS)       |
| `/atendimentos/novo`     | Nova OS (`?orcamento=ID` preenche a partir de um orçamento)   |
| `/atendimentos/:id`      | Editar OS                                                     |
| `/contas-a-receber`      | OS "A receber", com filtro por período/cliente e quitação     |
| `/contas-a-pagar`        | Contas a pagar com status colorido (Pago/Pendente/Vencido)    |
| `/orcamentos`            | Orçamentos; a linha abre a pré-visualização                   |
| `/orcamentos/:id`        | Pré-visualização, imprimir e "Gerar ordem de serviço"         |
| `/orcamentos/novo`, `/orcamentos/:id/editar` | Cadastro e edição de orçamento            |
| `/produtos`              | Produtos, estoque e fotos                                     |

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

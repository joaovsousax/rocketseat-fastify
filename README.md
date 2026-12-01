# rocketseat-fastify

## Documentação da API

A documentação OpenAPI é gerada automaticamente a partir dos schemas Zod definidos nas rotas e schemas da aplicação.

Com a API em execução (`npm run dev`), acesse:

- **Scalar API Reference:** [http://localhost:3333/api/docs](http://localhost:3333/api/docs)
- **Especificação OpenAPI (JSON):** [http://localhost:3333/api/docs/openapi.json](http://localhost:3333/api/docs/openapi.json)

Ao adicionar ou alterar endpoints, defina os schemas de `body`, `querystring`, `params` e `response` com Zod para que a documentação seja atualizada automaticamente.

## Transcrições de vídeos

A geração de transcrições usa um agente gerenciado pelo Mastra, com o modelo `gpt-4o-mini` da OpenAI. O agente recebe a URL do vídeo e devolve a transcrição em pt-BR, que é persistida na tabela `video_transcriptions`.

Configure `OPENAI_API_KEY` no `.env` (veja `.env.example`) antes de gerar uma transcrição.

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/v1/videos/:id/transcriptions` | Gera e salva a transcrição. Retorna `404` se o vídeo não existe e `409` se ele já possui uma transcrição ativa. |
| `GET` | `/api/v1/videos/:id/transcriptions` | Retorna a transcrição ativa do vídeo (`404` quando não existe). |
| `DELETE` | `/api/v1/videos/:id/transcriptions` | Faz soft delete da transcrição (`204`), permitindo gerar uma nova depois. |

A unicidade é garantida também no banco por um índice único parcial em `video_id` para registros com `deleted_at IS NULL`.

> **Observação:** `gpt-4o-mini` é um modelo de texto: ele recebe a URL e gera o texto conforme as instruções do agente. Uma transcrição de áudio real exigiria envio do áudio do vídeo a um modelo de speech-to-text (por exemplo, `gpt-4o-mini-transcribe`).

## Testes

Os testes usam o [Node Test Runner](https://nodejs.org/api/test.html) nativo e o `app.inject()` do [Fastify](https://fastify.dev/docs/latest/Reference/Testing/) para simular requisições HTTP sem abrir uma porta real, sem dependências extras.

```bash
npm test              # executa unitários, integração e E2E
npm run test:unit     # apenas testes unitários
npm run test:integration  # integração com Fastify inject + PostgreSQL
npm run test:e2e      # fluxos completos da API com Fastify inject + PostgreSQL
npm run test:coverage # todos os testes com cobertura nativa do Node
```

### Pré-requisitos dos testes de integração e E2E

1. Copie `.env.example` para `.env` (se ainda não existir).
2. Suba o PostgreSQL com `npm run infra:up`.

Os testes criam automaticamente um banco separado com sufixo `_test` (por exemplo, `rocketseat_fastify_test`), aplicam as migrations e limpam as tabelas entre os cenários. Para usar outro banco de testes, defina a variável `TEST_DATABASE_URL`.

### Estrutura

- `src/**/*.test.ts`: testes unitários ao lado do módulo testado (funções puras e schemas Zod).
- `tests/integration`: rotas executadas com `app.inject()` contra o banco de testes.
- `tests/e2e`: fluxos completos da API executados com `app.inject()`.
- `tests/helpers`: criação do banco de testes, migrations e fixtures.

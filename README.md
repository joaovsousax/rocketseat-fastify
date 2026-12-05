# rocketseat-fastify

## Documentação da API

A documentação OpenAPI é gerada automaticamente a partir dos schemas Zod definidos nas rotas e schemas da aplicação.

Com a API em execução (`npm run dev`), acesse:

- **Scalar API Reference:** [http://localhost:3333/api/docs](http://localhost:3333/api/docs)
- **Especificação OpenAPI (JSON):** [http://localhost:3333/api/docs/openapi.json](http://localhost:3333/api/docs/openapi.json)

Ao adicionar ou alterar endpoints, defina os schemas de `body`, `querystring`, `params` e `response` com Zod para que a documentação seja atualizada automaticamente.

## Transcrições de vídeos

A geração de transcrições usa uma tool do Mastra baseada em `youtube-transcript` para buscar a legenda já pronta do vídeo e, em seguida, um agente com o modelo `openai/gpt-oss-20b` da Groq para estruturar esse texto em pt-BR de forma objetiva e clara. O conteúdo é devolvido em **Markdown** (títulos com `#`, seções com `##` e tópicos com `-`), sem gerar arquivo, e persistido na tabela `video_transcriptions`.

Configure `GROQ_API_KEY` no `.env` (veja `.env.example`) antes de gerar uma transcrição. A chave pode ser criada gratuitamente no [Groq Console](https://console.groq.com/keys).

> **Requisito:** o vídeo precisa ser do YouTube e ter legendas disponíveis. A biblioteca `youtube-transcript` usa uma API não oficial do YouTube, então vídeos sem legenda ou bloqueios temporários podem falhar.

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/v1/videos/:id/transcriptions` | Gera e salva a transcrição. Retorna `404` se o vídeo não existe e `409` se ele já possui uma transcrição ativa. |
| `GET` | `/api/v1/videos/:id/transcriptions` | Retorna a transcrição ativa do vídeo (`404` quando não existe). |
| `DELETE` | `/api/v1/videos/:id/transcriptions` | Faz soft delete da transcrição (`204`), permitindo gerar uma nova depois. |

A unicidade é garantida também no banco por um índice único parcial em `video_id` para registros com `deleted_at IS NULL`.

> **Observação:** a tool entrega a transcrição pronta ao modelo; a Groq não faz speech-to-text. Ela apenas organiza o texto em seções e tópicos, corrigindo pontuação e repetições sem inventar informações. Para gerar legendas de um áudio sem legenda existente, seria necessário enviar o áudio a um modelo de speech-to-text (por exemplo, `whisper-large-v3-turbo` da própria Groq).

## Capítulos de vídeos

A geração de capítulos também usa a tool baseada em `youtube-transcript`, mas aproveita as marcações de tempo da legenda. O texto com os tempos é enviado ao modelo `openai/gpt-oss-20b` da Groq, que identifica os temas do vídeo e devolve os capítulos em **texto puro**, um por linha, seguindo o tempo de reprodução do player (como os capítulos do YouTube):

```text
00:00 Introdução
15:00 Novo tópico
25:00 Encerramento
```

Cada linha usa o formato `MM:SS Título` e, em vídeos com uma hora ou mais, `HH:MM:SS Título`. O primeiro capítulo sempre começa em `00:00` e os tempos ficam em ordem crescente. Os capítulos são persistidos na tabela `video_chapters` como texto.

Assim como nas transcrições, cada vídeo pode ter apenas um conjunto de capítulos ativo. A geração retorna `409` quando já existem capítulos ativos, e o `DELETE` faz soft delete para permitir uma nova geração.

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/v1/videos/:id/chapters` | Gera e salva os capítulos. Retorna `404` se o vídeo não existe e `409` se ele já possui capítulos ativos. |
| `GET` | `/api/v1/videos/:id/chapters` | Lista os capítulos ativos do vídeo (`404` quando não existem). |
| `DELETE` | `/api/v1/videos/:id/chapters` | Faz soft delete dos capítulos (`204`), permitindo gerar novos depois. |

A unicidade também é garantida no banco por um índice único parcial em `video_id` para registros com `deleted_at IS NULL`.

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

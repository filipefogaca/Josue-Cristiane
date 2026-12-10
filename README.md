# Chá de Panela — Josué & Cristhiane

Site de lista de presentes para o chá de panela de Josué e Cristhiane. Os convidados escolhem e reservam um presente **sem criar conta**, e os noivos gerenciam tudo em um **painel privado**.

## Funcionalidades

**Para os convidados (página pública)**

- Lista de presentes em cards, com foto, descrição, categoria, preço e link para a loja.
- Busca por nome e filtro por categoria.
- Reserva sem cadastro: o convidado informa só o nome e recebe um código para cancelar depois, se precisar.
- Cada presente aparece apenas como "Disponível" ou "Reservado". O nome de quem reservou nunca é exibido publicamente.
- A página rola sozinha, devagar, até a lista de presentes, e para no primeiro toque (respeita a opção "reduzir movimento" do aparelho).

**Para os noivos (painel em `/admin`)**

- Login por e-mail e senha, sem cadastro público.
- Criar, editar, excluir e reordenar presentes, com upload de foto.
- Gerenciar categorias.
- Ver quem reservou cada presente e liberar uma reserva.
- Importar vários presentes de uma vez por CSV.

## Tecnologias

- [TanStack Start](https://tanstack.com/start) (React 19, TanStack Router e Query) com Vite
- [Supabase](https://supabase.com): banco PostgreSQL, autenticação e armazenamento de fotos
- Tailwind CSS v4 e componentes [shadcn/ui](https://ui.shadcn.com) (Radix)
- Zod para validação, Vitest para testes
- Publicação na [Vercel](https://vercel.com)

## Segurança e privacidade

- Visitantes só leem os campos públicos. Os nomes de quem reservou ficam em tabela privada, protegida por Row Level Security no banco (não apenas escondidos na tela).
- A reserva é atômica: dois convidados não conseguem reservar o mesmo presente ao mesmo tempo.
- O código de cancelamento tem 256 bits de aleatoriedade, e só o hash SHA-256 dele é guardado.
- Todas as ações administrativas verificam o papel `admin` no servidor e no banco.
- O bucket de fotos é privado. As imagens são entregues por links temporários (1 hora) gerados no servidor.
- A chave secreta do Supabase (`SUPABASE_SERVICE_ROLE_KEY`) é usada **somente no servidor**.

## Rodando no seu computador

### Pré-requisitos

- [Bun](https://bun.sh) (o projeto usa `bun.lock`)
- Um projeto Supabase seu, gratuito. Para desenvolver, use um projeto **separado** do que está em produção.

### Passo a passo

1. Clone o repositório e instale as dependências:

   ```sh
   git clone https://github.com/filipefogaca/Josue-Cristiane.git
   cd Josue-Cristiane
   bun install
   ```

2. Prepare o banco no Supabase: abra **SQL Editor**, cole todo o conteúdo de [`supabase/setup.sql`](supabase/setup.sql) e execute. Ele cria as tabelas, as políticas de segurança, as funções de reserva e cancelamento e o bucket `gift-images`.

3. Crie as variáveis de ambiente. Copie o modelo e preencha com os valores de **Project Settings > API Keys** do Supabase:

   ```sh
   cp .env.example .env
   ```

   | Variável                        | O que é                                                                        |
   | ------------------------------- | ------------------------------------------------------------------------------ |
   | `SUPABASE_URL`                  | URL do projeto                                                                 |
   | `SUPABASE_PUBLISHABLE_KEY`      | Chave publishable (começa com `sb_publishable_`)                               |
   | `SUPABASE_SERVICE_ROLE_KEY`     | Chave secreta (`sb_secret_...`). **Só no servidor, nunca com prefixo `VITE_`** |
   | `VITE_SUPABASE_URL`             | Mesma URL, lida pelo navegador                                                 |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Mesma chave publishable, lida pelo navegador                                   |

4. Crie o primeiro administrador: em **Authentication > Users** do Supabase, crie uma conta com e-mail e senha (marque _Auto Confirm User_). Depois, edite o e-mail em [`supabase/make-admin.sql`](supabase/make-admin.sql) e execute no SQL Editor. Para um segundo administrador, repita o processo com outro e-mail.

5. Inicie o servidor de desenvolvimento:

   ```sh
   bun run dev
   ```

   O site abre em `http://localhost:5173`, e o painel dos noivos em `/admin`.

### Comandos úteis

| Comando          | O que faz                                      |
| ---------------- | ---------------------------------------------- |
| `bun run dev`    | Servidor de desenvolvimento                    |
| `bun run build`  | Build de produção (gera a saída para a Vercel) |
| `bun run test`   | Roda os testes                                 |
| `bun run lint`   | Verifica o estilo do código                    |
| `bun run format` | Formata o código com Prettier                  |

## Importar presentes por CSV

No painel, use o botão de importar. O arquivo precisa de cabeçalho e aceita vírgula ou ponto e vírgula como separador:

```csv
nome;categoria;descricao;preco;url;foto
Jogo de panelas;Cozinha;Antiaderente, 5 peças;349,90;https://loja.exemplo/panelas;
```

- Obrigatórias: `nome` e `categoria`. Opcionais: `descricao`, `preco`, `url` e `foto`.
- Categorias novas são criadas automaticamente.
- Linhas repetidas (mesmo nome e mesma URL) são ignoradas, e as linhas com erro são mostradas antes de salvar.

## Estrutura do projeto

```
src/
├── routes/              Páginas (roteamento por arquivos)
│   ├── index.tsx          Página pública com a lista de presentes
│   ├── auth.tsx           Login dos noivos
│   ├── reset-password.tsx Redefinição de senha
│   └── _authenticated/    Área protegida (painel /admin)
├── components/
│   ├── gift/              Card, reserva e cancelamento
│   ├── admin/             Importação por CSV
│   └── ui/                Componentes base (shadcn/ui)
├── lib/registry/        Regras de negócio: funções de servidor, schemas Zod, consultas
├── integrations/supabase/  Clientes do Supabase (navegador e servidor) e autenticação
├── hooks/               Hooks (rolagem automática, detecção de celular)
└── test/                Testes
```


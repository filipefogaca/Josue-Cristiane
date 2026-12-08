# Publicar na Vercel com Supabase próprio

Tudo abaixo é feito uma vez. Tempo estimado: 30 a 40 minutos.

## 1. Supabase (banco, login e fotos)

1. Em supabase.com, **New project**. Escolha um nome, uma senha forte para o banco (guarde) e a região **South America (São Paulo)**.
2. Abra **SQL Editor > New query**, cole **todo** o conteúdo de `supabase/setup.sql` e clique **Run**. Deve terminar com "Success".
3. Vá em **Authentication > Users > Add user > Create new user**. Informe o e-mail e a senha de um dos noivos e marque **Auto Confirm User**.
4. Volte ao **SQL Editor**, abra `supabase/make-admin.sql`, troque o e-mail pelo e-mail do passo 3 e clique **Run**. A tabela final deve mostrar o e-mail com o papel `admin`.
5. **Authentication > Sign In / Providers** (ou "Providers"): desligue **Allow new users to sign up**. Assim ninguém além de você cria conta.
6. Anote as chaves em **Project Settings > API Keys** (ou **API**):
   - **Project URL**
   - **Publishable key** (começa com `sb_publishable_`; no layout antigo é a `anon`)
   - **Secret key** (começa com `sb_secret_`; no layout antigo é a `service_role`). Esta é secreta: não coloque em chat, e-mail nem no GitHub.

Para o segundo noivo, repita os passos 3 e 4 com o outro e-mail.

## 2. GitHub

1. Crie um repositório **privado** no GitHub.
2. Envie o conteúdo desta pasta (sem `node_modules`). O `.env` já está no `.gitignore`, então as chaves não sobem.

## 3. Vercel

1. Em vercel.com, **Add New > Project** e importe o repositório.
2. Deixe o build como está (a Vercel detecta sozinha). Se pedir um "Framework Preset", escolha **Other**.
3. Em **Environment Variables**, cadastre as 5 variáveis (valores do passo 1.6):

   | Nome | Valor |
   |---|---|
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_PUBLISHABLE_KEY` | Publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key |
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key |

4. Clique **Deploy**. Ao terminar, anote o endereço (ex.: `https://nosso-cha.vercel.app`).

## 4. Voltar ao Supabase (necessário para "esqueci minha senha")

**Authentication > URL Configuration**:
- **Site URL**: o endereço da Vercel.
- **Redirect URLs**: adicione `https://SEU-ENDERECO.vercel.app/**`.

## 5. Teste final

1. Abra o site: a lista pública deve carregar (vazia no começo).
2. Entre em `/auth` com a conta do noivo e abra o painel.
3. Crie uma categoria e um presente de teste, envie uma foto, reserve como visitante, cancele e apague os testes.

## Se você já tinha presentes cadastrados na Lovable

Os dados e as fotos do projeto antigo **não** vêm junto com o código. Não apague o projeto da Lovable até conferir tudo no novo. Dá para recriar pelo painel (há importação por CSV) e reenviar as fotos.

## Atenção

- No plano gratuito do Supabase, projetos sem uso por cerca de 1 semana são pausados. Antes do dia do chá, confirme que o site está no ar (ou use o plano pago).
- Se você desconectar o repositório da Lovable, mudanças feitas lá deixam de chegar aqui.

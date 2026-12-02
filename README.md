# Ideias Maravilha — site v2

Site (Vite + React) e gestão em `/admin`, com dados no Supabase (fotos, categorias, avaliações).

## Estrutura

```
index.html, src/site/     site público (rotas: /, /madeira, /madeira/:categoria, /epoxi, /avaliacoes, /contacto)
admin/index.html, src/admin/   gestão (login Supabase Auth): Fotos, Avaliações, Categorias, Importar
src/lib/                  configuração, cliente Supabase, camada de dados (api.js)
supabase/schema.sql       tabelas, regras de segurança (RLS), bucket de imagens
supabase/create-admin.sql dar acesso de gestão a uma conta
```

Nenhum segredo está no código: o site só usa a chave pública `anon`. Quem pode escrever é decidido pelas regras RLS no Supabase (tabela `admins`).

## Instalação (uma vez)

1. Supabase: abrir **SQL Editor**, colar `supabase/schema.sql`, **Run**. Se existir a tabela `reviews` do site antigo, é guardada como `reviews_legacy` e as avaliações são copiadas para a nova.
2. **Authentication → Sign In / Providers**: desativar "Allow new users to sign up".
3. **Authentication → Users → Add user**: email + palavra-passe do Marco, com "Auto Confirm User".
4. SQL Editor: executar `supabase/create-admin.sql` com o email certo.
5. A URL e a chave pública estão em `.env.production` (são públicas por natureza). Supabase → **Settings → API Keys → Legacy API keys**: desativar as chaves antigas (anon/service_role JWT), que foram expostas no site antigo.
6. Entrar em `/admin`, separador **Importar**: importar as fotos do site antigo.
7. Depois de confirmar que está tudo no site, apagar as pastas antigas de imagens (`img*`, `Page_*`) do repositório.

## Desenvolvimento

```
npm install
npm run dev                                   # com Supabase (.env.local)
VITE_MOCK=1 LEGACY_DIR=../site npm run dev    # demonstração sem Supabase, com as fotos antigas locais
npm run build
```

## Fotos

As fotos são preparadas no navegador antes do envio: HEIC convertido, rotação corrigida, foto grande com 1600 px no lado maior (WebP, ou JPEG no Safari antigo) e miniatura com 480 px no lado menor. As grelhas carregam só miniaturas.

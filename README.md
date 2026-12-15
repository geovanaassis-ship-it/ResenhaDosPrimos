# Resenha dos Primos

Site da viagem e reunião da família (13 a 15 de novembro de 2027). A família acessa por um único link, sem login.
Só a administradora edita, depois de entrar com a senha.

**Tecnologia:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Supabase (Postgres + Storage), hospedado na Vercel.

---

## O que o site faz

| Seção | Para a família | Para a administradora |
|---|---|---|
| Início | Contador regressivo, orçamento, arrecadado, falta arrecadar, parcelas pagas, próximo vencimento, participantes | Mensagem de boas-vindas, datas e local (em *Administração*) |
| A Chácara | Galeria com foto principal, ampliação e navegação entre fotos, comodidades, regras, check-in/out, link do Airbnb | Editar todos os campos, enviar fotos, adicionar foto por link, escolher foto principal, excluir |
| Financeiro | Orçamento, três formas de divisão lado a lado, indicadores, gráficos, tabela de parcelas | Despesas (com histórico automático), cenários, cenário oficial, pagamentos |
| Participantes | Lista e histórico individual de parcelas | Cadastrar, editar, excluir, valor manual, marcar parcela paga |
| Alimentação e compras | Cardápio por dia e refeição, lista de compras, orçamento gasto/disponível | Pratos, itens, preços, status, orçamento de alimentação |
| Programação | Linha do tempo por dia | Atividades, horários, responsáveis, títulos dos dias |
| Divisão de tarefas | Tarefas por categoria e status | Cadastrar e atualizar |
| Jogos e brincadeiras | Sugestões com materiais, responsável e horário | Cadastrar e editar |
| Galeria da família | Fotos por álbum e data, com ampliação | Álbuns, envio de fotos, legendas, datas, exclusão |

### Como os cálculos funcionam

- Todo dinheiro é guardado em **centavos** (números inteiros). Não há arredondamento com casas decimais.
- Ao dividir R$ 9.085,00 por 29 pessoas, 17 pessoas pagam R$ 313,28 e 12 pagam R$ 313,27. A soma fecha **exatamente** em R$ 9.085,00.
- Cada valor individual é dividido em parcelas do mesmo jeito: R$ 454,25 em 10× vira 5 parcelas de R$ 45,43 e 5 de R$ 45,42.
- Quando o orçamento ou a quantidade de pagantes muda, todos os cenários e os valores dos participantes são recalculados na hora.
- Os pagamentos quitam as parcelas em ordem (1ª, 2ª…). Uma parcela vencida e não quitada aparece como **atrasada**.
- Os vencimentos são mensais a partir da data configurada em *Administração* (padrão: 10/01/2027).
- O valor de cada participante vem do cenário dele. Se ele não tiver cenário, vem do **cenário oficial**. Também é possível definir um valor manual.
- Participantes marcados como "não pagante" ficam fora da divisão. A regra para crianças ainda está em aberto, e essa opção serve para isso.

### Segurança

- A senha **não fica no código**. O servidor guarda só um *hash* scrypt dela (`ADMIN_PASSWORD_HASH`).
- Depois do login, o servidor cria um cookie `HttpOnly` assinado (JWT, `ADMIN_SESSION_SECRET`), válido por 14 dias.
- **Toda** gravação passa por uma Server Action que confere a sessão no servidor (`requireAdmin()`) antes de usar a chave secreta do Supabase.
- No banco, o RLS (Row Level Security) está ativo em todas as tabelas. A chave pública só consegue **ler**. Inserir, alterar ou excluir com ela é recusado pelo próprio Postgres.
- Fotos: o navegador só envia arquivos com uma URL assinada gerada pelo servidor depois de conferir a sessão.
- Há limite de 5 tentativas de senha a cada 15 minutos e o site pede aos buscadores para não indexá-lo.

> Os dados financeiros são visíveis para quem tiver o link, como foi pedido (a família acompanha tudo). Não compartilhe o link fora da família.

---

## Publicação, passo a passo

### 1. Criar o banco no Supabase

1. Crie uma conta em <https://supabase.com> e clique em **New project**. Escolha a região *South America (São Paulo)*.
2. No projeto, abra **SQL Editor > New query**.
3. Copie todo o conteúdo de [`supabase/migrations/0001_schema.sql`](supabase/migrations/0001_schema.sql), cole e clique em **Run**.
4. Faça o mesmo com [`supabase/seed.sql`](supabase/seed.sql). Ele cria os três cenários, o orçamento inicial (R$ 4.085,00 + R$ 5.000,00), as datas da viagem e o link do anúncio.
5. Confira em **Storage** se o bucket **`fotos`** foi criado como *public*. Se não aparecer, crie-o manualmente com esse nome e marque *Public bucket*. **Não** crie políticas de escrita: os envios usam URLs assinadas pelo servidor.
6. Em **Project Settings > API** (ou **API Keys**), copie:
   - a **Project URL**, que vai em `NEXT_PUBLIC_SUPABASE_URL`;
   - a chave **anon / publishable**, que vai em `NEXT_PUBLIC_SUPABASE_ANON_KEY`;
   - a chave **service_role / secret**, que vai em `SUPABASE_SERVICE_ROLE_KEY`. Ela é secreta: nunca a cole em lugar público.

### 2. Criar a senha administrativa

No seu computador, com Node.js 20.9 ou mais recente, dentro da pasta do projeto:

```bash
npm install
```

```bash
npm run hash-password -- "escolha-uma-senha-forte"
```

O comando mostra duas linhas, `ADMIN_PASSWORD_HASH=...` e `ADMIN_SESSION_SECRET=...`. Guarde as duas.
A senha em si não é salva em nenhum lugar: se esquecer, gere um novo hash e troque a variável na Vercel.

### 3. Publicar na Vercel

1. Acesse <https://vercel.com>, entre com o GitHub e clique em **Add New > Project**.
2. Importe o repositório `ResenhaDosPrimos`. A Vercel detecta o Next.js sozinha.
3. Em **Environment Variables**, cadastre as 5 variáveis (as mesmas de [`.env.example`](.env.example)):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`.
4. Clique em **Deploy**. Em cerca de 1 minuto o site fica no ar em um endereço como `resenha-dos-primos.vercel.app`.
5. Se quiser um nome mais fácil, vá em **Settings > Domains** e altere o subdomínio `.vercel.app` (gratuito) ou conecte um domínio próprio.

Ao mudar uma variável depois, faça um novo deploy (**Deployments > ⋯ > Redeploy**) para ela valer.

### 4. Primeiros passos como administradora

1. Abra `seu-site/admin` (ou toque no cadeado no topo da tela) e entre com a senha.
2. **A Chácara:** clique em *Editar informações* e preencha com os dados do anúncio. Envie as fotos ou cole os links das imagens.
3. **Participantes:** cadastre a família. A ordem de cadastro define quem recebe o centavo extra quando a divisão não é exata.
4. **Financeiro:** confira os três cenários e clique em **Tornar oficial** no escolhido.
5. **Administração:** confirme a data do primeiro vencimento.
6. Compartilhe o link principal no grupo da família.

### Sobre o anúncio do Airbnb

O Airbnb não oferece uma forma oficial de importar os dados e as fotos de um anúncio, e copiar o conteúdo de forma automática vai contra os termos de uso dele.
Por isso **nenhuma informação do imóvel foi inventada nem importada**: os campos começam vazios (só o link do anúncio já vem salvo) e são preenchidos pela administradora.
Campos vazios não aparecem para a família.

---

## Desenvolvimento local

```bash
cp .env.example .env.local
```

Preencha o `.env.local` e rode:

```bash
npm run dev
```

Comandos úteis:

| Comando | O que faz |
|---|---|
| `npm test` | Testes dos cálculos financeiros (cenários, centavos, parcelas, atrasos) |
| `npm run typecheck` | Verificação de tipos TypeScript |
| `npm run lint` | ESLint |
| `npm run build` | Build de produção |

## Estrutura

```
src/
  app/                 páginas (uma pasta por seção) e actions.ts (todas as gravações)
  components/          componentes reutilizáveis (navegação, formulários, galeria, gráficos)
  lib/
    money.ts           dinheiro em centavos: divisão exata, formatação e leitura de valores
    finance.ts         cenários, plano de cada participante, parcelas e status
    entities.ts        campos de cada cadastro (usados no formulário e validados no servidor)
    parse-form.ts      validação dos formulários no servidor
    auth.ts            sessão da administradora (cookie assinado)
    data.ts            leituras do banco (somente leitura, chave pública)
supabase/
  migrations/0001_schema.sql   tabelas, RLS, histórico automático do orçamento, bucket de fotos
  seed.sql                     dados iniciais
scripts/hash-password.ts       gera o hash da senha
```

### Tabelas

`trip_settings` (viagem), `scenarios` (divisões), `budget_items` + `budget_history` (orçamento e histórico),
`participants`, `payments`, `property` + `property_photos` (chácara), `meals`, `shopping_items`,
`schedule_items` + `day_notes` (programação), `tasks`, `games`, `albums` + `gallery_photos`.

As parcelas não ficam gravadas uma a uma. Elas são calculadas a cada acesso a partir do valor do participante, da quantidade de parcelas do cenário e da data do primeiro vencimento.
Assim, uma mudança no orçamento nunca deixa parcelas antigas com valores desatualizados. Os **pagamentos**, esses sim, ficam gravados com valor, data, número da parcela e observações.

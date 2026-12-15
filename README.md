# Resenha dos Primos

Site da viagem e reunião da família (13 a 15 de novembro de 2027). A família acessa por um único link, sem login.
Só a administradora edita, depois de entrar com a senha.

**Tecnologia:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Postgres (Neon, pelo Marketplace da Vercel) + Vercel Blob (fotos), tudo hospedado na Vercel.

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
- Participantes marcados como "não pagante" ficam fora da divisão. A regra para crianças ainda está e### Segurança

- A senha **não fica no código** nem no navegador. Ela fica só em uma variável de ambiente do servidor na Vercel (`ADMIN_PASSWORD`, marcada como *Sensitive*). Se preferir, guarde apenas um *hash* scrypt dela em `ADMIN_PASSWORD_HASH` (veja abaixo).
- Depois do login, o servidor cria um cookie `HttpOnly` assinado (JWT), válido por 14 dias. O JavaScript da página não consegue lê-lo.
- **Toda** gravação (cadastros, pagamentos, fotos, configurações) é uma Server Action que confere a sessão no servidor (`requireAdmin()`) antes de tocar no banco. Uma chamada sem sessão recebe "Acesso negado" e nada é gravado.
- O banco não tem nenhuma chave pública: só o servidor conhece o endereço de conexão (`DATABASE_URL`), e o navegador nunca fala com o banco diretamente. Todas as consultas usam parâmetros (sem SQL montado com texto do usuário) e os nomes de tabelas e campos passam por uma lista fixa.
- Fotos: o arquivo vai para o servidor, que confere a sessão, verifica tipo e tamanho (até 4 MB, já reduzido no navegador) e só então grava no Vercel Blob. Ao excluir uma foto, o arquivo também é apagado do Blob.
- Há limite de 5 tentativas de senha a cada 15 minutos e o site pede aos buscadores para não indexá-lo.

> Os dados financeiros são visíveis para quem tiver o link, como foi pedido (a família acompanha tudo). As fotos ficam em endereços públicos, mas difíceis de adivinhar. Não compartilhe o link fora da família.

---

## Publicação na Vercel, passo a passo

Tudo é feito no painel da Vercel. Não é preciso criar conta em outro serviço nem rodar comandos.

### 1. Importar o projeto

1. Acesse <https://vercel.com>, entre com o GitHub e clique em **Add New > Project**.
2. Importe o repositório `ResenhaDosPrimos`. A Vercel detecta o Next.js sozinha.
3. Em **Environment Variables**, cadastre `ADMIN_PASSWORD` com a senha que você vai usar (no mínimo 8 caracteres) e marque **Sensitive**.
4. Clique em **Deploy**. O site vai abrir com um aviso de que o banco ainda não está configurado. É normal: o próximo passo resolve.

### 2. Criar o banco de dados (Neon Postgres)

1. No projeto, abra a aba **Storage** e clique em **Create Database**.
2. Escolha **Neon** (Serverless Postgres), aceite o plano **Free** e a região mais próxima (por exemplo *São Paulo* ou *Washington, D.C.*).
3. Na tela seguinte, conecte o banco ao projeto, marcando os ambientes *Production* e *Preview*.
   A Vercel cria sozinha a variável `DATABASE_URL`.

Não é preciso rodar nenhum SQL: no primeiro acesso, o site cria as tabelas e os dados iniciais (os três cenários,
o orçamento de R$ 4.085,00 + R$ 5.000,00, as datas da viagem e o link do anúncio).

### 3. Criar o armazenamento de fotos (Vercel Blob)

1. Ainda em **Storage**, clique em **Create Database** de novo e escolha **Blob**.
2. Dê um nome (por exemplo `fotos-resenha`) e escolha o acesso **Public**.
3. Conecte ao projeto. A Vercel cria sozinha a credencial do Blob (`BLOB_READ_WRITE_TOKEN`).

### 4. Publicar de novo

Vá em **Deployments**, clique nos **⋯** do último deploy e em **Redeploy**. As variáveis novas só valem depois disso.
Em cerca de 1 minuto o site fica no ar em um endereço como `resenha-dos-primos.vercel.app`.

- Para um nome mais fácil, vá em **Settings > Domains** e altere o subdomínio `.vercel.app` (gratuito) ou conecte um domínio próprio.
- Em **Settings > Git**, confira se a *Production Branch* é `main`.

**Trocar a senha:** altere `ADMIN_PASSWORD` em **Settings > Environment Variables** e faça um *Redeploy*. As sessões abertas com a senha antiga deixam de valer.

**Opcional, guardar só o hash da senha:** com Node.js 20.9 ou mais recente, dentro da pasta do projeto, rode `npm install` e depois:

```bash
npm run hash-password -- "sua-senha"
```

Cadastre a linha `ADMIN_PASSWORD_HASH=...` que aparecer no lugar de `ADMIN_PASSWORD`.

### 5. Primeiros passos como administradora

1. Abra `seu-site/admin` (ou toque no cadeado no topo da tela) e entre com a senha.
2. **A Chácara:** clique em *Editar informações* e preencha com os dados do anúncio. Envie as fotos ou cole os links das imagens.
3. **Participantes:** cadastre a família. A ordem de cadastro define quem recebe o centavo extra quando a divisão não é exata.
4. **Financeiro:** confira os três cenários e clique em **Tornar oficial** no escolhido.
5. **Administração:** confirme a data do primeiro vencimento.
6. Compartilhe o link principal no grupo da família.

### Limites dos planos gratuitos

Para 29 pessoas, os planos gratuitos sobram. O Neon Free oferece 0,5 GB de banco, e os dados do site ocupam poucos MB.
No Blob, as fotos são reduzidas para no máximo 2000 px antes do envio (cerca de 300 a 600 KB cada), então centenas de fotos cabem com folga. Os limites atuais aparecem na aba **Usage** da Vercel.

e o link principal no grupo da família.

### Sobre o anúncio do Airbnb

O Airbnb não oferece uma forma oficial de importar os dados e as fotos de um anúncio, e copiar o conteúdo de forma automática vai contra os termos de uso dele.
Por isso **nenhuma informação do imóvel foi inventada nem importada**: os campos começam vazios (só o link do anúncio já vem salvo) e são preenchidos pela administradora.
Campos vazios não aparecem para a família.

---

## Desenvolvimento local

Precisa de um Postgres (local ou o próprio Neon) e, para enviar fotos, de um Blob store.

```bash
cp .env.example .env.local
```

Preencha o `.env.local` (ou, com a Vercel CLI, baixe as variáveis do projeto com `vercel env pull .env.local`) e rode:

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
    auth.ts            senha e sessão da administradora (cookie assinado)
    db.ts              conexão com o Postgres e criação automática das tabelas
    schema-sql.ts      tabelas, gatilhos (histórico do orçamento) e dados iniciais
    data.ts            leituras do banco
scripts/hash-password.ts       gera o hash da senha (opcional)
```

### Tabelas

`trip_settings` (viagem), `scenarios` (divisões), `budget_items` + `budget_history` (orçamento e histórico),
`participants`, `payments`, `property` + `property_photos` (chácara), `meals`, `shopping_items`,
`schedule_items` + `day_notes` (programação), `tasks`, `games`, `albums` + `gallery_photos`.

As parcelas não ficam gravadas uma a uma. Elas são calculadas a cada acesso a partir do valor do participante, da quantidade de parcelas do cenário e da data do primeiro vencimento.
Assim, uma mudança no orçamento nunca deixa parcelas antigas com valores desatualizados. Os **pagamentos**, esses sim, ficam gravados com valor, data, número da parcela e observações.

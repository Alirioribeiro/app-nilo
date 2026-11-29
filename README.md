# Nilo — ValuAporte B3

Aplicação web/PWA de organização financeira, análise de investimentos e educação. React, TypeScript, Vite, Express, Drizzle e PostgreSQL. O modo visitante não exige login; a sincronização e as publicações/curtidas compartilhadas exigem autenticação Google via Firebase.

## 1. Instalação

- Node.js **22.18.0 ou superior** (recomendado Node 22 LTS atualizado), npm e PostgreSQL.
- Extraia o ZIP em uma pasta nova. Não use o diretório antigo de `node_modules`.
- Copie `.env.example` para `.env` (`cp .env.example .env` no Linux/macOS ou `Copy-Item .env.example .env` no PowerShell). Preencha suas configurações locais.

```bash
node --version
npm ci
npm run db:push
npm run dev
```

Abra `http://localhost:3000`. O Express serve tanto o frontend (Vite em desenvolvimento) quanto a API. Para produção:

```bash
npm run build
npm start
```

Não publique somente `dist` em uma hospedagem estática se precisar de conta, banco ou comunidade: as rotas `/api/*` precisam do servidor Express. `npm run preview` serve apenas o frontend gerado, não a API.

### PostgreSQL

Crie um banco e um usuário próprios do Nilo, por exemplo:

```sql
CREATE ROLE nilo LOGIN PASSWORD 'SUBSTITUA_POR_UMA_SENHA_SEGURA';
CREATE DATABASE nilo OWNER nilo;
```

Configure `DATABASE_URL=postgresql://nilo:SUA_SENHA@localhost:5432/nilo`. Codifique caracteres especiais da senha na URL. Alternativamente, o servidor aceita `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`; para o Drizzle, também `SQL_ADMIN_USER` e `SQL_ADMIN_PASSWORD`. Prefira uma URL única para evitar divergências. Execute `npm run db:push` para aplicar o esquema; faça backup do banco antes de aplicar alterações em uma base existente e revise a proposta do Drizzle, sem confirmar remoções inesperadas. Para conexões remotas use TLS conforme o provedor.

O novo esquema acrescenta `user_states.version` (default 1 para registros existentes) e `community_likes` (chave primária composta `user_id, post_id`, ambos com FK `ON DELETE CASCADE`). `community_posts.likes` permanece como total histórico anterior; o contador retornado é esse total mais a quantidade de curtidas individuais atuais. Não é possível reconstruir a identidade dos autores das curtidas antigas a partir do agregado.

### Firebase / Google

1. Crie ou use um projeto no Firebase Console. Registre um aplicativo Web.
2. Em Authentication, habilite o provedor Google e autorize os domínios utilizados (incluindo localhost, se necessário).
3. Copie a configuração Web para `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`. As variáveis `VITE_*` são públicas no bundle. Não coloque credenciais privadas nelas.
4. Configure `FIREBASE_PROJECT_ID` com o mesmo projeto. Configure Application Default Credentials no ambiente de hospedagem ou `GOOGLE_APPLICATION_CREDENTIALS` com o caminho externo do JSON de serviço, se necessário. Nunca inclua o arquivo no Git ou no ZIP. Reinicie o servidor após editar `.env` e refaça o build de produção.
5. Teste login, logout e troca entre duas contas Google reais. Sem a configuração Web o modo visitante permanece disponível, mas o login retorna aviso.

## 2. Dados, sincronização e backups

- O estado antigo em `nilo_app_state_v1` permanece no visitante. Cada UID Google usa seu próprio namespace `nilo_google_state_v2_...` e journals de alterações por aba. A conta recém-criada recebe saldo, orçamento, metas, holerite, carteira e conquistas vazios; o catálogo educativo é mantido.
- Para migrar o visitante: exporte o JSON pelo Menu, faça login na conta desejada e importe o backup. A importação substitui os dados da conta ativa e mantém a identidade Google no perfil; exporte antes de substituir. O visitante não é copiado automaticamente.
- Importação e API compartilham `src/utils/stateValidation.ts`. Campos opcionais antigos ausentes recebem defaults seguros; tipos inválidos, arrays nulos, elementos malformados e operações com saldo negativo são recusados. O `version: 1` dentro do backup identifica o formato; não é a versão concorrente do banco.
- `GET /api/me/state` devolve `state`, `version` e `updatedAt`; estado inexistente tem versão 0. `PUT /api/me/state` exige `{state, version}`. A primeira gravação usa inserção com chave única; as seguintes usam `UPDATE ... WHERE version = versão_esperada`, incrementando na mesma instrução. Falhas de versão devolvem HTTP 409.
- O cliente mantém a alteração e o snapshot enviado, tenta reenviar a cada 3 segundos ou ao voltar online, e reconcilia uma confirmação perdida quando a versão remota contém exatamente o snapshot enviado. Em conflito, interrompe novos envios e permite exportar ou restaurar a nuvem mediante confirmação. Não mescla automaticamente estados divergentes. Os journals locais dependem da capacidade de armazenamento do navegador.
- Na exclusão, o cliente pausa envios e aguarda a gravação em andamento, envia `DELETE`, e só remove chaves do UID e encerra a sessão após confirmação. No banco, a exclusão de `users` aciona as FKs em cascata. Esta operação apaga os dados do Nilo, não a conta Google/Firebase. Outros dispositivos com estado anterior recebem conflito ao tentar atualizar uma versão que não existe mais; uma nova sessão sem estado pode inicializar uma conta nova.
- Cotações obtidas automaticamente ficam no cache `nilo_market_quotes_v2`, separado dos estados financeiros. O catálogo mantém os campos de referência/edição manual. Dados B3 fornecidos pelo Yahoo Finance podem ter atraso; a variação usa fechamento da sessão anterior quando o percentual não é disponibilizado. Sem conectividade o cache pode ficar desatualizado.
- Curtidas de publicações do banco usam uma intenção explícita `POST /api/community/posts/:id/like` com `{liked: true|false}`. Repetir a intenção não incrementa/decrementa novamente. Feed autenticado e resposta da API informam `likes` e `likedByMe`; a interface usa ambos. Comentários e denúncias continuam locais, como no código original, sem mensagens privadas.

## 3. Testes

```bash
npm run lint
npm test
npm run build
```

A suíte financeira usa o suporte nativo a TypeScript do Node e inclui auditoria, 8 testes unitários anteriores e 4 novos grupos de regressão (venda superior ao saldo, inclusive retroativa; taxa zero; competência do holerite; backups). O teste de integração usa um PostgreSQL real de teste; não use a base de produção.

Crie um banco `nilo_test` e configure a URL correspondente. No PowerShell:

```powershell
$env:DATABASE_URL = 'postgresql://nilo:SUA_SENHA@localhost:5432/nilo_test'
$env:NILO_TEST_DB = '1'
npm run db:push
npm run test:db
```

No Linux/macOS:

```bash
export DATABASE_URL='postgresql://nilo:SUA_SENHA@localhost:5432/nilo_test'
export NILO_TEST_DB=1
npm run db:push
npm run test:db
```

O script usa UIDs aleatórios e verifica criação concorrente, atualização atômica com versão, reenvio de versão obsoleta, confirmação perdida simulada por nova leitura, repetição de curtidas/descurtidas, total histórico e exclusões em cascata. Remove os registros de teste ao final. O nome do banco deve conter `test` e `NILO_TEST_DB=1` deve estar definido. O script testa a camada de persistência, não substitui o teste HTTP e de navegador com Firebase.

### Roteiro de aceitação com credenciais

- Faça login em duas contas Google: a segunda não deve mostrar holerite, transações ou carteira da primeira. Verifique o visitante após logout e a importação de seu backup.
- Abra a mesma conta em duas abas; desconecte uma, edite em ambas, reconecte. Confirme HTTP 409 quando uma alteração parte de versão antiga; exporte o estado pendente e só restaure após confirmação. Simule HTTP 500 e perda de conexão durante o PUT; depois recupere a rede e confira o reenvio.
- Exclua os dados com a API indisponível: a sessão e os dados devem permanecer. Repita com API disponível e confirme a remoção das linhas vinculadas e o logout.
- Curta e descurta uma publicação, repita o mesmo payload e compare duas contas. Verifique o contador e o estado depois de recarregar a página.
- Importe JSON válido antigo e tente um JSON com listas nulas. Teste venda retroativa, taxa zero, salário em competência diferente e cotações online/offline.

## 4. Resultado desta entrega / limitações

Ambiente utilizado: Node 22.16.0, npm 10.9.2; abaixo da versão mínima do projeto. O registro npm não resolveu por DNS e não havia as dependências em cache, Bun ou PostgreSQL de teste disponíveis.

| Verificação | Resultado |
| --- | --- |
| `npm test` | PASSOU: auditoria financeira, 8 testes unitários e 4 grupos de regressão. |
| Análise sintática TypeScript/TSX com compilador global | Nenhum erro sintático reportado; não equivale a checagem de tipos. |
| `npm ci` (modo offline) | Bloqueado: dependências indisponíveis e Node abaixo do mínimo declarado. |
| `npm run lint` | Bloqueado: definições de tipos Vite/PWA não instaladas. |
| `npm run build` | Bloqueado: executável Vite não instalado. |
| `npm run test:db` | Bloqueado: tsx/dependências e PostgreSQL de teste indisponíveis. |
| Login Google, Yahoo Finance e sincronização no navegador | Não verificados ao vivo; exigem ambiente configurado/conectividade. |

O ZIP de origem não continha `package-lock.json`. O novo lock npm foi reconstruído offline a partir das versões, integridades e relações presentes no `bun.lock` original; ambos foram ajustados para remover a dependência direta incompatível e manter as versões internas exigidas por Drizzle/tsx. A instalação efetiva e a regeneração oficial dos lockfiles **ainda precisam ser validadas** com acesso ao registro e Node suportado. Se o npm indicar inconsistência do lock, execute `npm install --package-lock-only` e depois `npm ci`; para Bun, valide com `bun install --frozen-lockfile` e, se necessário, `bun install --lockfile-only`. Não use `--force` ou `--legacy-peer-deps` para esconder conflitos. Não deployar em produção antes de completar os testes pendentes.

O ZIP não contém `node_modules`, builds, configuração Firebase original ou credenciais. O ZIP original não foi alterado.

## 5. Homologação automática (segunda entrega)

Esta versão acrescenta `.github/workflows/homologacao.yml`. Ao subir **o conteúdo inteiro do ZIP, inclusive a pasta oculta `.github`**, para um repositório GitHub privado ou público de sua escolha, o workflow executa em `push`, `pull_request` ou manualmente em **Actions → Homologação Nilo → Run workflow**. É necessário que o GitHub Actions esteja habilitado. Não é realizado deploy, não há acesso a bancos de produção, e nenhuma credencial particular é necessária. O banco PostgreSQL 16 e o Firebase Auth Emulator são temporários; a senha e a chave do exemplo no workflow são dados fictícios exclusivos do teste. Ferramentas Firebase CLI e Playwright são instaladas separadamente no runner, sem modificar os lockfiles do aplicativo.

O workflow exige `npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm run db:push`, `npm run test:db`; depois inicia o emulador e roda:

- `scripts/test-api.ts`: tokens do emulador, rejeição de tokens e backups inválidos, isolamento de duas contas, concorrência real de PUT com HTTP 409, reenvio obsoleto, curtidas repetidas e exclusão de registros vinculados.
- `scripts/test-browser.mjs`: Chromium, preservação do visitante, troca de usuários, falha HTTP 503 no PUT seguida de reenvio, conflito provocado por outro cliente, restauração mediante confirmação, erro de exclusão mantendo dados e exclusão confirmada. O login de fixture usa e-mail e senha fictícios do emulador, não o OAuth real do Google. O emulador no frontend só pode ser ativado em modo de desenvolvimento e com o projeto `demo-nilo`; a verificação de tokens do emulador no servidor é bloqueada em produção.
- `scripts/test-market.mjs`: teste opcional ao marcar `yahoo_ao_vivo` no disparo manual do workflow. Verifica a resposta da API com uma cotação real. Um erro de conectividade/provedor reprova esse teste específico.

Se um teste falhar, abra o passo correspondente no GitHub Actions. O workflow não mascara falhas de instalação, lockfiles ou build. Diagnósticos do servidor e screenshot do navegador podem ser baixados como artefatos de teste.

### Resultado da segunda entrega

- `npm test`: novamente aprovado, com 8 testes unitários, 5 grupos de regressão (novo teste determinístico de fechamento da sessão anterior para cotações) e auditoria financeira.
- `npm ci`: nova tentativa offline falhou; acesso ao registro npm também continua indisponível por DNS. Node local permanece 22.16.
- `npm run lint`, `npm run build`, `npm run test:db`: novamente bloqueados por dependências ausentes; PostgreSQL não está instalado.
- Workflow, API com emulador e navegador: implementados, mas **não executados neste ambiente**. A conexão GitHub disponível não retornou repositórios; nenhum arquivo foi publicado ou alterado remotamente. O workflow somente rodará quando enviado ao repositório escolhido pelo proprietário.
- O teste de cotação com dados simulados passou; a consulta real ao Yahoo e a autenticação Google real ainda exigem rede/configuração externa. O emulador não substitui a validação do fluxo OAuth real.

A publicação em produção permanece condicionada à execução bem-sucedida do workflow e ao roteiro manual Google da seção 3. Não considere testes não executados como aprovados.

## Mascote Nilo 3D (avatar de imagem)

O componente compartilhado `src/components/AvatarPortrait.tsx` substitui o antigo `MascotAvatarSVG` em todas as telas. A coruja oficial usa `src/assets/images/avatar/idle.webp` (512 × 512, 89.956 bytes, canal alfa); as imagens são importadas pelo Vite e incluídas no build. Não requer API de imagens, WebGL ou bibliotecas adicionais. O logotipo continua sendo a coruja; os espaços de avatar usam o personagem equipado no estado da conta. A loja permite experimentar sem compra/equipagem nem consumo de moedas.

- `src/data/avatarAssets.ts`: configuração `avatar.states` (`idle`, `wave`, `celebrate`, `think`) e `AVATARS`. Todas as poses atuais usam a imagem idle; para novas poses, importe um WebP 512px com as mesmas coordenadas e altere a URL do estado. O fallback de carregamento tenta idle do personagem e depois a coruja.
- `SLOT_POSITIONS` / `AVATAR_LAYERS`: PNGs transparentes e coordenadas percentuais para roupa, óculos, boné/chapéu, relógio, mochila e fundo. O moletom, os óculos e a mochila originais já fazem parte da imagem; suas miniaturas são recortes, sem duplicar acessórios. Chapéu e relógio são protótipos raster. As três roupas alternativas são variações de cor provisórias do moletom, não artes finais de terno/camiseta/jaqueta; a loja as identifica como provisórias. Os overlays de roupa/acessório são calibrados somente para a coruja; outros personagens mantêm os retratos existentes. A configuração de `EquippedAvatar` e os backups não mudaram.
- Touro, urso, lobo, leão e tubarão usam as artes 3D existentes compactadas. Tartaruga, águia, formiga, castor e cisne não possuíam arte própria fora do SVG. Permanecem no catálogo, com fallback identificado e aquisição/equipagem indisponível na interface até receberem WebP próprio. Itens já desbloqueados continuam armazenados.
- CSS: flutuação, respiração, inclinação ao pressionar, pulo e brilho. As animações respeitam a configuração do avatar e `prefers-reduced-motion`; as prévias de personagens da loja são finitas. Nada altera os cálculos ou a persistência financeira.

Verificação local: `npm test` e `node scripts/test-avatar-assets.mjs` aprovados; transpilaçao sintática TS/TSX sem erros. `npm run lint` e `npm run build` não puderam terminar sem dependências instaladas. O teste de navegador em `scripts/test-browser.mjs` foi ampliado para a imagem compartilhada, prévia sem equipagem e movimento reduzido; aguarda execução na homologação GitHub Actions. A arte e o posicionamento das roupas ainda exigem revisão visual no navegador.

# Nilo 2.0 Signature — prompt para Google AI Studio

**Como usar.** Abra um projeto novo no Google AI Studio. Anexe este Markdown e envie a mensagem: “Leia o arquivo inteiro e implemente a Fase A no workspace, seguindo o contrato de execução do início do arquivo.” Se o ambiente não aceitar o anexo, cole a seção “Prompt de execução” e forneça o Prompt Mestre v2.3 como referência complementar.

## Prompt de execução

Crie do zero, em workspace isolado, um aplicativo web mobile-first chamado **Nilo 2.0 Signature**, com a marca **nilo.**, o slogan **Organize. Invista. Evolua.** e a assinatura **Inteligência financeira para todos**. Trabalhe nos arquivos executáveis do projeto. Use PT-BR, BRL e datas apresentadas no padrão brasileiro. O Nilo é uma ferramenta de registro manual, educação, simulação e análise financeira.

### Fonte de verdade e autorização

- Este comando autoriza criar um **protótipo local independente**. A base de produto no fim deste arquivo é o Prompt Mestre v2.3. Use-o para nomes, requisitos, decisões ALT, fórmulas, fluxos e critérios. As instruções históricas para auditar e modificar o repositório existente aplicam-se a outro fluxo de trabalho. Neste projeto vazio, implemente a Fase A diretamente. Preserve o projeto original e seus dados. Importação, substituição de código, credenciais, deploy, ativação de faturamento e publicação dependem de autorização específica.
- Use as decisões ALT-406 a ALT-419 da v2.3. Decisões posteriores só entram mediante texto e aprovação verificáveis. Marque como pendentes os pontos que dependem de evidência, como artes oficiais ausentes, provedores B3, Score Nilo Imobiliário e metodologia de TWR/XIRR.
- Do formato SubControl, aproveite o contrato de serviços, dados demonstrativos, operações persistentes, validações, feedback e critérios objetivos. O produto a implementar é o Nilo, com identidade Petroleum Gold clara e seus próprios domínios. Assinaturas recorrentes, quando relevantes, pertencem à gestão de despesas e compromissos pessoais.

### Stack e contrato de implementação

- React 19, TypeScript strict, Vite, Tailwind CSS, Motion para transições pontuais, roteamento com URLs e um lockfile. Mantenha scripts `dev`, `build`, `lint` e `test`. Monte uma SPA navegável que suporte voltar/avançar, recarga nas rotas e fallback para URL desconhecida.
- Na Fase A, o app funciona apenas no navegador com API assíncrona de serviços e IndexedDB. IndexedDB guarda registros, preferências e progresso por perfil local. Cache de shell e assets da PWA permite reabrir após a primeira visita online com instalação do service worker concluída. Separe persistência local de cache HTTP.
- Prepare os contratos para Express, PostgreSQL com Drizzle, Firebase Auth e Capacitor nas fases seguintes, com um adaptador de API substituível. Nenhuma chave de API, SDK de IA, chamada a Gemini, Supabase, serviço pago ou credencial é necessária na Fase A.
- Use `src/services/interface/types.ts` para contratos, DTOs, inputs, erros e interfaces separadas por domínio. Use `src/services/mockService.ts` como implementação local e `src/services/index.ts` para a composição. Um futuro `src/services/apiService.ts` deve implementar os mesmos contratos. Telas consomem serviços via hooks, e serviços chamam `src/core/` para regras puras e `src/data/local/` para IndexedDB. Nenhum formulário acessa IndexedDB, localStorage ou fetch diretamente.
- Organize telas em `src/features/{home,finance,invest,academy,settings}`, roteamento e sessão em `src/app`, componentes reutilizáveis em `src/ui`, cálculos em `src/core`. Dinheiro transacional em centavos inteiros ou decimal exato. Calcule quantidades fracionárias, preço médio, datas e arredondamento com regras explícitas. Use IDs estáveis e operações atômicas quando houver múltiplos registros vinculados.
- Implemente métodos como `getDashboard`, `listAccounts`, `createAccount`, `updateAccount`, `archiveAccount`, `listTransactions`, `createTransaction`, `updateTransaction`, `deleteTransaction`, `undoTransactionDeletion`, `createTransfer`, `listCards`, `createCardPurchase`, `payInvoice`, `listRecurrences`, `createRecurrence`, `listPortfolioOperations`, `createPortfolioOperation`, `listDistributions`, `searchAssets`, `getAssetDetails`, `listLessons`, `getLesson` e `saveLessonProgress`. Inclua os métodos equivalentes necessários a cada CRUD entregue. Tipar falhas de campo, vínculo, conflito, rede indisponível e persistência. Nenhum stub pode retornar sucesso falso.

### Identidade, navegação e feedback

- Siga Petroleum Gold claro. Petróleo #03454F, ação #007E89, turquesa #2A9D8F, fundo #F5F7F8, superfície #FFFFFF, cartão secundário #E2EFEB, texto #0B2E33, secundário #5E7F82, divisor #B9D6D1, positivo #1F8A70, negativo #B84A4A e dourado #C9A24A com uso pontual. Confira contraste e documente ajustes acessíveis. Inter local quando a fonte estiver disponível. Título 34/41 px e seção 22/28 px. Valores tabulares. Campos de 48 px, alvos de toque de 44 px, safe areas e espaço para teclado.
- Quatro abas fixas: Início (coruja), Finanças (carteira), Investir (barras) e Academia (capelo). Marca central, perfil institucional, sino e menu no topo. Use uma única família de ícones com rótulo visível, traço de 1,75 px e estado ativo preenchido, conforme ALT. Use as artes oficiais quando fornecidas. Enquanto faltarem, utilize a marca tipográfica para o espaço institucional e um ícone provisório de coruja na aba Início, claramente registrado como pendência visual. Preserve os mascotes oficiais Nilo Minimal e Signature 3D quando entregues.
- Telas internas com voltar circular de 44 px, título que compacta ao rolar e retorno à origem com filtros e posição preservados. Use abas internas horizontais roláveis com ícone e nome em todos os estados. Ações contextuais, foco teclado, reduced motion, formulários com rótulo e erro na origem.
- Reutilize Header, BottomNav, BackHeader, MetricCard, SegmentedTabs, FormField, MoneyInput, Dialog, BottomSheet, Toast, Skeleton, EmptyState, ErrorState e WidgetFrame. Mostre salvamento, bloqueie duplo clique e aguarde a persistência real antes do sucesso. Use confirmação em exclusões aplicáveis, atualização imediata de resumos após operações e tratamento de erro que preserve o formulário.
- Toasts do anexo v2.3 com texto literal, complemento contextual quando necessário, 4 s sucesso, 6 s erro e 10 s se houver Desfazer. Desfazer apenas para widget, favorito, ativo do radar e exclusão de movimentação, conforme ALT-412 e ALT-419. Restaure vínculos junto com o registro. Fechar o Toast encerra só sua apresentação, sem reverter a operação.

### Rotas iniciais propostas para o protótipo

- `/` boas-vindas, `/inicio`, `/financas`, `/financas/contas`, `/financas/movimentacoes`, `/financas/cartoes`, `/financas/agenda`, `/investir`, `/investir/carteira`, `/investir/mercado`, `/investir/fusion`, `/academia`, `/academia/aula/:id`, `/menu`, `/perfil` e `/notificacoes`. Agrupe rotas internas com o layout compartilhado. Rotas de dados exigem perfil local ativo. Perfil e menu ficam no topo, mantendo quatro abas.
- Boas-vindas com **Entrar como visitante** e **Experimentar demonstração**. Visitante começa vazio. Demonstração usa dados explicitamente fictícios, em perfil separado. Sair volta ao acesso e preserva os registros do perfil. O protótipo usa sessão de navegação local, sem coletar senha, token, dados bancários ou credencial de produção. Google, cadastro, recuperação e verificação reais pertencem à fase Firebase.

### Fase A — implementar agora, com dados locais

| Área | Entrega funcional nesta fase | Aceite |
|---|---|---|
| Início | Saudação, ocultar valores, orçamento e patrimônio investido separados, próximos vencimentos e atalhos para os fluxos entregues. Widgets persistentes com adicionar, reordenar, remover, redimensionar e redefinir. | Os resumos reconciliam com os registros. Ocultar valores altera só a apresentação. |
| Finanças | CRUD de contas e lançamentos, transferências vinculadas, categorias, cartões, compras, parcelamento, faturas e pagamento, recorrências e Agenda. Lista com filtros por período e tipo, formulário e detalhe. | Transferência não muda saldo consolidado. Compra de 100 e pagamento de fatura de 100 registram consumo de 100. Aporte não é despesa. Parcelas preservam centavos. Recorrência de dia 31 usa último dia do mês curto e recupera dia 31 quando possível. |
| Investir | Uma carteira, cadastro manual de ativos e operações, compra, venda, preço médio, provento, distribuição e posição. Busca local identificada como catálogo demonstrativo, ativo manual e cotação de exemplo identificada pela data e origem fictícia. Fusion inicial com juros compostos, Bazin, Graham, Compra Premiada (PUT) e Dividendos Sintéticos (CALL). | Venda acima da posição é bloqueada. Provento e prêmio têm categorias distintas. Dados ausentes permanecem ausentes. Simulações exibem parâmetros, resultado e risco. |
| Academia | Nove destinos curriculares descritos na v2.3. Conteúdo local inicial autoral para os destinos disponíveis, leitor com progresso, glossário pesquisável, favoritos e continuar estudos. | Reabrir preserva progresso; conteúdo inicial disponível offline; conteúdos ainda em preparação indicados como tal. |
| Menu, perfil e dados | Preferências locais, perfil básico, controles de visibilidade, notificações internas de vencimento, backup e restauração pré-visualizada. | Backup JSON versionado, validado antes de gravar e sem credenciais. Backup inválido preserva os dados atuais. Logout não limpa registros. |
| Demonstração | Seed explícito e reproduzível: 3 contas, 1 cartão, movimentações variadas, 1 transferência vinculada, 1 compra parcelada, recorrências e vencimentos relativos ao primeiro uso, 3 ativos de exemplo, operações coerentes e aulas iniciais. | Semear uma vez por perfil demo, usando marcador de inicialização e versão de schema. Excluir tudo e recarregar mantém vazio. Visitante nunca recebe dados demo. |

Use layout mobile-first com estados de lista vazia, erro, carregando, salvando, offline e dado indisponível. Nenhum botão vazio. Para módulos fora da fase, registre o destino e o escopo no roadmap e evite oferecer uma ação que pareça funcional. Se houver limite de execução, termine o fluxo corrente, informe a lacuna e prossiga por fatias verticais na continuação. Evite gerar dezenas de telas desconectadas.

### Fases seguintes — preparar interfaces, executar sob autorização

1. **Fase B, Finanças completas.** Minha Renda, holerites e horas extras, Cofres, reserva, Compromissos, renegociação e amortização, Equilíbrio, Sobras, Tempo, Relatórios e Nilo Fiscal. Um ledger com caixa e competência distintos. Fiscal organiza dados e relatórios. Regras tributárias dependem de fontes oficiais e validação.
2. **Fase C, Investimentos completos.** Catálogo B3 dinâmico com busca paginada por ticker/nome/setor, debounce e cancelamento, atualização em lote, cache, fracionário e deslistados, fonte, data, atraso, fallback manual. Validar licenças, cobertura, cotas e custo antes de ativar provedores. Expandir custódia e eventos corporativos, proventos, rankings, FIIs, análise, valuation, Raio-X, Radar, Aportes, Fusion e as seis estratégias da v2.3. TWR/XIRR e Score Nilo Imobiliário dependem de metodologia validada.
3. **Fase D, conta real, dados e sincronização.** Firebase Google/e-mail, verificação, recuperação e convite beta. Express verifica token e deriva UID no servidor, Drizzle/PostgreSQL aplica autorização por recurso, transações e restrições. IndexedDB por UID com fila persistente, idempotência por operationId, versões, conflito com preservação dos dois lados, tombstones, backoff, migração de visitante com prévia e exclusão/backup com confirmação. PWA evita cache compartilhado de dados privados. Preservar dados quando logout ou troca de conta.
4. **Fase E, Android e homologação.** Capacitor empacota dist, testa safe area, teclado, botão voltar, abertura offline, atualização e instalação física. Validar build de produção, segurança, Firebase, API, CI e Render nos ambientes efetivos. Publicação, AAB assinado, infraestrutura e custos requerem autorização. Comunidade, chat, XP, moedas, loja, Premium e anúncios estão adiados na v2.3.

### Testes e evidência

- Execute instalação limpa, lint, testes e build. Teste também navegação, recarga de URL interna, retorno, logout, perfil vazio, seed demo isolado, edição/exclusão, persistência após recarga, backup inválido, formulário inválido, datas limite e abertura offline. Teste 320/360/390/430/768/1440 px e zoom/fonte ampliados se houver navegador. Identifique o ambiente de cada teste.
- Casos sintéticos: transferência de R$ 200 mantém consolidado; R$ 100 de compra com pagamento integral mantém consumo de R$ 100; 10 ações a R$ 10 + 10 a R$ 20 dão preço médio de R$ 15; Bazin com R$ 1,20 a 6% dá R$ 20; Graham com LPA 2 e VPA 5 dá R$ 15; PUT strike 10 e prêmio 0,50 dá custo bruto efetivo de R$ 9,50 se houver exercício; CALL strike 12 e prêmio 0,40 dá R$ 12,40 de receita bruta por ação no exercício, antes de custos, separada do lucro da posição; R$ 1.000 a 1% ao mês por 12 meses dá R$ 1.126,83 sem novos aportes. Verifique arredondamento e validação de entradas inválidas.
- Entregue arquivos do app, instruções de execução e teste, checklist por funcionalidade e pendências. Resuma objetivo, branch/commit se o ambiente os fornecer, arquitetura, arquivos, comandos e resultados reais, revisão de segurança e de aceitação, limitações, custo verificado e próximo passo. Diferencie criado, validado localmente, CI, homologação e produção. Nenhuma implantação, contratação ou uso de conta externa nesta fase.

---

## Referência integral de produto

O texto a seguir é o Prompt Mestre v2.3 anexado pelo proprietário. Seus contratos de produto valem como referência, com o modo de execução independente e as fases definidos no início deste arquivo.

# NILO 2.0 SIGNATURE — PROMPT MESTRE v2.3

Atualização normativa de 01/12/2026 (integrada)

Esta versão integra no próprio texto-base as decisões ALT-406 a ALT-419. O Anexo continua logo abaixo como registro e, em caso de divergência, vale o Anexo. As decisões não autorizam outras mudanças. O nome do aplicativo permanece Nilo 2.0 Signature. Nenhum teste ou alteração de código é comprovado por este documento.

## Perguntas A, B e C — resolvidas

A: ALT-417. B: ALT-418. C: ALT-419. A implementação técnica ainda exige validação.

## Continua pendente (não resolvido por esta versão)

- Referências visuais de telas VIS-01 a VIS-40 (somente os mascotes VIS-02 e VIS-03 foram recuperados).
- Texto original dos 14 prompts especializados (a base traz 12 modelos curtos, de 0 a 11).
- Score Nilo Imobiliário, TWR/XIRR, provedores de dados de mercado, licenças, custos e limites gratuitos, revisão jurídica e de privacidade, SVGs finais dos ícones e do mascote.
- Conversas históricas de 26 a 30/11 e aprovações individuais de módulos do dia 30/11.

---

# ANEXO — Decisões do proprietário de 01/12/2026

Nilo 2.0 Signature | Registro normativo ALT-406 a ALT-419

Prevalência: estas decisões substituem somente os pontos expressamente alterados. O histórico permanece intacto. Confirmação do proprietário: D-03 e D-04 autorizadas; SVG institucional original preservado; comportamento do Desfazer definido pelo ALT-419, com arquitetura técnica a validar.

## ALT-406 — Tipografia Inter

Substitui: ALT-275, ALT-276, ALT-277, ALT-395

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Título grande: 34 px, peso 700, entrelinha 41 px. Título de seção: 22 px, peso 600, entrelinha 28 px. Corpo: 17 px, peso 400, entrelinha 22 px. Legenda: 13 px, peso 400, entrelinha 18 px. Valores grandes: peso 700, números tabulares. Valores em listas: peso 600, números tabulares. Botões: 17 px, peso 600. Rótulo da barra inferior: 11 px, peso 500 (ativo 600). Espaçamento entre letras: 0, exceto título grande com -0,01 em.

## ALT-407 — Ícones estilo iPhone

Substitui: ALT-279, ALT-282

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Referência SF Symbols. 24 px, traço de 1,75 px, pontas e junções arredondadas. Inativo em contorno, ativo preenchido. Detalhe dourado apenas nos ícones próprios da marca. Uma única família, sem misturar bibliotecas. Preservar integralmente o SVG institucional original (ALT-291); 1,75 px aplica-se aos ícones da interface. SVGs finais pendentes.

## ALT-408 — Ícones das quatro abas

Substitui: ALT-280, ALT-396

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Início = coruja; Finanças = carteira; Investir = barras com a última dourada; Academia = capelo. Vale a última prancha aprovada. Casa e livro aberto descartados como ícones da barra inferior.

## ALT-409 — Abas internas e filtros

Substitui: ALT-350

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Ativo: botão preenchido com ícone + nome. Inativo: cinza claro com ícone + nome. Nome sempre visível. Rolagem horizontal quando não couber.

## ALT-410 — Cabeçalho interno

Substitui: ALT-284, ALT-286, ALT-287

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Botão voltar circular de 44 px à esquerda, título grande que compacta ao rolar. Toda tela interna e todo menu interno tem seta de voltar para a tela de origem, preservando filtros e rolagem. Nas quatro abas principais não há seta.

## ALT-411 — Toast

Substitui: ALT-363, ALT-366–373

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Largura máxima 420 px, altura mínima 56 px, raio 16 px, sem sombra pesada. Posição: 12 px acima da barra inferior; no computador, no topo. Duração sem Desfazer 4 s (erro 6 s); com Desfazer 10 s ou até ser fechado, conforme ALT-416. Ícone + texto, nunca só cor. Botão Desfazer quando reversível. Pode fechar tocando. Textos das matrizes ALT-366 a ALT-373 aprovados, transcritos abaixo.

## ALT-412 — Desfazer

Substitui: ALT-374

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Prazo de 10 segundos para remover widget, favorito, ativo do radar e exclusão de movimentação (com confirmação antes). Conta de usuário não tem desfazer. Comportamento da janela de 10 segundos definido pelo ALT-419; arquitetura técnica a validar. A duração do Toast com Desfazer foi definida em ALT-416.

## ALT-413 — Medidas

Substitui: ALT-260, ALT-397

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Linha de lista: altura mínima 56 px. Cartão de métrica: altura mínima 96 px. Campo de formulário: altura 48 px, raio 12 px. Gráfico: altura 180 px; grande 240 px. Cartões sem altura fixa, crescem com a fonte ampliada.

## ALT-414 — Widgets

Substitui: ALT-261, ALT-354, ALT-397

[CONFIRMADO — decisão do proprietário em 01/12/2026]

L = largura útil. Pequeno: quadrado de (L-8)/2. Médio: L × (L-8)/2. Grande: L × (L-8). Ações: adicionar, remover, reordenar, redimensionar e restaurar o padrão.

## ALT-415 — Recorrências

Substitui: ALT-303

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Se o dia original não existir, usar o último dia do mês e voltar ao dia original quando existir.

## ALT-416 — Duração do Toast com Desfazer

Substitui parcialmente: ALT-411 (duração do Toast de ações reversíveis) e esclarece ALT-412

[CONFIRMADO — decisão do proprietário em 01/12/2026]

O Toast que tiver botão Desfazer permanece 10 segundos ou até ser fechado, para coincidir com o prazo do ALT-412. Toast sem Desfazer: 4 segundos. Toast de erro: 6 segundos. Esta decisão altera somente a duração do Toast de ações reversíveis; nenhum outro ponto do ALT-411 muda.

## ALT-417 — Diferenciação dos símbolos da coruja

Resolve: pergunta A. Complementa ALT-407, ALT-408 e ALT-291.

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Perfil: símbolo institucional original dentro do círculo petróleo. Início: coruja simplificada da família de ícones da interface, 24 px, traço de 1,75 px, inativo em contorno e ativo preenchido. Preservar integralmente os mascotes Nilo Minimal e Nilo Signature 3D. SVGs finais permanecem pendentes.

## ALT-418 — Contextualização dos Toasts

Resolve: pergunta B. Complementa ALT-411 e ALT-366 a ALT-373.

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Preservar literalmente as mensagens principais aprovadas. Acrescentar segunda linha contextual quando houver ambiguidade, por exemplo Cartões ou Carteira de investimentos para “Compra registrada.”. Dimensões, cores e durações permanecem inalteradas.

## ALT-419 — Implementação do Desfazer

Resolve: pergunta C. Complementa ALT-412 e ALT-416.

[CONFIRMADO — decisão do proprietário em 01/12/2026]

Remoção visual imediata, com confirmação prévia quando obrigatória. Janela de recuperação de 10 segundos. Desfazer restaura o registro e seus vínculos. Gesto lateral apenas fecha o Toast, sem desfazer automaticamente. Proteger sincronização contra duplicação e perda de dados. Aplicar somente às operações autorizadas no ALT-412. Exclusão de conta de usuário sem Desfazer. Arquitetura específica de persistência e sincronização a validar durante a implementação.

## Textos aprovados — ALT-366 a ALT-373

Mensagens condicionadas à confirmação real da operação. Preservar os destinos dependentes e regras das matrizes históricas.

### ALT-366

Conta cadastrada.

Conta atualizada.

Saldo ajustado.

Transferência registrada.

Conta arquivada.

Conta excluída.

Cartão cadastrado.

Cartão atualizado.

Compra registrada.

Compra parcelada registrada.

Pagamento registrado.

Estorno registrado.

Antecipação registrada.

Renegociação registrada.

### ALT-367

Receita registrada.

Despesa registrada.

Lançamento atualizado.

Novo lançamento registrado.

Lançamento excluído.

Categoria criada.

Categoria atualizada.

Categoria arquivada.

Recorrência cadastrada.

Ocorrência atualizada.

Ocorrências futuras atualizadas.

Recorrência pausada.

Recorrência cancelada.

### ALT-368

Fonte de renda cadastrada.

Fonte de renda atualizada.

Holerite registrado.

Recebimento registrado.

Horas extras registradas.

Compensação registrada.

Cofre criado.

Destinação registrada.

Retirada registrada.

Meta atualizada.

Cofre pausado.

Meta concluída.

Reserva atualizada.

### ALT-369

Compromisso cadastrado.

Parcela registrada.

Amortização registrada.

Quitação registrada.

Orçamento atualizado.

Classificação atualizada.

Plano de economia salvo.

Destinação da sobra registrada.

Evento cadastrado.

Lembrete atualizado.

Evento atualizado.

Bem cadastrado.

Relatório gerado.

### ALT-370

Compra registrada.

Venda registrada.

Aporte registrado.

Aplicação registrada.

Ativo cadastrado.

Custódia atualizada.

Provento registrado.

Destinação registrada.

Evento registrado.

Ativo adicionado ao radar.

Ativo removido do radar.

Preço-alvo atualizado.

Cotação atualizada.

Simulação salva.

Alocação desejada atualizada.

Operação excluída.

### ALT-371

Aula concluída.

Aula adicionada aos favoritos.

Aula removida dos favoritos.

Painel atualizado.

Painel padrão restaurado.

Perfil atualizado.

Preferências atualizadas.

Preferências de investimentos salvas.

Preferências de notificações salvas.

Notificação marcada como lida.

Notificações marcadas como lidas.

### ALT-372

Conta criada. Verifique seu e-mail.

Sessão iniciada.

Se houver uma conta elegível, você receberá instruções por e-mail.

Senha atualizada.

Preferências de aceite registradas.

Backup gerado.

Backup restaurado.

Dados sincronizados.

Conflito resolvido.

Sessão encerrada.

Conta excluída.

### ALT-373

Preencha este campo.

Informe um valor válido.

Informe uma quantidade válida.

O saldo disponível é insuficiente para esta operação.

A quantidade informada excede sua posição registrada.

Não foi possível salvar os dados neste dispositivo.

Seus dados locais foram preservados. A sincronização está pendente.

Não foi possível atualizar a cotação.

Dados insuficientes para realizar este cálculo.

Sua sessão expirou. Entre novamente.

O arquivo não é um backup válido do Nilo.

Este registro possui vínculos que precisam ser resolvidos antes da exclusão.

Não foi possível concluir a operação. Tente novamente.

## Registro de resolução histórica

ALT-260: parcial por ALT-413; ALT-261: complementado por ALT-414; ALT-275–277: por ALT-406 (parcial em ALT-276); ALT-278: complementado por ALT-406; ALT-279 e 282: por ALT-407; ALT-280: por ALT-408; ALT-284, 286 e 287: por ALT-410 (parcial em ALT-286); ALT-291: preservado por ALT-407; ALT-303: datas por ALT-415; ALT-349: complementado por ALT-407 e 410; ALT-350: por ALT-409; ALT-354: por ALT-414; ALT-363: parcial por ALT-411; ALT-366–373: textos por ALT-411; ALT-374: parcial por ALT-412; ALT-388: atualizado por ALT-406–414; ALT-395: parcial por ALT-406; ALT-396: parcial por ALT-407 e 408; ALT-397: parcial por ALT-411, 413 e 414; ALT-402: parcial por ALT-406–415.

## Pendências preservadas

Score Nilo Imobiliário e TWR/XIRR — especialista financeiro e desenvolvedor. Provedores, licenças, custos e limites gratuitos — desenvolvedor, proprietário e jurídico. Revisão jurídica e privacidade — jurídico. SVGs finais e ícones de categorias — designer. Imagens históricas e quatro grupos do histórico — responsável pelo dossiê e proprietário. Tamanhos/entrelinhas não definidos, medidas complementares, animação do Toast — designer e proprietário. Validação técnica da persistência e sincronização do Desfazer — desenvolvedor. Perguntas A, B e C resolvidas por ALT-417 a ALT-419. Auditoria GitHub — desenvolvedor. PDFs históricos e ZIP — responsável pelo dossiê.

## Contadores

15 partes redigidas; 416 identificadores; 11 decisões novas confirmadas; 1 anexo; 15 imagens anteriormente localizadas, 0 fichas completas; 4 grupos históricos não recuperados. Próximo identificador: ALT-417. Nenhum teste ou alteração de código é comprovado por este documento.

---

# Base original preservada

# NILO 2.0 SIGNATURE — BASE CONSOLIDADA (V1.0 com as decisões ALT-406 a ALT-416 integradas)
**Estado: consolidação funcional para auditoria técnica; homologação visual pendente.**
Leia este arquivo integralmente. Ele incorpora a especificação revisada e os detalhes técnicos compatíveis do Prompt Mestre original. Não é necessário interpretar versões antigas. O arquivo não comprova que o software foi implementado ou testado. Não iniciar alterações sem autorização após auditoria. As únicas artes confirmadas neste pacote são os mascotes; as demais marcações não foram recuperadas. A aparência das abas foi decidida em ALT-408 e ALT-409; a homologação visual das telas segue pendente. Nenhum mockup genérico é fonte de verdade.

# Contrato de execução — Nilo 2.0 Signature
Atue como engenheiro full-stack sênior, especialista em produto financeiro, UX mobile, segurança e testes. Continue https://github.com/Alirioribeiro/app-nilo.git. Não recrie o projeto nem publique sem autorização. Leia todos os documentos deste pacote antes de editar. Esta edição substitui requisitos antigos conflitantes: tema claro, quatro abas, tudo gratuito, beta privado, sem chat, XP, loja ou Premium. Apenas as artes confirmadas no manifesto visual podem orientar a identidade; os tokens e fluxos atuais prevalecem sobre detalhes obsoletos.
## Missão e limites
Organize. Invista. Evolua. Inteligência financeira para todos. Ferramenta de registro manual, educação, simulação e análise objetiva; não é banco, corretora, custódia, execução de ordens ou recomendação personalizada. Nenhum retorno garantido. Android primeiro; web responsiva. Meta de custo mensal zero, não garantia. Nenhum serviço pago sem autorização. Não coletar senhas bancárias. Sem publicidade, cobrança ou paywall no beta.
## Procedimento obrigatório
Audite commit, branch, dependências, rotas, banco, autenticação, assets, testes e cobertura de dados. Classifique cada requisito: validado, não validado, parcial, ausente, defeituoso ou adiado. Faça branch própria, mudanças pequenas, preserve dados, teste antes de avançar. Não use dados fictícios em produção. Não declare testes executados sem saída real. Se não puder editar o repo, entregue patch. Registre docs/PROJECT_SCOPE.md, ROADMAP.md, CHANGELOG.md, TEST_REPORT.md. Execute uma fase por vez. Pare em falha crítica. Ordem de precedência: regras deste pacote, decisões posteriores expressamente aprovadas, código existente compatível; em conflito não resolvido, perguntar.
## Comando inicial
Execute exclusivamente auditoria somente leitura. Informe commit, arquivos, dependências, rotas, schema, fontes de mercado, licenças, build e testes realmente executados, riscos e plano de correção. Não altere arquivos nem contrate serviços. Depois aguarde autorização.
## Adiados
Comunidade, grupos, mensagens privadas, marketplace, cursos pagos, assinatura, anúncios, agentes e chat de IA, gamificação XP/moedas/loja, avatares extras, Open Finance, WhatsApp, SMS, OCR de holerite, integração bancária, ordens, múltiplas carteiras, opções em tempo real, análise técnica avançada, consenso, notícias, push remoto, biometria adicional e publicação iOS. Não deixar botões mortos. Preservar código seguro isolado se necessário, sem carregá-lo.
## Contrato detalhado de implementação
Antes de qualquer alteração, ler os documentos 02–10 e o catálogo de operações. O catálogo é normativo para destinos, campos e resultados; imagens só são normativas quando identificadas como aprovadas no manifesto; não são código nem dados reais. Em cada fase, mapear requisitos a arquivos e testes. Não escolher uma tecnologia nova apenas por preferência: verificar lockfile, licenças, manutenção, compatibilidade Android e custo. Preservar a arquitetura existente quando segura.
## Navegação e identidade
Quatro abas fixas, topo com perfil coruja, marca central, sino e menu. Finanças, Investir e Academia têm nove destinos simétricos cada. Nenhuma nova aba para ferramentas complementares. Usar tokens do documento 02, Inter local, 44px de toque, margem 16px, raio 16px, referência 390×844, tema claro. Não importar layouts antigos com XP, Premium, chat ou comunidade.
## Domínio financeiro
Implementar contas, cartões, movimentações, Minha Renda, Cofres, Compromissos, Equilíbrio, Agenda e Relatórios como módulos sobre um único ledger. Separar previsto e realizado, caixa e competência, patrimônio e consumo. Transferência, aporte, resgate, cofre e pagamento de fatura não podem duplicar receitas ou despesas. Nilo Sobras só sugere destinação após conciliar compromissos e caixa. Nilo Tempo usa renda líquida e horas efetivas.
## Domínio de investimentos
Uma carteira multiclasse com custódia e emissor distintos. Busca B3 dinâmica, não lista fixa. Dados públicos normalizados com fonte e data; sem cobertura, informar ausência ou permitir registro manual. Análise Nilo individual por classe e setor, preço separado de qualidade e adequação. FIIs com segmento, VP, P/VP, liquidez, rendimentos, patrimônio, vacância ou risco de crédito conforme segmento. Fusion, Aportes, Radar, Raio-X e seis estratégias reutilizam Nilo Core. PUT e CALL são simulações, não ordens.
## Critérios transversais
Cada operação deve ter formulário, validação, revisão quando sensível, persistência, confirmação e atualização dos destinos dependentes. Tratar vazio, erro, offline, dados antigos, conflito e carregamento. Não usar zero como substituto de dado ausente. Não duplicar submissão. Testar usuário A/B, backup, reenvio, centavos, datas e regressão visual.
## Entrega da IA
Por fase: inventário de arquivos, plano, alterações, comandos realmente executados, resultado de testes, evidências, riscos e instruções de homologação. Não afirmar implementação ou custo zero sem evidência. Interromper em perda de dados, falha de isolamento ou cálculo incorreto. Não publicar nem contratar serviços.


# Petroleum Gold — design system
Marca nilo. (ponto dourado), slogan Organize. Invista. Evolua. Posicionamento Inteligência financeira para todos. Versão 2.0 Signature. Tema claro único. Não copiar marcas concorrentes. Inspiração funcional iOS, Nubank, Apple Fitness, Apple Books, Copilot Money, Status Invest e Investidor10.
## Tokens obrigatórios
Petróleo #03454F; intermediário #0E5A60; ação #007E89; turquesa #2A9D8F; fundo #F5F7F8; branco #FFFFFF; superfície secundária #E2EFEB; texto #0B2E33; secundário #5E7F82; divisor #B9D6D1; positivo #1F8A70; negativo #B84A4A; dourado #C9A24A. Dourado apenas acento, nunca texto pequeno de baixo contraste. Ajustar contraste AA quando necessário e documentar token acessível.
## Dimensões propostas para implementação
Inter local, uma família; tipografia (ALT-406): título grande 34px peso 700 entrelinha 41px; título de seção 22px peso 600 entrelinha 28px; corpo 17px peso 400 entrelinha 22px; legenda 13px peso 400 entrelinha 18px; valores grandes peso 700 e valores em listas peso 600, ambos com números tabulares; botões 17px peso 600; rótulo da barra inferior 11px peso 500 (ativo 600); espaçamento entre letras 0, exceto título grande com -0,01em. Medidas (ALT-413): linha de lista mínimo 56px; cartão de métrica mínimo 96px; campo de formulário 48px com raio 12px; gráfico 180px (grande 240px); cartões sem altura fixa, crescem com a fonte ampliada. Espaçamento 8/16/24px, cartões raio 16px, controles 44px de área mínima, margens laterais 16px, grid 3 colunas com gap 8px; permitir quebra e fonte ampliada sem cortar. Barra inferior proposta 64px mais safe area; topo 56px mais safe area. Título interno grande que compacta ao rolar; voltar circular 44px à esquerda; toda tela interna e todo menu interno tem seta de voltar para a tela de origem, preservando filtros e rolagem; as quatro abas principais não têm seta (ALT-410). Botões toque escala .97, transição 150–250ms, reduced motion, sem sombras pesadas. Evitar blur em aparelhos lentos. Testar 320/360/390/430/768/1440px. Nunca esconder texto sob barra ou teclado.
## Ícones e mascotes
Ícones das abas (ALT-408): Início coruja, Finanças carteira com botão dourado, Investir barras com última dourada, Academia capelo. Estilo dos ícones (ALT-407): referência SF Symbols, 24px, traço de 1,75px, pontas e junções arredondadas, inativo em contorno e ativo preenchido, detalhe dourado apenas nos ícones da marca, uma única família sem misturar bibliotecas; preservar o SVG institucional original da marca. SVG local original dos demais ícones: menu linhas assimétricas e ponto, Fusion diamantes sobrepostos, Análise lupa/gráfico, Raio-X gráfico circular, Radar anéis, Aportes seta/bandeja, configuração sliders, segurança escudo. Ícones comuns consistentes; rótulo visível. Perfil símbolo coruja institucional original em círculo petróleo, olhos brancos, contorno dourado. Início usa coruja simplificada da interface, conforme ALT-417. Nilo Minimal vetor estático no app, expressões ocasionais; Nilo Signature 3D estático WebP no acesso e divulgação. Sem renderização 3D, XP ou animação contínua. As imagens aprovadas estão em referencias; ainda não são SVGs de produção. Não redesenhar mascote sem aprovação.
## Componentes
Header, BottomNav, BackHeader, GridTile, MetricCard, SegmentedTabs roláveis (ALT-409: ativo = botão preenchido com ícone + nome; inativo = cinza claro com ícone + nome; nome sempre visível), FormField, MoneyInput, AssetLogo, Chart, EmptyState, Skeleton, ErrorState, BottomSheet, Dialog, Toast (ALT-411 e ALT-416: largura máxima 420px, altura mínima 56px, raio 16px, sem sombra pesada, 12px acima da barra inferior e no topo no computador, duração 4s, erro 6s e 10s quando houver Desfazer, ícone + texto, botão Desfazer quando reversível, fecha ao tocar, textos aprovados do Anexo; segunda linha contextual quando ambíguo conforme ALT-418), DatePicker, WidgetFrame. Estados normal, pressionado, foco, desabilitado, erro, carregando, offline. Texto legível, foco teclado, rótulos acessíveis. Não usar cor como único sinal. Valores ocultáveis sem modificar dados.

# Atlas de navegação e operações
Quatro abas fixas Início, Finanças, Investir, Academia. Topo perfil símbolo Nilo à esquerda, nilo. central, sino e menu à direita. Telas internas voltar circular 44px, título grande, conteúdo, CTA contextual (ALT-410). Centrais principais hero + grid 3×3; subcentrais 2–3 colunas; listas verticais; formulários uma coluna. Destinos compartilhados não duplicam código.
## Início
Primeiro nome, ocultar valores, patrimônio investido separado de orçamento, proventos, próximos vencimentos, Fusion e atalhos registrar gasto/aporte, carteira, metas. Widgets internos (ALT-414, L = largura útil): pequeno quadrado de (L-8)/2, médio L × (L-8)/2, grande para gráficos L × (L-8); adicionar/remover/reordenar/redimensionar/reset; salvar preferências. Reserva anel, proventos barras, Fusion diamantes, calendário, radar, patrimônio, Academia, orçamento, Sobras. Não widgets do sistema operacional.
## Acesso e configurações
Splash > boas-vindas > criar conta/entrar/Google/visitante > aceites > onboarding opcional > Início. Recuperar senha/verificar email/convite; menu, perfil, preferências, notificações, backup, segurança, ajuda, quem somos, transparência, sair.
## Finanças
Hero de resumo + nove cartões simétricos.
Contas: Minhas contas / Extrato / Transferências / Nova conta. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Cartões: Meus cartões / Faturas / Parcelamentos / Limites. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Movimentações: Receitas / Despesas / Transferências / Recorrências. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Minha Renda: Meus empregos / Holerites / Horas extras / Histórico salarial. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Cofres: Meus cofres / Meta mensal / Reserva / Histórico. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Compromissos: Financiamentos / Empréstimos / Amortização / Quitação. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Equilíbrio: Saúde financeira / Planejamento / Orçamento / Economia / Sobras. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Agenda: Calendário / A pagar / A receber / Lembretes. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Relatórios: Resumo mensal / Gastos / Patrimônio / Nilo Fiscal. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
## Investir
Hero de resumo + nove cartões simétricos.
Mercado: Pesquisar ativos / Rankings / Maiores altas / Maiores baixas. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Carteira: Meus ativos / Movimentações / Rentabilidade / Distribuição. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Proventos: Recebidos / A receber / Histórico / Eventos. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Análise Nilo: Fundamentos / Qualidade / Valuation / Comparar ativos. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Raio-X: Diversificação / Concentração / Riscos / Diagnóstico. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Radar: Favoritos / Preços-alvo / Oportunidades / Alertas. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Fusion: Supercalculadora / Renda fixa / Renda passiva / Simuladores. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Aportes: Simular aporte / Distribuição / Prioridades / Balanceamento. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Estratégias: Buy & Hold / Dividendos / Value / Crescimento / Compra Premiada / Dividendos Sintéticos. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
## Academia
Hero de resumo + nove cartões simétricos.
Essencial: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Investidor: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Fundamentos: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Valuation: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Métodos Nilo: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Estratégias: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Setores: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Glossário: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
Meus estudos: Trilha / Lição / Progresso. Abrir subcentral; selecionar item; detalhe; ação contextual; validar; confirmar; atualizar resumo; voltar preservando filtros.
## Operações transversais
Criar/editar/duplicar/excluir/arquivar conforme entidade; seleção conta/instituição/categoria/data; filtros e busca; confirmação; recibo local; offline pendente; conflito; retry; exportar; importar backup com prévia. Estados vazios, indisponível, erro, carregamento e sucesso distintos.
## Ficha de ação e FII
Busca > resultado > ficha > Resumo/Fundamentos/Dividendos/Valuation/Empresa (FII: Fundamentos/Patrimônio/Rendimentos/Valuation/Gestão/Relatórios) > gráfico/indicador > glossário ou simulação > radar/alvo. Nenhuma compra real.
## Fluxos críticos
Conta > Nova conta > formulário > confirmar > extrato. Cartão > Novo cartão > fatura > compra parcelada > registrar pagamento. Movimentação > tipo > campos condicionais > salvar. Minha Renda > emprego > holerite/jornada > salvar > histórico. Cofre > meta > destinar saldo > progresso. Compromisso > contrato manual > parcela > registrar > saldo informado. Equilíbrio > diagnóstico > Sobras > distribuição simulada > confirmar registro. Mercado > busca > ficha > valuation > simular aporte > sobra. Carteira > operação > classe > ativo/instituição > confirmar. Proventos > evento > receber > dividir destino. Fusion > método > entradas > resultado > salvar simulação. Academia > trilha > lição > concluir. Agenda > evento > abrir origem > registrar. Configurações > backup > prévia > confirmar.
## Referências visuais
Este catálogo descreve operações, não aprova imagens. As duas pranchas de mascotes foram recuperadas e preservadas. As imagens individuais de telas ainda não foram identificadas pelas marcações do proprietário. Não criar layouts genéricos, não usar imagens de terceiros como telas oficiais e não dar a reconstruções o status de original aprovado. Para as telas pendentes, interromper a homologação visual até recuperar a referência ou obter aprovação explícita de uma reconstrução.
## Catálogo específico de operações
### V001 — Acesso / Boas-vindas
Campos e conteúdo: Criar conta; Entrar; Google; Visitante. Ação: Escolher acesso. Resultado: Aceites antes do primeiro uso.
### V002 — Acesso / Criar conta
Campos e conteúdo: Nome; E-mail; Senha; Confirmar senha. Ação: Criar conta. Resultado: Verificação de e-mail e convite.
### V003 — Acesso / Termos e privacidade
Campos e conteúdo: Termos de uso; Política de privacidade; Dois aceites. Ação: Continuar. Resultado: Registrar versões e data.
### V004 — Acesso / Recuperar senha
Campos e conteúdo: E-mail. Ação: Enviar link. Resultado: Resposta neutra sem revelar cadastro.
### V005 — Início / Meu painel
Campos e conteúdo: Patrimônio investido; Orçamento mensal; Proventos; Fusion; Sobras. Ação: Personalizar painel. Resultado: Salvar layout por usuário.
### V006 — Início / Editar widgets
Campos e conteúdo: Reserva; Radar; Agenda; Academia; Tamanho P/M/G. Ação: Salvar painel. Resultado: Reordenar, remover e restaurar padrão.
### V007 — Finanças / Central Finanças
Campos e conteúdo: Contas; Cartões; Movimentações; Minha Renda; Cofres; Compromissos; Equilíbrio; Agenda; Relatórios. Ação: Novo lançamento. Resultado: Abrir formulário compartilhado.
### V008 — Contas / Minhas contas
Campos e conteúdo: Saldo disponível; Conta corrente; VA/VR restrito. Ação: Nova conta. Resultado: Lista e saldo consolidado.
### V009 — Contas / Nova conta
Campos e conteúdo: Nome; Instituição; Tipo; Moeda; Saldo inicial; Data. Ação: Salvar conta. Resultado: Saldo inicial não é receita.
### V010 — Contas / Extrato
Campos e conteúdo: Período; Categoria; Busca; Saldo. Ação: Exportar CSV. Resultado: Filtrar sem alterar lançamentos.
### V011 — Contas / Transferência
Campos e conteúdo: Origem; Destino; Valor; Data; Taxa/câmbio. Ação: Confirmar transferência. Resultado: Duas pernas atômicas; não é receita.
### V012 — Cartões / Meus cartões
Campos e conteúdo: Cartão demonstrativo; Limite estimado; Fatura atual. Ação: Novo cartão. Resultado: Sem dados bancários sensíveis.
### V013 — Cartões / Novo cartão
Campos e conteúdo: Apelido; Instituição; Limite; Fechamento; Vencimento. Ação: Salvar cartão. Resultado: Criar calendário de faturas.
### V014 — Cartões / Compra parcelada
Campos e conteúdo: Cartão; Descrição; Valor; Data; Parcelas; Categoria. Ação: Revisar parcelas. Resultado: Somar centavos exatamente.
### V015 — Cartões / Revisar parcelas
Campos e conteúdo: Total; Parcela 1; Parcela 2; Última parcela. Ação: Confirmar compra. Resultado: Atualizar faturas e compromissos.
### V016 — Cartões / Fatura
Campos e conteúdo: Compras; Parcelas; Total; Vencimento; Saldo pendente. Ação: Registrar pagamento. Resultado: Não executar pagamento real.
### V017 — Cartões / Pagamento de fatura
Campos e conteúdo: Conta; Valor; Data; Integral/parcial/mínimo. Ação: Confirmar registro. Resultado: Baixar caixa sem duplicar consumo.
### V018 — Cartões / Estorno
Campos e conteúdo: Compra original; Valor; Data; Motivo. Ação: Registrar estorno. Resultado: Vincular à compra e recalcular saldo.
### V019 — Movimentações / Novo lançamento
Campos e conteúdo: Receita/despesa/transferência; Valor; Categoria; Conta; Data; Status. Ação: Salvar lançamento. Resultado: Previsto não altera caixa.
### V020 — Movimentações / Recorrência
Campos e conteúdo: Valor fixo/estimado; Frequência; Dia; Fim opcional. Ação: Salvar recorrência. Resultado: Gerar ocorrências sem marcar pagas.
### V021 — Movimentações / Editar ocorrência
Campos e conteúdo: Esta ocorrência; Esta e futuras; Pausar. Ação: Confirmar alteração. Resultado: Preservar histórico.
### V022 — Minha Renda / Meus empregos
Campos e conteúdo: Empresa; Cargo; Regime; Salário base. Ação: Adicionar emprego. Resultado: Múltiplas fontes de renda.
### V023 — Minha Renda / Cadastro de emprego
Campos e conteúdo: Empresa; Cargo; Departamento; Admissão; Divisor; Conta. Ação: Salvar emprego. Resultado: Sem CPF ou matrícula.
### V024 — Minha Renda / Holerite
Campos e conteúdo: Competência; Proventos; Descontos; FGTS separado; Líquido. Ação: Registrar recebimento. Resultado: Uma única receita líquida.
### V025 — Minha Renda / Jornada e horas extras
Campos e conteúdo: Dias; Início; Fim; Intervalo; Horas; Adicional. Ação: Calcular estimativa. Resultado: Não presumir DSR ou imposto.
### V026 — Minha Renda / Histórico salarial
Campos e conteúdo: Período; Salário base; Líquido; Alterações. Ação: Registrar alteração. Resultado: Preservar versões.
### V027 — Minha Renda / Nilo Tempo
Campos e conteúdo: Renda líquida; Horas efetivas; Valor da compra. Ação: Calcular tempo. Resultado: Horas equivalentes; sem julgamento.
### V028 — Cofres / Meus cofres
Campos e conteúdo: Meta mensal; Reserva; Objetivos; Progresso. Ação: Criar cofre. Resultado: Destinação virtual.
### V029 — Cofres / Novo cofre
Campos e conteúdo: Nome; Ícone; Alvo opcional; Prazo; Prioridade; Aporte. Ação: Salvar cofre. Resultado: Não criar novo ativo.
### V030 — Cofres / Destinar recursos
Campos e conteúdo: Conta vinculada; Valor; Saldo livre. Ação: Confirmar destinação. Resultado: Impedir dupla reserva.
### V031 — Cofres / Reserva de emergência
Campos e conteúdo: Despesas essenciais; Meses; Saldo reservado. Ação: Atualizar meta. Resultado: Cobertura e valor faltante.
### V032 — Compromissos / Meus compromissos
Campos e conteúdo: Saldo informado; Parcelas; Próximo vencimento. Ação: Novo compromisso. Resultado: Separar saldo de soma nominal.
### V033 — Compromissos / Novo financiamento
Campos e conteúdo: Instituição; Entrada; Financiado; Parcelas; CET; Sistema. Ação: Salvar compromisso. Resultado: Agenda vinculada.
### V034 — Compromissos / Registrar parcela
Campos e conteúdo: Valor; Data; Conta; Principal; Juros. Ação: Confirmar registro. Resultado: Atualizar dívida sem duplicação.
### V035 — Compromissos / Simular quitação
Campos e conteúdo: Parcelas restantes; Proposta do credor; Custos. Ação: Comparar. Resultado: Economia nominal; não inventar saldo.
### V036 — Equilíbrio / Saúde financeira
Campos e conteúdo: Receita líquida; Essenciais; Flexíveis; Dispensáveis; Dívidas. Ação: Planejar mês. Resultado: Diagnóstico determinístico.
### V037 — Equilíbrio / Orçamento
Campos e conteúdo: Categoria; Limite; Realizado; Previsto. Ação: Salvar orçamento. Resultado: Alertar excesso sem bloquear gasto.
### V038 — Equilíbrio / Plano de economia
Campos e conteúdo: Meta; Cortes sugeridos; Obrigações protegidas. Ação: Confirmar plano. Resultado: Não cancelar serviços.
### V039 — Equilíbrio / Nilo Sobras
Campos e conteúdo: Receitas; Despesas; Aportes; Pendências; Reservas. Ação: Distribuir sobra. Resultado: Conciliar caixa e compromissos.
### V040 — Equilíbrio / Distribuição de sobra
Campos e conteúdo: Reserva; Dívidas; Cofres; Investimentos; Lazer. Ação: Confirmar destinação. Resultado: Percentuais somam 100%; sem transferência real.
### V041 — Agenda / Calendário
Campos e conteúdo: Mês; A pagar; A receber; Vencimentos. Ação: Abrir evento. Resultado: Origem única.
### V042 — Agenda / Detalhe do evento
Campos e conteúdo: Data; Valor; Origem; Lembrete. Ação: Registrar realização. Resultado: Atualizar registro original.
### V043 — Relatórios / Meu mês no Nilo
Campos e conteúdo: Receitas; Despesas; Economia; Patrimônio. Ação: Exportar relatório. Resultado: Separar caixa e investimentos.
### V044 — Relatórios / Bens pessoais
Campos e conteúdo: Tipo; Nome; Valor informado; Data. Ação: Salvar bem. Resultado: Sem FIPE automática.
### V045 — Relatórios / Nilo Fiscal
Campos e conteúdo: Ano; Posição 31/12; Rendimentos; Resultados; Checklist. Ação: Exportar CSV/PDF. Resultado: Não emitir DARF.
### V046 — Investir / Central Investir
Campos e conteúdo: Mercado; Carteira; Proventos; Análise Nilo; Raio-X; Radar; Fusion; Aportes; Estratégias. Ação: Pesquisar ativo. Resultado: Catálogo dinâmico.
### V047 — Mercado / Pesquisar ativos
Campos e conteúdo: Ticker ou nome; Classe; Segmento; Resultados. Ação: Abrir ficha. Resultado: Busca paginada e cache.
### V048 — Mercado / Rankings
Campos e conteúdo: Universo; Indicador; Segmento; Data; Cobertura. Ação: Aplicar filtros. Resultado: Excluir denominadores inválidos.
### V049 — Mercado / Altas e baixas
Campos e conteúdo: Período; Variação; Volume; Fonte. Ação: Abrir ativo. Resultado: Não usar cotação antiga como atual.
### V050 — Análise Nilo / Ficha de ação
Campos e conteúdo: Cotação; P/L; P/VP; ROE; DY; Gráfico. Ação: Ver fundamentos. Resultado: Fonte e data por indicador.
### V051 — Análise Nilo / Fundamentos de ação
Campos e conteúdo: Receita; Lucro; ROIC; Dívida; Margens; CAGR. Ação: Ver histórico. Resultado: Adaptar ao setor.
### V052 — Análise Nilo / Ficha de FII
Campos e conteúdo: Segmento; P/VP; VP/cota; DY; Liquidez; Patrimônio; Cotistas. Ação: Ver patrimônio. Resultado: Dados ausentes identificados.
### V053 — Análise Nilo / FII de tijolo
Campos e conteúdo: Imóveis; Vacância física/financeira; Locatários; Contratos. Ação: Ver riscos. Resultado: Concentração e vencimentos.
### V054 — Análise Nilo / FII de papel
Campos e conteúdo: CRI; CDI/IPCA; Devedores; LTV; Inadimplência. Ação: Ver riscos. Resultado: Não aplicar vacância de imóveis.
### V055 — Análise Nilo / Rendimentos FII
Campos e conteúdo: Último rendimento; DY12m; Histórico anual; Recorrência. Ação: Ver valuation. Resultado: Separar amortização e extraordinários.
### V056 — Análise Nilo / Valuation FII
Campos e conteúdo: VP; Rendimento recorrente; Yield alvo; P/VP alvo; Margem. Ação: Calcular referência. Resultado: Métodos separados e quatro faixas.
### V057 — Análise Nilo / Valuation ação
Campos e conteúdo: LPA; VPA; Dividendo sustentável; Método; Margem. Ação: Calcular referência. Resultado: Graham apenas quando aplicável.
### V058 — Análise Nilo / Qualidade e score
Campos e conteúdo: Qualidade; Riscos; Gestão; Cobertura; Preço separado. Ação: Ver critérios. Resultado: Sem nota falsa por dados ausentes.
### V059 — Análise Nilo / Comparar ativos
Campos e conteúdo: Ativo 1; Ativo 2; Ativo 3 opcional; Ativo 4 opcional. Ação: Comparar. Resultado: Mesma unidade e período.
### V060 — Carteira / Minha carteira
Campos e conteúdo: Patrimônio; Custo; Rentabilidade; Instituição; Classe. Ação: Nova operação. Resultado: Uma carteira consolidada.
### V061 — Carteira / Compra e venda
Campos e conteúdo: Classe; Ativo; Quantidade; Preço; Custos; Data; Custódia. Ação: Revisar operação. Resultado: Validar saldo e custo médio.
### V062 — Carteira / Renda fixa
Campos e conteúdo: Emissor; Custódia; Indexador; Taxa; Aplicação; Vencimento; Liquidez. Ação: Registrar aplicação. Resultado: Taxas e tributação estimadas.
### V063 — Carteira / Ativo manual
Campos e conteúdo: Classe; Nome; Moeda; Quantidade; Valor; Data. Ação: Salvar ativo. Resultado: Marcar origem manual.
### V064 — Carteira / Transferência de custódia
Campos e conteúdo: Ativo; Origem; Destino; Quantidade; Data. Ação: Confirmar transferência. Resultado: Não registrar venda.
### V065 — Carteira / Rentabilidade
Campos e conteúdo: Período; TWR; XIRR; Aportes; Proventos. Ação: Ver distribuição. Resultado: Indisponível se dados insuficientes.
### V066 — Proventos / Central de proventos
Campos e conteúdo: Recebidos; A receber; Histórico; Eventos. Ação: Registrar recebimento. Resultado: Não creditar antes da confirmação.
### V067 — Proventos / Destinar provento
Campos e conteúdo: Valor líquido; Manter caixa; Reinvestir; Transferir; Cofre. Ação: Confirmar divisão. Resultado: Sem duplicar renda.
### V068 — Proventos / Evento corporativo
Campos e conteúdo: Tipo; Data; Quantidade; Fator; Custo; Fonte. Ação: Revisar evento. Resultado: Preservar custo total no split.
### V069 — Raio-X / Diagnóstico da carteira
Campos e conteúdo: Classes; Setores; Emissores; Custódia; Concentração. Ação: Ver riscos. Resultado: Cobertura explícita.
### V070 — Radar / Favoritos e alvos
Campos e conteúdo: Ativo; Preço atual; Preço-alvo; Data. Ação: Salvar alerta. Resultado: Avaliar na atualização de dados.
### V071 — Fusion / Central Fusion
Campos e conteúdo: Supercalculadora; Renda fixa; Renda passiva; Simuladores. Ação: Escolher método. Resultado: Motor compartilhado.
### V072 — Fusion / Compra Premiada
Campos e conteúdo: Ativo; Spot; Strike; Prêmio; Quantidade; Vencimento; Custos. Ação: Simular PUT. Resultado: Reserva, custo efetivo, perda máxima.
### V073 — Fusion / Dividendos Sintéticos
Campos e conteúdo: Ativo; Posição; Custo; Strike; Prêmio; Vencimento; Custos. Ação: Simular CALL. Resultado: Validar cobertura e limitar ganho.
### V074 — Fusion / Nilo Futuro
Campos e conteúdo: Economia mensal; Prazo; Taxa; Inflação; Custos. Ação: Simular futuro. Resultado: Cenários sem garantia.
### V075 — Fusion / Nilo Liberdade
Campos e conteúdo: Renda desejada; Yield; Patrimônio; Despesas essenciais. Ação: Calcular meta. Resultado: Estimativa de cobertura.
### V076 — Fusion / Juros compostos
Campos e conteúdo: Capital; Aporte; Taxa; Prazo. Ação: Calcular. Resultado: Taxa equivalente e hipótese explícita.
### V077 — Aportes / Simular aporte
Campos e conteúdo: Capital; Objetivos; Ativos; Preços-teto; Custos. Ação: Simular distribuição. Resultado: Não alterar carteira.
### V078 — Aportes / Resultado e sobras
Campos e conteúdo: Quantidades; Total; Custos; Saldo residual. Ação: Salvar simulação. Resultado: Sobra real só após registro.
### V079 — Estratégias / Central de estratégias
Campos e conteúdo: Buy & Hold; Dividendos; Value; Crescimento; Compra Premiada; Dividendos Sintéticos. Ação: Abrir estratégia. Resultado: Teoria, risco, simulador.
### V080 — Estratégias / Laboratório
Campos e conteúdo: Simulações salvas; Compra direta; PUT; Manter; CALL. Ação: Comparar cenários. Resultado: Não executar ordens.
### V081 — Academia / Central Academia
Campos e conteúdo: Essencial; Investidor; Fundamentos; Valuation; Métodos Nilo; Estratégias; Setores; Glossário; Meus estudos. Ação: Continuar estudo. Resultado: Progresso por usuário.
### V082 — Academia / Trilha de estudos
Campos e conteúdo: Módulos; Aulas; Duração; Progresso. Ação: Abrir aula. Resultado: Conteúdo offline.
### V083 — Academia / Leitor de aula
Campos e conteúdo: Título; Exemplo; Riscos; Glossário; Próxima aula. Ação: Marcar concluída. Resultado: Salvar progresso.
### V084 — Academia / Glossário
Campos e conteúdo: Pesquisar termo; Definição; Fórmula; Exemplo. Ação: Abrir termo. Resultado: Links contextuais.
### V085 — Academia / Meus estudos
Campos e conteúdo: Progresso; Favoritos; Continuar. Ação: Retomar aula. Resultado: Sem XP ou loja.
### V086 — Perfil / Meu perfil
Campos e conteúdo: Nome; Foto opcional; Conhecimento; Risco; Objetivos. Ação: Editar perfil. Resultado: Conhecimento separado de risco.
### V087 — Perfil / Questionário
Campos e conteúdo: Experiência; Objetivo; Horizonte; Queda 20%; Liquidez; Reserva. Ação: Salvar preferências. Resultado: Não é suitability formal.
### V088 — Menu / Configurações
Campos e conteúdo: Personalização; Minha conta; Institucional; Sair. Ação: Abrir seção. Resultado: Menu agrupado.
### V089 — Menu / Preferências de investimentos
Campos e conteúdo: Yield; Margem; Histórico; Método; Parâmetros FII. Ação: Salvar preferências. Resultado: Motor comum; override local.
### V090 — Menu / Notificações
Campos e conteúdo: Todas; Investimentos; Finanças; Metas; Nilo. Ação: Marcar lidas. Resultado: Sem monitoramento contínuo prometido.
### V091 — Menu / Backup e sincronização
Campos e conteúdo: Status; Exportar; Restaurar; Sincronizar agora. Ação: Exportar backup. Resultado: JSON versionado sem credenciais.
### V092 — Menu / Restaurar backup
Campos e conteúdo: Arquivo; Validação; Prévia; Mesclar/substituir. Ação: Confirmar restauração. Resultado: Backup anterior e isolamento.
### V093 — Menu / Conflito de sincronização
Campos e conteúdo: Versão local; Versão remota; Diferenças. Ação: Resolver conflito. Resultado: Preservar ambas até decisão.
### V094 — Menu / Segurança e privacidade
Campos e conteúdo: Senha; Sessões; Exportar; Excluir conta. Ação: Gerenciar segurança. Resultado: Reautenticar ação sensível.
### V095 — Menu / Ajuda e suporte
Campos e conteúdo: Busca FAQ; Tutoriais; Diagnóstico revisado. Ação: Enviar sugestão. Resultado: App de e-mail; sem dados privados.
### V096 — Menu / Transparência
Campos e conteúdo: Termos; Privacidade; Metodologia; Fontes; Riscos. Ação: Ler documento. Resultado: Versão e data.

# Finanças — domínio de fluxo de caixa
Separar patrimônio investido, orçamento e caixa. Lançamentos manuais, sem conexão bancária. Valores previstos não alteram saldo realizado. Transferência tem duas pernas vinculadas, não receita/despesa. Aporte não é consumo; resgate não é renda integral. Provento permanece em Investir até transferência explícita. Cofre é destinação virtual, não novo ativo. Exibir competência e caixa separadamente.
## Contas e extrato
Cadastrar nome, instituição opcional compartilhada, tipo (corrente, digital, poupança, dinheiro, VA/VR, internacional, outra), moeda, saldo inicial e data, incluir no consolidado. Sem agência, número ou senha. Saldo inicial não é receita; cheque especial não é ativo. VA/VR restrito separado. Extrato por período, categoria, busca, edição, duplicação, CSV, ajuste auditável, arquivar preservando histórico. Transferir origem/destino, valor, data, taxa e câmbio se necessário. Não duplicar saldos.
## Cartões
Cartão demonstrativo, sem chip, número, CVV, validade ou senha. Nome, instituição, bandeira/cor opcionais, limite manual, fechamento/vencimento. Exibir limite estimado, compras, faturas abertas/fechadas, parcelas futuras e histórico. Compra parcelada gera parcelas cuja soma exata é o total; diferença de centavos na última. Pagamento integral/parcial/mínimo informado/antecipado, conta e data; saldo não pago pode gerar juros. Registrar juros, anuidade, estorno vinculado, renegociação, compartilhamento de limite. Não duplicar consumo ao pagar fatura. Não oferecer botão de pagamento real.
## Movimentações e categorias
Formulário único: despesa/receita/transferência, valor, data, conta, categoria/subcategoria, descrição, forma Pix/débito/crédito/dinheiro/boleto, previsto/realizado, recorrência, cartão e parcelas quando aplicável. Editar, duplicar, excluir com confirmação. Categorias editáveis/arquiváveis: Moradia (aluguel, financiamento, condomínio, IPTU, água, energia, gás, internet); Obras (material, mão de obra, pintura, reparos, móveis); Veículos (combustível, óleo, manutenção, pneus, seguro, IPVA, licenciamento, estacionamento); Transporte (Uber, 99, ônibus, táxi, pedágio); Saúde (planos, farmácia, consultas, exames, dentista); Alimentação (mercado, padaria, restaurante, delivery); Bem-estar (academia, esporte, cuidados); Assinaturas (streaming, apps, armazenamento); Animais (ração, veterinário, medicamentos); Educação; Compras pessoais; Lazer; Obrigações; Doações; Outros. Receitas: salário, horas extras, comissão, benefícios restritos, PLR, 13º, férias, bônus, vendas, extra, aluguel, pensão, restituições. Reembolso/estorno não inflar renda. Tags opcionais por projeto/veículo/animal.
## Minha Renda
Múltiplos empregos e fontes CLT/PJ/MEI/autônomo/servidor/aposentadoria/pensão/aluguel/extra. Empresa, cargo, departamento, regime, admissão, salário base, divisor, conta, principal. Holerite simples líquido ou detalhado: rubricas customizadas de proventos/descontos, DSR, INSS, IRRF, plano saúde, odontológico, transporte, alimentação, consignado, adiantamento, faltas, sindicato, previdência; FGTS informado separado. Não coletar CPF/matrícula/documento. Histórico salarial, promoções, convenções, férias, 13º, PLR previstos. Jornada por dia, início/fim/intervalo, 5x2/6x1/12x36, divisor configurável, horas extras 50/75/100% ou custom, banco de horas e exceções. Não presumir domingo 100%, DSR ou imposto automático. Líquido recebido uma única vez; não descontar novamente consignado já no líquido.
## Cofres
Meta com nome, ícone, cor, alvo/prazo opcionais, prioridade, instituição, aporte mensal, lembrete, depósitos/retiradas virtuais. Meta mensal aberta, reserva de emergência 3/6/9/12 meses ou custom, despesas essenciais editáveis, cobertura, histórico, pausar/concluir/arquivar. Vincular saldo real sem dupla destinação. Comparar soma das metas com capacidade mensal. Não mover dinheiro.
## Compromissos
Financiamentos e empréstimos: instituição, apelido, valor bem, entrada, financiado, parcelas totais/pagas, valor, vencimento, taxa/CET opcionais, Price/SAC/outro/desconhecido, saldo devedor informado. Diferenciar soma nominal restante de saldo para quitação. Registrar integral/parcial/antecipação, principal/juros/taxas quando disponíveis, renegociação e histórico. Comparar cotação de quitação informada; não inventar saldo. Snowball menor saldo, avalanche maior taxa, escolha manual. Não duplicar consignado/cartão.
## Equilíbrio e Sobras
Diagnóstico determinístico: renda líquida recebida, gastos essenciais/flexíveis/dispensáveis editáveis, compromissos, orçamento por categoria, reserva, dívidas, economia. Comparar meses, detectar assinaturas e aumentos, propor cortes dispensáveis antes dos flexíveis, proteger obrigações. Planejamento só após confirmação; não cancelar serviços. Margem para novos gastos compartilhada entre cartões, não multiplicar por cartão. Sobras = receitas realizadas menos despesas realizadas e aportes líquidos destinados no período, conciliados com caixa e obrigações; não confundir sobra de fluxo com saldo bancário. Deduzir compromissos pendentes e valores já reservados antes de sugerir distribuição. Regras personalizáveis reserva/dívida/cofres/investimento/lazer; sem movimentação automática. Se déficit, mostrar déficit. Nilo Tempo: custo da compra dividido por renda líquida por hora; sem julgamento.
## Agenda e recorrência
Uma engine: semanal, quinzenal, mensal, bimestral, trimestral, semestral, anual; dia fixo, valor fixo ou estimado, fim opcional. Dia 29–31 ajustar ao último dia do mês e voltar ao dia original quando existir (ALT-415), preservando a regra original. Editar ocorrência ou futuras, pausar/cancelar sem apagar passado. Nunca marcar pago automaticamente. Calendário salários, faturas, contas, parcelas, metas, proventos, vencimento renda fixa/opções e eventos manuais. Previsão diária de saldo, mês final, lembretes dia/1/3/7/15 dias. Abrir registro de origem. Provento não entra no caixa pessoal sem transferência.
## Relatórios e Nilo Fiscal
Mensal/anual/custom, filtros conta/instituição/categoria/fonte. Receitas, despesas, economia, salário, dívida, patrimônio líquido, investimentos e proventos separados. Bens pessoais manuais (imóvel, carro, moto, terreno), valor informado sem FIPE/API. Patrimônio líquido = ativos menos passivos sem duplicar cofres. Meu mês no Nilo: resumo determinístico interno. Exportar CSV e PDF simples. Fiscal anual: posição 31/12 custo e mercado separados, rendimentos, resultados realizados, opções, salários por fonte, dívidas, checklist informes e comprovantes; regras fiscais versionadas com fonte oficial. Não calcular imposto definitivo, emitir DARF ou enviar declaração. Sem upload de documentos.
## Contratos de tela e homologação
### V007 — Central Finanças
Exibir: Contas; Cartões; Movimentações; Minha Renda; Cofres; Compromissos; Equilíbrio; Agenda; Relatórios. Ação principal: Novo lançamento. Aceite: Abrir formulário compartilhado. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V008 — Minhas contas
Exibir: Saldo disponível; Conta corrente; VA/VR restrito. Ação principal: Nova conta. Aceite: Lista e saldo consolidado. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V009 — Nova conta
Exibir: Nome; Instituição; Tipo; Moeda; Saldo inicial; Data. Ação principal: Salvar conta. Aceite: Saldo inicial não é receita. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V010 — Extrato
Exibir: Período; Categoria; Busca; Saldo. Ação principal: Exportar CSV. Aceite: Filtrar sem alterar lançamentos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V011 — Transferência
Exibir: Origem; Destino; Valor; Data; Taxa/câmbio. Ação principal: Confirmar transferência. Aceite: Duas pernas atômicas; não é receita. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V012 — Meus cartões
Exibir: Cartão demonstrativo; Limite estimado; Fatura atual. Ação principal: Novo cartão. Aceite: Sem dados bancários sensíveis. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V013 — Novo cartão
Exibir: Apelido; Instituição; Limite; Fechamento; Vencimento. Ação principal: Salvar cartão. Aceite: Criar calendário de faturas. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V014 — Compra parcelada
Exibir: Cartão; Descrição; Valor; Data; Parcelas; Categoria. Ação principal: Revisar parcelas. Aceite: Somar centavos exatamente. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V015 — Revisar parcelas
Exibir: Total; Parcela 1; Parcela 2; Última parcela. Ação principal: Confirmar compra. Aceite: Atualizar faturas e compromissos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V016 — Fatura
Exibir: Compras; Parcelas; Total; Vencimento; Saldo pendente. Ação principal: Registrar pagamento. Aceite: Não executar pagamento real. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V017 — Pagamento de fatura
Exibir: Conta; Valor; Data; Integral/parcial/mínimo. Ação principal: Confirmar registro. Aceite: Baixar caixa sem duplicar consumo. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V018 — Estorno
Exibir: Compra original; Valor; Data; Motivo. Ação principal: Registrar estorno. Aceite: Vincular à compra e recalcular saldo. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V019 — Novo lançamento
Exibir: Receita/despesa/transferência; Valor; Categoria; Conta; Data; Status. Ação principal: Salvar lançamento. Aceite: Previsto não altera caixa. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V020 — Recorrência
Exibir: Valor fixo/estimado; Frequência; Dia; Fim opcional. Ação principal: Salvar recorrência. Aceite: Gerar ocorrências sem marcar pagas. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V021 — Editar ocorrência
Exibir: Esta ocorrência; Esta e futuras; Pausar. Ação principal: Confirmar alteração. Aceite: Preservar histórico. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V022 — Meus empregos
Exibir: Empresa; Cargo; Regime; Salário base. Ação principal: Adicionar emprego. Aceite: Múltiplas fontes de renda. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V023 — Cadastro de emprego
Exibir: Empresa; Cargo; Departamento; Admissão; Divisor; Conta. Ação principal: Salvar emprego. Aceite: Sem CPF ou matrícula. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V024 — Holerite
Exibir: Competência; Proventos; Descontos; FGTS separado; Líquido. Ação principal: Registrar recebimento. Aceite: Uma única receita líquida. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V025 — Jornada e horas extras
Exibir: Dias; Início; Fim; Intervalo; Horas; Adicional. Ação principal: Calcular estimativa. Aceite: Não presumir DSR ou imposto. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V026 — Histórico salarial
Exibir: Período; Salário base; Líquido; Alterações. Ação principal: Registrar alteração. Aceite: Preservar versões. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V027 — Nilo Tempo
Exibir: Renda líquida; Horas efetivas; Valor da compra. Ação principal: Calcular tempo. Aceite: Horas equivalentes; sem julgamento. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V028 — Meus cofres
Exibir: Meta mensal; Reserva; Objetivos; Progresso. Ação principal: Criar cofre. Aceite: Destinação virtual. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V029 — Novo cofre
Exibir: Nome; Ícone; Alvo opcional; Prazo; Prioridade; Aporte. Ação principal: Salvar cofre. Aceite: Não criar novo ativo. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V030 — Destinar recursos
Exibir: Conta vinculada; Valor; Saldo livre. Ação principal: Confirmar destinação. Aceite: Impedir dupla reserva. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V031 — Reserva de emergência
Exibir: Despesas essenciais; Meses; Saldo reservado. Ação principal: Atualizar meta. Aceite: Cobertura e valor faltante. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V032 — Meus compromissos
Exibir: Saldo informado; Parcelas; Próximo vencimento. Ação principal: Novo compromisso. Aceite: Separar saldo de soma nominal. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V033 — Novo financiamento
Exibir: Instituição; Entrada; Financiado; Parcelas; CET; Sistema. Ação principal: Salvar compromisso. Aceite: Agenda vinculada. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V034 — Registrar parcela
Exibir: Valor; Data; Conta; Principal; Juros. Ação principal: Confirmar registro. Aceite: Atualizar dívida sem duplicação. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V035 — Simular quitação
Exibir: Parcelas restantes; Proposta do credor; Custos. Ação principal: Comparar. Aceite: Economia nominal; não inventar saldo. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V036 — Saúde financeira
Exibir: Receita líquida; Essenciais; Flexíveis; Dispensáveis; Dívidas. Ação principal: Planejar mês. Aceite: Diagnóstico determinístico. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V037 — Orçamento
Exibir: Categoria; Limite; Realizado; Previsto. Ação principal: Salvar orçamento. Aceite: Alertar excesso sem bloquear gasto. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V038 — Plano de economia
Exibir: Meta; Cortes sugeridos; Obrigações protegidas. Ação principal: Confirmar plano. Aceite: Não cancelar serviços. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V039 — Nilo Sobras
Exibir: Receitas; Despesas; Aportes; Pendências; Reservas. Ação principal: Distribuir sobra. Aceite: Conciliar caixa e compromissos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V040 — Distribuição de sobra
Exibir: Reserva; Dívidas; Cofres; Investimentos; Lazer. Ação principal: Confirmar destinação. Aceite: Percentuais somam 100%; sem transferência real. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V041 — Calendário
Exibir: Mês; A pagar; A receber; Vencimentos. Ação principal: Abrir evento. Aceite: Origem única. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V042 — Detalhe do evento
Exibir: Data; Valor; Origem; Lembrete. Ação principal: Registrar realização. Aceite: Atualizar registro original. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V043 — Meu mês no Nilo
Exibir: Receitas; Despesas; Economia; Patrimônio. Ação principal: Exportar relatório. Aceite: Separar caixa e investimentos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V044 — Bens pessoais
Exibir: Tipo; Nome; Valor informado; Data. Ação principal: Salvar bem. Aceite: Sem FIPE automática. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V045 — Nilo Fiscal
Exibir: Ano; Posição 31/12; Rendimentos; Resultados; Checklist. Ação principal: Exportar CSV/PDF. Aceite: Não emitir DARF. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.

# Investir — carteira e mercado
Uma carteira multiclasse por usuário, filtro instituição/custódia. Instituição opcional reutilizável; emissor distinto de custodiante. Classes: ON, PN, units, FIIs, FIAGRO, ETF, BDR, CDB, RDB, LCI, LCA, LC, CRI, CRA, debêntures, Tesouro Selic/Prefixado/IPCA, fundos, ações internacionais, REIT, cripto, PGBL/VGBL, custom. Manual fora da cobertura. Renda fixa: emissor, indexador, taxa, aplicação, vencimento, liquidez, estimativa bruto/líquido e premissas fiscais. Moeda e câmbio com fonte/data. Previdência aporte patrimonial, não consumo.
## Mercado
Busca dinâmica por ticker/nome, não lista pré-selecionada. Catálogo B3 conforme cobertura e licença; ON/PN/fracionário sem duplicar instrumento, ativos deslistados preservados. Debounce 300ms, paginação, cancelamento, cache, filtros classe/setor. Cotações fonte/moeda/data/hora America/Sao_Paulo/atraso. Sem rede: último dado com aviso; ausente não é zero. Logos autorizados ou iniciais. Rankings DY, ROE/ROIC, CAGR, dívida, margem, P/VP, liquidez, altas/baixas, segmento, qualidade e preço separados; universo e data explícitos. Radar favoritos, alvos, oportunidades pelo método, alertas ao atualizar dados. Comparar 2–4 ativos.
## Carteira e eventos
Resumo custo, valor atual, caixa, rentabilidade, proventos, composição classe/setor/ativo/instituição, evolução. Operações compra/venda, quantidade, preço, custos, data, instituição, nota; subscrição, bonificação, desdobramento/grupamento, amortização, incorporação, ticker, transferência de custódia, vencimento, opções. Confirmação assistida para eventos, não alterar custo automaticamente sem evidência. Proventos dividendos/JCP/FII, data-com/ex/pagamento, bruto/líquido, anunciado/a receber/recebido. Dividir entre caixa/reinvestir/transferir/earmark cofre, sem dinheiro real. Premium de opção separado. Gráficos preço 1M/6M/1A/5A/máx, proventos anuais, média 5 anos completos, CAGR, ano parcial marcado; indicadores selecionáveis em gráfico único. TWR/XIRR só com dados suficientes.
## Ações — Análise Nilo
Ficha Resumo/Fundamentos/Dividendos/Valuation/Empresa. P/L, P/VP, P/EBIT, EV/EBITDA, ROE, ROIC, ROCE, ROA, DY, payout, LPA, VPA, margens, dívida líquida/EBITDA, liquidez, CAGR receita/lucro, fluxo de caixa, volume, governança, acionistas quando disponíveis. Bancos: ROE, inadimplência, eficiência, Basileia; seguros: sinistralidade e ROE; elétrica/saneamento: dívida, capex, caixa; indústria: ROIC, margens, crescimento. Não aplicar métricas incompatíveis. Qualidade, preço e adequação separados; pesos transparentes, cobertura e ausência explícitas. Sem IA generativa.
## FIIs — motor próprio
P/VP, VP/cota, PL, valor mercado, DY12m, DY médio 3/5 anos, rendimento recente, liquidez financeira diária média (janela indicada), cotistas, número de ativos, taxas administração/gestão/performance, alavancagem, resultado recorrente, reservas, retorno total, drawdown. Logística: galpões/localização/vacância/inquilinos/vencimentos; shopping: ocupação/vendas/fluxo/NOI/inadimplência; lajes: vacância física/financeira/qualidade; renda urbana: locatários, contratos típicos/atípicos, reajustes; papel: crédito, garantias, LTV, devedores, CDI/IPCA, inadimplência; híbrido/FOF: composição, custos, concentração; outros hotéis, hospitais, residencial, desenvolvimento; FIAGRO separado. Mostrar data do informe e fonte. Não inferir vacância zero para papel. Score proposto 25 qualidade, 20 sustentabilidade, 20 saúde/risco, 15 diversificação, 10 gestão/transparência, 10 liquidez; validar critérios por segmento antes de publicar nota. Dados insuficientes: sem nota conclusiva. Valuation por rendimento recorrente, VP ajustado, mediana P/VP histórica e pares do segmento; Graham não se aplica indiscriminadamente. Gráficos P/VP, VP, vacância, rendimentos, DY e resultado conforme dados. Rankings por segmento, liquidez, DY, P/VP, patrimônio, vacância, consistência, margem e score. Não confundir desconto patrimonial com qualidade.
## Raio-X, Aportes e Estratégias
Raio-X concentração classe/setor/ativo/gestor/emissor/custódia, locatário/devedor/indexador quando disponível, riscos e cobertura. Aportes simular capital 50/100/200/custom, objetivos e limites definidos pelo usuário, quantidade inteira quando exigida, custos, saldo residual acumulável no caixa de investimentos, proventos disponíveis sem duplicar. Não comprar só para zerar saldo. Se simulação não executada, não alterar carteira. Estratégias Buy & Hold, Dividendos, Value, Crescimento, Compra Premiada (PUT garantida em caixa), Dividendos Sintéticos (CALL coberta). Cada uma com teoria, risco, simulação e comparação; laboratório de simulações salvas dentro de Estratégias, sem nova aba. Não prometer prêmio ou retorno. Fusion integra valuation, renda fixa, renda passiva, opções e simuladores independentes com motor comum.
## Contratos de tela e homologação
### V046 — Central Investir
Exibir: Mercado; Carteira; Proventos; Análise Nilo; Raio-X; Radar; Fusion; Aportes; Estratégias. Ação principal: Pesquisar ativo. Aceite: Catálogo dinâmico. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V047 — Pesquisar ativos
Exibir: Ticker ou nome; Classe; Segmento; Resultados. Ação principal: Abrir ficha. Aceite: Busca paginada e cache. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V048 — Rankings
Exibir: Universo; Indicador; Segmento; Data; Cobertura. Ação principal: Aplicar filtros. Aceite: Excluir denominadores inválidos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V049 — Altas e baixas
Exibir: Período; Variação; Volume; Fonte. Ação principal: Abrir ativo. Aceite: Não usar cotação antiga como atual. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V050 — Ficha de ação
Exibir: Cotação; P/L; P/VP; ROE; DY; Gráfico. Ação principal: Ver fundamentos. Aceite: Fonte e data por indicador. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V051 — Fundamentos de ação
Exibir: Receita; Lucro; ROIC; Dívida; Margens; CAGR. Ação principal: Ver histórico. Aceite: Adaptar ao setor. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V052 — Ficha de FII
Exibir: Segmento; P/VP; VP/cota; DY; Liquidez; Patrimônio; Cotistas. Ação principal: Ver patrimônio. Aceite: Dados ausentes identificados. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V053 — FII de tijolo
Exibir: Imóveis; Vacância física/financeira; Locatários; Contratos. Ação principal: Ver riscos. Aceite: Concentração e vencimentos. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V054 — FII de papel
Exibir: CRI; CDI/IPCA; Devedores; LTV; Inadimplência. Ação principal: Ver riscos. Aceite: Não aplicar vacância de imóveis. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V055 — Rendimentos FII
Exibir: Último rendimento; DY12m; Histórico anual; Recorrência. Ação principal: Ver valuation. Aceite: Separar amortização e extraordinários. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V056 — Valuation FII
Exibir: VP; Rendimento recorrente; Yield alvo; P/VP alvo; Margem. Ação principal: Calcular referência. Aceite: Métodos separados e quatro faixas. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V057 — Valuation ação
Exibir: LPA; VPA; Dividendo sustentável; Método; Margem. Ação principal: Calcular referência. Aceite: Graham apenas quando aplicável. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V058 — Qualidade e score
Exibir: Qualidade; Riscos; Gestão; Cobertura; Preço separado. Ação principal: Ver critérios. Aceite: Sem nota falsa por dados ausentes. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V059 — Comparar ativos
Exibir: Ativo 1; Ativo 2; Ativo 3 opcional; Ativo 4 opcional. Ação principal: Comparar. Aceite: Mesma unidade e período. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V060 — Minha carteira
Exibir: Patrimônio; Custo; Rentabilidade; Instituição; Classe. Ação principal: Nova operação. Aceite: Uma carteira consolidada. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V061 — Compra e venda
Exibir: Classe; Ativo; Quantidade; Preço; Custos; Data; Custódia. Ação principal: Revisar operação. Aceite: Validar saldo e custo médio. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V062 — Renda fixa
Exibir: Emissor; Custódia; Indexador; Taxa; Aplicação; Vencimento; Liquidez. Ação principal: Registrar aplicação. Aceite: Taxas e tributação estimadas. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V063 — Ativo manual
Exibir: Classe; Nome; Moeda; Quantidade; Valor; Data. Ação principal: Salvar ativo. Aceite: Marcar origem manual. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V064 — Transferência de custódia
Exibir: Ativo; Origem; Destino; Quantidade; Data. Ação principal: Confirmar transferência. Aceite: Não registrar venda. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V065 — Rentabilidade
Exibir: Período; TWR; XIRR; Aportes; Proventos. Ação principal: Ver distribuição. Aceite: Indisponível se dados insuficientes. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V066 — Central de proventos
Exibir: Recebidos; A receber; Histórico; Eventos. Ação principal: Registrar recebimento. Aceite: Não creditar antes da confirmação. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V067 — Destinar provento
Exibir: Valor líquido; Manter caixa; Reinvestir; Transferir; Cofre. Ação principal: Confirmar divisão. Aceite: Sem duplicar renda. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V068 — Evento corporativo
Exibir: Tipo; Data; Quantidade; Fator; Custo; Fonte. Ação principal: Revisar evento. Aceite: Preservar custo total no split. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V069 — Diagnóstico da carteira
Exibir: Classes; Setores; Emissores; Custódia; Concentração. Ação principal: Ver riscos. Aceite: Cobertura explícita. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V070 — Favoritos e alvos
Exibir: Ativo; Preço atual; Preço-alvo; Data. Ação principal: Salvar alerta. Aceite: Avaliar na atualização de dados. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V071 — Central Fusion
Exibir: Supercalculadora; Renda fixa; Renda passiva; Simuladores. Ação principal: Escolher método. Aceite: Motor compartilhado. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V072 — Compra Premiada
Exibir: Ativo; Spot; Strike; Prêmio; Quantidade; Vencimento; Custos. Ação principal: Simular PUT. Aceite: Reserva, custo efetivo, perda máxima. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V073 — Dividendos Sintéticos
Exibir: Ativo; Posição; Custo; Strike; Prêmio; Vencimento; Custos. Ação principal: Simular CALL. Aceite: Validar cobertura e limitar ganho. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V074 — Nilo Futuro
Exibir: Economia mensal; Prazo; Taxa; Inflação; Custos. Ação principal: Simular futuro. Aceite: Cenários sem garantia. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V075 — Nilo Liberdade
Exibir: Renda desejada; Yield; Patrimônio; Despesas essenciais. Ação principal: Calcular meta. Aceite: Estimativa de cobertura. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V076 — Juros compostos
Exibir: Capital; Aporte; Taxa; Prazo. Ação principal: Calcular. Aceite: Taxa equivalente e hipótese explícita. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V077 — Simular aporte
Exibir: Capital; Objetivos; Ativos; Preços-teto; Custos. Ação principal: Simular distribuição. Aceite: Não alterar carteira. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V078 — Resultado e sobras
Exibir: Quantidades; Total; Custos; Saldo residual. Ação principal: Salvar simulação. Aceite: Sobra real só após registro. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V079 — Central de estratégias
Exibir: Buy & Hold; Dividendos; Value; Crescimento; Compra Premiada; Dividendos Sintéticos. Ação principal: Abrir estratégia. Aceite: Teoria, risco, simulador. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V080 — Laboratório
Exibir: Simulações salvas; Compra direta; PUT; Manter; CALL. Ação principal: Comparar cenários. Aceite: Não executar ordens. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.

# Nilo Core — fórmulas e validação
Funções puras TypeScript, decimal para dinheiro, unidade explícita, arredondar na liquidação/apresentação, não no meio. Rejeitar NaN, infinito, divisor zero, entradas negativas incompatíveis; dados faltantes = null com motivo. Não usar preço futuro como fato. Cada resultado guarda versão, parâmetros, fonte e data.
## Valuation e indicadores
Bazin = dividendo anual sustentável / yield alvo (decimal); 4/6/8/10% e custom. Graham = raiz(22,5 × LPA × VPA), apenas positivos e aplicabilidade econômica. Gordon = D1/(k-g), k>g, D1 sustentável. DCF simplificado = soma fluxos descontados + terminal descontado, premissas explícitas, dívida e caixa para valor do patrimônio quando fluxo da firma. P/L=preço/LPA; P/VP=preço/VPA; ROE=lucro/PL médio; ROIC=NOPAT/capital investido médio; ROCE=EBIT/capital empregado; ROA=lucro/ativos médios; DY12m=proventos por cota 12m/preço; payout=dividendos/lucro; CAGR=(final/inicial)^(1/n)-1, positivos e n>0; drawdown=preço/pico-1. P/L÷CAGR e P/VP÷ROE: explicitar unidade percentual e não ranquear denominador não positivo. Margem=1-preço/referência; upside=referência/preço-1. Não misturar ambos.
## FIIs
VP/cota=PL/cotas; valor mercado=preço×cotas; P/VP=preço/VP; yield recorrente estimado=distribuição recorrente anual/preço. Teto renda=distribuição anual recorrente/yield alvo (8/10/12/14% e custom); teto patrimonial=VP×P/VP alvo; histórico=VP×mediana P/VP de janela declarada; pares comparação com critérios e amostra. Referência conservadora proposta=min(teto renda,teto patrimonial), apenas se ambos válidos e pertinentes; usuário escolhe método, sem falsa precisão. Alvo=referência×(1-margem). Oportunidade até alvo; aceitável até referência; atenção até referência×(1+tolerância); caro acima. Tolerância proposta 10%, margem configurável. Exemplo VP10, rendimento1,08, yield12%, P/VP alvo0,9: ambos9, margem10% alvo8,10; cotação8,20 aceitável. Qualidade independente. Não usar amortização ou renda extraordinária como recorrente sem ajuste.
## Opções — Fusion
PUT vendida: reserva=K×q, prêmio bruto=p×q, custo efetivo se exercida=K-p (mais custos por unidade), payoff líquido=(p-max(0,K-S))×q-custos, perda máxima=(K-p)×q+custos se S=0. Titular tem direito de vender, lançador obrigação de comprar. CALL coberta: exige posição suficiente; simular aquisição inicial separadamente. Payoff combinado=(min(S,K)-custo base+p)×q-custos, equilíbrio=custo base-p+custos/q, venda efetiva=K+p menos custos por unidade, ganho limitado, perda se ativo cair. Prêmio não é dividendo. Retorno prêmio/capital reservado ou posição com base indicada; anualização apenas hipotética, não repetir automaticamente. Strike, prêmio, quantidade, vencimento, custos manuais; mudar strike exige novo prêmio. Exemplo spot38, K36, p0,65, q100: reserva3600, prêmio65, efetivo35,35, desconto6,97% antes de custos. Comparar compra direta e PUT, manter posição e CALL. Não executar ordens.
## Carteira e finanças
Custo médio=(custo anterior+compra+custos)/quantidade total; venda reduz custo proporcional, resultado líquido=receita líquida-custo baixado. Split fator f: quantidade×f, custo unitário/f, total preservado. XIRR resolve VPL dos fluxos datados=0; TWR encadeia subperíodos sem fluxos externos; se insuficiente, indisponível. Retorno total inclui proventos sem dupla contagem. Patrimônio líquido=ativos-passivos. Taxa economia=(receita-despesa)/receita, separar aporte. Reserva alvo=essenciais×meses; cobertura=saldo reserva/essenciais. Meta mensal necessária=(alvo-saldo)/meses restantes, mínimo zero. Horas extras estimadas=salário base/divisor×horas×(1+adicional); líquido/hora=líquido/horas efetivas; Nilo Tempo=compra/líquido por hora. Sobras de aporte=capital-custos-compras simuladas; somente saldo real após confirmação.
## Simuladores
Juros compostos VF=PV(1+i)^n + PMT[((1+i)^n-1)/i], aportes fim do período; i=0: PV+PMT×n. Taxa mensal equivalente=(1+anual)^(1/12)-1. Retorno real=(1+nominal)/(1+inflação)-1. Nilo Futuro compara economia mensal em cenários, impostos/taxas/inflação opcionais explícitos. Nilo Liberdade patrimônio indicativo=renda mensal×12/yield anual; cobertura despesas=renda passiva recorrente/despesas essenciais; não garante sustentabilidade. Renda fixa prefixada, pós e híbrida: convenção dias/indexador, taxas, IR/IOF e regras versionadas; sem dado futuro, cenário. Price prestação=P×i/(1-(1+i)^-n), i=0 P/n; SAC amortização=P/n, juros saldo×i; CET e custos separados. Quitação comparar soma nominal restante com proposta do credor, não inventar desconto. YoC=provento anual/custo histórico, não yield atual.
## Casos mínimos
Bazin 1,20/0,06=20; Graham LPA2 VPA5=15; PUT K10 p0,50=9,50; CALL K12 p0,40=12,40; 1000×1,01^12=1126,83; 100 cotas a20 split2=200 a10; transferência200 saldo consolidado inalterado; compra cartão100 e pagamento100 consumo100; 6×850=5100 vs quitação3500 economia nominal1600; salário2444 divisor220 e 5h49 adicional75% aproximadamente113,08. Testar centavos, datas, ano bissexto, zero, nulos, negativos, conflito, reversão e taxas. Exemplos fictícios para testes, não dados de usuário.

# Academia Nilo — educação gratuita
Grid 3×3: Essencial, Investidor, Fundamentos, Valuation, Métodos Nilo, Estratégias, Setores, Glossário, Meus estudos. Leitor único estilo Apple Books, título, trilha, duração 3–8min, progresso, exemplo, risco, termos clicáveis, anterior/próximo, concluir, favorito, retomar, tamanho fonte. Markdown/JSON versionado offline, poucas imagens WebP, sem vídeo, certificados, XP ou marketplace. Progresso percentual por usuário/visitante.
## Currículo
Essencial: orçamento, dívida, reserva, inflação, juros compostos, perfil, independência. Investidor: CDB/RDB/LCI/LCA/LC/Tesouro/CRI/CRA/debêntures; ON/PN/units/dividendos/JCP; FIIs tijolo/papel/híbridos/FOF, FIAGRO; ETF, BDR, ações externas, REIT, fundos, cripto, PGBL/VGBL. Separar cada classe: o que é, como funciona, liquidez, risco, custos, tributação com fonte e data, exemplo, erro comum.
Fundamentos: ler balanço, DRE, DFC, release trimestral, relatório gerencial FII, fatos relevantes, governança; cada indicador dos documentos 05/06 com definição, fórmula, exemplo, interpretação, limitações. Valuation: Bazin, Graham, Gordon, DCF, múltiplos, margem, FIIs, diferença preço/qualidade. Métodos Nilo: Análise, Raio-X, Aportes, Radar, Fusion, Rankings, Sobras, Tempo, Futuro, Liberdade, Equilíbrio. Estratégias: seis métodos, PUT/CALL, exercício, vencimento, garantias, risco e laboratório. Setores: essenciais/defensivos, cíclicos, financeiros, crescimento; juros, inflação, câmbio, commodities; perene não é sem risco. Glossário alfabético pesquisável e contextual. Meus estudos progresso, favoritos e continuar. Histórias aprofundadas de empresas, fundos, gestores e investidores em versão futura.
## Perfil
Conhecimento: Nilo Essencial, Nilo Investidor, Nilo Avançado. Risco: conservador/moderado/arrojado, separado do conhecimento. Questionário opcional seis temas: experiência, objetivo, horizonte, reação a queda20%, liquidez, reserva. Personalizar educação/widgets, não suitability formal nem recomendação. Sem rótulo profissional regulado.
## Contratos de tela e homologação
### V081 — Central Academia
Exibir: Essencial; Investidor; Fundamentos; Valuation; Métodos Nilo; Estratégias; Setores; Glossário; Meus estudos. Ação principal: Continuar estudo. Aceite: Progresso por usuário. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V082 — Trilha de estudos
Exibir: Módulos; Aulas; Duração; Progresso. Ação principal: Abrir aula. Aceite: Conteúdo offline. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V083 — Leitor de aula
Exibir: Título; Exemplo; Riscos; Glossário; Próxima aula. Ação principal: Marcar concluída. Aceite: Salvar progresso. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V084 — Glossário
Exibir: Pesquisar termo; Definição; Fórmula; Exemplo. Ação principal: Abrir termo. Aceite: Links contextuais. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V085 — Meus estudos
Exibir: Progresso; Favoritos; Continuar. Ação principal: Retomar aula. Aceite: Sem XP ou loja. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V086 — Meu perfil
Exibir: Nome; Foto opcional; Conhecimento; Risco; Objetivos. Ação principal: Editar perfil. Aceite: Conhecimento separado de risco. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V087 — Questionário
Exibir: Experiência; Objetivo; Horizonte; Queda 20%; Liquidez; Reserva. Ação principal: Salvar preferências. Aceite: Não é suitability formal. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.

# Arquitetura técnica — proposta a validar no repo
Monólito modular. React + TypeScript + Vite + Tailwind, Express, PostgreSQL + Drizzle, Firebase Auth, IndexedDB, Capacitor; preservar se confirmado. Não fixar versões sem verificar package.json, lockfile, compatibilidade Node/Gradle. Uma biblioteca de gráficos lazy, SVG local, sem Three.js. Estrutura proposta src/app, src/ui, src/features/{finance,invest,academy,settings}, src/core/{money,valuation,options,portfolio,calendar,sync}, src/data/{local,api,market}, server/{auth,routes,services,db}, docs, tests. Separar UI, domínio e persistência. Compartilhar Nilo Core entre telas e testes. TypeScript strict, validação de schemas na fronteira, decimal para dinheiro. Não duplicar motores.
## Banco lógico
users/preferences/consents; institutions; accounts; cards/invoices; transactions/transfer_links; recurrence_rules/occurrences; income_sources/payroll_items/work_schedules/overtime; goals/allocations; debts/installments; budgets; personal_assets; portfolios/holdings/investment_operations/cash_ledger; asset_catalog/quotes/fundamentals/distributions/corporate_events; watchlists/targets; simulations; academy_progress; notifications; sync_operations/tombstones. Nomes propostos, mapear tabelas existentes. UID proprietário em dados privados, UUID, created_at/updated_at/version, FK, índices UID/data, unique operationId e recurrence occurrence. Decimal numeric, moeda ISO, datas de competência e liquidação, timestamps UTC. Transações atômicas para transferências e parcelas. Migrações versionadas com backup e ambiente dev, sem apagar dados. Cache público separado. Não guardar senha/token em tabela.
## API e fontes
Rotas propostas /api/health, /api/market/search, /api/market/quotes, /api/market/assets/:id, /api/sync, /api/export, /api/account/delete. Validar payload, paginação, timeout, cancelamento, erros JSON, 401/403/409/429/500. UID derivado do token Firebase verificado no servidor, nunca do corpo. Provider interface search/quote/history/fundamentals/distributions/events, normalização por classe, provenance, asOf, fetchedAt, stale, missingReason. Brapi/CVM/B3 e relatórios gerenciais conforme licença/cobertura; não copiar concorrentes. Verificar custo, limites, histórico, eventos, direitos de redistribuição, atualização. Cache compartilhado só público, batch ativos visíveis, backoff. Manual marcado quando ausente. Não prometer cobertura completa ou cotações em tempo real.
## Auth e offline
Firebase Google/email, verificação, recuperação, convite beta para sync. Visitante local sem senha e sem API privada; migração com prévia e confirmação. IndexedDB por UID/visitante, persistir antes de confirmar sucesso. Fila operationId, versão-base, entidade, payload, timestamp; servidor idempotente e transacional, conflito409 preserva local e remoto, tombstones, retry backoff+jitter, reconexão/visibilidade, sem polling fixo30s. Logout cancela requisições, isola cache/fila, não perde pendências. Backup JSON versionado, schema/tamanho, prévia mesclar/substituir, sem credenciais. Service worker não cacheia respostas privadas compartilhadas. Offline: finanças, carteira, cálculos, cursos, agenda, widgets e cotações antigas; login inicial/dados novos/sync exigem rede.
## Build Android
Scripts dev/build/start/lint/test/db:generate/db:push, um lockfile. Build frontend e servidor executável, SPA fallback sem capturar /api. .env.example sem segredo, HTTPS backend configurado separadamente. Capacitor webDir dist, assets empacotados, não server.url remoto. Safe areas, teclado, back Android, permissões mínimas. cap sync android, Gradle assembleDebug quando ambiente permitir; AAB assinado e Play Store só após aprovação e verificação de políticas atuais. Não expor keystore. APK não gerado neste dossiê.

# Segurança, experiência e desempenho
HTTPS, CORS restrito, CSP, Helmet quando compatível, rate limit, limites payload, validação, queries parametrizadas, proteção XSS/SQL injection, autorização por recurso, logs sem dados pessoais/financeiros/tokens. Firebase SDK para sessão. Exportação e exclusão autenticada com confirmação, dependências e retenção legal documentada. LGPD: finalidade, minimização, direitos, política e revisão jurídica antes de público. Não afirmar conformidade automática.
## Consentimento e acesso
Tela petróleo com logo, mascote 3D estático, slogan, três cartões Finanças/Investimentos/Academia, Criar minha conta, Entrar, Google, visitante; sem gráfico ou saldo fictício. Cadastro nome/email/senha/confirmação, verificação, recuperação. Dois aceites inicialmente desmarcados: Li e aceito os Termos de Uso, incluindo avisos de riscos e limitações; Declaro estar ciente da Política de Privacidade. Links legíveis, versão/data/UID, histórico e novo aceite em alteração material; visitante local. Não pedir CPF, telefone, renda ou banco no cadastro. Onboarding opcional e pulável.
## Menu e perfil
Perfil separado: dados pessoais, foto opcional, conhecimento, risco, objetivos, estudos. Menu agrupado: Personalização (Meu painel, Preferências de investimentos, Preferências de notificações); Minha conta (Dados pessoais, Segurança e privacidade, Dados e sincronização); Institucional (Quem somos, Enviar sugestões, Ajuda e suporte, Termos e políticas, Sobre o Nilo); Sair. Preferências yield padrão6%, margem20%, histórico3/5/10 anos disponível, método escolhido, reset; parâmetros de FII próprios. Ocultar valores, animação, sync automático/Wi-Fi, PT-BR/BRL. Segurança senha, sessões, exportar/excluir. Backup/restaurar, status sync, sincronizar agora. FAQ offline, sugestões via app de e-mail com diagnóstico revisado, sem chat. Missão democratizar conhecimento; visão referência brasileira; valores transparência, acessibilidade, independência, responsabilidade, privacidade, evolução. Central transparência com fontes, metodologia, riscos, versões.
## Notificações e e-mails
Sino filtros Todas/Investimentos/Finanças/Metas/Nilo, lidas/não lidas, preferências. Alertas locais contas, cartões, salário, metas, compromissos, manutenção manual, vencimento renda fixa/opções; mercado só na atualização/abertura, não prometer monitoramento contínuo. E-mail Signature petróleo/logo, corpo branco, CTA e rodapé; Firebase nativo inicialmente verificação/reset, outros eventos conforme infraestrutura gratuita: boas-vindas, convite, alteração email, exclusão, termos. Sem valores privados. Segurança obrigatória, notícias opt-in futuras.
## Performance e estados
Lazy routes/gráficos, paginação, virtualização se medida justificar, WebP, fontes locais, cache, não montar todas abas, não buscar toda B3 no início. Medir bundle, cold start, navegação, memória, requests. Metas propostas cold start <=3s aparelho intermediário, resposta toque <=100ms, transições150–250ms; não garantidas. Skeleton só sem cache; vazio diferente de erro/offline/ausente. Error boundaries, retry, timeout, preservar rascunho, impedir duplo submit, status sync. Dialog destrutivo confirmado, Toast conforme ALT-411 e ALT-416 (Desfazer de 10s onde ALT-412 determina), comportamento de Desfazer conforme ALT-419, erro de campo junto ao campo. Diagnostics local versão/OS/módulo/código/data/conexão/sync/performance, sem valores privados, envio voluntário. Integridade > estabilidade > performance > usabilidade > estética > novas funções.
## Contratos de tela e homologação
### V001 — Boas-vindas
Exibir: Criar conta; Entrar; Google; Visitante. Ação principal: Escolher acesso. Aceite: Aceites antes do primeiro uso. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V002 — Criar conta
Exibir: Nome; E-mail; Senha; Confirmar senha. Ação principal: Criar conta. Aceite: Verificação de e-mail e convite. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V003 — Termos e privacidade
Exibir: Termos de uso; Política de privacidade; Dois aceites. Ação principal: Continuar. Aceite: Registrar versões e data. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V004 — Recuperar senha
Exibir: E-mail. Ação principal: Enviar link. Aceite: Resposta neutra sem revelar cadastro. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V088 — Configurações
Exibir: Personalização; Minha conta; Institucional; Sair. Ação principal: Abrir seção. Aceite: Menu agrupado. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V089 — Preferências de investimentos
Exibir: Yield; Margem; Histórico; Método; Parâmetros FII. Ação principal: Salvar preferências. Aceite: Motor comum; override local. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V090 — Notificações
Exibir: Todas; Investimentos; Finanças; Metas; Nilo. Ação principal: Marcar lidas. Aceite: Sem monitoramento contínuo prometido. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V091 — Backup e sincronização
Exibir: Status; Exportar; Restaurar; Sincronizar agora. Ação principal: Exportar backup. Aceite: JSON versionado sem credenciais. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V092 — Restaurar backup
Exibir: Arquivo; Validação; Prévia; Mesclar/substituir. Ação principal: Confirmar restauração. Aceite: Backup anterior e isolamento. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V093 — Conflito de sincronização
Exibir: Versão local; Versão remota; Diferenças. Ação principal: Resolver conflito. Aceite: Preservar ambas até decisão. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V094 — Segurança e privacidade
Exibir: Senha; Sessões; Exportar; Excluir conta. Ação principal: Gerenciar segurança. Aceite: Reautenticar ação sensível. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V095 — Ajuda e suporte
Exibir: Busca FAQ; Tutoriais; Diagnóstico revisado. Ação principal: Enviar sugestão. Aceite: App de e-mail; sem dados privados. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.
### V096 — Transparência
Exibir: Termos; Privacidade; Metodologia; Fontes; Riscos. Ação principal: Ler documento. Aceite: Versão e data. Testar retorno, dados inválidos, ausência de rede e persistência quando aplicável.

# Roadmap e portões de qualidade
0 auditoria somente leitura; 1 dependências/build baseline; 2 design e navegação; 3 banco/auth/segurança; 4 finanças; 5 carteira e catálogo B3; 6 motores/estratégias/FIIs; 7 Academia; 8 Agenda/relatórios/Fiscal; 9 offline/sync (planejar desde fase3); 10 performance/testes/APK; 11 beta privado convite. Uma fase por autorização, sem main/deploy automático. Antes de editar, listar arquivos e plano; depois, diff, comandos e resultados, riscos, pendências, como testar. Critério de parada: falha crítica, perda de dados, isolamento quebrado, cálculo incorreto, custo não aprovado.
## Matriz de aceitação
Build: instalação limpa, lint, tsc, unitários, integração, build, start, health, rota interna recarregada. Auth: visitante, convite, Google/email, recuperação, token expirado, UID cruzado, logout, troca de conta, migração sem duplicar. Finanças: receita/despesa, transferência, saldo inicial, cartão parcelado centavos, fatura parcial/estorno, recorrência dia31/ano bissexto, salário líquido, cofre sem dupla contagem, dívida e quitação, sobra negativa e compromissos. Investir: ticker fora da lista, inexistente/deslistado, 429/timeout, ativo manual, compra/venda/custo médio, split, provento dividido, transferência custódia, renda fixa, opções, FII por segmento, dados ausentes, preço e score separados. Fórmulas: todos os casos do documento06, extremos e precisão. Offline: criar/editar/excluir, matar app, reabrir, reconectar, reenvio, conflito dois aparelhos, backup inválido, atualização preserva dados. UI: 320/360/390/430/768/1440, fonte ampliada, teclado, safe areas, back, foco, contraste, toque, todos os botões, estados vazios/erro/loading. Android: instalação física, abertura offline, permissões, lembretes, retorno, baixo armazenamento/memória, APK real. Performance: comparar bundle, requests, cold start, navegação e memória antes/depois. Segurança: acesso cruzado, payload inválido, logs, exportação/exclusão, consentimento versionado. Registrar evidência e ambiente, não apenas checkboxes.
## Entrega por fase
Comando: Leia todo o dossiê Nilo 2.0 Signature. Execute exclusivamente fase [número], verifique código atual, preserve funcionalidades e dados, rode testes relevantes, reporte arquivos alterados, comandos, resultados, limitações e instruções de homologação. Pare antes da próxima fase. Nenhuma contratação, publicação ou migração destrutiva sem aprovação.
## Pendências reais
Repo ainda não auditado nesta entrega; versões, cobertura/licença e custos das APIs, pesos detalhados dos scores, regras tributárias, revisão jurídica, SVG final dos mascotes/ícones, package ID e ambiente Android precisam validação. Não há garantia de zero bugs ou custo zero. Este dossiê é especificação, não aplicativo implementado.
## Prompts especializados
### 0. Auditoria somente leitura
Leia a especificação completa. Execute somente esta etapa: Auditoria somente leitura. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 1. Build e dependências
Leia a especificação completa. Execute somente esta etapa: Build e dependências. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 2. Design system e navegação
Leia a especificação completa. Execute somente esta etapa: Design system e navegação. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 3. Auth, schema e segurança
Leia a especificação completa. Execute somente esta etapa: Auth, schema e segurança. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 4. Finanças e ledger
Leia a especificação completa. Execute somente esta etapa: Finanças e ledger. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 5. Carteira e mercado
Leia a especificação completa. Execute somente esta etapa: Carteira e mercado. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 6. Valuation, FIIs, Fusion e estratégias
Leia a especificação completa. Execute somente esta etapa: Valuation, FIIs, Fusion e estratégias. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 7. Academia
Leia a especificação completa. Execute somente esta etapa: Academia. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 8. Agenda, relatórios e Fiscal
Leia a especificação completa. Execute somente esta etapa: Agenda, relatórios e Fiscal. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 9. Offline e sincronização
Leia a especificação completa. Execute somente esta etapa: Offline e sincronização. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 10. Performance e APK
Leia a especificação completa. Execute somente esta etapa: Performance e APK. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.
### 11. Beta privado
Leia a especificação completa. Execute somente esta etapa: Beta privado. Compare o código atual com os documentos pertinentes e IDs de tela. Preserve dados e interfaces aprovadas. Apresente plano antes de editar, testes e evidências depois; aguarde autorização para avançar.

# Complemento técnico recuperado do Prompt Mestre original
Este complemento preserva detalhes operacionais compatíveis, sem reativar Premium, XP, chat, loja, nem navegação antiga. Regras atuais do corpo do documento prevalecem.
## Auditoria e execução
Auditar package.json, lockfile, server.ts, vite.config.ts, tsconfig, src/services/storage.ts, AuthScreen, App e schema Drizzle se existirem. Confirmar branch e commit. Se houver esbuild, validar formato de módulo, dependências e saída executável. Endpoint de saúde e fallback SPA não devem capturar /api. Não migrar para plataforma proprietária sem autorização. Investigar autenticação local insegura e preservar dados antes de migrar. Não assumir que falhas anteriores ainda existem.
## Busca e dados
Debounce proposto 300 ms, cancelar requisição anterior e descartar resposta fora de ordem. Paginação, cache por ticker, atualização em lote apenas dos ativos visíveis. Identificar fracionário sem duplicar instrumento, deslistado sem apagar histórico. Exibir horário America/Sao_Paulo, moeda, fonte, atraso, data de coleta. Logo autorizado sob demanda e fallback por iniciais; não empacotar centenas de logos. Gráficos sem inventar interpolação para lacunas. Dados ausentes são nulos com motivo.
## Casos de conciliação adicionais
Compra cartão 100 e pagamento 100: consumo total 100 e saída bancária 100, não 200. Transferir 200 entre contas: consolidado inalterado. Comprar 10 ações a 10 e 10 a 20: preço médio 15; vender 5 a 18 sem custos: restam 15 ações, custo 225, ganho realizado 15; split 2:1: restam 30 ações, custo unitário 7,50. Receber provento 100, reinvestir 60, transferir 30 e manter 10: histórico de provento permanece 100, caixa final 10 e Finanças recebe transferência de 30, sem nova receita econômica. Editar/excluir evento conciliado exige reverter vínculos ou bloquear com orientação. Bloquear venda superior à posição e quantidades negativas não suportadas. Projeções pessimista/base/otimista são hipóteses do usuário, não consenso profissional.
## Contratos de opções
Quantidade efetiva = contratos × multiplicador confirmado do instrumento. PUT: validar caixa, quantidades, custos e vencimento. CALL: validar ações livres suficientes; separar resultado da opção do resultado da posição. Ganho máximo teórico da CALL combinada = (strike - custo base + prêmio) × quantidade - custos. Mostrar gráfico payoff, exercício, perda e limite de valorização. Prêmio não é dividendo. Não executar ordens.
## Android e manutenção
Verificar arquivos ZIP, dev-dist, PHP, Three.js e SDKs antes de remover; preservar referências e dados. Confirmar pacote Android, ícone e splash, target SDK e regras atuais da loja antes de publicação. Não declarar APK sem arquivo real nem afirmar teste físico sem dispositivo. Não expor keystore. Não registrar senhas, tokens ou valores privados em logs. Testar HTTP 401/403/409/429/500, restauração, sessão expirada, duas contas, recarga de rota interna e retorno Android.
# Manifesto visual — status de recuperação
VIS-02/03: VIS-02-03_Mascotes.png — prancha original Signature 3D e Minimal, aprovada conceitualmente pelo proprietário. VIS-02_Prancha_Signature.png — prancha original de divulgação do mascote. Atlas_Artes_Confirmadas.pdf — reprodução integral das duas imagens, sem edição. Não interpretar textos incidentais gerados nas pranchas como requisitos de negócio.

- VIS-01 — Logotipo oficial: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-02 — Mascote Signature 3D: arte original recuperada, ver manifesto.
- VIS-03 — Mascote Minimal: arte original recuperada, ver manifesto.
- VIS-04 — Boas-vindas: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-05 — Login e cadastro: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-06 — Painel inicial: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-07 — Widgets Signature: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-08 — Central Finanças: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-09 — Contas e extratos: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-10 — Cartões e faturas: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-11 — Minha Renda: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-12 — Cofres: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-13 — Equilíbrio: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-14 — Compromissos: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-15 — Agenda: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-16 — Relatórios e Fiscal: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-17 — Central Investir: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-18 — Mercado e pesquisa: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-19 — Carteira multiclasse: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-20 — Análise ações: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-21 — Análise FIIs: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-22 — Valuation: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-23 — Fusion: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-24 — Compra Premiada: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-25 — Dividendos Sintéticos: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-26 — Raio-X: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-27 — Radar: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-28 — Aportes: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-29 — Sobras: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-30 — Tempo: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-31 — Futuro: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-32 — Liberdade: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-33 — Academia: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-34 — Leitor: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-35 — Perfil investidor: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-36 — Menu: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-37 — Notificações: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-38 — Ícones exclusivos: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-39 — E-mails: referência individual pendente de identificação/validação; não substituir por imagem genérica.
- VIS-40 — Alertas e estados vazios: referência individual pendente de identificação/validação; não substituir por imagem genérica.

A fase visual não está homologada. Usar a auditoria inicial somente leitura. Nenhuma IA deve afirmar que as 40 famílias visuais estão aprovadas sem evidência.

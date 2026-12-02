# Relatório de mudanças — Prompt Mestre v2.1 para v2.2

Gerado em 01/12/2026. A v2.2 foi produzida por edição direta do texto do v2.1, com substituições de trechos exatos. Cada substituição só foi aplicada quando o trecho existia uma única vez; caso contrário o processo parava.

## Resultado da verificação

- Base original (arquivo 01): apenas 9 linhas diferem, todas listadas abaixo. O restante é idêntico, incluindo as 96 telas (V001 a V096).
- Os textos aprovados do Toast (ALT-366 a ALT-373) não foram alterados.
- Nenhum trecho de "casa com porta dourada" ou "corpo 16–17px" sobrou no texto.
- Decisões ALT-406 a ALT-416 presentes.

## O que foi acrescentado no topo

Cabeçalho da v2.2, as perguntas abertas A, B e C e a lista do que continua pendente.

## Lista das 18 alterações (antes e depois)

1. Anexo: faixa de identificadores
   ANTES: Registro normativo ALT-406 a ALT-415
   DEPOIS: Registro normativo ALT-406 a ALT-416
2. ALT-412: referência à ALT-416
   ANTES: não alterar duração do Toast por inferência.
   DEPOIS: não alterar duração do Toast por inferência. A duração do Toast com Desfazer foi definida em ALT-416.
3. Anexo: nova decisão ALT-416
   ANTES: (não existia)
   DEPOIS: ## ALT-416 — Duração do Toast com Desfazer

Substitui parcialmente: ALT-411 (duração do Toast de ações reversíveis) e esclarece ALT-412

[CONFIRMADO — decisão do proprietário em 01/12/2026]

O Toast que tiver botão Desfazer permanece 10 segundos ou até ser fechado, para coincidir com o prazo do ALT-412. Toast sem Desfazer: 4 segundos. Toast de erro: 6 segundos. Esta decisão altera somente a duração do Toast de ações reversíveis; nenhum outro ponto do ALT-411 muda.
4. Anexo: (sem alteração no título de pendências)
   ANTES: Pendências preservadas


   DEPOIS: Pendências preservadas


5. Anexo: pendências ampliadas
   ANTES: Implementação específica do Desfazer e gesto lateral — desenvolvedor e proprietário.
   DEPOIS: Implementação específica do Desfazer e gesto lateral — desenvolvedor e proprietário. Perguntas abertas A, B e C (ver topo do documento) — proprietário.
6. Anexo: contadores
   ANTES: 415 identificadores; 10 decisões novas confirmadas
   DEPOIS: 416 identificadores; 11 decisões novas confirmadas
7. Anexo: próximo identificador
   ANTES: Próximo identificador: ALT-416.
   DEPOIS: Próximo identificador: ALT-417.
8. Base: título
   ANTES: # NILO 2.0 SIGNATURE — PROMPT MESTRE CONSOLIDADO V1.0
   DEPOIS: # NILO 2.0 SIGNATURE — BASE CONSOLIDADA (V1.0 com as decisões ALT-406 a ALT-416 integradas)
9. Base: aparência das abas
   ANTES: A aparência das abas permanece pendente de validação pelo proprietário.
   DEPOIS: A aparência das abas foi decidida em ALT-408 e ALT-409; a homologação visual das telas segue pendente.
10. Base: tipografia e medidas
   ANTES: título grande 34px, seção 22px, corpo 16–17px, legenda 13px; números tabulares.
   DEPOIS: tipografia (ALT-406): título grande 34px peso 700 entrelinha 41px; título de seção 22px peso 600 entrelinha 28px; corpo 17px peso 400 entrelinha 22px; legenda 13px peso 400 entrelinha 18px; valores grandes peso 700 e valores em listas peso 600, ambos com números tabulares; botões 17px peso 600; rótulo da barra inferior 11px peso 500 (ativo 600); espaçamento entre letras 0, exceto título grande com -0,01em. Medidas (ALT-413): linha de lista mínimo 56px; cartão de métrica mínimo 96px; campo de formulário 48px com raio 12px; gráfico 180px (grande 240px); cartões sem altura fixa, crescem com a fonte ampliada.
11. Base: cabeçalho interno
   ANTES: Título interno grande que compacta ao rolar; voltar circular 44px.
   DEPOIS: Título interno grande que compacta ao rolar; voltar circular 44px à esquerda; toda tela interna e todo menu interno tem seta de voltar para a tela de origem, preservando filtros e rolagem; as quatro abas principais não têm seta (ALT-410).
12. Base: ícones das abas e estilo
   ANTES: SVG local original: casa com porta dourada, carteira com botão dourado, barras com última dourada, livro aberto com detalhe dourado, menu linhas assimétricas e ponto,
   DEPOIS: Ícones das abas (ALT-408): Início coruja, Finanças carteira com botão dourado, Investir barras com última dourada, Academia capelo. Estilo dos ícones (ALT-407): referência SF Symbols, 24px, traço de 1,75px, pontas e junções arredondadas, inativo em contorno e ativo preenchido, detalhe dourado apenas nos ícones da marca, uma única família sem misturar bibliotecas; preservar o SVG institucional original da marca. SVG local original dos demais ícones: menu linhas assimétricas e ponto,
13. Base: abas internas
   ANTES: SegmentedTabs roláveis,
   DEPOIS: SegmentedTabs roláveis (ALT-409: ativo = botão preenchido com ícone + nome; inativo = cinza claro com ícone + nome; nome sempre visível),
14. Base: Toast
   ANTES: Dialog, Toast, DatePicker
   DEPOIS: Dialog, Toast (ALT-411 e ALT-416: largura máxima 420px, altura mínima 56px, raio 16px, sem sombra pesada, 12px acima da barra inferior e no topo no computador, duração 4s, erro 6s e 10s quando houver Desfazer, ícone + texto, botão Desfazer quando reversível, fecha ao tocar, textos aprovados do Anexo), DatePicker
15. Base: telas internas
   ANTES: Telas internas voltar 44px, título, conteúdo, CTA contextual.
   DEPOIS: Telas internas voltar circular 44px, título grande, conteúdo, CTA contextual (ALT-410).
16. Base: widgets
   ANTES: Widgets internos pequenos quadrados, médios largos, grandes gráficos;
   DEPOIS: Widgets internos (ALT-414, L = largura útil): pequeno quadrado de (L-8)/2, médio L × (L-8)/2, grande para gráficos L × (L-8);
17. Base: recorrência
   ANTES: Dia 29–31 ajustar ao último dia do mês, preservar regra original.
   DEPOIS: Dia 29–31 ajustar ao último dia do mês e voltar ao dia original quando existir (ALT-415), preservando a regra original.
18. Base: toast discreto
   ANTES: toast discreto
   DEPOIS: Toast conforme ALT-411 e ALT-416 (Desfazer de 10s onde ALT-412 determina)

## O que NÃO foi alterado

Catálogo de telas V001 a V096, fórmulas, domínio financeiro e de investimentos, banco, API, segurança, roadmap, prompts por fase e as matrizes de textos do Toast.

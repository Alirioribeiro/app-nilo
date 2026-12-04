---
name: animacoes-gsap
description: Implemente, revise e depure animações GSAP em interfaces web. Use para tweens, timelines, ScrollTrigger, React, animações responsivas, acessibilidade e regressões de movimento.
---

## Escolha e implementação

1. Identifique o framework, a biblioteca em uso, o estado final e a interação que dispara a animação. Em projetos como o Nilo, preserve as animações existentes em Motion e CSS. Use GSAP para a tarefa pedida quando a biblioteca já estiver disponível ou quando a mudança justificar a dependência. Registre apenas os plugins utilizados.
2. Prefira `transform` e `opacity`; use uma timeline para coordenar etapas. Preserve a interação e o layout quando o JavaScript estiver atrasado. Mantenha uma única biblioteca controlando cada propriedade animada de um elemento.
3. Em React, use `useGSAP` de `@gsap/react` com escopo por ref. Use `revertOnUpdate` quando dependências exigirem reconstruir a animação. Use `contextSafe` para callbacks que criam animações depois da inicialização e remova os listeners e timers que registrou. Se usar `gsap.context()` em um efeito, retorne `ctx.revert()` na limpeza.
4. Use `gsap.matchMedia()` para breakpoints e `prefers-reduced-motion`. Na versão reduzida, mantenha conteúdo e controles acessíveis imediatamente. Reverta o contexto de mídia ao desmontar.
5. Com ScrollTrigger, vincule o trigger ao contêiner de rolagem correto e prefira um elemento interno para animar quando o contêiner estiver fixado com `pin`. Atualize as medições após mudanças reais de layout e remova os marcadores de depuração antes de entregar.

## Validação

- Verifique o estado inicial e final, cliques rápidos, navegação de ida e volta, redimensionamento e movimento reduzido. Em React, verifique a montagem repetida em Strict Mode quando disponível.
- Em celular e desktop, confira teclado, foco, legibilidade, ausência de rolagem horizontal inesperada e erros no console. Use o navegador ou os testes existentes para reproduzir a interação que mudou.
- Execute as verificações disponíveis do projeto e informe os comportamentos efetivamente testados.

## Referências oficiais

- [GreenSock GSAP Skills](https://github.com/greensock/gsap-skills)
- [GSAP com React](https://gsap.com/resources/React/)
- [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [gsap.matchMedia()](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/)

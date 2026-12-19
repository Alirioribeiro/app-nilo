# Telas Investir — atualização de 19/12/2026

Referências do fundador: Explorar B3, Ficha & KPIs, Comparador, Proventos, Motor de Aportes, Renda Variável, IR Mensal de Ações, Alertas de Preço e Lançamento (oito imagens, nove telas).

- Identidade azul somente nas novas telas e seleção da barra de navegação; cinco abas fixas.
- Catálogo de ativos cadastrado manualmente, análise e comparador sem nota fictícia, proventos com retenção informada, simulação de aportes, histórico, lançamento, IR e alertas locais. Sem integração de cotações, envio de ordens ou notificações em segundo plano.
- IR é uma simulação restrita a ações à vista de pessoa física: https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/renda-variavel/bolsa-de-valores-1 . Não contempla outras classes, todos os casos tributários ou emissão de DARF.
- Migração de dados mantém campos existentes; novas instalações iniciam sem carteira fictícia. Dados locais previamente cadastrados não são verificados.
- Testes de JVM incluídos. Homologar com ./gradlew :app:testDebugUnitTest :app:assembleDebug usando JDK 21 e Android SDK 36. Conferir oito imagens, rolagem, teclado, navegação e retorno Android em dispositivo.

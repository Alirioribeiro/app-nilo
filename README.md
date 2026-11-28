# Nilo — Controle de Aportes B3 e Organização Financeira Pessoal

Aplicativo web/mobile-first completo de controle de investimentos na B3, orçamento pessoal, simuladores financeiros e assistente educativo, inspirado na filosofia de UX do Nubank com identidade visual exclusiva **Turquoise Premium** (`#03454F`, `#007E89`, `#00B8BD`).

## Requisitos de Execução
- **Node.js**: Versão 22.18.0 ou superior.
- **Gerenciador de Pacotes**: npm ou bun.
- **Banco de Dados**: PostgreSQL (para sincronização na nuvem e autenticação).

## Variáveis de Ambiente (.env)
Copie o arquivo `.env.example` para `.env` e preencha as credenciais:
```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/nilo_db"
VITE_FIREBASE_API_KEY="sua_chave_firebase"
VITE_FIREBASE_AUTH_DOMAIN="seu_projeto.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="seu_id_projeto"
PORT=3000
```

## Comandos Principais
1. **Instalar dependências**:
   ```bash
   npm install
   ```
2. **Aplicar esquema no PostgreSQL via Drizzle**:
   ```bash
   npm run db:push
   ```
3. **Executar em modo de desenvolvimento**:
   ```bash
   npm run dev
   ```
4. **Executar testes unitários e auditoria financeira**:
   ```bash
   npm test
   ```
5. **Gerar build de produção**:
   ```bash
   npm run build
   ```
6. **Iniciar servidor de produção**:
   ```bash
   npm start
   ```

## Funcionalidades
- **Carteira B3**: Aportes, vendas, preço médio ponderado, proventos (Dividendos e JCP), cotações integradas via Yahoo Finance com cache otimizado.
- **Organização Financeira**: Fluxo de caixa mensal, despesas fixas/variáveis, holerite e comprometimento salarial na competência.
- **Calculadoras e Simuladores**: Juros Compostos, Renda Passiva, Independência Financeira, Reserva de Emergência e Comparador à Vista vs Parcelado.
- **Comunidade Nilo**: Publicações anônimas ou autenticadas, compartilhamento de alocação e curtidas.
- **Sincronização Atômica**: Versionamento de estado com detecção de conflitos (HTTP 409) e isolamento por conta Google (UID).

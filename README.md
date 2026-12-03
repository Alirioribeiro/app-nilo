# Nilo — Finanças, Investimentos e Aportes

O **Nilo** é um aplicativo web e mobile-first completo de gestão financeira pessoal, análise fundamentalista, controle de carteira na B3, motor inteligente de aportes e educação patrimonial.

## O que é o App
O Nilo integra controle de orçamento, simuladores financeiros, cotações de ativos da B3 em tempo real com cache local, PWA instalável (TWA para Android) e suporte a sincronização segura em nuvem.

## Como Rodar Localmente
Use Node.js 24, conforme o arquivo `.nvmrc`.

1. **Instalar dependências**:
   ```bash
   npm ci
   ```
2. **Executar em modo de desenvolvimento**:
   ```bash
   npm run server:dev
   ```
   O aplicativo e a API estarão disponíveis em `http://localhost:3000`. Para trabalhar apenas na interface com o Vite, use `npm run dev`.

## Variáveis de Ambiente Necessárias
Configure as seguintes variáveis no seu ambiente (sem expor valores sensíveis):
- `PORT`
- `DATABASE_URL`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `ASSETLINKS_SHA256`

## Como Testar
- **Compilação e Verificação de Tipos**:
  ```bash
  npm run lint
  npm run build
  ```
- **Testes Unitários**:
  ```bash
  npm test
  ```

## Como Publicar no Render
1. Conecte o repositório Git ao **Render** (Web Service).
2. Configure o Build Command:
   ```bash
   npm install && npm run build
   ```
3. Configure o Start Command:
   ```bash
   npm start
   ```
4. Adicione as variáveis de ambiente necessárias no painel do Render.

Use `/api/ready` no monitoramento para verificar a conexão com o PostgreSQL quando configurado. A rota retorna HTTP 503 se o banco estiver inacessível. Em modo local sem banco, retorna HTTP 200 com `dbConfigured: false`. A rota `/api/health` verifica se o servidor está respondendo.

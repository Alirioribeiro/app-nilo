# Nilo — Finanças, Investimentos e Aportes

O **Nilo** é um aplicativo web e mobile-first completo de gestão financeira pessoal, análise fundamentalista, controle de carteira na B3, motor inteligente de aportes e educação patrimonial.

## O que é o App
O Nilo integra controle de orçamento, simuladores financeiros, cotações de ativos da B3 em tempo real com cache local, PWA instalável (TWA para Android) e suporte a sincronização segura em nuvem.

## Como Rodar Localmente
1. **Instalar dependências**:
   ```bash
   npm install
   ```
2. **Executar em modo de desenvolvimento**:
   ```bash
   npm run dev
   ```
   O aplicativo estará disponível em `http://localhost:3000`.

## Variáveis de Ambiente Necessárias
Configure as seguintes variáveis no seu ambiente (sem expor valores sensíveis):
- `PORT`
- `DATABASE_URL`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `FIREBASE_PROJECT_ID` (servidor, mesmo projeto do cliente)
- `GOOGLE_APPLICATION_CREDENTIALS` (caminho do arquivo secreto no servidor)
- `SQL_SSL=true` para conexões TLS com certificado confiável
- `VITE_CLOUD_ENABLED=false` enquanto a integração de contas não estiver homologada
- `ASSETLINKS_SHA256`

## Como Testar
- **Compilação e Verificação de Tipos**:
  ```bash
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
   npm ci && npm run build
   ```
3. Configure o Start Command:
   ```bash
   npm start
   ```
4. Adicione as variáveis de ambiente necessárias no painel do Render.

## Segurança e homologação

O perfil local atual não é uma conta Firebase. A sincronização e o login de usuários ainda não estão homologados. Não habilite a nuvem para usuários reais até validar login, isolamento por UID, logout, migração explícita e testes de API. Nunca inclua credenciais administrativas no frontend ou no Git. O comando npm start inicia Express; para desenvolvimento somente do frontend use npm run dev.

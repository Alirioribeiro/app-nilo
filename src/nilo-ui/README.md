# Nilo Design System — ALT-020

A camada visual não deve importar serviços de autenticação, banco, persistência ou motores financeiros.
Componentes recebem valores formatados e callbacks via props. Os dados demonstrativos do Design Lab não são persistidos.
A migração é incremental: preserve contratos, comportamento, acessibilidade e testes de cada tela.
Os arquivos CSS mantêm a identidade anterior até a migração controlada para Champagne Signature.
O laboratório é iniciado localmente pelo Vite em /design-lab.html; não é uma rota de produção.

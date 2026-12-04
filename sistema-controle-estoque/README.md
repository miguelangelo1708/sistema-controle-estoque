# Sistema de Controle de Estoque

Aplicação web acadêmica para gerenciamento de produtos, locais de armazenamento e movimentações de estoque. O projeto possui frontend em React e backend em Node.js/Express, com persistência em MySQL.

## Funcionalidades identificadas no código

- Autenticação de usuários com JWT e controle de rotas protegidas.
- Cadastro, edição, desativação e reativação de produtos.
- Busca de produtos e consulta de detalhes, histórico e auditoria.
- Registro e consulta de movimentações de estoque.
- Gerenciamento de linhas/categorias de produtos e locais de armazenamento.
- Consulta de freezers e resumo de armazenamento.
- Gerenciamento de usuários, ativação/desativação e alteração de senha.
- Relatórios de entradas e saídas, movimentações por funcionário, registros completos e tentativas de login.
- Exportação de dados para CSV no frontend.
- Modo de operação em uma máquina ou em duas máquinas (servidor e cliente), com encaminhamento das requisições da máquina cliente para a servidora por hostname.

## Tecnologias

**Frontend:** React 18, React DOM, React Router, Vite e JavaScript.

**Backend:** Node.js, Express 4, MySQL2, bcrypt, JSON Web Token, CORS, dotenv, express-rate-limit, Helmet e http-proxy-middleware.

## Estrutura

```text
backend/
  src/
    config/
    controllers/
    middleware/
    routes/
    scripts/
    utils/
  package.json
  .env.example
frontend/
  src/
    api/
    components/
    context/
    pages/
    utils/
  package.json
  vite.config.js
```

## Configuração local

O pacote recebido não inclui um dump ou script completo para criação do schema MySQL. É necessário obter/preparar o schema compatível antes de executar a aplicação.

1. Instale Node.js e MySQL.
2. Configure o banco de dados e suas tabelas usando o schema correspondente ao projeto.
3. Copie `backend/.env.example` para `backend/.env` e preencha os dados do MySQL e o segredo JWT.
4. Instale as dependências do frontend e gere o build:

   ```bash
   cd frontend
   npm install
   npm run build
   ```

5. Instale as dependências do backend e inicie o servidor:

   ```bash
   cd ../backend
   npm install
   npm start
   ```

A aplicação backend serve os arquivos estáticos de `frontend/dist`. Para desenvolvimento separado, execute `npm run dev` no frontend; o Vite está configurado para encaminhar `/api` e `/modo` para `http://localhost:3000`.

## Operação em duas máquinas

O arquivo `backend/src/config/modo.js` determina o papel da máquina usando `SERVER_HOSTNAME`:

- **Uma máquina:** deixe `SERVER_HOSTNAME` vazio; o processo assume o modo servidor e utiliza o MySQL local.
- **Duas máquinas:** configure o hostname da máquina servidora em `SERVER_HOSTNAME` nas duas instalações. A máquina cliente encaminha as requisições `/api` para a servidora pelo hostname. A servidora precisa permanecer ligada e acessível na rede.

A resolução do hostname deve funcionar entre as máquinas. A configuração de rede e o firewall precisam permitir a comunicação na porta definida em `SERVER_PORT`/`PORT`.

## Segurança e publicação

- Nunca publique `.env`, credenciais, tokens JWT ou dados reais do banco.
- Use `.env.example` apenas como modelo, com valores fictícios.
- O script `src/scripts/criar-admin.js` solicita os dados do administrador no terminal; execute-o apenas em ambiente confiável.
- O schema do banco não acompanha este pacote, então não inclua dumps com dados reais no repositório público.

## Escopo

Este README descreve os arquivos presentes na versão recebida para organização do portfólio. O projeto não inclui, neste pacote, o schema completo do banco de dados.

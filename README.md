# Sistema de Controle de Estoque

## Demonstração online

**[Acessar demonstração do Sistema de Controle de Estoque](https://sistema-controle-estoque-demo.netlify.app)**

A demonstração permite explorar e testar as funcionalidades do sistema utilizando dados fictícios, sem necessidade de instalar o banco de dados ou configurar o backend.

**Credenciais de demonstração:**

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@demo.com | demo123 |
| Operador | operador@demo.com | demo123 |

As alterações realizadas na demonstração ficam armazenadas localmente no navegador.

Aplicação web acadêmica para gerenciamento de produtos, locais de armazenamento e movimentações de estoque. O sistema possui frontend desenvolvido em React e backend em Node.js com Express, utilizando MySQL para persistência dos dados.

## Tecnologias utilizadas

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)

**Frontend:** React 18, React DOM, React Router, Vite e JavaScript.

**Backend:** Node.js, Express 4, MySQL2, bcrypt, JSON Web Token (JWT), CORS, dotenv, express-rate-limit, Helmet e http-proxy-middleware.

## Funcionalidades

As principais funcionalidades identificadas no projeto são:

- **Autenticação:** login de usuários com JWT e controle de rotas protegidas.
- **Produtos:** cadastro, edição, desativação, reativação, busca e consulta de detalhes.
- **Movimentações:** registro e consulta de entradas e saídas de estoque.
- **Organização:** gerenciamento de linhas e categorias de produtos e locais de armazenamento.
- **Armazenamento:** consulta de freezers e resumo das informações de armazenamento.
- **Usuários:** gerenciamento de usuários, ativação, desativação e alteração de senha.
- **Histórico e auditoria:** consulta de históricos e registros relacionados às operações.
- **Relatórios:** entradas e saídas, movimentações por funcionário, registros completos e tentativas de login.
- **Exportação:** geração de arquivos CSV pelo frontend.

## Arquitetura do sistema

O projeto utiliza uma arquitetura dividida em frontend e backend:

1. **Frontend:** interface desenvolvida em React, responsável pela interação com o usuário.
2. **Backend:** API desenvolvida com Node.js e Express, responsável pelas regras de negócio, autenticação e processamento das requisições.
3. **Banco de dados:** MySQL, utilizado para persistência das informações.

O frontend se comunica com o backend por meio de requisições HTTP, utilizando as rotas da API.

### Estrutura do projeto

```text
sistema-controle-estoque/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── utils/
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Como executar o projeto

### Pré-requisitos

- Node.js e npm instalados.
- MySQL instalado e configurado.
- Banco de dados com o schema compatível com o projeto.

**Importante:** o repositório não inclui um dump ou script completo para criação do schema MySQL. É necessário obter ou preparar a estrutura do banco de dados antes de executar a aplicação.

### 1. Configuração do backend

Entre na pasta `backend` e configure as variáveis de ambiente:

```bash
cd backend
```

Copie o arquivo `.env.example` para `.env` e preencha as configurações necessárias do MySQL e o segredo JWT.

Instale as dependências:

```bash
npm install
```

### 2. Configuração do frontend

Em outro terminal, entre na pasta `frontend`:

```bash
cd frontend
npm install
```

Para gerar a versão de produção:

```bash
npm run build
```

### 3. Inicialização

Na pasta `backend`, execute:

```bash
npm start
```

O backend serve os arquivos estáticos gerados pelo frontend em `frontend/dist`.

Para desenvolvimento separado, execute na pasta `frontend`:

```bash
npm run dev
```

O Vite está configurado para encaminhar as requisições `/api` e `/modo` para `http://localhost:3000`.

## Operação em uma ou duas máquinas

O sistema permite dois modos de operação, definidos pela configuração em `backend/src/config/modo.js`, utilizando a variável `SERVER_HOSTNAME`.

**Uma máquina:**
- Mantenha `SERVER_HOSTNAME` vazio.
- A aplicação assume o modo servidor e utiliza o MySQL local.

**Duas máquinas:**
- Configure o hostname da máquina servidora em `SERVER_HOSTNAME` nas duas instalações.
- A máquina cliente encaminha as requisições da API para a máquina servidora pelo hostname.
- A máquina servidora deve permanecer ligada e acessível pela rede.

A resolução do hostname e as configurações de rede e firewall devem permitir a comunicação pela porta definida em `SERVER_PORT` ou `PORT`.

## Segurança

- Não publique arquivos `.env`, credenciais, tokens JWT ou dados reais do banco.
- Utilize `.env.example` como modelo de configuração, mantendo valores fictícios.
- O script `backend/src/scripts/criar-admin.js` solicita os dados do administrador pelo terminal. Execute-o apenas em ambiente confiável.
- Não inclua dumps com dados reais no repositório público.

## Observações

Este repositório apresenta a estrutura e os arquivos disponibilizados para o projeto. O schema completo do banco de dados não acompanha o pacote publicado, sendo necessário prepará-lo separadamente para executar a aplicação.

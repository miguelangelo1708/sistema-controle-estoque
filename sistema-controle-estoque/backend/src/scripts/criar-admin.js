// Script para criar um usuário administrador.
// Rode: node src/scripts/criar-admin.js
// É interativo: pede nome, email e senha direto no terminal.

const readline = require('readline');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

require('dotenv').config();

const TAMANHO_MINIMO_SENHA = 8;

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function perguntar(pergunta) {
    return new Promise((resolve) => {
        rl.question(pergunta, (resposta) => {
            resolve(resposta.trim());
        });
    });
}

function emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function coletarDados() {
    let nome = '';

    while (!nome) {
        nome = await perguntar('Nome do administrador: ');

        if (!nome) {
            console.log('  O nome não pode ficar em branco.');
        }
    }

    let email = '';

    while (!email || !emailValido(email)) {
        email = await perguntar('Email: ');

        if (!emailValido(email)) {
            console.log('  Digite um email válido.');
        }
    }

    let senha = '';

    while (!senha || senha.length < TAMANHO_MINIMO_SENHA) {
        senha = await perguntar(
            `Senha (mínimo ${TAMANHO_MINIMO_SENHA} caracteres, fica visível ao digitar): `
        );

        if (senha.length < TAMANHO_MINIMO_SENHA) {
            console.log(
                `  A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`
            );
        }
    }

    const confirmacao = await perguntar('Confirme a senha: ');

    if (confirmacao !== senha) {
        console.log('  As senhas não coincidem. Vamos tentar de novo.\n');
        return coletarDados();
    }

    return {
        nome,
        email,
        senha
    };
}

async function criarAdmin() {
    try {
        const { nome, email, senha } = await coletarDados();

        const senhaHash = await bcrypt.hash(senha, 10);

        const [resultado] = await pool.query(
            `INSERT INTO usuarios
                (nome, login, senha_hash, tipo_acesso, ativo)
             VALUES (?, ?, ?, 'admin', 1)`,
            [nome, email, senhaHash]
        );

        console.log(
            `\nAdministrador criado com sucesso! ID: ${resultado.insertId}`
        );

    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            console.error('\nJá existe um usuário com esse email/login.');
        } else {
            console.error('\nErro ao criar administrador:', err.message);
        }
    } finally {
        rl.close();
        await pool.end();
    }
}

criarAdmin();

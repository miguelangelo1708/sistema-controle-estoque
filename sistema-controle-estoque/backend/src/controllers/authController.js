const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

require('dotenv').config();

/**
 * Registra uma tentativa de login.
 */
async function registrarTentativaLogin(email, usuarioId, sucesso) {
    try {
        await pool.query(
            'INSERT INTO logins (usuario_id, email_tentado, sucesso) VALUES (?, ?, ?)',
            [usuarioId || null, email, sucesso]
        );
    } catch (err) {
        // Erro no registro do log não deve impedir o login.
        console.error(
            'Erro ao registrar tentativa de login:',
            err.message
        );
    }
}

async function login(req, res) {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({
            erro: 'Email e senha são obrigatórios.'
        });
    }

    try {
        const [linhas] = await pool.query(
            `SELECT
                id,
                nome,
                login,
                senha_hash,
                tipo_acesso,
                ativo
             FROM usuarios
             WHERE login = ?`,
            [email]
        );

        const usuario = linhas[0];

        if (!usuario || !usuario.ativo) {
            await registrarTentativaLogin(
                email,
                usuario ? usuario.id : null,
                false
            );

            return res.status(401).json({
                erro: 'Email ou senha inválidos.'
            });
        }

        const senhaCorreta = await bcrypt.compare(
            senha,
            usuario.senha_hash
        );

        if (!senhaCorreta) {
            await registrarTentativaLogin(
                email,
                usuario.id,
                false
            );

            return res.status(401).json({
                erro: 'Email ou senha inválidos.'
            });
        }

        await registrarTentativaLogin(
            email,
            usuario.id,
            true
        );

        const token = jwt.sign(
            {
                id: usuario.id,
                nome: usuario.nome,
                perfil: usuario.tipo_acesso
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '8h'
            }
        );

        return res.json({
            token,
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                perfil: usuario.tipo_acesso
            }
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            erro: 'Erro ao efetuar login.'
        });
    }
}

module.exports = {
    login
};

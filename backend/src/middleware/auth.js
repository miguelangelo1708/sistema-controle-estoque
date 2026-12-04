const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

/**
 * Verifica se existe um token JWT válido no header Authorization, E
 * confirma no banco que o usuário ainda está ativo — sem essa segunda
 * checagem, desligar um funcionário só bloquearia o PRÓXIMO login dele,
 * mas um token que ele já tinha em mãos continuaria funcionando por até
 * 8 horas (a validade do token). O mesmo vale se o tipo de acesso dele
 * mudar de admin pra operador: sem essa checagem, ele manteria acesso
 * de admin até o token expirar.
 * Se válido e ativo, popula req.usuario com { id, nome, perfil } (perfil
 * sempre lido fresco do banco — a partir da coluna tipo_acesso — nunca
 * confiado do token).
 */
async function autenticar(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ erro: 'Token não informado.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        const [linhas] = await pool.query(
            'SELECT id, nome, tipo_acesso, ativo FROM usuarios WHERE id = ?',
            [payload.id]
        );
        const usuario = linhas[0];

        if (!usuario || !usuario.ativo) {
            return res.status(401).json({ erro: 'Sessão inválida. Faça login novamente.' });
        }

        req.usuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.tipo_acesso };
        next();
    } catch (err) {
        return res.status(401).json({ erro: 'Token inválido ou expirado.' });
    }
}

/**
 * Deve ser usado DEPOIS de `autenticar` numa rota.
 * Bloqueia a requisição se o usuário logado não for admin.
 * O valor vem da coluna tipo_acesso, cujo ENUM só aceita 'admin' ou
 * 'operador' — por isso a comparação é com 'admin', não 'administrador'.
 */
function apenasAdministrador(req, res, next) {
    if (req.usuario?.perfil !== 'admin') {
        return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
    }
    next();
}

module.exports = { autenticar, apenasAdministrador };
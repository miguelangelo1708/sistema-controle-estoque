const bcrypt = require('bcrypt');
const pool = require('../config/db');

const TAMANHO_MINIMO_SENHA = 8;

function senhaEhForteOsuficiente(senha) {
    return typeof senha === 'string' && senha.length >= TAMANHO_MINIMO_SENHA;
}

// Apenas administrador pode chegar aqui (checado na rota via middleware)
async function criar(req, res) {
    const { nome, email, senha, perfil } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({ erro: 'Nome, email e senha são obrigatórios.' });
    }
    if (!senhaEhForteOsuficiente(senha)) {
        return res.status(400).json({ erro: `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.` });
    }

    // A coluna tipo_acesso é ENUM('admin','operador') — só esses dois valores.
    const tipoAcessoValido = perfil === 'administrador' || perfil === 'admin' ? 'admin' : 'operador';

    try {
        const senhaHash = await bcrypt.hash(senha, 10);

        const [resultado] = await pool.query(
            'INSERT INTO usuarios (nome, login, senha_hash, tipo_acesso) VALUES (?, ?, ?, ?)',
            [nome, email, senhaHash, tipoAcessoValido]
        );

        res.status(201).json({ id: resultado.insertId, nome, email, perfil: tipoAcessoValido });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe um usuário com esse email.' });
        }
        console.error(err);
        res.status(500).json({ erro: 'Erro ao criar usuário.' });
    }
}

async function listar(req, res) {
    try {
        const [linhas] = await pool.query(
            'SELECT id, nome, login AS email, tipo_acesso AS perfil, ativo, criado_em FROM usuarios ORDER BY nome'
        );
        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar usuários.' });
    }
}

async function desativar(req, res) {
    const { id } = req.params;
    try {
        // Registra também QUANDO foi desativado — a coluna já existia no
        // banco, mas nunca era preenchida.
        await pool.query('UPDATE usuarios SET ativo = FALSE, desativado_em = NOW() WHERE id = ?', [id]);
        res.json({ mensagem: 'Usuário desativado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao desativar usuário.' });
    }
}

async function ativar(req, res) {
    const { id } = req.params;
    try {
        // Reativar limpa a data de desativação — senão ficaria uma data
        // antiga registrada num usuário que está ativo de novo.
        await pool.query('UPDATE usuarios SET ativo = TRUE, desativado_em = NULL WHERE id = ?', [id]);
        res.json({ mensagem: 'Usuário reativado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao reativar usuário.' });
    }
}

/**
 * Troca a própria senha. Qualquer usuário logado (operador ou
 * administrador) pode usar — exige a senha atual pra confirmar que é
 * mesmo o dono da conta, não alguém que pegou o computador destravado.
 */
async function trocarSenha(req, res) {
    const { senha_atual, senha_nova } = req.body;
    const usuario_id = req.usuario.id; // sempre a própria conta, nunca outra

    if (!senha_atual || !senha_nova) {
        return res.status(400).json({ erro: 'Informe a senha atual e a nova senha.' });
    }
    if (!senhaEhForteOsuficiente(senha_nova)) {
        return res.status(400).json({ erro: `A nova senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.` });
    }

    try {
        const [linhas] = await pool.query('SELECT senha_hash FROM usuarios WHERE id = ?', [usuario_id]);
        const usuario = linhas[0];
        if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });

        const senhaAtualCorreta = await bcrypt.compare(senha_atual, usuario.senha_hash);
        if (!senhaAtualCorreta) {
            return res.status(401).json({ erro: 'Senha atual incorreta.' });
        }

        const novoHash = await bcrypt.hash(senha_nova, 10);
        await pool.query('UPDATE usuarios SET senha_hash = ? WHERE id = ?', [novoHash, usuario_id]);

        res.json({ mensagem: 'Senha alterada com sucesso.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao trocar senha.' });
    }
}

/**
 * Histórico de tentativas de login (sucesso e falha), filtrável por
 * funcionário e período. Carregado sob demanda pelo frontend — nunca
 * automaticamente ao abrir uma tela. Restrito ao administrador.
 */
async function logins(req, res) {
    const { usuario_id, inicio, fim } = req.query;
    const inicioTs = inicio ? `${inicio} 00:00:00` : null;
    const fimTs = fim ? `${fim} 23:59:59` : null;

    try {
        const [linhas] = await pool.query(
            `SELECT l.id, l.email_tentado, l.sucesso, l.criado_em, u.nome AS usuario_nome
             FROM logins l
             LEFT JOIN usuarios u ON u.id = l.usuario_id
             WHERE (? IS NULL OR l.usuario_id = ?)
               AND (? IS NULL OR l.criado_em >= ?)
               AND (? IS NULL OR l.criado_em <= ?)
             ORDER BY l.criado_em DESC
             LIMIT 500`,
            [usuario_id || null, usuario_id || null, inicioTs, inicioTs, fimTs, fimTs]
        );
        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar histórico de login.' });
    }
}

module.exports = { criar, listar, desativar, ativar, trocarSenha, logins };
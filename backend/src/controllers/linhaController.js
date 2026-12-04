const pool = require('../config/db');

/**
 * Lista as linhas de produto ativas. Liberado pra operador e
 * administrador, porque é usado no dropdown de cadastro/edição de
 * produto (não é texto livre — sempre escolhido dessa lista, evitando
 * duplicidade por acento ou erro de digitação).
 */
async function listar(req, res) {
    try {
        const [linhas] = await pool.query(
            'SELECT id, nome FROM linhas_produto WHERE ativo = TRUE ORDER BY nome'
        );
        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar linhas de produto.' });
    }
}

/**
 * Cadastra uma nova linha de produto. Restrito ao administrador — é
 * ele quem controla o "vocabulário" que os produtos vão usar.
 */
async function criar(req, res) {
    const { nome } = req.body;
    if (!nome || !nome.trim()) {
        return res.status(400).json({ erro: 'Nome da linha é obrigatório.' });
    }

    try {
        const [resultado] = await pool.query(
            'INSERT INTO linhas_produto (nome) VALUES (?)',
            [nome.trim()]
        );
        res.status(201).json({ id: resultado.insertId, nome: nome.trim() });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe uma linha com esse nome.' });
        }
        console.error(err);
        res.status(500).json({ erro: 'Erro ao cadastrar linha de produto.' });
    }
}

/**
 * Desativa uma linha (soft delete, mesmo padrão usado em produtos e
 * usuários) — some do dropdown, mas produtos que já usam ela continuam
 * com a referência intacta.
 */
async function desativar(req, res) {
    const { id } = req.params;
    try {
        const [resultado] = await pool.query('UPDATE linhas_produto SET ativo = FALSE WHERE id = ?', [id]);
        if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Linha não encontrada.' });
        res.json({ mensagem: 'Linha desativada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao desativar linha de produto.' });
    }
}

/**
 * Exclui uma linha DE VERDADE (não é soft delete) — só permitido se
 * nenhum produto ou local (freezer) estiver usando ela. Se estiver em
 * uso, recusa e sugere desativar em vez de excluir.
 * Restrito ao administrador (checado na rota).
 */
async function excluir(req, res) {
    const { id } = req.params;
    try {
        const [[{ total: totalProdutos }]] = await pool.query(
            'SELECT COUNT(*) AS total FROM produtos WHERE linha_id = ?', [id]
        );
        const [[{ total: totalLocais }]] = await pool.query(
            'SELECT COUNT(*) AS total FROM locais WHERE linha_id = ?', [id]
        );

        if (totalProdutos > 0 || totalLocais > 0) {
            return res.status(409).json({
                erro: 'Essa linha já está em uso por produtos ou freezers — não pode ser excluída de verdade, só desativada.'
            });
        }

        const [resultado] = await pool.query('DELETE FROM linhas_produto WHERE id = ?', [id]);
        if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Linha não encontrada.' });

        res.json({ mensagem: 'Linha excluída definitivamente.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao excluir linha de produto.' });
    }
}

/**
 * Lista TODAS as linhas, ativas e inativas — usado só na tela de
 * gestão do administrador, pra que uma linha já desativada continue
 * visível e possa ser excluída de vez se for o caso. O dropdown de
 * cadastro de produto usa a função `listar` (só ativas), não essa.
 */
async function listarTodas(req, res) {
    try {
        const [linhas] = await pool.query(
            'SELECT id, nome, ativo FROM linhas_produto ORDER BY ativo DESC, nome'
        );
        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar linhas de produto.' });
    }
}

module.exports = { listar, listarTodas, criar, desativar, excluir };

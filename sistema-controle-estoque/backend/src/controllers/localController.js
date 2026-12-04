const pool = require('../config/db');

/**
 * Lista todos os locais ativos (Loja, Estoques, Freezers), com o nome
 * da linha vinculada quando existir. Usado no dropdown de movimentação
 * — por isso liberado pra operador e administrador, não só admin.
 */
async function listar(req, res) {
    try {
        const [locais] = await pool.query(
            `SELECT l.id, l.nome, l.tipo, l.linha_id, l.capacidade, lp.nome AS linha_nome
             FROM locais l
             LEFT JOIN linhas_produto lp ON lp.id = l.linha_id
             WHERE l.ativo = TRUE
             ORDER BY FIELD(l.tipo, 'loja', 'freezer', 'estoque'), l.nome`
        );
        res.json(locais);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar locais.' });
    }
}

/**
 * Cadastra um novo freezer (ou, em tese, outro tipo de local, mas na
 * prática isso é usado pra freezers — Loja e Estoque 1-5 já vêm
 * prontos desde a instalação). Restrito ao administrador.
 */
async function criar(req, res) {
    const { nome, linha_id, tipo, capacidade } = req.body;
    if (!nome || !nome.trim()) {
        return res.status(400).json({ erro: 'Nome do local é obrigatório.' });
    }

    const tipoValido = ['loja', 'estoque', 'freezer'].includes(tipo) ? tipo : 'freezer';

    let capacidadeValida = null;
    if (capacidade !== undefined && capacidade !== null && capacidade !== '') {
        capacidadeValida = Number(capacidade);
        if (!Number.isFinite(capacidadeValida) || capacidadeValida <= 0) {
            return res.status(400).json({ erro: 'Capacidade precisa ser um número maior que zero.' });
        }
    }

    try {
        // Se veio linha_id, confirma que existe e está ativa — mesma
        // regra de lista controlada usada em produtos.
        if (linha_id) {
            const [linhas] = await pool.query('SELECT id FROM linhas_produto WHERE id = ? AND ativo = TRUE', [linha_id]);
            if (linhas.length === 0) {
                return res.status(400).json({ erro: 'Linha de produto inválida. Escolha uma da lista.' });
            }
        }

        const [resultado] = await pool.query(
            'INSERT INTO locais (nome, tipo, linha_id, capacidade) VALUES (?, ?, ?, ?)',
            [nome.trim(), tipoValido, linha_id || null, capacidadeValida]
        );
        res.status(201).json({ id: resultado.insertId, nome: nome.trim(), tipo: tipoValido });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe um local com esse nome.' });
        }
        console.error(err);
        res.status(500).json({ erro: 'Erro ao cadastrar local.' });
    }
}

/**
 * Desativa um local (soft delete, mesmo padrão do resto do sistema).
 * Restrito ao administrador.
 */
async function desativar(req, res) {
    const { id } = req.params;
    try {
        const [resultado] = await pool.query('UPDATE locais SET ativo = FALSE WHERE id = ?', [id]);
        if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Local não encontrado.' });
        res.json({ mensagem: 'Local desativado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao desativar local.' });
    }
}

/**
 * Visão geral dos freezers: pra cada freezer ativo, mostra a linha
 * vinculada, capacidade, ocupação atual, a lista de produtos com saldo
 * ali, e o que está disponível nos estoques do fundo pra essa mesma
 * linha (o que pode ser trazido pra frente). Liberado pra operador e
 * administrador, já que quem repõe o freezer precisa ver isso.
 */
async function resumoFreezers(req, res) {
    try {
        const [freezers] = await pool.query(
            `SELECT l.id, l.nome, l.linha_id, l.capacidade, lp.nome AS linha_nome
             FROM locais l
             LEFT JOIN linhas_produto lp ON lp.id = l.linha_id
             WHERE l.ativo = TRUE AND l.tipo = 'freezer'
             ORDER BY l.nome`
        );

        if (freezers.length === 0) return res.json([]);

        const idsFreezers = freezers.map(f => f.id);

        // O que já está dentro de cada freezer agora
        const [saldosFreezer] = await pool.query(
            `SELECT sa.local_id, p.nome AS produto_nome, p.unidade_medida, sa.saldo
             FROM saldo_atual sa
             JOIN produtos p ON p.id = sa.produto_id
             WHERE sa.local_id IN (?) AND sa.saldo != 0
             ORDER BY p.nome`,
            [idsFreezers]
        );

        // O que está disponível em cada estoque do fundo (Estoque 1 a 5),
        // por linha de produto — detalhado por estoque específico, não
        // somado num número só, pra deixar claro que só Estoque 1-5 entra
        // nessa conta (nunca Loja, nunca outro freezer).
        const [saldosFundo] = await pool.query(
            `SELECT p.linha_id, p.nome AS produto_nome, p.unidade_medida, l.nome AS local_nome, sa.saldo
             FROM saldo_atual sa
             JOIN produtos p ON p.id = sa.produto_id
             JOIN locais l ON l.id = sa.local_id
             WHERE l.tipo = 'estoque' AND sa.saldo != 0 AND p.linha_id IS NOT NULL
             ORDER BY p.nome, l.nome`
        );

        const resultado = freezers.map((freezer) => {
            const produtosNoFreezer = saldosFreezer.filter((s) => s.local_id === freezer.id);
            const totalCaixas = produtosNoFreezer.reduce((soma, s) => soma + Number(s.saldo), 0);

            const disponivelFundo = freezer.linha_id
                ? saldosFundo.filter((s) => String(s.linha_id) === String(freezer.linha_id))
                : [];

            return {
                ...freezer,
                total_caixas: totalCaixas,
                produtos: produtosNoFreezer,
                // Só mostra "disponível no fundo" se o freezer tem linha
                // definida — sem linha não dá pra saber o que é compatível.
                // Fica detalhado por estoque (Estoque 1, 2, 3...) e também
                // com o total somado, pra quem quiser só o número final.
                disponivel_fundo: disponivelFundo,
                disponivel_fundo_total: disponivelFundo.reduce((soma, s) => soma + Number(s.saldo), 0)
            };
        });

        res.json(resultado);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar resumo dos freezers.' });
    }
}

module.exports = { listar, criar, desativar, resumoFreezers };

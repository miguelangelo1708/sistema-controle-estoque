const pool = require('../config/db');
const { buscarAproximado } = require('../utils/buscaAproximada');

/**
 * Barra de pesquisa: busca por nome ou código interno e já retorna
 * o saldo por local usando a view saldo_atual.
 * Se a busca exata não encontrar nada, cai automaticamente numa busca
 * aproximada (tolerante a erro de digitação) como reserva.
 * Acessível para operador e administrador.
 */
async function buscar(req, res) {
    const termo = req.query.q || '';

    try {
        let [produtos] = await pool.query(
            `SELECT p.id, p.codigo_interno, p.nome, p.unidade_medida, p.estoque_minimo, lp.nome AS linha_nome
             FROM produtos p
             LEFT JOIN linhas_produto lp ON lp.id = p.linha_id
             WHERE p.ativo = TRUE
               AND (p.nome LIKE ? OR p.codigo_interno LIKE ?)
             ORDER BY p.nome
             LIMIT 200`,
            [`%${termo}%`, `%${termo}%`]
        );

        let aproximado = false;

        // Só cai na busca aproximada se a exata não achou nada e o termo
        // é substancial o bastante pra valer a pena (evita ruído em
        // buscas de 1 letra só).
        if (produtos.length === 0 && termo.trim().length >= 3) {
            const [todosAtivos] = await pool.query(
                `SELECT p.id, p.codigo_interno, p.nome, p.unidade_medida, p.estoque_minimo, lp.nome AS linha_nome
                 FROM produtos p
                 LEFT JOIN linhas_produto lp ON lp.id = p.linha_id
                 WHERE p.ativo = TRUE`
            );
            produtos = buscarAproximado(termo, todosAtivos);
            aproximado = produtos.length > 0;
        }

        if (produtos.length === 0) return res.json([]);

        const ids = produtos.map(p => p.id);
        const [saldos] = await pool.query(
            `SELECT sa.produto_id, l.nome AS local_nome, sa.saldo
             FROM saldo_atual sa
             JOIN locais l ON l.id = sa.local_id
             WHERE sa.produto_id IN (?)`,
            [ids]
        );

        const resultado = produtos.map(produto => ({
            ...produto,
            aproximado,
            saldos: saldos.filter(s => s.produto_id === produto.id),
            saldo_total: saldos
                .filter(s => s.produto_id === produto.id)
                .reduce((soma, s) => soma + Number(s.saldo), 0)
        }));

        res.json(resultado);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar produtos.' });
    }
}

/**
 * Detalhe do produto + saldo por local.
 * Acessível para operador e administrador (sem o histórico completo).
 */
async function detalhe(req, res) {
    const { id } = req.params;

    try {
        const [produtos] = await pool.query(
            `SELECT p.*, lp.nome AS linha_nome
             FROM produtos p
             LEFT JOIN linhas_produto lp ON lp.id = p.linha_id
             WHERE p.id = ?`,
            [id]
        );
        if (produtos.length === 0) return res.status(404).json({ erro: 'Produto não encontrado.' });

        const [saldos] = await pool.query(
            `SELECT l.nome AS local_nome, sa.saldo
             FROM saldo_atual sa
             JOIN locais l ON l.id = sa.local_id
             WHERE sa.produto_id = ?`,
            [id]
        );

        res.json({ ...produtos[0], saldos });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar produto.' });
    }
}

/**
 * Histórico completo de movimentações do produto, com quem fez cada uma.
 * Carregado sob demanda pelo frontend (não automaticamente), e limitado
 * para não sobrecarregar o banco caso o produto acumule muitas linhas.
 * Restrito ao administrador (checado na rota).
 */
async function historico(req, res) {
    const { id } = req.params;

    try {
        const [linhas] = await pool.query(
            `SELECT
                m.id, m.tipo, m.quantidade, m.motivo, m.criado_em,
                lo.nome AS local_origem, ld.nome AS local_destino,
                u.nome AS usuario_nome
             FROM movimentacoes m
             LEFT JOIN locais lo ON lo.id = m.local_origem_id
             LEFT JOIN locais ld ON ld.id = m.local_destino_id
             LEFT JOIN usuarios u ON u.id = m.usuario_id
             WHERE m.produto_id = ?
             ORDER BY m.criado_em DESC
             LIMIT 500`,
            [id]
        );

        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar histórico.' });
    }
}

/**
 * Registra uma linha de auditoria de cadastro (criação/edição/
 * desativação/reativação de produto) — separado do histórico de
 * movimentações de estoque, que é outra coisa.
 */
async function registrarAuditoria(conexao, { produto_id, usuario_id, acao, campo_alterado, valor_anterior, valor_novo }) {
    await conexao.query(
        `INSERT INTO produtos_auditoria (produto_id, usuario_id, acao, campo_alterado, valor_anterior, valor_novo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [produto_id, usuario_id || null, acao, campo_alterado || null, valor_anterior || null, valor_novo || null]
    );
}

const UNIDADES_VALIDAS = ['kg', 'unidade', 'caixa', 'litro'];

/**
 * Confirma que o linha_id enviado realmente existe e está ativo — a
 * linha do produto SEMPRE precisa vir da lista controlada
 * (linhas_produto), nunca de texto digitado direto, senão volta o
 * problema de "Picolé" e "picole" virando duas linhas diferentes.
 * Devolve o nome da linha (útil pra registrar na auditoria de forma
 * legível) ou lança erro se for inválida.
 */
async function validarLinha(linha_id) {
    if (!linha_id) return { id: null, nome: null };
    const [linhas] = await pool.query('SELECT id, nome FROM linhas_produto WHERE id = ? AND ativo = TRUE', [linha_id]);
    if (linhas.length === 0) {
        const erro = new Error('Linha de produto inválida. Escolha uma da lista.');
        erro.status = 400;
        throw erro;
    }
    return linhas[0];
}

/**
 * Cadastro de novo produto. Restrito ao administrador (checado na rota).
 */
async function criar(req, res) {
    const { codigo_interno, nome, descricao, unidade_medida, categoria, estoque_minimo, linha_id } = req.body;
    const usuario_id = req.usuario.id;

    if (!codigo_interno || !nome) {
        return res.status(400).json({ erro: 'Código interno e nome são obrigatórios.' });
    }
    if (unidade_medida && !UNIDADES_VALIDAS.includes(unidade_medida)) {
        return res.status(400).json({ erro: `Unidade de medida inválida. Use uma de: ${UNIDADES_VALIDAS.join(', ')}.` });
    }

    try {
        const linha = await validarLinha(linha_id);

        const [resultado] = await pool.query(
            `INSERT INTO produtos (codigo_interno, nome, descricao, unidade_medida, categoria, estoque_minimo, linha_id)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [codigo_interno, nome, descricao || null, unidade_medida || 'unidade', categoria || null, estoque_minimo || 0, linha.id]
        );

        await registrarAuditoria(pool, {
            produto_id: resultado.insertId,
            usuario_id,
            acao: 'criacao',
            valor_novo: nome
        });

        res.status(201).json({ id: resultado.insertId, codigo_interno, nome });
    } catch (err) {
        if (err.status === 400) return res.status(400).json({ erro: err.message });
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erro: 'Já existe um produto com esse código interno.' });
        }
        console.error(err);
        res.status(500).json({ erro: 'Erro ao cadastrar produto.' });
    }
}

/**
 * Edita nome/descrição/categoria/unidade de um produto já cadastrado.
 * Cada campo alterado vira uma linha separada na auditoria, guardando
 * o valor antigo e o novo. Restrito ao administrador (checado na rota).
 */
async function editar(req, res) {
    const { id } = req.params;
    const { nome, descricao, categoria, unidade_medida, estoque_minimo, linha_id } = req.body;
    const usuario_id = req.usuario.id;

    if (unidade_medida && !UNIDADES_VALIDAS.includes(unidade_medida)) {
        return res.status(400).json({ erro: `Unidade de medida inválida. Use uma de: ${UNIDADES_VALIDAS.join(', ')}.` });
    }

    const camposEditaveis = { nome, descricao, categoria, unidade_medida, estoque_minimo };

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        const [linhasAtuais] = await conexao.query(
            `SELECT p.*, lp.nome AS linha_nome_atual
             FROM produtos p LEFT JOIN linhas_produto lp ON lp.id = p.linha_id
             WHERE p.id = ?`,
            [id]
        );
        if (linhasAtuais.length === 0) {
            await conexao.rollback();
            return res.status(404).json({ erro: 'Produto não encontrado.' });
        }
        const produtoAtual = linhasAtuais[0];

        const camposParaAtualizar = [];
        const valores = [];

        for (const [campo, novoValor] of Object.entries(camposEditaveis)) {
            if (novoValor === undefined) continue; // campo não enviado, não mexe nele
            const valorAntigo = produtoAtual[campo];
            if (String(valorAntigo ?? '') === String(novoValor ?? '')) continue; // não mudou, não registra

            camposParaAtualizar.push(`${campo} = ?`);
            valores.push(novoValor);

            await registrarAuditoria(conexao, {
                produto_id: id,
                usuario_id,
                acao: 'edicao',
                campo_alterado: campo,
                valor_anterior: valorAntigo,
                valor_novo: novoValor
            });
        }

        // linha_id é tratado à parte: precisa vir da lista controlada, e a
        // auditoria registra o NOME da linha (legível), não o número do ID.
        if (linha_id !== undefined) {
            const novaLinhaIdNormalizada = linha_id || null;
            if (String(produtoAtual.linha_id ?? '') !== String(novaLinhaIdNormalizada ?? '')) {
                const linhaNova = await validarLinha(novaLinhaIdNormalizada);

                camposParaAtualizar.push('linha_id = ?');
                valores.push(linhaNova.id);

                await registrarAuditoria(conexao, {
                    produto_id: id,
                    usuario_id,
                    acao: 'edicao',
                    campo_alterado: 'linha_id',
                    valor_anterior: produtoAtual.linha_nome_atual,
                    valor_novo: linhaNova.nome
                });
            }
        }

        if (camposParaAtualizar.length > 0) {
            await conexao.query(
                `UPDATE produtos SET ${camposParaAtualizar.join(', ')} WHERE id = ?`,
                [...valores, id]
            );
        }

        await conexao.commit();
        res.json({ mensagem: camposParaAtualizar.length > 0 ? 'Produto atualizado.' : 'Nada para atualizar.' });
    } catch (err) {
        await conexao.rollback();
        if (err.status === 400) return res.status(400).json({ erro: err.message });
        console.error(err);
        res.status(500).json({ erro: 'Erro ao editar produto.' });
    } finally {
        conexao.release();
    }
}

/**
 * Registro de auditoria do cadastro do produto (criação, edições,
 * desativação) — carregado sob demanda, separado do histórico de estoque.
 * Restrito ao administrador (checado na rota).
 */
async function auditoria(req, res) {
    const { id } = req.params;

    try {
        const [linhas] = await pool.query(
            `SELECT a.id, a.acao, a.campo_alterado, a.valor_anterior, a.valor_novo, a.criado_em,
                    u.nome AS usuario_nome
             FROM produtos_auditoria a
             LEFT JOIN usuarios u ON u.id = a.usuario_id
             WHERE a.produto_id = ?
             ORDER BY a.criado_em DESC
             LIMIT 500`,
            [id]
        );
        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao buscar auditoria do produto.' });
    }
}

/**
 * Desativa um produto (soft delete). O produto some das buscas e
 * listagens, mas o histórico de movimentações e a auditoria permanecem
 * intactos. Restrito ao administrador (checado na rota).
 */
async function desativar(req, res) {
    const { id } = req.params;
    const usuario_id = req.usuario.id;

    try {
        const [resultado] = await pool.query(
            'UPDATE produtos SET ativo = FALSE WHERE id = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ erro: 'Produto não encontrado.' });
        }

        await registrarAuditoria(pool, { produto_id: id, usuario_id, acao: 'desativacao' });

        res.json({ mensagem: 'Produto desativado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao desativar produto.' });
    }
}

/**
 * Média das últimas entradas do produto — usada pra avisar quando uma
 * nova entrada foge muito do padrão (possível erro de digitação na
 * hora de passar da anotação em papel pro sistema). Não expõe o
 * histórico completo, só um número — por isso é liberado pra operador
 * também, não só administrador.
 */
async function mediaEntrada(req, res) {
    const { id } = req.params;
    try {
        const [linhas] = await pool.query(
            `SELECT AVG(quantidade) AS media, COUNT(*) AS total
             FROM movimentacoes
             WHERE produto_id = ? AND tipo = 'entrada'`,
            [id]
        );
        res.json({ media: linhas[0].media, total: linhas[0].total });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao calcular média de entrada.' });
    }
}

/**
 * Exclui um produto DE VERDADE (não é soft delete) — só permitido se
 * ele nunca teve nenhuma movimentação de estoque nem tag vinculada.
 * Se já tiver histórico, recusa e sugere desativar em vez de excluir,
 * porque apagar destruiria um registro que precisa continuar existindo
 * (ex: para conferência ou auditoria futura).
 * Restrito ao administrador (checado na rota).
 */
async function excluir(req, res) {
    const { id } = req.params;

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        const [[{ total: totalMovimentacoes }]] = await conexao.query(
            'SELECT COUNT(*) AS total FROM movimentacoes WHERE produto_id = ?', [id]
        );
        const [[{ total: totalTags }]] = await conexao.query(
            'SELECT COUNT(*) AS total FROM tags WHERE produto_id = ?', [id]
        );

        if (totalMovimentacoes > 0 || totalTags > 0) {
            await conexao.rollback();
            return res.status(409).json({
                erro: 'Esse produto já tem movimentação ou tag registrada — não pode ser excluído de verdade, só desativado (o que preserva o histórico).'
            });
        }

        // Sem histórico nenhum: seguro remover também as linhas de
        // auditoria dele (que só registram criação/edições de um produto
        // que nunca teve uso real).
        await conexao.query('DELETE FROM produtos_auditoria WHERE produto_id = ?', [id]);
        const [resultado] = await conexao.query('DELETE FROM produtos WHERE id = ?', [id]);

        if (resultado.affectedRows === 0) {
            await conexao.rollback();
            return res.status(404).json({ erro: 'Produto não encontrado.' });
        }

        await conexao.commit();
        res.json({ mensagem: 'Produto excluído definitivamente.' });
    } catch (err) {
        await conexao.rollback();
        console.error(err);
        res.status(500).json({ erro: 'Erro ao excluir produto.' });
    } finally {
        conexao.release();
    }
}

/**
 * Reativa um produto desativado. Restrito ao administrador.
 */
async function reativar(req, res) {
    const { id } = req.params;
    const usuario_id = req.usuario.id;

    try {
        const [resultado] = await pool.query('UPDATE produtos SET ativo = TRUE WHERE id = ?', [id]);
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ erro: 'Produto não encontrado.' });
        }

        await registrarAuditoria(pool, { produto_id: id, usuario_id, acao: 'reativacao' });

        res.json({ mensagem: 'Produto reativado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao reativar produto.' });
    }
}

/**
 * Lista produtos desativados — só pra o administrador conseguir achar
 * um produto já desativado e, se for o caso, excluí-lo de verdade.
 * A busca normal (`buscar`) nunca mostra esses, de propósito.
 */
async function desativados(req, res) {
    try {
        const [produtos] = await pool.query(
            `SELECT p.id, p.codigo_interno, p.nome
             FROM produtos p
             WHERE p.ativo = FALSE
             ORDER BY p.nome`
        );
        res.json(produtos);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar produtos desativados.' });
    }
}

module.exports = { buscar, detalhe, historico, criar, editar, auditoria, desativar, reativar, desativados, excluir, mediaEntrada };

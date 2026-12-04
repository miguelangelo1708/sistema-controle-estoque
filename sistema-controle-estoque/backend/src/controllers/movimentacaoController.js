const pool = require('../config/db');

/**
 * Verifica se o local de origem tem saldo suficiente do produto antes de
 * permitir uma saída ou transferência. Evita que o estoque fique negativo.
 */
async function saldoSuficiente(conexao, produto_id, local_origem_id, quantidade) {
    const [linhas] = await conexao.query(
        `SELECT saldo FROM saldo_atual WHERE produto_id = ? AND local_id = ?`,
        [produto_id, local_origem_id]
    );
    const saldoAtual = linhas[0]?.saldo || 0;
    return saldoAtual >= quantidade;
}

/**
 * Registra uma movimentação (entrada, transferência ou saída).
 * Aceita tag_id opcional — se vier null, a movimentação é feita
 * manualmente pela página do produto (fallback sem etiqueta física).
 * Acessível para operador e administrador.
 */
async function registrar(req, res) {
    const { tipo, produto_id, local_origem_id, local_destino_id, tag_id, motivo } = req.body;
    const usuario_id = req.usuario.id; // vem do token, nunca do body

    const tiposValidos = ['entrada', 'transferencia', 'saida', 'ajuste'];
    if (!tiposValidos.includes(tipo)) {
        return res.status(400).json({ erro: 'Tipo de movimentação inválido.' });
    }

    // Quantidade precisa ser, de fato, um número — não confia que o que
    // chegou no corpo da requisição já é um number válido (pode vir uma
    // string, texto qualquer, ou nada, inclusive por chamada direta à
    // API, sem passar pela tela).
    const quantidade = Number(req.body.quantidade);
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
        return res.status(400).json({ erro: 'Quantidade precisa ser um número maior que zero.' });
    }

    if (!produto_id || !local_origem_id && !local_destino_id) {
        return res.status(400).json({ erro: 'Produto e ao menos um local (origem ou destino) são obrigatórios.' });
    }

    // Confirma que o produto existe de verdade e está ativo — sem isso,
    // seria possível registrar movimentação num produto inexistente ou
    // já desativado chamando a API diretamente, ignorando a tela.
    const [produtosEncontrados] = await pool.query(
        'SELECT id, linha_id FROM produtos WHERE id = ? AND ativo = TRUE',
        [produto_id]
    );
    if (produtosEncontrados.length === 0) {
        return res.status(400).json({ erro: 'Produto inválido ou desativado.' });
    }
    const produtoLinhaId = produtosEncontrados[0].linha_id;

    // Confirma que os locais informados realmente existem no cadastro —
    // mesma lógica: sem isso, um ID inventado só falharia lá na frente
    // com um erro genérico de banco, em vez de uma mensagem clara.
    const idsLocaisInformados = [local_origem_id, local_destino_id].filter(Boolean);
    let locaisValidos = [];
    if (idsLocaisInformados.length > 0) {
        [locaisValidos] = await pool.query(
            'SELECT id, tipo, linha_id, capacidade FROM locais WHERE id IN (?)',
            [idsLocaisInformados]
        );
        if (locaisValidos.length !== idsLocaisInformados.length) {
            return res.status(400).json({ erro: 'Local de origem ou destino inválido.' });
        }
    }

    // Trava de linha x freezer: uma caixa só pode ir pro freezer da
    // mesma linha do produto. Se o freezer tem linha definida e é
    // diferente da linha do produto (ou o produto não tem linha
    // nenhuma), a movimentação é recusada — impossível colocar a caixa
    // no freezer errado pelo próprio sistema.
    const localDestino = locaisValidos.find((l) => String(l.id) === String(local_destino_id));
    if (localDestino?.tipo === 'freezer' && localDestino.linha_id) {
        if (!produtoLinhaId || String(produtoLinhaId) !== String(localDestino.linha_id)) {
            return res.status(400).json({
                erro: 'Esse produto não pertence à linha desse freezer. Verifique a linha do produto e do freezer.'
            });
        }
    }

    // Trava de consistência: cada tipo só pode usar os campos que fazem
    // sentido pra ele, não importa o que o cliente tenha enviado.
    let origemFinal = local_origem_id || null;
    let destinoFinal = local_destino_id || null;

    if (tipo === 'entrada') {
        origemFinal = null;
        if (!destinoFinal) return res.status(400).json({ erro: 'Entrada exige um local de destino.' });
    } else if (tipo === 'saida') {
        destinoFinal = null;
        if (!origemFinal) return res.status(400).json({ erro: 'Saída exige um local de origem.' });
    } else if (tipo === 'transferencia') {
        if (!origemFinal || !destinoFinal) {
            return res.status(400).json({ erro: 'Transferência exige origem e destino.' });
        }
        if (origemFinal === destinoFinal) {
            return res.status(400).json({ erro: 'Origem e destino não podem ser o mesmo local.' });
        }
    }

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        // Saída e transferência tiram produto de um local — não deixa
        // isso acontecer se não houver saldo suficiente lá (ajuste fica
        // de fora dessa checagem, pois serve justamente para corrigir
        // uma divergência já existente).
        if ((tipo === 'saida' || tipo === 'transferencia') && origemFinal) {
            const suficiente = await saldoSuficiente(conexao, produto_id, origemFinal, quantidade);
            if (!suficiente) {
                await conexao.rollback();
                return res.status(400).json({
                    erro: 'Saldo insuficiente nesse local para registrar essa saída/transferência.'
                });
            }
        }

        // Se o destino é um freezer com capacidade definida, confirma que
        // ainda cabe — soma tudo que já está lá (de qualquer produto) com
        // o que está entrando, e recusa se passar do limite.
        if (destinoFinal && localDestino?.capacidade) {
            const [ocupacaoAtual] = await conexao.query(
                `SELECT COALESCE(SUM(saldo), 0) AS total FROM saldo_atual WHERE local_id = ?`,
                [destinoFinal]
            );
            const totalAtual = Number(ocupacaoAtual[0].total);
            if (totalAtual + quantidade > localDestino.capacidade) {
                await conexao.rollback();
                return res.status(400).json({
                    erro: `Esse freezer comporta ${localDestino.capacidade} caixas e já tem ${totalAtual}. Não cabem mais ${quantidade}.`
                });
            }
        }

        await conexao.query(
            `INSERT INTO movimentacoes
                (tipo, tag_id, produto_id, local_origem_id, local_destino_id, quantidade, usuario_id, motivo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [tipo, tag_id || null, produto_id, origemFinal, destinoFinal,
             quantidade, usuario_id, motivo || null]
        );

        // Se a movimentação usou uma tag física, atualiza o local/estado dela
        if (tag_id) {
            if (tipo === 'saida') {
                // Caixa esvaziou (nesse fluxo simples, saída sempre libera a tag)
                await conexao.query(
                    `UPDATE tags SET status = 'disponivel', local_atual_id = NULL WHERE id = ?`,
                    [tag_id]
                );
            } else {
                await conexao.query(
                    `UPDATE tags SET status = 'em_uso', local_atual_id = ? WHERE id = ?`,
                    [destinoFinal || origemFinal, tag_id]
                );
            }
        }

        await conexao.commit();
        res.status(201).json({ mensagem: 'Movimentação registrada com sucesso.' });
    } catch (err) {
        await conexao.rollback();
        console.error(err);
        res.status(500).json({ erro: 'Erro ao registrar movimentação.' });
    } finally {
        conexao.release();
    }
}

/**
 * Converte um filtro de data 'YYYY-MM-DD' em limites de timestamp,
 * de forma que a comparação use o índice de criado_em diretamente
 * (aplicar DATE() na coluna, em vez de no parâmetro, impede o MySQL
 * de usar o índice e obriga a examinar a tabela inteira).
 */
function limitesDeData(inicio, fim) {
    return {
        inicioTs: inicio ? `${inicio} 00:00:00` : null,
        fimTs: fim ? `${fim} 23:59:59` : null
    };
}

/**
 * Relatório de entrada x saída por produto, por período.
 * Restrito ao administrador (checado na rota).
 */
async function relatorioEntradaSaida(req, res) {
    const { inicio, fim } = req.query; // formato 'YYYY-MM-DD'
    const { inicioTs, fimTs } = limitesDeData(inicio, fim);

    try {
        const [linhas] = await pool.query(
            `SELECT produto_id, produto_nome, tipo,
                    DATE(criado_em) AS data,
                    SUM(quantidade) AS total
             FROM fluxo_entrada_saida
             WHERE (? IS NULL OR criado_em >= ?)
               AND (? IS NULL OR criado_em <= ?)
             GROUP BY produto_id, produto_nome, tipo, DATE(criado_em)
             ORDER BY data ASC`,
            [inicioTs, inicioTs, fimTs, fimTs]
        );

        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao gerar relatório.' });
    }
}

/**
 * Relatório de movimentações por usuário (quem mais movimentou, o quê).
 * Restrito ao administrador (checado na rota).
 */
async function relatorioPorUsuario(req, res) {
    const { inicio, fim, usuario_id } = req.query;
    const { inicioTs, fimTs } = limitesDeData(inicio, fim);

    try {
        // Agrupado também por produto: "Lucas movimentou 5 brigadeiros e
        // 6 beijinhos" precisa aparecer como duas linhas, nunca somado em "11".
        // Filtros de período e funcionário são opcionais.
        const [linhas] = await pool.query(
            `SELECT u.nome AS usuario_nome, p.nome AS produto_nome, m.tipo,
                    COUNT(*) AS total_movimentacoes,
                    SUM(m.quantidade) AS quantidade_total
             FROM movimentacoes m
             LEFT JOIN usuarios u ON u.id = m.usuario_id
             JOIN produtos p ON p.id = m.produto_id
             WHERE (? IS NULL OR m.criado_em >= ?)
               AND (? IS NULL OR m.criado_em <= ?)
               AND (? IS NULL OR m.usuario_id = ?)
             GROUP BY u.nome, p.nome, m.tipo
             ORDER BY u.nome, p.nome`,
            [inicioTs, inicioTs, fimTs, fimTs, usuario_id || null, usuario_id || null]
        );

        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao gerar relatório por usuário.' });
    }
}

/**
 * Lista o registro bruto de movimentações (uma linha por movimentação,
 * não agregado), filtrável por período e/ou funcionário.
 * Limitado a 1000 linhas por consulta — se precisar de mais, o filtro
 * de data deveria ser estreitado, não a página inteira carregada de uma vez.
 * Restrito ao administrador (checado na rota).
 */
async function listar(req, res) {
    const { inicio, fim, usuario_id } = req.query;
    const { inicioTs, fimTs } = limitesDeData(inicio, fim);

    try {
        const [linhas] = await pool.query(
            `SELECT
                m.id, m.tipo, m.quantidade, m.motivo, m.criado_em,
                p.nome AS produto_nome,
                lo.nome AS local_origem, ld.nome AS local_destino,
                u.nome AS usuario_nome
             FROM movimentacoes m
             JOIN produtos p ON p.id = m.produto_id
             LEFT JOIN locais lo ON lo.id = m.local_origem_id
             LEFT JOIN locais ld ON ld.id = m.local_destino_id
             LEFT JOIN usuarios u ON u.id = m.usuario_id
             WHERE (? IS NULL OR m.criado_em >= ?)
               AND (? IS NULL OR m.criado_em <= ?)
               AND (? IS NULL OR m.usuario_id = ?)
             ORDER BY m.criado_em DESC
             LIMIT 1000`,
            [inicioTs, inicioTs, fimTs, fimTs, usuario_id || null, usuario_id || null]
        );

        res.json(linhas);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao listar movimentações.' });
    }
}

module.exports = { registrar, relatorioEntradaSaida, relatorioPorUsuario, listar };

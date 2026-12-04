/**
 * Utilitário de busca aproximada — tolerante a pequenos erros de
 * digitação (ex: "belgaa" ainda encontra "belga").
 *
 * Só é usado como RESERVA: a busca normal (LIKE, indexada, rápida)
 * roda primeiro; isso só entra em ação se ela não encontrar nada.
 * Como o catálogo de produtos é pequeno (baixo volume diário), varrer
 * a lista inteira de produtos ativos nesse caso raro não pesa no banco.
 */

function removerAcentos(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizar(texto) {
    return removerAcentos(String(texto || '').toLowerCase().trim());
}

/** Distância de Levenshtein clássica (nº mínimo de edições entre duas strings). */
function distanciaEdicao(a, b) {
    const linhas = a.length + 1;
    const colunas = b.length + 1;
    const matriz = Array.from({ length: linhas }, (_, i) => [i, ...Array(colunas - 1).fill(0)]);
    for (let j = 0; j < colunas; j++) matriz[0][j] = j;

    for (let i = 1; i < linhas; i++) {
        for (let j = 1; j < colunas; j++) {
            const custo = a[i - 1] === b[j - 1] ? 0 : 1;
            matriz[i][j] = Math.min(
                matriz[i - 1][j] + 1,      // remoção
                matriz[i][j - 1] + 1,      // inserção
                matriz[i - 1][j - 1] + custo // substituição
            );
        }
    }
    return matriz[linhas - 1][colunas - 1];
}

/** Similaridade de 0 a 1 (1 = idêntico) entre duas strings. */
function similaridade(a, b) {
    const maior = Math.max(a.length, b.length);
    if (maior === 0) return 1;
    return 1 - distanciaEdicao(a, b) / maior;
}

/**
 * Dado um termo de busca e uma lista de produtos, devolve os produtos
 * mais parecidos (nome inteiro, cada palavra do nome, ou código),
 * ordenados do mais parecido pro menos parecido. Só considera produtos
 * com pelo menos 55% de similaridade — abaixo disso o resultado tende
 * a ser ruído, não uma correção razoável de digitação.
 */
function buscarAproximado(termo, produtos, limite = 10) {
    const termoNormalizado = normalizar(termo);
    if (termoNormalizado.length < 2) return [];

    const LIMIAR_SIMILARIDADE = 0.55;

    const pontuados = produtos
        .map((produto) => {
            const nomeNormalizado = normalizar(produto.nome);
            const codigoNormalizado = normalizar(produto.codigo_interno);

            const candidatos = [
                similaridade(termoNormalizado, nomeNormalizado),
                similaridade(termoNormalizado, codigoNormalizado),
                ...nomeNormalizado.split(/\s+/).map((palavra) => similaridade(termoNormalizado, palavra))
            ];

            return { produto, pontuacao: Math.max(...candidatos) };
        })
        .filter((item) => item.pontuacao >= LIMIAR_SIMILARIDADE)
        .sort((a, b) => b.pontuacao - a.pontuacao)
        .slice(0, limite);

    return pontuados.map((item) => item.produto);
}

module.exports = { buscarAproximado };

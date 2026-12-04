/**
 * Converte uma lista de objetos simples num arquivo CSV e dispara o
 * download no navegador. Feito 100% no frontend — os dados já estão
 * carregados na tela, então não precisa de mais nenhuma chamada ao
 * servidor pra gerar o arquivo.
 */
export function exportarCSV(nomeArquivo, colunas, linhas) {
    const cabecalho = colunas.map((c) => c.titulo).join(';');

    const corpo = linhas.map((linha) =>
        colunas
            .map((c) => {
                const valor = c.valor(linha);
                const texto = valor === null || valor === undefined ? '' : String(valor);
                // Escapa aspas e usa ; como separador (mais amigável pro Excel em pt-BR)
                return `"${texto.replace(/"/g, '""')}"`;
            })
            .join(';')
    );

    const conteudo = [cabecalho, ...corpo].join('\r\n');
    // BOM no início garante que acentos abram certo no Excel
    const blob = new Blob(['\uFEFF' + conteudo], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo.endsWith('.csv') ? nomeArquivo : `${nomeArquivo}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

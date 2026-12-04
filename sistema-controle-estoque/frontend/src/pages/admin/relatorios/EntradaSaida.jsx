import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import { exportarCSV } from '../../../utils/exportCsv';

export function RelatorioEntradaSaida() {
    const [inicio, setInicio] = useState('');
    const [fim, setFim] = useState('');
    const [resultado, setResultado] = useState(null);
    const [carregando, setCarregando] = useState(false);

    async function buscar() {
        setCarregando(true);
        try {
            const dados = await api.relatorioEntradaSaida(inicio, fim);
            const ranking = Object.values(
                dados.reduce((acc, linha) => {
                    const chave = linha.produto_nome;
                    if (!acc[chave]) acc[chave] = { produto_nome: chave, entrada: 0, saida: 0 };
                    acc[chave][linha.tipo] += Number(linha.total);
                    return acc;
                }, {})
            ).sort((a, b) => b.saida - a.saida);
            setResultado(ranking);
        } finally {
            setCarregando(false);
        }
    }

    function exportar() {
        exportarCSV('entrada-saida', [
            { titulo: 'Produto', valor: (l) => l.produto_nome },
            { titulo: 'Entrou', valor: (l) => l.entrada.toFixed(2) },
            { titulo: 'Saiu', valor: (l) => l.saida.toFixed(2) }
        ], resultado);
    }

    return (
        <div>
            <Link to="/relatorios" style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}>&larr; Relatórios</Link>
            <h1 style={{ marginTop: '0.5rem' }}>Entrada x saída por produto</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Não considera transferências internas entre Loja e Estoques — só compra (entrada) e venda/consumo (saída).
            </p>

            <div className="painel">
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div className="campo" style={{ margin: 0 }}>
                        <label>De (data)</label>
                        <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
                    </div>
                    <div className="campo" style={{ margin: 0 }}>
                        <label>Até (data)</label>
                        <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
                    </div>
                    <button onClick={buscar} disabled={carregando}>
                        {carregando ? 'Buscando...' : 'Buscar'}
                    </button>
                </div>
                <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.8rem', marginTop: '0.75rem', marginBottom: 0 }}>
                    Deixe as datas em branco para ver todo o histórico.
                </p>
            </div>

            {resultado && (
                <div className="painel">
                    {resultado.length === 0 ? (
                        <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum dado no período selecionado.</p>
                    ) : (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                                <button className="secundario" onClick={exportar}>Exportar CSV</button>
                            </div>
                            <table>
                            <thead><tr><th>Produto</th><th>Entrou</th><th>Saiu</th></tr></thead>
                            <tbody>
                                {resultado.map((linha) => (
                                    <tr key={linha.produto_nome}>
                                        <td>{linha.produto_nome}</td>
                                        <td className="dado">{linha.entrada.toFixed(2)}</td>
                                        <td className="dado">{linha.saida.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            </table>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

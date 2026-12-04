import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import { exportarCSV } from '../../../utils/exportCsv';

export function RelatorioPorFuncionario() {
    const [usuarios, setUsuarios] = useState([]);
    const [inicio, setInicio] = useState('');
    const [fim, setFim] = useState('');
    const [usuarioId, setUsuarioId] = useState('');
    const [resultado, setResultado] = useState(null);
    const [carregando, setCarregando] = useState(false);

    useEffect(() => { api.listarUsuarios().then(setUsuarios); }, []);

    async function buscar() {
        setCarregando(true);
        try {
            const filtros = {
                ...(inicio ? { inicio } : {}),
                ...(fim ? { fim } : {}),
                ...(usuarioId ? { usuario_id: usuarioId } : {})
            };
            setResultado(await api.relatorioPorUsuario(filtros));
        } finally {
            setCarregando(false);
        }
    }

    function exportar() {
        exportarCSV('movimentacoes-por-funcionario', [
            { titulo: 'Funcionário', valor: (l) => l.usuario_nome || '—' },
            { titulo: 'Produto', valor: (l) => l.produto_nome },
            { titulo: 'Tipo', valor: (l) => l.tipo },
            { titulo: 'Nº de registros', valor: (l) => l.total_movimentacoes },
            { titulo: 'Quantidade total', valor: (l) => Number(l.quantidade_total).toFixed(2) }
        ], resultado);
    }

    return (
        <div>
            <Link to="/relatorios" style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}>&larr; Relatórios</Link>
            <h1 style={{ marginTop: '0.5rem' }}>Movimentações por funcionário</h1>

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
                    <div className="campo" style={{ margin: 0, minWidth: 200 }}>
                        <label>Funcionário</label>
                        <select value={usuarioId} onChange={(e) => setUsuarioId(e.target.value)}>
                            <option value="">Todos</option>
                            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
                        </select>
                    </div>
                    <button onClick={buscar} disabled={carregando}>
                        {carregando ? 'Buscando...' : 'Buscar'}
                    </button>
                </div>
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
                                <thead><tr><th>Funcionário</th><th>Produto</th><th>Tipo</th><th>Nº de registros</th><th>Quantidade total</th></tr></thead>
                                <tbody>
                                    {resultado.map((linha, i) => (
                                        <tr key={i}>
                                            <td>{linha.usuario_nome || '—'}</td>
                                            <td>{linha.produto_nome}</td>
                                            <td><span className={`badge ${linha.tipo}`}>{linha.tipo}</span></td>
                                            <td className="dado">{linha.total_movimentacoes}</td>
                                            <td className="dado">{Number(linha.quantidade_total).toFixed(2)}</td>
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

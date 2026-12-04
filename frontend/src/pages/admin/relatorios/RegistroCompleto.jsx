import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import { exportarCSV } from '../../../utils/exportCsv';

export function RelatorioRegistroCompleto() {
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
            setResultado(await api.listarMovimentacoes(filtros));
        } finally {
            setCarregando(false);
        }
    }

    function exportar() {
        exportarCSV('registro-completo-movimentacoes', [
            { titulo: 'Data', valor: (m) => new Date(m.criado_em).toLocaleString('pt-BR') },
            { titulo: 'Produto', valor: (m) => m.produto_nome },
            { titulo: 'Tipo', valor: (m) => m.tipo },
            { titulo: 'De', valor: (m) => m.local_origem || '—' },
            { titulo: 'Para', valor: (m) => m.local_destino || '—' },
            { titulo: 'Quantidade', valor: (m) => m.quantidade },
            { titulo: 'Funcionário', valor: (m) => m.usuario_nome || '—' }
        ], resultado);
    }

    return (
        <div>
            <Link to="/relatorios" style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}>&larr; Relatórios</Link>
            <h1 style={{ marginTop: '0.5rem' }}>Registro completo</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Limitado às 1000 movimentações mais recentes do período — se precisar de mais, estreite o filtro de data.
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
                <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.8rem', marginTop: '0.75rem', marginBottom: 0 }}>
                    Recomendado sempre filtrar por período — evita trazer o histórico inteiro de uma vez.
                </p>
            </div>

            {resultado && (
                <div className="painel">
                    {resultado.length === 0 ? (
                        <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhuma movimentação no período selecionado.</p>
                    ) : (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                                <button className="secundario" onClick={exportar}>Exportar CSV</button>
                            </div>
                            <table>
                                <thead>
                                    <tr><th>Data</th><th>Produto</th><th>Tipo</th><th>De</th><th>Para</th><th>Qtd.</th><th>Funcionário</th></tr>
                                </thead>
                                <tbody>
                                    {resultado.map((m) => (
                                        <tr key={m.id}>
                                            <td className="dado">{new Date(m.criado_em).toLocaleString('pt-BR')}</td>
                                            <td>{m.produto_nome}</td>
                                            <td><span className={`badge ${m.tipo}`}>{m.tipo}</span></td>
                                            <td>{m.local_origem || '—'}</td>
                                            <td>{m.local_destino || '—'}</td>
                                            <td className="dado">{m.quantidade}</td>
                                            <td>{m.usuario_nome || '—'}</td>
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

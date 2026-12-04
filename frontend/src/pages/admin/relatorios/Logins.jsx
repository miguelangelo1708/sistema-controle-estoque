import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import { exportarCSV } from '../../../utils/exportCsv';

export function RelatorioLogins() {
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
            setResultado(await api.listarLogins(filtros));
        } finally {
            setCarregando(false);
        }
    }

    function exportar() {
        exportarCSV('historico-login', [
            { titulo: 'Data', valor: (l) => new Date(l.criado_em).toLocaleString('pt-BR') },
            { titulo: 'Funcionário', valor: (l) => l.usuario_nome || '—' },
            { titulo: 'Email tentado', valor: (l) => l.email_tentado },
            { titulo: 'Resultado', valor: (l) => l.sucesso ? 'sucesso' : 'falha' }
        ], resultado);
    }

    return (
        <div>
            <Link to="/relatorios" style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}>&larr; Relatórios</Link>
            <h1 style={{ marginTop: '0.5rem' }}>Histórico de login</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Mostra tentativas de login, com sucesso ou não.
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
            </div>

            {resultado && (
                <div className="painel">
                    {resultado.length === 0 ? (
                        <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum login no período selecionado.</p>
                    ) : (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                                <button className="secundario" onClick={exportar}>Exportar CSV</button>
                            </div>
                            <table>
                                <thead><tr><th>Data</th><th>Funcionário</th><th>Email tentado</th><th>Resultado</th></tr></thead>
                                <tbody>
                                    {resultado.map((l) => (
                                        <tr key={l.id}>
                                            <td className="dado">{new Date(l.criado_em).toLocaleString('pt-BR')}</td>
                                            <td>{l.usuario_nome || '—'}</td>
                                            <td className="dado">{l.email_tentado}</td>
                                            <td>
                                                <span className={`badge ${l.sucesso ? 'entrada' : 'saida'}`}>
                                                    {l.sucesso ? 'sucesso' : 'falha'}
                                                </span>
                                            </td>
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

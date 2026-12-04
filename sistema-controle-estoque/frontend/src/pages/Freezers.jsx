import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function Freezers() {
    const { ehAdministrador } = useAuth();
    const [resumo, setResumo] = useState(null);
    const [linhas, setLinhas] = useState([]);
    const [nome, setNome] = useState('');
    const [linhaId, setLinhaId] = useState('');
    const [capacidade, setCapacidade] = useState('');
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function carregarResumo() {
        setResumo(await api.resumoFreezers());
    }

    useEffect(() => {
        carregarResumo();
        if (ehAdministrador) api.listarLinhas().then(setLinhas);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function aoCadastrarFreezer(evento) {
        evento.preventDefault();
        setErro('');
        setEnviando(true);
        try {
            await api.criarLocal({
                nome,
                linha_id: linhaId || null,
                tipo: 'freezer',
                capacidade: capacidade || null
            });
            setNome(''); setLinhaId(''); setCapacidade('');
            await carregarResumo();
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    async function aoDesativarFreezer(freezer) {
        const confirmado = window.confirm(
            `Desativar "${freezer.nome}"? Ele some da lista de locais pra movimentação, mas o histórico é mantido.`
        );
        if (!confirmado) return;
        try {
            await api.desativarLocal(freezer.id);
            await carregarResumo();
        } catch (err) {
            setErro(err.message);
        }
    }

    return (
        <div>
            <h1>Freezers</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Quantas caixas de cada produto tem em cada freezer da frente de loja agora, e o que dá pra trazer do fundo pra cada um.
            </p>

            {ehAdministrador && (
                <div className="painel" style={{ maxWidth: 480 }}>
                    <h2>Cadastrar freezer</h2>
                    <form onSubmit={aoCadastrarFreezer}>
                        <div className="campo">
                            <label>Nome do freezer</label>
                            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Freezer 1" required />
                        </div>
                        <div className="campo">
                            <label>Linha vinculada (opcional)</label>
                            <select value={linhaId} onChange={(e) => setLinhaId(e.target.value)}>
                                <option value="">Sem linha definida</option>
                                {linhas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                            </select>
                            <p style={{ fontSize: '0.8rem', color: 'var(--cor-texto-suave)', marginTop: '0.3rem' }}>
                                Só produtos dessa linha poderão ser movidos pra esse freezer.
                            </p>
                        </div>
                        <div className="campo">
                            <label>Capacidade (nº de caixas — opcional)</label>
                            <input
                                type="number"
                                step="1"
                                min="1"
                                value={capacidade}
                                onChange={(e) => setCapacidade(e.target.value)}
                                placeholder="Ex: 21"
                            />
                            <p style={{ fontSize: '0.8rem', color: 'var(--cor-texto-suave)', marginTop: '0.3rem' }}>
                                Se definida, o sistema recusa movimentação que passe desse limite.
                            </p>
                        </div>
                        {erro && <div className="erro-mensagem">{erro}</div>}
                        <button type="submit" disabled={enviando}>
                            {enviando ? 'Salvando...' : 'Cadastrar freezer'}
                        </button>
                    </form>
                </div>
            )}

            {!resumo ? (
                <p style={{ color: 'var(--cor-texto-suave)' }}>Carregando...</p>
            ) : resumo.length === 0 ? (
                <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum freezer cadastrado ainda.</p>
            ) : (
                resumo.map((freezer) => {
                    const cheio = freezer.capacidade && freezer.total_caixas >= freezer.capacidade;
                    return (
                        <div key={freezer.id} className="painel">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h2 style={{ marginBottom: '0.2rem' }}>{freezer.nome}</h2>
                                    <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem', marginTop: 0 }}>
                                        {freezer.linha_nome ? `Linha: ${freezer.linha_nome}` : 'Sem linha definida'}
                                        {freezer.capacidade && (
                                            <span style={{ color: cheio ? 'var(--cor-alerta)' : 'var(--cor-texto-suave)' }}>
                                                {' · '}Ocupação: <span className="dado">{freezer.total_caixas} / {freezer.capacidade}</span> caixas
                                            </span>
                                        )}
                                    </p>
                                </div>
                                {ehAdministrador && (
                                    <button className="secundario" onClick={() => aoDesativarFreezer(freezer)}>Desativar</button>
                                )}
                            </div>

                            <h3 style={{ marginTop: '1rem', marginBottom: '0.4rem' }}>Dentro do freezer agora</h3>
                            {freezer.produtos.length === 0 ? (
                                <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum produto registrado nesse freezer no momento.</p>
                            ) : (
                                <table>
                                    <thead><tr><th>Produto</th><th>Quantidade</th></tr></thead>
                                    <tbody>
                                        {freezer.produtos.map((p) => (
                                            <tr key={p.produto_nome}>
                                                <td>{p.produto_nome}</td>
                                                <td className="dado">{p.saldo} {p.unidade_medida}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                            {freezer.linha_nome && (
                                <>
                                    <h3 style={{ marginTop: '1rem', marginBottom: '0.4rem' }}>
                                        Disponível no fundo pra trazer
                                        {freezer.disponivel_fundo.length > 0 && (
                                            <span style={{ color: 'var(--cor-texto-suave)', fontWeight: 400, fontSize: '0.85rem' }}>
                                                {' '}(Estoque 1 a 5 — total: <span className="dado">{freezer.disponivel_fundo_total}</span>)
                                            </span>
                                        )}
                                    </h3>
                                    {freezer.disponivel_fundo.length === 0 ? (
                                        <p style={{ color: 'var(--cor-texto-suave)' }}>Nada dessa linha disponível nos estoques do fundo agora.</p>
                                    ) : (
                                        <table>
                                            <thead><tr><th>Produto</th><th>Estoque</th><th>Quantidade</th></tr></thead>
                                            <tbody>
                                                {freezer.disponivel_fundo.map((p, i) => (
                                                    <tr key={i}>
                                                        <td>{p.produto_nome}</td>
                                                        <td>{p.local_nome}</td>
                                                        <td className="dado">{p.saldo} {p.unidade_medida}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </>
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

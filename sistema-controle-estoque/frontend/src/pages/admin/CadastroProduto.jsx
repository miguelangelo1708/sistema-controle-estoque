import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export function CadastroProduto() {
    const [codigoInterno, setCodigoInterno] = useState('');
    const [nome, setNome] = useState('');
    const [unidadeMedida, setUnidadeMedida] = useState('kg');
    const [categoria, setCategoria] = useState('');
    const [estoqueMinimo, setEstoqueMinimo] = useState('');
    const [linhaId, setLinhaId] = useState('');
    const [linhas, setLinhas] = useState([]);
    const [erro, setErro] = useState('');
    const [sucesso, setSucesso] = useState('');
    const [enviando, setEnviando] = useState(false);

    const [desativados, setDesativados] = useState(null);
    const [carregandoDesativados, setCarregandoDesativados] = useState(false);

    useEffect(() => { api.listarLinhas().then(setLinhas); }, []);

    async function carregarDesativados() {
        setCarregandoDesativados(true);
        try {
            setDesativados(await api.listarProdutosDesativados());
        } finally {
            setCarregandoDesativados(false);
        }
    }

    async function aoEnviar(evento) {
        evento.preventDefault();
        setErro('');
        setSucesso('');
        setEnviando(true);

        try {
            const resultado = await api.criarProduto({
                codigo_interno: codigoInterno,
                nome,
                unidade_medida: unidadeMedida,
                categoria: categoria || null,
                estoque_minimo: estoqueMinimo || 0,
                linha_id: linhaId || null
            });
            setSucesso(`Produto "${resultado.nome}" cadastrado com o código ${resultado.codigo_interno}.`);
            setCodigoInterno('');
            setNome('');
            setCategoria('');
            setEstoqueMinimo('');
            setLinhaId('');
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div>
            <h1>Cadastrar produto</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Depois de cadastrar, gere e imprima a tag correspondente para colar/prender na caixa.
            </p>

            <div className="painel" style={{ maxWidth: 480 }}>
                <form onSubmit={aoEnviar}>
                    <div className="campo">
                        <label>Código interno</label>
                        <input
                            value={codigoInterno}
                            onChange={(e) => setCodigoInterno(e.target.value)}
                            placeholder="Ex: PROD-0032"
                            required
                        />
                    </div>

                    <div className="campo">
                        <label>Nome do produto</label>
                        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
                    </div>

                    <div className="campo">
                        <label>Linha do produto</label>
                        <select value={linhaId} onChange={(e) => setLinhaId(e.target.value)}>
                            <option value="">Sem linha definida</option>
                            {linhas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                        </select>
                        {linhas.length === 0 && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--cor-texto-suave)', marginTop: '0.3rem' }}>
                                Nenhuma linha cadastrada ainda — <Link to="/linhas-produto">cadastre uma primeiro</Link>.
                            </p>
                        )}
                    </div>

                    <div className="campo">
                        <label>Unidade de medida</label>
                        <select value={unidadeMedida} onChange={(e) => setUnidadeMedida(e.target.value)}>
                            <option value="kg">kg</option>
                            <option value="unidade">unidade</option>
                            <option value="caixa">caixa</option>
                            <option value="litro">litro</option>
                        </select>
                    </div>

                    <div className="campo">
                        <label>Categoria (opcional)</label>
                        <input value={categoria} onChange={(e) => setCategoria(e.target.value)} />
                    </div>

                    <div className="campo">
                        <label>Estoque mínimo (opcional — avisa quando o saldo total cair abaixo disso)</label>
                        <input
                            type="number"
                            step="0.001"
                            min="0"
                            value={estoqueMinimo}
                            onChange={(e) => setEstoqueMinimo(e.target.value)}
                        />
                    </div>

                    {erro && <div className="erro-mensagem">{erro}</div>}
                    {sucesso && <div style={{ color: 'var(--cor-sucesso)', fontSize: '0.88rem', marginTop: '0.5rem' }}>{sucesso}</div>}

                    <button type="submit" disabled={enviando}>
                        {enviando ? 'Salvando...' : 'Cadastrar produto'}
                    </button>
                </form>
            </div>

            <div className="painel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0 }}>Produtos desativados</h2>
                    {!desativados && (
                        <button className="secundario" onClick={carregarDesativados} disabled={carregandoDesativados}>
                            {carregandoDesativados ? 'Carregando...' : 'Carregar'}
                        </button>
                    )}
                </div>
                <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem', marginTop: '0.4rem', marginBottom: 0 }}>
                    Não aparecem na busca normal. Entre num deles pra reativar ou, se nunca teve movimentação, excluir de vez.
                </p>

                {desativados && desativados.length === 0 && (
                    <p style={{ color: 'var(--cor-texto-suave)', marginTop: '0.75rem' }}>Nenhum produto desativado no momento.</p>
                )}

                {desativados && desativados.length > 0 && (
                    <table style={{ marginTop: '0.75rem' }}>
                        <thead><tr><th>Nome</th><th>Código</th><th></th></tr></thead>
                        <tbody>
                            {desativados.map((p) => (
                                <tr key={p.id}>
                                    <td>{p.nome}</td>
                                    <td className="dado">{p.codigo_interno}</td>
                                    <td><Link to={`/produtos/${p.id}`}>Ver produto</Link></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

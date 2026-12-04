import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function ProdutoDetalhe() {
    const { id } = useParams();
    const { ehAdministrador } = useAuth();
    const navegar = useNavigate();

    const [produto, setProduto] = useState(null);
    const [erro, setErro] = useState('');

    const [locais, setLocais] = useState([]); // vem do banco — Loja, Estoques e Freezers cadastrados
    const [tipo, setTipo] = useState('entrada');
    const [origem, setOrigem] = useState('');
    const [destino, setDestino] = useState('');
    const [quantidade, setQuantidade] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [mensagemSucesso, setMensagemSucesso] = useState('');

    // Edição de cadastro (nome/descrição/categoria/unidade/estoque mínimo)
    const [editando, setEditando] = useState(false);
    const [nomeEdit, setNomeEdit] = useState('');
    const [descricaoEdit, setDescricaoEdit] = useState('');
    const [categoriaEdit, setCategoriaEdit] = useState('');
    const [unidadeEdit, setUnidadeEdit] = useState('');
    const [estoqueMinimoEdit, setEstoqueMinimoEdit] = useState('');
    const [linhaIdEdit, setLinhaIdEdit] = useState('');
    const [linhas, setLinhas] = useState([]);
    const [salvandoEdicao, setSalvandoEdicao] = useState(false);

    // Histórico e auditoria são carregados sob demanda (não no mount),
    // pra não disparar consultas pesadas toda vez que a página abre.
    const [historico, setHistorico] = useState(null);
    const [carregandoHistorico, setCarregandoHistorico] = useState(false);
    const [auditoria, setAuditoria] = useState(null);
    const [carregandoAuditoria, setCarregandoAuditoria] = useState(false);

    function aoTrocarTipo(novoTipo) {
        setTipo(novoTipo);
        setOrigem('');
        setDestino('');
    }

    async function carregarProduto() {
        const dadosProduto = await api.detalheProduto(id);
        setProduto(dadosProduto);
        setNomeEdit(dadosProduto.nome);
        setDescricaoEdit(dadosProduto.descricao || '');
        setCategoriaEdit(dadosProduto.categoria || '');
        setUnidadeEdit(dadosProduto.unidade_medida);
        setEstoqueMinimoEdit(dadosProduto.estoque_minimo || '');
        setLinhaIdEdit(dadosProduto.linha_id || '');
        if (linhas.length === 0) setLinhas(await api.listarLinhas());
        if (locais.length === 0) setLocais(await api.listarLocais());
    }

    useEffect(() => {
        carregarProduto();
        setHistorico(null);
        setAuditoria(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    async function carregarHistorico() {
        setCarregandoHistorico(true);
        try {
            setHistorico(await api.historicoProduto(id));
        } finally {
            setCarregandoHistorico(false);
        }
    }

    async function carregarAuditoria() {
        setCarregandoAuditoria(true);
        try {
            setAuditoria(await api.auditoriaProduto(id));
        } finally {
            setCarregandoAuditoria(false);
        }
    }

    async function aoRegistrarMovimentacao(evento) {
        evento.preventDefault();
        setErro('');
        setMensagemSucesso('');

        const qtdNumero = Number(quantidade);
        const nomeLocalOrigem = locais.find((l) => String(l.id) === String(origem))?.nome;
        const nomeLocalDestino = locais.find((l) => String(l.id) === String(destino))?.nome;

        // Aviso se a quantidade fugir muito do padrão histórico desse
        // produto — pega justamente o tipo de erro que acontece ao
        // passar a anotação em papel pro sistema (ex: digitar 100 em
        // vez de 10).
        if (tipo === 'entrada') {
            try {
                const { media, total } = await api.mediaEntradaProduto(id);
                if (total >= 2 && media > 0 && (qtdNumero > media * 2.5 || qtdNumero < media * 0.4)) {
                    const confirmarMesmoAssim = window.confirm(
                        `Essa quantidade (${qtdNumero} ${produto.unidade_medida}) está bem diferente do que costuma chegar desse produto ` +
                        `(média das entradas anteriores: ${Number(media).toFixed(1)} ${produto.unidade_medida}).\n\n` +
                        `Confira a anotação em papel antes de confirmar. Registrar mesmo assim?`
                    );
                    if (!confirmarMesmoAssim) return;
                }
            } catch {
                // Se a checagem de média falhar por qualquer motivo, não
                // trava o registro — é só uma camada extra de segurança.
            }
        }

        // Recap final antes de gravar — pega erro de local/tipo errado
        // antes de ir pro banco.
        const resumo =
            tipo === 'entrada' ? `Registrar ENTRADA de ${qtdNumero} ${produto.unidade_medida} em ${nomeLocalDestino}?` :
            tipo === 'saida' ? `Registrar SAÍDA de ${qtdNumero} ${produto.unidade_medida} de ${nomeLocalOrigem}?` :
            `Registrar TRANSFERÊNCIA de ${qtdNumero} ${produto.unidade_medida}: ${nomeLocalOrigem} → ${nomeLocalDestino}?`;

        if (!window.confirm(resumo)) return;

        setEnviando(true);
        try {
            await api.registrarMovimentacao({
                tipo,
                produto_id: Number(id),
                local_origem_id: (tipo === 'saida' || tipo === 'transferencia') ? origem : null,
                local_destino_id: (tipo === 'entrada' || tipo === 'transferencia') ? destino : null,
                quantidade: qtdNumero
            });
            setMensagemSucesso('Movimentação registrada com sucesso.');
            setQuantidade('');
            await carregarProduto();
            if (historico) await carregarHistorico(); // só atualiza se já estava aberto
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    async function aoSalvarEdicao(evento) {
        evento.preventDefault();
        setErro('');
        setSalvandoEdicao(true);
        try {
            await api.editarProduto(id, {
                nome: nomeEdit,
                descricao: descricaoEdit,
                categoria: categoriaEdit,
                unidade_medida: unidadeEdit,
                estoque_minimo: estoqueMinimoEdit || 0,
                linha_id: linhaIdEdit || null
            });
            setEditando(false);
            await carregarProduto();
            if (auditoria) await carregarAuditoria(); // só atualiza se já estava aberto
        } catch (err) {
            setErro(err.message);
        } finally {
            setSalvandoEdicao(false);
        }
    }

    async function aoDesativar() {
        const confirmado = window.confirm(
            `Desativar "${produto.nome}"? Ele deixará de aparecer nas buscas, mas o histórico é mantido.`
        );
        if (!confirmado) return;

        try {
            await api.desativarProduto(id);
            navegar('/');
        } catch (err) {
            setErro(err.message);
        }
    }

    async function aoReativar() {
        try {
            await api.reativarProduto(id);
            await carregarProduto();
        } catch (err) {
            setErro(err.message);
        }
    }

    async function aoExcluir() {
        const confirmado = window.confirm(
            `Excluir "${produto.nome}" DE VERDADE (não é desativar)? Isso só funciona se ele nunca teve movimentação registrada. Não tem como desfazer.`
        );
        if (!confirmado) return;

        try {
            await api.excluirProduto(id);
            navegar('/');
        } catch (err) {
            setErro(err.message);
        }
    }

    if (!produto) return <p>Carregando...</p>;

    return (
        <div>
            <Link to="/" style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}>&larr; Voltar à busca</Link>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ marginTop: '0.5rem' }}>{produto.nome}</h1>
                    <p className="dado" style={{ color: 'var(--cor-texto-suave)' }}>
                        {produto.codigo_interno}
                        {produto.linha_nome && <span> · {produto.linha_nome}</span>}
                    </p>
                    {produto.descricao && (
                        <p style={{ color: 'var(--cor-texto-suave)', maxWidth: 480 }}>{produto.descricao}</p>
                    )}
                </div>
                {ehAdministrador && (
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                        <button className="secundario" onClick={() => setEditando(!editando)}>
                            {editando ? 'Cancelar edição' : 'Editar cadastro'}
                        </button>
                        {produto.ativo ? (
                            <button className="secundario" onClick={aoDesativar}>
                                Desativar produto
                            </button>
                        ) : (
                            <button className="secundario" onClick={aoReativar}>
                                Reativar produto
                            </button>
                        )}
                        <button className="secundario" onClick={aoExcluir} style={{ borderColor: 'var(--cor-erro)', color: 'var(--cor-erro)' }}>
                            Excluir de verdade
                        </button>
                    </div>
                )}
            </div>

            {ehAdministrador && editando && (
                <div className="painel">
                    <h2>Editar cadastro</h2>
                    <form onSubmit={aoSalvarEdicao}>
                        <div className="campo">
                            <label>Nome</label>
                            <input value={nomeEdit} onChange={(e) => setNomeEdit(e.target.value)} required />
                        </div>
                        <div className="campo">
                            <label>Linha do produto</label>
                            <select value={linhaIdEdit} onChange={(e) => setLinhaIdEdit(e.target.value)}>
                                <option value="">Sem linha definida</option>
                                {linhas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                            </select>
                        </div>
                        <div className="campo">
                            <label>Descrição</label>
                            <input value={descricaoEdit} onChange={(e) => setDescricaoEdit(e.target.value)} />
                        </div>
                        <div className="campo">
                            <label>Categoria</label>
                            <input value={categoriaEdit} onChange={(e) => setCategoriaEdit(e.target.value)} />
                        </div>
                        <div className="campo">
                            <label>Unidade de medida</label>
                            <select value={unidadeEdit} onChange={(e) => setUnidadeEdit(e.target.value)}>
                                <option value="kg">kg</option>
                                <option value="unidade">unidade</option>
                                <option value="caixa">caixa</option>
                                <option value="litro">litro</option>
                            </select>
                        </div>
                        <div className="campo">
                            <label>Estoque mínimo (avisa quando o saldo total cair abaixo disso — 0 desativa o aviso)</label>
                            <input
                                type="number"
                                step="0.001"
                                min="0"
                                value={estoqueMinimoEdit}
                                onChange={(e) => setEstoqueMinimoEdit(e.target.value)}
                            />
                        </div>
                        {erro && <div className="erro-mensagem">{erro}</div>}
                        <button type="submit" disabled={salvandoEdicao}>
                            {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
                        </button>
                    </form>
                </div>
            )}

            <div className="painel">
                <h2>Saldo atual</h2>
                {(() => {
                    const saldoTotal = produto.saldos.reduce((soma, s) => soma + Number(s.saldo), 0);
                    const estoqueBaixo = produto.estoque_minimo > 0 && saldoTotal < produto.estoque_minimo;
                    return estoqueBaixo ? (
                        <p style={{ color: 'var(--cor-alerta)', fontSize: '0.88rem', marginTop: 0 }}>
                            ⚠ Estoque total ({saldoTotal} {produto.unidade_medida}) abaixo do mínimo configurado ({produto.estoque_minimo} {produto.unidade_medida}).
                        </p>
                    ) : null;
                })()}
                {produto.saldos.length === 0 ? (
                    <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum saldo registrado ainda.</p>
                ) : (
                    <table>
                        <thead><tr><th>Local</th><th>Quantidade</th></tr></thead>
                        <tbody>
                            {produto.saldos.map((s) => (
                                <tr key={s.local_nome}>
                                    <td>{s.local_nome}</td>
                                    <td className="dado">{s.saldo} {produto.unidade_medida}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className="painel">
                <h2>Registrar movimentação</h2>
                <form onSubmit={aoRegistrarMovimentacao}>
                    <div className="campo">
                        <label>Tipo</label>
                        <select value={tipo} onChange={(e) => aoTrocarTipo(e.target.value)}>
                            <option value="entrada">Entrada (chegada de fornecedor)</option>
                            <option value="transferencia">Transferência entre locais</option>
                            <option value="saida">Saída (venda/consumo)</option>
                        </select>
                    </div>

                    {(tipo === 'transferencia' || tipo === 'saida') && (
                        <div className="campo">
                            <label>De onde sai</label>
                            <select value={origem} onChange={(e) => setOrigem(e.target.value)} required>
                                <option value="">Selecione...</option>
                                {locais.map((l) => (
                                    <option key={l.id} value={l.id}>{l.nome}{l.linha_nome ? ` (${l.linha_nome})` : ''}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {(tipo === 'transferencia' || tipo === 'entrada') && (
                        <div className="campo">
                            <label>Para onde vai</label>
                            <select value={destino} onChange={(e) => setDestino(e.target.value)} required>
                                <option value="">Selecione...</option>
                                {locais
                                    // Um freezer com linha definida só aparece como opção se
                                    // for a mesma linha do produto — evita escolher errado
                                    // antes mesmo de tentar salvar (o backend também recusa,
                                    // mas aqui já nem deixa selecionar).
                                    .filter((l) => l.tipo !== 'freezer' || !l.linha_id || String(l.linha_id) === String(produto.linha_id))
                                    .map((l) => (
                                        <option key={l.id} value={l.id}>{l.nome}{l.linha_nome ? ` (${l.linha_nome})` : ''}</option>
                                    ))}
                            </select>
                            {produto.linha_nome && locais.some((l) => l.tipo === 'freezer' && l.linha_id && String(l.linha_id) !== String(produto.linha_id)) && (
                                <p style={{ fontSize: '0.8rem', color: 'var(--cor-texto-suave)', marginTop: '0.3rem' }}>
                                    Freezers de outras linhas não aparecem aqui — esse produto é da linha {produto.linha_nome}.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="campo">
                        <label>Quantidade ({produto.unidade_medida})</label>
                        <input
                            type="number"
                            step="0.001"
                            min="0.001"
                            value={quantidade}
                            onChange={(e) => setQuantidade(e.target.value)}
                            required
                        />
                    </div>

                    {erro && <div className="erro-mensagem">{erro}</div>}
                    {mensagemSucesso && <div style={{ color: 'var(--cor-sucesso)', fontSize: '0.88rem', marginTop: '0.5rem' }}>{mensagemSucesso}</div>}

                    <button type="submit" disabled={enviando}>
                        {enviando ? 'Registrando...' : 'Registrar'}
                    </button>
                </form>
            </div>

            {ehAdministrador && (
                <div className="painel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h2 style={{ margin: 0 }}>Histórico de movimentações</h2>
                        {!historico && (
                            <button className="secundario" onClick={carregarHistorico} disabled={carregandoHistorico}>
                                {carregandoHistorico ? 'Carregando...' : 'Carregar histórico'}
                            </button>
                        )}
                    </div>

                    {historico && historico.length === 0 && (
                        <p style={{ color: 'var(--cor-texto-suave)', marginTop: '0.75rem' }}>Nenhuma movimentação registrada ainda.</p>
                    )}

                    {historico && historico.length > 0 && (
                        <table style={{ marginTop: '0.75rem' }}>
                            <thead>
                                <tr><th>Data</th><th>Tipo</th><th>De</th><th>Para</th><th>Qtd.</th><th>Usuário</th></tr>
                            </thead>
                            <tbody>
                                {historico.map((m) => (
                                    <tr key={m.id}>
                                        <td className="dado">{new Date(m.criado_em).toLocaleString('pt-BR')}</td>
                                        <td><span className={`badge ${m.tipo}`}>{m.tipo}</span></td>
                                        <td>{m.local_origem || '—'}</td>
                                        <td>{m.local_destino || '—'}</td>
                                        <td className="dado">{m.quantidade}</td>
                                        <td>{m.usuario_nome || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {ehAdministrador && (
                <div className="painel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h2 style={{ margin: 0 }}>Alterações de cadastro</h2>
                        {!auditoria && (
                            <button className="secundario" onClick={carregarAuditoria} disabled={carregandoAuditoria}>
                                {carregandoAuditoria ? 'Carregando...' : 'Carregar alterações'}
                            </button>
                        )}
                    </div>
                    <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem', marginTop: '0.4rem', marginBottom: 0 }}>
                        Quando o produto foi cadastrado e o que mudou desde então (nome, descrição, categoria) — não confundir com o histórico de estoque acima.
                    </p>

                    {auditoria && auditoria.length === 0 && (
                        <p style={{ color: 'var(--cor-texto-suave)', marginTop: '0.75rem' }}>Nenhuma alteração registrada.</p>
                    )}

                    {auditoria && auditoria.length > 0 && (
                        <table style={{ marginTop: '0.75rem' }}>
                            <thead>
                                <tr><th>Data</th><th>Ação</th><th>Campo</th><th>De</th><th>Para</th><th>Usuário</th></tr>
                            </thead>
                            <tbody>
                                {auditoria.map((a) => (
                                    <tr key={a.id}>
                                        <td className="dado">{new Date(a.criado_em).toLocaleString('pt-BR')}</td>
                                        <td>{a.acao}</td>
                                        <td>{a.campo_alterado || '—'}</td>
                                        <td>{a.valor_anterior || '—'}</td>
                                        <td>{a.valor_novo || '—'}</td>
                                        <td>{a.usuario_nome || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
}

import { useEffect, useState } from 'react';
import { api } from '../../api/client';

export function LinhasProduto() {
    const [linhas, setLinhas] = useState([]);
    const [nome, setNome] = useState('');
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function carregar() {
        setLinhas(await api.listarTodasLinhas());
    }

    useEffect(() => { carregar(); }, []);

    async function aoEnviar(evento) {
        evento.preventDefault();
        setErro('');
        setEnviando(true);
        try {
            await api.criarLinha(nome);
            setNome('');
            await carregar();
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    async function aoDesativar(linha) {
        const confirmado = window.confirm(
            `Desativar a linha "${linha.nome}"? Ela some do dropdown de cadastro de produtos, mas os produtos que já usam ela continuam normalmente.`
        );
        if (!confirmado) return;
        try {
            await api.desativarLinha(linha.id);
            await carregar();
        } catch (err) {
            setErro(err.message);
        }
    }

    async function aoExcluir(linha) {
        const confirmado = window.confirm(
            `Excluir a linha "${linha.nome}" DE VERDADE (não é desativar)? Isso só funciona se nenhum produto ou freezer estiver usando ela. Não tem como desfazer.`
        );
        if (!confirmado) return;
        try {
            await api.excluirLinha(linha.id);
            await carregar();
        } catch (err) {
            setErro(err.message);
        }
    }

    return (
        <div>
            <h1>Linhas de produto</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Essa é a lista que aparece pra escolher ao cadastrar ou editar um produto — sempre por seleção, nunca digitando, pra não criar linhas duplicadas por acento ou erro de digitação.
            </p>

            <div className="painel" style={{ maxWidth: 420 }}>
                <h2>Nova linha</h2>
                <form onSubmit={aoEnviar}>
                    <div className="campo">
                        <label>Nome da linha</label>
                        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Picolé, Sorvete, Salgados..." required />
                    </div>
                    {erro && <div className="erro-mensagem">{erro}</div>}
                    <button type="submit" disabled={enviando}>
                        {enviando ? 'Salvando...' : 'Cadastrar linha'}
                    </button>
                </form>
            </div>

            <div className="painel">
                <h2>Linhas cadastradas</h2>
                {linhas.length === 0 ? (
                    <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhuma linha cadastrada ainda.</p>
                ) : (
                    <table>
                        <thead><tr><th>Nome</th><th>Status</th><th></th></tr></thead>
                        <tbody>
                            {linhas.map((l) => (
                                <tr key={l.id}>
                                    <td>{l.nome}</td>
                                    <td>{l.ativo ? 'Ativa' : 'Desativada'}</td>
                                    <td style={{ display: 'flex', gap: '0.4rem' }}>
                                        {l.ativo && (
                                            <button className="secundario" onClick={() => aoDesativar(l)}>Desativar</button>
                                        )}
                                        <button className="secundario" onClick={() => aoExcluir(l)} style={{ borderColor: 'var(--cor-erro)', color: 'var(--cor-erro)' }}>Excluir</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

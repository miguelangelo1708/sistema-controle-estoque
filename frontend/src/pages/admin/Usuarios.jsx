import { useEffect, useState } from 'react';
import { api } from '../../api/client';

export function Usuarios() {
    const [usuarios, setUsuarios] = useState([]);
    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [perfil, setPerfil] = useState('operador');
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function carregar() {
        const dados = await api.listarUsuarios();
        setUsuarios(dados);
    }

    useEffect(() => { carregar(); }, []);

    async function aoEnviar(evento) {
        evento.preventDefault();
        setErro('');
        setEnviando(true);
        try {
            await api.criarUsuario({ nome, email, senha, perfil });
            setNome(''); setEmail(''); setSenha(''); setPerfil('operador');
            await carregar();
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    async function alternarStatus(usuario) {
        const acao = usuario.ativo ? 'desligar' : 'reativar';
        const confirmado = window.confirm(
            usuario.ativo
                ? `Desligar "${usuario.nome}"? Ele não vai mais conseguir entrar no sistema, mas todo o histórico de movimentações que ele já registrou continua visível normalmente.`
                : `Reativar "${usuario.nome}"? Ele volta a poder fazer login.`
        );
        if (!confirmado) return;

        try {
            if (usuario.ativo) {
                await api.desativarUsuario(usuario.id);
            } else {
                await api.ativarUsuario(usuario.id);
            }
            await carregar();
        } catch (err) {
            setErro(err.message);
        }
    }

    return (
        <div>
            <h1>Funcionários</h1>

            <div className="painel" style={{ maxWidth: 480 }}>
                <h2>Novo funcionário</h2>
                <form onSubmit={aoEnviar}>
                    <div className="campo">
                        <label>Nome</label>
                        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
                    </div>
                    <div className="campo">
                        <label>Email</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="campo">
                        <label>Senha provisória</label>
                        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
                    </div>
                    <div className="campo">
                        <label>Perfil</label>
                        <select value={perfil} onChange={(e) => setPerfil(e.target.value)}>
                            <option value="operador">Operador</option>
                            <option value="admin">Administrador</option>
                        </select>
                    </div>

                    {erro && <div className="erro-mensagem">{erro}</div>}

                    <button type="submit" disabled={enviando}>
                        {enviando ? 'Salvando...' : 'Criar funcionário'}
                    </button>
                </form>
            </div>

            <div className="painel">
                <h2>Funcionários cadastrados</h2>
                <table>
                    <thead><tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                        {usuarios.map((u) => (
                            <tr key={u.id}>
                                <td>{u.nome}</td>
                                <td>{u.email}</td>
                                <td>{u.perfil}</td>
                                <td>{u.ativo ? 'Ativo' : 'Desligado'}</td>
                                <td>
                                    <button className="secundario" onClick={() => alternarStatus(u)}>
                                        {u.ativo ? 'Desligar' : 'Reativar'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem', marginTop: '0.75rem', marginBottom: 0 }}>
                    Desligar um funcionário bloqueia o login dele, mas preserva todas as movimentações que ele já registrou no histórico.
                </p>
            </div>
        </div>
    );
}

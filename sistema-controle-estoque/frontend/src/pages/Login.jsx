import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Login() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [erro, setErro] = useState('');
    const [carregando, setCarregando] = useState(false);
    const { entrar } = useAuth();
    const navegar = useNavigate();

    async function aoEnviar(evento) {
        evento.preventDefault();
        setErro('');
        setCarregando(true);
        try {
            await entrar(email, senha);
            navegar('/');
        } catch (err) {
            setErro(err.message);
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className="tela-login">
            <form className="painel" onSubmit={aoEnviar}>
                <h1>Controle de Estoque</h1>
                <p style={{ color: 'var(--cor-texto-suave)', marginTop: 0, fontSize: '0.9rem' }}>
                    Entre com seu email e senha.
                </p>

                <div className="campo">
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoFocus
                    />
                </div>

                <div className="campo">
                    <label htmlFor="senha">Senha</label>
                    <input
                        id="senha"
                        type="password"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                    />
                </div>

                {erro && <div className="erro-mensagem">{erro}</div>}

                <button type="submit" style={{ width: '100%' }} disabled={carregando}>
                    {carregando ? 'Entrando...' : 'Entrar'}
                </button>
            </form>
        </div>
    );
}

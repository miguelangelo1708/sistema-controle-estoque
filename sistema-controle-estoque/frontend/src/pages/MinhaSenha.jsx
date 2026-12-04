import { useState } from 'react';
import { api } from '../api/client';

export function MinhaSenha() {
    const [senhaAtual, setSenhaAtual] = useState('');
    const [senhaNova, setSenhaNova] = useState('');
    const [confirmacao, setConfirmacao] = useState('');
    const [erro, setErro] = useState('');
    const [sucesso, setSucesso] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function aoEnviar(evento) {
        evento.preventDefault();
        setErro('');
        setSucesso('');

        if (senhaNova !== confirmacao) {
            setErro('A confirmação não é igual à nova senha.');
            return;
        }

        setEnviando(true);
        try {
            await api.trocarSenha(senhaAtual, senhaNova);
            setSucesso('Senha alterada com sucesso.');
            setSenhaAtual(''); setSenhaNova(''); setConfirmacao('');
        } catch (err) {
            setErro(err.message);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div>
            <h1>Minha senha</h1>
            <div className="painel" style={{ maxWidth: 420 }}>
                <form onSubmit={aoEnviar}>
                    <div className="campo">
                        <label>Senha atual</label>
                        <input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} required />
                    </div>
                    <div className="campo">
                        <label>Nova senha (mínimo 8 caracteres)</label>
                        <input type="password" value={senhaNova} onChange={(e) => setSenhaNova(e.target.value)} minLength={8} required />
                    </div>
                    <div className="campo">
                        <label>Confirmar nova senha</label>
                        <input type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required />
                    </div>

                    {erro && <div className="erro-mensagem">{erro}</div>}
                    {sucesso && <div style={{ color: 'var(--cor-sucesso)', fontSize: '0.88rem', marginTop: '0.5rem' }}>{sucesso}</div>}

                    <button type="submit" disabled={enviando}>
                        {enviando ? 'Salvando...' : 'Trocar senha'}
                    </button>
                </form>
            </div>
        </div>
    );
}

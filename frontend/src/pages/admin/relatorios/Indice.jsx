import { Link } from 'react-router-dom';

const SECOES = [
    {
        caminho: '/relatorios/entrada-saida',
        titulo: 'Entrada x saída por produto',
        descricao: 'Giro de cada produto — o que mais entrou e mais saiu, pra decidir o que continuar comprando.'
    },
    {
        caminho: '/relatorios/por-funcionario',
        titulo: 'Movimentações por funcionário',
        descricao: 'Quanto de cada produto cada funcionário registrou, agrupado por tipo de movimentação.'
    },
    {
        caminho: '/relatorios/registro-completo',
        titulo: 'Registro completo',
        descricao: 'Todas as movimentações, uma por linha — data, produto, tipo, local e responsável.'
    },
    {
        caminho: '/relatorios/logins',
        titulo: 'Histórico de login',
        descricao: 'Quando cada funcionário entrou no sistema, e tentativas que falharam.'
    }
];

export function RelatoriosIndice() {
    return (
        <div>
            <h1>Relatórios</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Escolha uma seção. Cada uma só consulta o banco quando você aplicar um filtro.
            </p>

            <div style={{ display: 'grid', gap: '0.75rem', maxWidth: 640 }}>
                {SECOES.map((secao) => (
                    <Link
                        key={secao.caminho}
                        to={secao.caminho}
                        className="painel"
                        style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}
                    >
                        <h2 style={{ marginBottom: '0.3rem' }}>{secao.titulo}</h2>
                        <p style={{ margin: 0, color: 'var(--cor-texto-suave)', fontSize: '0.9rem' }}>
                            {secao.descricao}
                        </p>
                    </Link>
                ))}
            </div>
        </div>
    );
}

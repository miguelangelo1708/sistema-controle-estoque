import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

const ATRASO_BUSCA_MS = 350; // espera parar de digitar antes de consultar o servidor

export function Busca() {
    const [termo, setTermo] = useState('');
    const [resultados, setResultados] = useState(null);
    const [buscando, setBuscando] = useState(false);
    const navegar = useNavigate();

    const timeoutRef = useRef(null);
    const ultimaConsultaRef = useRef(0); // evita que uma resposta antiga sobrescreva uma mais nova

    async function executarBusca(valor) {
        const idConsulta = ++ultimaConsultaRef.current;
        setBuscando(true);
        try {
            const dados = await api.buscarProdutos(valor);
            // Só aplica o resultado se nenhuma busca mais recente foi disparada
            // enquanto esta estava em andamento (evita resultado desatualizado).
            if (idConsulta === ultimaConsultaRef.current) {
                setResultados(dados);
            }
        } finally {
            if (idConsulta === ultimaConsultaRef.current) setBuscando(false);
        }
    }

    function aoDigitar(valor) {
        setTermo(valor);
        clearTimeout(timeoutRef.current);

        if (valor.trim().length < 2) {
            setResultados(null);
            return;
        }

        // Só dispara a consulta depois que o usuário parar de digitar por
        // um instante — evita uma requisição ao servidor a cada letra.
        timeoutRef.current = setTimeout(() => executarBusca(valor), ATRASO_BUSCA_MS);
    }

    function verTodos() {
        setTermo('');
        clearTimeout(timeoutRef.current);
        executarBusca('');
    }

    useEffect(() => () => clearTimeout(timeoutRef.current), []);

    return (
        <div>
            <h1>Buscar produto</h1>
            <p style={{ color: 'var(--cor-texto-suave)' }}>
                Digite o nome ou código do produto para ver onde está e quanto tem.
            </p>

            <div className="campo" style={{ maxWidth: 420 }}>
                <input
                    type="text"
                    placeholder="Ex: peito de frango, PROD-0032..."
                    value={termo}
                    onChange={(e) => aoDigitar(e.target.value)}
                    autoFocus
                />
            </div>

            <button className="secundario" onClick={verTodos} style={{ marginBottom: '1.25rem' }}>
                Ver todos os produtos cadastrados
            </button>

            {buscando && <p style={{ color: 'var(--cor-texto-suave)' }}>Buscando...</p>}

            {resultados && resultados.length === 0 && (
                <p style={{ color: 'var(--cor-texto-suave)' }}>Nenhum produto encontrado.</p>
            )}

            {resultados && resultados.length > 0 && (
                <div className="painel" style={{ padding: 0, maxWidth: 560 }}>
                    {resultados[0].aproximado && (
                        <p style={{ padding: '0.6rem 0.75rem', margin: 0, fontSize: '0.82rem', color: 'var(--cor-alerta)', borderBottom: '1px solid var(--cor-borda)' }}>
                            Nenhum resultado exato — mostrando produtos parecidos com o que você digitou.
                        </p>
                    )}
                    {resultados.map((produto) => (
                        <div
                            key={produto.id}
                            className="resultado-produto"
                            onClick={() => navegar(`/produtos/${produto.id}`)}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>
                                    <strong>{produto.nome}</strong>
                                    {produto.linha_nome && (
                                        <span style={{ color: 'var(--cor-texto-suave)', fontSize: '0.85rem' }}> · {produto.linha_nome}</span>
                                    )}
                                    {produto.estoque_minimo > 0 && produto.saldo_total < produto.estoque_minimo && (
                                        <span className="badge saida" style={{ marginLeft: '0.5rem' }}>estoque baixo</span>
                                    )}
                                </span>
                                <span className="dado">{produto.codigo_interno}</span>
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--cor-texto-suave)', marginTop: '0.3rem' }}>
                                {produto.saldos.length === 0 && 'Sem estoque registrado'}
                                {produto.saldos.map((s) => (
                                    <span key={s.local_nome} style={{ marginRight: '0.75rem' }}>
                                        {s.local_nome}: <span className="dado">{s.saldo} {produto.unidade_medida}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

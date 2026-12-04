import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Sidebar() {
    const { usuario, sair, ehAdministrador, modoDemo, restaurarDemo } = useAuth();

    return (
        <aside className="sidebar">
            <div className="marca">Controle de Estoque</div>
            {modoDemo && <div className="selo-demo">MODO DEMONSTRAÇÃO</div>}
            <nav>
                <NavLink to="/" end className={({ isActive }) => isActive ? 'ativo' : ''}>
                    Buscar produto
                </NavLink>
                <NavLink to="/freezers" className={({ isActive }) => isActive ? 'ativo' : ''}>
                    Freezers
                </NavLink>
                {ehAdministrador && (
                    <>
                        <NavLink to="/cadastro-produto" className={({ isActive }) => isActive ? 'ativo' : ''}>
                            Cadastrar produto
                        </NavLink>
                        <NavLink to="/linhas-produto" className={({ isActive }) => isActive ? 'ativo' : ''}>
                            Linhas de produto
                        </NavLink>
                        <NavLink to="/relatorios" className={({ isActive }) => isActive ? 'ativo' : ''}>
                            Relatórios
                        </NavLink>
                        <NavLink to="/usuarios" className={({ isActive }) => isActive ? 'ativo' : ''}>
                            Funcionários
                        </NavLink>
                    </>
                )}
            </nav>
            <div className="usuario">
                {usuario?.nome} · {usuario?.perfil}
                <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <NavLink to="/minha-senha" className="secundario" style={{ textAlign: 'center', textDecoration: 'none', padding: '0.4rem', borderRadius: 'var(--raio)', border: '1px solid var(--cor-primaria)', color: 'var(--cor-primaria)', fontSize: '0.85rem' }}>
                        Minha senha
                    </NavLink>
                    <button className="secundario" onClick={sair}>Sair</button>
                    {modoDemo && <button className="secundario" onClick={() => { if (window.confirm("Restaurar todos os dados fictícios?")) restaurarDemo(); }}>Restaurar demonstração</button>}
                </div>
            </div>
        </aside>
    );
}

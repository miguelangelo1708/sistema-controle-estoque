import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RotaProtegida } from './components/RotaProtegida';
import { Sidebar } from './components/Sidebar';
import { Login } from './pages/Login';
import { Busca } from './pages/Busca';
import { ProdutoDetalhe } from './pages/ProdutoDetalhe';
import { MinhaSenha } from './pages/MinhaSenha';
import { Freezers } from './pages/Freezers';
import { CadastroProduto } from './pages/admin/CadastroProduto';
import { LinhasProduto } from './pages/admin/LinhasProduto';
import { Usuarios } from './pages/admin/Usuarios';
import { RelatoriosIndice } from './pages/admin/relatorios/Indice';
import { RelatorioEntradaSaida } from './pages/admin/relatorios/EntradaSaida';
import { RelatorioPorFuncionario } from './pages/admin/relatorios/PorFuncionario';
import { RelatorioRegistroCompleto } from './pages/admin/relatorios/RegistroCompleto';
import { RelatorioLogins } from './pages/admin/relatorios/Logins';

function LayoutComSidebar({ children }) {
    return (
        <div className="layout">
            <Sidebar />
            <main className="conteudo">{children}</main>
        </div>
    );
}

function RotaAdmin({ children }) {
    return (
        <RotaProtegida somenteAdmin>
            <LayoutComSidebar>{children}</LayoutComSidebar>
        </RotaProtegida>
    );
}

function Rotas() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />

            <Route path="/" element={
                <RotaProtegida>
                    <LayoutComSidebar><Busca /></LayoutComSidebar>
                </RotaProtegida>
            } />

            <Route path="/produtos/:id" element={
                <RotaProtegida>
                    <LayoutComSidebar><ProdutoDetalhe /></LayoutComSidebar>
                </RotaProtegida>
            } />

            <Route path="/minha-senha" element={
                <RotaProtegida>
                    <LayoutComSidebar><MinhaSenha /></LayoutComSidebar>
                </RotaProtegida>
            } />

            <Route path="/freezers" element={
                <RotaProtegida>
                    <LayoutComSidebar><Freezers /></LayoutComSidebar>
                </RotaProtegida>
            } />

            <Route path="/cadastro-produto" element={<RotaAdmin><CadastroProduto /></RotaAdmin>} />
            <Route path="/linhas-produto" element={<RotaAdmin><LinhasProduto /></RotaAdmin>} />
            <Route path="/usuarios" element={<RotaAdmin><Usuarios /></RotaAdmin>} />

            <Route path="/relatorios" element={<RotaAdmin><RelatoriosIndice /></RotaAdmin>} />
            <Route path="/relatorios/entrada-saida" element={<RotaAdmin><RelatorioEntradaSaida /></RotaAdmin>} />
            <Route path="/relatorios/por-funcionario" element={<RotaAdmin><RelatorioPorFuncionario /></RotaAdmin>} />
            <Route path="/relatorios/registro-completo" element={<RotaAdmin><RelatorioRegistroCompleto /></RotaAdmin>} />
            <Route path="/relatorios/logins" element={<RotaAdmin><RelatorioLogins /></RotaAdmin>} />
        </Routes>
    );
}

export function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Rotas />
            </AuthProvider>
        </BrowserRouter>
    );
}

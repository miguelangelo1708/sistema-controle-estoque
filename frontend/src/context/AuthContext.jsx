import { createContext, useContext, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(() => {
        const salvo = localStorage.getItem('usuario');
        return salvo ? JSON.parse(salvo) : null;
    });

    async function entrar(email, senha) {
        const resposta = await api.login(email, senha);
        localStorage.setItem('token', resposta.token);
        localStorage.setItem('usuario', JSON.stringify(resposta.usuario));
        setUsuario(resposta.usuario);
    }

    function sair() {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        setUsuario(null);
    }

    // tipo_acesso no banco é ENUM('admin','operador') — por isso 'admin', não 'administrador'.
    const ehAdministrador = usuario?.perfil === 'admin';
    const modoDemo = import.meta.env.MODE === 'demo';
    function restaurarDemo() {
        localStorage.removeItem('estoque-demo-data-v1');
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        window.location.href = '/login';
    }

    return (
        <AuthContext.Provider value={{ usuario, entrar, sair, ehAdministrador, modoDemo, restaurarDemo }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}

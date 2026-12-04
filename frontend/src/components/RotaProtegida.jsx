import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RotaProtegida({ children, somenteAdmin = false }) {
    const { usuario, ehAdministrador } = useAuth();

    if (!usuario) return <Navigate to="/login" replace />;
    if (somenteAdmin && !ehAdministrador) return <Navigate to="/" replace />;

    return children;
}

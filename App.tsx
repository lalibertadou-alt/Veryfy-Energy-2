import React, { useState, useContext, createContext, useMemo } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { AuthContextType, User, Role } from './types.ts';
import { ROLES } from './constants.ts';
import LoginPage from './pages/LoginPage.tsx';
import AdminPage from './pages/AdminPage.tsx';
import BrigadirPage from './pages/BrigadirPage.tsx';
import { LogOut } from './components/Icons.tsx';
import { findUserByCredentials } from './services/mockApiService.ts';

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const login = (username: string, password_raw: string): Promise<void> => {
        setLoading(true);
        return new Promise((resolve, reject) => {
            setTimeout(async () => {
                try {
                    const foundUser = await findUserByCredentials(username, password_raw);
                    if (foundUser) {
                        setUser({ id: foundUser.id, username: foundUser.username, role: foundUser.role });
                        resolve();
                    } else {
                        reject(new Error("Usuario o contraseña incorrectos"));
                    }
                } catch (error) {
                    const message = error instanceof Error ? error.message : "Ocurrió un error desconocido";
                    reject(new Error(message));
                } finally {
                    setLoading(false);
                }
            }, 500);
        });
    };

    const logout = () => {
        setUser(null);
    };

    const value = useMemo(() => ({ user, loading, login, logout }), [user, loading]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

const AppRoutes: React.FC = () => {
    const { user } = useAuth();
    const location = useLocation();

    if (!user) {
        return (
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="*" element={<Navigate to="/login" state={{ from: location }} replace />} />
            </Routes>
        );
    }
    
    const roleHomePath = user.role === ROLES.ADMIN ? '/admin' : '/brigadir';

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200">
             <Header />
            <main className="p-4 sm:p-6 lg:p-8">
                <Routes>
                    <Route path="/" element={<Navigate to={roleHomePath} replace />} />
                    {user.role === ROLES.ADMIN && <Route path="/admin" element={<AdminPage />} />}
                    {user.role === ROLES.BRIGADIR && <Route path="/brigadir" element={<BrigadirPage />} />}
                    <Route path="*" element={<Navigate to={roleHomePath} replace />} />
                </Routes>
            </main>
        </div>
    );
};

const Header: React.FC = () => {
    const { user, logout } = useAuth();

    if (!user) return null;
    
    const displayRole = (role: Role) => {
        if (role === ROLES.ADMIN) return 'Administrador';
        if (role === ROLES.BRIGADIR) return 'Capataz';
        return role;
    }

    return (
        <header className="bg-white dark:bg-gray-900 shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                        Verify Energy
                    </h1>
                    <div className="flex items-center space-x-4">
                        <div className="text-right">
                             <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{user.username}</span>
                             <span className="text-xs text-gray-500 dark:text-gray-400 block">{displayRole(user.role)}</span>
                        </div>
                        <button
                            onClick={logout}
                            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            aria-label="Cerrar sesión"
                        >
                            <LogOut className="w-6 h-6" />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <HashRouter>
                <AppRoutes />
            </HashRouter>
        </AuthProvider>
    );
}
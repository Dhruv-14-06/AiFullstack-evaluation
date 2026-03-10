import React from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FiHome, FiMap, FiAward, FiUser, FiLogOut, FiBarChart2, FiUploadCloud } from 'react-icons/fi';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const isLearner = user?.role === 'learner';

    const menuItems = [
        { label: 'Dashboard', path: '/dashboard', icon: <FiHome /> },
    ];

    if (isLearner) {
        menuItems.push({ label: 'Leaderboard', path: '/leaderboard', icon: <FiAward /> });
        menuItems.push({ label: 'Resume Parser', path: '/resume', icon: <FiUploadCloud /> });
    }

    menuItems.push({ label: 'Profile', path: '/profile', icon: <FiUser /> });

    if (user?.role === 'admin' || user?.role === 'manager') {
        menuItems.push({ label: 'Admin Panel', path: '/admin', icon: <FiBarChart2 /> });
    }

    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            {/* Sidebar */}
            <aside className="glass-card" style={{
                width: 'var(--sidebar-width)',
                margin: '20px',
                height: 'calc(100vh - 40px)',
                position: 'sticky',
                top: '20px',
                display: 'flex',
                flexDirection: 'column',
                padding: '24px 16px',
                zIndex: 100
            }}>
                <div style={{ padding: '0 8px 32px' }}>
                    <h1 style={{
                        fontSize: '1.5rem',
                        fontWeight: 800,
                        background: 'linear-gradient(to right, #6dd5ed, #2193b0)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                    }}>SkillNexus</h1>
                </div>

                <nav style={{ flex: 1 }}>
                    {menuItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                marginBottom: '8px',
                                color: location.pathname === item.path ? 'white' : 'var(--text-dim)',
                                background: location.pathname === item.path ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <span style={{ marginRight: '12px', fontSize: '1.2rem' }}>{item.icon}</span>
                            <span style={{ fontWeight: location.pathname === item.path ? 600 : 400 }}>{item.label}</span>
                        </Link>
                    ))}
                </nav>

                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '16px' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '12px 16px',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            marginRight: '12px'
                        }}>
                            {user?.full_name?.charAt(0)}
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                            <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.full_name}</div>
                            {isLearner && (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Lvl {user?.level} • {user?.xp} XP</div>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            width: '100%',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            color: '#ef4444',
                            background: 'transparent',
                            textAlign: 'left',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <FiLogOut style={{ marginRight: '12px' }} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, padding: '40px', maxWidth: '1400px', margin: '0 auto' }}>
                <Outlet />
            </main>
        </div>
    );
};

export default Layout;

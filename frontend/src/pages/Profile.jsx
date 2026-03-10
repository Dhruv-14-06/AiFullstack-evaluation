import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { FiAward, FiTrendingUp, FiCalendar, FiTarget } from 'react-icons/fi';

const Profile = () => {
    const { user } = useAuth();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/users/profile');
                setProfile(res.data);
            } catch (err) {
                console.error("Failed to fetch profile", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    if (loading) return <div className="fade-in">Loading profile...</div>;
    if (!profile) return <div>Error loading profile.</div>;

    const isLearner = profile.role === 'learner';

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>
                    {isLearner ? 'Student Profile' : 'Profile'}
                </h2>
                <p style={{ color: 'var(--text-dim)' }}>
                    {isLearner ? 'Track your growth and achievements.' : 'Your account information and details.'}
                </p>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: isLearner ? '1fr 2fr' : '1fr', gap: '32px', maxWidth: isLearner ? 'none' : '600px', margin: isLearner ? '0' : '0 auto' }}>
                {/* Left Column: Stats */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
                        <div style={{
                            width: '100px',
                            height: '100px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 20px',
                            fontSize: '2.5rem',
                            fontWeight: 800,
                            boxShadow: '0 0 20px var(--primary-glow)'
                        }}>
                            {profile.full_name?.charAt(0)}
                        </div>
                        <h3 style={{ fontSize: '1.5rem', marginBottom: '4px' }}>{profile.full_name}</h3>
                        <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '24px' }}>{profile.role.toUpperCase()}</p>

                        {isLearner && (
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                                <div style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent)' }}>{profile.level}</div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>LEVEL</div>
                                </div>
                                <div style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--warning)' }}>{profile.current_streak}</div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>STREAK</div>
                                </div>
                            </div>
                        )}
                    </div>

                    {isLearner && (
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <h4 style={{ marginBottom: '20px', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                                <FiTarget style={{ marginRight: '10px', color: 'var(--accent)' }} /> Experience Points
                            </h4>
                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                                    <span>Progress to Level {profile.level + 1}</span>
                                    <span>{profile.xp % 500} / 500 XP</span>
                                </div>
                                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}>
                                    <div style={{
                                        width: `${(profile.xp % 500) / 5}%`,
                                        height: '100%',
                                        background: 'linear-gradient(to right, var(--primary), var(--accent))',
                                        borderRadius: '4px'
                                    }} />
                                </div>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center' }}>
                                Total XP accumulated: <strong>{profile.xp}</strong>
                            </p>
                        </div>
                    )}
                </div>

                {/* Right Column: Experience Logs */}
                {isLearner && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <h4 style={{ marginBottom: '24px', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                                <FiTrendingUp style={{ marginRight: '10px', color: 'var(--success)' }} /> Point History
                            </h4>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {profile.points_history.length === 0 ? (
                                    <div style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '40px' }}>No points earned yet. Start learning!</div>
                                ) : (
                                    profile.points_history.map((log, i) => (
                                        <div key={i} style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            padding: '16px',
                                            background: 'rgba(255,255,255,0.03)',
                                            borderRadius: '12px'
                                        }}>
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '10px',
                                                background: log.points > 20 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(33, 147, 176, 0.1)',
                                                color: log.points > 20 ? 'var(--success)' : 'var(--secondary)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                marginRight: '16px',
                                                fontSize: '1.1rem'
                                            }}><FiAward /></div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontWeight: 600 }}>{log.reason}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                                                    <FiCalendar style={{ marginRight: '4px' }} /> {new Date(log.created_at).toLocaleDateString()}
                                                </div>
                                            </div>
                                            <div style={{
                                                fontSize: '1.1rem',
                                                fontWeight: 700,
                                                color: log.points > 0 ? 'var(--success)' : 'white'
                                            }}>
                                                +{log.points} XP
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;

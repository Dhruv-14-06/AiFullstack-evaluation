import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { FiAward, FiTrendingUp } from 'react-icons/fi';

const LeaderboardPage = () => {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const res = await api.get('/users/leaderboard');
                setLeaderboard(res.data);
            } catch (err) {
                console.error("Failed to fetch leaderboard", err);
            } finally {
                setLoading(false);
            }
        };
        fetchLeaderboard();
    }, []);

    if (loading) return <div className="fade-in">Loading leaderboard...</div>;

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>Leaderboard</h2>
                <p style={{ color: 'var(--text-dim)' }}>Top performers across the company this week.</p>
            </header>

            <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--card-border)' }}>
                            <th style={{ padding: '20px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Rank</th>
                            <th style={{ padding: '20px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Learner</th>
                            <th style={{ padding: '20px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Role</th>
                            <th style={{ padding: '20px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Level</th>
                            <th style={{ padding: '20px 24px', color: 'var(--text-dim)', fontWeight: 600, textAlign: 'right' }}>Total XP</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leaderboard.map((entry, index) => (
                            <tr
                                key={entry.id}
                                style={{
                                    borderBottom: '1px solid var(--card-border)',
                                    background: index < 3 ? 'rgba(157, 80, 187, 0.03)' : 'transparent'
                                }}
                            >
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        background: index === 0 ? '#fbbf24' : index === 1 ? '#94a3b8' : index === 2 ? '#b45309' : 'transparent',
                                        color: index < 3 ? 'black' : 'white',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 700
                                    }}>
                                        {index + 1}
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        <div style={{
                                            width: '36px',
                                            height: '36px',
                                            borderRadius: '50%',
                                            background: 'rgba(255,255,255,0.05)',
                                            marginRight: '12px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontWeight: 600,
                                            border: '1px solid var(--card-border)'
                                        }}>
                                            {entry.full_name?.charAt(0)}
                                        </div>
                                        <span style={{ fontWeight: 600 }}>{entry.full_name}</span>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>{entry.role}</td>
                                <td style={{ padding: '20px 24px' }}>
                                    <span style={{
                                        padding: '4px 12px',
                                        background: 'rgba(33, 147, 176, 0.1)',
                                        color: 'var(--accent)',
                                        borderRadius: '20px',
                                        fontSize: '0.85rem',
                                        fontWeight: 600
                                    }}>Lvl {entry.level}</span>
                                </td>
                                <td style={{ padding: '20px 24px', textAlign: 'right', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-main)' }}>
                                    {entry.xp.toLocaleString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default LeaderboardPage;

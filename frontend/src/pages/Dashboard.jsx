import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { FiArrowRight, FiCheckCircle, FiClock, FiMap } from 'react-icons/fi';

const Dashboard = () => {
    const [roadmaps, setRoadmaps] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRoadmaps = async () => {
            try {
                const res = await api.get('/roadmaps');
                setRoadmaps(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error("Failed to fetch roadmaps", err);
            } finally {
                setLoading(false);
            }
        };
        fetchRoadmaps();
    }, []);

    if (loading) {
        return (
            <div className="fade-in">
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '12px' }}>Loading your journey...</h2>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>My Roadmaps</h2>
                <p style={{ color: 'var(--text-dim)' }}>Continue where you left off or start something new.</p>
            </header>

            {roadmaps.length === 0 ? (
                <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
                    <FiMap style={{ fontSize: '3rem', color: 'var(--text-dim)', marginBottom: '16px' }} />
                    <h3>No roadmaps assigned yet</h3>
                    <p style={{ color: 'var(--text-dim)', marginBottom: '24px' }}>Wait for an admin to assign a roadmap or upload your resume to get suggestions.</p>
                    <Link to="/resume" className="btn-primary">Upload Resume</Link>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                    gap: '24px'
                }}>
                    {roadmaps.map((rm) => (
                        <Link key={rm.id} to={`/roadmaps/${rm.id}`} className="glass-card" style={{
                            padding: '24px',
                            transition: 'transform 0.2s ease',
                            display: 'block'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                <div style={{
                                    padding: '8px',
                                    borderRadius: '10px',
                                    background: 'rgba(255,255,255,0.05)',
                                    color: 'var(--accent)'
                                }}>
                                    <FiMap style={{ fontSize: '1.4rem' }} />
                                </div>
                                <div style={{
                                    fontSize: '0.8rem',
                                    padding: '4px 10px',
                                    borderRadius: '20px',
                                    background: rm.progress_percent === 100 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)',
                                    color: rm.progress_percent === 100 ? 'var(--success)' : 'white'
                                }}>
                                    {rm.progress_percent === 100 ? 'Completed' : 'Active'}
                                </div>
                            </div>

                            <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>{rm.title}</h3>
                            <p style={{
                                color: 'var(--text-dim)',
                                fontSize: '0.9rem',
                                marginBottom: '24px',
                                height: '48px',
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical'
                            }}>{rm.description}</p>

                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                                    <span>Progress</span>
                                    <span>{rm.progress_percent}%</span>
                                </div>
                                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px' }}>
                                    <div style={{
                                        width: `${rm.progress_percent}%`,
                                        height: '100%',
                                        background: 'linear-gradient(to right, var(--secondary), var(--accent))',
                                        borderRadius: '3px',
                                        boxShadow: '0 0 10px var(--accent)'
                                    }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <FiCheckCircle style={{ marginRight: '6px' }} />
                                    {rm.node_count} nodes
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', color: 'var(--accent)', fontWeight: 600 }}>
                                    Open roadmap <FiArrowRight style={{ marginLeft: '6px' }} />
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Dashboard;

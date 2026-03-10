import React from 'react';
import { FiCheckCircle, FiClock, FiCircle, FiExternalLink } from 'react-icons/fi';

const NodeDetailPanel = ({ node, onStatusUpdate, onTakeQuiz }) => {
    const hasChildren = node.children && node.children.length > 0;

    const statusOptions = [
        { value: 'pending', label: 'Not Started', icon: <FiCircle /> },
        { value: 'in_progress', label: 'In Progress', icon: <FiClock />, color: 'var(--warning)' },
    ];

    if (node.status === 'done') {
        statusOptions.push({ value: 'done', label: 'Completed', icon: <FiCheckCircle />, color: 'var(--success)' });
    }

    return (
        <div className="fade-in">
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '8px' }}>{node.title}</h3>
            <div style={{
                display: 'inline-block',
                fontSize: '0.8rem',
                padding: '4px 12px',
                borderRadius: '20px',
                background: 'rgba(255,255,255,0.05)',
                color: 'var(--accent)',
                marginBottom: '24px'
            }}>
                {hasChildren ? 'Phase / Category' : 'Learning Node'}
            </div>

            <p style={{ color: 'var(--text-dim)', marginBottom: '32px', fontSize: '1rem', lineHeight: '1.6' }}>
                {node.description || 'No description provided for this topic yet. Use the AI Tutor if you need explanations!'}
            </p>

            <section style={{ marginBottom: '32px' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px', color: 'white' }}>Current Status</h4>

                {hasChildren ? (
                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {node.status === 'done' ? <FiCheckCircle style={{ color: 'var(--success)' }} /> : <FiClock style={{ color: 'var(--warning)' }} />}
                            {node.status === 'done' ? 'This phase is completed.' : 'Complete all topics in this phase to mark as done.'}
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {statusOptions.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => onStatusUpdate(node.id, opt.value)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    background: node.status === opt.value ? 'rgba(255,255,255,0.1)' : 'transparent',
                                    border: '1px solid',
                                    borderColor: node.status === opt.value ? opt.color || 'var(--accent)' : 'var(--card-border)',
                                    color: node.status === opt.value ? opt.color || 'white' : 'var(--text-dim)',
                                    transition: 'all 0.2s ease',
                                    textAlign: 'left'
                                }}
                            >
                                <span style={{ marginRight: '12px', fontSize: '1.2rem' }}>{opt.icon}</span>
                                <span style={{ fontWeight: node.status === opt.value ? 600 : 400 }}>{opt.label}</span>
                                {node.status === opt.value && (
                                    <span style={{ marginLeft: 'auto', fontSize: '0.7rem', opacity: 0.7 }}>Current</span>
                                )}
                            </button>
                        ))}

                        {node.status === 'in_progress' && (
                            <button
                                onClick={onTakeQuiz}
                                style={{
                                    marginTop: '20px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '16px',
                                    borderRadius: '12px',
                                    background: 'linear-gradient(135deg, var(--accent), var(--accent-secondary))',
                                    color: 'white',
                                    fontWeight: 700,
                                    border: 'none',
                                    boxShadow: '0 4px 15px rgba(var(--accent-rgb), 0.3)',
                                    gap: '10px'
                                }}
                            >
                                <FiCheckCircle /> Complete via Quiz
                            </button>
                        )}

                        {node.status === 'pending' && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center', marginTop: '10px' }}>
                                Unlock this node to take the completion quiz.
                            </p>
                        )}
                    </div>
                )}
            </section>

            {node.resources?.links && node.resources.links.length > 0 && (
                <section>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px', color: 'white' }}>Resources</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {node.resources.links.map((link, i) => (
                            <a
                                key={i}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid var(--card-border)',
                                    color: 'white',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <FiExternalLink style={{ marginRight: '12px', color: 'var(--accent)' }} />
                                <span style={{ fontSize: '0.9rem' }}>{link.title}</span>
                            </a>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default NodeDetailPanel;

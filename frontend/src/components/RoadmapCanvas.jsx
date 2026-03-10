import React from 'react';
import { FiLock, FiCheckCircle, FiPlay } from 'react-icons/fi';

const RoadmapNode = ({ node, level = 0, onNodeClick }) => {
    const isPhase = level === 0;
    const hasChildren = node.children && node.children.length > 0;

    const getStatusIcon = (status) => {
        switch (status) {
            case 'done': return <FiCheckCircle style={{ color: 'var(--success)' }} />;
            case 'in_progress': return <FiPlay style={{ color: 'var(--warning)' }} />;
            default: return <FiLock style={{ color: 'var(--text-dim)' }} />;
        }
    };

    return (
        <div style={{ marginLeft: level > 0 ? '30px' : '0', position: 'relative' }}>
            {/* Vertical Line for children */}
            {level > 0 && (
                <div style={{
                    position: 'absolute',
                    left: '-20px',
                    top: '-15px',
                    bottom: '15px',
                    width: '2px',
                    background: 'rgba(255,255,255,0.1)'
                }} />
            )}

            {/* Horizontal connection line */}
            {level > 0 && (
                <div style={{
                    position: 'absolute',
                    left: '-20px',
                    top: '20px',
                    width: '20px',
                    height: '2px',
                    background: 'rgba(255,255,255,0.1)'
                }} />
            )}

            <div
                onClick={() => onNodeClick(node)}
                className="glass-card"
                style={{
                    padding: isPhase ? '14px 28px' : '12px 24px',
                    marginBottom: '16px',
                    marginTop: isPhase ? '32px' : '0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    background: isPhase ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
                    borderLeft: `5px solid ${node.status === 'done' ? 'var(--success)' : node.status === 'in_progress' ? 'var(--warning)' : 'rgba(255,255,255,0.1)'}`,
                    transition: 'all 0.3s ease',
                    boxShadow: isPhase ? '0 4px 15px rgba(0,0,0,0.2)' : 'none'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{
                        fontSize: isPhase ? '1.2rem' : '1rem',
                        fontWeight: isPhase ? 800 : 600,
                        color: node.status === 'done' ? 'white' : 'var(--text-main)',
                        letterSpacing: isPhase ? '0.5px' : 'normal'
                    }}>
                        {node.title}
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '1.3rem' }}>
                    {getStatusIcon(node.status)}
                </div>
            </div>

            {hasChildren && (
                <div style={{ borderLeft: level === 0 ? '2px solid rgba(255,255,255,0.05)' : 'none', marginLeft: level === 0 ? '15px' : '0' }}>
                    {node.children.map(child => (
                        <RoadmapNode
                            key={child.id}
                            node={child}
                            level={level + 1}
                            onNodeClick={onNodeClick}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const RoadmapCanvas = ({ nodes, onNodeClick }) => {
    return (
        <div style={{
            width: '100%',
            height: '100%',
            overflowY: 'auto',
            padding: '20px 60px 100px',
            background: 'transparent'
        }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                {nodes.map(node => (
                    <RoadmapNode
                        key={node.id}
                        node={node}
                        onNodeClick={onNodeClick}
                    />
                ))}
            </div>
        </div>
    );
};

export default RoadmapCanvas;

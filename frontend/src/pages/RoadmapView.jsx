import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import RoadmapCanvas from '../components/RoadmapCanvas';
import NodeDetailPanel from '../components/NodeDetailPanel';
import QuizModal from '../components/QuizModal';
import ChatPanel from '../components/ChatPanel';
import { FiArrowLeft, FiMessageCircle, FiInfo, FiX } from 'react-icons/fi';

const RoadmapView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [roadmap, setRoadmap] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedNode, setSelectedNode] = useState(null);
    const [activeTab, setActiveTab] = useState('info'); // 'info' or 'chat'
    const [showSidebar, setShowSidebar] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);

    const fetchRoadmap = async () => {
        try {
            const res = await api.get(`/roadmaps/${id}`);
            setRoadmap(res.data);

            // If we have a selected node, update it from the fresh data
            if (selectedNode) {
                const refreshedNode = findNodeInTree(res.data.nodes, selectedNode.id);
                if (refreshedNode) setSelectedNode(refreshedNode);
            }
        } catch (err) {
            console.error("Failed to fetch roadmap", err);
            navigate('/dashboard');
        } finally {
            setLoading(false);
        }
    };

    const findNodeInTree = (nodes, id) => {
        for (const n of nodes) {
            if (n.id === id) return n;
            if (n.children) {
                const found = findNodeInTree(n.children, id);
                if (found) return found;
            }
        }
        return null;
    };

    useEffect(() => {
        fetchRoadmap();
    }, [id]);

    const handleNodeClick = (node) => {
        setSelectedNode(node);
        setShowSidebar(true);
    };

    const handleStatusUpdate = async (nodeId, newStatus) => {
        try {
            await api.put(`/roadmaps/${id}/nodes/${nodeId}/status`, { status: newStatus });
            fetchRoadmap();
        } catch (err) {
            console.error("Failed to update status", err);
            alert(err.response?.data?.detail || "Failed to update status");
        }
    };

    const handleQuizSuccess = () => {
        fetchRoadmap();
    };

    if (loading) return <div className="fade-in" style={{ padding: '40px' }}>Loading roadmap...</div>;
    if (!roadmap) return null;

    return (
        <div className="fade-in" style={{ position: 'relative', height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
            {/* ... header code ... */}
            <header style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                <button
                    onClick={() => navigate('/dashboard')}
                    style={{
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '10px',
                        padding: '8px',
                        marginRight: '16px',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                ><FiArrowLeft /></button>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{roadmap.title}</h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '100px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px' }}>
                                <div style={{
                                    width: `${roadmap.progress_percent}%`,
                                    height: '100%',
                                    background: 'var(--success)',
                                    borderRadius: '3px'
                                }} />
                            </div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{roadmap.progress_percent}% Overall Progress</span>
                        </div>
                    </div>
                </div>
            </header>

            <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: '24px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--card-border)' }}>
                <RoadmapCanvas nodes={roadmap.nodes} onNodeClick={handleNodeClick} />

                {/* Sidebar Overlay */}
                {showSidebar && selectedNode && (
                    <div className="glass-card" style={{
                        position: 'absolute',
                        top: '16px',
                        right: '16px',
                        bottom: '16px',
                        width: '400px',
                        zIndex: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        boxShadow: '-10px 0 30px rgba(0,0,0,0.5)',
                        border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <div style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', padding: '4px' }}>
                            <button
                                onClick={() => setActiveTab('info')}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    background: activeTab === 'info' ? 'var(--card-bg)' : 'transparent',
                                    color: activeTab === 'info' ? 'white' : 'var(--text-dim)',
                                    borderRadius: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    fontWeight: 600
                                }}
                            ><FiInfo /> Topic Info</button>
                            <button
                                onClick={() => setActiveTab('chat')}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    background: activeTab === 'chat' ? 'var(--card-bg)' : 'transparent',
                                    color: activeTab === 'chat' ? 'white' : 'var(--text-dim)',
                                    borderRadius: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    fontWeight: 600
                                }}
                            ><FiMessageCircle /> AI Tutor</button>
                            <button
                                onClick={() => setShowSidebar(false)}
                                title="Close Panel"
                                style={{
                                    padding: '12px',
                                    color: 'var(--text-dim)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'transparent',
                                    borderRadius: '12px',
                                    fontSize: '1.2rem',
                                    transition: 'color 0.2s ease'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
                                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-dim)'}
                            ><FiX /></button>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                            {activeTab === 'info' ? (
                                <NodeDetailPanel
                                    node={selectedNode}
                                    onStatusUpdate={handleStatusUpdate}
                                    onTakeQuiz={() => setShowQuiz(true)}
                                />
                            ) : (
                                <ChatPanel node={selectedNode} />
                            )}
                        </div>
                    </div>
                )}
            </div>

            {showQuiz && selectedNode && (
                <QuizModal
                    node={selectedNode}
                    roadmapId={id}
                    onClose={() => setShowQuiz(false)}
                    onSuccess={handleQuizSuccess}
                />
            )}
        </div>
    );
};

export default RoadmapView;

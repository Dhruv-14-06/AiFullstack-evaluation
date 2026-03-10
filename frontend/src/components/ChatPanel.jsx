import React, { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { FiSend, FiUser, FiZap } from 'react-icons/fi';

const ChatPanel = ({ node }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [fetchingHistory, setFetchingHistory] = useState(true);
    const scrollRef = useRef(null);

    useEffect(() => {
        const fetchHistory = async () => {
            setFetchingHistory(true);
            try {
                const res = await api.get(`/chat/history/${node.id}`);
                setMessages(res.data);
            } catch (err) {
                console.error("Failed to fetch chat history", err);
            } finally {
                setFetchingHistory(false);
            }
        };
        fetchHistory();
    }, [node.id]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMsg = { role: 'user', content: input };
        setMessages([...messages, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const res = await api.post('/chat', {
                node_id: node.id,
                content: input
            });
            setMessages(prev => [...prev, res.data]);
        } catch (err) {
            console.error("Failed to send message", err);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "Oops! I encountered an error. Please try again or check your API configuration."
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }} className="fade-in">
            <div style={{
                background: 'linear-gradient(135deg, rgba(157, 80, 187, 0.2), rgba(33, 147, 176, 0.2))',
                padding: '16px',
                borderRadius: '16px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                }}><FiZap /></div>
                <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ fontWeight: 600 }}>AI Personal Tutor</div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Context: {node.title}</div>
                </div>
            </div>

            <div
                ref={scrollRef}
                style={{
                    flex: 1,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    paddingBottom: '20px'
                }}
            >
                {fetchingHistory ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '20px' }}>Loading conversation...</div>
                ) : messages.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '60px 20px' }}>
                        <p>Ask me anything about <strong>{node.title}</strong>!</p>
                        <p style={{ fontSize: '0.8rem', marginTop: '8px' }}>E.g. "Explain this simply", "Quiz me on this", or "How is this used in production?"</p>
                    </div>
                ) : (
                    messages.map((msg, i) => (
                        <div key={i} style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start'
                        }}>
                            <div style={{
                                maxWidth: '90%',
                                padding: '12px 16px',
                                borderRadius: '16px',
                                borderBottomLeftRadius: msg.role === 'assistant' ? '2px' : '16px',
                                borderBottomRightRadius: msg.role === 'user' ? '2px' : '16px',
                                background: msg.role === 'user' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                color: 'white',
                                fontSize: '0.9rem',
                                whiteSpace: 'pre-wrap'
                            }}>
                                {msg.content}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {msg.role === 'user' ? <><FiUser /> You</> : <><FiZap /> AI Tutor</>}
                            </div>
                        </div>
                    ))
                )}
                {loading && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <div style={{
                            padding: '12px 16px',
                            borderRadius: '16px',
                            borderBottomLeftRadius: '2px',
                            background: 'rgba(255,255,255,0.05)',
                            color: 'var(--text-dim)'
                        }}>
                            Thinking...
                        </div>
                    </div>
                )}
            </div>

            <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px', position: 'relative' }}>
                <input
                    type="text"
                    className="input-field"
                    placeholder="Ask a question..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                />
                <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '48px', height: '48px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    disabled={loading || !input.trim()}
                ><FiSend /></button>
            </form>
        </div>
    );
};

export default ChatPanel;

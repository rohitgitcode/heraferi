import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Reply, X } from 'lucide-react';
import './TableChat.css';

const QUICK_REACTIONS = ['🤑', '💣', '😂', '🔥', '😱'];

const BLUFF_PROMPTS = [
    'Easy jackpot! 🤑',
    'Looks like a bomb... 💣',
    'All yours, boss!',
    'I peeked inside 👀',
    'Stop bidding, save cash!'
];

/**
 * Real-time Table Chat & Auction Feed component.
 * Supports reply-to-message, typing indicators, quick bluff chips, and floating emojis.
 */
export default function TableChat({
    messages,
    currentUserId,
    typingUsers,
    reactions,
    isOpenMobile,
    onCloseMobile,
    onSendMessage,
    onTypingChange,
    onSendReaction
}) {
    const [draft, setDraft] = useState('');
    const [replyTarget, setReplyTarget] = useState(null);
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const panelRef = useRef(null);
    const touchStartY = useRef(0);
    const touchDeltaY = useRef(0);

    // Auto-scroll to latest message or auction log
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Handle mobile keyboard with 100dvh / visualViewport
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;

        const handleViewportChange = () => {
            const offset = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
            if (panelRef.current) {
                panelRef.current.style.bottom = `${offset}px`;
            }
        };

        vv.addEventListener('resize', handleViewportChange);
        vv.addEventListener('scroll', handleViewportChange);
        return () => {
            vv.removeEventListener('resize', handleViewportChange);
            vv.removeEventListener('scroll', handleViewportChange);
        };
    }, []);

    const handleTouchStart = (e) => {
        touchStartY.current = e.touches[0].clientY;
        touchDeltaY.current = 0;
    };

    const handleTouchMove = (e) => {
        touchDeltaY.current = e.touches[0].clientY - touchStartY.current;
    };

    const handleTouchEnd = () => {
        if (touchDeltaY.current > 40) {
            onCloseMobile();
        }
        touchStartY.current = 0;
        touchDeltaY.current = 0;
    };

    const handleInputChange = (e) => {
        setDraft(e.target.value);
        onTypingChange(true);

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            onTypingChange(false);
        }, 1200);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const cleanText = draft.trim();
        if (!cleanText) return;

        onSendMessage({
            text: cleanText,
            replyTo: replyTarget
                ? { senderName: replyTarget.senderName, text: replyTarget.text }
                : null
        });

        setDraft('');
        setReplyTarget(null);
        onTypingChange(false);
    };

    const handleQuickBluff = (promptText) => {
        onSendMessage({ text: promptText, replyTo: null });
    };

    return (
        <aside
            ref={panelRef}
            className={`chat-panel ${isOpenMobile ? 'mobile-open' : ''}`}
            aria-label="Table Chat"
        >
            {/* Drag-down handle for mobile sheet */}
            <div
                className="chat-drag-handle"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onClick={onCloseMobile}
                aria-label="Drag down to close"
            >
                <div className="chat-drag-pill" />
            </div>

            {/* Header */}
            <div
                className="chat-header"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                <div className="chat-header-title">
                    <MessageSquare size={17} color="var(--accent-brass)" />
                    <span>Table Chatter & Log</span>
                </div>
                <button
                    type="button"
                    className="chat-close-mobile"
                    onClick={onCloseMobile}
                    aria-label="Close chat drawer"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Live Emoji Reactions Bar */}
            <div className="reaction-strip">
                {QUICK_REACTIONS.map((emoji) => (
                    <button
                        key={emoji}
                        type="button"
                        className="reaction-btn"
                        onClick={() => onSendReaction(emoji)}
                        title={`React with ${emoji}`}
                    >
                        {emoji}
                    </button>
                ))}
            </div>

            {/* Floating Reactions Overlay */}
            <div className="floating-reactions-layer" aria-hidden="true">
                {reactions.map((item) => (
                    <div key={item.id} className="floating-reaction-pill">
                        <span>{item.emoji}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {item.senderName}
                        </span>
                    </div>
                ))}
            </div>

            {/* Message Stream */}
            <div className="chat-messages">
                {messages.map((msg) => {
                    if (msg.type === 'system') {
                        return (
                            <div key={msg.id} className="msg-system">
                                {msg.text}
                            </div>
                        );
                    }

                    const isOwn = msg.senderId === currentUserId;
                    return (
                        <div key={msg.id} className={`msg-bubble-wrap ${isOwn ? 'own' : ''}`}>
                            <div className="msg-meta">
                                <span>{isOwn ? 'You' : msg.senderName}</span>
                                <span>•</span>
                                <span>{msg.timestamp}</span>
                                <button
                                    type="button"
                                    className="msg-reply-trigger"
                                    onClick={() => setReplyTarget(msg)}
                                    title="Reply to message"
                                >
                                    <Reply size={12} /> Reply
                                </button>
                            </div>

                            <div className="msg-bubble">
                                {msg.replyTo && (
                                    <div className="msg-quoted">
                                        <strong>{msg.replyTo.senderName}:</strong> {msg.replyTo.text}
                                    </div>
                                )}
                                <div>{msg.text}</div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Typing Indicator */}
            <div className="typing-indicator">
                {typingUsers.length > 0 &&
                    `${typingUsers.join(', ')} ${typingUsers.length === 1 ? 'is' : 'are'} typing a bluff...`}
            </div>

            {/* Quick Bluff Prompts */}
            <div className="bluff-chips-row">
                {BLUFF_PROMPTS.map((prompt) => (
                    <button
                        key={prompt}
                        type="button"
                        className="bluff-chip"
                        onClick={() => handleQuickBluff(prompt)}
                    >
                        {prompt}
                    </button>
                ))}
            </div>

            {/* Reply Target Banner */}
            {replyTarget && (
                <div className="reply-preview-bar">
                    <span>
                        Replying to <strong>{replyTarget.senderName}</strong>
                    </span>
                    <button
                        type="button"
                        onClick={() => setReplyTarget(null)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* Input Composer */}
            <form className="chat-composer" onSubmit={handleSubmit}>
                <input
                    type="text"
                    maxLength={160}
                    className="chat-input"
                    placeholder="Bluff or negotiate..."
                    value={draft}
                    onChange={handleInputChange}
                />
                <button type="submit" className="chat-send-btn" disabled={!draft.trim()} aria-label="Send message">
                    <Send size={16} />
                </button>
            </form>
        </aside>
    );
}
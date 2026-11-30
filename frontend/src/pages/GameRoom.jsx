import { useState } from 'react';
import {
    Copy,
    Play,
    Timer,
    Lock,
    Eye,
    Repeat,
    Crown,
    MessageSquare,
    LogOut,
    Sparkles,
    Bomb
} from 'lucide-react';
import TableChat from '../components/TableChat';
import GazetteCard from '../components/GazetteCard';
import './GameRoom.css';

/**
 * Primary Live Auction Arena.
 * Handles Lobby Waiting Room, Active Bidding Table, Vault Reveal, and Final Standings.
 */
export default function GameRoom({
    room,
    currentUserId,
    secretPeek,
    typingUsers,
    reactions,
    unreadChatCount,
    latestChatBanner,
    onDismissChatBanner,
    isChatOpenMobile,
    onOpenChatMobile,
    onCloseChatMobile,
    onStartGame,
    onPlaceBid,
    onUsePower,
    onSendMessage,
    onTypingChange,
    onSendReaction,
    onLeaveRoom,
    addToast
}) {
    const [customBid, setCustomBid] = useState('');

    const selfPlayer = room.players.find((p) => p.id === currentUserId);
    const isHost = room.hostId === currentUserId;
    const is1v1 = room.mode === '1v1';
    const isCurrentHighestBidder = room.roundData?.highestBidderId === currentUserId;

    const handleCopyCode = () => {
        navigator.clipboard.writeText(room.roomCode);
        addToast(`Invite code ${room.roomCode} copied to clipboard!`, 'success');
    };

    const handleCustomBidSubmit = (e) => {
        e.preventDefault();
        const numericBid = Number(customBid);
        if (!numericBid || Number.isNaN(numericBid)) {
            addToast('Enter a valid rupee amount.', 'error');
            return;
        }
        onPlaceBid(numericBid);
        setCustomBid('');
    };

    // Calculate minimum valid next bid
    const minValidBid =
        room.roundData && room.roundData.highestBidderId
            ? room.roundData.highestBid + 10
            : room.roundData?.highestBid || 50;

    return (
        <div className="arena-layout">
            {/* Top Floating Chat Notification Pill */}
            {latestChatBanner && (
                <div
                    className="top-chat-toast"
                    role="alert"
                    onClick={() => {
                        onOpenChatMobile();
                        onDismissChatBanner();
                    }}
                >
                    <div className="top-chat-toast-content">
                        <MessageSquare size={16} color="var(--accent-brass)" />
                        <span className="top-chat-toast-sender">{latestChatBanner.senderName}:</span>
                        <span className="top-chat-toast-text">{latestChatBanner.text}</span>
                    </div>
                    <button
                        type="button"
                        className="top-chat-toast-close"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDismissChatBanner();
                        }}
                        aria-label="Dismiss message preview"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Left / Main Felt Table Column */}
            <main className="arena-main">
                {/* Top Bar */}
                <header className="arena-topbar">
                    <div className="room-pill-group">
                        <button
                            type="button"
                            className="room-code-badge"
                            onClick={handleCopyCode}
                            title="Click to copy invite code"
                        >
                            <span>ROOM #{room.roomCode}</span>
                            <Copy size={14} />
                        </button>

                        <span className="round-badge">
                            {room.status === 'lobby'
                                ? `${room.mode.toUpperCase()} • ${room.players.length}/${room.maxPlayers} SEATED${room.roundSeconds ? ` • ${room.roundSeconds}s/ROUND` : ''}`
                                : `ROUND ${room.currentRound} OF ${room.totalRounds}`}
                        </span>
                    </div>

                    <div className="topbar-actions">
                        <button
                            type="button"
                            className="mobile-chat-toggle"
                            onClick={onOpenChatMobile}
                        >
                            <MessageSquare size={16} />
                            <span>Chat</span>
                            {unreadChatCount > 0 && <span className="unread-dot" />}
                        </button>

                        <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '7px 12px', fontSize: '0.84rem' }}
                            onClick={onLeaveRoom}
                        >
                            <LogOut size={15} />
                            <span>Leave</span>
                        </button>
                    </div>
                </header>

                {/* Seated Players Cash Ledger */}
                <section className="players-strip" aria-label="Seated Players">
                    {room.players.map((player) => {
                        const isSelf = player.id === currentUserId;
                        const isLeading =
                            room.status === 'bidding' && room.roundData?.highestBidderId === player.id;

                        return (
                            <div
                                key={player.id}
                                className={`player-seat ${isSelf ? 'is-self' : ''} ${isLeading ? 'is-leading' : ''}`}
                            >
                                <div className="seat-top">
                                    <span>
                                        {player.name} {isSelf && '(You)'}
                                    </span>
                                    {player.id === room.hostId && <Crown size={14} color="var(--accent-brass)" />}
                                </div>
                                <div className="seat-cash">₹{player.cash.toLocaleString('en-IN')}</div>
                                <div className="seat-tags">
                                    <span>{player.powerUsed ? 'Trump Used' : 'Trump Ready'}</span>
                                    {isLeading && <span style={{ color: 'var(--status-jackpot)' }}>• High Bid</span>}
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* Felt Green Table Surface */}
                <section className="felt-table">
                    {/* STATE 1: WAITING LOBBY */}
                    {room.status === 'lobby' && (
                        <div className="lobby-wait-box">
                            <div className="vault-tag">Waiting for Players</div>
                            <h2 className="lobby-wait-title">Share the Table Code</h2>
                            <div className="lobby-code-display">{room.roomCode}</div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                                {room.players.length < 2
                                    ? 'At least 2 players are required to open the first mystery vault.'
                                    : `${room.players.length} players seated and ready. Host can deal Round 1 now.`}
                            </p>

                            {isHost ? (
                                <button
                                    type="button"
                                    className="btn-primary"
                                    disabled={room.players.length < 2}
                                    onClick={onStartGame}
                                    style={{ marginTop: '8px' }}
                                >
                                    <Play size={18} />
                                    <span>Deal Round 1</span>
                                </button>
                            ) : (
                                <div className="round-badge" style={{ marginTop: '8px' }}>
                                    Waiting for host to start the auction...
                                </div>
                            )}
                        </div>
                    )}

                    {/* STATE 2: LIVE AUCTION BIDDING */}
                    {room.status === 'bidding' && room.roundData && (
                        <>
                            {/* Top Auction HUD */}
                            <div className="auction-hud">
                                <div>
                                    <div className="bid-readout-label">Current Highest Bid</div>
                                    <div className="bid-readout-amount">
                                        ₹{room.roundData.highestBid.toLocaleString('en-IN')}
                                    </div>
                                    <div className="bid-leader-name">
                                        {room.roundData.highestBidderName
                                            ? `Held by ${room.roundData.highestBidderName}`
                                            : 'Opening Base Price — No bids yet'}
                                    </div>
                                </div>

                                <div className={`timer-box ${room.roundData.timeLeft <= 8 ? 'urgent' : ''}`}>
                                    <Timer size={22} />
                                    <span>{String(room.roundData.timeLeft).padStart(2, '0')}s</span>
                                </div>
                            </div>

                            {/* Sealed Vault Cards */}
                            <div className="vault-stage">
                                {Array.from({ length: room.roundData.boxCount }).map((_, idx) => {
                                    const isActiveBox = room.roundData.selectedBoxIndex === idx;
                                    const label = is1v1 ? (idx === 0 ? 'VAULT A' : 'VAULT B') : 'TONIGHT’S VAULT';

                                    return (
                                        <div
                                            key={idx}
                                            className={`vault-card ${isActiveBox ? 'active-target' : 'inactive-target'}`}
                                        >
                                            <span className="vault-tag">
                                                {isActiveBox ? `${label} • ON AUCTION` : `${label} • RESERVE`}
                                            </span>
                                            <div className="vault-icon-circle">
                                                <Lock size={28} />
                                            </div>
                                            <h3 className="vault-title">Sealed Brass Vault</h3>
                                            <p className="vault-subtitle">
                                                {isActiveBox
                                                    ? 'Highest bidder when the clock hits 00s claims the contents.'
                                                    : 'Held in reserve unless a Swap card is played.'}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Confidential Insider Leak Banner (Only shown if this player is an insider or peeked) */}
                            {secretPeek && (
                                <div className="insider-slip" role="status">
                                    <div>
                                        <div className="insider-slip-label">
                                            <Eye size={14} />
                                            <span>
                                                Confidential Insider Intel{' '}
                                                {is1v1 ? `(Vault ${secretPeek.boxIndex === 0 ? 'A' : 'B'})` : ''}
                                            </span>
                                        </div>
                                        <div className="insider-slip-content">
                                            {secretPeek.box.title} — {secretPeek.box.description}
                                        </div>
                                    </div>
                                    <span className="vault-tag" style={{ marginBottom: 0 }}>
                                        {secretPeek.box.type.toUpperCase()}
                                    </span>
                                </div>
                            )}

                            {/* Bidding Controls & One-Time Power Card */}
                            <div className="bidding-console">
                                {isCurrentHighestBidder && (
                                    <div
                                        className="highest-bidder-status"
                                        style={{
                                            backgroundColor: 'var(--status-jackpot-bg)',
                                            border: '1px solid var(--status-jackpot)',
                                            color: 'var(--status-jackpot)',
                                            borderRadius: 'var(--radius-sm)',
                                            padding: '8px 12px',
                                            fontSize: '0.86rem',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                            marginBottom: '10px'
                                        }}
                                        role="status"
                                    >
                                        You hold the highest bid! Waiting for another player to outbid you.
                                    </div>
                                )}

                                <div className="quick-bids-row">
                                    {[50, 100, 200, 350].map((step) => {
                                        const targetBid = room.roundData.highestBid + step;
                                        const canAfford = selfPlayer && selfPlayer.cash >= targetBid;

                                        return (
                                            <button
                                                key={step}
                                                type="button"
                                                className="bid-increment-btn"
                                                disabled={!canAfford || isCurrentHighestBidder}
                                                onClick={() => onPlaceBid(targetBid)}
                                            >
                                                +₹{step} (₹{targetBid})
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="console-bottom-row">
                                    <form className="custom-bid-form" onSubmit={handleCustomBidSubmit}>
                                        <input
                                            type="number"
                                            min={minValidBid}
                                            max={selfPlayer?.cash || 0}
                                            className="input-field font-mono"
                                            placeholder={`Min ₹${minValidBid}`}
                                            value={customBid}
                                            disabled={isCurrentHighestBidder}
                                            onChange={(e) => setCustomBid(e.target.value)}
                                        />
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                            disabled={isCurrentHighestBidder}
                                        >
                                            Bid
                                        </button>
                                    </form>

                                    <button
                                        type="button"
                                        className="power-card-btn"
                                        disabled={selfPlayer?.powerUsed}
                                        onClick={onUsePower}
                                        title={
                                            is1v1
                                                ? 'Swap the active auction vault with the reserve vault'
                                                : 'Secretly peek inside the sealed vault'
                                        }
                                    >
                                        {is1v1 ? <Repeat size={16} /> : <Eye size={16} />}
                                        <span>
                                            {selfPlayer?.powerUsed
                                                ? 'Trump Used'
                                                : is1v1
                                                    ? 'Adla-Badli (Swap)'
                                                    : 'Jasoosi (Peek)'}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* STATE 3: VAULT REVEAL TRANSITION */}
                    {room.status === 'reveal' && room.revealedBox && (
                        <div className="reveal-card">
                            <div className="vault-tag">Vault Opened</div>
                            <div
                                className="vault-icon-circle"
                                style={{
                                    borderColor:
                                        room.revealedBox.type === 'bomb' || room.revealedBox.type === 'halve'
                                            ? 'var(--status-bomb)'
                                            : 'var(--status-jackpot)',
                                    color:
                                        room.revealedBox.type === 'bomb' || room.revealedBox.type === 'halve'
                                            ? 'var(--status-bomb)'
                                            : 'var(--status-jackpot)'
                                }}
                            >
                                {room.revealedBox.type === 'bomb' ? <Bomb size={30} /> : <Sparkles size={30} />}
                            </div>
                            <h2 className="lobby-wait-title" style={{ marginBottom: '8px' }}>
                                {room.revealedBox.title}
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '14px' }}>
                                {room.outcomeSummary}
                            </p>
                            <div className="round-badge">Dealing next round in a few seconds...</div>
                        </div>
                    )}

                    {/* STATE 4: FINAL CLUB GAZETTE FRONT PAGE */}
                    {room.status === 'ended' && (
                        <GazetteCard room={room} onLeaveRoom={onLeaveRoom} addToast={addToast} />
                    )}
                </section>
            </main>

            {/* Right Column / Mobile Drawer: Live Table Chat */}
            <TableChat
                messages={room.chatHistory || []}
                currentUserId={currentUserId}
                typingUsers={typingUsers}
                reactions={reactions}
                isOpenMobile={isChatOpenMobile}
                onCloseMobile={onCloseChatMobile}
                onSendMessage={onSendMessage}
                onTypingChange={onTypingChange}
                onSendReaction={onSendReaction}
            />
        </div>
    );
}
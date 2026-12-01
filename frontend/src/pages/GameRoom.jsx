import { useState, useEffect } from 'react';
import {
    Copy,
    Play,
    Timer,
    Eye,
    Repeat,
    Crown,
    MessageSquare,
    LogOut,
    Share2,
    Package,
    Volume2,
    VolumeX
} from 'lucide-react';
import TableChat from '../components/TableChat';
import GazetteCard from '../components/GazetteCard';
import InventoryDrawer from '../components/InventoryDrawer';
import soundEngine from '../utils/soundEngine';
import './GameRoom.css';

/**
 * Primary Live Auction Arena.
 * Handles Lobby Waiting Room, Active Bidding Table, Vault Reveal, and Final Standings.
 */
export default function GameRoom({
    room,
    currentUserId,
    secretPeek,
    roundRevealData,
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
    const [isInventoryOpen, setIsInventoryOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());

    const selfPlayer = room.players.find((p) => p.id === currentUserId);
    const isHost = room.hostId === currentUserId;
    const is1v1 = room.mode === '1v1';
    const isCurrentHighestBidder = room.roundData?.highestBidderId === currentUserId;
    const [revealCountdown, setRevealCountdown] = useState(7);

    useEffect(() => {
        if (!roundRevealData) return;
        const resetTimer = setTimeout(() => setRevealCountdown(7), 0);
        const interval = setInterval(() => {
            setRevealCountdown((c) => Math.max(1, c - 1));
        }, 1000);
        return () => {
            clearTimeout(resetTimer);
            clearInterval(interval);
        };
    }, [roundRevealData]);

    const handleToggleMute = () => {
        const nextMuted = soundEngine.setMuted(!isMuted);
        setIsMuted(nextMuted);
        if (!nextMuted) {
            soundEngine.unlock();
            soundEngine.playBidTap();
        }
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(room.roomCode);
        addToast(`Invite code ${room.roomCode} copied to clipboard!`, 'success');
    };

    const handleShareInvite = async () => {
        const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Join HeraPheri Club Table',
                    text: `Join my private auction table #${room.roomCode} on HeraPheri Club!`,
                    url: inviteUrl
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }
        navigator.clipboard.writeText(inviteUrl);
        addToast('Invite link copied to clipboard!', 'success');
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
        <div className="arena-layout" onPointerDown={() => soundEngine.unlock()}>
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
            <main className={`arena-main ${isChatOpenMobile ? 'sheet-open' : ''}`}>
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

                        <button
                            type="button"
                            className="btn-secondary share-invite-btn"
                            onClick={handleShareInvite}
                            title="Share invite link"
                        >
                            <Share2 size={14} />
                            <span>Share invite</span>
                        </button>

                        <span className="round-badge">
                            {room.status === 'lobby'
                                ? `${room.mode.toUpperCase()} • ${room.players.length}/${room.maxPlayers} SEATED • ${room.totalRounds} ROUNDS${room.roundSeconds ? ` • ${room.roundSeconds}s` : ''}`
                                : `ROUND ${room.currentRound} OF ${room.totalRounds}`}
                        </span>
                    </div>

                    <div className="topbar-actions">
                        <button
                            type="button"
                            className="topbar-icon-btn"
                            onClick={() => setIsInventoryOpen(true)}
                            title="Mera Maal (Won Lots & P&L)"
                        >
                            <Package size={16} color="var(--accent-brass)" />
                            <span className="topbar-btn-label">Mera Maal</span>
                            <span className="inventory-count-badge">
                                {selfPlayer?.boxesWon?.length || 0}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`topbar-icon-btn ${isMuted ? 'is-muted' : ''}`}
                            onClick={handleToggleMute}
                            title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                            aria-label={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                        >
                            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} color="var(--accent-brass)" />}
                        </button>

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
                        const selfRemaining =
                            isSelf && isLeading
                                ? Math.max(0, player.cash - room.roundData.highestBid)
                                : null;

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
                                {selfRemaining !== null && (
                                    <div className="seat-remaining">
                                        Left: ₹{selfRemaining.toLocaleString('en-IN')}
                                    </div>
                                )}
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

                                <div className="hud-user-balance">
                                    <div className="bid-readout-label">
                                        {isCurrentHighestBidder ? 'Bacha Hua Balance' : 'Your Balance'}
                                    </div>
                                    <div className="hud-balance-amount font-mono">
                                        ₹{(isCurrentHighestBidder
                                            ? Math.max(0, (selfPlayer?.cash || 0) - room.roundData.highestBid)
                                            : (selfPlayer?.cash || 0)
                                        ).toLocaleString('en-IN')}
                                    </div>
                                    {isCurrentHighestBidder && (
                                        <div className="hud-balance-note">
                                            (₹{room.roundData.highestBid.toLocaleString('en-IN')} bid mein laga hai)
                                        </div>
                                    )}
                                </div>

                                <div className={`timer-box ${room.roundData.timeLeft <= 8 ? 'urgent' : ''}`}>
                                    <Timer size={22} />
                                    <span>{String(room.roundData.timeLeft).padStart(2, '0')}s</span>
                                </div>
                            </div>

                            {/* Item Lot Cards */}
                            <div className="vault-stage">
                                {(room.roundData.items && room.roundData.items.length > 0
                                    ? room.roundData.items
                                    : [room.roundData.item || { name: 'Auction Lot', icon: '📦', basePrice: 1000, clue: 'Shandar deal hai!' }]
                                ).map((lotItem, idx) => {
                                    const isActiveLot = (room.roundData.selectedItemIndex ?? room.roundData.selectedBoxIndex ?? 0) === idx;
                                    const label = is1v1 ? (idx === 0 ? 'LOT A' : 'LOT B') : 'TONIGHT’S LOT';

                                    return (
                                        <div
                                            key={idx}
                                            className={`vault-card item-card ${isActiveLot ? 'active-target' : 'inactive-target'}`}
                                        >
                                            <span className="vault-tag">
                                                {isActiveLot ? `${label} • ON AUCTION` : `${label} • RESERVE`}
                                            </span>
                                            <div className="item-icon-display">
                                                <span className="item-emoji">{lotItem.icon || '📦'}</span>
                                            </div>
                                            <h3 className="vault-title item-title">{lotItem.name}</h3>
                                            <div className="item-market-price">
                                                <span className="market-price-label">Market Price:</span>
                                                <strong className="market-price-val font-mono">₹{(lotItem.basePrice || 0).toLocaleString('en-IN')}</strong>
                                            </div>
                                            <div className="item-seller-clue">
                                                <span className="clue-tag">Seller Clue:</span>
                                                <p className="clue-text">"{lotItem.clue}"</p>
                                            </div>
                                            <p className="vault-subtitle">
                                                {isActiveLot
                                                    ? 'Highest bidder when the clock hits 00s claims this lot.'
                                                    : 'Held in reserve unless a Swap card is played.'}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Chat Ticker when chat is closed */}
                            {!isChatOpenMobile && room.chatHistory && room.chatHistory.length > 0 && (
                                <div
                                    className="chat-ticker"
                                    onClick={onOpenChatMobile}
                                    role="button"
                                    tabIndex={0}
                                    aria-label="Recent messages. Tap to open chat."
                                >
                                    {room.chatHistory.slice(-2).map((msg) => (
                                        <div key={msg.id} className="chat-ticker-line">
                                            <span className="chat-ticker-sender">
                                                {msg.type === 'system' ? '📢' : `${msg.senderName}:`}
                                            </span>
                                            <span className="chat-ticker-text">{msg.text}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Confidential Insider Leak Banner (Only shown if this player is an insider or peeked) */}
                            {secretPeek && (secretPeek.conditionLabel || secretPeek.box) && (
                                <div className="insider-slip" role="status">
                                    <div>
                                        <div className="insider-slip-label">
                                            <Eye size={14} />
                                            <span>
                                                Confidential Insider Intel{' '}
                                                {is1v1 ? `(Lot ${secretPeek.itemIndex === 0 || secretPeek.boxIndex === 0 ? 'A' : 'B'})` : ''}
                                            </span>
                                        </div>
                                        <div className="insider-slip-content">
                                            {secretPeek.item ? `${secretPeek.item.name}: ` : ''}
                                            <strong style={{ color: 'var(--accent-brass)' }}>
                                                {secretPeek.conditionLabel || secretPeek.box?.title}
                                            </strong>
                                            {secretPeek.box?.description && !secretPeek.conditionLabel ? ` — ${secretPeek.box.description}` : ''}
                                        </div>
                                    </div>
                                    <span className="vault-tag" style={{ marginBottom: 0 }}>
                                        INSIDER SLIP
                                    </span>
                                </div>
                            )}

                            {/* Bidding Controls & One-Time Power Card */}
                            <div className="bidding-console">
                                <div className="console-balance-bar">
                                    <div className="console-balance-item">
                                        <span className="balance-label">Total Cash:</span>
                                        <span className="balance-value font-mono">
                                            ₹{(selfPlayer?.cash || 0).toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                    {isCurrentHighestBidder ? (
                                        <div className="console-balance-item remaining-highlight">
                                            <span className="balance-label">Bacha Hua Balance:</span>
                                            <span className="balance-value font-mono">
                                                ₹{Math.max(0, (selfPlayer?.cash || 0) - room.roundData.highestBid).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    ) : customBid && Number(customBid) >= minValidBid && Number(customBid) <= (selfPlayer?.cash || 0) ? (
                                        <div className="console-balance-item remaining-preview">
                                            <span className="balance-label">Bid ke baad bachega:</span>
                                            <span className="balance-value font-mono">
                                                ₹{((selfPlayer?.cash || 0) - Number(customBid)).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    ) : null}
                                </div>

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
                                            marginBottom: '8px'
                                        }}
                                        role="status"
                                    >
                                        <span>Highest bid aapki hai (₹{room.roundData.highestBid.toLocaleString('en-IN')})! </span>
                                        <span style={{ color: '#fff', marginLeft: '6px' }}>
                                            Bacha hua balance: <strong>₹{Math.max(0, (selfPlayer?.cash || 0) - room.roundData.highestBid).toLocaleString('en-IN')}</strong>
                                        </span>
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

                    {/* STATE 3: LOT REVEAL TRANSITION */}
                    {room.status === 'reveal' && (
                        <div className="reveal-card">
                            <div className="vault-tag">Lot Revealed</div>
                            <div
                                className="vault-icon-circle"
                                style={{
                                    borderColor:
                                        room.revealedBox?.type === 'bomb' || (room.revealedBox?.value < 0)
                                            ? 'var(--status-bomb)'
                                            : 'var(--status-jackpot)',
                                    color:
                                        room.revealedBox?.type === 'bomb' || (room.revealedBox?.value < 0)
                                            ? 'var(--status-bomb)'
                                            : 'var(--status-jackpot)'
                                }}
                            >
                                <span style={{ fontSize: '2.4rem' }}>{room.roundData?.item?.icon || '📦'}</span>
                            </div>
                            <h2 className="lobby-wait-title" style={{ marginBottom: '8px' }}>
                                {room.roundData?.item?.name || room.revealedBox?.title}
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '14px' }}>
                                {room.outcomeSummary}
                            </p>
                            <div className="round-badge">Dealing next round in a few seconds...</div>

                            {!isChatOpenMobile && room.chatHistory && room.chatHistory.length > 0 && (
                                <div
                                    className="chat-ticker"
                                    onClick={onOpenChatMobile}
                                    role="button"
                                    tabIndex={0}
                                    aria-label="Recent messages. Tap to open chat."
                                >
                                    {room.chatHistory.slice(-2).map((msg) => (
                                        <div key={msg.id} className="chat-ticker-line">
                                            <span className="chat-ticker-sender">
                                                {msg.type === 'system' ? '📢' : `${msg.senderName}:`}
                                            </span>
                                            <span className="chat-ticker-text">{msg.text}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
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

            {/* FEATURE 1: Full-Screen Round Reveal Overlay */}
            {roundRevealData && (
                <div
                    className={`round-reveal-overlay ${(roundRevealData.net !== undefined ? roundRevealData.net >= 0 : roundRevealData.vaultType === 'jackpot') ? 'type-jackpot' : 'type-bomb'}`}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Round Lot Reveal"
                >
                    <div className="reveal-vault-stage">
                        <div className="reveal-vault-doors">
                            <div className="vault-door vault-door-left" />
                            <div className="vault-door vault-door-right" />
                            <div className={`vault-content-glow ${(roundRevealData.net !== undefined ? roundRevealData.net >= 0 : roundRevealData.vaultType === 'jackpot') ? 'glow-jackpot' : 'glow-bomb'}`}>
                                <div className="vault-content-icon">
                                    {roundRevealData.item?.icon || ((roundRevealData.net !== undefined ? roundRevealData.net >= 0 : roundRevealData.vaultType === 'jackpot') ? '🤑' : '💣')}
                                </div>
                                <div className="vault-type-badge">
                                    {roundRevealData.item?.name || 'LOT REVEALED'}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="reveal-lot-details">
                        <div className="reveal-condition-badge">
                            Condition: <strong>{roundRevealData.conditionLabel || 'Verified'}</strong>
                        </div>
                        {roundRevealData.net !== undefined && (
                            <div className={`reveal-net-badge ${roundRevealData.net >= 0 ? 'profit' : 'loss'}`}>
                                {roundRevealData.net >= 0
                                    ? `Net Profit: +₹${roundRevealData.net.toLocaleString('en-IN')}`
                                    : `Net Loss: -₹${Math.abs(roundRevealData.net).toLocaleString('en-IN')}`}
                            </div>
                        )}
                    </div>

                    <div className="gazette-strip-container">
                        <div className="gazette-strip-bar">
                            <div className="gazette-strip-header">★ HERA PHERI GAZETTE FLASH ★</div>
                            <h2 className="gazette-strip-headline">"{roundRevealData.headline}"</h2>
                            <div className="gazette-strip-meta">
                                <span>Winner: <strong>{roundRevealData.winnerAlias}</strong></span>
                                {roundRevealData.trueValue !== undefined && (
                                    <>
                                        <span>•</span>
                                        <span>True Value: ₹{roundRevealData.trueValue.toLocaleString('en-IN')}</span>
                                    </>
                                )}
                                {roundRevealData.net !== undefined && (
                                    <>
                                        <span>•</span>
                                        <span className={roundRevealData.net >= 0 ? 'net-profit-text' : 'net-loss-text'}>
                                            Net: {roundRevealData.net >= 0 ? '+' : '-'}₹{Math.abs(roundRevealData.net).toLocaleString('en-IN')}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="reveal-next-round-timer">
                        {room.currentRound >= room.totalRounds
                            ? `Final Club Gazette in ${revealCountdown}s`
                            : `Next round in ${revealCountdown}s`}
                    </div>
                </div>
            )}

            {/* Mera Maal Inventory Drawer */}
            <InventoryDrawer
                isOpen={isInventoryOpen}
                onClose={() => setIsInventoryOpen(false)}
                player={selfPlayer}
            />
        </div>
    );
}
import { useState, useEffect } from 'react';
import { Crown, Users, Swords, ArrowRight, Newspaper, ShieldAlert, HelpCircle } from 'lucide-react';
import { verifyRoomCode, fetchRecentMatches } from '../services/api';
import ProductTour from '../components/ProductTour';
import PwaInstallBanner from '../components/PwaInstallBanner';
import './HomeLobby.css';

/**
 * Entry Lounge where players set their display name, host a 1v1 or Group room,
 * or join an existing room using a 4-character invite code.
 */
export default function HomeLobby({ onCreateRoom, onJoinRoom, addToast }) {
    const [playerName, setPlayerName] = useState('');
    const [selectedMode, setSelectedMode] = useState('group');
    const [selectedRoundSeconds, setSelectedRoundSeconds] = useState(20);
    const [roomCodeInput, setRoomCodeInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [recentMatches, setRecentMatches] = useState([]);
    const [isTourOpen, setIsTourOpen] = useState(() => {
        return !localStorage.getItem('herapheri_tour_completed');
    });

    const ROUND_TIMER_OPTIONS = [
        { seconds: 15, label: '15s Blitz' },
        { seconds: 20, label: '20s Classic' },
        { seconds: 30, label: '30s Tactical' },
        { seconds: 45, label: '45s Deep' }
    ];

    useEffect(() => {
        // Load recent match headlines from MongoDB for the Club Gazette
        fetchRecentMatches().then((matches) => setRecentMatches(matches));
    }, []);

    const handleCloseTour = () => {
        setIsTourOpen(false);
        localStorage.setItem('herapheri_tour_completed', 'true');
    };

    const handleHostSubmit = (e) => {
        e.preventDefault();
        const cleanName = playerName.trim();
        if (cleanName.length < 2) {
            addToast('Please enter an alias of at least 2 characters.', 'error');
            return;
        }
        const parsedSeconds = Number(selectedRoundSeconds);
        if (!Number.isInteger(parsedSeconds) || parsedSeconds < 1 || parsedSeconds > 200) {
            addToast('Round timer must be a whole number between 1 and 200 seconds.', 'error');
            return;
        }
        setIsSubmitting(true);
        onCreateRoom({ playerName: cleanName, mode: selectedMode, roundSeconds: parsedSeconds }, () => {
            setIsSubmitting(false);
        });
    };

    const handleJoinSubmit = async (e) => {
        e.preventDefault();
        const cleanName = playerName.trim();
        const cleanCode = roomCodeInput.trim().toUpperCase();

        if (cleanName.length < 2) {
            addToast('Enter your player alias before joining a table.', 'error');
            return;
        }
        if (cleanCode.length !== 4) {
            addToast('Room code must be exactly 4 characters.', 'error');
            return;
        }

        try {
            setIsSubmitting(true);
            // Pre-validate room existence via REST API before opening socket room
            await verifyRoomCode(cleanCode);
            onJoinRoom({ roomCode: cleanCode, playerName: cleanName }, () => {
                setIsSubmitting(false);
            });
        } catch (err) {
            setIsSubmitting(false);
            addToast(err.message, 'error');
        }
    };

    return (
        <main className="lobby-shell">
            {/* PWA Install Banner */}
            <PwaInstallBanner />

            {/* Interactive Product Demo / Tour Modal */}
            <ProductTour isOpen={isTourOpen} onClose={handleCloseTour} />

            {/* Club Masthead */}
            <header className="club-masthead">
                <div>
                    <div className="club-kicker">
                        <Crown size={14} /> Private Auction & Bluff Syndicate
                    </div>
                    <h1 className="club-title">HeraPheri Club</h1>
                    <p className="club-subtitle">
                        Outbid rivals on sealed mystery vaults, read the insider bluffs, and walk away with the biggest purse.
                    </p>
                </div>
                <div className="club-badge">
                    <span className="status-dot" />
                    <span>Live Tables Active</span>
                </div>
            </header>

            {/* Main Entry Desk */}
            <section className="lobby-grid">
                {/* Left: Host or Join Form */}
                <div className="desk-card">
                    <div className="desk-card-header">
                        <h2 className="desk-card-title">Step Up to the Table</h2>
                        <button
                            type="button"
                            className="btn-guide-pill"
                            onClick={() => setIsTourOpen(true)}
                            title="Interactive Guide / How to Play"
                        >
                            <HelpCircle size={15} />
                            <span>How to Play</span>
                        </button>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="player-alias">
                            Your Table Alias
                        </label>
                        <input
                            id="player-alias"
                            type="text"
                            maxLength={16}
                            className="input-field"
                            placeholder="e.g., Baburao, Raju, Harshini..."
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                        />
                    </div>

                    <form onSubmit={handleHostSubmit}>
                        <div className="form-group">
                            <label className="form-label">Select Table Format</label>
                            <div className="mode-selector-grid">
                                <button
                                    type="button"
                                    className={`mode-option ${selectedMode === 'group' ? 'selected' : ''}`}
                                    onClick={() => setSelectedMode('group')}
                                >
                                    <div className="mode-option-top">
                                        <span>Group Table</span>
                                        <Users size={16} color="var(--accent-brass)" />
                                    </div>
                                    <div className="mode-option-meta">2–7 Players • 6 Rounds • Peek Card</div>
                                </button>

                                <button
                                    type="button"
                                    className={`mode-option ${selectedMode === '1v1' ? 'selected' : ''}`}
                                    onClick={() => setSelectedMode('1v1')}
                                >
                                    <div className="mode-option-top">
                                        <span>1v1 Duel</span>
                                        <Swords size={16} color="var(--accent-brass)" />
                                    </div>
                                    <div className="mode-option-meta">2 Players • 5 Rounds • Swap Card</div>
                                </button>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="custom-round-timer">
                                Round Timer (1–200s)
                            </label>
                            <div className="timer-pill-group">
                                {ROUND_TIMER_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.seconds}
                                        type="button"
                                        className={`timer-pill-option ${Number(selectedRoundSeconds) === opt.seconds ? 'selected' : ''}`}
                                        onClick={() => setSelectedRoundSeconds(opt.seconds)}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <div className="timer-custom-row">
                                <input
                                    id="custom-round-timer"
                                    type="number"
                                    min={1}
                                    max={200}
                                    className="input-field font-mono"
                                    placeholder="Custom seconds (max 200s)"
                                    value={selectedRoundSeconds}
                                    onChange={(e) => setSelectedRoundSeconds(e.target.value)}
                                />
                                <span className="timer-custom-unit">sec</span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn-primary"
                            style={{ width: '100%' }}
                            disabled={isSubmitting}
                        >
                            <span>Host New Table</span>
                            <ArrowRight size={18} />
                        </button>
                    </form>

                    <hr
                        style={{
                            border: 'none',
                            borderTop: '1px solid var(--border-subtle)',
                            margin: '24px 0'
                        }}
                    />

                    {/* Join Existing Room */}
                    <form onSubmit={handleJoinSubmit}>
                        <label className="form-label" htmlFor="room-code-input" style={{ display: 'block', marginBottom: '8px' }}>
                            Have an Invite Code?
                        </label>
                        <div className="join-row">
                            <input
                                id="room-code-input"
                                type="text"
                                maxLength={4}
                                className="input-field code-input"
                                placeholder="X9K2"
                                value={roomCodeInput}
                                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                            />
                            <button
                                type="submit"
                                className="btn-secondary"
                                disabled={isSubmitting}
                                style={{ minWidth: '140px' }}
                            >
                                Join Table
                            </button>
                        </div>
                    </form>
                </div>

                {/* Right: Club Gazette (Recent MongoDB Headlines) */}
                <aside className="side-stack">
                    <div className="desk-card">
                        <div className="desk-card-header" style={{ marginBottom: '14px' }}>
                            <h3 className="desk-card-title" style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Newspaper size={18} color="var(--accent-brass)" />
                                <span>The Club Gazette</span>
                            </h3>
                        </div>

                        {recentMatches.length === 0 ? (
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                No matches recorded yet. Host the inaugural table to make tomorrow's front page.
                            </p>
                        ) : (
                            <div className="gazette-list">
                                {recentMatches.map((match) => (
                                    <article key={match._id} className="gazette-item">
                                        <div>{match.headline}</div>
                                        <div className="gazette-meta">
                                            <span>ROOM #{match.roomCode}</span>
                                            <span>{match.mode.toUpperCase()}</span>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="desk-card" style={{ padding: '20px 24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '6px' }}>
                            <ShieldAlert size={17} color="var(--accent-brass)" />
                            <span>House Rule #1</span>
                        </div>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                            At least one player at the table secretly knows what is inside the vault. Watch the chat—insiders often bid high on bombs to bait greedy rivals.
                        </p>
                    </div>
                </aside>
            </section>

            {/* Bottom 3-Step Briefing */}
            <section className="rules-strip" aria-label="How to Play">
                <div className="rule-tile">
                    <div className="rule-step">01 / INSIDER LEAK</div>
                    <div className="rule-heading">Asymmetric Intel</div>
                    <p className="rule-desc">
                        Every round, select insiders peek inside the sealed vault while others bid blind.
                    </p>
                </div>
                <div className="rule-tile">
                    <div className="rule-step">02 / LIVE AUCTION</div>
                    <div className="rule-heading">20-Second Bidding War</div>
                    <p className="rule-desc">
                        Raise the stakes before the hammer drops. Last-second bids reset the clock to 8s.
                    </p>
                </div>
                <div className="rule-tile">
                    <div className="rule-step">03 / TRUMP CARD</div>
                    <div className="rule-heading">One-Time Power Play</div>
                    <p className="rule-desc">
                        Use your single-use Peek or Swap card mid-auction to flip the table's fate.
                    </p>
                </div>
            </section>

            {/* Vintage Club Creator Plaque */}
            <footer className="club-creator-plaque">
                <span className="plaque-ornament" aria-hidden="true">◆</span>
                <span>
                    Crafted &amp; Engineered by <strong className="plaque-author">Rohit</strong>
                </span>
                <span className="plaque-ornament" aria-hidden="true">◆</span>
            </footer>
        </main>
    );
}
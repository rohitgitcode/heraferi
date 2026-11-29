import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Award, Bomb, Coins, Crown, Flame, Share2 } from 'lucide-react';
import './GazetteCard.css';

/**
 * Vintage Mumbai evening newspaper front-page card rendered at match completion.
 * Supports exporting the front page as a WhatsApp-ready PNG via html2canvas.
 */
export default function GazetteCard({ room, onLeaveRoom, addToast }) {
  const gazetteRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);

  const champion = room.players?.[0];
  const formattedDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const headlineText =
    room.rivalryHeadline ||
    (champion
      ? `${champion.name} swept Table #${room.roomCode} with ₹${champion.cash.toLocaleString('en-IN')}!`
      : `Final Ledger Sealed for Table #${room.roomCode}`);

  const awards = room.awards || [];

  const getAwardMeta = (title) => {
    const lower = title.toLowerCase();
    if (lower.includes('bomb')) {
      return { className: 'award-bomb', icon: <Bomb size={15} /> };
    }
    if (lower.includes('bluffer')) {
      return { className: 'award-bluff', icon: <Flame size={15} /> };
    }
    if (lower.includes('fool')) {
      return { className: 'award-fool', icon: <Coins size={15} /> };
    }
    return { className: '', icon: <Award size={15} /> };
  };

  const triggerPngDownload = (dataUrl, fileName) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShareOrDownload = async () => {
    if (!gazetteRef.current || isExporting) return;

    const fileName = `herapheri-gazette-${room.roomCode}.png`;

    try {
      setIsExporting(true);
      const canvas = await html2canvas(gazetteRef.current, {
        scale: 2,
        backgroundColor: '#0f1115',
        useCORS: true
      });

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) {
        throw new Error('Failed to generate PNG image.');
      }

      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'The Club Gazette — HeraPheri Club',
            text: headlineText,
            files: [file]
          });
          addToast('Gazette front page shared!', 'success');
          return;
        } catch (shareErr) {
          // If the user cancelled the share sheet, do not force an extra download
          if (shareErr?.name === 'AbortError') return;
        }
      }

      const dataUrl = canvas.toDataURL('image/png');
      triggerPngDownload(dataUrl, fileName);
      addToast('Gazette card downloaded as PNG!', 'success');
    } catch {
      addToast('Unable to export Gazette card. Please try again.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="gazette-wrapper">
      <article ref={gazetteRef} className="gazette-sheet" aria-label="The Club Gazette Front Page">
        <header className="gazette-masthead">
          <div className="gazette-dateline">
            <span>{formattedDate}</span>
            <span>MUMBAI EVENING EDITION</span>
            <span>
              ROOM #{room.roomCode} • {room.mode?.toUpperCase()}
            </span>
          </div>
          <h2 className="gazette-paper-title">The Club Gazette</h2>
          <div className="gazette-paper-sub">HeraPheri Club • Official Syndicate Dispatch</div>
        </header>

        <section className="gazette-lead">
          <span className="gazette-breaking-tag">Front Page Exclusive</span>
          <h3 className="gazette-headline">{headlineText}</h3>
        </section>

        <section className="gazette-standings" aria-label="Final Purse Standings">
          <div className="gazette-section-label">Final Purse Ledger</div>
          {(room.players || []).map((player, index) => (
            <div key={player.id} className={`gazette-standing-row ${index === 0 ? 'rank-1' : ''}`}>
              <div className="gazette-player-left">
                <span className="gazette-rank-num">#{index + 1}</span>
                <span className="gazette-player-name">{player.name}</span>
                {index === 0 && <Crown size={16} color="var(--accent-brass)" />}
              </div>
              <span className="gazette-player-cash">₹{player.cash.toLocaleString('en-IN')}</span>
            </div>
          ))}
        </section>

        {awards.length > 0 && (
          <section className="gazette-awards-section" aria-label="Syndicate Citations and Awards">
            <div className="gazette-section-label">Syndicate Comedy Citations</div>
            <div className="gazette-awards-grid">
              {awards.map((award, idx) => {
                const meta = getAwardMeta(award.title);
                return (
                  <div key={`${award.title}-${idx}`} className={`gazette-award-badge ${meta.className}`}>
                    <div className="gazette-award-top">
                      {meta.icon}
                      <span>{award.title}</span>
                    </div>
                    <div className="gazette-award-winner">{award.playerName}</div>
                    <p className="gazette-award-reason">{award.reason}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <footer className="gazette-footer-stamp">
          <span className="gazette-press-credit">
            PRINTED AT HERAPHERI PRESS • ENGINEERED BY ROHIT
          </span>
          <span>{room.totalRounds} ROUNDS CONCLUDED</span>
        </footer>
      </article>

      <div className="gazette-actions">
        <button
          type="button"
          className="btn-primary"
          onClick={handleShareOrDownload}
          disabled={isExporting}
        >
          <Share2 size={17} />
          <span>{isExporting ? 'Generating PNG...' : 'Download / Share Gazette Card'}</span>
        </button>

        <button type="button" className="btn-secondary" onClick={onLeaveRoom}>
          Return to Club Lounge
        </button>
      </div>
    </div>
  );
}

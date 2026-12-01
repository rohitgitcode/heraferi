import { useState } from 'react';
import { Eye, Gavel, Sparkles, Swords, X, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import './ProductTour.css';

const TOUR_STEPS = [
  {
    step: '01 / WELCOME',
    title: 'Welcome to HeraPheri Club',
    icon: <Sparkles size={28} />,
    desc: 'HeraPheri Club is a high-stakes auction where players bid on sealed mystery vaults. But beware: some vaults contain massive Jackpots, while others hide devastating Bombs (-₹700)!',
    tip: '💡 Goal: Outsmart rivals, survive the traps, and finish all rounds with the highest cash purse.'
  },
  {
    step: '02 / ASYMMETRIC INTEL',
    title: 'The Insider Advantage',
    icon: <Eye size={28} />,
    desc: 'Every round, secret "Insiders" are chosen randomly who can see what is inside the vault. Everyone else bids completely blind!',
    tip: '🕵️ Watch the table chat: Insiders will bluff, hype up bombs, or pretend a treasure is garbage.'
  },
  {
    step: '03 / LIVE BIDDING WAR',
    title: 'Place Bids & Anti-Snipe',
    icon: <Gavel size={28} />,
    desc: 'Use quick increment buttons (+₹50, +₹100) or enter a custom bid before the 20s clock hits 00s. You cannot bid twice in a row—someone must outbid you first.',
    tip: '⏱️ Anti-Snipe Rule: Any bid in the last 16 seconds immediately resets the clock to 16s!'
  },
  {
    step: '04 / POWER TRUMP CARDS',
    title: 'Adla-Badli & Jasoosi',
    icon: <Swords size={28} />,
    desc: 'Each player has 1 single-use Trump Card per match. In 1v1, use Swap to divert an active vault. In Group games, use Peek to secretly view the contents!',
    tip: '🃏 Save your power card for late rounds when purses are high.'
  }
];

export default function ProductTour({ isOpen, onClose }) {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const current = TOUR_STEPS[currentStep];
  const isLast = currentStep === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  return (
    <div className="tour-backdrop" role="dialog" aria-modal="true" aria-label="Game Product Tour">
      <div className="tour-card">
        <div className="tour-header">
          <span className="tour-step-badge">{current.step}</span>
          <button type="button" className="tour-close-btn" onClick={onClose} aria-label="Close tour">
            <X size={18} />
          </button>
        </div>

        <div className="tour-visual">{current.icon}</div>

        <div className="tour-body">
          <h3 className="tour-title">{current.title}</h3>
          <p className="tour-desc">{current.desc}</p>
          <div className="tour-tip">{current.tip}</div>
        </div>

        <div className="tour-dots">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`tour-dot ${idx === currentStep ? 'active' : ''}`}
            />
          ))}
        </div>

        <div className="tour-actions">
          {currentStep > 0 ? (
            <button type="button" className="btn-secondary" onClick={handlePrev} style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
              <ArrowLeft size={15} /> Prev
            </button>
          ) : (
            <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
              Skip
            </button>
          )}

          <button type="button" className="btn-primary" onClick={handleNext} style={{ padding: '9px 18px', fontSize: '0.88rem' }}>
            <span>{isLast ? 'Got it! Let’s Play' : 'Next Step'}</span>
            {isLast ? <Check size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}

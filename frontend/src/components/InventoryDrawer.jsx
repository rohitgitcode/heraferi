import { Package, X } from 'lucide-react';
import './InventoryDrawer.css';

/**
 * Displays the current player's won lots ("Mera Maal") and running net P&L.
 */
export default function InventoryDrawer({ isOpen, onClose, player }) {
  if (!isOpen) return null;

  const items = player?.boxesWon || [];
  const totalSpent = player?.stats?.totalSpent || 0;
  const totalNet = items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  return (
    <div
      className="inventory-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Mera Maal Inventory"
      onClick={onClose}
    >
      <aside className="inventory-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="inventory-header">
          <div className="inventory-title-group">
            <Package size={18} color="var(--accent-brass)" />
            <h2 className="inventory-title">Mera Maal ({items.length})</h2>
          </div>
          <button
            type="button"
            className="inventory-close-btn"
            onClick={onClose}
            aria-label="Close inventory"
          >
            <X size={18} />
          </button>
        </header>

        <div className="inventory-summary-grid">
          <div className="inventory-stat-card">
            <div className="inventory-stat-label">Items Won</div>
            <div className="inventory-stat-val">{items.length}</div>
          </div>
          <div className="inventory-stat-card">
            <div className="inventory-stat-label">Total Spent</div>
            <div className="inventory-stat-val">₹{totalSpent.toLocaleString('en-IN')}</div>
          </div>
          <div className="inventory-stat-card">
            <div className="inventory-stat-label">Net P&amp;L</div>
            <div className={`inventory-stat-val ${totalNet >= 0 ? 'profit' : 'loss'}`}>
              {totalNet >= 0 ? `+₹${totalNet.toLocaleString('en-IN')}` : `-₹${Math.abs(totalNet).toLocaleString('en-IN')}`}
            </div>
          </div>
        </div>

        <div className="inventory-list">
          {items.length === 0 ? (
            <div className="inventory-empty">
              <Package size={32} color="var(--text-muted)" />
              <p>Abhi tak koi maal nahi khareeda! Auction jeeto aur yahan apna hisab dekho.</p>
            </div>
          ) : (
            [...items].reverse().map((lot, idx) => {
              const netVal = Number(lot.value) || 0;
              const isProfit = netVal >= 0;

              return (
                <article
                  key={`${lot.title}-${idx}`}
                  className={`inventory-lot-card ${isProfit ? 'lot-profit' : 'lot-loss'}`}
                >
                  <div className="inventory-lot-top">
                    <div className="inventory-lot-identity">
                      <span className="inventory-lot-icon">{lot.icon || '📦'}</span>
                      <span className="inventory-lot-name">{lot.title}</span>
                    </div>
                    <span className={`inventory-net-pill ${isProfit ? 'profit' : 'loss'}`}>
                      {isProfit
                        ? `+₹${netVal.toLocaleString('en-IN')}`
                        : `-₹${Math.abs(netVal).toLocaleString('en-IN')}`}
                    </span>
                  </div>

                  {lot.conditionLabel && (
                    <div className="inventory-lot-condition">{lot.conditionLabel}</div>
                  )}

                  <div className="inventory-lot-meta">
                    <span>{lot.round ? `Round #${lot.round}` : 'Auction Lot'}</span>
                    {lot.bidPaid !== undefined && (
                      <span>
                        Paid ₹{lot.bidPaid.toLocaleString('en-IN')} • Value ₹
                        {(lot.trueValue ?? 0).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Search } from "lucide-react";

export default function Header() {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="header">

      <div className="header-search">
        <Search size={15} className="search-icon" />
        <input placeholder="Search projects, clients…" />
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="header-icon-btn"
          aria-label="Notifications"
          onClick={() => setShowNotifications((prev) => !prev)}
        >
          <Bell size={18} />
        </button>
        {showNotifications && (
          <div className="absolute right-16 top-16 z-50 w-72 rounded-2xl border border-slate-800 bg-slate-950 p-4 shadow-2xl">
            <div className="mb-3 text-sm font-semibold text-white">Quick links</div>
            <div className="space-y-2 text-sm text-gray-300">
              <Link to="/projects" className="block rounded-lg px-3 py-2 transition hover:bg-slate-800" onClick={() => setShowNotifications(false)}>
                Open Projects
              </Link>
              <Link to="/payments" className="block rounded-lg px-3 py-2 transition hover:bg-slate-800" onClick={() => setShowNotifications(false)}>
                Review Payments
              </Link>
              <Link to="/calendar" className="block rounded-lg px-3 py-2 transition hover:bg-slate-800" onClick={() => setShowNotifications(false)}>
                View Calendar
              </Link>
            </div>
          </div>
        )}
        <div className="header-avatar">B</div>
      </div>

    </header>
  );
}
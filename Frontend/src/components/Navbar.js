import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getSearchHistory, clearSearchHistory,
  getCart, getWishlist,
  getPriceDropNotifications, markNotificationsRead
} from "../Utils/userStore";
import "./Navbar.css";

// Category config — each has a label and a dedicated page route
const CATEGORIES = [
  { label: "👕 Fashion",      route: "/category/fashion" },
  { label: "📱 Electronics",  route: "/category/electronics" },
  { label: "👟 Footwear",     route: "/category/footwear" },
  { label: "🛍️ Accessories",  route: "/category/accessories" },
  { label: "🏠 Home & Living",route: "/category/home" },
  { label: "💄 Beauty",       route: "/category/beauty" },
];

function Navbar() {
  const [user, setUser]               = useState(null);
  const [query, setQuery]             = useState("");
  const [minPrice, setMinPrice]       = useState("");
  const [maxPrice, setMaxPrice]       = useState("");
  const [showCatDrop, setShowCatDrop] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showPriceFilter, setShowPriceFilter] = useState(false);
  const [showNotifs, setShowNotifs]   = useState(false);
  const [history, setHistory]         = useState([]);
  const [cartCount, setCartCount]     = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const historyRef = useRef(null);
  const notifRef   = useRef(null);
  const navigate   = useNavigate();

  const loadUser = () => {
    const d = localStorage.getItem("loggedInUser");
    setUser(d ? JSON.parse(d) : null);
  };

  const refreshCounts = () => {
    setCartCount(getCart().length);
    setWishlistCount(getWishlist().length);
    const n = getPriceDropNotifications();
    setNotifications(n);
    setUnreadCount(n.filter(x => !x.read).length);
    setHistory(getSearchHistory());
  };

  useEffect(() => {
    loadUser(); refreshCounts();
    ["userChanged","cartChanged","wishlistChanged","notificationsChanged"].forEach(e => {
      window.addEventListener(e, loadUser);
      window.addEventListener(e, refreshCounts);
    });
    return () => {
      ["userChanged","cartChanged","wishlistChanged","notificationsChanged"].forEach(e => {
        window.removeEventListener(e, loadUser);
        window.removeEventListener(e, refreshCounts);
      });
    };
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (historyRef.current && !historyRef.current.contains(e.target)) setShowHistory(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    let url = `/?q=${encodeURIComponent(query)}`;
    if (minPrice) url += `&minPrice=${minPrice}`;
    if (maxPrice) url += `&maxPrice=${maxPrice}`;
    navigate(url);
    setShowHistory(false);
  };

  const handleHistoryClick = (q) => {
    setQuery(q);
    navigate(`/?q=${encodeURIComponent(q)}`);
    setShowHistory(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedInUser");
    window.dispatchEvent(new Event("userChanged"));
  };

  const handleOpenNotifs = () => {
    setShowNotifs(v => !v);
    if (!showNotifs) {
      markNotificationsRead();
      setUnreadCount(0);
    }
  };

  const getInitial = (name) => name ? name.charAt(0).toUpperCase() : "U";

  return (
    <nav className="navbar">

      {/* LOGO */}
      <div className="nav-left">
        <Link to="/" className="logo">
          <div className="logo-icon">🛒</div>
          <div className="logo-text">Smart<strong>Compare</strong></div>
        </Link>
      </div>

      {/* SEARCH */}
      <div className="nav-center" ref={historyRef}>
        <form className="nav-search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search products across platforms..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => { if (history.length > 0) setShowHistory(true); }}
          />
          <button type="button" className="price-filter-btn"
            onClick={() => setShowPriceFilter(v => !v)} title="Price filter">₹</button>
          <button type="submit">🔍</button>
        </form>

        {showPriceFilter && (
          <div className="price-filter-panel">
            <span className="price-filter-label">Price (₹)</span>
            <input type="number" placeholder="Min" value={minPrice}
              onChange={e => setMinPrice(e.target.value)} className="price-input" />
            <span className="price-sep">—</span>
            <input type="number" placeholder="Max" value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)} className="price-input" />
            <button className="price-clear-btn"
              onClick={() => { setMinPrice(""); setMaxPrice(""); setShowPriceFilter(false); }}>
              Clear
            </button>
          </div>
        )}

        {showHistory && history.length > 0 && (
          <div className="search-history-panel">
            <div className="history-header">
              <span>Recent Searches</span>
              <button onClick={() => { clearSearchHistory(); setHistory([]); }}>Clear all</button>
            </div>
            {history.map((h, i) => (
              <div key={i} className="history-item" onClick={() => handleHistoryClick(h)}>
                <span className="history-icon">🕐</span><span>{h}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT */}
      <div className="nav-right">
        <Link to="/" className="nav-link">Home</Link>

        {/* CATEGORIES DROPDOWN */}
        <div className="dropdown"
          onMouseEnter={() => setShowCatDrop(true)}
          onMouseLeave={() => setShowCatDrop(false)}>
          <div className="dropdown-trigger">
            Categories <span className="dropdown-chevron">▾</span>
          </div>
          {showCatDrop && (
            <div className="dropdown-menu">
              {CATEGORIES.map((cat, i) => (
                <div key={i} onClick={() => { navigate(cat.route); setShowCatDrop(false); }}>
                  {cat.label}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="nav-divider" />

        {user ? (
          <>
            <Link to="/wishlist" className="nav-icon-btn" title="Wishlist">
              ♥{wishlistCount > 0 && <span className="nav-badge">{wishlistCount}</span>}
            </Link>
            <Link to="/cart" className="nav-icon-btn" title="Cart">
              🛒{cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
            </Link>
            <div className="nav-icon-btn notif-btn" onClick={handleOpenNotifs} ref={notifRef} title="Alerts">
              🔔{unreadCount > 0 && <span className="nav-badge notif-badge">{unreadCount}</span>}
              {showNotifs && (
                <div className="notif-panel">
                  <div className="notif-header">Price Drop Alerts</div>
                  {notifications.length === 0
                    ? <div className="notif-empty">No alerts yet.</div>
                    : notifications.slice(0, 10).map(n => (
                      <div key={n.id} className={`notif-item ${n.read ? "" : "unread"}`}>
                        <div className="notif-name">{n.name?.slice(0, 40)}...</div>
                        <div className="notif-prices">
                          <span className="notif-old">{n.oldPrice}</span>
                          <span className="notif-arrow">→</span>
                          <span className="notif-new">{n.newPrice}</span>
                          <span className="notif-save">Save ₹{n.saved?.toLocaleString()}</span>
                        </div>
                        <div className="notif-time">{n.platform?.toUpperCase()} · {new Date(n.at).toLocaleDateString()}</div>
                      </div>
                    ))
                  }
                </div>
              )}
            </div>
            <div className="nav-divider" />
            <div className="user-chip">
              <div className="user-avatar">{getInitial(user.name)}</div>
              {user.name}
            </div>
            <button className="logout-btn" onClick={handleLogout}>Sign out</button>
          </>
        ) : (
          <Link to="/login" className="login-btn">Sign in →</Link>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
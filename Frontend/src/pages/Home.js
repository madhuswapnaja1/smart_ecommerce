import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import PriceChart from "../components/PriceChart";
import PriceHistoryModal from "../components/PriceHistoryModal";
import {
  addToSearchHistory, getSearchHistory,
  addToWishlist, removeFromWishlist, isInWishlist,
  addToCart, removeFromCart, isInCart
} from "../Utils/userStore";
import "../App.css";

function Home() {
  const [query, setQuery]           = useState("");
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(false);
  const [wishlistState, setWishlistState] = useState({});
  const [cartState, setCartState]   = useState({});
  const [expandedDesc, setExpandedDesc] = useState({});
  const [historyModal, setHistoryModal] = useState(null); // { name, platform }
  const [recommendations, setRecommendations] = useState([]);
  const [recLoading, setRecLoading] = useState(false);

  const location = useLocation();

  // ── FETCH SEARCH ──
  const handleSearch = async (searchQuery = query, minPrice = null, maxPrice = null) => {
    if (!searchQuery.trim()) return;
    setLoading(true); setData(null);
    try {
      let url = `http://localhost:5000/api/search?q=${encodeURIComponent(searchQuery)}`;
      if (minPrice) url += `&minPrice=${minPrice}`;
      if (maxPrice) url += `&maxPrice=${maxPrice}`;
      const res = await fetch(url);
      const result = await res.json();
      setData(result.data);
      addToSearchHistory(searchQuery);
      window.dispatchEvent(new Event("userChanged"));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // ── FETCH AI RECOMMENDATIONS ──
  const fetchRecommendations = async () => {
    const history = getSearchHistory();
    if (history.length === 0) return;
    setRecLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ searchHistory: history })
      });
      const result = await res.json();
      if (result.success) setRecommendations(result.recommendations);
    } catch (e) { console.error(e); }
    finally { setRecLoading(false); }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    const minPrice = params.get("minPrice");
    const maxPrice = params.get("maxPrice");
    if (q) { setQuery(q); handleSearch(q, minPrice, maxPrice); }
    else { fetchRecommendations(); } // show recs on home page when no query
  }, [location.search]);

  // Sync wishlist/cart badges
  useEffect(() => {
    if (!data) return;
    const all = [...(data.amazon || []), ...(data.myntra || [])];
    const ws = {}, cs = {};
    all.forEach(item => {
      const key = `${item.name}_${item.platform}`;
      ws[key] = isInWishlist(item.name, item.platform);
      cs[key] = isInCart(item.name, item.platform);
    });
    setWishlistState(ws); setCartState(cs);
  }, [data]);

  const handleWishlist = (item) => {
    const key = `${item.name}_${item.platform}`;
    if (wishlistState[key]) { removeFromWishlist(item.name, item.platform); setWishlistState(p => ({ ...p, [key]: false })); }
    else { addToWishlist(item); setWishlistState(p => ({ ...p, [key]: true })); }
    window.dispatchEvent(new Event("wishlistChanged"));
  };

  const handleCart = (item) => {
    const key = `${item.name}_${item.platform}`;
    const params = new URLSearchParams(location.search);
    if (cartState[key]) { removeFromCart(item.name, item.platform); setCartState(p => ({ ...p, [key]: false })); }
    else { addToCart(item, params.get("q") || query); setCartState(p => ({ ...p, [key]: true })); }
    window.dispatchEvent(new Event("cartChanged"));
  };

  // ── CARD RENDERER ──
  const renderCard = (item, i, showBestBadge = false) => {
    const key = `${item.name}_${item.platform}`;
    const isBest = showBestBadge && bestPrice && item.name === bestPrice.name;
    const inW = wishlistState[key] || isInWishlist(item.name, item.platform);
    const inC = cartState[key] || isInCart(item.name, item.platform);
    const descExp = expandedDesc[key];

    return (
      <div className={`card ${isBest ? "best" : ""}`} key={i}>

        {/* WISHLIST + CART BUTTONS — on every card */}
        <div className="card-action-row">
          <button
            className={`action-icon-btn wishlist-btn ${inW ? "active" : ""}`}
            onClick={() => handleWishlist(item)}
            title={inW ? "Remove from Wishlist" : "Add to Wishlist"}
          >{inW ? "♥" : "♡"}</button>
          <button
            className={`action-icon-btn cart-btn ${inC ? "active" : ""}`}
            onClick={() => handleCart(item)}
            title={inC ? "Remove from Cart" : "Add to Cart"}
          >{inC ? "🛒✓" : "🛒+"}</button>
        </div>

        <div className="card-body">
          <div className="product-img-wrap">
            <img src={item.image} alt={item.name} className="product-img" />
          </div>
          {item.badge && <div className="product-badge">{item.badge}</div>}
          <h4>{item.name}</h4>
          <p className="price">{item.price}</p>
          {item.originalPrice && item.originalPrice !== item.price && (
            <p className="original-price">{item.originalPrice}</p>
          )}
          {item.discount && <span className="discount-tag">{item.discount}</span>}
          {item.rating && item.rating !== "N/A" && item.rating !== "No rating" && (
            <div className="card-rating">
              ⭐ {item.rating}
              {item.reviewCount && item.reviewCount !== "N/A" && (
                <span className="review-count"> ({item.reviewCount})</span>
              )}
            </div>
          )}
          {item.description && (
            <div className="product-desc">
              <p className={`desc-text ${descExp ? "expanded" : ""}`}>{item.description}</p>
              {item.description.length > 80 && (
                <button className="desc-toggle"
                  onClick={() => setExpandedDesc(p => ({ ...p, [key]: !p[key] }))}>
                  {descExp ? "Show less ▲" : "Show more ▼"}
                </button>
              )}
            </div>
          )}
          {/* Price history link */}
          <button className="history-link-btn"
            onClick={() => setHistoryModal({ name: item.name, platform: item.platform })}>
            📈 Price History
          </button>
        </div>

        <button className="buy"
          onClick={() => { if (item.link) window.open(item.link, "_blank"); else alert("Link not available"); }}>
          View on {item.platform ? item.platform.charAt(0).toUpperCase() + item.platform.slice(1) : "Platform"} →
        </button>
      </div>
    );
  };

  // Best deal
  let bestPrice = null;
  if (data) {
    const all = [...(data.amazon || []), ...(data.myntra || [])];
    if (all.length > 0) {
      bestPrice = all.reduce((min, item) => {
        const p = (s) => parseInt((s || "0").replace(/[^\d]/g, "")) || 0;
        return p(item.price) < p(min.price) ? item : min;
      }, all[0]);
    }
  }

  return (
    <div className="home">

      {/* HERO */}
      <div className="hero-banner">
        <div className="hero-badge"><span className="dot" />Live Price Comparison</div>
        <h1>Find the <span>Best Price</span><br />Across Every Platform</h1>
        <p>Real-time data from Amazon & Myntra — side by side</p>
        <div className="hero-platforms">
          <div className="platform-chip amazon"><span className="indicator" />Amazon</div>
          <div className="platform-chip myntra"><span className="indicator" />Myntra</div>
        </div>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="loading-state">
          <div className="loading-spinner" />
          <p>Scraping live prices across platforms...</p>
        </div>
      )}

      {/* BEST DEAL */}
      {bestPrice && !loading && (
        <div className="best-deal">
          <div className="section-label"><h2>🏆 Best Deal Found</h2></div>
          <div className="best-card">
            <div className="best-img-wrap" onClick={() => window.open(bestPrice.link, "_blank")}>
              <img src={bestPrice.image} alt="best-product" className="best-img" />
            </div>
            <div className="best-info">
              <div className="best-platform-tag">{bestPrice.platform?.toUpperCase()}</div>
              <h3>{bestPrice.name}</h3>
              <div className="best-price">{bestPrice.price}</div>
              {bestPrice.rating && bestPrice.rating !== "N/A" && bestPrice.rating !== "No rating" && (
                <div className="best-rating">⭐ {bestPrice.rating}</div>
              )}
              {bestPrice.description && <p className="best-description">{bestPrice.description}</p>}
              <div className="best-actions">
                <button className={`action-icon-btn wishlist-btn ${isInWishlist(bestPrice.name, bestPrice.platform) ? "active" : ""}`}
                  onClick={() => handleWishlist(bestPrice)}>♥ Wishlist</button>
                <button className={`action-icon-btn cart-btn ${isInCart(bestPrice.name, bestPrice.platform) ? "active" : ""}`}
                  onClick={() => handleCart(bestPrice)}>
                  🛒 {isInCart(bestPrice.name, bestPrice.platform) ? "In Cart" : "Add to Cart"}
                </button>
                <button className="history-link-btn"
                  onClick={() => setHistoryModal({ name: bestPrice.name, platform: bestPrice.platform })}>
                  📈 Price History
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS — with wishlist/cart on each card */}
      {data && !loading && (
        <div className="products">
          {["amazon", "myntra"].map(platform =>
            data[platform]?.length > 0 && (
              <div className="platform-section" key={platform}>
                <div className="platform-header">
                  <div className={`platform-badge ${platform}`}>{platform.toUpperCase()}</div>
                  <div className="platform-divider" />
                  <span className="platform-count">{data[platform].length} results</span>
                </div>
                <div className="grid">
                  {data[platform].map((item, i) => renderCard(item, i, true))}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* CHART */}
      {data && !loading && <PriceChart data={data} />}

      {/* AI RECOMMENDATIONS */}
      {!data && !loading && recommendations.length > 0 && (
        <div className="recommendations-section">
          <div className="section-label" style={{ padding: "50px 40px 0" }}><h2>✨ Recommended For You</h2></div>
          <p className="rec-subtitle">Based on your search history</p>
          <div className="rec-grid">
            {recommendations.map((item, i) => {
              const key = `${item.name}_${item.platform}`;
              const inW = isInWishlist(item.name, item.platform);
              const inC = isInCart(item.name, item.platform);
              return (
                <div className="card" key={i}>
                  <div className="card-action-row">
                    <button className={`action-icon-btn wishlist-btn ${inW ? "active" : ""}`}
                      onClick={() => handleWishlist(item)}>{inW ? "♥" : "♡"}</button>
                    <button className={`action-icon-btn cart-btn ${inC ? "active" : ""}`}
                      onClick={() => handleCart(item)}>{inC ? "🛒✓" : "🛒+"}</button>
                  </div>
                  <div className="card-body">
                    <div className="product-img-wrap">
                      <img src={item.image} alt={item.name} className="product-img" />
                    </div>
                    <div className={`platform-badge ${item.platform}`} style={{ marginBottom: 8, display: "inline-block" }}>
                      {item.platform?.toUpperCase()}
                    </div>
                    <h4>{item.name}</h4>
                    <p className="price">{item.price}</p>
                    {item.rating && item.rating !== "N/A" && item.rating !== "No rating" && (
                      <div className="card-rating">⭐ {item.rating}</div>
                    )}
                  </div>
                  <button className="buy" onClick={() => item.link && window.open(item.link, "_blank")}>
                    View on {item.platform?.charAt(0).toUpperCase() + item.platform?.slice(1)} →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EMPTY STATE */}
      {!data && !loading && recommendations.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>Search for any product</h3>
          <p>Compare prices instantly across Amazon & Myntra</p>
        </div>
      )}

      {/* PRICE HISTORY MODAL */}
      {historyModal && (
        <PriceHistoryModal
          name={historyModal.name}
          platform={historyModal.platform}
          onClose={() => setHistoryModal(null)}
        />
      )}
    </div>
  );
}

export default Home;
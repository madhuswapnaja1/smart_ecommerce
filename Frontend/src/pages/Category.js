import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  addToWishlist, removeFromWishlist, isInWishlist,
  addToCart, removeFromCart, isInCart,
  addToSearchHistory
} from "../Utils/userStore";
import "../App.css";
import "./Category.css";

const CATEGORY_CONFIG = {
  fashion: {
    label: "👕 Fashion",
    description: "Trending clothing, shirts, dresses & more",
    queries: [
      { label: "Shirts",   q: "shirts for men" },
      { label: "T-Shirts", q: "t-shirts" },
      { label: "Dresses",  q: "women dresses" },
      { label: "Jeans",    q: "jeans" },
      { label: "Kurta",    q: "kurta" },
      { label: "Saree",    q: "saree" },
      { label: "Jackets",  q: "jackets" },
      { label: "Hoodies",  q: "hoodies" },
    ]
  },
  electronics: {
    label: "📱 Electronics",
    description: "Mobiles, laptops, gadgets & accessories",
    queries: [
      { label: "Smartphones",   q: "smartphone" },
      { label: "Laptops",       q: "laptop" },
      { label: "Earphones",     q: "earphones" },
      { label: "Smartwatch",    q: "smartwatch" },
      { label: "Tablets",       q: "tablet" },
      { label: "Cameras",       q: "digital camera" },
      { label: "BT Speakers",   q: "bluetooth speaker" },
    ]
  },
  footwear: {
    label: "👟 Footwear",
    description: "Shoes, sneakers, sandals & more",
    queries: [
      { label: "Sneakers",     q: "sneakers" },
      { label: "Sports Shoes", q: "sports shoes" },
      { label: "Sandals",      q: "sandals" },
      { label: "Formal Shoes", q: "formal shoes" },
      { label: "Boots",        q: "boots" },
      { label: "Loafers",      q: "loafers" },
      { label: "Heels",        q: "heels" },
    ]
  },
  accessories: {
    label: "🛍️ Accessories",
    description: "Bags, wallets, belts & more",
    queries: [
      { label: "Handbags",   q: "handbag" },
      { label: "Backpacks",  q: "backpack" },
      { label: "Wallets",    q: "wallet" },
      { label: "Sunglasses", q: "sunglasses" },
      { label: "Watches",    q: "watch" },
      { label: "Belts",      q: "leather belt" },
    ]
  },
  home: {
    label: "🏠 Home & Living",
    description: "Furniture, décor, kitchen & more",
    queries: [
      { label: "Bedsheets",  q: "bedsheet" },
      { label: "Cushions",   q: "cushion covers" },
      { label: "Lamps",      q: "table lamp" },
      { label: "Curtains",   q: "curtains" },
      { label: "Wall Decor", q: "wall decor" },
      { label: "Kitchen",    q: "kitchen organizer" },
    ]
  },
  beauty: {
    label: "💄 Beauty",
    description: "Skincare, makeup, haircare & more",
    queries: [
      { label: "Moisturizer", q: "moisturizer" },
      { label: "Lipstick",    q: "lipstick" },
      { label: "Face Wash",   q: "face wash" },
      { label: "Shampoo",     q: "shampoo" },
      { label: "Perfume",     q: "perfume" },
      { label: "Serum",       q: "face serum" },
    ]
  }
};

function Category() {
  const { slug }   = useParams();
  const navigate   = useNavigate();
  const config     = CATEGORY_CONFIG[slug];

  const [activeTab, setActiveTab]         = useState(null);
  const [data, setData]                   = useState(null);
  const [filteredData, setFilteredData]   = useState(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState("");
  const [wishlistState, setWishlistState] = useState({});
  const [cartState, setCartState]         = useState({});
  const [expandedDesc, setExpandedDesc]   = useState({});

  // Price filter state — separate from navbar
  const [minPrice, setMinPrice]           = useState("");
  const [maxPrice, setMaxPrice]           = useState("");
  const [showPriceFilter, setShowPriceFilter] = useState(false);
  const [sortBy, setSortBy]               = useState("default"); // default | price_asc | price_desc | rating

  // Reset when category changes
  useEffect(() => {
    setActiveTab(null);
    setData(null);
    setFilteredData(null);
    setError("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("default");
  }, [slug]);

  // Fetch when tab clicked
  useEffect(() => {
    if (activeTab === null) return;
    fetchProducts(config.queries[activeTab].q);
  }, [activeTab]); // eslint-disable-line

  // Re-apply filter whenever data/price/sort changes
  useEffect(() => {
    if (!data) return;
    applyFilter(data);
  }, [data, minPrice, maxPrice, sortBy]); // eslint-disable-line

  const parseP = (s) => parseInt(String(s || "0").replace(/[^\d]/g, "")) || 0;
  const parseR = (r) => {
    if (!r || r === "N/A" || r === "No rating") return 0;
    const m = String(r).match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };

  const applyFilter = (rawData) => {
    const min = minPrice ? parseInt(minPrice) : null;
    const max = maxPrice ? parseInt(maxPrice) : null;

    const process = (items) => {
      let result = [...items];
      if (min) result = result.filter(i => parseP(i.price) >= min);
      if (max) result = result.filter(i => parseP(i.price) <= max);
      if (sortBy === "price_asc")  result.sort((a, b) => parseP(a.price) - parseP(b.price));
      if (sortBy === "price_desc") result.sort((a, b) => parseP(b.price) - parseP(a.price));
      if (sortBy === "rating")     result.sort((a, b) => parseR(b.rating) - parseR(a.rating));
      return result;
    };

    setFilteredData({
      amazon: process(rawData.amazon || []),
      myntra: process(rawData.myntra || []),
    });
  };

  const fetchProducts = async (q) => {
    setLoading(true); setData(null); setFilteredData(null); setError("");
    try {
      const res    = await fetch(`http://localhost:5000/api/search?q=${encodeURIComponent(q)}`);
      const result = await res.json();
      if (!result.success) throw new Error(result.message || "Search failed");
      setData(result.data);
      addToSearchHistory(q);
      // sync wishlist/cart
      const all = [...(result.data?.amazon || []), ...(result.data?.myntra || [])];
      const ws = {}, cs = {};
      all.forEach(item => { const k = `${item.name}_${item.platform}`; ws[k] = isInWishlist(item.name, item.platform); cs[k] = isInCart(item.name, item.platform); });
      setWishlistState(ws); setCartState(cs);
    } catch (e) {
      setError(e.message || "Failed to fetch. Is your backend running?");
    } finally {
      setLoading(false);
    }
  };

  const handleWishlist = (item) => {
    const k = `${item.name}_${item.platform}`;
    if (wishlistState[k]) { removeFromWishlist(item.name, item.platform); setWishlistState(p => ({ ...p, [k]: false })); }
    else                   { addToWishlist(item);                          setWishlistState(p => ({ ...p, [k]: true })); }
    window.dispatchEvent(new Event("wishlistChanged"));
  };

  const handleCart = (item) => {
    const k = `${item.name}_${item.platform}`;
    const q = activeTab !== null ? config.queries[activeTab].q : "";
    if (cartState[k]) { removeFromCart(item.name, item.platform); setCartState(p => ({ ...p, [k]: false })); }
    else              { addToCart(item, q);                        setCartState(p => ({ ...p, [k]: true })); }
    window.dispatchEvent(new Event("cartChanged"));
  };

  const clearFilter = () => { setMinPrice(""); setMaxPrice(""); setSortBy("default"); };

  const hasFilter  = minPrice || maxPrice || sortBy !== "default";
  const displayData = filteredData || data;
  const hasProducts = displayData && (displayData.amazon?.length > 0 || displayData.myntra?.length > 0);
  const totalCount  = ((displayData?.amazon?.length || 0) + (displayData?.myntra?.length || 0));

  if (!config) {
    return (
      <div className="cat-page">
        <div className="empty-state">
          <div className="empty-icon">❓</div>
          <h3>Category not found</h3>
          <button className="wl-back-btn" onClick={() => navigate("/")}>Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="cat-page">

      {/* HEADER */}
      <div className="cat-header">
        <h1>{config.label}</h1>
        <p>{config.description}</p>
      </div>

      {/* TABS */}
      <div className="cat-tabs-bar">
        <div className="cat-tabs">
          {config.queries.map((item, i) => (
            <button key={i} className={`cat-tab ${activeTab === i ? "active" : ""}`}
              onClick={() => setActiveTab(i)}>
              {item.label}
            </button>
          ))}
        </div>

        {/* FILTER CONTROLS — only shown after a tab is selected */}
        {activeTab !== null && (
          <div className="cat-filter-controls">
            <button className={`cat-filter-btn ${showPriceFilter ? "active" : ""}`}
              onClick={() => setShowPriceFilter(v => !v)}>
              ₹ Price Filter {hasFilter ? "•" : ""}
            </button>
            <select className="cat-sort-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="default">Sort: Default</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
              <option value="rating">Rating: Best First</option>
            </select>
            {hasFilter && (
              <button className="cat-clear-btn" onClick={clearFilter}>✕ Clear</button>
            )}
          </div>
        )}
      </div>

      {/* PRICE FILTER PANEL */}
      {showPriceFilter && activeTab !== null && (
        <div className="cat-price-panel">
          <span className="cat-price-label">Filter by price (₹)</span>
          <input type="number" placeholder="Min price" value={minPrice}
            onChange={e => setMinPrice(e.target.value)} className="cat-price-input" />
          <span className="cat-price-sep">to</span>
          <input type="number" placeholder="Max price" value={maxPrice}
            onChange={e => setMaxPrice(e.target.value)} className="cat-price-input" />
          {totalCount > 0 && (
            <span className="cat-result-count">{totalCount} results{hasFilter ? " (filtered)" : ""}</span>
          )}
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div className="loading-state">
          <div className="loading-spinner" />
          <p>Fetching {activeTab !== null ? config.queries[activeTab].label : ""} from Amazon & Myntra...</p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="cat-error">
          <span>⚠️ {error}</span>
          <button onClick={() => activeTab !== null && fetchProducts(config.queries[activeTab].q)}>Retry</button>
        </div>
      )}

      {/* PROMPT */}
      {!loading && !data && !error && activeTab === null && (
        <div className="cat-prompt">
          <div className="cat-prompt-icon">{config.label.split(" ")[0]}</div>
          <h3>Choose a subcategory above</h3>
          <p>Click any tab to compare prices from Amazon & Myntra</p>
        </div>
      )}

      {/* NO RESULTS */}
      {!loading && data && !hasProducts && (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>{hasFilter ? "No results match your filter" : "No products found"}</h3>
          <p>{hasFilter ? "Try adjusting your price range or sort" : "Try another subcategory"}</p>
          {hasFilter && <button className="wl-back-btn" style={{ marginTop: 16 }} onClick={clearFilter}>Clear Filters</button>}
        </div>
      )}

      {/* PRODUCTS */}
      {!loading && hasProducts && (
        <div className="products" style={{ paddingTop: 24 }}>
          {["amazon", "myntra"].map(platform =>
            displayData[platform]?.length > 0 && (
              <div className="platform-section" key={platform}>
                <div className="platform-header">
                  <div className={`platform-badge ${platform}`}>{platform.toUpperCase()}</div>
                  <div className="platform-divider" />
                  <span className="platform-count">{displayData[platform].length} results</span>
                </div>
                <div className="grid">
                  {displayData[platform].map((item, i) => {
                    const k = `${item.name}_${item.platform}`;
                    return (
                      <div className="card" key={i}>
                        <div className="card-action-row">
                          <button className={`action-icon-btn wishlist-btn ${wishlistState[k] ? "active" : ""}`}
                            onClick={() => handleWishlist(item)}>{wishlistState[k] ? "♥" : "♡"}</button>
                          <button className={`action-icon-btn cart-btn ${cartState[k] ? "active" : ""}`}
                            onClick={() => handleCart(item)}>{cartState[k] ? "🛒✓" : "🛒+"}</button>
                        </div>
                        <div className="card-body">
                          <div className="product-img-wrap">
                            <img src={item.image} alt={item.name} className="product-img"
                              onError={e => { e.target.src = "https://placehold.co/200x200?text=No+Image"; }} />
                          </div>
                          {item.badge && <div className="product-badge">{item.badge}</div>}
                          <h4>{item.name}</h4>
                          <p className="price">{item.price}</p>
                          {item.originalPrice && item.originalPrice !== item.price && (
                            <p className="original-price">{item.originalPrice}</p>
                          )}
                          {item.discount && <span className="discount-tag">{item.discount}</span>}
                          {item.rating && item.rating !== "N/A" && item.rating !== "No rating" && (
                            <div className="card-rating">⭐ {item.rating}
                              {item.reviewCount && item.reviewCount !== "N/A" && (
                                <span className="review-count"> ({item.reviewCount})</span>
                              )}
                            </div>
                          )}
                          {item.description && (
                            <div className="product-desc">
                              <p className={`desc-text ${expandedDesc[k] ? "expanded" : ""}`}>{item.description}</p>
                              {item.description.length > 80 && (
                                <button className="desc-toggle"
                                  onClick={() => setExpandedDesc(p => ({ ...p, [k]: !p[k] }))}>
                                  {expandedDesc[k] ? "Show less ▲" : "Show more ▼"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <button className="buy" onClick={() => item.link && window.open(item.link, "_blank")}>
                          View on {platform.charAt(0).toUpperCase() + platform.slice(1)} →
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>
      )}

    </div>
  );
}

export default Category;
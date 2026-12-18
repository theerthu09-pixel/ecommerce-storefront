import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useParams,
} from "react-router-dom";

const API_URL = "https://fakestoreapi.com";
const PRODUCTS_PER_PAGE = 8;
const USD_TO_INR_RATE = 20;
const FREE_SHIPPING_THRESHOLD_USD = 60;
const cartContext = createContext(null);
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

function formatCurrency(usdAmount) {
  return currencyFormatter.format(usdAmount * USD_TO_INR_RATE);
}

function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const savedItems = localStorage.getItem("common-goods-cart");
      const parsedItems = savedItems ? JSON.parse(savedItems) : [];
      return Array.isArray(parsedItems) ? parsedItems : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("common-goods-cart", JSON.stringify(items));
  }, [items]);

  const addItem = (product) => {
    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === product.id);
      if (existingItem) {
        return currentItems.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...currentItems, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (productId, amount) => {
    setItems((currentItems) =>
      currentItems
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + amount }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeItem = (productId) => {
    setItems((currentItems) => currentItems.filter((item) => item.id !== productId));
  };

  const clearCart = () => setItems([]);

  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: items.reduce((total, item) => total + item.price * item.quantity, 0),
      addItem,
      changeQuantity,
      removeItem,
      clearCart,
    }),
    [items],
  );

  return <cartContext.Provider value={value}>{children}</cartContext.Provider>;
}

function useCart() {
  const context = useContext(cartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

function StatusMessage({ title, children, action }) {
  return (
    <div className="status-message" role="status">
      <span className="status-mark" aria-hidden="true">
        {title === "Something went wrong" ? "!" : "✳"}
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}

function BagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path d="M5 8h14l1 13H4L5 8Z" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </svg>
  );
}

function Navbar() {
  const { itemCount } = useCart();

  return (
    <>
      <div className="announcement">
        A little something for your everyday{" "}
        <span>— free shipping over {formatCurrency(FREE_SHIPPING_THRESHOLD_USD)}</span>
      </div>
      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Trendy Mart home">
          Trendy<span>Mart</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Shop all</NavLink>
          <a href="/#our-story">Our story</a>
        </nav>
        <Link className="cart-link" to="/cart" aria-label={`Shopping bag, ${itemCount} items`}>
          <BagIcon />
          <span className="cart-label">Bag</span>
          <span className="cart-count">{itemCount}</span>
        </Link>
      </header>
    </>
  );
}

function ProductCard({ product, index = 0 }) {
  const { addItem } = useCart();

  return (
    <article
      className="product-card"
      style={{ "--card-delay": `${Math.min(index, 8) * 55}ms` }}
    >
      <Link className="product-image-link" to={`/product/${product.id}`}>
        <div className="product-image-wrap">
          <img className="product-image" src={product.image} alt={product.title} />
          {product.rating?.rate >= 4.5 && <span className="product-tag">Bestseller</span>}
        </div>
      </Link>
      <div className="product-card-info">
        <div>
          <p className="product-category">{product.category}</p>
          <Link className="product-title" to={`/product/${product.id}`}>
            {product.title}
          </Link>
        </div>
        <div className="product-meta">
          <span className="product-price">{formatCurrency(product.price)}</span>
          {product.rating && (
            <span className="product-rating" aria-label={`${product.rating.rate} out of 5 stars`}>
              <span aria-hidden="true">★</span> {product.rating.rate}
            </span>
          )}
        </div>
      </div>
      <button
        className="quick-add"
        type="button"
        onClick={() => addItem(product)}
        aria-label={`Add ${product.title} to bag`}
      >
        <span aria-hidden="true">+</span> Add to bag
      </button>
    </article>
  );
}

function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("all");
  const [sortOrder, setSortOrder] = useState("featured");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadStore() {
      setLoading(true);
      setError("");
      try {
        const [productsResponse, categoriesResponse] = await Promise.all([
          fetch(`${API_URL}/products`, { signal: controller.signal }),
          fetch(`${API_URL}/products/categories`, { signal: controller.signal }),
        ]);
        if (!productsResponse.ok || !categoriesResponse.ok) {
          throw new Error("We couldn't load the shop just now.");
        }
        const [productsData, categoriesData] = await Promise.all([
          productsResponse.json(),
          categoriesResponse.json(),
        ]);
        setProducts(productsData);
        setCategories(categoriesData);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Please check your connection and try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadStore();
    return () => controller.abort();
  }, []);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory = category === "all" || product.category === category;
      const matchesSearch = product.title.toLowerCase().includes(search.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
    if (sortOrder === "price-asc") return filtered.sort((a, b) => a.price - b.price);
    if (sortOrder === "price-desc") return filtered.sort((a, b) => b.price - a.price);
    if (sortOrder === "rating") return filtered.sort((a, b) => b.rating.rate - a.rating.rate);
    return filtered;
  }, [products, category, search, sortOrder]);

  const pageCount = Math.ceil(visibleProducts.length / PRODUCTS_PER_PAGE);
  const pageProducts = visibleProducts.slice(
    (page - 1) * PRODUCTS_PER_PAGE,
    page * PRODUCTS_PER_PAGE,
  );

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> A more thoughtful way to shop</p>
          <h1>Everyday,<br /><em>considered.</em></h1>
          <p className="hero-description">
            Good things for the everyday. Find pieces that feel right, work hard, and stay with you.
          </p>
          <a className="button button-dark hero-button" href="#shop">
            Find your something <span aria-hidden="true">↘</span>
          </a>
          <div className="hero-note">
            <span className="hero-note-icon" aria-hidden="true">✳</span>
            <span>Made for living.<br />Chosen with care.</span>
          </div>
        </div>
        <div className="hero-art" aria-label="A curated collection of everyday goods">
          <div className="hero-art-caption">THE EVERYDAY EDIT <span>NO. 01</span></div>
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-sun" />
          <div className="hero-object hero-object-tall" />
          <div className="hero-object hero-object-small" />
          <div className="hero-object hero-object-flat" />
          <span className="hero-sparkle sparkle-one">✳</span>
          <span className="hero-sparkle sparkle-two">✳</span>
          <span className="hero-art-stamp">GOOD<br />THINGS<br /><i>inside</i></span>
          <div className="hero-art-bottom">SIMPLE THINGS, WELL MADE <span>✦</span></div>
        </div>
        <div className="hero-scroll"><span /> SCROLL TO EXPLORE</div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-line" /> THE GOOD STUFF</p>
            <h2>Find your <em>everyday.</em></h2>
          </div>
          <p className="section-aside">A collection of useful, lovely things<br />for wherever life takes you.</p>
        </div>

        <div className="shop-toolbar">
          <label className="search-field">
            <span className="visually-hidden">Search products</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
            <input
              type="search"
              placeholder="Looking for something?"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className="toolbar-controls">
            <label>
              <span className="visually-hidden">Filter by category</span>
              <select value={category} onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}>
                <option value="all">All things</option>
                {categories.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="visually-hidden">Sort products</span>
              <select value={sortOrder} onChange={(event) => {
                setSortOrder(event.target.value);
                setPage(1);
              }}>
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="rating">Top rated</option>
              </select>
            </label>
          </div>
        </div>

        <div className="results-line">
          <span>{category === "all" ? "A FEW FAVORITES" : category.toUpperCase()}</span>
          {!loading && !error && <span>{visibleProducts.length} FINDS</span>}
        </div>

        {loading ? (
          <div className="loading-grid" aria-label="Loading products">
            {Array.from({ length: 8 }, (_, index) => <div className="skeleton-card" key={index} />)}
          </div>
        ) : error ? (
          <StatusMessage
            title="Something went wrong"
            action={<button className="button button-dark" onClick={() => window.location.reload()}>Try again</button>}
          >
            {error}
          </StatusMessage>
        ) : visibleProducts.length ? (
          <>
            <div className="product-grid">
              {pageProducts.map((product, index) => (
                <ProductCard product={product} index={index} key={product.id} />
              ))}
            </div>
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Product pages">
                <button
                  type="button"
                  onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                  disabled={page === 1}
                >
                  Previous
                </button>
                <span aria-live="polite">Page {page} of {pageCount}</span>
                <button
                  type="button"
                  onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))}
                  disabled={page === pageCount}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <StatusMessage
            title="No good things found"
            action={<button className="text-button" onClick={() => { setSearch(""); setCategory("all"); }}>Clear filters</button>}
          >
            Try a different search or category. Your next favorite is out there.
          </StatusMessage>
        )}
      </section>

      <section className="story-strip" id="our-story">
        <span className="story-symbol" aria-hidden="true">✳</span>
        <p>Less, but <em>better.</em> A little joy in the everyday.</p>
        <Link to="/" className="story-link">SHOP THE COLLECTION <span aria-hidden="true">↗</span></Link>
      </section>
    </main>
  );
}

function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProduct() {
      setLoading(true);
      setProduct(null);
      setError("");
      try {
        const response = await fetch(`https://fakestoreapi.com/products/${id}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("We couldn't find that product.");
        const data = await response.json();
        if (!data || !data.id) throw new Error("We couldn't find that product.");
        setProduct(data);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Please check your connection and try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProduct();
    return () => controller.abort();
  }, [id]);

  return (
    <main className="inner-page">
      <div className="breadcrumb"><Link to="/">Shop</Link><span>/</span><span>{product?.category || "Product"}</span></div>
      {loading ? (
        <div className="detail-loading" aria-label="Loading product"><div /><div /></div>
      ) : error ? (
        <StatusMessage title="Couldn't find that one" action={<Link className="button button-dark" to="/">Back to the shop</Link>}>
          {error}
        </StatusMessage>
      ) : (
        <section className="product-detail">
          <div className="detail-image-panel">
            <span className="detail-image-note">A GOOD THING, IN DETAIL</span>
            <img src={product.image} alt={product.title} />
            <span className="detail-image-index">CG / 0{product.id}</span>
          </div>
          <div className="detail-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> {product.category}</p>
            <h1>{product.title}</h1>
            <div className="detail-rating">
              <span aria-hidden="true">★ ★ ★ ★ ★</span>
              <span>{product.rating.rate} / 5 · {product.rating.count} reviews</span>
            </div>
            <p className="detail-price">{currency.format(product.price)}</p>
            <div className="detail-rule" />
            <p className="detail-description">{product.description}</p>
            <button className="button button-dark add-detail-button" onClick={() => addItem(product)}>
              Add to bag <span>{currency.format(product.price)} <b aria-hidden="true">+</b></span>
            </button>
            <p className="shipping-note"><span aria-hidden="true">✳</span> Thoughtfully packed. At your door in 3–5 days.</p>
            <Link className="back-link" to="/">← Back to all the good things</Link>
          </div>
        </section>
      )}
    </main>
  );
}

function CartPage() {
  const { items, subtotal, changeQuantity, removeItem, clearCart } = useCart();
  const [receipt, setReceipt] = useState(null);

  const completeCheckout = () => {
    setReceipt({
      items: items.map((item) => ({ ...item })),
      subtotal,
      freeShipping: subtotal >= FREE_SHIPPING_THRESHOLD_USD,
    });
    clearCart();
  };

  if (receipt) {
    return (
      <main className="inner-page cart-page">
        <div className="breadcrumb"><Link to="/">Shop</Link><span>/</span><span>Order complete</span></div>
        <section className="receipt-panel" aria-live="polite">
          <p className="eyebrow"><span className="eyebrow-line" /> ORDER COMPLETE</p>
          <h1>Order <em>summary.</em></h1>
          <div className="receipt-items">
            {receipt.items.map((item) => (
              <div className="receipt-line" key={item.id}>
                <span>{item.title} × {item.quantity}</span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="receipt-line"><span>Subtotal</span><span>{formatCurrency(receipt.subtotal)}</span></div>
          <div className="receipt-line">
            <span>Shipping</span>
            <span>{receipt.freeShipping ? "On us" : "Calculated at checkout"}</span>
          </div>
          <div className="receipt-total"><span>Total</span><span>{formatCurrency(receipt.subtotal)}</span></div>
          <p className="receipt-thanks">Thanks for shopping!</p>
          <Link className="button button-dark" to="/">Continue shopping <span aria-hidden="true">↗</span></Link>
        </section>
      </main>
    );
  }

  return (
    <main className="inner-page cart-page">
      <div className="breadcrumb"><Link to="/">Shop</Link><span>/</span><span>Your bag</span></div>
      <div className="cart-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> THE GOOD THINGS YOU PICKED</p>
          <h1>Your <em>bag.</em></h1>
        </div>
        <span className="cart-heading-count">{items.reduce((sum, item) => sum + item.quantity, 0)} ITEMS</span>
      </div>

      {items.length === 0 ? (
        <StatusMessage
          title="Your bag is taking a breather"
          action={<Link className="button button-dark" to="/">Continue shopping <span aria-hidden="true">↗</span></Link>}
        >
          Nothing in here just yet. Let's find something you'll love having around.
        </StatusMessage>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Items in your bag">
            {items.map((item) => (
              <article className="cart-item" key={item.id}>
                <Link className="cart-item-image" to={`/product/${item.id}`}>
                  <img src={item.image} alt={item.title} />
                </Link>
                <div className="cart-item-details">
                  <p className="product-category">{item.category}</p>
                  <Link to={`/product/${item.id}`} className="cart-item-title">{item.title}</Link>
                  <p className="cart-item-unit">{formatCurrency(item.price)} each</p>
                  <div className="quantity-control" aria-label={`Quantity for ${item.title}`}>
                    <button aria-label={`Decrease ${item.title} quantity`} onClick={() => changeQuantity(item.id, -1)}>−</button>
                    <span>{item.quantity}</span>
                    <button aria-label={`Increase ${item.title} quantity`} onClick={() => changeQuantity(item.id, 1)}>+</button>
                  </div>
                  <button className="remove-item" onClick={() => removeItem(item.id)}>Remove</button>
                </div>
                <p className="cart-item-total">{formatCurrency(item.price * item.quantity)}</p>
              </article>
            ))}
          </section>

          <aside className="order-summary">
            <p className="summary-title">A little summary</p>
            <div className="summary-line"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="summary-line"><span>Shipping</span><span>{subtotal >= FREE_SHIPPING_THRESHOLD_USD ? "On us" : "Calculated at checkout"}</span></div>
            <div className="summary-total"><span>Total</span><span>{formatCurrency(subtotal)}</span></div>
            <button className="button button-dark checkout-button" onClick={completeCheckout}>
              Continue to checkout <span aria-hidden="true">↗</span>
            </button>
            <p className="checkout-note">A few more clicks to your happy place.</p>
          </aside>
        </div>
      )}
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <span className="not-found-mark" aria-hidden="true">404</span>
      <p className="eyebrow"><span className="eyebrow-line" /> A LITTLE OFF THE MAP</p>
      <h1>This page took<br /><em>the scenic route.</em></h1>
      <p>We can't find the thing you're looking for, but there are plenty of good things back at the shop.</p>
      <Link className="button button-dark" to="/">Back to the good stuff <span aria-hidden="true">↗</span></Link>
    </main>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <Link className="wordmark footer-wordmark" to="/">COMMON<span>GOODS</span></Link>
      <p>Everyday things, chosen with care.</p>
      <span>© 2025 COMMON GOODS</span>
    </footer>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </CartProvider>
  );
}

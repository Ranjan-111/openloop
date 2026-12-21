"use client";

import { informationPages } from "./site-content";
import Footer from "./footer";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  content,
  collectionHref,
  productHref,
  money,
  matchesQuery,
  searchRank,
  type Product,
  type CartLine,
} from "./catalog";
import {
  HeartIcon,
  QuickBuy,
  CatalogPage,
  ProductPage,
  CheckoutPage,
  OrdersPage,
} from "./shop-pages";
import Chat from "./chat";

import { useCatalog } from "./commerce";

const navigation = [
  "Home",
  "Men",
  "Women",
  "Footwear",
  "Journal",
  "About",
  "Account",
];
function Icon({
  name,
}: {
  name:
    "user" | "search" | "bag" | "chat" | "menu" | "close" | "sound" | "mute";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "user" && (
        <>
          <circle cx="12" cy="7" r="4" />
          <path d="M3 21c0-5 4-8 9-8s9 3 9 8" />
        </>
      )}
      {name === "search" && (
        <>
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 6 6" />
        </>
      )}
      {name === "bag" && (
        <>
          <path d="M5 8h14l2 13H3L5 8Z" />
          <path d="M8 8V6a4 4 0 0 1 8 0v2" />
        </>
      )}
      {name === "chat" && (
        <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5l-4 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      )}
      {name === "menu" && <path d="M3 6h18M3 12h18M3 18h18" />}
      {name === "close" && <path d="m5 5 14 14M19 5 5 19" />}
      {(name === "sound" || name === "mute") && (
        <>
          <path d="m11 4-6 5H2v6h3l6 5V4Z" />
          {name === "sound" ? (
            <path d="M15 7c4 2 4 8 0 10m3-13c6 4 6 12 0 16" />
          ) : (
            <path d="m16 9 6 6m0-6-6 6" />
          )}
        </>
      )}
    </svg>
  );
}

function Chevron({ direction = "right" }: { direction?: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 16 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "m12 3-9 9 9 9" : "m4 3 9 9-9 9"} />
    </svg>
  );
}

function Dots({
  count,
  active,
  onChange,
  label,
}: {
  count: number;
  active: number;
  onChange: (index: number) => void;
  label: string;
}) {
  return (
    <div className="dots" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          aria-label={`${label} ${i + 1}`}
          aria-current={active === i ? "true" : undefined}
          onClick={() => onChange(i)}
        >
          <span />
        </button>
      ))}
    </div>
  );
}

function Newsletter({ featured = false }: { featured?: boolean }) {
  const [newsletterMessage, setNewsletterMessage] = useState("");
  return (
    <form
      className={featured ? "featured-newsletter" : "newsletter"}
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        try {
          localStorage.setItem("openloop-newsletter", email);
          setNewsletterMessage(
            "Subscribed in this demo. No email will be sent.",
          );
        } catch {
          setNewsletterMessage(
            "This browser could not save your demo subscription.",
          );
        }
      }}
    >
      {featured && <p className="newsletter-eyebrow">Sign up for our</p>}
      <h2>Newsletter</h2>
      <p>
        {featured
          ? "Subscribe to receive updates and more"
          : "Join our Mailing List to receive latest updates on our new arrivals and news from ma-shu clothing."}
      </p>
      <label
        className="sr-only"
        htmlFor={featured ? "featured-email" : "newsletter-email"}
      >
        E-mail
      </label>
      <input
        id={featured ? "featured-email" : "newsletter-email"}
        name="email"
        type="email"
        placeholder="E-mail"
        required
        autoComplete="email"
      />
      <button className="solid-button" type="submit">
        Subscribe
      </button>
      <p className="form-message" role="status">
        {newsletterMessage}
      </p>
    </form>
  );
}

function InfoPanel({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  if (title === "Contact Us")
    return (
      <form
        className="contact-form"
        onSubmit={(event) => {
          event.preventDefault();
          try {
            const fields = Object.fromEntries(
              new FormData(event.currentTarget),
            );
            localStorage.setItem("openloop-contact", JSON.stringify(fields));
            setMessage(
              "Your enquiry was saved in this demo. It has not been sent to a support team.",
            );
            event.currentTarget.reset();
          } catch {
            setMessage("Your browser could not save this demo enquiry.");
          }
        }}
      >
        <p>Send a sample enquiry to the ma-shu studio.</p>
        <label>
          Name
          <input name="name" required autoComplete="name" />
        </label>
        <label>
          Email
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label>
          Message
          <textarea name="message" required rows={4} />
        </label>
        <button className="solid-button">Save demo enquiry</button>
        <p role="status">{message}</p>
      </form>
    );
  if (title === "FAQs")
    return (
      <div className="info-faq">
        {[
          [
            "How do I track my order?",
            "Complete a demo checkout, then open Track Orders. Orders are stored only in this browser.",
          ],
          [
            "How do I choose a size?",
            "Use View Size Guide on the product page and choose a size before adding it to your cart.",
          ],
          [
            "Can I change my cart?",
            "Yes. Use the quantity buttons, Remove, gift wrapping, and order notes in the cart drawer.",
          ],
          [
            "Are payments real?",
            "No. All checkout and order tracking features use local demonstration data.",
          ],
        ].map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    );
  if (title === "Our Stores" || title === "Our Stockists")
    return (
      <>
        <p>
          Explore our sample studio directory. These are fictional locations for
          the ma-shu demo.
        </p>
        {[
          "New Delhi · ma-shu Studio",
          "Mumbai · Design Room",
          "Bengaluru · Material Library",
        ].map((place) => (
          <details key={place}>
            <summary>{place}</summary>
            <p>By appointment · Monday–Saturday, 11 am–6 pm (sample hours).</p>
            <a className="text-link" href="/about/">
              About ma-shu
            </a>
          </details>
        ))}
      </>
    );
  if (title.includes("Shipping"))
    return (
      <>
        <p>
          Demo shipping in India is free. Sample dispatch is 3–5 business days.
          Your order history records a demonstration status; no parcel is
          dispatched.
        </p>
        <p>
          Returns and exchanges in this prototype do not send a request to a
          merchant. Use the chat assistant for guidance on product sizing and
          demo order status.
        </p>
        <a className="text-link" href="/orders/">
          View demo orders
        </a>
      </>
    );
  return (
    <>
      <p>
        ma-shu is a local demonstration storefront. Products, stock, reviews,
        order status, and studio details are sample data. No payment is
        processed and no physical goods are supplied.
      </p>
      <p>
        Cart, wishlist, order notes, demo account, and demo orders are stored in
        your browser. Chat is kept for this browser session. No messages, email
        addresses, or checkout details are transmitted to an external service.
      </p>
      <p>
        You can remove cart items, unsave wishlist products, sign out, or clear
        this site’s browser storage to remove local demo data.
      </p>
    </>
  );
}

function PrivacyContent() {
  return (
    <section className="about-page">
      <h1>Privacy policy</h1>
      <div className="about-prose">
        <p>
          This policy describes how the ma-shu local storefront handles
          information when you browse, create an account, save addresses or
          place a demonstration order.
        </p>
        <h2>Information you provide</h2>
        <p>
          Account information includes your name, email and phone number. Saved
          profiles and addresses may include delivery details and optional date
          of birth and gender. Order records contain the items, delivery details
          and order status. Avoid entering sensitive identity or payment
          information into this local demonstration.
        </p>
        <h2>How information is used</h2>
        <p>
          We use these details to authenticate your account, display your
          profile and orders, save delivery addresses and prefill checkout. Demo
          checkout does not collect card details or charge a real payment.
        </p>
        <h2>Sign-in and storage</h2>
        <p>
          Medusa stores customer profiles, authentication records, addresses and
          orders in the configured PostgreSQL database. Password authentication
          is handled by Medusa. If you choose Google sign-in, Google supplies
          your verified email and basic profile information. Google also handles
          information under its own privacy policy.
        </p>
        <p>
          The browser stores session tokens, cart and wishlist preferences, and
          local demo receipts. Choosing Remember me retains the sign-in token in
          local storage; otherwise it uses session storage. Signing out clears
          customer tokens from this browser. Clearing browser storage does not
          delete database records.
        </p>
        <h2>Services and sharing</h2>
        <p>
          This version runs locally, with Google used for optional sign-in. It
          does not submit buyer registration to ONDC or book real shipments. The
          storefront does not include the original extracted site's advertising
          trackers. Any future hosted deployment or new provider will require
          this policy to be reviewed.
        </p>
        <h2>Your choices</h2>
        <p>
          You can edit your profile, remove saved addresses and sign out from
          Account. Date of birth and gender are optional. Contact the storefront
          operator for requests to access or delete account and order records;
          account deletion is not currently available through this interface.
        </p>
        <h2>Local demonstration</h2>
        <p>
          This notice describes the current implementation. Before offering the
          service publicly, the operator must add their legal identity, real
          privacy contact details, retention periods and any provider-specific
          disclosures.
        </p>
      </div>
    </section>
  );
}

function AboutContent() {
  return (
    <section className="about-page">
      <h1>About us</h1>
      <div className="about-prose">
        <p>
          Craftsmanship lies at the heart of ma-shu. Our collection explores
          natural cotton, expressive textures, and the quiet beauty of clothes
          made with care. Drawing inspiration from hand spinning, handloom
          weaving, hand painting, tie-dyeing, and quilting, we imagine a
          wardrobe shaped by people and their skills. Small details give each
          piece its character: a considered seam, a generous silhouette, a
          colour that deepens with time. The result is clothing that moves
          comfortably between places, occasions, and seasons, with a spirit that
          feels both familiar and new.
        </p>
        <p>
          The communities behind craft preserve a language passed between
          generations. A spinning wheel, a loom, and a kitchen can share the
          same space; making is part of daily life. Our vision for ma-shu begins
          with respect for that connection. We are interested in the knowledge
          carried by materials and in the possibilities that emerge when
          traditional ideas meet a contemporary point of view. This
          demonstration collection brings those interests together through an
          edit of shirts, outerwear, relaxed trousers, and textiles for the
          home.
        </p>
        <p>
          The moment we put on clothing, we become part of a larger story. Cloth
          connects our bodies and minds to the people who imagine, shape, and
          finish it. It also connects us to the environments from which
          materials come. At ma-shu, we want to ask thoughtful questions about
          those relationships and make room for a slower, more personal approach
          to getting dressed. We are drawn to clothes that are easy to wear,
          interesting to touch, and worth returning to.
        </p>
        <p>
          Making clothes has the potential to bring people together. Our
          creative direction celebrates collaboration, curiosity, and the
          continuity of living traditions. We believe everyday objects can hold
          meaning, and that a wardrobe can grow through a few well-considered
          pieces.
        </p>
        <p>
          ma-shu is an independent concept for considered clothing and textiles.
          This storefront uses sample products and editorial content to explore
          the experience of discovering a collection.
        </p>
        <p>
          Our imagined studio brings together design, material exploration, and
          an appreciation of craft. Every season begins with a simple idea: make
          space for things that feel good to live with.
        </p>
        <div className="about-contact">
          <p>Contact for more details:</p>
          <p>
            Press related queries:{" "}
            <span className="text-link">press@ma-shu.example</span>
          </p>
          <p>
            Sale related queries:{" "}
            <span className="text-link">hello@ma-shu.example</span>
          </p>
          <p>Sample contact details for this demo.</p>
        </div>
      </div>
    </section>
  );
}

export default function Storefront({
  view = "home",
  collection = "all",
  productSlug = "",
  informationSlug = "",
}: {
  view?:
    | "home"
    | "about"
    | "privacy"
    | "information"
    | "listing"
    | "product"
    | "wishlist"
    | "checkout"
    | "orders"
    | "journal";
  collection?: string;
  productSlug?: string;
  informationSlug?: string;
}) {
  const { products: catalog, ready: catalogReady } = useCatalog();
  const [customSlug, setCustomSlug] = useState("");
  useEffect(() => {
    if (productSlug === "custom")
      setCustomSlug(
        new URLSearchParams(window.location.search).get("id") || "",
      );
  }, [productSlug]);
  const currentProduct = catalog.find(
    (item) =>
      item.slug === (productSlug === "custom" ? customSlug : productSlug),
  );
  // Start on the women's campaign shown in the supplied first screenshot.
  const [slide, setSlide] = useState(1);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [announcement, setAnnouncement] = useState(0);
  const [lookIndex, setLookIndex] = useState(0);
  const [productIndex, setProductIndex] = useState(0);
  const [customerLoggedIn, setCustomerLoggedIn] = useState<boolean | null>(
    null,
  );
  useEffect(() => {
    import("./customer-auth")
      .then(async ({ customerClient }) => {
        const persistent = Boolean(
          localStorage.getItem("ma-shu-customer-token"),
        );
        if (!persistent && !sessionStorage.getItem("ma-shu-customer-token")) {
          setCustomerLoggedIn(false);
          return;
        }
        const { client } = await customerClient(persistent);
        await client.store.customer.retrieve();
        setCustomerLoggedIn(true);
      })
      .catch(() => setCustomerLoggedIn(false));
  }, []);
  const [menu, setMenu] = useState<string | null>(null);
  const [atTop, setAtTop] = useState(true);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [muted, setMuted] = useState(true);
  const [searchTab, setSearchTab] = useState("Products");
  const [savedCart, setCart] = useState<CartLine[]>([]);
  const cart = useMemo(
    () =>
      savedCart.filter((line) =>
        catalog.some((product) => product.name === line.name),
      ),
    [savedCart, catalog],
  );
  const [cartReady, setCartReady] = useState(false);
  const [size, setSize] = useState("M");
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const craftVideo = useRef<HTMLVideoElement>(null);
  const look = content.looks[lookIndex];
  const product = look.products[productIndex];
  const allProducts = catalog;
  const matches = catalog
    .filter(
      (item) => item.category !== "Gift wrapping" && matchesQuery(item, query),
    )
    .sort((a, b) => searchRank(b, query) - searchRank(a, query));
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orderNote, setOrderNote] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const suggestions = [
    "bandhani jacket",
    "bomber jacket",
    "denim patchwork trucker jacket",
    "double breasted jacket",
    "elli jacket",
    "halter neck jumpsuit",
    "handmade worker jacket",
    "handwoven denim jacket",
    "indigo denim patchwork trucker jacket",
    "jacket",
  ];
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce(
    (sum, line) =>
      sum +
      Number(
        allProducts
          .find((p) => p.name === line.name)!
          .price.replace(/[^0-9.]/g, ""),
      ) *
        line.quantity,
    0,
  );

  useEffect(() => {
    if (!catalogReady || cartReady) return;
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem("openloop-cart") || "[]",
      );
      setWishlist(
        JSON.parse(localStorage.getItem("openloop-wishlist") || "[]").filter(
          (slug: unknown) =>
            typeof slug === "string" && catalog.some((p) => p.slug === slug),
        ),
      );
      setOrderNote(localStorage.getItem("openloop-note") || "");
      if (Array.isArray(saved))
        setCart(
          saved.filter(
            (line) =>
              line &&
              typeof line.name === "string" &&
              allProducts.some((p) => p.name === line.name) &&
              allProducts
                .find((p) => p.name === line.name)
                ?.sizes.includes(line.size) &&
              Number.isInteger(line.quantity) &&
              line.quantity > 0 &&
              line.quantity <= 99,
          ),
        );
    } catch {
      /* Ignore unavailable or malformed browser storage. */
    }
    setCartReady(true);
  }, [catalogReady, cartReady, catalog]);

  useEffect(() => {
    if (cartReady)
      try {
        localStorage.setItem("openloop-cart", JSON.stringify(cart));
        localStorage.setItem("openloop-wishlist", JSON.stringify(wishlist));
        localStorage.setItem("openloop-note", orderNote);
      } catch {
        /* Cart still works in memory. */
      }
  }, [cart, cartReady, wishlist, orderNote]);

  useEffect(() => {
    function positionSearch() {
      if (header.current)
        document.documentElement.style.setProperty(
          "--search-top",
          `${Math.max(header.current.offsetHeight, header.current.getBoundingClientRect().bottom)}px`,
        );
    }
    if (panel === "Search") {
      positionSearch();
      window.addEventListener("resize", positionSearch);
      const observer = new ResizeObserver(positionSearch);
      if (header.current) observer.observe(header.current);
      return () => {
        window.removeEventListener("resize", positionSearch);
        observer.disconnect();
      };
    }
  }, [panel]);

  useEffect(() => {
    let previousY = window.scrollY;
    let previousHeight = document.documentElement.scrollHeight;
    let accumulated = 0;
    function onScroll() {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - previousY;
      const height = document.documentElement.scrollHeight;
      const layoutChanged = Math.abs(height - previousHeight) > 0.5;
      previousY = currentY;
      previousHeight = height;
      setAtTop(currentY <= 1);
      // Collapsing the header can clamp scrollY at the bottom. That is layout, not an upward scroll.
      if (layoutChanged) {
        accumulated = 0;
        return;
      }
      if (
        panel ||
        menu ||
        (header.current?.contains(document.activeElement) &&
          document.activeElement?.matches(":focus-visible"))
      )
        return;
      accumulated =
        Math.sign(delta) === Math.sign(accumulated)
          ? accumulated + delta
          : delta;
      if (currentY < 80 || accumulated < -8) setHeaderHidden(false);
      else if (
        currentY > (header.current?.offsetHeight || 140) &&
        accumulated > 12
      )
        setHeaderHidden(true);
    }
    function syncLayout() {
      previousY = window.scrollY;
      previousHeight = document.documentElement.scrollHeight;
      accumulated = 0;
    }
    const element = header.current;
    setAtTop(window.scrollY <= 1);
    window.addEventListener("scroll", onScroll, { passive: true });
    element?.addEventListener("transitionend", syncLayout);
    return () => {
      window.removeEventListener("scroll", onScroll);
      element?.removeEventListener("transitionend", syncLayout);
    };
  }, [panel, menu]);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      document.documentElement.style.setProperty(
        "--visible-header-height",
        `${element.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function addToCart(item: Product, selectedSize = size, count = 1) {
    if (item.stock === 0) return;
    const chosen = item.sizes.includes(selectedSize)
      ? selectedSize
      : item.sizes[0];
    setCart((lines) => {
      const found = lines.some(
        (line) => line.name === item.name && line.size === chosen,
      );
      return found
        ? lines.map((line) =>
            line.name === item.name && line.size === chosen
              ? {
                  ...line,
                  quantity: Math.min(item.stock, line.quantity + count),
                }
              : line,
          )
        : [
            ...lines,
            {
              name: item.name,
              size: chosen,
              quantity: Math.min(count, item.stock),
            },
          ];
    });
    setPanel("Shopping bag");
  }

  function updateQuantity(name: string, lineSize: string, change: number) {
    setCart((lines) =>
      lines
        .map((line) =>
          line.name === name && line.size === lineSize
            ? {
                ...line,
                quantity: Math.min(
                  catalog.find((p) => p.name === name)!.stock,
                  line.quantity + change,
                ),
              }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function browse(term: string) {
    window.location.href = collectionHref(
      term,
      menu === "Men" || menu === "Women" ? menu : "",
    );
  }
  function toggleWish(slug: string) {
    setWishlist((saved) =>
      saved.includes(slug)
        ? saved.filter((item) => item !== slug)
        : [...saved, slug],
    );
  }

  useEffect(() => {
    if (
      !autoplay ||
      hovered ||
      panel ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setInterval(
      () => setSlide((value) => (value + 1) % 3),
      7000,
    );
    return () => window.clearInterval(timer);
  }, [autoplay, hovered, panel]);

  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);

  useEffect(() => {
    if (slide === 2) video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [slide]);

  useEffect(() => {
    const element = craftVideo.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) element.play().catch(() => {});
        else element.pause();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function changeLook(index: number) {
    setLookIndex((index + content.looks.length) % content.looks.length);
    setProductIndex(0);
  }

  function openProduct(item: { name: string }) {
    window.location.href = productHref(item);
  }
  function quickBuy(item: Product) {
    setSelectedProduct(item);
    setSize(item.sizes[0]);
    setPanel("Product details");
  }
  function destination(label: string) {
    if (/account/i.test(label)) return "/account/";
    if (/footwear/i.test(label)) return collectionHref("Shoes");
    if (/about/i.test(label)) return "/about/";
    if (/track orders/i.test(label)) return "/orders/";
    if (/login|register/i.test(label)) return "/account/login/";
    if (/journal|news/i.test(label)) return "/journal/";
    return collectionHref(label);
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header
        ref={header}
        className={`site-header ${view !== "home" && headerHidden && !menu ? "header-hidden" : ""} ${atTop ? "" : "past-top"}`}
        onFocus={(event) => {
          if (
            event.target.matches(":focus-visible") &&
            event.target.closest(".desktop-nav")
          )
            setHeaderHidden(false);
        }}
        onMouseLeave={() => setMenu(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setMenu(null);
        }}
      >
        <div className="announcement">
          <button
            aria-label="Previous announcement"
            onClick={() => setAnnouncement(1 - announcement)}
          >
            <Chevron direction="left" />
          </button>
          <a
            href={collectionHref(
              announcement ? "The Guest List" : "Shades of Winter",
            )}
          >
            {announcement
              ? "THE GUEST LIST: NOW LIVE"
              : "AUTUMN WINTER 2026: NOW LIVE"}
          </a>
          <button
            aria-label="Next announcement"
            onClick={() => setAnnouncement(1 - announcement)}
          >
            <Chevron />
          </button>
        </div>
        <div className="header-main" onMouseEnter={() => setMenu(null)}>
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            aria-expanded={menu === "mobile"}
            onClick={() => setMenu(menu ? null : "mobile")}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
          <a className="brand openloop-brand" href="/" aria-label="ma-shu home">
            ma-shu<span>®</span>
          </a>
          <div className="header-actions flex items-center">
            <button
              className="icon-button"
              aria-label="Search"
              onClick={() => {
                setMenu(null);
                setQuery("");
                setPanel("Search");
              }}
            >
              <Icon name="search" />
            </button>

            <a
              className="icon-button wishlist-link"
              href="/wishlist/"
              aria-label={`Wishlist, ${wishlist.length} items`}
            >
              <HeartIcon />
              {wishlist.length > 0 && (
                <span className="cart-count">{wishlist.length}</span>
              )}
            </a>
            <button
              className="icon-button"
              aria-label="Shopping bag"
              onClick={() => setPanel("Shopping bag")}
            >
              <Icon name="bag" />
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </button>
          </div>
        </div>
        <div className="desktop-nav-slot">
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <a
                data-nav={item}
                key={item}
                href={item === "Home" ? "/" : destination(item)}
                onMouseEnter={() =>
                  setMenu(["Home", "About"].includes(item) ? null : item)
                }
                onFocus={() =>
                  setMenu(["Home", "About"].includes(item) ? null : item)
                }
                aria-expanded={
                  !["Home", "About"].includes(item) ? menu === item : undefined
                }
                aria-controls={
                  !["Home", "About"].includes(item)
                    ? "navigation-menu"
                    : undefined
                }
              >
                {item}
              </a>
            ))}
          </nav>
        </div>
        {menu && (
          <div
            id="navigation-menu"
            className={`mega-menu ${["Journal", "Account"].includes(menu) ? "compact-nav-menu" : ""} ${menu === "mobile" ? "mobile-navigation" : ""}`}
            style={
              ["Journal", "Account"].includes(menu)
                ? {
                    left: Math.max(
                      12,
                      Math.min(
                        header.current
                          ?.querySelector(`[data-nav="${menu}"]`)
                          ?.getBoundingClientRect().left || 12,
                        window.innerWidth - 262,
                      ),
                    ),
                  }
                : undefined
            }
          >
            {menu === "mobile" ? (
              navigation.map((item) => (
                <a
                  key={item}
                  href={item === "Home" ? "/" : destination(item)}
                  onClick={() => setMenu(null)}
                >
                  {item}
                </a>
              ))
            ) : (
              <>
                <div className="menu-links">
                  {menu === "Men" || menu === "Women" ? (
                    <>
                      <div>
                        <p>Category</p>
                        {[
                          "Shirts",
                          "Bottom",
                          ...(menu === "Women" ? ["Dresses"] : []),
                          "T-Shirts",
                          "Shoes & Accessories",
                          "View All",
                        ].map((item) => (
                          <button
                            key={item}
                            onClick={() =>
                              browse(
                                item === "Bottom"
                                  ? "Trousers"
                                  : item === "Shirts"
                                    ? "Shirt"
                                    : item,
                              )
                            }
                          >
                            {item}
                          </button>
                        ))}
                        <button
                          className="view-all-menu"
                          onClick={() => browse(`View All ${menu}`)}
                        >
                          View all {menu}
                        </button>
                      </div>
                      <div>
                        <p>Outerwear</p>
                        {["Jackets", "Sweatshirt", "View All"].map((item) => (
                          <button
                            key={item}
                            onClick={() =>
                              browse(item === "Jackets" ? "Jacket" : item)
                            }
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                      <div>
                        <p>Collections</p>
                        {[
                          "Shades of Winter",
                          "The Guest List",
                          "Of Land & Flight",
                          "In Layer",
                          "Indigo Traveller",
                          "Shades of Indigo",
                          "Classic",
                        ].map((item) => (
                          <a
                            key={item}
                            href={collectionHref(
                              item,
                              menu === "Men" || menu === "Women" ? menu : "",
                            )}
                            onClick={() => setMenu(null)}
                          >
                            {item}
                          </a>
                        ))}
                      </div>
                    </>
                  ) : menu === "Account" ? (
                    <div>
                      <p>Account</p>
                      {(customerLoggedIn === null
                        ? []
                        : customerLoggedIn
                          ? [
                              ["Profile", "/account/"],
                              ["My orders", "/account/orders/"],
                              ["Saved addresses", "/account/#addresses"],
                            ]
                          : [
                              ["Login", "/account/login/"],
                              ["Register", "/account/login/?mode=signup"],
                            ]
                      ).map(([label, href]) => (
                        <a key={label} href={href}>
                          {label}
                        </a>
                      ))}
                    </div>
                  ) : menu === "Footwear" ? (
                    <div>
                      <p>Footwear</p>
                      {[
                        "Loafers",
                        "Sneakers",
                        "Sandals",
                        "View all footwear",
                      ].map((item) => (
                        <a
                          key={item}
                          href={
                            item === "View all footwear"
                              ? collectionHref("Shoes")
                              : `/search/?q=${encodeURIComponent(item)}`
                          }
                          onClick={() => setMenu(null)}
                        >
                          {item}
                        </a>
                      ))}
                    </div>
                  ) : menu === "*Gifting*" ? (
                    <div>
                      <p>Gifting</p>
                      {["Gifting Edit for Him", "Gifting Edit for Her"].map(
                        (item) => (
                          <button key={item} onClick={() => browse(item)}>
                            {item}
                          </button>
                        ),
                      )}
                    </div>
                  ) : menu === "Journal" ? (
                    <div>
                      <p>Journal</p>
                      {["News", "Meet the Makers"].map((item) => (
                        <a
                          href="/journal/"
                          key={item}
                          onClick={() => setMenu(null)}
                        >
                          {item}
                        </a>
                      ))}
                    </div>
                  ) : menu === "Home & Kitchen" ? (
                    <div>
                      <p>Category</p>
                      {["Quilts", "Rugs", "Home Accessories", "View All"].map(
                        (item) => (
                          <a
                            href={collectionHref(item)}
                            key={item}
                            onClick={() => setMenu(null)}
                          >
                            {item}
                          </a>
                        ),
                      )}
                    </div>
                  ) : (
                    <>
                      {["Shades of Winter", "The Guest List", "Classic"].map(
                        (item) => (
                          <div key={item}>
                            <p>{item}</p>
                            <a
                              href={collectionHref(item, "Men")}
                              onClick={() => setMenu(null)}
                            >
                              Men
                            </a>
                            <a
                              href={collectionHref(item, "Women")}
                              onClick={() => setMenu(null)}
                            >
                              Women
                            </a>
                          </div>
                        ),
                      )}
                    </>
                  )}
                </div>
                <div className="menu-cards">
                  {[1, 2].map((number) => (
                    <a
                      key={number}
                      href={destination(menu)}
                      onClick={() => setMenu(null)}
                    >
                      <img
                        src={
                          menu === "Journal"
                            ? `/assets/article-${number}.webp`
                            : menu === "Home & Kitchen"
                              ? content.assets.home
                              : `/assets/menu-${menu === "Women" ? "women" : "men"}-${number}.webp`
                        }
                        alt={`${menu} editorial ${number}`}
                        width="800"
                        height="1200"
                      />
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </header>

      <main id="main">
        {view === "information" && informationPages[informationSlug] ? (
          <section className="about-page">
            <h1>{informationPages[informationSlug].title}</h1>
            <div className="about-prose">
              {informationPages[informationSlug].sections.map(
                ([title, text]) => (
                  <div key={title}>
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </div>
                ),
              )}
              {informationSlug === "contact-support" && (
                <a className="text-link" href="/account/orders/">
                  Open My Orders
                </a>
              )}
            </div>
          </section>
        ) : view === "privacy" ? (
          <PrivacyContent />
        ) : view === "about" ? (
          <AboutContent />
        ) : view === "listing" || view === "wishlist" ? (
          <CatalogPage
            collection={collection}
            wishlistOnly={view === "wishlist"}
            wishlist={wishlist}
            onWish={toggleWish}
            onQuickBuy={quickBuy}
          />
        ) : view === "product" ? (
          currentProduct ? (
            <ProductPage
              product={currentProduct}
              wishlist={wishlist}
              onWish={toggleWish}
              onAdd={addToCart}
              onQuickBuy={quickBuy}
            />
          ) : (
            <section className="catalog-heading">
              <h1>
                {catalogReady ? "Product unavailable" : "Loading product…"}
              </h1>
              <p>This product may be a draft or saved in another browser.</p>
              <a className="text-link" href="/collections/all/">
                Browse products
              </a>
            </section>
          )
        ) : view === "checkout" ? (
          <CheckoutPage
            cart={cart}
            note={orderNote}
            ready={cartReady}
            onComplete={() => {
              setCart([]);
              setOrderNote("");
            }}
          />
        ) : view === "journal" ? (
          <div className="journal-page">
            <h1>Journal</h1>
            <p>News, textiles and the people behind them.</p>{" "}
            <section id="journal" className="articles-section">
              <h2>Featured Articles</h2>
              <div className="article-grid grid md:grid-cols-3">
                {content.articles.map((article) => (
                  <article key={article.title}>
                    <button
                      className="article-image"
                      onClick={() => setPanel(article.title)}
                    >
                      <img
                        src={article.image}
                        alt={article.title}
                        width="1000"
                        height="800"
                        loading="lazy"
                      />
                    </button>
                    <h3>{article.title}</h3>
                    <p>{article.excerpt}</p>
                    <button
                      className="text-link"
                      onClick={() => setPanel(article.title)}
                    >
                      Read more
                    </button>
                  </article>
                ))}
              </div>
            </section>
            <section className="makers-story">
              <h2>Meet the Makers</h2>
              <img
                src="/assets/article-2.webp"
                alt="Handwoven cotton clothing in India"
              />
              <p>
                Discover the hands behind the cloth: spinners, weavers and
                makers carrying India’s textile traditions forward.
              </p>
            </section>
          </div>
        ) : view === "orders" ? (
          <OrdersPage />
        ) : (
          <>
            <section
              className="hero relative overflow-hidden"
              aria-label="Autumn winter campaign"
              aria-roledescription="carousel"
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              onFocusCapture={() => setAutoplay(false)}
            >
              {["men", "women"].map((gender, index) => (
                <div
                  key={gender}
                  className={`hero-slide ${slide === index ? "active" : ""}`}
                  inert={slide !== index}
                  aria-hidden={slide !== index}
                >
                  <picture>
                    <source
                      media="(max-width: 699px)"
                      srcSet={
                        gender === "men"
                          ? content.assets["hero-men-mobile"]
                          : content.assets["hero-women-mobile"]
                      }
                    />
                    <img
                      src={
                        gender === "men"
                          ? content.assets["hero-men"]
                          : content.assets["hero-women"]
                      }
                      alt={`${gender === "men" ? "Men’s" : "Women’s"} Shades of Winter campaign in indigo and layered natural textiles`}
                      width="3508"
                      height="2480"
                      fetchPriority={index === 1 ? "high" : "low"}
                    />
                  </picture>
                  <div className="hero-copy text-center">
                    <p>AW 26 / DROP 4</p>
                    <h1>
                      {index === 0 ? "Shades of Winter" : "AW 26 / DROP 4"}
                    </h1>
                    <a className="text-link" href={collectionHref(gender)}>
                      {gender}
                    </a>
                  </div>
                </div>
              ))}
              <div
                className={`hero-slide film-slide ${slide === 2 ? "active" : ""}`}
                inert={slide !== 2}
                aria-hidden={slide !== 2}
              >
                <video
                  ref={video}
                  loop
                  muted={muted}
                  playsInline
                  preload="none"
                  poster={content.assets.poster}
                >
                  <source src={content.assets.film} type="video/mp4" />
                </video>
                <div className="hero-copy text-center">
                  <h1>THE GUEST LIST</h1>
                  <a
                    className="text-link"
                    href={collectionHref("The Guest List")}
                  >
                    Discover
                  </a>
                </div>
                <button
                  className="sound-button icon-button"
                  aria-label={muted ? "Unmute video" : "Mute video"}
                  onClick={() => setMuted(!muted)}
                >
                  <Icon name={muted ? "mute" : "sound"} />
                </button>
              </div>
              <div className="hero-controls">
                <button
                  className="pause-button"
                  aria-label={autoplay ? "Pause slideshow" : "Play slideshow"}
                  onClick={() => setAutoplay(!autoplay)}
                >
                  {autoplay ? "Ⅱ" : "▷"}
                </button>
                <Dots
                  count={3}
                  active={slide}
                  onChange={(index) => {
                    setSlide(index);
                    setAutoplay(false);
                  }}
                  label="Campaign"
                />
              </div>
            </section>

            <section id="winter" className="winter-copy">
              <p>Shades of Winter</p>
              <p>
                A palette shaped by the quieter tones of winter. Muted greys,
                earthy neutrals and deep blues come together through layered
                textures and considered details. Pieces made to bring warmth,
                ease and character to the season.
              </p>
              <div className="flex gap-3">
                <a
                  className="text-link"
                  href={collectionHref("Shades of Winter", "Men")}
                >
                  MEN
                </a>
                <a
                  className="text-link"
                  href={collectionHref("Shades of Winter", "Women")}
                >
                  WOMEN
                </a>
              </div>
            </section>

            <section
              id="classics"
              className="classics grid grid-cols-2"
              aria-label="Classic collections"
            >
              {["men", "women"].map((gender) => (
                <a
                  key={gender}
                  className="classic-card"
                  href={collectionHref("Classic", gender)}
                >
                  <img
                    src={
                      gender === "men"
                        ? content.assets["classic-men"]
                        : content.assets["classic-women"]
                    }
                    alt={`${gender} in classic indigo clothing`}
                    width="1600"
                    height="1600"
                    loading="lazy"
                  />
                  <div className="classic-copy">
                    <p>CLASSIC</p>
                    <span className="text-link">{gender}</span>
                  </div>
                </a>
              ))}
            </section>

            <section
              className="craft-film"
              aria-label="The Guest List fashion film"
            >
              <video
                loop
                muted
                playsInline
                ref={craftVideo}
                preload="none"
                poster={content.assets.poster}
                aria-label="The Guest List campaign film"
              >
                <source src={content.assets.film} type="video/mp4" />
              </video>
            </section>

            <section id="shop-the-look" className="shop-section">
              <h2>Shop the look</h2>
              <div className="look-stage">
                <button
                  className="round-button previous"
                  aria-label="Previous look"
                  onClick={() => changeLook(lookIndex - 1)}
                >
                  <Chevron direction="left" />
                </button>
                <div className="look-grid">
                  <div className="look-image relative">
                    <img
                      src={look.image}
                      alt={`Look ${lookIndex + 1}: ${look.products.map((p) => p.name).join(", ")}`}
                      width="3083"
                      height="3854"
                      loading="lazy"
                    />
                    {look.products.map((p, i) => (
                      <button
                        key={p.name}
                        className="hotspot"
                        style={{ top: `${p.top}%`, left: `${p.left}%` }}
                        aria-label={`Show ${p.name}`}
                        aria-pressed={i === productIndex}
                        onClick={() => setProductIndex(i)}
                      />
                    ))}
                  </div>
                  <div className="product-card text-center">
                    <button
                      className="product-image"
                      aria-label={`View ${product.name}`}
                      onClick={() => openProduct(product)}
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        width="1000"
                        height="1500"
                        loading="lazy"
                      />
                      <img
                        className="alternate"
                        src={product.alternate}
                        alt=""
                        width="1000"
                        height="1500"
                        loading="lazy"
                      />
                    </button>
                    <h3>{product.name}</h3>
                    <p className="price">{product.price}</p>
                    <button
                      className="outline-button"
                      onClick={() => openProduct(product)}
                    >
                      View product
                    </button>
                    <Dots
                      count={look.products.length}
                      active={productIndex}
                      onChange={setProductIndex}
                      label="Product"
                    />
                  </div>
                </div>
                <button
                  className="round-button next"
                  aria-label="Next look"
                  onClick={() => changeLook(lookIndex + 1)}
                >
                  <Chevron />
                </button>
              </div>
              <Dots
                count={content.looks.length}
                active={lookIndex}
                onChange={changeLook}
                label="Look"
              />
            </section>

            <section id="home-shop" className="home-banner relative">
              <img
                src={content.assets.home}
                alt="Handcrafted rose pink quilt"
                width="3388"
                height="4235"
                loading="lazy"
              />
              <a className="text-link" href={collectionHref("Home & Kitchen")}>
                HOME SHOP
              </a>
            </section>

            <section id="journal" className="articles-section">
              <h2>Featured Articles</h2>
              <div className="article-grid grid md:grid-cols-3">
                {content.articles.map((article) => (
                  <article key={article.title}>
                    <button
                      className="article-image"
                      onClick={() => setPanel(article.title)}
                    >
                      <img
                        src={article.image}
                        alt={article.title}
                        width="1000"
                        height="800"
                        loading="lazy"
                      />
                    </button>
                    <h3>{article.title}</h3>
                    <p>{article.excerpt}</p>
                    <button
                      className="text-link"
                      onClick={() => setPanel(article.title)}
                    >
                      Read more
                    </button>
                  </article>
                ))}
              </div>
              <button
                className="outline-button"
                onClick={() => setPanel("Journal")}
              >
                View all
              </button>
            </section>
            <section className="textile-banner" aria-label="Newsletter">
              <Newsletter featured />
            </section>
          </>
        )}
      </main>

      <Footer />
      <Chat open={chatOpen} onOpenChange={setChatOpen} />

      <dialog
        ref={dialog}
        onClose={(event) => {
          if (event.target === event.currentTarget) setPanel(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setPanel(null);
        }}
        className={
          panel === "Shopping bag"
            ? "cart-drawer"
            : panel === "Search"
              ? `search-overlay ${query.trim() ? "has-query" : ""}`
              : panel === "Product details"
                ? "quick-buy-dialog"
                : ""
        }
        aria-labelledby="panel-title"
      >
        <div className="dialog-content">
          <button
            className="icon-button dialog-close"
            aria-label="Close dialog"
            onClick={() => setPanel(null)}
          >
            <Icon name="close" />
          </button>
          <h2
            id="panel-title"
            className={
              panel === "Search" || panel === "Product details" ? "sr-only" : ""
            }
          >
            {panel === "Shopping bag" ? "Cart" : panel}
          </h2>
          {panel === "Search" ? (
            <>
              <form
                className="search-bar"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (query.trim())
                    window.location.href = `/search/?q=${encodeURIComponent(query.trim())}`;
                }}
              >
                <Icon name="search" />
                <label className="sr-only" htmlFor="search">
                  Search the collection
                </label>
                <input
                  id="search"
                  autoFocus
                  type="search"
                  placeholder="SEARCH FOR…"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                  }}
                />
              </form>
              {query.trim() && (
                <div className="search-body">
                  <aside className="suggestions">
                    <h3>Suggestions</h3>
                    {(query
                      ? suggestions.filter((item) =>
                          item.includes(query.toLowerCase()),
                        )
                      : suggestions
                    )
                      .slice(0, 10)
                      .map((item) => (
                        <button
                          key={item}
                          onClick={() => {
                            setQuery(item);
                          }}
                        >
                          {item}
                        </button>
                      ))}
                  </aside>
                  <div className="search-main">
                    <div
                      className="search-tabs"
                      role="tablist"
                      aria-label="Search results"
                    >
                      {["Products", "Collections", "Pages"].map((tab) => (
                        <button
                          key={tab}
                          role="tab"
                          id={`search-tab-${tab}`}
                          aria-controls="search-tabpanel"
                          aria-selected={searchTab === tab}
                          onClick={() => setSearchTab(tab)}
                          onKeyDown={(event) => {
                            if (
                              event.key === "ArrowRight" ||
                              event.key === "ArrowLeft"
                            ) {
                              event.preventDefault();
                              const tabs = ["Products", "Collections", "Pages"];
                              const next =
                                tabs[
                                  (tabs.indexOf(tab) +
                                    (event.key === "ArrowRight" ? 1 : 2)) %
                                    3
                                ];
                              setSearchTab(next);
                              document
                                .getElementById(`search-tab-${next}`)
                                ?.focus();
                            }
                          }}
                          tabIndex={searchTab === tab ? 0 : -1}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    <div
                      role="tabpanel"
                      id="search-tabpanel"
                      aria-labelledby={`search-tab-${searchTab}`}
                    >
                      {searchTab === "Products" ? (
                        <>
                          {matches.length ? (
                            <div className="search-product-grid">
                              {matches.slice(0, 4).map((item) => (
                                <button
                                  className="search-product"
                                  key={item.name}
                                  onClick={() => openProduct(item)}
                                >
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    width="800"
                                    height="1200"
                                  />
                                  <h3>{item.name}</h3>
                                  <p>{item.price}</p>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="search-empty">
                              <p>No products found for “{query}”.</p>
                              <button
                                className="text-link"
                                onClick={() => setQuery("")}
                              >
                                Browse all demo products
                              </button>
                            </div>
                          )}
                          {matches.length > 0 && (
                            <button
                              className="solid-button search-view-all"
                              onClick={() => {
                                window.location.href = `/search/?q=${encodeURIComponent(query.trim())}`;
                              }}
                            >
                              View all results
                            </button>
                          )}
                        </>
                      ) : searchTab === "Collections" ? (
                        <div className="search-collections">
                          {[
                            "Shades of Winter",
                            "The Guest List",
                            "Classic",
                            "Home & Kitchen",
                          ]
                            .filter(
                              (item) =>
                                !query ||
                                item
                                  .toLowerCase()
                                  .includes(query.toLowerCase()),
                            )
                            .map((item, i) => (
                              <a
                                key={item}
                                href={collectionHref(item)}
                                onClick={() => setPanel(null)}
                              >
                                <img
                                  src={
                                    item === "Home & Kitchen"
                                      ? content.assets.home
                                      : `/assets/menu-${i % 2 ? "women" : "men"}-1.webp`
                                  }
                                  alt=""
                                />
                                <h3>{item}</h3>
                              </a>
                            ))}
                        </div>
                      ) : (
                        <div className="search-pages">
                          {["About us", "Journal", "Sign in"]
                            .filter(
                              (item) =>
                                !query ||
                                item
                                  .toLowerCase()
                                  .includes(query.toLowerCase()),
                            )
                            .map((item) => (
                              <a
                                key={item}
                                href={
                                  item === "About us"
                                    ? "/about"
                                    : item === "Journal"
                                      ? "/journal/"
                                      : "/account/login"
                                }
                                onClick={() => setPanel(null)}
                              >
                                {item}
                              </a>
                            ))}
                        </div>
                      )}
                      {searchTab !== "Products" && (
                        <p className="search-hint">
                          Explore the {searchTab.toLowerCase()} above, or try a
                          different search.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : panel === "Product details" && selectedProduct ? (
            <QuickBuy
              key={selectedProduct.slug}
              product={selectedProduct}
              onAdd={addToCart}
            />
          ) : panel === "Shopping bag" ? (
            <>
              {cart.length === 0 ? (
                <div className="cart-empty">Your cart is empty</div>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((line) => {
                      const item = allProducts.find(
                        (p) => p.name === line.name,
                      )!;
                      return (
                        <article
                          className="cart-item"
                          key={`${line.name}-${line.size}`}
                        >
                          <button
                            className="cart-item-image"
                            onClick={() => openProduct(item)}
                          >
                            <img src={item.image} alt={item.name} />
                          </button>
                          <div>
                            <h3>{item.name}</h3>
                            <p>{item.price}</p>
                            <p>{line.size}</p>
                            <div className="quantity-control">
                              <button
                                aria-label={`Decrease quantity of ${line.name}, size ${line.size}`}
                                onClick={() =>
                                  updateQuantity(line.name, line.size, -1)
                                }
                              >
                                −
                              </button>
                              <span aria-live="polite">{line.quantity}</span>
                              <button
                                aria-label={`Increase quantity of ${line.name}, size ${line.size}`}
                                disabled={line.quantity >= item.stock}
                                onClick={() =>
                                  updateQuantity(line.name, line.size, 1)
                                }
                              >
                                +
                              </button>
                            </div>
                            <button
                              className="text-link remove-item"
                              onClick={() =>
                                setCart((lines) =>
                                  lines.filter(
                                    (entry) =>
                                      entry.name !== line.name ||
                                      entry.size !== line.size,
                                  ),
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <section className="cart-gift">
                    <h3>Make it more special with</h3>
                    <div>
                      <img
                        src="/assets/gift-wrapping.svg"
                        alt="Indigo gift wrapping"
                      />
                      <div>
                        <h3>Gift wrapping</h3>
                        <p>₹ 300.00</p>
                        <button
                          className="text-link"
                          onClick={() => {
                            const gift = catalog.find(
                              (p) => p.slug === "gift-wrapping",
                            )!;
                            if (cart.some((line) => line.name === gift.name))
                              setCart((lines) =>
                                lines.filter((line) => line.name !== gift.name),
                              );
                            else addToCart(gift, "One size");
                          }}
                        >
                          {cart.some((line) => line.name === "Gift Wrapping")
                            ? "Remove gift wrapping"
                            : "Add to cart"}
                        </button>
                      </div>
                    </div>
                  </section>
                  <div className="cart-summary">
                    <button
                      className="text-link order-note-toggle"
                      aria-expanded={noteOpen}
                      onClick={() => setNoteOpen(!noteOpen)}
                    >
                      Add order note
                    </button>
                    {noteOpen && (
                      <label className="order-note">
                        Order note
                        <textarea
                          value={orderNote}
                          onChange={(event) => setOrderNote(event.target.value)}
                          maxLength={500}
                        />
                      </label>
                    )}
                    <div>
                      <span>Subtotal</span>
                      <span>{money(subtotal)}</span>
                    </div>
                    <p>Shipping and taxes calculated at checkout.</p>
                    <button
                      className="solid-button"
                      onClick={() => {
                        window.location.href = "/checkout/";
                      }}
                    >
                      Buy now · {money(subtotal)}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : content.articles.some((a) => a.title === panel) ? (
            content.articles
              .filter((a) => a.title === panel)
              .map((a) => (
                <article key={a.title}>
                  <img
                    className="dialog-article-image"
                    src={a.image}
                    alt={a.title}
                  />
                  <p>{a.excerpt}</p>
                  <p>
                    In this ma-shu editorial preview, we explore the
                    relationship between everyday objects and the skills that
                    bring them to life. Texture, colour, and the small marks of
                    making offer a way to see familiar materials with fresh
                    attention.
                  </p>
                  <p>
                    Discover more pieces and stories in the collection, where
                    each season begins with a conversation between craft and
                    contemporary life.
                  </p>
                  <a className="text-link" href="/collections/all/">
                    Explore the collection
                  </a>
                </article>
              ))
          ) : panel === "Journal" ? (
            <div className="journal-list">
              {content.articles.map((a) => (
                <button
                  className="text-link"
                  key={a.title}
                  onClick={() => setPanel(a.title)}
                >
                  {a.title}
                </button>
              ))}
            </div>
          ) : (
            <InfoPanel title={panel || "Help"} />
          )}
        </div>
        {(panel === "Search" ||
          (panel === "Shopping bag" && cart.length === 0)) && (
          <button
            className="chat-button"
            aria-label="Open help"
            onClick={() => {
              setPanel(null);
              setChatOpen(true);
            }}
          >
            <Icon name="chat" />
          </button>
        )}
      </dialog>
    </>
  );
}

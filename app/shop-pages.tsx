"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  catalog,
  collectionHref,
  matchesQuery,
  searchRank,
  money,
  productHref,
  type CartLine,
  type Product,
} from "./catalog";

import AddressBook from "./account/account-sections";
import { customerClient } from "./customer-auth";
import { useCatalog } from "./commerce";
import { remoteCommerce, placeMarketplaceOrder } from "./medusa";

type SharedActions = {
  wishlist: string[];
  onWish: (slug: string) => void;
  onQuickBuy: (product: Product) => void;
};
type Filters = {
  brand: string[];
  gender: string[];
  category: string[];
  color: string[];
  size: string[];
  available: boolean;
  min: string;
  max: string;
};
const emptyFilters: Filters = {
  brand: [],
  gender: [],
  category: [],
  color: [],
  size: [],
  available: false,
  min: "",
  max: "",
};
const normal = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function collectionProducts(collection: string, products = catalog) {
  let result = products.filter(
    (product) => product.category !== "Gift wrapping",
  );
  const words = collection.replace(/^(men|women)-/, "");
  const gender =
    collection === "men" || collection.startsWith("men-")
      ? "Men"
      : collection === "women" || collection.startsWith("women-")
        ? "Women"
        : "";
  if (gender)
    result = result.filter(
      (product) => product.gender === gender || product.gender === "Unisex",
    );
  const category =
    words === "t-shirts"
      ? "T-Shirts"
      : words === "shoes-accessories"
        ? "Shoes|Accessories"
        : words === "home-kitchen"
          ? "Quilts|Rugs|Accessories"
          : words === "sweatshirt-capsule"
            ? "Sweatshirts"
            : words === "gifting" || words.startsWith("gifting-edit")
              ? "Accessories|Shirts|Quilts"
              : [
                    "shirts",
                    "trousers",
                    "dresses",
                    "sweatshirts",
                    "jackets",
                    "accessories",
                    "quilts",
                    "rugs",
                  ].includes(words)
                ? words
                : "";
  if (category)
    result = result.filter((product) =>
      category
        .toLowerCase()
        .split("|")
        .includes(product.category.toLowerCase()),
    );
  else if (!["all", "new-arrivals", "men", "women"].includes(collection))
    result = result.filter(
      (product) =>
        normal(product.collection) === normal(words) ||
        (words === "kala-cotton-edit" && /cotton/i.test(product.material)),
    );
  return result;
}

export function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.4 4.6a5.3 5.3 0 0 0-7.5 0l-.9.9-.9-.9a5.3 5.3 0 0 0-7.5 7.5L12 21l8.4-8.9a5.3 5.3 0 0 0 0-7.5Z" />
    </svg>
  );
}

function SizeGuide({
  product,
  open,
  onClose,
  nested = false,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
  nested?: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const guideId = useId();
  const [unit, setUnit] = useState("Inches");
  useEffect(() => {
    if (open) modal.current?.showModal();
    else modal.current?.close();
  }, [open]);
  const bottoms = /trouser|bottom/i.test(product.category);
  const rows: [string, number | string, number][] = bottoms
    ? [
        ["Fits body waist", 26, 2],
        ["Garment waist", 36, 2],
        ["Hip", 46, 2],
        ["Outseam", 39, 0.5],
        ["Rise", "Mid Rise", 0],
        ["Fit intent", "Regular", 0],
        ["Leg", "Wide", 0],
      ]
    : [
        ["Chest", 40, 2],
        ["Length", 28, 0.5],
        ["Sleeve", 23, 0.5],
        ["Shoulder", 18, 0.5],
        ["Fit intent", "Relaxed", 0],
      ];
  return (
    <dialog
      ref={modal}
      className={`measurement-dialog ${nested ? "nested-guide" : ""}`}
      aria-labelledby={`${guideId}-title`}
      onClose={(event) => {
        event.stopPropagation();
        onClose();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <header>
        <h2 id={`${guideId}-title`}>Size Guide</h2>
        <button aria-label="Close size guide" onClick={onClose}>
          ×
        </button>
      </header>
      <div
        className="measurement-tabs"
        role="tablist"
        aria-label="Measurement units"
      >
        {["Inches", "Cm"].map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={unit === value}
            aria-controls={`${guideId}-panel`}
            id={`${guideId}-${value}`}
            onClick={() => setUnit(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <div
        className="measurement-body"
        id={`${guideId}-panel`}
        role="tabpanel"
        aria-labelledby={`${guideId}-${unit}`}
      >
        <div
          className="measurement-scroll"
          tabIndex={0}
          role="region"
          aria-label="Size measurements, scroll for all sizes"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Size</th>
                {product.sizes.map((size) => (
                  <th scope="col" key={size}>
                    {size}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, base, step]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {product.sizes.map((size, i) => (
                    <td key={size}>
                      {typeof base === "number"
                        ? Number(
                            (
                              (base + step * i) *
                              (unit === "Cm" ? 2.54 : 1)
                            ).toFixed(1),
                          )
                        : base}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="measurement-scroll-note">
          ← Scroll horizontally to see all sizes →
        </p>
        <div className="measurement-note">
          <strong>Note:</strong>
          <div>
            <p>~ {bottoms ? "Regular Fit" : "Relaxed Fit"}</p>
            <p>
              For a neater, slightly trimmer look → size down.
              <br />
              For the intended balanced fit → take your regular size.
              <br />
              If you like a more relaxed feel → size up.
            </p>
            {bottoms && (
              <p>
                ~ Wide Leg
                <br />
                Fuller through the leg with a relaxed fall.
              </p>
            )}
            <p className="demo-note">
              Sample measurements for this demo. Allow 1–2 cm variation.
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function QuickBuy({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product, size: string) => void;
}) {
  const [size, setSize] = useState(product.sizes[0]);
  const [image, setImage] = useState(0);
  const [guide, setGuide] = useState(false);
  return (
    <div className="quick-product">
      <div className="quick-gallery">
        <img
          src={product.gallery[image]}
          alt={`${product.name}, view ${image + 1}`}
          width="800"
          height="1200"
        />
        <div className="quick-gallery-dots" aria-label="Product images">
          {product.gallery.map((src, i) => (
            <button
              key={src}
              aria-label={`Quick view image ${i + 1}`}
              aria-current={image === i ? "true" : undefined}
              onClick={() => setImage(i)}
            />
          ))}
        </div>
      </div>
      <div className="quick-product-info">
        <h3>{product.name}</h3>
        <p className="single-price">{product.price}</p>
        <p className="tax-note">Tax included.</p>
        <button
          className="size-guide-link text-link"
          onClick={() => setGuide(true)}
          aria-haspopup="dialog"
        >
          View Size Guide
        </button>
        <label className="product-size">
          Size:
          <select
            aria-label="Quick buy size"
            value={size}
            onChange={(event) => setSize(event.target.value)}
          >
            {product.sizes.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <button
          className="solid-button quick-add"
          disabled={!product.stock}
          onClick={() => onAdd(product, size)}
        >
          {product.stock ? "Add to cart" : "Sold out"}
        </button>
        <a
          className="outline-button makers-button"
          href={`${productHref(product)}#product-makers`}
        >
          Meet the makers
        </a>
        <a className="text-link quick-details" href={productHref(product)}>
          View details
        </a>
      </div>
      <SizeGuide
        product={product}
        open={guide}
        onClose={() => setGuide(false)}
        nested
      />
    </div>
  );
}

function ProductCard({
  product,
  wishlist,
  onWish,
  onQuickBuy,
}: SharedActions & { product: Product }) {
  return (
    <article className="catalog-card">
      <div className="catalog-picture">
        <a href={productHref(product)} aria-label={product.name}>
          <img
            src={product.image}
            alt={product.name}
            width="800"
            height="1200"
            loading="lazy"
          />
          <img
            className="catalog-alternate"
            src={
              product.gallery.find((image) => image !== product.image) ||
              product.alternate
            }
            alt=""
            width="800"
            height="1200"
            loading="lazy"
          />
        </a>
        <button
          className="wish-button"
          aria-label={`${wishlist.includes(product.slug) ? "Remove" : "Save"} ${product.name} ${wishlist.includes(product.slug) ? "from" : "to"} wishlist`}
          aria-pressed={wishlist.includes(product.slug)}
          onClick={() => onWish(product.slug)}
        >
          <HeartIcon filled={wishlist.includes(product.slug)} />
        </button>
        <button
          className="quick-buy"
          aria-label={`Choose options for ${product.name}`}
          disabled={!product.stock}
          onClick={() => onQuickBuy(product)}
        >
          {product.stock ? "+" : "Sold out"}
        </button>
      </div>
      {product.brand && (
        <p className="product-brand">
          {product.brand.replace("Openloop", "ma-shu")}
        </p>
      )}
      <h3>
        <a href={productHref(product)}>{product.name}</a>
      </h3>
      <p>{product.price}</p>
    </article>
  );
}

const sortOptions = [
  ["featured", "Featured"],
  ["relevance", "Most relevant"],
  ["best-selling", "Best selling"],
  ["title-asc", "Alphabetically, A–Z"],
  ["title-desc", "Alphabetically, Z–A"],
  ["price-asc", "Price, low to high"],
  ["price-desc", "Price, high to low"],
  ["oldest", "Date, old to new"],
  ["newest", "Date, new to old"],
] as const;

function SortMenu({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const options =
      root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    const selected = sortOptions.findIndex(([key]) => key === value);
    options?.[Math.max(0, selected)]?.focus();
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, value]);
  return (
    <div
      className="catalog-sort"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
        if (
          !open ||
          !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
        )
          return;
        event.preventDefault();
        const options = Array.from(
          root.current?.querySelectorAll<HTMLButtonElement>(
            '[role="option"]',
          ) || [],
        );
        const current = options.indexOf(
          document.activeElement as HTMLButtonElement,
        );
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? options.length - 1
              : (current +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  options.length) %
                options.length;
        options[next]?.focus();
      }}
    >
      <button
        ref={trigger}
        className="catalog-sort-trigger"
        aria-label={`Sort by: ${sortOptions.find(([key]) => key === value)?.[1] || "Featured"}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="catalog-sort-options"
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (!open && ["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        Sort by{" "}
        <svg viewBox="0 0 16 10" aria-hidden="true">
          <path d="m2 2 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div
          id="catalog-sort-options"
          className="catalog-sort-options"
          role="listbox"
          aria-label="Sort products"
        >
          {sortOptions.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="option"
              aria-selected={value === key}
              onClick={() => {
                onChange(key);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CatalogPage({
  collection,
  wishlistOnly,
  ...actions
}: SharedActions & { collection: string; wishlistOnly: boolean }) {
  const { products: catalog } = useCatalog();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState("featured");
  const [columns, setColumns] = useState(3);
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [ready, setReady] = useState(false);
  const resultsTop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 699px)");
    const resizeGrid = () =>
      setColumns(narrow.matches ? 2 : filtersOpen ? 3 : 4);
    resizeGrid();
    narrow.addEventListener("change", resizeGrid);
    return () => narrow.removeEventListener("change", resizeGrid);
  }, [filtersOpen]);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      setQuery(params.get("q") || "");
      setSort(
        params.get("sort") ||
          (collection === "new-arrivals" ? "newest" : "featured"),
      );
      setPage(Math.max(1, Number(params.get("page")) || 1));
      setFilters({
        brand: params.getAll("brand"),
        gender: params.getAll("gender"),
        category: params.getAll("category"),
        color: params.getAll("color"),
        size: params.getAll("size"),
        available: params.get("available") === "1",
        min: params.get("min") || "",
        max: params.get("max") || "",
      });
      setReady(true);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (sort !== "featured") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    for (const key of ["brand", "gender", "category", "color", "size"] as const)
      filters[key].forEach((value) => params.append(key, value));
    if (filters.available) params.set("available", "1");
    if (filters.min) params.set("min", filters.min);
    if (filters.max) params.set("max", filters.max);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${params.size ? `?${params}` : ""}`,
    );
  }, [query, sort, page, filters, ready]);
  const isSearch = collection === "search";
  const base = wishlistOnly
    ? catalog.filter((product) => actions.wishlist.includes(product.slug))
    : isSearch
      ? catalog.filter((product) => product.category !== "Gift wrapping")
      : collectionProducts(collection, catalog);
  let filtered = base.filter(
    (product) =>
      matchesQuery(product, query) &&
      (!filters.brand.length ||
        filters.brand.includes(product.brand || "ma-shu")) &&
      (!filters.gender.length || filters.gender.includes(product.gender)) &&
      (!filters.category.length ||
        filters.category.includes(product.category)) &&
      (!filters.color.length || filters.color.includes(product.color)) &&
      (!filters.size.length ||
        filters.size.some((size) => product.sizes.includes(size))) &&
      (!filters.available || product.stock > 0) &&
      (!filters.min || product.amount >= Number(filters.min)) &&
      (!filters.max || product.amount <= Number(filters.max)),
  );
  const order = [...filtered];
  filtered = filtered
    .slice()
    .sort((a, b) =>
      sort === "price-asc"
        ? a.amount - b.amount
        : sort === "price-desc"
          ? b.amount - a.amount
          : sort === "title-asc"
            ? a.name.localeCompare(b.name)
            : sort === "title-desc"
              ? b.name.localeCompare(a.name)
              : sort === "newest"
                ? order.indexOf(b) - order.indexOf(a)
                : sort === "oldest"
                  ? order.indexOf(a) - order.indexOf(b)
                  : sort === "best-selling"
                    ? b.stock - a.stock
                    : query
                      ? searchRank(b, query) - searchRank(a, query)
                      : 0,
    );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const shown = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const title = wishlistOnly
    ? "Wishlist"
    : isSearch
      ? "Search results"
      : collection
          .replace(/-/g, " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const activeCount =
    filters.brand.length +
    filters.gender.length +
    filters.category.length +
    filters.color.length +
    filters.size.length +
    Number(filters.available) +
    Number(Boolean(filters.min || filters.max));
  function update(key: keyof Filters, value: string | boolean) {
    setPage(1);
    setFilters((old) => ({
      ...old,
      [key]: Array.isArray(old[key])
        ? (old[key] as string[]).includes(String(value))
          ? (old[key] as string[]).filter((item) => item !== value)
          : [...(old[key] as string[]), value]
        : value,
    }));
  }
  function changePage(value: number) {
    setPage(value);
    resultsTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <section className="catalog-page">
      <div className="catalog-heading">
        <h1>{title}</h1>
        {isSearch && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
            }}
          >
            <label className="sr-only" htmlFor="results-query">
              Search products
            </label>
            <input
              id="results-query"
              type="search"
              placeholder="Search for…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
            <button type="submit" className="outline-button">
              Search
            </button>
          </form>
        )}
      </div>
      <div className="collection-content">
        <div
          className={`catalog-toolbar ${filtersOpen ? "has-open-filters" : ""}`}
          ref={resultsTop}
        >
          <div>
            <button
              hidden={filtersOpen}
              aria-expanded={filtersOpen}
              aria-controls="catalog-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              Filter {activeCount ? `(${activeCount})` : ""}
            </button>
          </div>
          <p role="status">{filtered.length} products</p>{" "}
          <SortMenu
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />
        </div>
        <div className={`listing-layout ${filtersOpen ? "filters-open" : ""}`}>
          {filtersOpen && (
            <aside id="catalog-filters" className="catalog-filters">
              <div className="filter-heading">
                <h2>Filters</h2>
                <button
                  aria-label="Close filters"
                  onClick={() => setFiltersOpen(false)}
                >
                  ×
                </button>
              </div>
              <details className="filter-display">
                <summary>Display</summary>{" "}
                <div className="grid-controls">
                  {[2, 3, 4].map((count) => (
                    <button
                      key={count}
                      aria-label={`Show ${count} columns`}
                      aria-pressed={columns === count}
                      onClick={() => setColumns(count)}
                    >
                      <span
                        style={{ gridTemplateColumns: `repeat(${count}, 3px)` }}
                      >
                        {Array.from({ length: count }, (_, i) => (
                          <i key={i} />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              </details>
              {(
                [
                  ["brand", "Brand"],
                  ["gender", "Gender"],
                  ["category", "Product type"],
                  ["color", "Color"],
                  ["size", "Size"],
                ] as const
              ).map(([key, label]) => (
                <details key={key}>
                  <summary>{label}</summary>
                  {Array.from(
                    new Set(
                      base.flatMap((product) =>
                        key === "size"
                          ? product.sizes
                          : [product[key] || "ma-shu"],
                      ),
                    ),
                  )
                    .sort()
                    .map((value) => (
                      <label key={value}>
                        <input
                          type="checkbox"
                          checked={filters[key].includes(value)}
                          onChange={() => update(key, value)}
                        />
                        {value === "Openloop" ? "ma-shu" : value}
                        <span>
                          {
                            base.filter((product) =>
                              key === "size"
                                ? product.sizes.includes(value)
                                : (product[key] || "ma-shu") === value,
                            ).length
                          }
                        </span>
                      </label>
                    ))}
                </details>
              ))}
              <details>
                <summary>Availability</summary>
                <label>
                  <input
                    type="checkbox"
                    checked={filters.available}
                    onChange={(event) =>
                      update("available", event.target.checked)
                    }
                  />
                  In stock
                </label>
              </details>
              <details>
                <summary>Price</summary>
                <div className="price-filter">
                  <label>
                    From
                    <input
                      aria-label="Minimum price"
                      type="number"
                      min="0"
                      value={filters.min}
                      onChange={(event) => update("min", event.target.value)}
                    />
                  </label>
                  <label>
                    To
                    <input
                      aria-label="Maximum price"
                      type="number"
                      min="0"
                      value={filters.max}
                      onChange={(event) => update("max", event.target.value)}
                    />
                  </label>
                </div>
              </details>
              <button
                className="text-link"
                onClick={() => {
                  setFilters(emptyFilters);
                  setPage(1);
                }}
              >
                Clear all filters
              </button>
            </aside>
          )}
          <div className="catalog-results">
            {activeCount > 0 && (
              <div className="active-filters">
                {(
                  ["brand", "gender", "category", "color", "size"] as const
                ).flatMap((key) =>
                  filters[key].map((value) => (
                    <button
                      key={key + value}
                      onClick={() => update(key, value)}
                    >
                      {value} ×
                    </button>
                  )),
                )}
                {filters.available && (
                  <button onClick={() => update("available", false)}>
                    In stock ×
                  </button>
                )}
                {(filters.min || filters.max) && (
                  <button
                    onClick={() => {
                      setFilters((old) => ({ ...old, min: "", max: "" }));
                      setPage(1);
                    }}
                  >
                    Price ×
                  </button>
                )}
                <button
                  className="text-link"
                  onClick={() => {
                    setFilters(emptyFilters);
                    setPage(1);
                  }}
                >
                  Clear all
                </button>
              </div>
            )}
            {shown.length ? (
              <div
                className="catalog-products"
                style={{ "--catalog-columns": columns } as CSSProperties}
              >
                {shown.map((product) => (
                  <ProductCard
                    key={product.slug}
                    product={product}
                    {...actions}
                  />
                ))}
              </div>
            ) : (
              <div className="catalog-no-results">
                <h2>
                  {wishlistOnly && !base.length
                    ? "Your wishlist is empty"
                    : "No products found"}
                </h2>
                <p>
                  {wishlistOnly && !base.length
                    ? "Save pieces with the heart icon to find them here."
                    : "Try a different search or remove some filters."}
                </p>
                <button
                  className="outline-button"
                  onClick={() => {
                    setFilters(emptyFilters);
                    setQuery("");
                    setPage(1);
                    if (!base.length)
                      window.location.href = "/collections/all/";
                  }}
                >
                  {base.length
                    ? "Reset search and filters"
                    : "Explore the collection"}
                </button>
              </div>
            )}
            <div className="catalog-pagination">
              <nav aria-label="Product pagination">
                <button
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => changePage(currentPage - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: pages }, (_, i) => (
                  <button
                    key={i}
                    aria-label={`Page ${i + 1}`}
                    aria-current={currentPage === i + 1 ? "page" : undefined}
                    onClick={() => changePage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  aria-label="Next page"
                  disabled={currentPage === pages}
                  onClick={() => changePage(currentPage + 1)}
                >
                  ›
                </button>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductPage({
  product,
  onAdd,
  ...actions
}: SharedActions & {
  product: Product;
  onAdd: (product: Product, size: string, quantity: number) => void;
}) {
  const { products: catalog } = useCatalog();
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState(product.sizes[0]);
  const [guide, setGuide] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [review, setReview] = useState(0);
  const [relatedPage, setRelatedPage] = useState(0);
  const imageDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (zoom) imageDialog.current?.showModal();
    else imageDialog.current?.close();
  }, [zoom]);
  const related = catalog
    .filter(
      (item) =>
        item.slug !== product.slug && item.category === product.category,
    )
    .slice(0, 9);
  const testimonials = [
    "A beautifully considered piece. The fabric feels even better in person.",
    "The relaxed fit and thoughtful details make this an everyday favourite.",
    "An easy shopping experience and a lovely addition to my wardrobe.",
  ];
  return (
    <>
      <section className="single-product">
        <div className="product-thumbnails">
          {product.gallery.map((image, i) => (
            <button
              key={image}
              aria-label={`View image ${i + 1}`}
              aria-current={imageIndex === i ? "true" : undefined}
              onClick={() => setImageIndex(i)}
            >
              <img
                src={image}
                alt={`${product.name}, view ${i + 1}`}
                width="100"
                height="150"
              />
            </button>
          ))}
        </div>
        <div className="main-product-photo">
          <button aria-label="Zoom product image" onClick={() => setZoom(true)}>
            <img
              src={product.gallery[imageIndex]}
              alt={`${product.name}, view ${imageIndex + 1}`}
              width="1400"
              height="2100"
              fetchPriority="high"
            />
          </button>
          <div className="gallery-controls">
            <button
              aria-label="Previous product image"
              onClick={() =>
                setImageIndex(
                  (imageIndex + product.gallery.length - 1) %
                    product.gallery.length,
                )
              }
            >
              ‹
            </button>
            <span>
              {imageIndex + 1} / {product.gallery.length}
            </span>
            <button
              aria-label="Next product image"
              onClick={() =>
                setImageIndex((imageIndex + 1) % product.gallery.length)
              }
            >
              ›
            </button>
          </div>
        </div>
        <div className="single-product-info">
          {product.brand && (
            <p className="product-brand">
              {product.brand.replace("Openloop", "ma-shu")}
            </p>
          )}
          <div className="product-title-row">
            <h1>{product.name}</h1>
            <button
              className="product-wish"
              aria-label="Save product to wishlist"
              aria-pressed={actions.wishlist.includes(product.slug)}
              onClick={() => actions.onWish(product.slug)}
            >
              <HeartIcon filled={actions.wishlist.includes(product.slug)} />
            </button>
          </div>
          <p className="sku">
            SKU: {product.sku}/{size}
          </p>
          <p className="single-price">{product.price}</p>
          <p className="tax-note">Tax included.</p>
          <button
            className="size-guide-link text-link"
            onClick={() => setGuide(!guide)}
            aria-expanded={guide}
          >
            View Size Guide
          </button>
          <SizeGuide
            product={product}
            open={guide}
            onClose={() => setGuide(false)}
          />
          <label className="product-size">
            Size:
            <select
              aria-label="Product size"
              value={size}
              onChange={(event) => setSize(event.target.value)}
            >
              {product.sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="product-purchase-row">
            <button
              className="solid-button"
              disabled={!product.stock}
              onClick={() => onAdd(product, size, 1)}
            >
              {product.stock ? "Add to cart" : "Sold out"}
            </button>
          </div>
          <button
            className="outline-button makers-button"
            onClick={() =>
              document
                .getElementById("product-makers")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
          >
            Meet the makers
          </button>
          <p className="craft-caption">
            Thoughtfully Made With Natural Materials
            <span>Discover The Sample Maker Story On The Link Above</span>
          </p>
          <div className="product-accordions">
            <details name="product-information" open>
              <summary>Product details</summary>
              <p>
                {product.name}. A relaxed, considered piece in{" "}
                {product.color.toLowerCase()}, selected for the ma-shu
                demonstration collection.
              </p>
              <ul>
                <li>{product.material}.</li>
                <li>Comfortable proportions with thoughtful finishing.</li>
                <li>
                  Explore the gallery for fabric and construction details.
                </li>
              </ul>
            </details>
            <details name="product-information">
              <summary>Wash care</summary>
              <p>
                Wash separately in cold water with mild detergent. Dry flat in
                shade. Avoid bleach and direct sunlight. Sample care guidance;
                check the garment label before washing.
              </p>
            </details>
            <details name="product-information">
              <summary>Shipment and delivery</summary>
              <p>
                Demo shipping within India is free. Sample dispatch: 3–5
                business days. No physical shipment is created by this
                storefront.
              </p>
            </details>
            <details name="product-information">
              <summary>Return and exchange</summary>
              <p>
                Demo returns can be explored through the help widget. No real
                return or exchange is submitted. Keep the order number handy
                when asking about your demo order.
              </p>
            </details>
            <details name="product-information">
              <summary>More information</summary>
              <p>
                ma-shu sample catalog · {product.material} · SKU {product.sku}.
                Product availability and prices are demonstration data.
              </p>
            </details>
          </div>
        </div>
      </section>
      <section className="product-makers" id="product-makers">
        <p>Meet the makers</p>
        <h2>Considered from fibre to finish</h2>
        <p>
          Every piece has a story. Explore texture, traditional techniques, and
          the people behind the language of craft in our sample editorial
          collection.
        </p>
        <a className="text-link" href="/about/">
          Discover ma-shu
        </a>
      </section>
      {related.length > 0 && (
        <section className="related-section">
          <div>
            <h2>Related products</h2>
            <div className="related-controls">
              <button
                aria-label="Previous related products"
                disabled={relatedPage === 0}
                onClick={() => setRelatedPage(relatedPage - 1)}
              >
                ‹
              </button>
              <button
                aria-label="Next related products"
                disabled={(relatedPage + 1) * 3 >= related.length}
                onClick={() => setRelatedPage(relatedPage + 1)}
              >
                ›
              </button>
            </div>
          </div>
          <div
            className="catalog-products"
            style={{ "--catalog-columns": 3 } as CSSProperties}
          >
            {related.slice(relatedPage * 3, relatedPage * 3 + 3).map((item) => (
              <ProductCard key={item.slug} product={item} {...actions} />
            ))}
          </div>
        </section>
      )}
      <section className="product-testimonials">
        <p>Testimonials</p>
        <blockquote>“{testimonials[review]}”</blockquote>
        <p>ma-shu sample review</p>
        <div>
          {testimonials.map((_, i) => (
            <button
              key={i}
              aria-label={`Show review ${i + 1}`}
              aria-pressed={review === i}
              onClick={() => setReview(i)}
            >
              ●
            </button>
          ))}
        </div>
      </section>
      <section className="product-faq">
        <p>Need help?</p>
        <h2>Frequently asked questions</h2>
        {[
          [
            "How and where is it made?",
            "Our sample catalog celebrates traditional textile techniques and considered design. See the product details and About page for this demo’s editorial context.",
          ],
          [
            "What is the cost of shipping?",
            "Demo shipping within India is free. No real shipment is created.",
          ],
          [
            "What payment methods do you accept?",
            "Checkout uses a demo payment method. No card details or real payment are collected.",
          ],
        ].map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <dialog
        className="image-zoom"
        aria-label="Product image zoom"
        ref={imageDialog}
        onClose={() => setZoom(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setZoom(false);
        }}
      >
        <button
          className="zoom-close"
          aria-label="Close image zoom"
          onClick={() => setZoom(false)}
        >
          ×
        </button>
        <img src={product.gallery[imageIndex]} alt={product.name} />
        <div>
          <button
            aria-label="Previous zoomed image"
            onClick={() =>
              setImageIndex(
                (imageIndex + product.gallery.length - 1) %
                  product.gallery.length,
              )
            }
          >
            ‹
          </button>
          <span>
            {imageIndex + 1} / {product.gallery.length}
          </span>
          <button
            aria-label="Next zoomed image"
            onClick={() =>
              setImageIndex((imageIndex + 1) % product.gallery.length)
            }
          >
            ›
          </button>
        </div>
      </dialog>
    </>
  );
}

type Order = {
  id: string;
  email: string;
  name: string;
  address: string;
  date: string;
  items: CartLine[];
  total: number;
  discount: number;
  note: string;
  status: string;
};
function readOrders(): Order[] {
  try {
    const data = JSON.parse(localStorage.getItem("openloop-orders") || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
export function CheckoutPage({
  cart,
  note,
  ready,
  onComplete,
}: {
  cart: CartLine[];
  note: string;
  ready: boolean;
  onComplete: () => void;
}) {
  const { products: catalog, ready: catalogLoaded } = useCatalog();
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState<Order | null>(null);
  const [placing, setPlacing] = useState(false);
  const [signedCustomer, setSignedCustomer] = useState(false);
  const [contact, setContact] = useState<Record<string, string>>({});
  useEffect(() => {
    if (
      !localStorage.getItem("ma-shu-customer-token") &&
      !sessionStorage.getItem("ma-shu-customer-token")
    )
      return;
    customerClient(Boolean(localStorage.getItem("ma-shu-customer-token")))
      .then(({ client }) => client.store.customer.retrieve())
      .then(({ customer }) => {
        setSignedCustomer(true);
        const profile = (customer.metadata?.profile || {}) as Record<
          string,
          string
        >;
        const address =
          customer.addresses?.find((a) => a.is_default_shipping) ||
          customer.addresses?.[0];
        setContact({
          email: customer.email || "",
          name: address
            ? [address.first_name, address.last_name].filter(Boolean).join(" ")
            : [customer.first_name, customer.last_name]
                .filter(Boolean)
                .join(" "),
          phone: address?.phone || customer.phone || "",
          address: address?.address_1 || profile.address || "",
          city: address?.city || profile.city || "",
          postal: address?.postal_code || profile.postal_code || "",
        });
      })
      .catch(() => {});
  }, []);
  const subtotal = cart.reduce(
    (sum, line) =>
      sum +
      (catalog.find((p) => p.name === line.name)?.amount || 0) * line.quantity,
    0,
  );
  const reduction = discount ? subtotal * 0.1 : 0;
  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let order: Order = {
      id: `OL-${Date.now().toString().slice(-8)}`,
      email: String(form.get("email")),
      name: String(form.get("name")),
      address: [form.get("address"), form.get("city"), form.get("postal")].join(
        ", ",
      ),
      date: new Date().toISOString(),
      items: cart,
      total: subtotal - reduction,
      discount: reduction,
      note,
      status: "Confirmed (demo)",
    };
    setPlacing(true);
    setError("");
    try {
      if (remoteCommerce) {
        const result = await placeMarketplaceOrder({
          lines: cart,
          customer: {
            email: String(form.get("email")),
            name: String(form.get("name")),
            address: String(form.get("address")),
            city: String(form.get("city")),
            postal: String(form.get("postal")),
            phone: String(form.get("phone") || ""),
          },
          coupon: discount ? "OPEN10" : "",
          note,
        });
        order = result.order as Order;
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Your order could not be placed. Your cart has been kept.",
      );
      setPlacing(false);
      return;
    }
    try {
      localStorage.setItem(
        "openloop-orders",
        JSON.stringify([order, ...readOrders()]),
      );
      localStorage.removeItem("openloop-cart");
      localStorage.removeItem("openloop-note");
      onComplete();
      setComplete(order);
    } catch {
      if (remoteCommerce) {
        onComplete();
        setComplete(order);
      } else
        setError(
          "This browser could not save your demo order. Your cart has been kept.",
        );
    } finally {
      setPlacing(false);
    }
  }

  if (complete)
    return (
      <section className="checkout-confirmation">
        <p>Thank you, {complete.name}</p>
        <h1>Your demo order is confirmed</h1>
        <p>
          {complete.id} · {money(complete.total)}
        </p>
        <p>No payment was taken and no physical shipment will be made.</p>
        <a className="solid-button" href={`/orders/?order=${complete.id}`}>
          Track demo order
        </a>
        <a className="text-link" href="/collections/all/">
          Continue shopping
        </a>
      </section>
    );
  if (!ready || !catalogLoaded)
    return (
      <section className="checkout-confirmation">
        <p>Loading your cart…</p>
      </section>
    );
  if (!cart.length)
    return (
      <section className="checkout-confirmation">
        <h1>Your cart is empty</h1>
        <a className="solid-button" href="/collections/all/">
          Continue shopping
        </a>
      </section>
    );
  return (
    <section className="checkout-page">
      <div className="checkout-main">
        {signedCustomer && (
          <AddressBook
            onSelect={(address) =>
              setContact((current) => ({
                ...current,
                name: [address.first_name, address.last_name]
                  .filter(Boolean)
                  .join(" "),
                phone: address.phone || "",
                address: address.address_1 || "",
                city: address.city || "",
                postal: address.postal_code || "",
              }))
            }
          />
        )}
        <form onSubmit={placeOrder}>
          <h1>Checkout</h1>
          <p className="demo-note">
            Demo checkout · no real payment or delivery.
          </p>
          <h2>Contact</h2>
          <label>
            Email
            <input
              type="email"
              name="email"
              value={contact.email || ""}
              onChange={(e) =>
                setContact({ ...contact, email: e.target.value })
              }
              autoComplete="email"
              required
            />
          </label>
          <label>
            Phone
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              value={contact.phone || ""}
              onChange={(e) =>
                setContact({ ...contact, phone: e.target.value })
              }
            />
          </label>
          <h2>Delivery</h2>
          <label>
            Full name
            <input
              name="name"
              value={contact.name || ""}
              onChange={(e) => setContact({ ...contact, name: e.target.value })}
              autoComplete="name"
              required
            />
          </label>
          <label>
            Address
            <input
              name="address"
              value={contact.address || ""}
              onChange={(e) =>
                setContact({ ...contact, address: e.target.value })
              }
              autoComplete="street-address"
              required
            />
          </label>
          <div className="checkout-two">
            <label>
              City
              <input
                name="city"
                value={contact.city || ""}
                onChange={(e) =>
                  setContact({ ...contact, city: e.target.value })
                }
                autoComplete="address-level2"
                required
              />
            </label>
            <label>
              Postal code
              <input
                name="postal"
                value={contact.postal || ""}
                onChange={(e) =>
                  setContact({ ...contact, postal: e.target.value })
                }
                autoComplete="postal-code"
                pattern="[0-9]{6}"
                inputMode="numeric"
                required
                title="Enter a six-digit Indian postal code"
              />
            </label>
          </div>
          <label>
            Country
            <select name="country">
              <option>India</option>
            </select>
          </label>
          <h2>Shipping</h2>
          <label className="checkout-option">
            <input type="radio" name="shipping" defaultChecked /> Standard demo
            delivery · Free
          </label>
          <h2>Payment</h2>
          <label className="checkout-option">
            <input type="radio" name="payment" defaultChecked /> Demo payment ·
            no charge
          </label>
          <p role="alert">{error}</p>
          <button className="solid-button" type="submit" disabled={placing}>
            {placing
              ? "Placing order…"
              : `Place demo order · ${money(subtotal - reduction)}`}
          </button>
        </form>
      </div>
      <aside className="checkout-summary">
        <h2>Order summary</h2>
        {cart.map((line) => {
          const product = catalog.find((p) => p.name === line.name)!;
          return (
            <div className="checkout-line" key={line.name + line.size}>
              <img src={product.image} alt="" />
              <div>
                <h3>{line.name}</h3>
                <p>
                  {line.size} · Qty {line.quantity}
                </p>
              </div>
              <span>{money(product.amount * line.quantity)}</span>
            </div>
          );
        })}
        <div className="coupon-form">
          <label className="sr-only" htmlFor="coupon">
            Discount code
          </label>
          <input
            id="coupon"
            placeholder="Discount code (try OPEN10)"
            value={coupon}
            onChange={(event) => setCoupon(event.target.value)}
          />
          <button
            className="outline-button"
            type="button"
            onClick={() => {
              const valid = coupon.trim().toUpperCase() === "OPEN10";
              setDiscount(valid);
              setMessage(
                valid
                  ? "10% demo discount applied."
                  : "That code was not found. Try OPEN10.",
              );
            }}
          >
            Apply
          </button>
        </div>
        <p role="status">{message}</p>
        {note && <p className="checkout-note">Order note: {note}</p>}
        <div className="total-line">
          <span>Subtotal</span>
          <span>{money(subtotal)}</span>
        </div>
        {discount && (
          <div className="total-line">
            <span>
              Discount{" "}
              <button
                className="text-link"
                aria-label="Remove discount"
                onClick={() => {
                  setDiscount(false);
                  setMessage("");
                }}
              >
                Remove
              </button>
            </span>
            <span>−{money(reduction)}</span>
          </div>
        )}
        <div className="total-line">
          <span>Shipping</span>
          <span>Free</span>
        </div>
        <div className="total-line total">
          <span>Total</span>
          <span>{money(subtotal - reduction)}</span>
        </div>
      </aside>
    </section>
  );
}

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setOrders(readOrders());
    setQuery(new URLSearchParams(window.location.search).get("order") || "");
    setReady(true);
  }, []);
  const shown = orders.filter(
    (order) =>
      !query ||
      `${order.id} ${order.email}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="orders-page">
      <h1>Your demo orders</h1>
      <label>
        Find an order
        <input
          type="search"
          placeholder="Order number or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {ready && !shown.length && (
        <p>No demo orders found. Complete a demo checkout to create one.</p>
      )}
      {shown.map((order) => (
        <article key={order.id}>
          <div>
            <h2>{order.id}</h2>
            <p>{order.status}</p>
          </div>
          <p>
            {new Date(order.date).toLocaleDateString("en-IN")} ·{" "}
            {money(order.total)}
          </p>
          <p>
            Delivery to {order.name}, {order.address}
          </p>
          <ol className="order-timeline">
            <li>Confirmed</li>
            <li>Preparing (demo)</li>
            <li>No physical shipment</li>
          </ol>
          {order.items.map((line) => (
            <p key={line.name + line.size}>
              {line.name} · {line.size} × {line.quantity}
            </p>
          ))}
          {order.note && <p>Note: {order.note}</p>}
          <button className="text-link" onClick={() => window.print()}>
            Print order
          </button>
        </article>
      ))}
      <a className="text-link" href="/collections/all/">
        Continue shopping
      </a>
    </section>
  );
}

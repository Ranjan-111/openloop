"use client";

import { useEffect, useState, type FormEvent } from "react";
import OrderRequests from "./order-requests";
import { catalog, money, productHref, slugify } from "./catalog";
import {
  notifyCommerce,
  readCommerce,
  useCommerce,
  writeCommerce,
  type Brand,
  type ManagedProduct,
} from "./commerce";

import {
  remoteCommerce,
  mercur,
  signInAdmin,
  adminSession,
  applications,
} from "./medusa";

const categories = [
  "Shirts",
  "T-Shirts",
  "Trousers",
  "Dresses",
  "Sweatshirts",
  "Jackets",
  "Shoes",
  "Accessories",
  "Quilts",
  "Rugs",
];
const sampleImages = [
  catalog[0],
  catalog.find((p) => p.category === "Shirts")!,
  catalog.find((p) => p.category === "Dresses")!,
  catalog.find((p) => p.category === "Accessories")!,
];
const initialProduct = {
  name: "",
  brandId: "openloop",
  category: "Shirts",
  gender: "Unisex",
  amount: "",
  stock: "10",
  sizes: "XS, S, M, L, XL",
  color: "Indigo",
  collection: "Classic",
  sku: "",
  material: "Handwoven cotton",
  published: true,
};
const initialBrand = {
  name: "",
  contact: "",
  email: "",
  city: "",
  category: "Clothing",
  story: "",
  shippingDays: 3,
  returnsDays: 7,
};

export default function Management({
  onboarding = false,
}: {
  onboarding?: boolean;
}) {
  const {
    data,
    ready,
    error: connectionError,
  } = useCommerce(!onboarding && remoteCommerce);
  const [signedIn, setSignedIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lookupBrands, setLookupBrands] = useState<Brand[]>([]);
  useEffect(() => {
    const sync = () => setSignedIn(Boolean(adminSession.get()));
    sync();
    return adminSession.subscribe(sync);
  }, []);
  const [tab, setTab] = useState("Products");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(initialProduct);
  const [editing, setEditing] = useState("");
  const [image, setImage] = useState(sampleImages[0].image);
  const [alternate, setAlternate] = useState(sampleImages[0].alternate);
  const [uploading, setUploading] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [brand, setBrand] = useState(initialBrand);
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState("");
  const [lookup, setLookup] = useState("");
  const [showApplications, setShowApplications] = useState(false);
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupVersion, setLookupVersion] = useState(0);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [revisionId, setRevisionId] = useState("");
  useEffect(() => {
    if (!remoteCommerce || !onboarding || !lookupEmail) return;
    let active = true;
    mercur.openloop.status
      .mutate({ email: lookupEmail, applications: applications() })
      .then((result: { brands: Brand[] }) => {
        if (active) setLookupBrands(result.brands);
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      active = false;
    };
  }, [lookupEmail, lookupVersion, onboarding, submitted]);
  const applicationBrands =
    remoteCommerce && onboarding ? lookupBrands : data.brands;
  const approvedBrands = data.brands.filter((b) => b.status === "Approved");
  const inventory = data.products.filter((p) =>
    `${p.name} ${p.sku}`.toLowerCase().includes(inventoryQuery.toLowerCase()),
  );
  function update(field: keyof typeof initialProduct, value: string | boolean) {
    setForm((old) => ({ ...old, [field]: value }));
  }
  async function save(
    next: typeof data,
    success: string,
    operation?: () => Promise<unknown>,
  ) {
    setSaving(true);
    try {
      if (remoteCommerce) {
        if (!operation) throw new Error("A marketplace operation is required.");
        await operation();
        notifyCommerce();
      } else writeCommerce(next);
      setError("");
      setMessage(success);
      return true;
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Changes could not be saved. Please try again.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function upload(file: File | undefined, second: boolean) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 600_000
    ) {
      setError("Choose a JPEG, PNG or WebP image smaller than 600 KB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      if (second) setAlternate(source);
      else setImage(source);
    } catch {
      setError("That image could not be read. Please choose another file.");
    } finally {
      setUploading(false);
    }
  }
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fresh = remoteCommerce ? data : readCommerce();
    const name = form.name.trim();
    const sku = form.sku.trim();
    if (
      !name ||
      !sku ||
      !form.material.trim() ||
      !form.color.trim() ||
      !form.collection.trim()
    ) {
      setError("Complete all product details using more than spaces.");
      return;
    }
    const others = [
      ...catalog,
      ...fresh.products.filter((p) => p.slug !== editing),
    ];
    if (
      others.some(
        (p) =>
          p.name.toLowerCase() === name.toLowerCase() ||
          p.sku.toLowerCase() === sku.toLowerCase(),
      )
    ) {
      setError("Product names and SKUs must be unique.");
      return;
    }
    if (
      form.published &&
      form.brandId !== "openloop" &&
      !fresh.brands.some(
        (b) => b.id === form.brandId && b.status === "Approved",
      )
    ) {
      setError("Approve this brand before publishing its products.");
      return;
    }
    const sizes = [
      ...new Set(
        form.sizes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
    if (!sizes.length) {
      setError("Enter at least one size, such as M or One size.");
      return;
    }
    const product: ManagedProduct = {
      ...form,
      brand:
        form.brandId === "openloop"
          ? "ma-shu"
          : fresh.brands.find((b) => b.id === form.brandId)?.name || "ma-shu",
      name,
      sku,
      slug:
        editing || `brand-${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`,
      price: money(Number(form.amount)),
      amount: Number(form.amount),
      stock: Number(form.stock),
      sizes,
      image,
      alternate: alternate || image,
      gallery: [...new Set([image, alternate || image])],
      top: 50,
      left: 50,
    };
    if (
      await save(
        {
          ...fresh,
          products: editing
            ? fresh.products.map((p) => (p.slug === editing ? product : p))
            : [...fresh.products, product],
        },
        editing
          ? "Product updated."
          : form.published
            ? "Product published. It is now available in the store."
            : "Draft saved. Publish it when you are ready.",
        () => mercur.admin.openloop.mutate({ action: "product", product }),
      )
    ) {
      setForm(initialProduct);
      setEditing("");
      setImage(sampleImages[0].image);
      setAlternate(sampleImages[0].alternate);
    }
  }
  function edit(product: ManagedProduct) {
    setEditing(product.slug);
    setForm({
      ...product,
      amount: String(product.amount),
      stock: String(product.stock),
      sizes: product.sizes.join(", "),
    });
    setImage(product.image);
    setAlternate(product.alternate);
    setMessage("");
    setError("");
    document
      .getElementById("product-editor")
      ?.scrollIntoView({ behavior: "smooth" });
  }
  async function reviewBrand(item: Brand, status: Brand["status"]) {
    const note = (notes[item.id] ?? item.note).trim();
    if (status === "Changes requested" && !note) {
      setError("Add a review note so the brand knows what to change.");
      return;
    }
    const fresh = remoteCommerce ? data : readCommerce();
    await save(
      {
        ...fresh,
        products:
          status === "Approved"
            ? fresh.products
            : fresh.products.map((p) =>
                p.brandId === item.id ? { ...p, published: false } : p,
              ),
        brands: fresh.brands.map((b) =>
          b.id === item.id ? { ...b, status, note } : b,
        ),
      },
      `${item.name}: ${status.toLowerCase()}.`,
      () =>
        mercur.admin.openloop.mutate({
          action: "review",
          id: item.id,
          status,
          note,
        }),
    );
  }
  async function submitBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 3) {
      if (!brand.name.trim() || !brand.contact.trim()) {
        setError("Enter a brand name and contact person.");
        return;
      }
      setStep(step + 1);
      setError("");
      return;
    }
    if (remoteCommerce) {
      setSaving(true);
      try {
        const result = await mercur.openloop.onboard.mutate({
          brand,
          revisionId,
          applicationToken: applications()[revisionId],
        });
        localStorage.setItem(
          "openloop-applications",
          JSON.stringify({
            ...applications(),
            [result.brand.id]: result.applicationToken,
          }),
        );
        setSubmitted(result.brand.id);
        setLookupEmail(result.brand.email);
        setLookup(result.brand.email);
        setLookupBrands([result.brand]);
        setRevisionId("");
        setMessage("Application submitted for review.");
        setError("");
        notifyCommerce();
      } catch (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Your application could not be submitted.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }
    const fresh = remoteCommerce ? data : readCommerce();
    if (
      fresh.brands.some(
        (b) =>
          b.id !== revisionId &&
          b.name.toLowerCase() === brand.name.trim().toLowerCase(),
      )
    ) {
      setError(
        "This brand already has an application. Look it up below using the contact email.",
      );
      return;
    }
    const id =
      revisionId || `BR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const application: Brand = {
      ...brand,
      name: brand.name.trim(),
      email: brand.email.trim().toLowerCase(),
      id,
      status: "Pending review",
      note: "",
      createdAt:
        fresh.brands.find((b) => b.id === id)?.createdAt ||
        new Date().toISOString(),
    };
    if (
      await save(
        {
          ...fresh,
          brands: revisionId
            ? fresh.brands.map((b) => (b.id === revisionId ? application : b))
            : [...fresh.brands, application],
        },
        "Application submitted for review.",
      )
    ) {
      setSubmitted(id);
      setLookupEmail(application.email);
      setLookup(application.email);
      setRevisionId("");
    }
  }
  if (remoteCommerce && !onboarding && !signedIn)
    return (
      <div className="management">
        <header className="management-header">
          <a className="management-logo" href="/">
            ma-shu
          </a>
          <span>Marketplace administration</span>
        </header>
        <main className="management-main admin-login">
          <form
            className="management-card"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              setSaving(true);
              setError("");
              try {
                await signInAdmin(
                  String(form.get("email")),
                  String(form.get("password")),
                );
                const preview = readCommerce();
                if (
                  !localStorage.getItem("openloop-preview-imported") &&
                  (preview.brands.length || preview.products.length)
                ) {
                  try {
                    const imported = await mercur.admin.openloop.mutate({
                      action: "import",
                      data: preview,
                    });
                    localStorage.setItem(
                      "openloop-applications",
                      JSON.stringify({
                        ...applications(),
                        ...imported.applicationTokens,
                      }),
                    );
                    localStorage.setItem("openloop-preview-imported", "true");
                  } catch {
                    setMessage(
                      "Signed in. Some saved demo data could not be imported; you can manage the server catalog and brands below.",
                    );
                  }
                }
                notifyCommerce();
              } catch {
                setError(
                  "Sign-in failed. Check your credentials and that the marketplace is running.",
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <p className="management-eyebrow">MEDUSA + MERCUR</p>
            <h1>Admin sign in</h1>
            <p>Manage products and review brand partners.</p>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            {error && (
              <p className="management-error" role="alert">
                {error}
              </p>
            )}
            <button className="management-button" disabled={saving}>
              {saving ? "Signing in…" : "Sign in"}
            </button>
            <p className="management-hint">
              Local setup credentials are in backend/.env. The password is never
              included in the storefront build.
            </p>
            <a className="text-link" href="/">
              Back to store
            </a>
          </form>
        </main>
      </div>
    );
  return (
    <div className="management">
      <header className="management-header">
        <a href="/" className="management-logo">
          ma-shu
        </a>
        <span>
          {onboarding ? "Brand partners" : "Admin portal"} ·{" "}
          {remoteCommerce ? "Medusa + Mercur" : "Local demo"}
        </span>
        <nav>
          {remoteCommerce && !onboarding && (
            <button
              onClick={() => {
                adminSession.clear();
                notifyCommerce();
              }}
            >
              Sign out
            </button>
          )}
          <a href="/collections/all/">Visit store</a>
          <a href={onboarding ? "/admin/" : "/brands/onboard/"}>
            {onboarding ? "Admin portal" : "Brand onboarding"}
          </a>
        </nav>
      </header>
      <div className="management-shell">
        <aside className="management-nav">
          <p>WORKSPACE</p>
          {onboarding ? (
            <>
              <button
                className={!showApplications ? "selected" : ""}
                onClick={() => setShowApplications(false)}
              >
                Brand onboarding
              </button>
              <button
                className={showApplications ? "selected" : ""}
                onClick={() => setShowApplications(true)}
              >
                Application status
              </button>
            </>
          ) : (
            <>
              {["Products", "Brands", "Returns & exchanges"].map((value) => (
                <button
                  key={value}
                  aria-current={tab === value ? "page" : undefined}
                  onClick={() => {
                    setTab(value);
                    setError("");
                    setMessage("");
                  }}
                >
                  {value}
                  {value === "Brands" && (
                    <span>
                      {
                        data.brands.filter((b) => b.status === "Pending review")
                          .length
                      }
                    </span>
                  )}
                </button>
              ))}
            </>
          )}
          <p className="management-demo">
            {remoteCommerce ? "Medusa + Mercur" : "Local demo"}
            <br />
            {remoteCommerce
              ? "Products and brand applications are stored in PostgreSQL. No ONDC registration."
              : "Saved in this browser. No real identity checks or ONDC registration."}
          </p>
        </aside>
        <main className="management-main">
          <div className="management-title">
            <div>
              <p className="management-eyebrow">
                ma-shu / {onboarding ? "PARTNERS" : "WORKSPACE"}
              </p>
              <h1>
                {onboarding
                  ? "Bring your brand to ma-shu"
                  : tab === "Products"
                    ? "Your product workspace"
                    : tab === "Brands"
                      ? "Brand applications"
                      : "Returns & exchanges"}
              </h1>
              <p>
                {onboarding
                  ? "An independent storefront, a shared marketplace. Start with your brand’s story."
                  : tab === "Products"
                    ? "Add products, manage availability, and publish to the store."
                    : tab === "Brands"
                      ? "Review new partners before making their products available."
                      : "Review customer requests and share your decision."}
              </p>
            </div>
          </div>
          {!onboarding && tab !== "Returns & exchanges" && (
            <div className="management-stats">
              <div>
                <span>Added products</span>
                <strong>{data.products.length}</strong>
              </div>
              <div>
                <span>Published</span>
                <strong>
                  {data.products.filter((p) => p.published).length}
                </strong>
              </div>
              <div>
                <span>Approved brands</span>
                <strong>{approvedBrands.length}</strong>
              </div>
              <div>
                <span>Awaiting review</span>
                <strong>
                  {
                    data.brands.filter((b) => b.status === "Pending review")
                      .length
                  }
                </strong>
              </div>
            </div>
          )}
          {message && (
            <p className="management-notice" role="status">
              {message}
            </p>
          )}
          {(error || connectionError) && (
            <p className="management-error" role="alert">
              {error || connectionError}
            </p>
          )}
          {!ready ? (
            <p>Loading workspace…</p>
          ) : onboarding ? (
            <>
              {submitted ? (
                <section
                  hidden={showApplications}
                  className="management-card submitted"
                >
                  <p className="management-eyebrow">APPLICATION RECEIVED</p>
                  <h2>Your next chapter starts here.</h2>
                  <p>
                    Reference: <strong>{submitted}</strong>
                  </p>
                  <p>
                    Your application is pending admin review. Check its status
                    below using your contact email.
                  </p>
                  <button
                    className="management-button secondary"
                    onClick={() => {
                      setSubmitted("");
                      setBrand(initialBrand);
                      setStep(1);
                      setMessage("");
                    }}
                  >
                    Onboard another brand
                  </button>
                </section>
              ) : (
                <form
                  hidden={showApplications}
                  className="management-card onboarding-form"
                  onSubmit={submitBrand}
                >
                  <ol
                    className="onboarding-steps"
                    aria-label="Application progress"
                  >
                    {["Brand details", "Operations", "Review"].map(
                      (value, i) => (
                        <li
                          key={value}
                          aria-current={step === i + 1 ? "step" : undefined}
                        >
                          <span>{i + 1}</span>
                          {value}
                        </li>
                      ),
                    )}
                  </ol>
                  {step === 1 ? (
                    <>
                      <h2>Tell us about your brand</h2>
                      <div className="management-fields">
                        <label>
                          Brand name
                          <input
                            required
                            maxLength={80}
                            value={brand.name}
                            onChange={(e) =>
                              setBrand({ ...brand, name: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Contact person
                          <input
                            required
                            maxLength={80}
                            value={brand.contact}
                            onChange={(e) =>
                              setBrand({ ...brand, contact: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Contact email
                          <input
                            required
                            type="email"
                            value={brand.email}
                            onChange={(e) =>
                              setBrand({ ...brand, email: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Dispatch city
                          <input
                            required
                            maxLength={80}
                            value={brand.city}
                            onChange={(e) =>
                              setBrand({ ...brand, city: e.target.value })
                            }
                          />
                        </label>
                        <label className="full">
                          Brand story
                          <textarea
                            required
                            minLength={20}
                            maxLength={1000}
                            value={brand.story}
                            onChange={(e) =>
                              setBrand({ ...brand, story: e.target.value })
                            }
                            placeholder="Materials, craft, and what makes your brand distinctive…"
                          />
                        </label>
                      </div>
                    </>
                  ) : step === 2 ? (
                    <>
                      <h2>Catalog and fulfilment</h2>
                      <div className="management-fields">
                        <label>
                          Primary category
                          <select
                            value={brand.category}
                            onChange={(e) =>
                              setBrand({ ...brand, category: e.target.value })
                            }
                          >
                            {[
                              "Clothing",
                              "Footwear",
                              "Accessories",
                              "Home & Kitchen",
                            ].map((value) => (
                              <option key={value}>{value}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Dispatch within (days)
                          <input
                            required
                            type="number"
                            min="1"
                            max="60"
                            value={brand.shippingDays}
                            onChange={(e) =>
                              setBrand({
                                ...brand,
                                shippingDays: Number(e.target.value),
                              })
                            }
                          />
                        </label>
                        <label>
                          Return window (days)
                          <input
                            required
                            type="number"
                            min="0"
                            max="90"
                            value={brand.returnsDays}
                            onChange={(e) =>
                              setBrand({
                                ...brand,
                                returnsDays: Number(e.target.value),
                              })
                            }
                          />
                        </label>
                      </div>
                      <p className="management-hint">
                        These are demo operating details. Inventory and brand
                        approval are managed separately in the admin portal.
                      </p>
                    </>
                  ) : (
                    <>
                      <h2>Review your application</h2>
                      <dl className="brand-review">
                        {[
                          ["Brand", brand.name],
                          ["Contact", `${brand.contact} · ${brand.email}`],
                          ["Dispatch from", brand.city],
                          ["Category", brand.category],
                          ["Dispatch time", `${brand.shippingDays} days`],
                          ["Returns", `${brand.returnsDays} days`],
                          ["Brand story", brand.story],
                        ].map(([label, value]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="management-hint">
                        Submitting saves your application for admin review. It
                        does not register your business on ONDC.
                      </p>
                    </>
                  )}
                  <div className="management-form-actions">
                    {step > 1 && (
                      <button
                        type="button"
                        className="management-button secondary"
                        onClick={() => setStep(step - 1)}
                      >
                        Back
                      </button>
                    )}
                    <button
                      className="management-button"
                      type="submit"
                      disabled={saving}
                    >
                      {step === 3 ? "Submit application" : "Continue"}
                    </button>
                  </div>
                </form>
              )}
              <section
                hidden={!showApplications}
                className="management-card"
                id="applications"
              >
                <h2>Check your application</h2>
                <form
                  className="application-lookup"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setLookupEmail(lookup.trim().toLowerCase());
                    setLookupVersion((value) => value + 1);
                  }}
                >
                  <label>
                    Contact email
                    <input
                      type="email"
                      required
                      value={lookup}
                      onChange={(e) => setLookup(e.target.value)}
                      placeholder="you@brand.example"
                    />
                  </label>
                  <button className="management-button">Check status</button>
                </form>
                {lookupEmail &&
                  (applicationBrands.filter((b) => b.email === lookupEmail)
                    .length ? (
                    applicationBrands
                      .filter((b) => b.email === lookupEmail)
                      .map((item) => (
                        <article className="application-result" key={item.id}>
                          <h3>{item.name}</h3>
                          <span className="management-status">
                            {item.status}
                          </span>
                          <p>
                            {item.id} · {item.category} · {item.city}
                          </p>
                          {item.note && <p>Review note: {item.note}</p>}
                          {item.status === "Changes requested" && (
                            <button
                              className="management-button secondary"
                              onClick={() => {
                                setBrand(item);
                                setShowApplications(false);
                                setRevisionId(item.id);
                                setSubmitted("");
                                setStep(1);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              Update application
                            </button>
                          )}
                        </article>
                      ))
                  ) : (
                    <p className="management-hint">
                      No application found for that email in this browser.
                    </p>
                  ))}
              </section>
            </>
          ) : tab === "Returns & exchanges" ? (
            <OrderRequests />
          ) : tab === "Brands" ? (
            <section className="management-card">
              <h2>Partner review</h2>
              <p className="management-hint">
                ma-shu is the default brand. Additional brands must be approved
                before their products can be published.
              </p>
              {!data.brands.length ? (
                <div className="management-empty">
                  <h3>No applications yet</h3>
                  <p>
                    Invite a brand to complete the separate onboarding flow.
                  </p>
                  <a className="management-button" href="/brands/onboard/">
                    Open brand onboarding
                  </a>
                </div>
              ) : (
                data.brands.map((item) => (
                  <article className="brand-application" key={item.id}>
                    <div>
                      <h3>{item.name}</h3>
                      <span className="management-status">{item.status}</span>
                    </div>
                    <p>
                      {item.contact} · {item.email} · {item.city}
                    </p>
                    <p>{item.story}</p>
                    <p className="management-hint">
                      {item.category} · Dispatch: {item.shippingDays} days ·
                      Returns: {item.returnsDays} days · {item.id}
                    </p>
                    <label>
                      Review note
                      <textarea
                        value={notes[item.id] ?? item.note}
                        maxLength={1000}
                        onChange={(e) =>
                          setNotes({ ...notes, [item.id]: e.target.value })
                        }
                        placeholder="Explain any changes needed…"
                      />
                    </label>
                    <div className="management-form-actions">
                      <button
                        className="management-button"
                        disabled={item.status === "Approved" || saving}
                        onClick={() => reviewBrand(item, "Approved")}
                      >
                        Approve brand
                      </button>
                      <button
                        className="management-button secondary"
                        onClick={() => reviewBrand(item, "Changes requested")}
                      >
                        Request changes
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>
          ) : (
            <div className="product-workspace">
              <form
                id="product-editor"
                className="management-card"
                onSubmit={saveProduct}
              >
                <h2>{editing ? "Edit product" : "Add a product"}</h2>
                <div className="management-fields">
                  <label className="full">
                    Product name
                    <input
                      required
                      maxLength={100}
                      readOnly={Boolean(editing)}
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                    />
                  </label>
                  <label>
                    Brand
                    <select
                      aria-label="Brand"
                      value={form.brandId}
                      onChange={(e) => update("brandId", e.target.value)}
                    >
                      <option value="openloop">ma-shu</option>
                      {data.brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                          {b.status !== "Approved" ? " (unapproved)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Category
                    <select
                      aria-label="Category"
                      value={form.category}
                      onChange={(e) => update("category", e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Audience
                    <select
                      aria-label="Audience"
                      value={form.gender}
                      onChange={(e) => update("gender", e.target.value)}
                    >
                      {["Unisex", "Men", "Women"].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Price (INR)
                    <input
                      required
                      type="number"
                      min="1"
                      max="10000000"
                      step="0.01"
                      value={form.amount}
                      onChange={(e) => update("amount", e.target.value)}
                    />
                  </label>
                  <label>
                    Stock
                    <input
                      required
                      type="number"
                      min="0"
                      max="9999"
                      step="1"
                      value={form.stock}
                      onChange={(e) => update("stock", e.target.value)}
                    />
                  </label>
                  <label>
                    SKU
                    <input
                      required
                      maxLength={60}
                      value={form.sku}
                      onChange={(e) => update("sku", e.target.value)}
                    />
                  </label>
                  <label>
                    Sizes, comma separated
                    <input
                      required
                      maxLength={120}
                      value={form.sizes}
                      onChange={(e) => update("sizes", e.target.value)}
                    />
                  </label>
                  <label>
                    Color
                    <input
                      required
                      maxLength={40}
                      value={form.color}
                      onChange={(e) => update("color", e.target.value)}
                    />
                  </label>
                  <label>
                    Collection
                    <select
                      aria-label="Collection"
                      value={form.collection}
                      onChange={(e) => update("collection", e.target.value)}
                    >
                      {[
                        "Classic",
                        "Shades of Winter",
                        "The Guest List",
                        "Of Land & Flight",
                        "In Layer",
                        "Indigo Traveller",
                        "Shades of Indigo",
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Material
                    <input
                      required
                      maxLength={160}
                      value={form.material}
                      onChange={(e) => update("material", e.target.value)}
                    />
                  </label>
                  <label className="full">
                    Sample imagery
                    <select
                      aria-label="Sample imagery"
                      value={
                        sampleImages.find((p) => p.image === image)?.image ||
                        "uploaded"
                      }
                      onChange={(e) => {
                        const sample = sampleImages.find(
                          (p) => p.image === e.target.value,
                        );
                        if (sample) {
                          setImage(sample.image);
                          setAlternate(sample.alternate);
                        }
                      }}
                    >
                      <option value="uploaded" disabled>
                        Uploaded image
                      </option>
                      {sampleImages.map((p) => (
                        <option key={p.slug} value={p.image}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="product-image-input full">
                    <img src={image} alt="Product image preview" />
                    <div>
                      <label>
                        Primary photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => upload(e.target.files?.[0], false)}
                        />
                      </label>
                      <label>
                        Hover photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => upload(e.target.files?.[0], true)}
                        />
                      </label>
                      <p className="management-hint">
                        JPEG, PNG or WebP · up to 600 KB each.{" "}
                        {remoteCommerce
                          ? "Images are stored with the product."
                          : "Images stay in this browser."}
                      </p>
                    </div>
                  </div>
                  <label className="management-checkbox full">
                    <input
                      type="checkbox"
                      checked={form.published}
                      onChange={(e) => update("published", e.target.checked)}
                    />
                    Publish to the storefront
                  </label>
                </div>
                <div className="management-form-actions">
                  <button
                    className="management-button"
                    disabled={uploading || saving}
                  >
                    {uploading
                      ? "Reading image…"
                      : editing
                        ? "Save changes"
                        : "Save product"}
                  </button>
                  {editing && (
                    <button
                      type="button"
                      className="management-button secondary"
                      onClick={() => {
                        setEditing("");
                        setForm(initialProduct);
                        setImage(sampleImages[0].image);
                        setAlternate(sampleImages[0].alternate);
                      }}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
                {editing && (
                  <p className="management-hint">
                    Product names stay fixed so existing cart items remain
                    linked.
                  </p>
                )}
              </form>
              <section className="management-card inventory">
                <h2>Added inventory</h2>
                <label>
                  Find a product
                  <input
                    type="search"
                    value={inventoryQuery}
                    onChange={(e) => setInventoryQuery(e.target.value)}
                    placeholder="Search by name or SKU"
                  />
                </label>
                {!inventory.length ? (
                  <div className="management-empty">
                    <h3>
                      {data.products.length
                        ? "No matching products"
                        : "Ready for your first product"}
                    </h3>
                    <p>
                      {data.products.length
                        ? "Try a different product name or SKU."
                        : "Products you add appear here. The original demo catalog remains available in the store."}
                    </p>
                  </div>
                ) : (
                  inventory.map((p) => (
                    <article key={p.slug} className="inventory-item">
                      <img src={p.image} alt="" />
                      <div>
                        <h3>{p.name}</h3>
                        <p>
                          {p.price} · {p.stock} in stock
                        </p>
                        <p>
                          {p.brandId === "openloop"
                            ? "ma-shu"
                            : data.brands.find((b) => b.id === p.brandId)
                                ?.name}{" "}
                          · {p.published ? "Published" : "Draft"}
                        </p>
                        <p className="management-hint">{p.sku}</p>
                        <div>
                          <button className="text-link" onClick={() => edit(p)}>
                            Edit product
                          </button>
                          {p.published && (
                            <a className="text-link" href={productHref(p)}>
                              View product
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

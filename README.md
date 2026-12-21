# ma-shu marketplace

A Next.js + React + TypeScript + Tailwind storefront with a Medusa commerce backend, Mercur marketplace workflows, and PostgreSQL persistence. Local images and fonts remain in `public/assets/`. Authored source stays readable; production builds minify the output.

## Run locally

Requires Node.js 22.6+ (Node 26 is installed here), npm, and PostgreSQL tools (`initdb`, `pg_ctl`, `psql`, `createdb`) on PATH.

```sh
npm ci
npm run marketplace:setup
npm run dev:full
```

Setup installs backend dependencies, starts an isolated local PostgreSQL cluster on port 5434, runs migrations, and seeds the 82-product catalog. It generates ignored environment files and random admin credentials in `backend/.env`; use `OPENLOOP_ADMIN_EMAIL` and `OPENLOOP_ADMIN_PASSWORD` to sign in. Do not commit these files. Repeating setup preserves existing products and edits.

- Storefront: http://127.0.0.1:3000/
- Product and brand administration: http://127.0.0.1:3000/admin/
- Separate brand application portal: http://127.0.0.1:3000/brands/onboard/
- Backend health: http://127.0.0.1:9000/health

`dev:full` reuses healthy services already running on ports 3000/9000. Stopping it stops only services it started. PostgreSQL remains running to preserve the local environment. Its data and logs live in ignored `.runtime/`; stop it with `pg_ctl -D .runtime/postgres stop` when finished. Back up this database before removing that directory.

`npm run dev` starts only Next.js. `npm run build` exports the storefront to `out/`; `npm start` serves that export with Python 3. The separately running backend is still required. For a different deployment origin, configure backend CORS and `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, then rebuild.

## Commerce and marketplace integration

The backend pins Medusa **2.23.2** with Mercur **2.5.0**, whose supported Medusa range excludes 2.24 and later. The frontend uses the Medusa JavaScript SDK and Mercur client. See the [Medusa SDK documentation](https://docs.medusajs.com/resources/js-sdk) and [Mercur architecture](https://docs.mercurjs.com/learn/architecture).

- Medusa stores products, variants, INR prices, inventory, promotions, carts, payment collections, and orders.
- Mercur supplies seller creation and approval, seller stock locations, per-variant offers, offer-to-cart workflows, and seller-split order completion. These are executed workflows, not placeholder dependencies.
- Admin access uses Medusa user authentication. Tokens stay in sessionStorage; passwords are not retained in browser storage. Public catalog responses exclude application contact information and unpublished or unapproved partner products.
- Brand applications persist as Mercur sellers with application metadata. Approval is required before publication; requesting changes suspends the seller and drafts its managed products. Private application lookup requires the application token saved in the submitting browser, alongside the contact email.
- Product administration creates real Medusa products and Mercur offers and updates server prices and stock. Uploaded sample images may be stored as data URLs; production media should use object storage.
- Published partner products automatically join search, collections, brand filters, product pages, chat recommendations, and checkout. Dynamic products use `/products/custom/?id=…` so static hosting needs no rebuild for new records.
- Checkout creates a Medusa cart using Mercur offers, validates size/stock on the server, applies `OPEN10` through Medusa promotions, and completes a Mercur order group with one order per seller. Retrying completion uses the same cart/order group. Demo payments use Medusa's manual system provider; no money is collected or shipment booked.
- Existing browser-local partner products/applications are imported once after admin sign-in. Cart, wishlist, chat history, customer demo sessions, and order receipt copies remain browser-local. The database is authoritative for backend orders; the current Orders screen searches receipt copies saved in this browser.

Mercur 2.5's inventory repair migration refers to an older link-table name. `backend/scripts/migrate.mjs` runs schema/link migrations, temporarily aliases the current link with an updatable view, runs upstream scripts, and removes the view. No dependency files are patched.

## Storefront behavior

The compact logo row stays visible. Desktop navigation hides on downward scrolling and returns on upward scrolling; pointer movement does not reveal it. The announcement appears only at the page top. Navbar category titles are links and retain their hover menus; Shoes and Journal replace Gifting and Collection. Journal restores the existing News / Meet the Makers menu and featured articles. Desktop navigation slides upward beneath the logo row as its container collapses, with reduced-motion preferences respected. Collection pages have no hero and open filters by default, with every filter section collapsed. Desktop grids use three columns with filters open and four when closed; narrow screens keep two. Grid controls remain inside Display. A styled, keyboard-accessible sort menu sits on the right. Pagination uses 12 products per page. A thin divider separates the shared footer from page content.

Search initially shows only its input; typing reveals suggestions/results. Shared collection templates provide filters, sorting, pagination, and wishlist. Product pages and quick-buy include alternate images, galleries, size selection, size guides, makers/details/care panels, and cart actions. Cart quantities, gift wrapping, notes, discounts, checkout, and saved receipt lookup work with sample data.

Customer sign-in and sign-up now use local Medusa email/password authentication, with named customer profiles and optional persistent JWT sessions. The edge-to-edge account screen places the form left and textile image right. Password recovery email is not configured. Chat uses local deterministic responses. Newsletter and contact forms save locally. These flows do not send emails or provide live customer authentication/support. There is no live ONDC network registration, settlement, tax/shipping calculation, or payment gateway integration. Local event bus, locks, and cache are in memory; production needs durable infrastructure, deployment hardening, real customer identity, and payment/shipping providers.

## Source and verification

- `app/catalog.ts`: seed catalog, local asset paths, collections, and matching.
- `app/storefront.tsx`, `app/shop-pages.tsx`, `app/globals.css`: shared responsive storefront and shopping UI.
- `app/commerce.ts`, `app/medusa.ts`, `app/management.tsx`: backend clients, catalog state, administration, and onboarding.
- `backend/src/lib/marketplace.ts`: product, offer, seller, approval, and import operations.
- `backend/src/api/`: authenticated admin and public catalog/application/demo-checkout endpoints.
- `backend/src/scripts/seed.ts`: repeatable database initialization.

```sh
npm run typecheck
npm run typecheck:backend
npm run build
npm --prefix backend run build
npm run test:marketplace
```

The marketplace check requires the backend running. It exercises unauthorized admin rejection, sign-in, pending-brand visibility, approval, product/offer creation, price/stock updates, discounts, two-seller split checkout, and idempotent completion. It keeps named demo fixtures and drafts the test product afterward. Browser verification covers the live catalog/admin, category destinations, and downward/upward/top-only header behavior. Earlier checks cover filters, wishlist, quick-buy, galleries, size guide, cart, checkout, and chat.

Original extractions remain backed up outside this project as `../9-11-original-extraction.tar.gz` and `../openloop-more-pages-original.tar.gz`. Original trackers, Shopify runtime, and active original-business navigation were removed. The homepage film reuses local campaign footage and gift-wrapping art is an approximation.

The ma-shu header uses Footwear and Account links, with Search / Wishlist / Cart actions. Journal has its own `/journal/` page. Filter scrollbars are hidden, scrolling chains to the page at the ends, and the filter trigger hides while its sidebar is open. Existing internal storage keys and database IDs retain their original prefixes to preserve saved data.

## Local customer authentication

Run `npm run dev:full` for the storefront and local Medusa server. Sign-up requires first and last name, email, password (at least 8 characters), and password confirmation. Medusa handles password storage and validation; the frontend never persists passwords. Customer and admin tokens use separate storage keys. `node scripts/check-customer-auth.mjs` verifies real registration/profile creation, login/session retrieval, and wrong-password rejection using a generated local test account.

Google OAuth is implemented but requires your own Web application OAuth client. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` only in ignored `backend/.env`, following `backend/.env.example`, then restart Medusa. Configure the authorized origin `http://127.0.0.1:3000` and exact redirect URI `http://127.0.0.1:3000/account/login/`. Add test users in Google Cloud if the consent screen is in testing. Use the same 127.0.0.1 origin throughout this flow. Medusa validates the Google callback and creates a customer from Google's verified profile; the frontend refreshes the token afterward. Google sign-in cannot be completed or end-to-end tested until those credentials are configured. No Render deployment changes are required for this local workflow.

Signed-in customers now use `/account/` for their details and a separate Complete profile form. Successful email/password and Google sign-ins redirect Home; visiting the login URL with a valid session redirects to Account. Profile updates use authenticated Medusa customer APIs; phone is a customer field and address/preferences are stored in customer metadata. DOB and gender are optional and are not claimed to be ONDC-mandated fields. This does not register a buyer profile with ONDC. The Google project consent branding was renamed to ma-shu; branding is shared with the other OAuth clients in that project.


Account now includes saved Medusa customer addresses (add/remove) and authenticated order history. Checkout preloads the customer's name, email, phone, and default saved delivery address, falling back to profile metadata. New signed-in carts are associated with the authenticated customer, so their seller orders appear in My Orders. Earlier guest/demo receipts stay available through the receipts link. The Home page keeps desktop navigation visible while scrolling; hovering into the logo row dismisses mega menus. Account menu links adapt to the server-verified session. Login/signup uses an image-only textile panel on the left and a compact viewport-height form on the right.

The shared address book supports editing, removal, and an exclusive default shipping address. It is also shown at checkout: the default is selected automatically, customers can choose any saved address or add a new one, and selection fills the delivery fields. Authenticated order history now has a dedicated `/account/orders/` route. Account ends with sign-out and uses subtle dividers between profile, addresses, and order navigation. Desktop catalog results use equal sidebar gaps and outside margins, separated from filters with a thin rule.

Order cards open `/account/orders/details/?id=…`, showing server order items, totals, shipping address, payment/fulfillment status, and available tracking labels. Order retrieval and cancellation require authentication and ownership. Local demonstration orders without active fulfillments can be canceled through Medusa's cancel-order workflow; repeated cancellation is idempotent. No shipment or tracking number is fabricated. The footer Privacy link opens `/privacy/`, using the About page's typography and layout. The privacy notice describes this local implementation and needs operator-specific details before public launch.


## Footer and order services

The shared footer restores the ma-shu brand introduction above Shop, Help & Orders, About ma-shu and Policies. Sample social links sit below About ma-shu, followed by compact copyright. My Orders and order details use the same footer. The footer newsletter/community row, demo business block and How ONDC Works page have been removed. Shared copy in `app/site-content.ts` generates the additional information pages through `app/[info]/page.tsx`; all footer destinations have a route. New Arrivals uses the shared collection template sorted newest first. Contact-page details remain dummy and unverified; social URLs currently open platform homepages. Replace these and review policy copy before public use.

Order details include a private PDF invoice download and a return/exchange request form. Requests persist in Medusa order metadata and reload through an authenticated, customer-owned endpoint. A request starts as Requested. Admin → Returns & exchanges lists requests with status filters, customer/order details and reasons. Administrators approve or reject once, with an optional customer-facing note. Decisions persist on the original Medusa order; customer order details refresh on focus and every 15 seconds while visible. Approval does not automatically refund, book a pickup or create a replacement. Canceled orders reject new requests, and cancellation reloads the current order/payment statuses. PDFs contain recorded products, totals, address and current status and are clearly marked as demo documents, not tax invoices. PDFKit embeds the bundled OFL-licensed Noto Sans font in `backend/assets/` (license included); retain that directory with the backend runtime.

`node scripts/check-customer-auth.mjs` also checks order ownership, cancellation persistence/idempotency, PDF output, request persistence/idempotency, admin-only review access, approval/rejection and customer-visible decision notes against the local backend. It leaves generated demonstration customers and orders in the local test database.

Information pages share increased top and bottom spacing. Header scrolling ignores layout-driven scroll changes and resets its baseline after the collapse/reveal transition, avoiding repeated navigation toggles when the document bottom shifts. Internal database IDs, endpoint names and storage keys keep their legacy prefixes to preserve existing data.

Approved returns can be marked Refunded and approved exchanges Shipped in admin. Shipping requires a carrier, tracking number and HTTPS tracking URL. These are manual completion records in request metadata, not payment-provider refunds or carrier bookings. Customer order details show the completion and exchange tracking link. The footer uses an introduction beside four link columns on desktop, without social links. Journal and Account use compact anchored dropdowns.

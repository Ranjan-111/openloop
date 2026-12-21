"use client";
import { useEffect, useState } from "react";
import type { HttpTypes } from "@medusajs/types";
import Footer from "../../../footer";
import type { OrderServiceRequest } from "../../../order-requests";
import { customerClient } from "../../../customer-auth";

type OrderWithTracking = Omit<HttpTypes.StoreOrder, "fulfillments"> & {
  fulfillments?: (HttpTypes.StoreOrderFulfillment & {
    labels?: { id: string; tracking_number: string; tracking_url: string }[];
  })[];
};

export default function OrderDetails() {
  const [order, setOrder] = useState<OrderWithTracking | null>(null);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestBusy, setRequestBusy] = useState(false);
  const [serviceRequest, setServiceRequest] =
    useState<OrderServiceRequest | null>(null);
  const [busy, setBusy] = useState(false);
  async function client() {
    return (
      await customerClient(
        Boolean(localStorage.getItem("ma-shu-customer-token")),
      )
    ).client;
  }
  async function load() {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) throw new Error("No order selected.");
    const sdk = await client();
    const [{ order }, { request }] = await Promise.all([
      sdk.store.order.retrieve(id, {
        fields:
          "id,display_id,created_at,status,currency_code,total,payment_status,fulfillment_status,*items,*shipping_address,*fulfillments,*fulfillments.labels",
      }),
      sdk.client.fetch<{ request: typeof serviceRequest }>(
        `/openloop/orders/request?id=${encodeURIComponent(id)}`,
      ),
    ]);
    setOrder(order);
    setServiceRequest(request);
  }
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      load().catch((error) => {
        if (error.status === 401) location.replace("/account/login/");
        else setMessage("Order unavailable. Please return to My orders.");
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  async function cancel() {
    if (!order) return;
    setBusy(true);
    setMessage("");
    try {
      await (
        await client()
      ).client.fetch("/openloop/orders/cancel", {
        method: "POST",
        body: { id: order.id },
      });
      await load();
      setConfirm(false);
      setMessage("Order canceled.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to cancel this order.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function downloadInvoice() {
    if (!order) return;
    setBusy(true);
    try {
      const response = await (
        await client()
      ).client.fetch<Response>(
        `/openloop/orders/invoice?id=${encodeURIComponent(order.id)}`,
        { headers: { Accept: "application/pdf" } },
      );
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `ma-shu-invoice-${order.display_id}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage("Unable to download the invoice. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setRequestBusy(true);
    const fields = new FormData(event.currentTarget);
    try {
      const result = await (
        await client()
      ).client.fetch<{ request: OrderServiceRequest }>(
        "/openloop/orders/request",
        {
          method: "POST",
          body: {
            id: order.id,
            kind: fields.get("kind"),
            reason: fields.get("reason"),
          },
        },
      );
      setServiceRequest(result.request);
      setRequesting(false);
      setMessage(
        "Request saved for review. No refund or replacement has been approved.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit the request.",
      );
    } finally {
      setRequestBusy(false);
    }
  }
  const money = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: order?.currency_code || "INR",
    }).format(amount);
  const address = order?.shipping_address;
  const activeFulfillments =
    order?.fulfillments?.filter((f) => !f.canceled_at) || [];
  return (
    <>
      <main className="customer-profile order-details">
        <header>
          <a className="footer-brand" href="/">
            ma-shu
          </a>
          <a href="/account/orders/">Back to orders</a>
        </header>
        <section aria-label="Order details">
          {message && <p role="status">{message}</p>}
          {order ? (
            <>
              <h1>Order #{order.display_id}</h1>
              <p>
                {new Date(order.created_at).toLocaleDateString()} ·{" "}
                <span role="status" className="order-status-label">
                  {order.status === "canceled" ? "Canceled" : order.status}
                </span>
              </p>
              <div className="order-status">
                <div>
                  <span>Payment</span>
                  <p>
                    {order.payment_status?.replaceAll("_", " ") || "Pending"}
                  </p>
                </div>
                <div>
                  <span>Delivery</span>
                  <p>
                    {order.fulfillment_status?.replaceAll("_", " ") ||
                      "Not fulfilled"}
                  </p>
                </div>
              </div>
              <button
                className="text-link"
                disabled={busy}
                onClick={downloadInvoice}
              >
                Download invoice (PDF)
              </button>
              <h2>Products</h2>
              {order.items?.map((item) => (
                <div className="order-item" key={item.id}>
                  {item.thumbnail && <img src={item.thumbnail} alt="" />}
                  <div>
                    <h3>{item.title}</h3>
                    <p>
                      {item.variant_title} · Qty {item.quantity}
                    </p>
                    <p>{money(Number(item.total))}</p>
                  </div>
                </div>
              ))}
              <p className="order-total">
                Total <strong>{money(Number(order.total))}</strong>
              </p>
              <h2>Delivery address</h2>
              <p>
                {address ? (
                  <>
                    {address.first_name} {address.last_name}
                    <br />
                    {address.address_1}
                    {address.address_2 && <>, {address.address_2}</>}
                    <br />
                    {address.city}, {address.province} {address.postal_code}
                    <br />
                    {address.country_code?.toUpperCase()}
                    <br />
                    {address.phone}
                  </>
                ) : (
                  "No delivery address recorded."
                )}
              </p>
              <h2>Tracking</h2>
              {activeFulfillments.length ? (
                activeFulfillments.map((f) => (
                  <div key={f.id}>
                    <p>
                      {f.delivered_at
                        ? "Delivered"
                        : f.shipped_at
                          ? "Shipped"
                          : "Preparing shipment"}
                    </p>
                    {f.labels?.map((label) => (
                      <p key={label.id}>
                        {label.tracking_number}
                        {label.tracking_url &&
                          /^https?:\/\//.test(label.tracking_url) && (
                            <>
                              {" "}
                              ·{" "}
                              <a
                                className="text-link"
                                href={label.tracking_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Track shipment
                              </a>
                            </>
                          )}
                      </p>
                    ))}
                  </div>
                ))
              ) : (
                <p>
                  {order.status === "canceled"
                    ? "This order was canceled."
                    : "No tracking details yet. Local demo orders do not book a shipment."}
                </p>
              )}
              <section className="order-service">
                <h2>Return / Exchange</h2>
                {serviceRequest ? (
                  <div role="status">
                    <p>
                      {serviceRequest.kind === "return" ? "Return" : "Exchange"}{" "}
                      request {serviceRequest.id} · {serviceRequest.status}
                      {order.status === "canceled"
                        ? " · Order canceled; contact support about this request."
                        : ""}
                    </p>
                    {serviceRequest.note && <p>{serviceRequest.note}</p>}
                    {serviceRequest.status === "Refunded" && (
                      <p>
                        Your return has been marked as refunded by the support
                        team.
                      </p>
                    )}
                    {serviceRequest.status === "Shipped" && (
                      <p>
                        Exchange shipped with {serviceRequest.carrier} ·{" "}
                        {serviceRequest.trackingNumber}
                        <br />
                        <a
                          className="text-link"
                          href={serviceRequest.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Track your exchange
                        </a>
                      </p>
                    )}
                    {serviceRequest.status === "Approved" && (
                      <p>
                        Request approved. Refund or replacement processing is
                        separate.
                      </p>
                    )}
                  </div>
                ) : order.status === "canceled" ? (
                  <p>Canceled orders cannot request a return or exchange.</p>
                ) : requesting ? (
                  <form onSubmit={submitRequest}>
                    <fieldset disabled={requestBusy}>
                      <label>
                        Request type
                        <select name="kind">
                          <option value="return">Return</option>
                          <option value="exchange">Exchange</option>
                        </select>
                      </label>
                      <label>
                        Reason
                        <textarea
                          name="reason"
                          required
                          minLength={10}
                          maxLength={1000}
                          rows={4}
                          placeholder="Tell us what you would like to return or exchange and why."
                        />
                      </label>
                      <p>
                        Requests are reviewed before approval. This does not
                        book a pickup or issue a refund.
                      </p>
                      <button className="mashu-signin">
                        {requestBusy ? "Submitting…" : "Submit request"}
                      </button>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setRequesting(false)}
                      >
                        Keep shopping
                      </button>
                    </fieldset>
                  </form>
                ) : (
                  <button
                    className="text-link"
                    onClick={() => setRequesting(true)}
                  >
                    Request a return or exchange
                  </button>
                )}
                <p>
                  <a
                    className="text-link"
                    href="/returns-refunds-cancellations/"
                  >
                    Read returns and cancellation information
                  </a>
                </p>
              </section>
              {order.status !== "canceled" &&
                activeFulfillments.length === 0 && (
                  <div className="order-cancel">
                    {confirm ? (
                      <>
                        <p>Cancel this order?</p>
                        <button
                          className="mashu-signin"
                          disabled={busy}
                          onClick={cancel}
                        >
                          {busy ? "Canceling…" : "Confirm cancellation"}
                        </button>
                        <button
                          className="text-link"
                          disabled={busy}
                          onClick={() => setConfirm(false)}
                        >
                          Keep order
                        </button>
                      </>
                    ) : (
                      <button
                        className="text-link"
                        onClick={() => setConfirm(true)}
                      >
                        Cancel order
                      </button>
                    )}
                  </div>
                )}
            </>
          ) : (
            !message && <p>Loading order…</p>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

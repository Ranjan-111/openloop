"use client";

import { useEffect, useState } from "react";
import { adminSession, sdk } from "./medusa";

export type OrderServiceRequest = {
  id: string;
  kind: "return" | "exchange";
  reason: string;
  status: "Requested" | "Approved" | "Rejected" | "Refunded" | "Shipped";
  created_at: string;
  note?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};
type AdminRequest = OrderServiceRequest & {
  orderId: string;
  orderNumber: number;
  orderStatus: string;
  email: string;
  items: { title: string; quantity: number }[];
};
const endpoint = "/admin/openloop/requests";
const headers = () => ({ Authorization: `Bearer ${adminSession.get()}` });

export default function OrderRequests() {
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("Requested");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function refresh() {
    setLoading(true);
    try {
      const data = await sdk.client.fetch<{ requests: AdminRequest[] }>(
        endpoint,
        { headers: headers() },
      );
      setRequests(data.requests);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  async function review(
    item: AdminRequest,
    status: OrderServiceRequest["status"],
    tracking?: FormData,
  ) {
    setBusy(item.id);
    try {
      const { request } = await sdk.client.fetch<{
        request: OrderServiceRequest;
      }>(endpoint, {
        method: "POST",
        headers: headers(),
        body: {
          orderId: item.orderId,
          requestId: item.id,
          status,
          note: notes[item.id] ?? item.note ?? "",
          ...(tracking ? Object.fromEntries(tracking) : {}),
        },
      });
      setRequests((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, ...request } : row,
        ),
      );
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to review request.");
    } finally {
      setBusy("");
    }
  }
  const shown = requests.filter(
    (item) => filter === "All" || item.status === filter,
  );
  return (
    <section className="management-card">
      <div className="request-toolbar">
        <label>
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {[
              "Requested",
              "Approved",
              "Rejected",
              "Refunded",
              "Shipped",
              "All",
            ].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <button
          className="text-link"
          disabled={loading || Boolean(busy)}
          onClick={refresh}
        >
          Refresh requests
        </button>
      </div>
      <p className="management-hint">
        Decisions are shown in the customer’s order details. Approval does not
        automatically issue a refund or arrange a replacement. Mark completion
        only after processing the refund or dispatching the exchange.
      </p>
      {error && (
        <p className="management-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p>Loading requests…</p>
      ) : !shown.length ? (
        <p className="management-empty">
          No {filter === "All" ? "" : filter.toLowerCase()} requests.
        </p>
      ) : (
        shown.map((item) => (
          <article key={item.id} className="brand-application">
            <div>
              <h2>
                {item.kind === "return" ? "Return" : "Exchange"} · Order #
                {item.orderNumber}
              </h2>
              <span className="management-status" role="status">
                {item.status}
              </span>
            </div>
            <p>
              {item.email} · {new Date(item.created_at).toLocaleDateString()} ·{" "}
              {item.id}
            </p>
            <p>
              {item.items
                .map((product) => `${product.title} × ${product.quantity}`)
                .join(" · ")}
            </p>
            <p>{item.reason}</p>
            {item.orderStatus === "canceled" && (
              <p className="management-hint">
                Order canceled. This request can only be rejected.
              </p>
            )}
            {item.status === "Requested" ? (
              <>
                <label>
                  Note to customer
                  <textarea
                    maxLength={1000}
                    value={notes[item.id] || ""}
                    onChange={(e) =>
                      setNotes((current) => ({
                        ...current,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Share the next steps or reason for your decision."
                  />
                </label>
                <div className="management-form-actions">
                  <button
                    className="management-button"
                    disabled={Boolean(busy) || item.orderStatus === "canceled"}
                    onClick={() => review(item, "Approved")}
                  >
                    Approve request
                  </button>
                  <button
                    className="management-button secondary"
                    disabled={Boolean(busy)}
                    onClick={() => review(item, "Rejected")}
                  >
                    Reject request
                  </button>
                </div>
              </>
            ) : (
              <>
                {item.note && <p>{item.note}</p>}
                {item.status === "Approved" &&
                  item.orderStatus !== "canceled" &&
                  (item.kind === "return" ? (
                    <button
                      className="management-button"
                      disabled={Boolean(busy)}
                      onClick={() => review(item, "Refunded")}
                    >
                      Mark as refunded
                    </button>
                  ) : (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        review(
                          item,
                          "Shipped",
                          new FormData(event.currentTarget),
                        );
                      }}
                    >
                      <label>
                        Carrier
                        <input name="carrier" required maxLength={500} />
                      </label>
                      <label>
                        Tracking number
                        <input name="trackingNumber" required maxLength={500} />
                      </label>
                      <label>
                        Tracking URL
                        <input
                          name="trackingUrl"
                          type="url"
                          pattern="https://.*"
                          required
                          maxLength={500}
                        />
                      </label>
                      <button
                        className="management-button"
                        disabled={Boolean(busy)}
                      >
                        Mark exchange as shipped
                      </button>
                    </form>
                  ))}
                {item.status === "Shipped" && (
                  <p>
                    {item.carrier} · {item.trackingNumber} ·{" "}
                    <a
                      className="text-link"
                      href={item.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Track exchange
                    </a>
                  </p>
                )}
                {item.status === "Refunded" && <p>Refund recorded manually.</p>}
              </>
            )}
          </article>
        ))
      )}
    </section>
  );
}

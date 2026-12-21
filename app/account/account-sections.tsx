"use client";
import { useEffect, useState } from "react";
import type { HttpTypes } from "@medusajs/types";
import { customerClient } from "../customer-auth";

export default function AddressBook({
  onSelect,
}: {
  onSelect?: (address: HttpTypes.StoreCustomerAddress) => void;
}) {
  const [addresses, setAddresses] = useState<HttpTypes.StoreCustomerAddress[]>(
    [],
  );
  const [editing, setEditing] = useState<HttpTypes.StoreCustomerAddress | null>(
    null,
  );
  const [selected, setSelected] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const client = async () =>
    (
      await customerClient(
        Boolean(localStorage.getItem("ma-shu-customer-token")),
      )
    ).client;
  async function load() {
    const sdk = await client();
    const { customer } = await sdk.store.customer.retrieve();
    const list = customer.addresses || [];
    setAddresses(list);
    return list;
  }
  useEffect(() => {
    load()
      .then((list) => {
        const address = list.find((a) => a.is_default_shipping) || list[0];
        if (address) {
          setSelected(address.id);
          onSelect?.(address);
        }
      })
      .catch(() =>
        setMessage("Unable to load addresses or orders. Please reload."),
      );
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const f = Object.fromEntries(new FormData(event.currentTarget)) as Record<
      string,
      string
    >;
    try {
      const sdk = await client();
      const body = { ...f, country_code: "in" };
      const result = editing
        ? await sdk.store.customer.updateAddress(editing.id, body)
        : await sdk.store.customer.createAddress({
            ...body,
            is_default_shipping: addresses.length === 0,
          });
      const list = await load();
      const chosen =
        list.find((a) => a.id === editing?.id) ||
        result.customer.addresses?.find(
          (a) => !addresses.some((old) => old.id === a.id),
        );
      if (chosen) {
        setSelected(chosen.id);
        onSelect?.(chosen);
      }
      setEditing(null);
      setAdding(false);
      setMessage("Address saved.");
    } catch {
      setMessage("Unable to save this address. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    setBusy(true);
    try {
      await (await client()).store.customer.deleteAddress(id);
      const list = await load();
      if (selected === id) {
        const next = list.find((a) => a.is_default_shipping) || list[0];
        setSelected(next?.id || "");
        if (next) onSelect?.(next);
      }
    } catch {
      setMessage("Unable to remove this address.");
    } finally {
      setBusy(false);
    }
  }
  async function makeDefault(id: string) {
    setBusy(true);
    try {
      await (
        await client()
      ).store.customer.updateAddress(id, { is_default_shipping: true });
      const list = await load();
      const address = list.find((a) => a.id === id);
      if (address) {
        setSelected(id);
        onSelect?.(address);
      }
      setMessage("Default address updated.");
    } catch {
      setMessage("Unable to change the default address.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section id="addresses">
        <h2>Saved addresses</h2>
        {addresses.length ? (
          addresses.map((address) => (
            <div className="saved-address" key={address.id}>
              {onSelect && (
                <label className="address-choice">
                  <input
                    type="radio"
                    name="saved-address"
                    checked={selected === address.id}
                    onChange={() => {
                      setSelected(address.id);
                      onSelect(address);
                    }}
                  />
                  Deliver here
                </label>
              )}
              <h3>
                {address.address_name || "Delivery address"}
                {address.is_default_shipping ? " · Default" : ""}
              </h3>
              <p>
                {address.first_name} {address.last_name}
                <br />
                {address.address_1}, {address.city}, {address.province}{" "}
                {address.postal_code}
                <br />
                {address.phone}
              </p>
              <div className="address-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="text-link"
                  onClick={() => {
                    setEditing(address);
                    setAdding(true);
                  }}
                >
                  Edit
                </button>
                {!address.is_default_shipping && (
                  <button
                    type="button"
                    disabled={busy}
                    className="text-link"
                    onClick={() => makeDefault(address.id)}
                  >
                    Set as default
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className="text-link"
                  onClick={() => remove(address.id)}
                >
                  Remove address
                </button>
              </div>
            </div>
          ))
        ) : (
          <p>
            No saved addresses yet. Your profile address is used as a checkout
            fallback.
          </p>
        )}
        {!adding ? (
          <button
            className="text-link"
            type="button"
            onClick={() => {
              setEditing(null);
              setAdding(true);
            }}
          >
            Add address
          </button>
        ) : (
          <form onSubmit={save} key={editing?.id || "new"}>
            <fieldset disabled={busy}>
              {[
                ["address_name", "Address label"],
                ["first_name", "First name"],
                ["last_name", "Last name"],
                ["phone", "Phone"],
                ["address_1", "Street address"],
                ["city", "City"],
                ["province", "State"],
                ["postal_code", "PIN code"],
              ].map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    defaultValue={
                      editing
                        ? String(
                            (editing as unknown as Record<string, unknown>)[
                              name
                            ] || "",
                          )
                        : ""
                    }
                    required
                    maxLength={name === "postal_code" ? 6 : 200}
                    pattern={
                      name === "postal_code" ? "[1-9][0-9]{5}" : undefined
                    }
                  />
                </label>
              ))}
              <button className="mashu-signin">Save address</button>
              <button type="button" onClick={() => setAdding(false)}>
                Cancel
              </button>
            </fieldset>
          </form>
        )}
      </section>
      {message && <p role="status">{message}</p>}
    </>
  );
}

export function MyOrders() {
  const [orders, setOrders] = useState<HttpTypes.StoreOrder[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    customerClient(Boolean(localStorage.getItem("ma-shu-customer-token")))
      .then(({ client }) => client.store.order.list({ limit: 100 }))
      .then((result) => setOrders(result.orders))
      .catch((e) => {
        if (e.status === 401) location.replace("/account/login/");
        else setError("Unable to load orders. Please reload.");
      })
      .finally(() => setReady(true));
  }, []);
  return (
    <>
      {!ready ? (
        <p>Loading orders…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <section id="orders">
          <h2>My orders</h2>
          {orders.length ? (
            orders.map((order) => (
              <a
                className="order-card"
                href={`/account/orders/details/?id=${encodeURIComponent(order.id)}`}
                key={order.id}
              >
                <article className="saved-address">
                  <h3>Order #{order.display_id}</h3>
                  <p>
                    {new Date(order.created_at).toLocaleDateString()} ·{" "}
                    {order.status}
                  </p>
                  <p>
                    {new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: order.currency_code,
                    }).format(Number(order.total))}
                  </p>
                  <ul>
                    {order.items?.map((item) => (
                      <li key={item.id}>
                        {item.title} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                </article>
              </a>
            ))
          ) : (
            <p>No orders are linked to this account yet.</p>
          )}
          <a className="text-link" href="/orders/">
            Find earlier demo receipts
          </a>
        </section>
      )}
    </>
  );
}

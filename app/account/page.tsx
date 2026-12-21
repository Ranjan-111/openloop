"use client";
import { useEffect, useState } from "react";
import type { HttpTypes } from "@medusajs/types";
import AddressBook from "./account-sections";
import { customerClient, saveCustomer } from "../customer-auth";

export default function ProfilePage() {
  const [customer, setCustomer] = useState<HttpTypes.StoreCustomer | null>(
    null,
  );
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const persistent = () =>
    Boolean(localStorage.getItem("ma-shu-customer-token"));
  useEffect(() => {
    customerClient(persistent())
      .then(({ client }) => client.store.customer.retrieve())
      .then(({ customer }) => setCustomer(customer))
      .catch((error) => {
        if (error.status === 401) location.replace("/account/login/");
        else
          setMessage(
            "Unable to load your account. Please check the local server and reload.",
          );
      });
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const fields = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as Record<string, string>;
    try {
      const { client } = await customerClient(persistent());
      const { customer: updated } = await client.store.customer.update({
        first_name: fields.first_name.trim(),
        last_name: fields.last_name.trim(),
        phone: fields.phone.trim(),
        metadata: {
          ...customer?.metadata,
          profile: {
            address: fields.address.trim(),
            city: fields.city.trim(),
            state: fields.state.trim(),
            postal_code: fields.postal_code.trim(),
            country: "IN",
            dob: fields.dob,
            gender: fields.gender,
          },
        },
      });
      setCustomer(updated);
      await saveCustomer(client, persistent());
      setEditing(false);
      setMessage("Profile saved.");
    } catch {
      setMessage("Could not save your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    const { client } = await customerClient(persistent());
    await client.auth.logout();
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem("ma-shu-customer-token");
      storage.removeItem("openloop-customer");
    }
    location.replace("/");
  }
  const profile = (customer?.metadata?.profile || {}) as Record<string, string>;
  return (
    <main className="customer-profile">
      <header>
        <a href="/" className="footer-brand">
          ma-shu
        </a>
        <a href="/">Continue shopping</a>
      </header>
      <section>
        <h1>My account</h1>
        {message && <p role="status">{message}</p>}
        {!customer ? (
          <p>{message ? "" : "Loading your account…"}</p>
        ) : (
          <>
            <dl>
              {[
                [
                  "Name",
                  `${customer.first_name || ""} ${customer.last_name || ""}`,
                ],
                ["Email", customer.email],
                ["Phone", customer.phone],
                [
                  "Address",
                  [
                    profile.address,
                    profile.city,
                    profile.state,
                    profile.postal_code,
                  ]
                    .filter(Boolean)
                    .join(", "),
                ],
                ["Date of birth", profile.dob],
                ["Gender", profile.gender],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "Not added"}</dd>
                </div>
              ))}
            </dl>
            {!editing ? (
              <button className="mashu-signin" onClick={() => setEditing(true)}>
                {profile.address ? "Edit profile" : "Complete profile"}
              </button>
            ) : (
              <form onSubmit={save}>
                <h2>Complete your profile</h2>
                <p>
                  Add your contact and delivery details. Date of birth and
                  gender are optional.
                </p>
                <fieldset disabled={busy}>
                  {[
                    ["first_name", "First name", customer.first_name],
                    ["last_name", "Last name", customer.last_name],
                    ["phone", "Phone", customer.phone],
                    ["address", "Street address", profile.address],
                    ["city", "City", profile.city],
                    ["state", "State", profile.state],
                    ["postal_code", "PIN code", profile.postal_code],
                    ["dob", "Date of birth", profile.dob],
                  ].map(([name, label, value]) => (
                    <label key={name}>
                      {label}
                      <input
                        name={name!}
                        defaultValue={value || ""}
                        type={
                          name === "dob"
                            ? "date"
                            : name === "phone"
                              ? "tel"
                              : "text"
                        }
                        required={name !== "dob"}
                        max={
                          name === "dob"
                            ? new Date().toISOString().slice(0, 10)
                            : undefined
                        }
                        pattern={
                          name === "postal_code" ? "[1-9][0-9]{5}" : undefined
                        }
                        maxLength={name === "postal_code" ? 6 : 200}
                      />
                    </label>
                  ))}
                  <label>
                    Gender
                    <select name="gender" defaultValue={profile.gender || ""}>
                      <option value="">Prefer not to say</option>
                      <option>Woman</option>
                      <option>Man</option>
                      <option>Non-binary</option>
                      <option>Self-described</option>
                    </select>
                  </label>
                  <p>Country: India</p>
                  <button className="mashu-signin">
                    {busy ? "Saving…" : "Save profile"}
                  </button>
                  <button type="button" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </fieldset>
              </form>
            )}
            <AddressBook />
            <p className="account-orders-link">
              <a className="text-link" href="/account/orders/">
                My orders →
              </a>
            </p>
            <button className="text-link account-signout" onClick={signOut}>
              Sign out
            </button>
          </>
        )}
      </section>
    </main>
  );
}

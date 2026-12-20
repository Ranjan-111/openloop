"use client";
import { useEffect, useRef, useState } from "react";

import { customerClient, saveCustomer } from "../../customer-auth";

export default function AccountPage() {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const callbackStarted = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has("code") && !params.has("error")) return;
    if (callbackStarted.current) return;
    callbackStarted.current = true;
    const persistent =
      sessionStorage.getItem("ma-shu-oauth-remember") === "true";
    setBusy(true);
    customerClient(persistent)
      .then(async ({ client }) => {
        if (params.has("error"))
          throw new Error("Google sign-in was cancelled.");
        await client.auth.callback(
          "customer",
          "google",
          Object.fromEntries(params),
        );
        await client.client.fetch("/openloop/customer", { method: "POST" });
        await client.auth.refresh();
        await saveCustomer(client, persistent);
        setSignedIn(true);
        setMessage("You’re signed in.");
      })
      .catch((error) => setMessage(error.message))
      .finally(() => {
        history.replaceState(null, "", "/account/login/");
        setBusy(false);
      });
  }, []);
  async function googleSignIn() {
    setBusy(true);
    setMessage("");
    try {
      const { client, google } = await customerClient(remember);
      if (!google)
        throw new Error(
          "Google sign-in needs local Google OAuth client credentials. See backend/.env.example.",
        );
      sessionStorage.setItem("ma-shu-oauth-remember", String(remember));
      const result = await client.auth.login("customer", "google", {});
      if (typeof result === "string" || !("location" in result))
        throw new Error("Google did not provide an authorization redirect.");
      window.location.assign(result.location);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Google sign-in failed.",
      );
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSignedIn(false);
    if (mode === "reset") {
      setMessage(
        "Password recovery email is not configured for local testing.",
      );
      return;
    }
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password"));
    if (mode === "signup" && password !== fields.get("confirm")) {
      setMessage("Passwords must match.");
      return;
    }
    setBusy(true);
    try {
      const { client } = await customerClient(remember);
      if (mode === "signup") {
        await client.auth.register("customer", "emailpass", {
          email,
          password,
        });
        await client.store.customer.create({
          email,
          first_name: String(fields.get("first_name")).trim(),
          last_name: String(fields.get("last_name")).trim(),
        });
      }
      await client.auth.login("customer", "emailpass", { email, password });
      await saveCustomer(client, remember);
      setSignedIn(true);
      setMessage(
        mode === "signup" ? "Your account is ready." : "You’re signed in.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mashu-auth">
      <div className="mashu-auth-shell">
        <aside className="mashu-auth-image">
          <p>
            A THREAD OF TRADITION <span />
          </p>
          <div>
            <h2>
              Woven
              <br />
              With Care.
              <br />
              Made For You.
            </h2>
            <p>
              Discover clothing shaped by craft, culture and the hands that make
              it.
            </p>
          </div>
        </aside>
        <section className="mashu-auth-content">
          <a className="mashu-auth-brand" href="/">
            ma-shu
          </a>
          <div className="mashu-auth-form">
            <h1>
              {mode === "signin"
                ? "Welcome Back"
                : mode === "signup"
                  ? "Create Account"
                  : "Reset Password"}
            </h1>
            <p>
              {mode === "reset"
                ? "Enter your email to recover your account"
                : mode === "signup"
                  ? "Create your account to discover considered clothing"
                  : "Enter your email and password to access your account"}
            </p>
            <form onSubmit={submit}>
              <fieldset disabled={busy}>
                {mode === "signup" && (
                  <div className="account-name-fields">
                    <label>
                      First name
                      <input
                        name="first_name"
                        autoComplete="given-name"
                        required
                        placeholder="First name"
                      />
                    </label>
                    <label>
                      Last name
                      <input
                        name="last_name"
                        autoComplete="family-name"
                        required
                        placeholder="Last name"
                      />
                    </label>
                  </div>
                )}
                <label>
                  Email
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                {mode !== "reset" && (
                  <label>
                    {mode === "signup" ? "Create password" : "Password"}
                    <div className="mashu-password">
                      <input
                        type={visible ? "text" : "password"}
                        autoComplete={
                          mode === "signup"
                            ? "new-password"
                            : "current-password"
                        }
                        name="password"
                        minLength={mode === "signup" ? 8 : undefined}
                        required
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        aria-label={visible ? "Hide password" : "Show password"}
                        onClick={() => setVisible(!visible)}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                        >
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                    </div>
                  </label>
                )}
                {mode === "signup" && (
                  <label>
                    Confirm password
                    <input
                      type={visible ? "text" : "password"}
                      name="confirm"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="Confirm your password"
                    />
                  </label>
                )}
                {mode !== "reset" && (
                  <div className="mashu-auth-options">
                    <label>
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("reset");
                        setMessage("");
                      }}
                    >
                      Forgot Password
                    </button>
                  </div>
                )}
                <button className="mashu-signin">
                  {mode === "signin"
                    ? "Sign In"
                    : mode === "signup"
                      ? "Sign Up"
                      : "Send Reset Link"}
                </button>
                {mode !== "reset" && (
                  <button
                    type="button"
                    className="mashu-google"
                    onClick={googleSignIn}
                  >
                    <span>G</span> Sign In with Google
                  </button>
                )}
                {message && (
                  <p className="mashu-auth-message" role="status">
                    {message} {signedIn && <a href="/">Continue shopping</a>}
                  </p>
                )}
              </fieldset>
            </form>
          </div>
          <p className="mashu-auth-switch">
            {mode === "signin"
              ? "Don’t have an account?"
              : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setMessage("");
              }}
            >
              {mode === "signin" ? "Sign Up" : "Sign In"}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}

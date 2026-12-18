"use client";

import { useEffect, useState } from "react";

type DemoCustomer = { email: string; offers: boolean };

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [offers, setOffers] = useState(true);
  const [step, setStep] = useState<"email" | "code" | "signed-in">("email");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [policy, setPolicy] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved: DemoCustomer | null = JSON.parse(
        localStorage.getItem("openloop-customer") || "null",
      );
      if (
        saved &&
        typeof saved.email === "string" &&
        saved.email.includes("@")
      ) {
        setEmail(saved.email);
        setOffers(Boolean(saved.offers));
        setStep("signed-in");
      }
    } catch {
      /* A demo session can also run without browser storage. */
    }
  }, []);

  function signIn(address: string) {
    setEmail(address);
    try {
      localStorage.setItem(
        "openloop-customer",
        JSON.stringify({ email: address, offers }),
      );
    } catch {
      /* Keep this session in memory. */
    }
    setStep("signed-in");
    setError("");
  }

  return (
    <main className="auth-page">
      <a className="auth-brand" href="/" aria-label="Openloop home">
        openloop
      </a>
      <section className="auth-card" aria-labelledby="auth-title">
        {step === "signed-in" ? (
          <>
            <h1 id="auth-title">Welcome to Openloop</h1>
            <p>You’re signed in to the demo as {email}.</p>
            <a className="auth-primary" href="/">
              Continue shopping
            </a>
            <button
              className="auth-secondary text-link"
              onClick={() => {
                try {
                  localStorage.removeItem("openloop-customer");
                } catch {}
                setStep("email");
                setCode("");
              }}
            >
              Sign out
            </button>
            <p className="auth-demo">
              Demo account · no real account was created.
            </p>
          </>
        ) : step === "email" ? (
          <>
            <h1 id="auth-title">Sign in</h1>
            <p>Sign in or create an account</p>
            <button
              className="auth-primary"
              onClick={() => signIn("guest@openloop.example")}
            >
              Continue with Openloop
            </button>
            <div className="auth-divider">
              <span>or</span>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setError("");
                setStep("code");
              }}
            >
              <div className="auth-email">
                <label className="sr-only" htmlFor="account-email">
                  Email
                </label>
                <input
                  id="account-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button type="submit" aria-label="Continue with email">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path d="M4 12h16m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </div>
              <label className="auth-offers">
                <input
                  type="checkbox"
                  checked={offers}
                  onChange={(event) => setOffers(event.target.checked)}
                />
                Email me with news and offers
              </label>
            </form>
            <p className="auth-terms">
              By continuing, you agree to our{" "}
              <button
                className="text-link"
                onClick={() => setPolicy("Terms of service")}
              >
                Terms of service
              </button>
            </p>
            <p className="auth-demo">
              Demo only. No email is sent and no mailing list subscription is
              created.
            </p>
          </>
        ) : (
          <>
            <h1 id="auth-title">Enter verification code</h1>
            <p>Continue as {email}.</p>
            <p className="demo-code">
              Your demo code is <strong>123456</strong>.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (code.trim() === "123456") signIn(email);
                else setError("Enter the demo code 123456 to continue.");
              }}
            >
              <label className="sr-only" htmlFor="verification-code">
                Verification code
              </label>
              <input
                className="auth-code"
                id="verification-code"
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                placeholder="6-digit code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setError("");
                }}
                aria-describedby="auth-error"
              />
              <p id="auth-error" className="auth-error" role="alert">
                {error}
              </p>
              <button className="auth-primary" type="submit">
                Sign in
              </button>
            </form>
            <button
              className="auth-secondary text-link"
              onClick={() => {
                setStep("email");
                setCode("");
                setError("");
              }}
            >
              Use a different email
            </button>
          </>
        )}
      </section>
      <button
        className="auth-privacy"
        onClick={() => setPolicy("Privacy policy")}
      >
        Privacy policy
      </button>
      {policy && (
        <div className="auth-policy">
          <h2>{policy}</h2>
          <p>
            This Openloop storefront is a local demonstration. The email address
            and demo cart are saved only in this browser. No payment is
            processed, no real account is created, and no marketing subscription
            is submitted.
          </p>
          <button className="text-link" onClick={() => setPolicy(null)}>
            Close
          </button>
        </div>
      )}
    </main>
  );
}

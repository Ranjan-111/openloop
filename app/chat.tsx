"use client";

import { useEffect, useRef, useState } from "react";
import { matchesQuery, productHref, searchRank } from "./catalog";

import { useCatalog } from "./commerce";

type Message = {
  id: number;
  role: "customer" | "assistant";
  text: string;
  products?: string[];
  feedback?: "up" | "down";
};
export default function Chat({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { products: catalog } = useCatalog();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("openloop-chat") || "[]");
      if (Array.isArray(saved))
        setMessages(
          saved.filter(
            (message) =>
              message &&
              typeof message.text === "string" &&
              ["customer", "assistant"].includes(message.role),
          ),
        );
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem("openloop-chat", JSON.stringify(messages));
      } catch {}
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, ready]);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  function send(text: string) {
    const question = text.trim();
    if (!question) return;
    const lower = question.toLowerCase();
    let answer =
      "Hi! What can we help you find today? Ask about a product, sizing, shipping, returns, or a demo order.";
    let products: string[] = [];
    if (/order|track|status|ol-\d/.test(lower)) {
      let orders: { id: string; status: string }[] = [];
      try {
        orders = JSON.parse(localStorage.getItem("openloop-orders") || "[]");
      } catch {}
      const found =
        orders.find((order) => lower.includes(order.id.toLowerCase())) ||
        orders[0];
      answer = found
        ? `Your latest demo order ${found.id} is ${found.status.toLowerCase()}. Open My orders below to see the details. No physical shipment is created.`
        : "You don’t have a demo order yet. Add a piece to your cart and complete demo checkout, then I can help you find its status.";
    } else if (/ship|deliver/.test(lower))
      answer =
        "Demo shipping within India is free. Sample dispatch is 3–5 business days. This storefront creates local demo orders only; nothing is physically shipped.";
    else if (/return|refund|exchange/.test(lower))
      answer =
        "For the demo, we can guide you through sizing and order details. No real return or refund is submitted. Open My orders to find your order number, or ask me about a product’s fit.";
    else if (/size|fit|measure/.test(lower))
      answer =
        "Open any product and choose View Size Guide for its sample measurements. Clothing comes in XS–XL, footwear uses EU sizes, and home accessories are One size. The selected size is saved in your cart.";
    else if (/pay|checkout/.test(lower))
      answer =
        "Demo checkout accepts no card details and makes no charge. You can try discount code OPEN10 for 10% off, add gift wrapping, and save an order note.";
    else {
      const words = lower
        .replace(
          /\b(show|me|find|some|a|an|please|want|i|looking|for|have|do|you)\b/g,
          " ",
        )
        .trim();
      const found = words
        ? catalog
            .filter(
              (product) =>
                product.category !== "Gift wrapping" &&
                matchesQuery(product, words),
            )
            .sort((a, b) => searchRank(b, words) - searchRank(a, words))
            .slice(0, 3)
        : [];
      if (found.length) {
        products = found.map((product) => product.slug);
        answer =
          "Here are a few pieces you might like. Open a product to choose a size, view details, or add it to your wishlist.";
      } else if (!/^(hi|hello|hey|hii)[!. ]*$/.test(lower))
        answer =
          "I’m a demo shopping assistant. Try asking for “indigo shirts”, “sweatshirts”, “shipping”, “size guide”, or “track my order”.";
    }
    const now = Date.now();
    setMessages((old) => [
      ...old,
      { id: now, role: "customer", text: question },
      { id: now + 1, role: "assistant", text: answer, products },
    ]);
    setInput("");
  }
  if (!open)
    return (
      <button
        className="chat-button"
        aria-label="Open chat"
        onClick={() => onOpenChange(true)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5l-4 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
        </svg>
      </button>
    );
  return (
    <aside
      className={`shopping-chat ${expanded ? "expanded" : ""} ${messages.length ? "conversation" : ""}`}
      role="dialog"
      aria-label="Openloop shopping assistant"
      onKeyDown={(event) => {
        if (event.key === "Escape") onOpenChange(false);
      }}
    >
      <header>
        <a className="chat-signin" href="/account/login/">
          Sign in
        </a>
        {messages.length > 0 && (
          <button
            className="chat-round"
            aria-label="Start a new conversation"
            onClick={() => setMessages([])}
          >
            ↻
          </button>
        )}
        <div />
        <button
          className="chat-round"
          aria-label={expanded ? "Restore chat size" : "Expand chat"}
          onClick={() => setExpanded(!expanded)}
        >
          ⤢
        </button>
        <button
          className="chat-round"
          aria-label="Minimize chat"
          onClick={() => onOpenChange(false)}
        >
          −
        </button>
      </header>
      <div className="chat-scroll">
        {!messages.length ? (
          <>
            <div className="chat-welcome">
              <div>
                <h2>Hi there!</h2>
                <p>
                  You can ask questions about shopping, sizing/dimensions,
                  shipping, returns, or order status.
                </p>
              </div>
              <div className="chat-welcome-products">
                {[
                  catalog.find((p) => p.category === "Shirts")!,
                  catalog.find((p) => p.color === "Ecru")!,
                ].map((product) => (
                  <a key={product.slug} href={productHref(product)}>
                    <img src={product.image} alt="" />
                    <span>{product.name}</span>
                  </a>
                ))}
              </div>
            </div>
            <p className="chat-disclaimer">
              This is Openloop’s demo shopping assistant. Your messages stay in
              this browser. See{" "}
              <button
                className="text-link"
                onClick={() => setPrivacy(!privacy)}
              >
                privacy policy
              </button>
              .
            </p>
            {privacy && (
              <p className="chat-disclaimer">
                Conversation history is kept only for this browser session.
                Start a new conversation to clear it. No messages are sent to an
                AI service.
              </p>
            )}
          </>
        ) : (
          <div className="chat-messages" aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={`chat-message ${message.role}`}>
                <p>{message.text}</p>
                {Boolean(message.products?.length) && (
                  <div className="chat-recommendations">
                    {message.products?.map((slug) => {
                      const product = catalog.find((p) => p.slug === slug);
                      return product ? (
                        <a key={slug} href={productHref(product)}>
                          <img src={product.image} alt="" />
                          <span>
                            {product.name}
                            <small>{product.price}</small>
                          </span>
                        </a>
                      ) : null;
                    })}
                  </div>
                )}
                {message.role === "assistant" && (
                  <div className="chat-feedback">
                    {(["up", "down"] as const).map((value) => (
                      <button
                        key={value}
                        aria-label={`${value === "up" ? "Helpful" : "Not helpful"} response`}
                        aria-pressed={message.feedback === value}
                        onClick={() =>
                          setMessages((old) =>
                            old.map((entry) =>
                              entry.id === message.id
                                ? {
                                    ...entry,
                                    feedback:
                                      entry.feedback === value
                                        ? undefined
                                        : value,
                                  }
                                : entry,
                            ),
                          )
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          style={{
                            transform:
                              value === "down" ? "rotate(180deg)" : undefined,
                          }}
                          aria-hidden="true"
                        >
                          <path d="M8 10 12 3c1-2 3 0 2 3l-1 4h6c2 0 2 2 1 4l-2 6H8V10Zm-5 0h5v10H3V10Z" />
                        </svg>
                        <span className="sr-only">{value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="chat-bottom">
        <div className="chat-chips">
          {!messages.length && (
            <button onClick={() => send("Track my order")}>
              Track my order
            </button>
          )}
          {messages.length > 0 && <a href="/orders/">My orders</a>}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <label className="sr-only" htmlFor="chat-question">
            Ask anything
          </label>
          <input
            id="chat-question"
            ref={field}
            placeholder="Ask anything…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={500}
          />
          {input.trim() && (
            <button type="submit" aria-label="Send message">
              ↑
            </button>
          )}
        </form>
      </div>
    </aside>
  );
}

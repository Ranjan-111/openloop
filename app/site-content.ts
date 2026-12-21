export const footerColumns = [
  {
    title: "Shop",
    links: [
      ["Men", "/collections/men/"],
      ["Women", "/collections/women/"],
      ["Footwear", "/collections/shoes-accessories/"],
      ["New Arrivals", "/collections/new-arrivals/"],
    ],
  },
  {
    title: "Help & Orders",
    links: [
      ["Track Order", "/account/orders/"],
      ["Shipping & Delivery", "/shipping-delivery/"],
      ["Returns, Refunds & Cancellations", "/returns-refunds-cancellations/"],
      ["FAQs", "/faqs/"],
      ["Contact Support", "/contact-support/"],
    ],
  },
  {
    title: "Account",
    links: [
      ["My Account", "/account/"],
      ["My Orders", "/account/orders/"],
      ["Saved Addresses", "/account/#addresses"],
    ],
  },
  {
    title: "Policies",
    links: [
      ["Terms of Use", "/terms/"],
      ["Privacy Policy", "/privacy/"],
      ["Shipping & Returns Policy", "/shipping-returns-policy/"],
      ["Seller Policy", "/seller-policy/"],
    ],
  },
];
export const business = {
  name: "ma-shu Studio (demo)",
  address: "Sample Studio, Jaipur, Rajasthan, India",
  email: "support@ma-shu.example",
};
export const informationPages: Record<
  string,
  { title: string; sections: [string, string][] }
> = {
  "shipping-delivery": {
    title: "Shipping & Delivery",
    sections: [
      [
        "Delivery information",
        "Your selected delivery address appears at checkout and on your order details page. Add or change saved addresses from My Account before placing an order.",
      ],
      [
        "Tracking your order",
        "Open My Orders and choose an order to see its fulfillment status and available tracking links. Tracking appears only when shipment details have been recorded.",
      ],
      [
        "Local demonstration",
        "Orders currently use demo delivery. No carrier is booked, and delivery dates or charges are not live promises. A future live checkout must show the seller’s shipping terms before purchase.",
      ],
    ],
  },
  "returns-refunds-cancellations": {
    title: "Returns, Refunds & Cancellations",
    sections: [
      [
        "Cancel an order",
        "Open an order in My Orders and choose Cancel order. Eligible local demo orders can be canceled before fulfillment. The page reloads the current order and payment status after confirmation.",
      ],
      [
        "Request a return or exchange",
        "Use the Return / Exchange section on the order details page. Choose a request type and tell us the reason. Your request starts as Requested. The support team can approve or reject it, and the decision and note appear in your order details. Approval does not automatically create a refund, replacement or collection.",
      ],
      [
        "Refunds",
        "The local payment provider does not charge real money. Statuses represent test transactions. For future live purchases, eligibility, processing time and refund destination must be shown under the seller’s applicable terms.",
      ],
    ],
  },
  faqs: {
    title: "Frequently Asked Questions",
    sections: [
      [
        "Where are my orders?",
        "Sign in, open Account, and choose My Orders. Click an order to see its products, delivery address, payment status and tracking.",
      ],
      [
        "Can I use a different delivery address?",
        "Yes. Choose any saved address at checkout or add another one. The default address is selected automatically. You can also edit addresses and change the default in Account.",
      ],
      [
        "How do returns and exchanges work?",
        "Submit a request from the order details page. Your request is saved for review, and its status is shown there. It is not an automatic approval.",
      ],
      [
        "Does this site charge payments?",
        "This is a local demonstration using sample products and a manual demo payment provider. No real card payment or carrier booking is made.",
      ],
      [
        "Can I sell on ma-shu?",
        "Open Sell on ma-shu in the footer to apply. Product publishing requires marketplace approval. This application does not register your business on ONDC.",
      ],
    ],
  },
  "contact-support": {
    title: "Contact Support",
    sections: [
      [
        "We’re here to help",
        "For product, delivery or order questions, have your order number ready. Signed-in customers can download a demo invoice or submit a return/exchange request from their order details.",
      ],
      [
        "Demo contact details",
        `${business.name} · ${business.address}. Email: ${business.email}. This is a sample address and mailbox; support email is not monitored and no message is sent by this page.`,
      ],
      [
        "Manage your account",
        "You can update your profile and saved addresses in Account. For account-data requests, contact the actual storefront operator once verified contact information is available.",
      ],
    ],
  },
  terms: {
    title: "Terms of Use",
    sections: [
      [
        "About this version",
        "This local ma-shu storefront is a demonstration. Product descriptions, prices, profiles, business details and order flows may contain sample data. Demo transactions do not create a real purchase or delivery commitment.",
      ],
      [
        "Accounts and use",
        "Provide accurate information when testing with your own account. Keep your credentials private and do not use another person’s account. Use account tools only for your own profile, addresses and orders.",
      ],
      [
        "Orders and requests",
        "A cancellation changes an eligible demo order’s stored status. Return and exchange requests are recorded for review and do not guarantee approval or fulfillment. Invoice downloads are demo documents, not valid tax invoices.",
      ],
      [
        "Before public launch",
        "The operator must replace demo business details and publish applicable purchase, payment, delivery, dispute and privacy terms before accepting real orders.",
      ],
    ],
  },
  "shipping-returns-policy": {
    title: "Shipping & Returns Policy",
    sections: [
      [
        "Before placing an order",
        "Confirm the product, selected options, delivery address and displayed total. A live service must disclose seller-specific delivery availability, charges and return conditions before purchase.",
      ],
      [
        "Shipping",
        "The current local checkout does not book a real shipment. The order page displays available recorded tracking information and clearly identifies when none is available.",
      ],
      [
        "Returns and exchanges",
        "Submit a request from the order details page with a reason. Requests are pending review. No pickup, replacement or refund is automatically scheduled. Canceled orders cannot open a new return/exchange request.",
      ],
      [
        "Cancellation and payment status",
        "Eligible unfulfilled demo orders can be canceled through order details. Updated order and payment statuses are retrieved from Medusa; demo payment statuses do not represent an actual transfer of funds.",
      ],
    ],
  },
  "seller-policy": {
    title: "Seller Policy",
    sections: [
      [
        "Applying to sell",
        "Use the separate brand onboarding form to share your brand, contact information and operational details. Marketplace approval is required before a partner’s managed products can be published.",
      ],
      [
        "Catalog responsibilities",
        "Provide accurate product images, descriptions, sizes, prices, stock and shipping/return terms. Keep catalog details current and represent your brand and products honestly.",
      ],
      [
        "Customer requests",
        "Return and exchange requests in this demonstration are stored for review. Sellers must not treat a submitted request as an approved refund or completed replacement.",
      ],
      [
        "Local marketplace status",
        "This application does not verify legal identity, issue ONDC participant credentials, or activate network settlements. Live operations require verified business information, appropriate network integration and complete commercial terms.",
      ],
    ],
  },
};

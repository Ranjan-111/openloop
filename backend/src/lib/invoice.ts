import PDFDocument from "pdfkit";
import { resolve } from "node:path";
export function invoicePdf(order: any): Promise<Buffer> {
  return new Promise((done, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      info: {
        Title: `ma-shu demo invoice ${order.display_id}`,
        Author: "ma-shu",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => done(Buffer.concat(chunks)));
    doc.font(resolve(process.cwd(), "assets/NotoSans-Regular.ttf"));
    const money = (n: unknown) =>
      `${String(order.currency_code).toUpperCase()} ${Number(n || 0).toFixed(2)}`;
    doc.fontSize(26).fillColor("#202020").text("ma-shu");
    doc.moveDown(0.5).fontSize(15).text("Demo invoice - not a tax invoice");
    doc
      .moveDown()
      .fontSize(10)
      .fillColor("#666666")
      .text(
        `Order #${order.display_id} | ${new Date(order.created_at).toLocaleDateString("en-IN")}`,
      );
    doc.text(
      `Order status: ${order.status} | Payment: ${String(order.payment_status || "pending").replaceAll("_", " ")}`,
    );
    doc
      .moveDown()
      .text("ma-shu Studio (demo), Sample Studio, Jaipur, Rajasthan, India")
      .text("Business details unverified. GSTIN / CIN not supplied.");
    doc.moveDown().fontSize(12).fillColor("#202020").text("Delivery address");
    doc.fontSize(10);
    const a = order.shipping_address;
    if (a)
      doc.text(
        [
          `${a.first_name || ""} ${a.last_name || ""}`.trim(),
          a.address_1,
          a.address_2,
          [a.city, a.province, a.postal_code].filter(Boolean).join(", "),
          a.country_code?.toUpperCase(),
          a.phone,
        ]
          .filter(Boolean)
          .join("\n"),
      );
    else doc.text("No address recorded.");
    doc.moveDown().fontSize(12).text("Products");
    doc.moveDown(0.5);
    for (const item of order.items || []) {
      if (doc.y > 650) doc.addPage();
      doc.fontSize(10).text(item.title || "Product");
      doc
        .fontSize(9)
        .fillColor("#666666")
        .text(
          `${item.variant_title || ""}   |   Qty ${item.quantity}   |   ${money(item.total)}`,
        );
      doc.moveDown().fillColor("#202020");
    }
    if (doc.y > 620) doc.addPage();
    doc.moveDown().fontSize(10);
    for (const [label, value] of [
      ["Subtotal", order.subtotal],
      ["Discount", order.discount_total],
      ["Shipping", order.shipping_total],
      ["Tax", order.tax_total],
      ["Total", order.total],
    ])
      doc.text(`${label}: ${money(value)}`);
    doc
      .moveDown(2)
      .fontSize(8)
      .fillColor("#777777")
      .text(
        "Local demonstration only. No real payment or shipment. This document is not a valid tax invoice and does not confirm a refund, return or exchange approval.",
      );
    doc.end();
  });
}

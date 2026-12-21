import Footer from "../../footer";
import { MyOrders } from "../account-sections";
export const metadata = { title: "My orders | ma-shu" };
export default function Orders() {
  return (
    <>
      <main className="customer-profile">
        <header>
          <a className="footer-brand" href="/">
            ma-shu
          </a>
          <a href="/account/">My account</a>
        </header>
        <section>
          <MyOrders />
        </section>
      </main>
      <Footer />
    </>
  );
}

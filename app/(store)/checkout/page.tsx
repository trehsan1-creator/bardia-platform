import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = { title: "ثبت درخواست سفارش" };

export default function CheckoutPage() {
  return (
    <div className="page-wrap">
      <header className="page-heading">
        <span className="section-kicker">یک قدم تا شروع</span>
        <h1>درخواستت را ثبت کن.</h1>
        <p>ثبت درخواست رایگان است. قیمت و امکان تولید، پیش از تأیید و هرگونه پرداخت با شما هماهنگ می‌شود.</p>
      </header>
      <CheckoutForm />
    </div>
  );
}

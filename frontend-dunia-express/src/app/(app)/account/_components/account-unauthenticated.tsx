import Link from "next/link";
import { ShoppingBag, UserRound } from "lucide-react";

export function AccountUnauthenticated() {
  return (
    <section
      aria-labelledby="account-signin-heading"
      className="mx-auto max-w-xl rounded-[14px] border border-[#e0e0e0] bg-white px-6 py-12 text-center shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:px-10"
    >
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ffd9d9] text-[#d20808]">
        <UserRound className="h-8 w-8" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <h1
        id="account-signin-heading"
        className="mt-5 font-sans text-[24px] font-bold leading-[1.2] tracking-[-0.015em] text-[#111111]"
      >
        Sign in to view your account
      </h1>
      <p className="mt-2.5 font-sans text-[14px] leading-[1.55] text-[#666666]">
        You are not currently signed in to a customer account. Once signed in,
        your profile details and order updates will appear here.
      </p>

      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href="/products"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#d20808] px-6 font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#b50707]"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          Browse Products
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-[#d6d6d6] bg-white px-6 font-sans text-[14px] font-semibold text-[#111111] transition-colors hover:bg-[#f5f5f5]"
        >
          Back to Home
        </Link>
      </div>
    </section>
  );
}

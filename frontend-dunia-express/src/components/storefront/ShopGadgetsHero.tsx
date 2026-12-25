import Image from "next/image";
import Link from "next/link";

interface ShopGadgetsHeroProps {
  currentCategory?: string;
}

export function ShopGadgetsHero({
  currentCategory = "Gadgets",
}: ShopGadgetsHeroProps) {
  return (
    <div className="w-full bg-white antialiased" style={{ transform: "translateZ(0)" }}>
      {/* Hero Banner: 1440x499 aspect matching reference */}
      <section
        aria-label="Premium Gadgets"
        className="relative aspect-[1440/499] w-full overflow-hidden bg-[#101010]"
      >
        <Image
          src="/figma/35d7ac35777e557a6c9eac57cd0c178396fc7e5f.png"
          alt="Premium Gadgets — Latest Technology, Best Quality, Great Prices"
          width={1944}
          height={809}
          priority
          unoptimized
          className="block h-full w-full select-none object-cover object-top"
        />

        {/* Explore Now pill button */}
        <Link
          href="#products"
          className="group absolute left-[3%] top-[71%] inline-flex h-[10%] w-[16%] min-w-[118px] items-center justify-center gap-[8%] rounded-full font-sans font-medium leading-none tracking-[0em] text-white transition-transform hover:scale-[1.02]"
          style={{
            background:
              "linear-gradient(90deg, #990101 0%, #f43b39 50%, #990101 100%)",
            fontSize: "clamp(11px, 1.52vw, 22px)",
          }}
        >
          <span className="whitespace-nowrap">Explore Now</span>
          <svg
            width="24"
            height="18"
            viewBox="0 0 24 18"
            fill="none"
            aria-hidden="true"
            className="h-[0.75em] w-[1em] shrink-0 transition-transform group-hover:translate-x-0.5"
          >
            <path
              d="M2 9H21M21 9L14 2M21 9L14 16"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </section>

      {/* Breadcrumb bar aligned to 20px page gutter */}
      <nav
        aria-label="Breadcrumb"
        className="box-border flex w-full items-center px-[20px] py-[18px] font-sans text-[14px] font-medium leading-[1.2] tracking-[0em] text-[#737373]"
      >
        <ol className="m-0 flex list-none flex-wrap items-center p-0">
          <li className="inline-flex items-center">
            <Link
              href="/"
              className="text-[#737373] transition-colors hover:text-[#fc0e0e]"
            >
              Home
            </Link>
            <span
              aria-hidden="true"
              className="mx-[10px] inline-flex items-center"
            >
              <svg
                width="5"
                height="9"
                viewBox="0 0 5 9"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 1L4 4.5L1 8"
                  stroke="#737373"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </li>

          <li className="inline-flex items-center">
            <Link
              href="/shop"
              className="text-[#737373] transition-colors hover:text-[#fc0e0e]"
            >
              Shop
            </Link>
            <span
              aria-hidden="true"
              className="mx-[10px] inline-flex items-center"
            >
              <svg
                width="5"
                height="9"
                viewBox="0 0 5 9"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 1L4 4.5L1 8"
                  stroke="#737373"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </li>

          <li aria-current="page" className="text-[#404040]">
            {currentCategory}
          </li>
        </ol>
      </nav>
    </div>
  );
}

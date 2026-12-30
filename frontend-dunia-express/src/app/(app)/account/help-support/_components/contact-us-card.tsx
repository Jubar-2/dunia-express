import Image from "next/image";
import { CONTACT_METHODS } from "../_data";

export function ContactUsCard() {
  return (
    <section
      aria-labelledby="contact-us-heading"
      className="rounded-[12px] border border-[#E0E0E0] bg-white px-[16px] pb-[20px] pt-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[12px]">
        <Image
          src="/figma/Vector (11).svg"
          alt=""
          width={38}
          height={38}
          unoptimized
          aria-hidden="true"
          className="mt-[2px] h-[38px] w-[38px] shrink-0 object-contain"
        />
        <div>
          <h2
            id="contact-us-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
          >
            Contact Us
          </h2>
          <p className="mt-[3px] font-sans text-[12px] leading-[1.35] text-[#7A7A7A]">
            Get in touch with our support team.
          </p>
        </div>
      </div>

      {/* Contact Method Cards */}
      <div className="mt-[28px] grid grid-cols-1 gap-[14px] sm:grid-cols-3">
        {CONTACT_METHODS.map((method) => {
          const cardContent = (
            <>
              <div className="mx-auto flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#D90406]">
                <Image
                  src={method.iconSrc}
                  alt={method.iconAlt}
                  width={24}
                  height={24}
                  unoptimized
                  className="h-[24px] w-[24px] object-contain"
                />
              </div>

              <h3 className="mt-[18px] font-sans text-[16px] font-bold leading-[1.2] text-[#111111]">
                {method.title}
              </h3>

              <p
                className={`mt-[10px] w-full min-w-0 font-sans font-medium leading-[1.3] text-[#4A4A4A] ${
                  method.id === "email"
                    ? "break-words text-[9.5px]"
                    : "whitespace-nowrap text-[10.5px] tabular-nums"
                }`}
              >
                {method.primaryText}
              </p>

              <p className="mt-[6px] whitespace-nowrap font-sans text-[9px] leading-[1.3] text-[#6E6E6E]">
                {method.secondaryText}
              </p>
            </>
          );

          const cardClass =
            "flex flex-col items-center rounded-[10px] border border-[#ECECEC] bg-white px-[6px] pb-[20px] pt-[20px] text-center shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-colors hover:border-[#D20808]/40";

          if (method.href) {
            return (
              <a key={method.id} href={method.href} className={cardClass}>
                {cardContent}
              </a>
            );
          }

          return (
            <button
              key={method.id}
              type="button"
              className={`${cardClass} cursor-pointer`}
            >
              {cardContent}
            </button>
          );
        })}
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DASHBOARD_STATS } from "../_data";

function ShoppingBagSvg() {
  return (
    <svg
      width="32"
      height="34"
      viewBox="0 0 44 47"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[34px] w-[32px] shrink-0"
    >
      <path
        d="M2.05121 45.9836C1.77265 45.9836 1.49408 45.8781 1.28516 45.6317C1.07624 45.4205 0.971778 45.1389 1.0066 44.8221L3.20028 10.75C3.2351 10.1868 3.68777 9.76442 4.2449 9.76442H13.4375V9.62363C13.4375 7.30053 14.3428 5.15342 15.9445 3.49909C17.5811 1.91516 19.7052 1 22.0033 1C26.7041 1 30.5691 4.87183 30.5691 9.65882C30.5691 9.69402 30.5343 9.72922 30.5343 9.76442V9.79962H39.7617C40.3188 9.79962 40.7715 10.222 40.8063 10.7852L42.9652 44.6109C43 44.7165 43 44.7869 43 44.8925C42.9652 45.4909 42.5125 45.9836 41.9206 45.9836H2.05121ZM3.16546 43.8717H40.8063L38.7867 11.9115H30.5343V14.4458H30.5691C31.1262 14.833 31.4396 15.3962 31.4396 16.0297C31.4396 17.1209 30.5691 18.0009 29.4897 18.0009C28.4103 18.0009 27.5397 17.1209 27.5397 16.0297C27.5397 15.3962 27.8531 14.833 28.4103 14.4458H28.4451V11.9115H15.5267V14.4458H15.5615C16.1187 14.833 16.432 15.3962 16.432 16.0297C16.432 17.1209 15.5615 18.0009 14.4821 18.0009C13.4027 18.0009 12.5322 17.1209 12.5322 16.0297C12.5322 15.3962 12.8455 14.833 13.4027 14.4458H13.4375V11.9115H5.18505L3.16546 43.8717ZM22.0033 3.14711C18.4516 3.14711 15.5267 6.06858 15.5267 9.69402V9.83482H28.5147L28.4799 9.76442V9.69402C28.4799 6.06858 25.555 3.14711 22.0033 3.14711Z"
        fill="#FF0000"
        stroke="#FF0000"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function DashboardStats() {
  return (
    <section
      aria-label="Account summary statistics"
      className="grid grid-cols-1 gap-[18px] sm:grid-cols-3"
    >
      {DASHBOARD_STATS.map((stat) => (
        <div
          key={stat.id}
          className="flex min-h-[136px] flex-col justify-between rounded-[14px] border border-[#D9D9D9] bg-white px-[18px] pb-[14px] pt-[20px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-center gap-[18px]">
            <div
              className={`flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full ${stat.iconBgClass}`}
            >
              {stat.iconVariant === "bag" ? (
                <ShoppingBagSvg />
              ) : (
                <Image
                  src={stat.iconSrc}
                  alt={stat.iconAlt}
                  width={stat.iconWidth}
                  height={stat.iconHeight}
                  unoptimized
                  className="h-[34px] w-[34px] object-contain"
                />
              )}
            </div>

            <div className="min-w-0 flex-1 self-start pt-[2px]">
              <p className="truncate font-sans text-[17px] font-medium leading-[1.3] text-[#525252]">
                {stat.label}
              </p>
              <p className="mt-[10px] font-sans text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#000000] tabular-nums">
                {stat.value}
              </p>
            </div>
          </div>

          <div className="mt-[6px] flex justify-end">
            <Link
              href={stat.href}
              className="inline-flex items-center gap-[2px] font-sans text-[13px] font-semibold text-[#C80A0A] transition-opacity hover:opacity-80"
            >
              <span>View All</span>
              <ChevronRight className="h-[14px] w-[14px]" strokeWidth={2.5} />
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}

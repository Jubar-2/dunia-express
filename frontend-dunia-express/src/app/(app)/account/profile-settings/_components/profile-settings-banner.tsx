import Image from "next/image";

export function ProfileSettingsBanner() {
  return (
    <section
      aria-labelledby="profile-settings-banner-heading"
      className="relative aspect-[1034/206] w-full overflow-hidden rounded-[10px] bg-[#7A0000]"
    >
      <h1 id="profile-settings-banner-heading" className="sr-only">
        Profile Settings
      </h1>
      <Image
        src="/figma/e53cd66571ef828c61562a8ffd46fa5a9d6d591e.png"
        alt="Profile Settings — Manage Your Account and Security"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 924px"
        unoptimized
        className="object-cover object-center"
      />
    </section>
  );
}

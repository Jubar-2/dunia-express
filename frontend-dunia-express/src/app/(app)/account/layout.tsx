import { type ReactNode } from "react";
import { DashboardSidebar } from "./orders/_components";

export default function AccountLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <main className="w-full bg-white py-6">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-4.5 px-5 lg:grid-cols-[298px_minmax(0,1fr)]">
        <DashboardSidebar />
        {children}
      </div>
    </main>
  );
}

import * as React from "react";
import Header from "@/components/admin/Header";
import Sidebar from "@/components/admin/Sidebar";
import { AdminAuthGuard } from "./_components/admin-auth-guard";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminAuthGuard
      header={<Header />}
      sidebar={
        <React.Suspense
          fallback={
            <aside className="flex w-60 shrink-0 flex-col bg-bg-admin-sid" />
          }
        >
          <Sidebar />
        </React.Suspense>
      }
    >
      {children}
    </AdminAuthGuard>
  );
}

"use client";

import * as React from "react";
import NewProductPage from "../new/page";

export default function EditProductPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center py-24 text-sm text-neutral-500">
          Loading product…
        </div>
      }
    >
      <NewProductPage />
    </React.Suspense>
  );
}

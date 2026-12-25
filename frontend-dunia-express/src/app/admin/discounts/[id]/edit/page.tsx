import * as React from "react";
import { Loader2 } from "lucide-react";
import { DiscountBuilder } from "../../new/page";

async function EditDiscountLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DiscountBuilder key={id} discountId={id} />;
}

export default function EditDiscountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center py-24 text-sm text-neutral-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      }
    >
      <EditDiscountLoader params={params} />
    </React.Suspense>
  );
}

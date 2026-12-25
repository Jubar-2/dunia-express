import * as React from "react";
import { CollectionBuilder } from "../../new/page";

async function EditCollectionLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CollectionBuilder collectionId={id} />;
}

export default function EditCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center py-24 text-sm text-neutral-500">
          Loading collection…
        </div>
      }
    >
      <EditCollectionLoader params={params} />
    </React.Suspense>
  );
}

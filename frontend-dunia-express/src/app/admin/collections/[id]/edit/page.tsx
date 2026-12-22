import { CollectionBuilder } from "../../new/page";

export default async function EditCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CollectionBuilder collectionId={id} />;
}

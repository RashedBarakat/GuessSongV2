import { getStore } from "@netlify/blobs";
export default async () => {
  const store = getStore("couch-v1");
  const { blobs } = await store.list();
  for (const { key } of blobs)
    if (Number(key.split("-")[0]) < Date.now() - 43200000)
      await store.delete(key);
};
export const config = { schedule: "0 * * * *" };

import type { Category } from "../schema/category.schema.js";

export function CategoryLabel({ category }: { category: Category | null }) {
  return <small>{category?.replaceAll("_", " ") ?? "Uncategorized"}</small>;
}

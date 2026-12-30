export type Category = { name: string; slug: string };
export type Tool = Category & { category: string; description: string };
export type Catalog = { categories: Category[]; tools: Tool[] };
async function list<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const res = await fetch("/api/v1/" + path, { signal });
  if (!res.ok) throw new Error(path);
  const items = await res.json();
  if (!Array.isArray(items)) throw new Error(path);
  return items;
}
export async function loadCatalog(signal: AbortSignal): Promise<Catalog> {
  const [categories, tools] = await Promise.all([
    list<Category>("categories", signal),
    list<Tool>("tools", signal),
  ]);
  return { categories, tools };
}

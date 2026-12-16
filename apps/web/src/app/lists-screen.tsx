"use client";

import { FormEvent, useState } from "react";
import { runMutation, runQuery } from "@/lib/firebase";
import { packagesNeeded, quantityInBase } from "@/lib/packages-needed";

type Named = { id: string; name: string };
type FamilyHome = { familyMembers: Array<{ family: { id: string; name: string } }> };
type ListSummary = { id: string; name: string };
type Item = {
  id: string;
  quantity: number;
  packagesNeeded: number;
  targetCost: number;
  product: Named;
  preferredBrand?: Named | null;
  shoppingListItemAlternatives_on_item?: Array<{ product: Named }> | null;
};
type Detail = { shoppingLists: Array<{ id: string; name: string; shoppingListItems_on_list?: Item[] | null }> };

function money(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ListsScreen() {
  const [familyId, setFamilyId] = useState("");
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [products, setProducts] = useState<Named[]>([]);
  const [brands, setBrands] = useState<Named[]>([]);
  const [detail, setDetail] = useState<Detail["shoppingLists"][number] | null>(null);
  const [listName, setListName] = useState("");
  const [rename, setRename] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [brandId, setBrandId] = useState("");
  const [itemId, setItemId] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [editUnit, setEditUnit] = useState("kg");
  const [alternativeId, setAlternativeId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function refresh() {
    const family = await runQuery<FamilyHome>("MyFamilies");
    const currentFamily = family.familyMembers[0]?.family.id ?? "";
    setFamilyId(currentFamily);
    if (!currentFamily) {
      setLists([]);
      setDetail(null);
      setLoaded(true);
      return;
    }
    const [listData, productData, brandData] = await Promise.all([
      runQuery<{ shoppingLists: ListSummary[] }>("MyShoppingLists"),
      runQuery<{ products: Named[] }>("ProductChoices"),
      runQuery<{ brands: Named[] }>("ListBrands"),
    ]);
    setLists(listData.shoppingLists);
    setProducts(productData.products);
    setBrands(brandData.brands);
    setLoaded(true);
  }

  async function openList(listId: string) {
    const data = await runQuery<Detail>("ShoppingListDetail", { listId });
    const current = data.shoppingLists[0] ?? null;
    setDetail(current);
    setRename(current?.name ?? "");
  }

  async function onLoad() {
    setError("");
    setPending(true);
    try {
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível carregar as listas.");
    } finally {
      setPending(false);
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!familyId || !listName.trim()) {
      setError("Crie a família e informe o nome da lista.");
      return;
    }
    setPending(true);
    try {
      const created = await runMutation<{ shoppingList_insert: { id: string } }>("CreateShoppingList", {
        familyId,
        name: listName.trim(),
      });
      setListName("");
      await refresh();
      await openList(created.shoppingList_insert.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível criar a lista.");
    } finally {
      setPending(false);
    }
  }

  async function onRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !rename.trim()) return;
    setPending(true);
    setError("");
    try {
      await runMutation("RenameShoppingList", { listId: detail.id, name: rename.trim() });
      await refresh();
      await openList(detail.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível renomear a lista.");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!detail) return;
    setPending(true);
    setError("");
    try {
      await runMutation("DeleteShoppingList", { listId: detail.id });
      setDetail(null);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível excluir a lista.");
    } finally {
      setPending(false);
    }
  }

  async function onAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !productId) {
      setError("Escolha a lista e o produto.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const base = quantityInBase(Number(quantity), unit);
      const packaging = await runQuery<{ productUnits: Array<{ packageQuantity: number }> }>("ProductPackaging", {
        productId,
      });
      const packageQuantity = Number(packaging.productUnits[0]?.packageQuantity);
      await runMutation("AddShoppingListItem", {
        listId: detail.id,
        productId,
        quantity: base,
        packagesNeeded: packagesNeeded(base, packageQuantity),
        preferredBrandId: brandId || null,
      });
      setQuantity("");
      await openList(detail.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível incluir o produto.");
    } finally {
      setPending(false);
    }
  }

  async function onUpdateQuantity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = detail?.shoppingListItems_on_list?.find((entry) => entry.id === itemId);
    if (!detail || !item) {
      setError("Escolha o item para alterar a quantidade.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const base = quantityInBase(Number(editQuantity), editUnit);
      const packaging = await runQuery<{ productUnits: Array<{ packageQuantity: number }> }>("ProductPackaging", {
        productId: item.product.id,
      });
      await runMutation("UpdateShoppingListItem", {
        itemId: item.id,
        productId: item.product.id,
        quantity: base,
        packagesNeeded: packagesNeeded(base, Number(packaging.productUnits[0]?.packageQuantity)),
        preferredBrandId: item.preferredBrand?.id ?? null,
      });
      await openList(detail.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível alterar a quantidade.");
    } finally {
      setPending(false);
    }
  }

  async function onAlternative(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !itemId || !alternativeId) {
      setError("Escolha o item e a alternativa.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await runMutation("AddShoppingListItemAlternative", { itemId, productId: alternativeId });
      await openList(detail.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a alternativa.");
    } finally {
      setPending(false);
    }
  }

  async function onRemove(item: string) {
    if (!detail) return;
    setPending(true);
    setError("");
    try {
      await runMutation("RemoveShoppingListItem", { itemId: item });
      await openList(detail.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível remover o item.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex flex-col gap-5 border-t border-neutral-200 pt-5">
      <h2 className="text-xl font-semibold">Listas</h2>
      <p className="text-sm text-neutral-600">A lista fica visível para a família. O custo-alvo não é preço de supermercado.</p>
      <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="button" onClick={() => void onLoad()}>
        Carregar listas
      </button>

      {loaded && !familyId ? <p className="text-sm">Crie a família antes de montar a lista.</p> : null}

      {familyId ? (
        <>
          <form className="flex flex-col gap-3" onSubmit={onCreate}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-name">
              Nome da lista
              <input id="list-name" className="rounded-md border border-neutral-300 px-3 py-2" value={listName} onChange={(event) => setListName(event.target.value)} />
            </label>
            <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
              Criar lista
            </button>
          </form>

          <ul className="flex flex-col gap-2">
            {lists.map((list) => (
              <li key={list.id}>
                <button className="text-left text-sm underline" type="button" onClick={() => void openList(list.id).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Não foi possível abrir a lista."))}>
                  {list.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {detail ? (
        <article className="flex flex-col gap-3 rounded-md border border-neutral-200 p-4">
          <h3 className="text-lg font-semibold">{detail.name}</h3>
          <form className="flex flex-col gap-3" onSubmit={onRename}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-rename">
              Novo nome da lista
              <input id="list-rename" className="rounded-md border border-neutral-300 px-3 py-2" value={rename} onChange={(event) => setRename(event.target.value)} />
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Renomear lista
            </button>
          </form>
          <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="button" onClick={() => void onDelete()}>
            Excluir lista
          </button>

          <form className="flex flex-col gap-3" onSubmit={onAddItem}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-product">
              Produto da lista
              <select id="list-product" className="rounded-md border border-neutral-300 px-3 py-2" value={productId} onChange={(event) => setProductId(event.target.value)}>
                <option value="">Escolha o produto</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-quantity">
              Quantidade
              <input id="list-quantity" className="rounded-md border border-neutral-300 px-3 py-2" inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-unit">
              Unidade da quantidade
              <select id="list-unit" className="rounded-md border border-neutral-300 px-3 py-2" value={unit} onChange={(event) => setUnit(event.target.value)}>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="l">l</option>
                <option value="ml">ml</option>
                <option value="un">un</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-brand">
              Marca preferida
              <select id="list-brand" className="rounded-md border border-neutral-300 px-3 py-2" value={brandId} onChange={(event) => setBrandId(event.target.value)}>
                <option value="">Sem marca preferida</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
            </label>
            <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
              Incluir produto
            </button>
          </form>

          <ul className="flex flex-col gap-2 text-sm">
            {(detail.shoppingListItems_on_list ?? []).map((item) => (
              <li key={item.id}>
                <p>
                  {item.product.name} · {item.quantity} na unidade base · {item.packagesNeeded === 1 ? "1 embalagem" : `${item.packagesNeeded} embalagens`} · custo-alvo {money(Number(item.targetCost))}
                  {item.preferredBrand ? ` · ${item.preferredBrand.name}` : ""}
                </p>
                {(item.shoppingListItemAlternatives_on_item ?? []).map((alternative) => (
                  <p key={alternative.product.id}>Alternativa: {alternative.product.name}</p>
                ))}
                <button className="underline" type="button" onClick={() => void onRemove(item.id)}>
                  Remover {item.product.name}
                </button>
              </li>
            ))}
          </ul>

          <form className="flex flex-col gap-3" onSubmit={onUpdateQuantity}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-edit-quantity">
              Nova quantidade
              <input id="list-edit-quantity" className="rounded-md border border-neutral-300 px-3 py-2" inputMode="decimal" value={editQuantity} onChange={(event) => setEditQuantity(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-edit-unit">
              Unidade da nova quantidade
              <select id="list-edit-unit" className="rounded-md border border-neutral-300 px-3 py-2" value={editUnit} onChange={(event) => setEditUnit(event.target.value)}>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="l">l</option>
                <option value="ml">ml</option>
                <option value="un">un</option>
              </select>
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Atualizar quantidade
            </button>
          </form>

          <form className="flex flex-col gap-3" onSubmit={onAlternative}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-item">
              Item da alternativa
              <select id="list-item" className="rounded-md border border-neutral-300 px-3 py-2" value={itemId} onChange={(event) => setItemId(event.target.value)}>
                <option value="">Escolha o item</option>
                {(detail.shoppingListItems_on_list ?? []).map((item) => (
                  <option key={item.id} value={item.id}>{item.product.name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="list-alternative">
              Produto alternativo
              <select id="list-alternative" className="rounded-md border border-neutral-300 px-3 py-2" value={alternativeId} onChange={(event) => setAlternativeId(event.target.value)}>
                <option value="">Escolha a alternativa</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Salvar alternativa
            </button>
          </form>
        </article>
      ) : null}

      {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : null}
    </section>
  );
}

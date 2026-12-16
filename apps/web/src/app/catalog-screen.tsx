"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { runMutation, runQuery } from "@/lib/firebase";
import { normalizePackage } from "@/lib/normalize-package";

type Named = { id: string; name: string };
type Equivalence = {
  kind: string;
  proportion?: number | null;
  relatedProduct: Named;
};
type Packaging = {
  dimension: string;
  packageQuantity: number;
  packageLabel?: string | null;
  packagePrice: number;
  unitPrice: number;
} | null;
type Detail = {
  product: {
    id: string;
    name: string;
    barcode?: string | null;
    description?: string | null;
    brand: { name: string };
    category: { name: string };
    productUnit_on_product?: Packaging | Packaging[];
    productEquivalences_on_product?: Equivalence[] | null;
  } | null;
};

const kinds = [
  { value: "EQUIVALENT", label: "Equivalente" },
  { value: "ALTERNATIVE", label: "Alternativo" },
  { value: "NOT_COMPARABLE", label: "Não comparável" },
  { value: "IDENTICAL", label: "Idêntico" },
];

function kindLabel(kind: string) {
  return kinds.find((item) => item.value === kind)?.label ?? kind;
}

function packagingOf(value: Packaging | Packaging[] | null | undefined) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function money(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

export function CatalogScreen() {
  const [brands, setBrands] = useState<Named[]>([]);
  const [categories, setCategories] = useState<Named[]>([]);
  const [choices, setChoices] = useState<Named[]>([]);
  const [results, setResults] = useState<Array<Named & { brand?: { name: string }; category?: { name: string } }>>([]);
  const [detail, setDetail] = useState<Detail["product"]>(null);
  const [brandName, setBrandName] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [productName, setProductName] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [packagePrice, setPackagePrice] = useState("");
  const [productId, setProductId] = useState("");
  const [relatedId, setRelatedId] = useState("");
  const [kind, setKind] = useState("EQUIVALENT");
  const [proportion, setProportion] = useState("");
  const [term, setTerm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const loadLists = useCallback(async () => {
    const brandData = await runQuery<{ brands: Named[] }>("ListBrands");
    const categoryData = await runQuery<{ categories: Named[] }>("ListCategories");
    const productData = await runQuery<{ products: Named[] }>("ProductChoices");
    setBrands(brandData.brands);
    setCategories(categoryData.categories);
    setChoices(productData.products);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const brandData = await runQuery<{ brands: Named[] }>("ListBrands");
        const categoryData = await runQuery<{ categories: Named[] }>("ListCategories");
        const productData = await runQuery<{ products: Named[] }>("ProductChoices");
        if (!active) return;
        setBrands(brandData.brands);
        setCategories(categoryData.categories);
        setChoices(productData.products);
      } catch (caught) {
        if (!active) return;
        setError(caught instanceof Error ? caught.message : "Não foi possível carregar o catálogo.");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function openDetail(id: string) {
    const data = await runQuery<Detail>("ProductDetail", { productId: id });
    setDetail(data.product);
  }

  async function onBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!brandName.trim()) {
      setError("Informe o nome da marca.");
      return;
    }
    setPending(true);
    try {
      await runMutation("CreateBrand", { name: brandName.trim() });
      setBrandName("");
      await loadLists();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a marca.");
    } finally {
      setPending(false);
    }
  }

  async function onCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!categoryName.trim()) {
      setError("Informe o nome da categoria.");
      return;
    }
    setPending(true);
    try {
      await runMutation("CreateCategory", { name: categoryName.trim() });
      setCategoryName("");
      await loadLists();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a categoria.");
    } finally {
      setPending(false);
    }
  }

  async function onProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!productName.trim() || !brandId || !categoryId) {
      setError("Informe o produto, a marca e a categoria.");
      return;
    }
    setPending(true);
    try {
      const pack = normalizePackage(Number(quantity), unit, Number(packagePrice));
      const created = await runMutation<{ product_insert: { id: string } }>("CreateProduct", {
        name: productName.trim(),
        brandId,
        categoryId,
      });
      await runMutation("SetProductUnit", {
        productId: created.product_insert.id,
        dimension: pack.dimension,
        packageQuantity: pack.packageQuantity,
        packageLabel: `${quantity} ${unit}`,
        packagePrice: pack.packagePrice,
      });
      setProductName("");
      setQuantity("");
      setPackagePrice("");
      await loadLists();
      await openDetail(created.product_insert.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar o produto.");
    } finally {
      setPending(false);
    }
  }

  async function onEquivalence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!productId || !relatedId || productId === relatedId) {
      setError("Escolha dois produtos diferentes.");
      return;
    }
    setPending(true);
    try {
      await runMutation("SetProductEquivalence", {
        productId,
        relatedProductId: relatedId,
        kind,
        proportion: proportion ? Number(proportion) : null,
      });
      await openDetail(productId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a equivalência.");
    } finally {
      setPending(false);
    }
  }

  async function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!term.trim()) {
      setError("Informe o nome para buscar.");
      return;
    }
    setPending(true);
    try {
      const data = await runQuery<{ products: typeof results }>("SearchProducts", {
        term: term.trim(),
        limit: 20,
      });
      setResults(data.products);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível buscar.");
    } finally {
      setPending(false);
    }
  }

  const pack = packagingOf(detail?.productUnit_on_product);

  return (
    <section className="flex flex-col gap-5 border-t border-neutral-200 pt-5">
      <h2 className="text-xl font-semibold">Catálogo</h2>

      <form className="flex flex-col gap-3" onSubmit={onBrand}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="brand-name">
          Nova marca
          <input id="brand-name" className="rounded-md border border-neutral-300 px-3 py-2" value={brandName} onChange={(event) => setBrandName(event.target.value)} />
        </label>
        <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
          Salvar marca
        </button>
      </form>

      <form className="flex flex-col gap-3" onSubmit={onCategory}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="category-name">
          Nova categoria
          <input id="category-name" className="rounded-md border border-neutral-300 px-3 py-2" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} />
        </label>
        <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
          Salvar categoria
        </button>
      </form>

      <form className="flex flex-col gap-3" onSubmit={onProduct}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="product-name">
          Nome do produto
          <input id="product-name" className="rounded-md border border-neutral-300 px-3 py-2" value={productName} onChange={(event) => setProductName(event.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="product-brand">
          Marca
          <select id="product-brand" className="rounded-md border border-neutral-300 px-3 py-2" value={brandId} onChange={(event) => setBrandId(event.target.value)}>
            <option value="">Escolha a marca</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="product-category">
          Categoria
          <select id="product-category" className="rounded-md border border-neutral-300 px-3 py-2" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Escolha a categoria</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="package-quantity">
          Quantidade da embalagem
          <input id="package-quantity" className="rounded-md border border-neutral-300 px-3 py-2" inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="package-unit">
          Unidade
          <select id="package-unit" className="rounded-md border border-neutral-300 px-3 py-2" value={unit} onChange={(event) => setUnit(event.target.value)}>
            <option value="kg">kg</option>
            <option value="g">g</option>
            <option value="l">l</option>
            <option value="ml">ml</option>
            <option value="un">un</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="package-price">
          Preço de referência da embalagem
          <input id="package-price" className="rounded-md border border-neutral-300 px-3 py-2" inputMode="decimal" value={packagePrice} onChange={(event) => setPackagePrice(event.target.value)} />
        </label>
        <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
          Salvar produto
        </button>
      </form>

      <form className="flex flex-col gap-3" onSubmit={onEquivalence}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="equivalence-product">
          Produto
          <select id="equivalence-product" className="rounded-md border border-neutral-300 px-3 py-2" value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="">Escolha o produto</option>
            {choices.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="equivalence-related">
          Produto relacionado
          <select id="equivalence-related" className="rounded-md border border-neutral-300 px-3 py-2" value={relatedId} onChange={(event) => setRelatedId(event.target.value)}>
            <option value="">Escolha o relacionado</option>
            {choices.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="equivalence-kind">
          Tipo da relação
          <select id="equivalence-kind" className="rounded-md border border-neutral-300 px-3 py-2" value={kind} onChange={(event) => setKind(event.target.value)}>
            {kinds.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm" htmlFor="equivalence-proportion">
          Proporção da embalagem
          <input id="equivalence-proportion" className="rounded-md border border-neutral-300 px-3 py-2" inputMode="decimal" value={proportion} onChange={(event) => setProportion(event.target.value)} />
        </label>
        <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
          Salvar relação
        </button>
      </form>

      <form className="flex flex-col gap-3" onSubmit={onSearch}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="catalog-search">
          Buscar produto
          <input id="catalog-search" className="rounded-md border border-neutral-300 px-3 py-2" value={term} onChange={(event) => setTerm(event.target.value)} />
        </label>
        <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
          Buscar
        </button>
      </form>

      <ul className="flex flex-col gap-2">
        {results.map((item) => (
          <li key={item.id}>
            <button className="text-left text-sm underline" type="button" onClick={() => void openDetail(item.id).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Não foi possível abrir o produto."))}>
              {item.name}
            </button>
          </li>
        ))}
      </ul>

      {detail ? (
        <article className="flex flex-col gap-2 rounded-md border border-neutral-200 p-4">
          <h3 className="text-lg font-semibold">{detail.name}</h3>
          <p className="text-sm">Marca: {detail.brand.name}</p>
          <p className="text-sm">Categoria: {detail.category.name}</p>
          {pack ? (
            <>
              <p className="text-sm">Embalagem: {pack.packageLabel ?? pack.packageQuantity}</p>
              <p className="text-sm">Preço de referência da embalagem: {money(Number(pack.packagePrice))}</p>
              <p className="text-sm">Preço por unidade: {money(Number(pack.unitPrice))}</p>
              <p className="text-sm text-neutral-600">Esse preço só normaliza a embalagem. Não é preço de supermercado.</p>
            </>
          ) : null}
          <h4 className="text-sm font-semibold">Equivalências</h4>
          {(detail.productEquivalences_on_product ?? []).length === 0 ? (
            <p className="text-sm text-neutral-600">Nenhuma relação gravada.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {(detail.productEquivalences_on_product ?? []).map((item) => (
                <li key={`${item.relatedProduct.id}-${item.kind}`}>
                  {item.relatedProduct.name} · {kindLabel(item.kind)}
                  {item.proportion ? ` · proporção ${item.proportion}` : ""}
                </li>
              ))}
            </ul>
          )}
        </article>
      ) : null}

      {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : null}
    </section>
  );
}

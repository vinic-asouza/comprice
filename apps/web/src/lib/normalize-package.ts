const units = {
  g: { dimension: "WEIGHT", toBase: 1 },
  kg: { dimension: "WEIGHT", toBase: 1000 },
  ml: { dimension: "VOLUME", toBase: 1 },
  l: { dimension: "VOLUME", toBase: 1000 },
  un: { dimension: "COUNT", toBase: 1 },
} as const;

function decimal(value: number, places: number) {
  return Number(value.toFixed(places));
}

export function normalizePackage(quantity: number, unit: string, packagePrice: number) {
  const spec = units[unit.toLowerCase() as keyof typeof units];
  if (!spec) {
    throw new Error("Unidade desconhecida.");
  }
  if (!(quantity > 0)) {
    throw new Error("A quantidade da embalagem precisa ser maior que zero.");
  }
  if (!(packagePrice >= 0)) {
    throw new Error("O preço da embalagem não pode ser negativo.");
  }

  const packageQuantity = decimal(quantity * spec.toBase, 4);
  return {
    dimension: spec.dimension,
    packageQuantity,
    packagePrice: decimal(packagePrice, 4),
    unitPrice: decimal(packagePrice / packageQuantity, 6),
  };
}

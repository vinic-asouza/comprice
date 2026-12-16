const toBase: Record<string, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  un: 1,
};

export function quantityInBase(quantity: number, unit: string) {
  const factor = toBase[unit.toLowerCase()];
  if (!factor || !(quantity > 0)) {
    throw new Error("Informe uma quantidade válida.");
  }
  return Number((quantity * factor).toFixed(4));
}

export function packagesNeeded(quantity: number, packageQuantity: number) {
  if (!(quantity > 0) || !(packageQuantity > 0)) {
    throw new Error("A embalagem do produto não está cadastrada.");
  }
  return Math.ceil(quantity / packageQuantity);
}

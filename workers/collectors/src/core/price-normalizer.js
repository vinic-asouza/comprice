function toDecimal(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const text = String(value).trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    throw new Error("preço inválido");
  }
  return text;
}

export function normalizePrice(input) {
  const packagePrice = toDecimal(input.packagePrice);
  if (packagePrice === null) {
    throw new Error("preço da embalagem ausente");
  }
  const quantity = toDecimal(input.packageQuantity ?? "1");
  if (quantity === null || Number(quantity) <= 0) {
    throw new Error("quantidade da embalagem inválida");
  }
  const unitPrice =
    input.unitPrice !== undefined && input.unitPrice !== null && input.unitPrice !== ""
      ? toDecimal(input.unitPrice)
      : (Number(packagePrice) / Number(quantity)).toFixed(6);

  return {
    packagePrice,
    unitPrice,
    currency: input.currency ?? "BRL",
  };
}

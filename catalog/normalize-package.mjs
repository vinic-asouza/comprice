const units = {
  g: { dimension: "WEIGHT", toBase: 1 },
  kg: { dimension: "WEIGHT", toBase: 1000 },
  ml: { dimension: "VOLUME", toBase: 1 },
  l: { dimension: "VOLUME", toBase: 1000 },
  un: { dimension: "COUNT", toBase: 1 },
};

function decimal(value, places) {
  return Number(value.toFixed(places));
}

export function normalizePackage({ quantity, unit, packagePrice }) {
  const spec = units[String(unit).toLowerCase()];
  if (!spec) {
    throw new Error("unidade desconhecida");
  }
  if (!(Number(quantity) > 0)) {
    throw new Error("quantidade inválida");
  }
  if (!(Number(packagePrice) >= 0)) {
    throw new Error("preço inválido");
  }

  const packageQuantity = decimal(Number(quantity) * spec.toBase, 4);
  return {
    dimension: spec.dimension,
    packageQuantity,
    packagePrice: decimal(Number(packagePrice), 4),
    unitPrice: decimal(Number(packagePrice) / packageQuantity, 6),
  };
}

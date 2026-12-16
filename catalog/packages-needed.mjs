export function packagesNeeded(quantity, packageQuantity) {
  if (!(Number(quantity) > 0) || !(Number(packageQuantity) > 0)) {
    throw new Error("quantidade inválida");
  }
  return Math.ceil(Number(quantity) / Number(packageQuantity));
}

export function targetCost(packages, packagePrice) {
  if (!(Number(packages) > 0) || !(Number(packagePrice) >= 0)) {
    throw new Error("custo inválido");
  }
  return Number((Number(packages) * Number(packagePrice)).toFixed(4));
}

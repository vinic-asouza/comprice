export const collectorKey = "example-fail";

export async function collect() {
  throw new Error("falha isolada do coletor de exemplo");
}

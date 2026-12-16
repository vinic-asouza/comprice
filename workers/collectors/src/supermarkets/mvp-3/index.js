import { collectFromProfile } from "../../core/mvp-collect.js";

export const collectorKey = "mvp-3";

export async function collect(context) {
  return collectFromProfile(collectorKey, context);
}

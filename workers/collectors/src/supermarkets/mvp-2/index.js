import { collectFromProfile } from "../../core/mvp-collect.js";

export const collectorKey = "mvp-2";

export async function collect(context) {
  return collectFromProfile(collectorKey, context);
}

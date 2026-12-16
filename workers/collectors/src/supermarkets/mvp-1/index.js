import { collectFromProfile } from "../../core/mvp-collect.js";

export const collectorKey = "mvp-1";

export async function collect(context) {
  return collectFromProfile(collectorKey, context);
}

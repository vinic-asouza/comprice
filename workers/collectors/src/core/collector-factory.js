import * as exampleFail from "../supermarkets/example/fail.js";
import * as exampleSuccess from "../supermarkets/example/success.js";
import * as mvp1 from "../supermarkets/mvp-1/index.js";
import * as mvp2 from "../supermarkets/mvp-2/index.js";
import * as mvp3 from "../supermarkets/mvp-3/index.js";

const collectors = new Map([
  [exampleSuccess.collectorKey, exampleSuccess],
  [exampleFail.collectorKey, exampleFail],
  [mvp1.collectorKey, mvp1],
  [mvp2.collectorKey, mvp2],
  [mvp3.collectorKey, mvp3],
]);

export function getCollector(collectorKey) {
  const collector = collectors.get(collectorKey);
  if (!collector) {
    throw new Error(`coletor não registrado: ${collectorKey}`);
  }
  return collector;
}

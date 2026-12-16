import * as exampleFail from "../supermarkets/example/fail.js";
import * as exampleSuccess from "../supermarkets/example/success.js";

const collectors = new Map([
  [exampleSuccess.collectorKey, exampleSuccess],
  [exampleFail.collectorKey, exampleFail],
]);

export function getCollector(collectorKey) {
  const collector = collectors.get(collectorKey);
  if (!collector) {
    throw new Error(`coletor não registrado: ${collectorKey}`);
  }
  return collector;
}

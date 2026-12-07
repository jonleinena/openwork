import { expect, test } from "bun:test";
import { createMcpResultsCollector } from "../src/opencode-plugins/openwork-mcp-results-v2.js";

test("parallel app calls attach results and errors to the original chat steps in call order", () => {
  const collector = createMcpResultsCollector();
  const outer = { tool: "execute", messageID: "message", id: "script" };
  const first = { tool: "openwork-cloud_create_app", messageID: outer.messageID, id: "first", input: { title: "Board" } };
  const second = { ...first, id: "second", input: { title: "Calendar" } };
  collector.before(outer);
  collector.before(first, outer.id);
  collector.before(second, outer.id);
  collector.after({ ...second, status: "completed", result: { output: { title: "Calendar" } } }, outer.id);
  collector.after({ ...first, status: "error", error: "Board unavailable" }, outer.id);
  const result = { metadata: {} };
  collector.after({ ...outer, input: {}, status: "completed", result });
  expect(result.metadata).toMatchObject({
    openworkMcpResults: [
      { input: first.input, status: "error", error: "Board unavailable" },
      { input: second.input, status: "completed", output: { title: "Calendar" } },
    ],
    openworkToolDetails: [
      { invocationId: "script:0", ordinal: 0, input: first.input, status: "error", error: "Board unavailable" },
      { invocationId: "script:1", ordinal: 1, input: second.input, status: "completed", output: { title: "Calendar" } },
    ],
  });
});

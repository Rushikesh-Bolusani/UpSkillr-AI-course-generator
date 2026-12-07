import assert from "node:assert/strict";
import test from "node:test";
import { createAi } from "../src/services/ai.js";

const clientFrom = (...replies) => {
  const calls = [];
  return {
    calls,
    models: {
      generateContent: async ({ model }) => {
        calls.push(model);
        const reply = replies.shift();
        if (reply instanceof Error) throw reply;
        return { text: JSON.stringify(reply) };
      },
    },
  };
};

test("falls back to the next model when one fails", async () => {
  const client = clientFrom(new Error("503 high demand"), [{ title: "t", description: "d" }]);
  const ai = createAi({ models: ["main", "backup"], client });
  assert.deepEqual(await ai.chapterContent("topic", "chapter"), [{ title: "t", description: "d" }]);
  assert.deepEqual(client.calls, ["main", "backup"]);
});

test("reports 502 when every model fails", async () => {
  const client = clientFrom(new Error("503"), new Error("503"));
  const ai = createAi({ models: ["main", "backup"], client });
  await assert.rejects(ai.chapterContent("topic", "chapter"), { status: 502 });
});

test("waits out a per-minute quota on the same model", async () => {
  const waits = [];
  const client = clientFrom(new Error("429 quota. Please retry in 12.5s."), [{ title: "t", description: "d" }]);
  const ai = createAi({ models: ["main", "backup"], client, sleep: async (ms) => waits.push(ms) });
  await ai.chapterContent("topic", "chapter");
  assert.deepEqual(client.calls, ["main", "main"]);
  assert.deepEqual(waits, [13000]);
});

test("code examples are requested only when asked for", async () => {
  const seen = [];
  const client = { models: { generateContent: async (req) => (seen.push(req), { text: "[]" }) } };
  const ai = createAi({ models: ["main"], client });
  await ai.chapterContent("Painting", "Color");
  await ai.chapterContent("Python", "Loops", { code: true });
  assert.match(seen[0].contents, /Do not include code/);
  assert.equal(seen[0].config.responseSchema.items.properties.codeExample, undefined);
  assert.ok(seen[1].config.responseSchema.items.properties.codeExample);
});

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

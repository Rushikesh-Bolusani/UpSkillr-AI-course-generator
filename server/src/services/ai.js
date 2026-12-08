import { GoogleGenAI, Type } from "@google/genai";
import { HttpError } from "../errors.js";
import { normalize } from "./sources.js";

const LAYOUT_SCHEMA = {
  type: Type.OBJECT,
  required: ["name", "description", "chapters"],
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["name", "about", "duration"],
        properties: {
          name: { type: Type.STRING },
          about: { type: Type.STRING },
          duration: { type: Type.STRING },
        },
      },
    },
  },
};

// Source-grounded outlines also list the parts of the request the sources don't cover.
const GROUNDED_LAYOUT_SCHEMA = {
  ...LAYOUT_SCHEMA,
  required: [...LAYOUT_SCHEMA.required, "gaps"],
  properties: { ...LAYOUT_SCHEMA.properties, gaps: { type: Type.ARRAY, items: { type: Type.STRING } } },
};

// Numbered excerpts, so the model can cite them as [1], [2].
const excerptList = (excerpts) =>
  excerpts.map((e, i) => `[${i + 1}] (${e.source}${e.page ? `, page ${e.page}` : ""})\n${e.text}`).join("\n\n");

const SECTION ={ title: { type: Type.STRING }, description: { type: Type.STRING } };
const chapterSchema = (code) => ({
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    required: ["title", "description"],
    properties: code ? { ...SECTION, codeExample: { type: Type.STRING } } : SECTION,
  },
});

// A per-minute quota error says how long to wait ("retry in 41.2s"); daily quotas and other errors give no usable delay.
const quotaDelay = (error) => {
  const seconds = Number(/retry in ([\d.]+)s/i.exec(error?.message ?? "")?.[1]);
  return seconds > 0 && seconds <= 65 ? seconds * 1000 : 0;
};

// Each model is retried on 5xx by the SDK. A per-minute quota hit waits it out on the same model;
// anything else (overloaded, retired, daily quota) moves on to the next model.
export const createAi = ({
  apiKey,
  models,
  client = new GoogleGenAI({ apiKey, httpOptions: { timeout: 120_000, retryOptions: { attempts: 3, initialDelay: 1, maxDelay: 4 } } }),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  embedModel = "gemini-embedding-001",
}) => {
  const generate = async (contents, responseSchema) => {
    for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const result = await client.models.generateContent({
            model,
            contents,
            config: { responseMimeType: "application/json", responseSchema },
          });
          return JSON.parse(result.text);
        } catch (error) {
          console.error(`Gemini request failed (${model}):`, error.message?.slice(0, 200));
          const wait = quotaDelay(error);
          if (!wait) break;
          await sleep(wait + 500);
        }
      }
    }
    throw new HttpError(502, "AI generation failed, please try again");
  };

  return {
    // Unit-length vectors, 768 numbers each. Documents and search queries are embedded differently.
    embed: async (texts, { query = false } = {}) => {
      const vectors = [];
      try {
        for (let i = 0; i < texts.length; i += 100) {
          const result = await client.models.embedContent({
            model: embedModel,
            contents: texts.slice(i, i + 100),
            config: { taskType: query ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT", outputDimensionality: 768 },
          });
          vectors.push(...result.embeddings.map((e) => normalize(e.values)));
        }
      } catch (error) {
        console.error("Gemini embedding failed:", error.message?.slice(0, 200));
        throw new HttpError(502, "Couldn't index the sources, please try again");
      }
      return vectors;
    },
    // With excerpts the outline may only cover what they say; it can have fewer chapters, or none.
    courseLayout: (input, excerpts) =>
      excerpts
        ? generate(
            "Generate a course outline using ONLY the numbered source excerpts below. " +
              `Topic: ${input.topic}, ` +
              (input.description ? `Details: ${input.description}, ` : "") +
              `Level: ${input.level}, Duration: ${input.duration}. ` +
              `Return at most ${input.noOfChapter} chapters, and only chapters the excerpts can fully support; never add content from your own knowledge. ` +
              "In gaps, list every part of the requested topic or details that the excerpts don't cover. " +
              "If the excerpts don't cover the topic at all, return no chapters.\n\n" +
              excerptList(excerpts),
            GROUNDED_LAYOUT_SCHEMA
          )
        : generate(
            "Generate a course tutorial outline. " +
              `Category: ${input.category}, Topic: ${input.topic}, ` +
              (input.description ? `Details: ${input.description}, ` : "") +
              `Level: ${input.level}, Duration: ${input.duration}. ` +
              `Return exactly ${input.noOfChapter} chapters.`,
            LAYOUT_SCHEMA
          ),
    // Only programming courses get code examples; elsewhere the model invents pseudo-code that confuses readers.
    chapterContent: (topic, chapter, { code = false, about = "", excerpts } = {}) =>
      generate(
        excerpts
          ? `Write this course chapter using ONLY facts from the numbered source excerpts below. Topic: ${topic}, Chapter: ${chapter}` +
              (about ? ` (${about})` : "") + ". " +
              "Return a list of sections with a title and a Markdown description. " +
              "End every paragraph and list item with the excerpt numbers it is based on, like [2] or [1][3]; cite only numbers listed below. " +
              "Never add facts, examples or numbers from your own knowledge. " +
              "If the excerpts don't cover this chapter, return a single section titled \"Not covered by your sources\" that says what is missing. " +
              (code ? "Add a plain-text codeExample only where the excerpts contain code." : "Do not include code.") +
              "\n\n" + excerptList(excerpts)
          : `Explain the concept in detail. Topic: ${topic}, Chapter: ${chapter}. ` +
              "Return a list of sections with a title and a detailed Markdown description" +
              (code ? ", and a plain-text codeExample where applicable." : ". Do not include code."),
        chapterSchema(code)
      ),
  };
};

import { GoogleGenAI, Type } from "@google/genai";
import { HttpError } from "../errors.js";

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

const CHAPTER_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    required: ["title", "description"],
    properties: {
      title: { type: Type.STRING },
      description: { type: Type.STRING },
      codeExample: { type: Type.STRING },
    },
  },
};

// Each model is retried on 429/5xx by the SDK; if one still fails (overloaded, retired), the next is tried.
export const createAi = ({
  apiKey,
  models,
  client = new GoogleGenAI({ apiKey, httpOptions: { timeout: 60_000, retryOptions: { attempts: 3, initialDelay: 1, maxDelay: 4 } } }),
}) => {
  const generate = async (contents, responseSchema) => {
    for (const model of models) {
      try {
        const result = await client.models.generateContent({
          model,
          contents,
          config: { responseMimeType: "application/json", responseSchema },
        });
        return JSON.parse(result.text);
      } catch (error) {
        console.error(`Gemini request failed (${model}):`, error.message);
      }
    }
    throw new HttpError(502, "AI generation failed, please try again");
  };

  return {
    courseLayout: (input) =>
      generate(
        "Generate a course tutorial outline. " +
          `Category: ${input.category}, Topic: ${input.topic}, ` +
          (input.description ? `Details: ${input.description}, ` : "") +
          `Level: ${input.level}, Duration: ${input.duration}. ` +
          `Return exactly ${input.noOfChapter} chapters.`,
        LAYOUT_SCHEMA
      ),
    chapterContent: (topic, chapter) =>
      generate(
        `Explain the concept in detail. Topic: ${topic}, Chapter: ${chapter}. ` +
          "Return a list of sections with a title, a detailed Markdown description, " +
          "and a plain-text codeExample where applicable.",
        CHAPTER_SCHEMA
      ),
  };
};

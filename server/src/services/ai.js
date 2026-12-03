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

export const createAi = ({ apiKey, model }) => {
  const client = new GoogleGenAI({ apiKey });

  const generate = async (contents, responseSchema) => {
    try {
      const result = await client.models.generateContent({
        model,
        contents,
        config: { responseMimeType: "application/json", responseSchema },
      });
      return JSON.parse(result.text);
    } catch (error) {
      console.error("Gemini request failed:", error.message);
      throw new HttpError(502, "AI generation failed, please try again");
    }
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

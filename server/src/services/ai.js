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

const QUIZ_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    required: ["question", "options", "answer", "explanation"],
    properties: {
      question: { type: Type.STRING },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      answer: { type: Type.INTEGER },
      explanation: { type: Type.STRING },
    },
  },
};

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
    courseLayout: (input) =>
      generate(
        "Generate a course tutorial outline. " +
          `Category: ${input.category}, Topic: ${input.topic}, ` +
          (input.description ? `Details: ${input.description}, ` : "") +
          `Level: ${input.level}, Duration: ${input.duration}. ` +
          `Return exactly ${input.noOfChapter} chapters.`,
        LAYOUT_SCHEMA
      ),
    // Only programming courses get code examples; elsewhere the model invents pseudo-code that confuses readers.
    chapterContent: (topic, chapter, { code = false } = {}) =>
      generate(
        `Explain the concept in detail. Topic: ${topic}, Chapter: ${chapter}. ` +
          "Return a list of sections with a title and a detailed Markdown description" +
          (code ? ", and a plain-text codeExample where applicable." : ". Do not include code."),
        chapterSchema(code)
      ),
    // Questions come from the chapter's own text, so every answer can be found in what the reader just read.
    chapterQuiz: (topic, chapter, sections) =>
      generate(
        `Write 5 multiple-choice questions that test understanding of this chapter. Topic: ${topic}, Chapter: ${chapter}. ` +
          "Each question has exactly 4 options, the index (0-3) of the one correct option, and a one-sentence explanation. " +
          "Only ask about facts stated in the chapter text below.\n\n" +
          sections.map((s) => `## ${s.title}\n${s.description}`).join("\n\n").slice(0, 12_000),
        QUIZ_SCHEMA
      ),
  };
};

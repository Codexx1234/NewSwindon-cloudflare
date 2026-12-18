/**
 * LLM helper backed by Google Gemini.
 */
import { ENV } from "./env";
import { fetchWithTimeout } from "./http";
import { logger } from "./logger";

export type Role = "system" | "user" | "assistant";

export type Message = {
  role: Role;
  content: string;
};

export type InvokeParams = {
  messages: Message[];
  maxTokens?: number;
};

export type InvokeResult = {
  choices: Array<{
    message: {
      role: Role;
      content: string;
    };
  }>;
};

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  const { messages, maxTokens = 1024 } = params;

  if (!ENV.geminiApiKey) {
    logger.warn(
      "[LLM] GEMINI_API_KEY no configurada, usando respuesta de fallback"
    );
    return {
      choices: [
        {
          message: {
            role: "assistant",
            content:
              "¡Hola! Por favor escribinos al WhatsApp 15 3070-7350 o usá el formulario de contacto.",
          },
        },
      ],
    };
  }

  const systemMessage = messages.find(message => message.role === "system");
  const userMessages = messages.filter(message => message.role !== "system");
  const safeMaxTokens = Math.min(2_048, Math.max(1, Math.floor(maxTokens)));

  const contents = userMessages.map(message => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content.slice(0, 8_000) }],
  }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      maxOutputTokens: safeMaxTokens,
    },
  };

  if (systemMessage) {
    body.systemInstruction = {
      parts: [{ text: systemMessage.content.slice(0, 24_000) }],
    };
  }

  // Send credentials in a header rather than the URL so they do not end up in
  // access logs, tracing URLs or copied error messages.
  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${ENV.geminiModel}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": ENV.geminiApiKey,
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    await response.arrayBuffer();
    logger.error(
      { status: response.status, model: ENV.geminiModel },
      "Gemini API error"
    );
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const generatedText = data.candidates?.[0]?.content?.parts
    ?.map(part => part.text ?? "")
    .join("")
    .trim();
  const text =
    generatedText?.slice(0, 8_000) ||
    "¡Hola! Por favor escribinos al WhatsApp 15 3070-7350.";

  return {
    choices: [
      {
        message: { role: "assistant", content: text },
      },
    ],
  };
}

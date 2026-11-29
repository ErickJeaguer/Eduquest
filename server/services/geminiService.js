const { GoogleGenAI } = require('@google/genai');
const { AGENT_TUTOR_PROMPT, AGENT_EVALUATOR_PROMPT } = require('../prompts/educationalSystemPrompt');

/**
 * Service to handle communication with the Google Gemini API using the official @google/genai SDK.
 */
class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    this.client = null;

    if (this.isApiKeyConfigured()) {
      this.client = new GoogleGenAI({ apiKey: this.apiKey });
    }
  }

  /**
   * Check if a valid API key is present in environment variables.
   * @returns {boolean}
   */
  isApiKeyConfigured() {
    return Boolean(
      this.apiKey &&
      this.apiKey.trim() !== '' &&
      this.apiKey !== 'YOUR_GEMINI_API_KEY'
    );
  }

  /**
   * Lazily re-check and retrieve client instance in case .env was modified at runtime.
   */
  getClient() {
    const currentKey = process.env.GEMINI_API_KEY;
    if (!this.client || currentKey !== this.apiKey) {
      this.apiKey = currentKey;
      this.modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      if (this.isApiKeyConfigured()) {
        this.client = new GoogleGenAI({ apiKey: this.apiKey });
      } else {
        this.client = null;
      }
    }
    return this.client;
  }

  /**
   * Formats the conversation history into the structure expected by the @google/genai SDK.
   *
   * @param {Array<{role: string, text: string}>} history
   * @param {string} currentMessage
   * @returns {Array<object>}
   */
  formatContents(history, currentMessage) {
    const contents = [];

    if (Array.isArray(history) && history.length > 0) {
      const boundedHistory = history.slice(-12);

      for (const item of boundedHistory) {
        if (!item || !item.text || typeof item.text !== 'string') continue;

        const role = (item.role === 'assistant' || item.role === 'model') ? 'model' : 'user';

        contents.push({
          role: role,
          parts: [{ text: item.text.trim() }]
        });
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: currentMessage.trim() }]
    });

    return contents;
  }

  /**
   * Sends user message and conversation history to the Gemini model with system instructions.
   *
   * @param {string} message - Current user message.
   * @param {Array} history - Previous conversation messages.
   * @param {string} agent - 'tutor' or 'evaluator'
   * @returns {Promise<string>} The assistant's text response.
   */
  async generateEducationalResponse(message, history = [], agent = 'tutor') {
    const ai = this.getClient();

    if (!ai) {
      throw new Error(
        'La clave de API de Google Gemini (GEMINI_API_KEY) no está configurada en el servidor. ' +
        'Por favor, añade tu clave válida en el archivo .env para habilitar el asistente.'
      );
    }

    const contents = this.formatContents(history, message);
    const systemInstruction = agent === 'evaluator' ? AGENT_EVALUATOR_PROMPT : AGENT_TUTOR_PROMPT;

    try {
      const response = await ai.models.generateContent({
        model: this.modelName,
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: agent === 'evaluator' ? 0.3 : 0.6,
          topP: 0.9,
          maxOutputTokens: 2048
        }
      });

      if (!response || !response.text) {
        throw new Error('La API de Gemini devolvió una respuesta vacía o con formato inesperado.');
      }

      return response.text;
    } catch (err) {
      console.error('Error in GeminiService.generateEducationalResponse:', err);

      if (err.status === 400 || (err.message && err.message.includes('API key'))) {
        throw new Error('Clave de API de Gemini inválida o sin permisos suficientes.');
      }

      if (err.status === 429 || (err.message && err.message.includes('quota'))) {
        throw new Error('Se ha superado la cuota de peticiones a la API de Gemini. Intenta más tarde.');
      }

      throw new Error(
        err.message || 'Ocurrió un error inesperado al procesar la respuesta con la inteligencia artificial.'
      );
    }
  }
}

module.exports = new GeminiService();

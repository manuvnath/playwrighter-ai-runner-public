const { GoogleGenerativeAI } = require('@google/generative-ai');
const { GEMINI_API_KEY, GEMINI_MODEL, AI_MAX_RETRIES } = require('../config/env');

class AIService {
    constructor() {
        this.genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
        // Use configurable model name (fall back to env/default from config)
        this.model = this.genAI.getGenerativeModel({ model: GEMINI_MODEL }, { apiVersion: 'v1beta' });
        this.maxRetries = AI_MAX_RETRIES || 3;
    }

    async generatePlaywrightActions(userSteps, pageContext = '') {
        const prompt = `
            Convert the following manual test steps into Playwright test actions.
            The output must be a JSON array.
            Do NOT write code, only steps.
            
            User Steps:
            ${userSteps}

            ${pageContext ? `Page Context (HTML/Accessibility Tree):
            ${pageContext}
            
            Use the above context to find exact selectors.` : ''}
            
            Rules:
            - Use Playwright selectors
            - Make each step atomic: goto, click, fill, press, assertVisible, assertText
            - Include assertion steps
            - Return ONLY the JSON array, no markdown formatting or explanations.
            
            Example Output:
            [
              {"action": "goto", "url": "https://www.google.com"},
              {"action": "fill", "selector": "input[name=q]", "value": "Playwright testing"},
              {"action": "press", "selector": "input[name=q]", "key": "Enter"},
              {"action": "assertVisible", "selector": "text=Playwright"}
            ]
        `;

        const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

        const getRetryDelayMs = (err) => {
            try {
                const details = err && err.errorDetails;
                if (!details || !Array.isArray(details)) return null;
                for (const d of details) {
                    if (d && d['@type'] && d['@type'].includes('RetryInfo') && d.retryDelay) {
                        // retryDelay maybe a string like '56s' or '56.303921829s'
                        const s = String(d.retryDelay || '');
                        const m = s.match(/([0-9]+(?:\.[0-9]+)?)/);
                        if (m) return Math.ceil(parseFloat(m[1]) * 1000);
                    }
                }
            } catch (e) {
                return null;
            }
            return null;
        };

        let attempt = 0;
        while (attempt < this.maxRetries) {
            try {
                attempt += 1;
                const result = await this.model.generateContent(prompt);
                const response = await result.response;
                const text = await response.text();

                // Clean up potential markdown code blocks
                const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

                return JSON.parse(jsonString);
            } catch (error) {
                // If rate-limited (429), try to honour RetryInfo from API
                const status = error && error.status;
                const retryDelayMs = getRetryDelayMs(error);

                if (status === 429 && retryDelayMs) {
                    console.warn(`Rate limited; will retry after ${retryDelayMs}ms (attempt ${attempt}/${this.maxRetries})`);
                    if (attempt >= this.maxRetries) break;
                    await sleep(retryDelayMs);
                    continue;
                }

                if (status === 429) {
                    // exponential backoff when no explicit retryDelay provided
                    const backoff = Math.min(30000, Math.pow(2, attempt) * 1000);
                    console.warn(`Received 429; backing off ${backoff}ms (attempt ${attempt}/${this.maxRetries})`);
                    if (attempt >= this.maxRetries) break;
                    await sleep(backoff);
                    continue;
                }

                // Non-retryable or retries exhausted — surface helpful guidance
                console.error('Error generating Playwright actions:', error);
                // Detect likely permanent free-tier quota of 0 and give actionable advice
                const quotaFailure = (error && error.errorDetails && Array.isArray(error.errorDetails))
                    ? error.errorDetails.find(d => d['@type'] && d['@type'].includes('QuotaFailure'))
                    : null;

                if (quotaFailure) {
                    const msg = `Quota error from Gemini API. Check billing/quotas or switch models. See https://ai.google.dev/gemini-api/docs/rate-limits`;
                    const wrapped = new Error(msg);
                    wrapped.original = error;
                    throw wrapped;
                }

                throw error;
            }
        }

        // If we reached here, retries were exhausted
        const finalMsg = `Exceeded retry attempts (${this.maxRetries}) for Gemini API. Either wait and retry, enable billing, or set a different model via GEMINI_MODEL env var. More: https://ai.google.dev/gemini-api/docs/rate-limits`;
        const finalErr = new Error(finalMsg);
        throw finalErr;
    }
}

module.exports = new AIService();

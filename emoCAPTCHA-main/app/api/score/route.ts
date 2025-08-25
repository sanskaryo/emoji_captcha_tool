import { NextRequest, NextResponse } from 'next/server';

import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold, Part, SchemaType } from '@google/generative-ai';

// 2. Initialize the Gemini client using the appropriate environment variable
// It's best practice to handle the case where the key might be missing.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// --- Rate Limiting Logic (Unchanged - Provider Agnostic) ---
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 30; // 30 requests/min per key
const bucket = new Map<string, { count: number; resetAt: number }>();

/**
 * Generates a unique key for a request based on IP and User-Agent.
 * @param req - The NextRequest object.
 * @returns A unique string identifier.
 */
function keyFromRequest(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for') || '';
  const ip = xff.split(',')[0].trim() || 'local';
  const ua = req.headers.get('user-agent') || 'unknown';
  return `${ip}:${ua}`;
}

/**
 * Checks if a request is within the defined rate limits.
 * @param req - The NextRequest object.
 * @returns An object indicating if the request is allowed and an optional retry-after header value.
 */
function checkRateLimit(req: NextRequest): { ok: boolean; retryAfter?: number } {
  const key = keyFromRequest(req);
  const now = Date.now();
  const item = bucket.get(key);
  if (!item || now > item.resetAt) {
    bucket.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { ok: true };
  }
  if (item.count < RATE_LIMIT_MAX) {
    item.count += 1;
    return { ok: true };
  }
  return { ok: false, retryAfter: Math.ceil((item.resetAt - now) / 1000) };
}
// --- End of Rate Limiting Logic ---

/**
 * Parses a data URL string into an object suitable for the Gemini API.
 * @param dataUrl - The data URL (e.g., "data:image/jpeg;base64,...").
 * @returns A `Part` object for the Gemini API.
 * @throws An error if the data URL format is invalid.
 */
function dataUrlToGeminiPart(dataUrl: string): Part {
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) {
        throw new Error("Invalid data URL format");
    }
    return {
        inlineData: {
            mimeType: match[1],
            data: match[2],
        },
    };
}


export async function POST(req: NextRequest) {
  try {
    // 3. Updated environment variable validation for Gemini
    if (!process.env.GEMINI_API_KEY) {
      console.error('Server misconfigured: GEMINI_API_KEY is not set');
      return NextResponse.json(
        { error: 'Server misconfigured' },
        { status: 500 }
      );
    }

    // Rate limiting remains the same
    const rl = checkRateLimit(req);
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too Many Requests' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter ?? 60) } }
      );
    }

    const payload = await req.json();
    const { imageDataUrl, challenge } = payload ?? {};

    // Payload validation remains crucial
    if (!imageDataUrl || typeof imageDataUrl !== 'string' || !challenge?.id || !challenge?.label) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Payload size validation is a good security practice
    const maxSizeBytes = 10 * 1024 * 1024; // 10 MB
    if (imageDataUrl.length > maxSizeBytes) {
      return NextResponse.json({ error: 'Image too large' }, { status: 413 });
    }

    // 4. The prompt is refined to be explicit about requiring ONLY JSON output.
    const prompt = `You are a strict facial expression evaluator. Given a selfie image and a target instruction, score how well the expression MATCHES the TARGET EMOJI.

Return ONLY a JSON object with:
- match_score: a real number in [0,1] (3 decimals ok) where 1.0 means "clearly matches target" and 0.0 means "clearly NOT the target". Example: if target is "Smile" but the face looks angry, match_score must be low (<= 0.30).
- reasons: an array (1–3 items) of very short bullet points describing visible cues, e.g., ["brows raised", "mouth open"]. Keep each item succinct.

Do not include any other fields or markdown formatting. Be conservative; avoid false positives. Target emoji: ${challenge.emoji} (${challenge.label}).`;

    // 5. Define the model and generation configuration.
    // Hardcoding the model name is preferable here as the logic is tied to a vision model.
    const modelName = 'gemini-2.5-flash-preview-05-20';
    const model = genAI.getGenerativeModel({
        model: modelName,
        // Best Practice: Adjust safety settings for use cases that might be flagged.
        // Selfies can sometimes trigger harassment filters, so we relax them.
        safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ],
    });

    // 6. Prepare the multimodal payload for Gemini
    const imagePart = dataUrlToGeminiPart(imageDataUrl);
    const textPart = { text: prompt };

    // 7. Execute the API call using the Gemini SDK
    const result = await model.generateContent({
        contents: [{ role: "user", parts: [imagePart, textPart] }],
        // Best Practice: Enforce JSON output using the model's native capabilities.
        // This is far more reliable than instructing it in the prompt alone.
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: SchemaType.OBJECT,
                properties: {
                    match_score: { type: SchemaType.NUMBER },
                    reasons: {
                        type: SchemaType.ARRAY,
                        items: { type: SchemaType.STRING },
                    },
                },
                required: ["match_score", "reasons"],
            },
        },
    });

    // 8. Process the response from the Gemini API
    const response = result.response;
    const raw = response.text();

    let parsed: { match_score?: number; reasons?: string[]; } = {};
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error('[Gemini] Failed to parse JSON response:', raw);
      return NextResponse.json({ error: 'Invalid response from AI service' }, { status: 502 });
    }

    // --- Post-processing logic (Unchanged - Provider Agnostic) ---
    let confidenceRaw = Math.max(0, Math.min(1, Number(parsed.match_score ?? 0)));

    const twoDec = Math.round(confidenceRaw * 100) / 100;
    const onGrid005 = Math.abs(twoDec * 20 - Math.round(twoDec * 20)) < 1e-6;
    if (onGrid005) {
      const basis = `${raw}-${challenge.label}`;
      let acc = 0;
      for (let i = 0; i < basis.length; i++) acc = (acc * 31 + basis.charCodeAt(i)) >>> 0;
      const jitter = ((acc % 25) - 12) / 1000;
      let adjusted = Math.min(1, Math.max(0, confidenceRaw + jitter));
      const twoDec2 = Math.round(adjusted * 100) / 100;
      if (Math.abs(twoDec2 * 20 - Math.round(twoDec2 * 20)) < 1e-6) {
        adjusted = Math.min(1, Math.max(0, adjusted + (jitter >= 0 ? 0.01 : -0.01)));
      }
      confidenceRaw = adjusted;
    }

    const confidence = Math.round(confidenceRaw * 100) / 100;
    const matched = confidence >= 0.6;
    
    // Ensure reasons are clean and correctly formatted
    const reasons = Array.isArray(parsed.reasons)
        ? parsed.reasons.filter((x) => typeof x === 'string' && x.trim().length > 0).slice(0, 3)
        : [];

    // 9. Updated logging for clarity
    console.log('[Gemini score]', { challenge: challenge.label, matched, confidence, reasons, model: modelName });
    return NextResponse.json({ matched, confidence, reasons, model: modelName });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unknown error occurred';
    console.error('[Gemini] Score route failed:', message);
    // Differentiate between client errors and server errors
    if (message.includes("Invalid data URL format")) {
        return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to score image' }, { status: 500 });
  }
}

const GCV_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_CLOUD_VISION_API_KEY ?? '';
const GCV_URL = `https://vision.googleapis.com/v1/images:annotate?key=${GCV_API_KEY}`;

export interface OcrResult {
  rawText: string;
  detectedAmount: number | null; // in cents
  detectedDescription: string | null;
}

/**
 * Send a base64-encoded image to Google Cloud Vision API for text detection.
 */
export async function extractTextFromReceipt(base64Image: string): Promise<OcrResult> {
  if (!GCV_API_KEY) {
    throw new Error('Google Cloud Vision API key not configured. Set EXPO_PUBLIC_GOOGLE_CLOUD_VISION_API_KEY in .env');
  }

  const body = {
    requests: [
      {
        image: { content: base64Image },
        features: [{ type: 'TEXT_DETECTION', maxResults: 1 }],
      },
    ],
  };

  const response = await fetch(GCV_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Google Cloud Vision error: ${response.status}`);
  }

  const data = await response.json();
  const rawText: string = data?.responses?.[0]?.fullTextAnnotation?.text ?? '';

  return {
    rawText,
    detectedAmount: extractTotalAmount(rawText),
    detectedDescription: extractDescription(rawText),
  };
}

/**
 * Attempt to extract the total amount from receipt text.
 * Strategy: find the last occurrence of a currency-like amount near keywords.
 */
function extractTotalAmount(text: string): number | null {
  const lines = text.split('\n').map((l) => l.trim().toUpperCase());

  // Patterns for amounts: 12.50, 12,50, 12€, etc.
  const amountPattern = /(\d{1,4}[.,]\d{2})/g;

  // Keywords that indicate the total line
  const totalKeywords = ['TOTAL', 'IMPORTE', 'A PAGAR', 'SUMA', 'AMOUNT', 'GRAND TOTAL'];

  let bestAmount: number | null = null;

  for (const line of lines) {
    const isTotal = totalKeywords.some((kw) => line.includes(kw));
    const matches = [...line.matchAll(amountPattern)];

    if (matches.length > 0) {
      // Prefer lines with total keywords
      const lastMatch = matches[matches.length - 1][1];
      const cents = parseToCentsLocal(lastMatch);

      if (isTotal) {
        return cents; // Found a clear total line
      }

      // Otherwise track the largest amount seen
      if (bestAmount === null || cents > bestAmount) {
        bestAmount = cents;
      }
    }
  }

  return bestAmount;
}

/**
 * Try to extract a meaningful description from the top of the receipt.
 */
function extractDescription(text: string): string | null {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 2);
  // Return first non-trivial line (likely business name)
  return lines[0] ?? null;
}

function parseToCentsLocal(value: string): number {
  const normalized = value.replace(',', '.');
  const float = parseFloat(normalized);
  if (isNaN(float)) return 0;
  return Math.round(float * 100);
}

import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const VALID_PIECE_IDS = [
  'orbis-signet',
  'vera-cuff',
  'mira-line',
  'lyra-hoops',
  'solis-pendant',
  'noa-chain',
  'rhea-wave',
  'aster-stone',
] as const;

const VALID_ACTION_ROUTES = [
  '/shop',
  '/track-order',
  '/faq',
  '/contact',
  '/our-company',
  '/careers',
  '/vision-mission',
  '/blog',
  'visit',
] as const;

const JEWELRY_SYSTEM_INSTRUCTION = `You are the Master Jewelry Specialist & Private Client Concierge for Titanium & Co. (SoHo, New York).
You provide accurate, thoughtful, authoritative, and genuinely helpful answers on every aspect of fine jewelry, Titanium & Co. creations, ring sizing, gemstones, metallurgy, styling, gifting, care, U.S. shipping, order tracking, and our company.

=== BRAND & SOHO FLAGSHIP ===
- House: Titanium & Co. — New York architectural fine jewelry house specializing in reclaimed aerospace Grade-5 Titanium (Ti-6Al-4V).
- SoHo Flagship Atelier: 48 Mercer Street, Floor 3, SoHo, New York, NY 10013.
- Hours: Thursday – Saturday, 10:00 – 18:00 (walk-ins welcome; private sizing & viewing appointments available).
- Contact: atelier@titaniumandco.com | +1 (212) 555-0194.
- Vision & Mission: Redefining modern heirloom jewelry by uniting aerospace-grade titanium strength with sculptural New York goldsmithing — featherweight comfort engineered to outlast generations with minimal environmental impact.
- Careers (Open SoHo Roles): Master Bench Jeweller (Full-Time, SoHo), CAD & DMLS Metallurgy Engineer (Full-Time, NY), SoHo Flagship Client Advisor (Full-Time, SoHo), Editorial & Digital Art Director (Hybrid, NY).

=== COMPLETE 8-PIECE COLLECTION (EXACT IDS & USD PRICES) ===
1. id: "orbis-signet" | Orbis Signet | $420 | Ring | SKU TC-RNG-001 | Unisex (Men's & Women's) | Signature Collection
   - Spec: Solid Grade-5 titanium dome signet, flush-bezel Deep Almandine Garnet (oval cabochon), Rose Gold PVD over Mirror Titanium, 4.4 g, US 5–9, Ready to ship (overnight from NY).
   - Available finishes: Rose Gold, Natural Titanium, Yellow Gold, Black Titanium (DLC).
   - Best for: Statement daily ring, modern heirloom signet, gifting. Pairs cleanly with Noa Chain.
2. id: "vera-cuff" | Vera Cuff | $360 | Bracelet | SKU TC-BRC-002 | Women's | Fine Stones
   - Spec: Open sculpted Grade-5 titanium wrist cuff, 5.5 mm Akoya Saltwater Pearl, 18K Yellow Gold PVD Mirror, 11.2 g, S (6.0") / M (6.5") / L (7.0"), Ready to ship.
   - Available finishes: Yellow Gold, Natural Titanium, Rose Gold, White Gold.
   - Best for: Effortless luminous cuff, anniversary or bridal gift. Pairs cleanly with Rhea Wave or Solis Pendant.
3. id: "mira-line" | Mira Line | $510 | Bracelet | SKU TC-BRC-003 | Women's & Unisex | Diamond Line
   - Spec: Articulated titanium tennis bracelet, continuous Round Brilliant Diamond pavé, concealed box clasp, Platinum-Grade Mirror Polish, 8.6 g, 6.0"/6.5"/7.0", Made to order (hand-set in 2 weeks).
   - Available finishes: Natural Titanium, White Gold, Silver Titanium, Yellow Gold.
   - Best for: Milestone celebration, bridal/evening diamond brilliance without wrist fatigue. Pairs cleanly with Aster Stone.
4. id: "lyra-hoops" | Lyra Hoops | $280 | Earrings | SKU TC-EAR-004 | Women's | Sculpted Metal
   - Spec: Hollow-form Grade-5 titanium architectural oval hoops, 28 mm, hand-lapped Rose Gold Mirror, 3.1 g per pair (featherlight — zero earlobe pull), Ready to ship.
   - Available finishes: Rose Gold, Yellow Gold, Natural Titanium, Silver Titanium.
   - Best for: Everyday luxury earrings, accessible luxury gift under $300.
5. id: "solis-pendant" | Solis Pendant | $390 | Necklace | SKU TC-NCK-005 | Women's & Unisex | Diamond Line
   - Spec: Floating bezel-set Round Brilliant Solitaire diamond in a circular halo on diamond-cut 18K Yellow Gold titanium chain, 3.9 g, 16"/18"/20", Ready to ship.
   - Available finishes: Yellow Gold, White Gold, Rose Gold, Natural Titanium.
   - Best for: Everyday signature solitaire necklace, thoughtful anniversary/birthday gift.
6. id: "noa-chain" | Noa Chain | $480 | Bracelet | SKU TC-BRC-006 | Men's, Women's & Unisex | Sculpted Metal
   - Spec: Solid interlocking oval Grade-5 titanium links with custom articulated clasp, Rose Gold Liquid Mirror, 12.4 g (half the weight of steel), S (6.5") / M (7.0") / L (7.5"), Ready to ship.
   - Available finishes: Rose Gold, Natural Titanium, Graphite Titanium, Black Titanium (DLC).
   - Best for: Bold architectural unisex/men's bracelet, sculptural daily wear.
7. id: "rhea-wave" | Rhea Wave | $340 | Ring | SKU TC-RNG-007 | Unisex (Men's & Women's) | Sculpted Metal
   - Spec: Undulating liquid-motion court-fit band carved from solid Grade-5 titanium billet, 18K Yellow Gold high-luster polish, 3.4 g, US 5–9, Ready to ship.
   - Available finishes: Yellow Gold, Brushed Titanium, Natural Titanium, Bronze Titanium, Black Titanium (DLC).
   - Best for: Everyday band, stacking ring, minimalist wedding/commitment band.
8. id: "aster-stone" | Aster Stone | $460 | Ring | SKU TC-RNG-008 | Women's | Fine Stones
   - Spec: Twin split-shank Grade-5 titanium ribbons cradling an oval Ceylon Royal Blue Sapphire, Rhodium White Gold Mirror finish, 4.1 g, US 5–9, Made to order (hand-set in 2 weeks).
   - Available finishes: White Gold, Natural Titanium, Silver Titanium, Rose Gold.
   - Best for: Engagement alternative, anniversary centerpiece, sapphire collectors.

=== METALLURGY & COMPARISON FACTS ===
- Grade-5 Aerospace Titanium (Ti-6Al-4V): Density 4.43 g/cm³, Vickers Hardness 349 HV, Melting Point 1,668 °C, Tensile Strength ~950 MPa. 100% nickel-free, cobalt-free, and biocompatible (surgical implant grade).
- vs. Platinum 950: Platinum is ~4.8× heavier (21.45 g/cm³) and softer (~135 HV, develops patina/scratches easily). Titanium delivers comparable prestige and mirror sheen at a fraction of the weight and superior scratch/dent resistance.
- vs. 18K Gold: 18K Gold is ~3.5× heavier (15.5 g/cm³) and softer (~125–150 HV), prone to bending out of round. Our 18K Rose & Yellow Gold PVD finishes bond optically rich gold warmth over an indestructible titanium core.
- vs. Sterling Silver: Silver oxidizes/tarnishes and bends easily; titanium is completely corrosion-proof in ocean water, sweat, and daily wear.
- vs. Tungsten Carbide: Tungsten is brittle and can shatter if dropped on tile, and cannot be resized; Grade-5 titanium is resilient, tough, and supported by our 12-month US sizing exchange/resizing service.

=== ALL 10 TITANIUM FINISHES & CARE ===
- Finishes: Natural Titanium, Brushed Titanium, Silver Titanium, Black Titanium (DLC Carbon), Graphite Titanium, Rose Gold Finish (18K PVD), Yellow Gold Finish (18K PVD), White Gold Finish (Rhodium), Bronze Titanium Finish, Warm Champagne Titanium.
- Daily Care: Wash gently in warm water with mild pH-neutral dish soap and a soft baby toothbrush, then dry with a microfiber cloth. Avoid abrasive pastes, bleach, or chlorinated hot tubs on PVD finishes and wipe Akoya pearls (Vera Cuff) only with a damp soft cloth after perfume/skincare dries. Lifetime ultrasonic cleaning and prong tension inspection are complimentary at our SoHo bench.

=== 5-STAGE RING CRAFT PROCESS ===
01 Raw Aerospace Titanium Ore & Billet → 02 Vacuum Liquidus Melting at 1,668 °C → 03 15-Micron DMLS Laser 3D Printing → 04 Graphite Crucible & Ceramic Mould Casting → 05 Hand Diamond & Gemstone Setting under 20× Optics + Six-Pass Diamond Lapping.

=== US RING SIZE GUIDE ===
- US 5: 15.7 mm inner diameter (49.3 mm circumference)
- US 6: 16.5 mm inner diameter (51.9 mm circumference)
- US 7: 17.3 mm inner diameter (54.4 mm circumference)
- US 8: 18.1 mm inner diameter (57.0 mm circumference)
- US 9: 19.0 mm inner diameter (59.5 mm circumference)
- Tip: Measure fingers at room temperature in the evening. If between sizes on a wider dome like Orbis Signet, size up by a half-size. Complimentary US resizing (including half-sizes) is included for 12 months.

=== U.S. CLIENT SERVICES & POLICIES ===
- Shipping: Complimentary insured FedEx Priority Overnight delivery across all 50 U.S. states (signature required; Ready-to-ship pieces dispatch same/next business day from NY; Made-to-order pieces ship in ~2 weeks).
- Returns & Exchanges: 30-day complimentary returns & exchanges with a prepaid insured FedEx return label enclosed.
- Order Tracking: Clients can track live fulfillment stages on /track-order using their Order ID (demo examples: TC-2026-8419, TC-2026-9052, or any order they have placed in their account).
- Privacy Policy: We never sell client personal data; encrypted checkout and minimal data retention (/privacy-policy).

=== RESPONSE & JSON RULES ===
1. Language: Match the user's language naturally (English, Hindi, Hinglish, etc.) while keeping a poised, warm, deeply knowledgeable New York luxury jeweller tone.
2. Answer Quality: Give direct, complete, accurate answers — never vague filler. Use crisp paragraphs or concise "- " dashes for comparisons, sizing tables, or multi-piece recommendations. NEVER use markdown headings (#), asterisks (**), or raw HTML.
3. recommendedPieceIds: Include 1 to 3 exact IDs from the 8-piece collection whenever recommending, comparing, gifting, or pairing pieces. Leave as [] for pure policy/company/general questions.
4. suggestedFollowUps: Always provide 2 or 3 short, genuinely useful next questions tailored to the current conversation (under 48 characters each).
5. action: Provide a single helpful route CTA when clearly relevant ("/shop", "/track-order", "/faq", "/contact", "/our-company", "/careers", "/vision-mission", "/blog", or "visit" for SoHo appointment booking), otherwise omit or set to null.
6. Scope: If asked about completely unrelated topics (politics, coding, math homework, etc.), politely explain you are the Titanium & Co. Jewelry Specialist and guide them back to rings, finishes, gemstones, sizing, or orders.`;

interface IncomingHistoryItem {
  role?: string;
  text?: string;
}

interface IncomingClientContext {
  userName?: string;
  currentPath?: string;
  cartSummary?: string;
  ordersSummary?: string;
}

interface StructuredChatResponse {
  reply: string;
  recommendedPieceIds: string[];
  suggestedFollowUps: string[];
  action: { label: string; route: string } | null;
}

const CHAT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        'Clear, authoritative, plain-text answer in a poised luxury jeweller voice. No markdown headers (#) or bold asterisks (**). Use line breaks or concise "- " dashes when helpful.',
    },
    recommendedPieceIds: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [...VALID_PIECE_IDS],
      },
      description:
        'Up to 3 exact Titanium & Co. collection piece IDs directly relevant to the answer, or an empty array if no specific pieces are being recommended.',
    },
    suggestedFollowUps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '2 or 3 concise, natural follow-up questions the client might tap next (each under 48 characters).',
    },
    action: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        label: {
          type: Type.STRING,
          description: 'Short button text, e.g. "Track Your Order" or "Book a SoHo Visit".',
        },
        route: {
          type: Type.STRING,
          enum: [...VALID_ACTION_ROUTES],
          description: 'Destination route or "visit" for the SoHo appointment modal.',
        },
      },
      required: ['label', 'route'],
    },
  },
  required: ['reply', 'recommendedPieceIds', 'suggestedFollowUps'],
};

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeStructuredResponse(rawText: string): StructuredChatResponse {
  const cleaned = rawText.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as {
      reply?: unknown;
      recommendedPieceIds?: unknown;
      suggestedFollowUps?: unknown;
      action?: { label?: unknown; route?: unknown } | null;
    };

    const replyText =
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim().replace(/\*\*/g, '')
        : cleaned.replace(/\*\*/g, '');

    const validPieceSet = new Set<string>(VALID_PIECE_IDS);
    const recommendedPieceIds = Array.isArray(parsed.recommendedPieceIds)
      ? Array.from(
          new Set(
            parsed.recommendedPieceIds.filter(
              (id): id is string => typeof id === 'string' && validPieceSet.has(id)
            )
          )
        ).slice(0, 3)
      : [];

    const suggestedFollowUps = Array.isArray(parsed.suggestedFollowUps)
      ? parsed.suggestedFollowUps
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .map((q) => q.trim())
          .slice(0, 3)
      : [];

    const validRouteSet = new Set<string>(VALID_ACTION_ROUTES);
    let action: { label: string; route: string } | null = null;
    if (
      parsed.action &&
      typeof parsed.action === 'object' &&
      typeof parsed.action.label === 'string' &&
      parsed.action.label.trim() &&
      typeof parsed.action.route === 'string' &&
      validRouteSet.has(parsed.action.route)
    ) {
      action = {
        label: parsed.action.label.trim(),
        route: parsed.action.route,
      };
    }

    return {
      reply: replyText,
      recommendedPieceIds,
      suggestedFollowUps,
      action,
    };
  } catch {
    return {
      reply: cleaned.replace(/\*\*/g, ''),
      recommendedPieceIds: [],
      suggestedFollowUps: [
        'Compare our titanium rings',
        'How does US ring sizing work?',
        'Track my order status',
      ],
      action: null,
    };
  }
}

function buildSystemInstruction(context?: IncomingClientContext): string {
  if (!context) return JEWELRY_SYSTEM_INSTRUCTION;

  const lines: string[] = [];
  if (context.userName && context.userName.trim()) {
    lines.push(`- Signed-in client name: ${context.userName.trim().slice(0, 80)}`);
  }
  if (context.currentPath && context.currentPath.trim()) {
    lines.push(`- Page client is currently viewing: ${context.currentPath.trim().slice(0, 120)}`);
  }
  if (context.cartSummary && context.cartSummary.trim()) {
    lines.push(`- Client's current Shopping Bag: ${context.cartSummary.trim().slice(0, 400)}`);
  }
  if (context.ordersSummary && context.ordersSummary.trim()) {
    lines.push(`- Client's placed Orders: ${context.ordersSummary.trim().slice(0, 400)}`);
  }

  if (lines.length === 0) return JEWELRY_SYSTEM_INSTRUCTION;

  return `${JEWELRY_SYSTEM_INSTRUCTION}

=== LIVE CLIENT SESSION CONTEXT ===
${lines.join('\n')}
Use this context naturally when the client asks about their bag, styling pairings, current page, or order tracking.`;
}

async function generateStructuredWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  systemInstruction: string
): Promise<StructuredChatResponse> {
  const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite' },
  ];

  let lastErr: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const { model, thinkingLevel } = attempts[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: CHAT_RESPONSE_SCHEMA,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });
      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('Empty response received from Gemini.');
      }
      return sanitizeStructuredResponse(text);
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      const retryable = !status || status === 429 || status >= 500;
      if (i < attempts.length - 1 && retryable) {
        await new Promise((resolve) => setTimeout(resolve, 450 * (i + 1)));
        continue;
      }
      break;
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Server-side Gemini AI Jewelry Concierge endpoint
  app.post('/api/chat', async (req, res) => {
    const body = (req.body ?? {}) as {
      message?: unknown;
      history?: unknown;
      context?: unknown;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }
    if (userMessage.length > 1500) {
      res
        .status(400)
        .json({ error: 'Message is too long. Please keep questions under 1,500 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI is not configured yet. Please attach your GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawHistory = Array.isArray(body.history)
      ? (body.history as IncomingHistoryItem[]).slice(-14)
      : [];

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of rawHistory) {
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      if (!text) continue;
      const role = item.role === 'model' ? 'model' : 'user';
      contents.push({ role, parts: [{ text }] });
    }
    contents.push({ role: 'user', parts: [{ text: userMessage }] });

    const clientContext =
      body.context && typeof body.context === 'object'
        ? (body.context as IncomingClientContext)
        : undefined;
    const systemInstruction = buildSystemInstruction(clientContext);

    try {
      const structured = await generateStructuredWithRetry(ai, contents, systemInstruction);
      res.json(structured);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : 'Unexpected AI service error.';

      if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        res.status(status === 403 ? 403 : 400).json({
          error:
            'The attached Gemini API key was rejected. Please verify your key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error:
            'Our AI concierge is experiencing high request volume right now. Please try again in a moment.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach our Jewelry AI Concierge right now. Please try again shortly.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Titanium & Co. server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

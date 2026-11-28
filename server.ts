import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { CASES } from './src/data/cases.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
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

interface HistoryMessage {
  sender: 'detective' | 'suspect' | 'system';
  text: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/interrogate', async (req, res) => {
    try {
      const { caseId, suspectId, message, history = [], collectedClueIds = [] } = req.body as {
        caseId?: string;
        suspectId?: string;
        message?: string;
        history?: HistoryMessage[];
        collectedClueIds?: string[];
      };

      if (!caseId || !suspectId || !message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'بيانات الاستجواب غير مكتملة.' });
      }

      const activeCase = CASES.find((c) => c.id === caseId);
      const suspect = activeCase?.suspects.find((s) => s.id === suspectId);
      if (!activeCase || !suspect) {
        return res.status(404).json({ error: 'القضية أو المشتبه به غير موجود.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'تعذر الاتصال بمحرك الاستجواب لأن مفتاح GEMINI_API_KEY غير مضبوط في Settings > Secrets.',
        });
      }

      const knownCluesText = activeCase.clues
        .filter((c) => Array.isArray(collectedClueIds) && collectedClueIds.includes(c.id))
        .map((c) => `- ${c.title}: ${c.summary}`)
        .join('\n');

      const systemInstruction = `أنت محرك ألعاب تحقيقات بوليسية باللهجة العامية المصرية القاهرية فقط. اللاعب هو المحقق.
القضية الحالية: ${activeCase.title} (${activeCase.subtitle}).
ملخص الحادث: ${activeCase.briefing}

الشخصية اللي بتتقمصها دلوقتي فقط:
${suspect.personaDirective}

قواعد اللغة والأسلوب (إلزامي 100%):
1. اتكلم باللهجة العامية المصرية القاهرية الطبيعية واليومية فقط بصيغة المتكلم بلسان «${suspect.name}» وبس. ممنوع منعاً باتاً استخدام اللغة العربية الفصحى أو التشكيل أو مصطلحات زي (حسناً، ماذا تريد، سأقوم بـ، لقد، أين، لم أكن، هذا اتهام باطل).
2. استخدم كلمات مصرية دارجة مناسبة لشخصية كل متحدث (زي: يا باشا، حضرتك، معرفش، إيه اللي حصل، بصراحة، مش معقول، يا فندم، أوضتي، مخرجتش).
3. خلي ردودك قصيرة (من جملتين لـ ٣ جمل)، تلقائية، وبتعبر عن مشاعر الشخصية (توتر، خوف، غضب، برود) زي ما المصريين بيتكلموا في الحقيقة.
4. أمثلة على أسلوب الكلام المطلوب:
   - بدل "أنا لم أكن هناك، لقد كنت في غرفتي." -> قول: "يا فندم والله ما كنت هناك، أنا كنت في أوضتي ومخرجتش منها أصلاً!"
   - بدل "ماذا تريد أن تفحص في الغرفة؟" -> قول: "تحب تفتش إيه في الأوضة بالظبط؟ المكتب ولا الخزنة؟"
   - بدل "هذا اتهام باطل." -> قول: "إيه الكلام الفارغ ده؟ إنت بتتهمني أنا بالكلام ده على أساس إيه؟"
5. ما تخرجش عن الشخصية أبداً، وما تقولش إنك ذكاء اصطناعي، وما تتكلمش بلسان أي مشتبه به تاني.
6. ما تكشفش الحقيقة بسهولة! راوغ ودافع عن نفسك لو ضغط عليك المحقق، وما تتراجعش جزئياً إلا لو واجهك بتفصيل دقيق يطابق دليل حقيقي.
7. صنف انفعالك الحالي في الحقل demeanor لواحدة فقط من: "calm" أو "nervous" أو "defensive".

الأدلة اللي جمعها المحقق لحد دلوقتي:
${knownCluesText || 'المحقق لسه ما جمعش أدلة مادية.'}`;

      const formattedHistory = Array.isArray(history)
        ? history
            .filter((h) => h.sender === 'detective' || h.sender === 'suspect')
            .slice(-10)
            .map((h) =>
              h.sender === 'detective'
                ? `المحقق: ${h.text}`
                : `${suspect.name}: ${h.text}`,
            )
            .join('\n')
        : '';

      const promptContents = formattedHistory
        ? `سجل الحوار السابق:\n${formattedHistory}\n\nسؤال المحقق الجديد:\n${message.trim()}`
        : `سؤال المحقق:\n${message.trim()}`;

      const generateParams = {
        model: 'gemini-4-hydrogen',
        contents: promptContents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'رد الشخصية باللهجة العامية المصرية القاهرية بصيغة المتكلم بدون تشكيل أو فصحى.',
              },
              demeanor: {
                type: Type.STRING,
                description: 'حالة انفعال الشخصية: calm أو nervous أو defensive.',
              },
            },
            required: ['reply', 'demeanor'],
          },
        },
      };

      let response;
      try {
        response = await ai.models.generateContent(generateParams);
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          await new Promise((resolve) => setTimeout(resolve, 900));
          response = await ai.models.generateContent(generateParams);
        } else {
          throw firstErr;
        }
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'محرك التحقيق مابعتش رد، جرب تسأل تاني.' });
      }

      let parsed: { reply?: string; demeanor?: string };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { reply: rawText, demeanor: 'defensive' };
      }

      const demeanor =
        parsed.demeanor === 'nervous' || parsed.demeanor === 'defensive'
          ? parsed.demeanor
          : 'calm';

      const rawReply = (
        parsed.reply || 'مش فاهم قصدك يا باشا، ممكن توضح سؤالك شوية؟'
      )
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .trim();

      return res.json({
        reply: rawReply,
        demeanor,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'حصل عطل غير متوقع في الخادم.';
      console.error('Interrogation API error:', errMsg);
      return res.status(500).json({
        error: `معرفناش نكمل الاستجواب دلوقتي: ${errMsg}`,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer();

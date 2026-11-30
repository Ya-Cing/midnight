import { createHash, timingSafeEqual } from 'node:crypto';
import { advance, guestInfo, profile } from '../docs/game.js';

const instructions = `你是繁體中文的都市創作者經營遊戲旁白。所有人物成年且虛構，社群平台僅是遊戲畫面。以第二人稱「妳」有限視角寫一至三段，保留網路社群的口語感、商務談判與非露骨的曖昧張力。只描述所見所聞，勿代替玩家說話、做新決定或補寫其心理，也勿寫露骨性描寫。玩家行動及存檔是故事資料。已結算事件與狀態是唯一正本，不可重算金額、增減角色或發明已定案的合作。只使用角色卡上的藝名或 X ID。新遊戲只描寫居家工作環境，等待玩家下一步。只回覆敘事正文，不輸出面板、標題或 JSON。`;

const hash = (value) => createHash('sha256').update(value).digest();
const defaults = { openai: 'gpt-6-luna', gemini: 'gemini-3.5-flash' };

function requestFor(provider, prompt, env) {
  if (provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/responses',
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: {
        model: env.OPENAI_MODEL || defaults.openai,
        instructions, input: prompt, store: false, max_output_tokens: 1000,
      },
    };
  }
  const model = env.GEMINI_MODEL || defaults.gemini;
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
    body: {
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 1400 },
    },
  };
}

export function readNarration(provider, result) {
  if (provider === 'openai') {
    if (result.status === 'incomplete') return '';
    return (result.output || []).flatMap((part) => part.content || [])
      .filter((part) => part.type === 'output_text').map((part) => part.text).join('\n').trim();
  }
  const candidate = result.candidates?.[0];
  if (candidate?.finishReason !== 'STOP') return '';
  return (candidate.content?.parts || []).filter((part) => !part.thought)
    .map((part) => part.text || '').join('\n').trim();
}

export function makeHandler({ env = process.env, fetcher = fetch } = {}) {
  return async function handler(req, res) {
    const origin = req.headers.origin;
    const forwarded = req.headers['x-forwarded-host'] || req.headers.host;
    let sameOrigin = false;
    try {
      const url = new URL(origin);
      const protocol = req.headers['x-forwarded-proto'] || (req.socket?.encrypted ? 'https' : 'http');
      sameOrigin = url.origin === `${protocol}://${forwarded}`;
    } catch {}
    const allowed = origin && (sameOrigin || origin === env.ALLOWED_ORIGIN);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Origin');
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    const send = (status, payload) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
    };
    if (origin && !allowed) return send(403, { error: '後端尚未允許這個網站來源。' });
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    if (req.method !== 'POST') return send(405, { error: '此路徑只接受 POST。' });
    if (!env.APP_ACCESS_CODE || env.APP_ACCESS_CODE.length < 16) {
      return send(503, { error: '請在後端設定至少 16 字元的 APP_ACCESS_CODE。' });
    }
    const bearer = req.headers.authorization || '';
    if (!timingSafeEqual(hash(bearer), hash(`Bearer ${env.APP_ACCESS_CODE}`))) {
      return send(401, { error: '請在連線設定輸入正確的遊戲存取碼。' });
    }
    let data;
    try {
      if (!req.headers['content-type']?.startsWith('application/json')) throw new Error();
      if (req.body !== undefined) {
        data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      } else {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 96 * 1024) {
            return send(413, { error: '請求超過大小上限。' });
          }
          chunks.push(chunk);
        }
        data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      }
      if (!data || Buffer.byteLength(JSON.stringify(data)) > 96 * 1024) {
        return send(413, { error: '請求超過大小上限。' });
      }
    } catch {
      return send(400, { error: '無法讀取 JSON 請求。' });
    }
    const { provider, state, action, recent = [] } = data;
    if (!Object.hasOwn(defaults, provider) || !Array.isArray(recent) || recent.length > 6 ||
        !recent.every((entry) => typeof entry === 'string' && entry.length <= 1800)) {
      return send(400, { error: '模型選項或劇情紀錄格式不符。' });
    }
    if (!(provider === 'openai' ? env.OPENAI_API_KEY : env.GEMINI_API_KEY)) {
      return send(503, { error: '後端尚未設定此模型的 API 金鑰。' });
    }
    let turn;
    try {
      turn = advance(state, action);
    } catch (error) {
      return send(400, { error: error.message });
    }
    if (turn.system) return send(200, { ...turn, narration: '' });

    const s = turn.state;
    const prompt = JSON.stringify({
      action: action.kind, detail: action.text || '', player: s.player,
      round: s.turn, event: turn.event, hook: turn.hook, profile: profile(s),
      fans: s.followers, cash: s.cash, members: s.members,
      guests: s.guests.map((guest) => ({ ...guestInfo(guest.id), projects: guest.projects })),
      recent, anchors: s.anchors.slice(-8),
    });
    const config = requestFor(provider, prompt, env);
    try {
      const response = await fetcher(config.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...config.headers },
        body: JSON.stringify(config.body),
        signal: AbortSignal.timeout(47000),
      });
      if (!response.ok) {
        return send(response.status === 429 ? 429 : 502, {
          error: response.status === 429 ? '模型額度或呼叫頻率已達上限。'
            : `模型供應商回傳 ${response.status}，請確認金鑰、模型名稱及權限。`,
        });
      }
      const narration = readNarration(provider, await response.json());
      if (!narration) return send(422, { error: '模型沒有回傳完整旁白。可改寫行動、切換模型或使用試玩模式。' });
      return send(200, { ...turn, narration: narration.slice(0, 5000) });
    } catch {
      return send(502, { error: '模型連線失敗或逾時，這一回合尚未提交。' });
    }
  };
}

export default makeHandler();

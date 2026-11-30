
"use strict";
const regions = {
  中國: ['微信', '上海', '外灘攝影棚'], 台灣: ['LINE', '台北', '信義區攝影棚'],
  日本: ['LINE', '東京', '六本木攝影棚'], 韓國: ['KakaoTalk', '首爾', '江南區攝影棚'],
};
const actions = {
  story: '自由行動', teaser: '發 X 預告', group: '到水群發花絮', release: '更新檔案庫',
  collab: '確認合作', rest: '休整', accept: '完成委託', decline: '婉拒委託',
};
const socials = { x: 'X 動態', group: '公共水群', paid: '付費檔案庫', dm: '合作私信' };
const pools = {
  surname: ['沈','陸','周','宋','顧','江','傅','林','趙','梁','許','葉','陳','姚','楊','卓','黎','徐','方','程','賀','季','白','羅','鄭','邵','余','唐'],
  given: ['澈','予舟','行遠','知白','謙','北辰','子衡','敘','向晚','和光','景行','時安','昱','望舒','則川','南序','以直','硯','言川','隱','柏然','幸也','拓海','京一','允宰','炫宇','理人','千尋','晏之','星野'],
  handle: ['frame','silver','still','grain','offset','after','chrome','drift','slow','blur','echo','close','noir','moss','orbit','lit','luma','axis','deep','hush','rain','split','mood','flux','tone'],
  craft: ['不露臉的成人氛圍預告','成人聲音企劃','匿名成人訂閱連載','成人雙人氛圍企劃','匿名情境寫真','成人付費群短片','成人帳號的聲線反差','成人限定幕後花絮','不露臉的成人合拍','成人會員語音連載','遮臉角色扮演預告','成人創作者聯名企劃','成人付費版前導短片'],
  temperament: ['慢熱，說話簡短','擅長活絡氣氛，但很在意行程','語氣溫和，談合約直接','習慣追問細節','反應很快，但習慣留有退路','工作話題直白，私下話不多','幽默帶刺，答應的事情一定做到','耐心聽完，才說出自己的想法','善於寒暄，遇到分歧會先停一下'],
  motive: ['想找能長期合拍的成人創作者','想把公開預告和會員正片分開經營','想試一套雙方都不露臉的合作','希望找風格相近的同業交換拍攝方法','想在談合作前確認雙方的匿名界線','想試不同的付費連載節奏','剛離開原本的成人創作搭檔','想先交換各自已公開的內容，再談聯名','想找願意共同確認剪輯與上架範圍的人'],
  account: ['成人小帳低頻更新','匿名成人帳改版中','付費連載剛起步','有固定的成人訂閱讀者','近期重新更新成人檔案庫','公開預告帶來一批新訂閱','剛結束成人聯名連載','暫停合拍後回到成人創作圈','常在成人水群回覆，主頁更新慢'],
  opening: [
    ['全新帳號', 0, 0, 180, 360, '新主頁還沒填滿，開場可以先試試熟悉的題材。'],
    ['匿名帳號轉型', 3, 35, 140, 450, '有幾位舊觀眾轉了過來，等著看新帳號的第一支成人預告。'],
    ['停更後復出', 8, 65, 100, 330, '一則舊私信靜靜停在通知底下，妳還沒決定要怎麼重新出發。'],
    ['新帳試水溫', 0, 14, 210, 460, '妳把舊作品整理成一張封面，還差第一則正式預告。'],
  ],
};
// Reinterpret previous presets as a visual style on an adult account, without changing saved history.
function creatorCraft(craft) {
  return pools.craft.includes(craft) ? craft : '成人帳號｜'+craft+'風格';
}

const one = (items, random) => items[Math.floor(random() * items.length)];
const num = (min, max, random) => min + Math.floor(random() * (max - min + 1));
const safeId = /^[a-z0-9_]{2,24}$/i;
const textOK = (x, max) => typeof x === 'string' && x.length <= max;
const validMode = (value) => textOK(value, 120) && Boolean(value.trim());
const recordOK = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const nat = (x, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= min && x <= max;
function ensure(ok, message) { if (!ok) throw new Error(message); }
function uid() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join(''); }

function generateGuest(s, random) {
  const existing = [...s.guests, ...s.blocked];
  const names = new Set(existing.map((g) => g.name));
  const handles = new Set([s.player.id.toLowerCase(), ...existing.map((g) => g.id)]);
  let name = one(pools.surname, random) + one(pools.given, random);
  while (names.has(name)) {
    const alternatives = pools.given.map((given) => name[0] + given).filter((item) => !names.has(item));
    if (alternatives.length) name = one(alternatives, random);
    else {
      const available = pools.surname.flatMap((surname) => pools.given.map((given) => surname + given)).filter((item) => !names.has(item));
      if (!available.length) return null;
      name = one(available, random);
    }
  }
  const stem = one(pools.handle, random) + one(pools.handle, random);
  let id = stem + num(10, 999, random);
  for (let suffix = 2; handles.has(id); suffix++) id = stem + '_' + suffix;
  const unusedCrafts = pools.craft.filter((v) => !s.guests.some((guest) => guest.craft === v));
  const unusedTempr = pools.temperament.filter((v) => !s.guests.some((guest) => guest.temperament === v));
  return {
    id, name, craft: one(unusedCrafts, random), temperament: one(unusedTempr, random),
    motive: one(pools.motive, random), account: one(pools.account, random),
    followers: one([num(70, 900, random), num(900, 8000, random), num(8000, 26000, random)], random),
    projects: 0,
  };
}

function statusOf(s) {
  const rank = ['新帳起步','底層透明','略有起色','萬粉新人','圈內熟面孔','圈內頂流'];
  return {
    popularity: rank[[1, 100, 10000, 50000, 200000].filter((v) => s.followers >= v).length],
    risk: ['綠燈','綠燈','黃燈','黃燈','紅燈','紅燈'][s.risk],
    price: s.followers >= 50000 ? 248 : s.followers >= 1000 ? 98 : 38,
  };
}

function studioNotices(state) {
  const seen = new Set();
  return state.notices.slice().reverse().filter((notice) => {
    if (seen.has(notice.channel) ||
        (notice.channel === 'group' && notice.from.toLowerCase() === state.player.id.toLowerCase()) ||
        (notice.channel === 'dm' && state.blocked.some(({id}) => id === notice.from))) return false;
    seen.add(notice.channel);
    return true;
  });
}

function startWorld(player, random = Math.random) {
  ensure(recordOK(player) && safeId.test(player.id || '') && textOK(player.name, 30) && player.name.trim() &&
    Object.hasOwn(regions, player.region) && textOK(player.style, 60) && textOK(player.bio, 300) &&
    validMode(player.mode), '請填好角色卡。X ID 限 2～24 個英數字或底線。');
  const [opening, minFans, maxFans, minCash, maxCash, detail] = one(pools.opening, random);
  const s = {
    player: { id: player.id, name: player.name.trim(), region: player.region, style: player.style.trim(),
      bio: player.bio.trim(), mode: player.mode.trim() },
    opening, cash: num(minCash, maxCash, random), followers: num(minFans, maxFans, random),
    members: 0, turn: 0, risk: 0, pending: 0, stage: 0, theme: '', repeated: 0, lastPaid: 0,
    offered: 0, resolved: 0, brokenIce: false, guests: [], blocked: [], rewards: [],
    notices: [], memory: '', pins: '',
  };
  const event = `${regions[player.region][1]}入夜。${detail} 手上有 ${s.cash} USDT，帳號目前有 ${s.followers} 位追蹤者。`;
  return { state: s, row: { turn: 0, action: '開場', event, hook: '先在 X 或圈內水群分享妳的成人帳號預告。', narration: `入夜後，${regions[player.region][1]}的窗玻璃映著手機的亮光。

@${s.player.id} 的編輯框還空著。成人圈的水群偶爾跳出一兩句新訊息，妳的通知欄依然安靜。`, notices: [] } };
}

function dialogueLine(id,name,text) {
  return {id,name,text};
}

function demoReply(guest,detail,turn,random,privateChat) {
  const matchers = [
    [/不露臉|不露脸|不拍正面|不拍臉|匿名|遮臉/, '好，照妳的界線。公開預告和付費版都避開正臉。分鏡要改的話，先發給妳看。'],
    [/檔案庫|付費群|訂閱|門檻|會員/, '我平常只在 X 放一小段預告，完整版留給會員。妳想先看我公開的那版，還是先聊彼此能接受的上架範圍？'],
    [/授權|素材|公開|界線|同意|保密/, '我們先把使用範圍寫清楚。哪一版能上 X，哪一版能進付費群？妳也可以直接說哪些內容不能上架。'],
    [/不想|拒絕|不舒服|不方便|暫停/, '我知道了，先照妳的節奏。妳想換個提案，還是改天聊？'],
    [/預算|多少|費用|價錢|分成|報價/, '我可以先列設備、場地和剪輯的費用。妳希望各自負擔成本，還是先訂分潤比例？'],
    [/何時|幾點|時間|週末|明天|地點|攝影棚/, '我先確認我的檔期。妳偏好白天的自然光，還是晚上安靜一點的棚？'],
    [/喜歡|想法|風格|為什麼|怎麼看/, `我做${creatorCraft(guest.craft)}時，會先想觀眾最晚會在哪個畫面停住。妳自己最想留住哪個畫面？`],
    [/你好|嗨|在嗎|晚安/, `在，剛忙完${creatorCraft(guest.craft)}的事。妳是來問上次的企劃，還是想聊別的？`],
  ];
  const specific = matchers.find(([pattern]) => pattern.test(detail));
  if (specific) return specific[1];
  const options = [
    `我先記下來。換成${creatorCraft(guest.craft)}的方式，妳最想保留什麼？`,
    '讓我想一下。這件事妳想先聽我的想法，還是要我拿一個可以試行的提案？',
    '我有點好奇，妳最在意的是最後成品，還是過程裡彼此怎麼配合？',
    privateChat ? '訊息收到。我可以多問一句嗎？妳希望我怎麼接這件事？' : '我聽到了。妳先把想說的講完，我再接著說我的想法。',
  ];
  if (guest.temperament.includes('簡短')) return one(['可以聊。妳想先定哪一點？',options[turn % options.length]],random);
  return options[(turn + num(0,2,random)) % options.length];
}

const waterGroupVoices = [
  ['reel','深夜看片','畫面與風格'],
  ['grid','棚拍備忘','場地與預算'],
  ['loop','回音備份','授權與剪輯'],
];

function groupAccounts(player) {
  let seed = 0;
  for (const c of player.id.toLowerCase()+'|'+player.region) seed = (Math.imul(seed,31)+c.codePointAt(0)) >>> 0;
  return waterGroupVoices.map(([prefix,name,focus],i) => {
    const base = 'tg_'+prefix+'_'+((seed+i*31)%46656).toString(36).padStart(3,'0');
    return {id: player.id.toLowerCase() === base ? base+'_g' : base,name,focus};
  });
}

function groupExchange(player,detail,target,turn,replyText = '') {
  const accounts = groupAccounts(player);
  const explicit = (target || detail.match(/^@([a-z0-9_]{2,24})(?=\s|$)/i)?.[1] || '').toLowerCase();
  const chosen = accounts.findIndex(({id}) => id === explicit);
  const index = chosen >= 0 ? chosen : ((turn-1)%accounts.length);
  const [lead, second, third] = [0,1,2].map((offset) => accounts[(index+offset)%accounts.length]);
  const topics = [
    [/預算|酬勞|分成|費用|報價/, '先把器材、場地、剪輯分開報價，比較容易看出誰負擔哪一塊。', '也記得問退訂條款。場地有人改期時最容易漏這筆。', '妳心裡有單支的預算上限嗎？'],
    [/授權|界線|同意|公開|外流/, '用途、平台和公開時間可以各寫一行，兩邊都確認再拍。', '過期後能不能重剪也要問。很多人只談第一次上架。', '妳預計把完整版本放在哪裡？'],
    [/夜景|底片|光線|風格|花絮|預告|拍攝/, '我想看同一段在 X 預告和付費版會怎麼拆。妳這帳應該是走匿名方向吧？', '匿名的話，公開那版先把鏡子跟背景清乾淨，別把現實身分拍進去。', '妳有開檔案庫嗎？還是打算先讓大家在 X 認識這個帳號？'],
    [/場地|時間|檔期|週末|攝影棚/, '場地先問最晚能待到幾點，夜拍常卡在收棚。', '可以先留一個候補，免得所有人都空出檔期後又得重排。', '妳偏好棚拍，還是想找能自然收音的外景？'],
    [/新人|你好|晚安|嗨|大家好/, '歡迎，這個時段還蠻多人在看訊息。妳的成人帳號現在走哪種風格？', '可以丟花絮或單純聊天。我們通常都先從一個小問題聊起。', '妳想找人交流，還是先看看大家都在做什麼？'],
  ];
  const general = [
    ['這題我會先從小規模試拍下手。妳最想先試的是哪一段？','同意，試一段就知道大家對成品的想像差多少。','如果有兩個方向，妳比較想先做哪個？'],
    ['我想先聽妳想把成品給誰看，受眾一變，拍法差很多。','對。給同業看的花絮和公開預告，我會拆成兩版。','妳希望大家先看見作品，還是先認識帳號？'],
    ['我剛往上翻，這題可以從合作習慣聊起。妳偏好先定規則還是先試一次？','我會先互換範例。聊得再順，也要看剪輯語氣合不合。','妳手上已經有能當參考的作品了嗎？'],
  ];
  const topic = topics.find(([pattern]) => pattern.test(detail))
    || topics.find(([pattern]) => pattern.test(replyText));
  const [a,b,c] = topic ? topic.slice(1) : general[(turn-1)%general.length];
  return [
    {channel:'group',from:player.id,message:detail,turn,...(chosen < 0 ? {} : {replyTo:lead.id})},
    {channel:'group',from:lead.id,message:a,turn,replyTo:player.id},
    {channel:'group',from:second.id,message:b,turn,replyTo:lead.id},
    {channel:'group',from:third.id,message:c,turn,replyTo:player.id},
  ];
}

function storyAction(input) {
  if (input.kind !== 'story') return input;
  const text = input.detail.trim();
  const match = text.match(/^(?:我(?:就|先|剛才|剛剛|直接|現在|終於|又)?[，、： ]*)?(?:在\s*(?:X\b|推特|公開群|公共水群|水群|Telegram|TG)\s*)?(?:把(?:(?!想要|打算|準備|考慮|不打算|不要|沒發|不發).){1,300}?)?(?:發了|發出|發到|發去|發佈|發布|上傳|貼了|貼到|貼上|丟到|丟進|放到|分享了|分享)/i);
  if (!match) return input;
  const platforms = text.match(/(?:公開群|公共水群|水群|群組|群裡|Telegram|TG|推特|\bX\b)/gi) || [];
  const distinct = new Set(platforms.map((source) => /^(x|推特)$/i.test(source) ? 'teaser' : 'group'));
  return distinct.size === 1 ? {...input,kind:[...distinct][0]} : input;
}

function publicWork(kind, detail, s) {
  if (!['teaser','group'].includes(kind)) return null;
  return {
    channel: kind === 'teaser' ? 'x' : 'group',
    detail: detail || s.theme || s.player.style || '一段成人帳號的氛圍預告',
    turn: s.turn,
  };
}

function firstMessage(work, random) {
  const where = work.channel === 'x' ? 'X 上成人帳的時間線' : '成人圈水群';
  const subject = work.detail
    .replace(/^我(?:在\s*(?:X\b|推特|公開群|公共水群|水群|Telegram|TG)\s*)?(?:發了|發出|發佈了?|發布了?|上傳了?|貼了|分享了?)\s*/i,'')
    .replace(/^我把(.+?)(?:丟進|丟到|發到|貼到|放到).+$/,'$1')
    .replace(/(?:發到|貼到|到|進)(?:公開群|公共水群|水群|群裡|群組|Telegram|TG|推特|\bX\b)[。！!]?$/i,'')
    .replace(/[。！!]$/,'').trim() || '那則貼文';
  const excerpt = subject.length > 78 ? subject.slice(0,78)+'…' : subject;
  const question = [
    [/不露臉|不露脸|匿名|遮臉/, '妳這個帳一直走不露臉嗎？我這邊也習慣先確認匿名界線。'],
    [/付費|訂閱|檔案庫/, '妳的預告和會員版有分開做嗎？我自己也在做成人訂閱。'],
    [/聲音|收音|音樂|呼吸/, '聲音是現場收的嗎？我在成人帳看預告時會特別留意這個。'],
    [/燈|光|背影|夜景|鏡頭/, '那個光線是妳自己打的？'],
    [/修圖|剪輯|後製|後期/, '這版的後製是妳自己做的嗎？'],
    [/構圖|照片|分鏡|底片/, '構圖是妳自己安排的嗎？'],
  ].find(([pattern]) => pattern.test(work.detail))?.[1] || one([
    '妳自己做的嗎？我想問一下拍攝的做法。',
    '這段是按照原本的分鏡拍的，還是現場改的？',
  ],random);
  return `剛在${where}刷到妳的貼文，${excerpt}那則。我也在做成人內容，就想來問一句。

${question}`;
}

function nextTurn(previous, input, random = Math.random) {
  ensure((Object.hasOwn(actions, input.kind) || ['talk','group-talk'].includes(input.kind)) && textOK(input.detail, 1000), '行動資料有誤。');
  input = storyAction(input);
  const detail = input.detail.trim();
  ensure(!['story','talk','group-talk'].includes(input.kind) || detail, '請先輸入你想說的話或行動。');
  const s = structuredClone(previous);
  s.turn++;
  const publication = publicWork(input.kind,detail,s);
  let event, hook = '';
  const notices = [];
  let dialogue = [];
  let contact = '';
  function announce(channel, message, from = '') {
    notices.push({ channel, message, from, turn: s.turn });
  }
  function invite(amount) {
    for (let i = 0; i < amount && s.guests.length < 5; i++) {
      const guest = generateGuest(s, random);
      if (!guest) break;
      guest.saw = {...publication,detail:publication.detail.slice(0,1000)};
      s.guests.push(guest);
      const line = firstMessage(guest.saw,random);
      announce('dm', line, guest.id);
      hook ||= `@${guest.id} 發來了合作邀約。`;
    }
  }
  switch (input.kind) {
    case 'talk': {
      const guest = s.guests.find((g) => g.id === input.target);
      ensure(guest, '這個聯絡人目前無法接收私信。');
      contact = guest.id;
      dialogue = [dialogueLine('player',s.player.name,detail),
        dialogueLine(guest.id,guest.name,demoReply(guest,detail,s.turn,random,true))];
      event = `與 ${guest.name} 的私信`;
      hook = '妳可以繼續回覆，或回首頁推進其他行動。';
      break;
    }
    case 'teaser': {
      const theme = (detail || s.player.style || '不露臉的成人氛圍預告').slice(0, 60);
      s.repeated = s.theme === theme ? s.repeated + 1 : 1;
      s.theme = theme;
      const reach = Math.min(85 + Math.floor(s.followers * 0.05), 7000);
      const gained = Math.max(1, Math.round(reach * num(72, 125, random) / 100 * (s.risk >= 4 ? 0.16 : 1) / s.repeated));
      s.followers += gained;
      s.pending = Math.min(50, Math.ceil(gained * num(3, 7, random) / 100));
      s.stage = 1;
      event = `「${theme}」預告上線，新增加 ${gained} 位追蹤者。`;
      announce('x', event);
      break;
    }
    case 'group-talk':
      event = '在公共水群發出一則訊息，群友接著聊了起來。';
      notices.push(...groupExchange(s.player,detail,input.target,s.turn,input.replyText));
      hook = '可以回覆任一個帳號，把話題繼續聊下去。';
      break;
    case 'group':
      event = s.stage ? '水群開始討論花絮，有人來問檔案庫的入群方式。' : '花絮引起幾句回覆。發過 X 預告後回來，還有機會接住這波流量。';
      if (s.stage) s.stage = 2;
      notices.push(...groupExchange(s.player,detail || `分享一段「${s.theme || s.player.style || '籌備中的成人氛圍企劃'}」拍攝花絮。`,'',s.turn));
      break;
    case 'release': {
      const added = s.stage === 2 ? s.pending : 0;
      const net = added * statusOf(s).price;
      s.cash += net;
      s.members += added;
      s.pending = 0;
      s.stage = 0;
      s.lastPaid = s.turn;
      s.risk = Math.max(0, s.risk - 1);
      event = `檔案庫更新。新增 ${added} 名會員，入帳 ${net} USDT。`;
      announce('paid', event);
      if (added && s.offered === s.resolved) s.offered = s.turn;
      break;
    }
    case 'collab': {
      const guest = s.guests.find((row) => row.id === input.target);
      ensure(guest, '請選擇合作對象。');
      ensure(s.cash >= 80, '這次場地與設備需要 80 USDT。');
      guest.projects++;
      s.cash -= 80;
      event = `妳和 ${guest.name} 確認分鏡與授權，完成一次${creatorCraft(guest.craft)}合作。支出 80 USDT。`;
      announce('dm', '今天的備份留好了。公開預告和會員版我都會先發給妳確認。', guest.id);
      break;
    }
    case 'rest':
      s.risk = Math.max(0, s.risk - 2);
      event = '妳花了一個回合整理素材與行程。';
      break;
    case 'accept':
      ensure(s.offered > s.resolved && s.lastPaid > s.offered, '收到委託後，請先更新付費檔案庫交件。');
      s.resolved = s.offered;
      s.rewards.push(regions[s.player.region][2] + '使用權');
      event = `委託完成。妳獲得${s.rewards.at(-1)}。`;
      announce('paid', event);
      break;
    case 'decline':
      ensure(s.offered > s.resolved, '目前沒有待處理的委託。');
      s.resolved = s.offered;
      event = '妳婉拒了這次委託。';
      break;
    default: {
      event = '自由互動';
      const guest = s.guests.find((g) => detail.toLowerCase().includes('@'+g.id.toLowerCase()) || detail.includes(g.name))
        || (s.guests.length === 1 && /對方|對他說|問他/.test(detail) ? s.guests[0] : undefined);
      if (guest) dialogue = [dialogueLine(guest.id,guest.name,demoReply(guest,detail,s.turn,random,false))];
      break;
    }
  }
  if (['teaser','group'].includes(input.kind)) {
    if (!s.brokenIce) { invite(1); s.brokenIce = s.guests.length > 0; }
    else if (s.guests.length < 5 && (s.turn % 3 === 0 || s.blocked.length)) invite(1);
  }
  if (s.members && s.turn - s.lastPaid > 4 && !['rest','decline'].includes(input.kind)) s.risk = Math.min(5, s.risk + 1);
  if (s.turn % 6 === 0 && s.cash >= 30 && input.kind !== 'decline') {
    s.cash -= 30;
    event += ' 本回合另付 30 USDT 維護費。';
  }
  hook ||= s.offered > s.resolved ? '付費檔案庫有一份新委託。'
    : s.stage === 1 ? '帶著預告去水群聊聊這個企劃。'
    : s.stage === 2 ? '檔案庫更新就能結算這波流量。'
    : s.risk >= 4 ? 'X 曝光受限。妳可以休整，或更新檔案庫。'
    : '下一則貼文要延續這次的風格，還是換個題材？';
  const openingDM = publication && notices.find((notice) => notice.channel === 'dm');
  const narration = openingDM
    ? (publication.channel === 'group'
        ? '群裡的訊息又往上跳了幾行。妳的手機隔了一會兒才震動，這次亮起的是私信。'
        : '預告出現在時間線上。過了一會兒，手機亮起，一個陌生的帳號傳來私信。')
    : '';
  s.notices = [...s.notices, ...notices].slice(-32);
  return { state: s, row: { turn: s.turn, action: input.kind === 'talk' ? '私信' : input.kind === 'group-talk' ? '水群聊天' : actions[input.kind], event, hook, narration, notices, input: detail, contact, dialogue } };
}

function blockGuest(previous, id) {
  const s = structuredClone(previous);
  const guest = s.guests.find((g) => g.id === id);
  ensure(guest, '合作名單沒有這個帳號。');
  s.guests = s.guests.filter((g) => g.id !== id);
  s.blocked.push({ id, name: guest.name });
  s.notices = s.notices.filter((g) => g.from !== id);
  return s;
}

const VERSION = 2;
const appPath = typeof location === 'object' ? location.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') : '';
const namespace = 'midnight-phone-v2:' + (appPath || '/');
const profilesKey = namespace + ':settings';
const keyName = (provider) => namespace + ':key:' + provider;
const allProviders = ['demo','gemini','openai'];
const models = { gemini: 'gemini-3.5-flash', openai: 'gpt-6-luna' };
const defaults = { provider: 'demo', gemini: models.gemini, openai: models.openai, context: 'compact' };

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(profilesKey) || '{}');
    return {
      provider: allProviders.includes(p.provider) ? p.provider : 'demo',
      gemini: modelOK(p.gemini) ? p.gemini : defaults.gemini,
      openai: modelOK(p.openai) ? p.openai : defaults.openai,
      context: p.context === 'standard' ? 'standard' : 'compact',
    };
  } catch { return { ...defaults }; }
}
const modelOK = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(v);
const volatileKeys = new Map();
function localKey(provider) {
  try { return sessionStorage.getItem(keyName(provider)) || localStorage.getItem(keyName(provider)) || volatileKeys.get(provider) || ''; }
  catch { return volatileKeys.get(provider) || ''; }
}
function setKey(provider, value, remember) {
  volatileKeys.set(provider, value);
  try {
    localStorage.removeItem(keyName(provider));
    sessionStorage.removeItem(keyName(provider));
    if (value) (remember ? localStorage : sessionStorage).setItem(keyName(provider), value);
    return true;
  } catch { return false; }
}
function isRemembered(provider) {
  try { return Boolean(localStorage.getItem(keyName(provider))); } catch { return false; }
}

function validateNotice(n, limit) {
  return recordOK(n) && Object.hasOwn(socials, n.channel) && textOK(n.message, 5000) &&
    textOK(n.from, 24) && nat(n.turn, 0, limit) && (n.replyTo === undefined ||
      (n.channel === 'group' && typeof n.replyTo === 'string' && safeId.test(n.replyTo)));
}

function validSeenWork(work,turn) {
  return recordOK(work) && ['x','group'].includes(work.channel) &&
    textOK(work.detail,1000) && Boolean(work.detail.trim()) && nat(work.turn,1,turn);
}

function validateWorld(s) {
  ensure(recordOK(s) && recordOK(s.player) && typeof s.player.id === 'string' && safeId.test(s.player.id) &&
    textOK(s.player.name, 30) && s.player.name.trim() && Object.hasOwn(regions, s.player.region) &&
    textOK(s.player.style, 60) && textOK(s.player.bio, 300) && validMode(s.player.mode) &&
    textOK(s.opening, 50) && nat(s.turn) && nat(s.followers) && nat(s.cash) && nat(s.members) &&
    nat(s.risk, 0, 5) && nat(s.stage, 0, 2) && nat(s.pending, 0, 50) && nat(s.repeated, 0, s.turn) &&
    nat(s.offered, 0, s.turn) && nat(s.resolved, 0, s.offered) && nat(s.lastPaid, 0, s.turn) &&
    textOK(s.theme, 60) && typeof s.brokenIce === 'boolean' && textOK(s.memory, 1600) && textOK(s.pins, 1000) &&
    Array.isArray(s.guests) && s.guests.length <= 5 && Array.isArray(s.blocked) &&
    [...s.guests, ...s.blocked].every((g) => recordOK(g) && typeof g.id === 'string' && safeId.test(g.id) && textOK(g.name, 30)) &&
    new Set([...s.guests, ...s.blocked].map((g) => g.id.toLowerCase())).size === s.guests.length + s.blocked.length &&
    s.guests.every((g) => ['craft','temperament','motive','account'].every((f) => textOK(g[f], 100)) && nat(g.followers) && nat(g.projects, 0, s.turn) && (g.saw === undefined || validSeenWork(g.saw,s.turn))) &&
    Array.isArray(s.notices) && s.notices.length <= 32 && s.notices.every((n) => validateNotice(n, s.turn)) &&
    Array.isArray(s.rewards) && s.rewards.every((x) => textOK(x, 100)), '存檔的角色卡、世界狀態或回合資料有誤。');
  const fields = ['id','name','region','style','bio','mode'];
  return { player: Object.fromEntries(fields.map((key) => [key, s.player[key]])),
    ...Object.fromEntries(['opening','cash','followers','members','turn','risk','pending','stage','theme','repeated','lastPaid',
      'offered','resolved','brokenIce','memory','pins'].map((key) => [key,s[key]])),
    guests: s.guests.map(({id, name, craft, temperament, motive, account, followers, projects, saw}) =>
      ({id, name, craft, temperament, motive, account, followers, projects, ...(saw ? {saw:{channel:saw.channel,detail:saw.detail,turn:saw.turn}} : {})})),
    blocked: s.blocked.map(({id,name}) => ({id,name})),
    notices: s.notices.map(cleanNotice), rewards: [...s.rewards] };
}
function cleanNotice({channel, message, from, turn, replyTo}) {
  return {channel, message, from, turn, ...(replyTo ? {replyTo} : {})};
}

function cleanRow(row, turn) {
  ensure(recordOK(row) && row.turn === turn && textOK(row.action, 100) && textOK(row.event, 4000) &&
    textOK(row.narration, 7000) && textOK(row.hook, 600) && Array.isArray(row.notices) &&
    row.notices.every((n) => validateNotice(n, turn) && n.turn === turn), '存檔時間線不完整。');
  const {action,event,narration,hook,notices,input,dialogue,contact} = row;
  ensure((input === undefined || textOK(input,1000)) &&
    (contact === undefined || contact === '' || (typeof contact === 'string' && safeId.test(contact))) &&
    (dialogue === undefined || (Array.isArray(dialogue) && dialogue.length <= 5 && dialogue.every((line) =>
      recordOK(line) && typeof line.id === 'string' && safeId.test(line.id) &&
      textOK(line.name,30) && typeof line.text === 'string' && line.text.trim() && textOK(line.text,1800)))),
    '存檔的對話內容不完整。');
  return {turn,action,event,narration,hook,notices:notices.map(cleanNotice),
    ...(input !== undefined ? {input} : {}), ...(contact ? {contact} : {}),
    ...(dialogue ? {dialogue:dialogue.map(({id,name,text}) => ({id,name,text}))} : {})};
}
function readBackup(raw) {
  ensure(recordOK(raw) && raw.format === 'midnight-phone' && raw.version === VERSION,
    '請選擇這個手機版匯出的 JSON 存檔。');
  const s = validateWorld(raw.state);
  ensure(Array.isArray(raw.timeline) && raw.timeline.length === s.turn + 1, '存檔缺少完整回合紀錄。');
  return { state: s, timeline: raw.timeline.map(cleanRow),
    name: textOK(raw.name, 80) && raw.name.trim() ? raw.name.trim() : s.player.name };
}

// Slot and turn changes share one transaction. A revision check prevents two tabs from overwriting each other.
let openingDB;
function openDB() {
  if (openingDB) return openingDB;
  openingDB = new Promise((resolve, reject) => {
    const req = indexedDB.open(namespace, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('slots', { keyPath: 'id' });
      req.result.createObjectStore('turns', { keyPath: ['slot','turn'] });
    };
    req.onsuccess = () => {
      req.result.onversionchange = () => { req.result.close(); openingDB = undefined; };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => { openingDB = undefined; throw e; });
  return openingDB;
}
const asPromise = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const ranges = (id, end = Number.MAX_SAFE_INTEGER) => IDBKeyRange.bound([id,0], [id,end]);
async function listSlots() {
  const db = await openDB();
  const slots = await asPromise(db.transaction('slots').objectStore('slots').getAll());
  return slots.sort((a,b) => b.updatedAt - a.updatedAt);
}
async function getSlot(id) {
  return asPromise((await openDB()).transaction('slots').objectStore('slots').get(id));
}
async function readRows(id, limit, end) {
  const tx = (await openDB()).transaction('turns');
  const store = tx.objectStore('turns');
  if (limit == null) return asPromise(store.getAll(ranges(id, end)));
  return new Promise((resolve, reject) => {
    const req = store.openCursor(ranges(id, end), 'prev');
    const found = [];
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return resolve(found.reverse());
      found.push(cursor.value);
      if (found.length >= limit) return resolve(found.reverse());
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
  });
}
async function writeSlot(slot, rows, expected = null, deleting = false) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['slots','turns'], 'readwrite');
    const slots = tx.objectStore('slots');
    const turns = tx.objectStore('turns');
    const req = slots.get(slot.id);
    let failure;
    req.onsuccess = () => {
      const previous = req.result;
      if ((previous?.revision ?? null) !== expected) {
        failure = new Error('這份存檔已在另一個分頁更新，請到「存檔」重新開啟再操作。');
        tx.abort();
        return;
      }
      if (deleting) {
        slots.delete(slot.id);
        turns.delete(ranges(slot.id));
        return;
      }
      slots.put(slot);
      for (const row of rows) turns.add({ ...row, slot: slot.id });
    };
    tx.oncomplete = () => resolve(slot);
    tx.onabort = () => reject(failure || tx.error || new Error('存檔交易已取消。'));
  });
}
async function newSlot(name,state,timeline) {
  const slot = { id:uid(), name, state, updatedAt:Date.now(), revision:0 };
  return writeSlot(slot,timeline);
}
async function updateSlot(slot,state,row) {
  const next = { ...slot,state,updatedAt:Date.now(),revision:slot.revision+1 };
  return writeSlot(next,row ? [row] : [],slot.revision);
}

async function snapshot(id) {
  const tx = (await openDB()).transaction(['slots','turns']);
  const a = asPromise(tx.objectStore('slots').get(id));
  const b = asPromise(tx.objectStore('turns').getAll(ranges(id)));
  const [slot,timeline] = await Promise.all([a,b]);
  ensure(slot, '這份存檔已不在此裝置。');
  return { format:'midnight-phone',version:VERSION,name:slot.name,state:validateWorld(slot.state),
    timeline:timeline.map(cleanRow) };
}

const guidance = `用繁體中文續寫成人內容創作圈的都市互動小說。全員為成年虛構人物，敘事聚焦成人帳號、X 預告、Telegram 同業水群與付費檔案庫、匿名身分、授權和圈內關係，保持非露骨。用第二人稱限知視角，從玩家剛說的話或剛做的事接下去，不替玩家說話、作決定、回覆或推進關係。
以具體場景、停頓、動作或一句接地氣的消息推進；段落和長度隨情境變動，容許安靜的回合。正文是可直接沉浸閱讀的小說；不要寫標題、回合條目、固定選單、分析、狀態欄、制式開場或結語，也不要固定每回合都問問題。把已發生的社群或私信紀錄視為場景的一部分；前端會另顯示原訊息，正文毋須重複抄寫。
開局若沒有公開創作與合作名單，不要提前讓合作對象出現。角色的 saw 記錄他親眼看到的貼文來源與玩家內容；首度聯絡只能在看完之後，且明確源於成人內容同業接觸：先在成人帳號時間線或同業水群看見對方，再因不露臉的做法、成人聲音企劃、公開與付費版本、匿名界線或看得到的作品細節私下聊。一般旅拍、街拍、夜景、品牌人像只可作為畫面風格或背景，不能當成主要合作題材或兩人初識的原因。切入他確實看得到的構圖、收音、後製或其他具體細節，不捏造玩家沒有提到的作品畫面或公開資訊。保留性格差異與玩家設定的合作界線，不能代替玩家答應合拍。已結算的事件、帳號與世界狀態只當作事實，不能重寫。水群與邀請的 notices 是既存紀錄，勿為其發布額外消息。
回傳 JSON 物件供程式讀取：narration 是上述純正文，memory 是濃縮的續玩摘要，保留約定和關係轉折，dialogue 是可選陣列，每項含已存在的聯絡人 id 與 text；若有 privateContact，只讓指定的人回覆。不要輸出玩家台詞。`;

function makePrompt(s,row,input,recent,context) {
  const standard = context === 'standard';
  const trim = standard ? 790 : 430;
  return {
    player: s.player, opening:s.opening, round:s.turn,
    contacts: s.guests.map(({id,name,craft,temperament,motive,account,followers,projects,saw}) =>
      ({id,name,craft:creatorCraft(craft),temperament,motive,account,followers,projects,saw:saw ? {...saw,detail:saw.detail.slice(0,standard ? 500 : 240)} : undefined})),
    account: {followers:s.followers,cash:s.cash,members:s.members,risk:statusOf(s).risk,
      stage:s.stage, commission:s.offered > s.resolved, rewards:s.rewards.slice(-8)},
    memory:s.memory.slice(0, standard ? 1600 : 1150), pinned:s.pins,
    recent:recent.slice(standard ? -8 : -3).map(({turn,action,event,narration,input,dialogue}) =>
      ({turn,action,event:event.slice(0,320),narration:narration.slice(0,trim),
        input:input?.slice(0,trim),dialogue:dialogue?.filter((line) => line.id !== 'player').slice(0,3)
          .map(({id,text}) => ({id,text:text.slice(0,250)}))})),
    action: input?.detail || row.action, privateContact:row.contact || undefined, thread:input?.threadContext,
    event:row.event, hook:row.hook, notices:row.notices,
  };
}
function apiRequest(provider, model, key, prompt) {
  ensure(modelOK(model), '請輸入有效的 API 模型 ID。');
  if (provider === 'openai') return {
    url:'https://api.openai.com/v1/responses',
    headers:{Authorization:'Bearer '+key},
    body:{model,store:false,instructions:guidance,input:JSON.stringify(prompt),
      max_output_tokens:1250,text:{format:{type:'json_object'}}},
  };
  return {
    url:'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',
    headers:{'x-goog-api-key':key},
    body:{systemInstruction:{parts:[{text:guidance}]},
      contents:[{role:'user',parts:[{text:JSON.stringify(prompt)}]}],
      generationConfig:{maxOutputTokens:1800,responseMimeType:'application/json'}},
  };
}
function unpack(provider,data) {
  if (provider === 'openai') {
    ensure(data.status !== 'incomplete', '模型的輸出達到上限，這回合尚未儲存。');
    return (data.output || []).flatMap((m) => m.content || []).filter((p) => p.type === 'output_text').map((p) => p.text).join('\n');
  }
  const candidate = data.candidates?.[0];
  ensure(candidate?.finishReason === 'STOP', candidate?.finishReason === 'MAX_TOKENS'
    ? '模型的輸出達到上限，這回合尚未儲存。'
    : 'Gemini 沒有回傳完整旁白，可調整行動或切換模型。');
  return (candidate.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('\n');
}
async function narrate(prefs,s,row,input,recent,fetcher = fetch,readKey = localKey) {
  if (prefs.provider === 'demo') return null;
  const key = readKey(prefs.provider);
  ensure(key, '請到設定輸入選定供應商的 API 金鑰。');
  const api = apiRequest(prefs.provider,prefs[prefs.provider],key,makePrompt(s,row,input,recent,prefs.context));
  let response;
  try {
    response = await fetcher(api.url,{
      method:'POST',headers:{'Content-Type':'application/json',...api.headers},
      body:JSON.stringify(api.body),signal:AbortSignal.timeout(48000),credentials:'omit',redirect:'error',
    });
  } catch {
    throw new Error('直連失敗或逾時。請檢查網路與供應商的瀏覽器存取限制，或改用試玩模式。');
  }
  if (!response.ok) {
    let data;
    try { data = await response.json(); } catch {}
    const status = response.status;
    const code = String(data?.error?.code || data?.error?.status || '');
    if (status === 429) throw new Error('已達模型額度或速率上限。進度已保留，可以稍後重試或換模型。');
    if (status === 413 || /context_length|token_limit/i.test(code)) throw new Error('模型的輸入超過上限，請把設定中的上下文改成精簡再重試。');
    throw new Error(`模型回傳 HTTP ${status}。請檢查 API 金鑰、模型 ID、帳戶配額及存取權。`);
  }
  const data = await response.json();
  const raw = unpack(prefs.provider,data).trim().replace(/^```(?:json)?\s*|\s*```$/gi,'');
  let reply;
  try { reply = JSON.parse(raw); } catch { throw new Error('模型的回覆格式無法讀取。這回合尚未儲存，可重試或換模型。'); }
  ensure(recordOK(reply) && typeof reply.narration === 'string' && reply.narration.trim(), '模型沒有回傳旁白。');
  return {
    narration:reply.narration.trim().slice(0,7000),
    ...(Array.isArray(reply.dialogue) ? { dialogue: reply.dialogue.slice(0,4).flatMap((line) => {
      const guest = s.guests.find(({id}) => line?.id === id && (!row.contact || row.contact === id));
      return guest && typeof line.text === 'string' && line.text.trim()
        ? [dialogueLine(guest.id,guest.name,line.text.trim().slice(0,1800))] : [];
    }) } : {}),
    memory:typeof reply.memory === 'string' ? reply.memory.trim().slice(0,1600) : s.memory,
  };
}

const $ = (id) => document.getElementById(id);
const activeKey = namespace + ':active';
const pageLength = 24;
const playerForm = $('player-form');
const moveForm = $('move-form');
const prefsForm = $('settings-form');
const pinsForm = $('pins-form');
const chatForm = $('chat-form');
const groupForm = $('group-form');
const layoutKey = namespace + ':layout';
const navButtons = [...document.querySelectorAll('[data-screen]')];
let prefs = loadPrefs();
let active = null;
let rows = [];
let screen = 'home';
let channel = 'x';
let busy = false;
const customMode = playerForm.elements.customMode;

function showCustomMode() {
  const selected = playerForm.elements.mode.value === 'custom';
  $('custom-mode-box').hidden = !selected;
  customMode.disabled = busy || !selected;
  customMode.required = selected;
}

function startStatus(text = '', error = false) {
  const status = $('start-status');
  status.hidden = !text;
  status.textContent = text;
  status.dataset.error = String(error);
}
let slotListTick = 0;
let pending = null;
let messageRows = [];
let messageBefore = 0;
let messageTick = 0;
let chatContact = '';
let chatBefore = 0;
let chatTick = 0;
let chatRows = [];
let archiveEnd = 0;
let archiveTick = 0;

let groupReply = null;
let groupArrival = -1;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wideViewport = matchMedia('(min-width: 950px)');
const screenMotions = new WeakMap();

function animateIn(element, offset = 8) {
  if (reducedMotion.matches || typeof element.animate !== 'function') return;
  screenMotions.get(element)?.cancel();
  const animation = element.animate(
    [{opacity:.38,transform:'translateY('+offset+'px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:230,easing:'cubic-bezier(.2,.75,.25,1)'},
  );
  screenMotions.set(element,animation);
}

function playLaunch() {
  if (reducedMotion.matches) return;
  const key = namespace+':intro-seen';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key,'1');
  } catch {}
  const layer = $('launch');
  const skip = $('skip-launch');
  const shell = $('shell');
  layer.hidden = false;
  shell.inert = true;
  let timeout;
  function hide() {
    if (layer.hidden) return;
    clearTimeout(timeout);
    const restoreFocus = document.activeElement === skip;
    layer.hidden = true;
    shell.inert = false;
    if (restoreFocus) shell.focus({preventScroll:true});
  }
  skip.addEventListener('click',hide,{once:true});
  layer.addEventListener('keydown',(event) => { if (event.key === 'Escape') hide(); });
  layer.addEventListener('animationend',(event) => { if (event.target === layer) hide(); });
  timeout = setTimeout(hide,1650);
}

function applyLayout(mode,animate = false) {
  const previous = $('shell').dataset.layout;
  const effective = mode === 'auto' ? (wideViewport.matches ? 'desktop' : 'phone') : mode;
  $('shell').dataset.layout = effective;
  if (previous !== effective) $('studio-desk').open = effective === 'desktop';
  if (animate) animateIn($('screen-'+screen),4);
}

try {
  const savedLayout = localStorage.getItem(layoutKey);
  if (['auto','phone','desktop'].includes(savedLayout)) $('layout-mode').value = savedLayout;
} catch {}
applyLayout($('layout-mode').value);
wideViewport.addEventListener('change',() => applyLayout($('layout-mode').value));
$('layout-mode').addEventListener('change',(event) => {
  const mode = event.target.value;
  applyLayout(mode,true);
  try { localStorage.setItem(layoutKey,mode); } catch {}
});
playLaunch();

function node(tag,text,classes) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (classes) el.className = classes;
  return el;
}
function button(label,callback,classes) {
  const el = node('button',label,classes);
  el.type = 'button';
  el.addEventListener('click',callback);
  return el;
}
function message(text = '', error = false) {
  const b = $('banner');
  b.hidden = !text;
  b.textContent = text;
  b.dataset.error = String(error);
}
function selectOptions(id,entries,preferred = $(id).value) {
  $(id).replaceChildren(...entries.map(([value,label]) => new Option(label,value)));
  if (entries.some(([value]) => preferred === value)) $(id).value = preferred;
}
function noData(text) { return node('div',text,'card empty'); }
function setActiveId(id) {
  try {
    if (id) localStorage.setItem(activeKey,id);
    else localStorage.removeItem(activeKey);
  } catch {}
}
function draftKey() { return namespace + ':draft:' + (active?.id || ''); }
function readDraft() {
  try { return sessionStorage.getItem(draftKey()) || ''; } catch { return ''; }
}
function saveDraft() {
  try { sessionStorage.setItem(draftKey(),moveForm.elements.detail.value); } catch {}
}
function updateCaption() {
  const mode = {demo:'試玩',gemini:'Gemini 直連',openai:'GPT 直連'}[prefs.provider];
  $('account-caption').textContent = active ? '@'+active.state.player.id+' · '+mode : '成人創作者經營模擬 · '+mode;
}
function refreshActions(selected) {
  const s = active.state;
  const entries = Object.entries(actions).filter(([k]) => {
    if (k === 'collab') return s.guests.length;
    if (k === 'accept' || k === 'decline') return s.offered > s.resolved;
    return true;
  });
  selectOptions('action',entries,selected);
  selectOptions('target',[['','選擇合作對象'],...s.guests.map((g) => [g.id,g.name+' @'+g.id])]);
  $('target-box').hidden = $('action').value !== 'collab';
}
function speech(line) {
  const box = node('div',null,line.id === 'player' ? 'speech outgoing' : 'speech');
  box.append(node('small',line.name),node('p',line.text,'wrap-text'));
  return box;
}
function renderTurn(row, full = false) {
  const card = node('article',null,full ? 'card turn-card' : 'story-turn');
  if (full) card.append(node('h3','P.'+row.turn+' · '+row.action));
  if (row.input && !row.contact && (full || !row.notices.some((n) => n.channel === 'group' && n.message === row.input))) {
    card.append(node('p',full ? '妳｜'+row.input : row.input,'turn-input wrap-text'));
  }
  const scene = row.narration || (!row.dialogue?.length && row.action !== '自由互動' ? row.event : '');
  if (scene) card.append(node('p',scene,'story-prose wrap-text'));
  for (const line of row.dialogue || []) card.append(speech(line));
  if (full && scene !== row.event) card.append(node('p',row.event,'event wrap-text'));
  const visibleNotices = full ? row.notices : row.notices.filter(({channel}) => channel === 'dm' || channel === 'group');
  for (const notice of visibleNotices) {
    const identity = active?.state.guests.find((g) => g.id === notice.from)?.name;
    const handle = notice.from ? ' @'+notice.from : '';
    const target = notice.replyTo ? ' → @'+notice.replyTo : '';
    if (full) card.append(node('p',socials[notice.channel]+handle+target+'｜'+notice.message,'event wrap-text'));
    else {
      const label = notice.channel === 'dm' ? (identity || handle.trim()) : socials.group+handle;
      const line = speech(dialogueLine(notice.from,
        notice.channel === 'dm' ? '私信 · '+label : label+target,notice.message));
      if (identity && notice.channel === 'dm') line.append(button('回覆',() => openChat(notice.from),'quiet'));
      card.append(line);
    }
  }
  if (full && row.hook) card.append(node('p','當時的提示｜'+row.hook,'event wrap-text'));
  return card;
}
async function displayArchive(end = active?.state.turn) {
  const tick = ++archiveTick;
  const slot = active;
  const list = $('archive-rows');
  $('archive-controls').hidden = !slot;
  $('archive-summary').hidden = !slot;
  if (!slot) {
    $('archive-range').textContent = '';
    list.replaceChildren(noData('開局後，每回合的原文會出現在這裡。'));
    return;
  }
  const last = slot.state.turn;
  archiveEnd = Math.max(0,Math.min(last,end));
  const requested = archiveEnd;
  $('archive-memory').textContent = '續玩摘要｜'+(slot.state.memory || '目前還沒有模型摘要。');
  $('archive-pins').textContent = '釘選記憶｜'+(slot.state.pins || '尚未設定。');
  try {
    const data = await readRows(slot.id,requested % pageLength + 1,requested);
    if (tick !== archiveTick || active?.id !== slot.id) return;
    const first = data[0]?.turn || 0;
    $('archive-range').textContent = 'P.'+first+'–'+requested+' ／ 最新 P.'+last;
    $('archive-start').disabled = $('archive-older').disabled = first === 0;
    $('archive-newer').disabled = $('archive-latest').disabled = requested >= last;
    list.replaceChildren(...data.map((row) => renderTurn(row,true)));
  } catch (e) { message(e.message,true); }
}

function displayTimeline(scrollMode = 'latest') {
  const list = $('timeline');
  const oldHeight = list.scrollHeight;
  const oldPosition = list.scrollTop;
  const entries = rows.map((row) => renderTurn(row));
  list.replaceChildren(...entries);
  list.scrollTop = scrollMode === 'latest' ? list.scrollHeight : oldPosition + list.scrollHeight - oldHeight;
  $('older').hidden = !rows[0]?.turn;
}
function openNotice(notice) {
  if (busy) return;
  if (notice.channel === 'dm' && active.state.guests.some(({id}) => id === notice.from)) {
    openChat(notice.from);
    return;
  }
  channel = notice.channel;
  navigate('social');
}

function displayStudio(state) {
  const profile = $('studio-profile');
  const notices = studioNotices(state);
  $('studio-count').textContent = notices.length ? '· '+notices.length+' 個頻道有動態' : '';
  const tracks = [
    ['創作風格',state.player.style || '尚未設定'],
    ['合作偏好',state.player.mode],
    ['合作名單',state.guests.length ? state.guests.map(({name}) => name).join('、') : '等待妳的成人帳號預告被圈內人看見'],
  ];
  profile.replaceChildren(...tracks.map(([label,value]) => {
    const item = node('div');
    item.append(node('dt',label),node('dd',value));
    return item;
  }));
  $('studio-notices').replaceChildren(...notices.map((notice) => {
    const speaker = notice.channel === 'dm' && state.guests.find(({id}) => id === notice.from);
    const control = button('',() => openNotice(notice),'studio-notice');
    control.append(node('span',speaker ? speaker.name+' · 私信' : socials[notice.channel]),
      node('span',notice.message.length > 92 ? notice.message.slice(0,92)+'…' : notice.message));
    return control;
  }));
  if (!notices.length) $('studio-notices').append(node('p','目前沒有通知。','hint'));
}

function displayHome() {
  $('new-game').hidden = Boolean(active);
  $('playing').hidden = !active;
  if (!active) return;
  const s = active.state;
  const account = statusOf(s);
  $('opening').textContent = s.opening;
  $('risk').textContent = account.risk;
  $('risk').dataset.risk = account.risk;
  $('greeting').textContent = s.player.name+'的主頁';
  $('round-info').textContent = regions[s.player.region][1]+' · P.'+s.turn+' · '+account.popularity+' · 入群 '+account.price+' USDT';
  $('greeting').title = '合作偏好：'+s.player.mode;
  $('metrics').replaceChildren(...[
    ['追蹤',s.followers.toLocaleString('zh-TW')],['餘額',s.cash.toLocaleString('zh-TW')+' USDT'],['付費會員',s.members.toLocaleString('zh-TW')],
  ].map(([label,value]) => {
    const metric = node('div',null,'metric');
    metric.append(node('span',label),node('strong',value));
    return metric;
  }));
  displayStudio(s);
  refreshActions();
  displayTimeline();
}
function thread(title,caption,text,initial = '') {
  const card = node('article',null,'card thread');
  const body = node('div',null,'body');
  card.append(node('div',initial || Array.from(title)[0],'avatar'),body);
  body.append(node('h3',title),node('small',caption),node('p',text));
  return {card,body};
}
function chatLines(data,guest) {
  return data.flatMap((row) => [
    ...row.notices.filter((notice) => notice.channel === 'dm' && notice.from === guest.id)
      .map((notice) => dialogueLine(guest.id,guest.name,notice.message)),
    ...(row.contact === guest.id ? row.dialogue || [] : []),
  ]);
}
function renderChat(preserve = false) {
  const guest = active?.state.guests.find((g) => g.id === chatContact);
  const panel = $('chat-transcript');
  if (!guest) return;
  $('chat-name').textContent = guest.name+' · @'+guest.id;
  $('chat-older').hidden = !chatBefore;
  const oldHeight = panel.scrollHeight, oldScroll = panel.scrollTop;
  const lines = chatLines(chatRows,guest);
  panel.replaceChildren(...(lines.length ? lines.map(speech) : [noData('這一段還沒有對話，可以直接發私信或讀取更早紀錄。')]));
  panel.scrollTop = preserve ? oldScroll + panel.scrollHeight - oldHeight : panel.scrollHeight;
}
function setChatPanel(open) {
  $('chat-room').hidden = !open;
  $('channels').hidden = open;
  $('messages').hidden = open;
  groupForm.hidden = open || channel !== 'group' || !active;
  if (open) $('older-messages').hidden = true;
}
async function loadChat(older = false) {
  const slot = active;
  if (!slot || !chatContact || (older && !chatBefore)) return;
  const contact = chatContact;
  const tick = ++chatTick;
  try {
    const data = await readRows(slot.id,pageLength,older ? chatBefore-1 : slot.state.turn);
    if (tick !== chatTick || active?.id !== slot.id || contact !== chatContact) return;
    chatRows = older ? [...data,...chatRows] : data;
    chatBefore = data[0]?.turn || 0;
    renderChat(older);
  } catch (e) { message(e.message,true); }
}
function openChat(id) {
  if (busy || !active?.state.guests.some((g) => g.id === id)) return;
  if (screen !== 'social') navigate('social');
  channel = 'dm';
  chatContact = id;
  chatRows = [];
  chatBefore = 0;
  chatForm.reset();
  setChatPanel(true);
  renderChat();
  animateIn($('chat-room'));
  void loadChat();
  chatForm.elements.content.focus();
}
function setGroupReply(notice) {
  if (busy) return;
  groupReply = notice ? {id:notice.from,text:notice.message.slice(0,300)} : null;
  $('group-reply-bar').hidden = !groupReply;
  $('group-reply-label').textContent = groupReply ? '回覆 @'+groupReply.id : '';
  if (notice) groupForm.elements.content.focus();
}

function groupMessage(notice,player,roster) {
  const own = notice.from.toLowerCase() === player.id.toLowerCase();
  const member = roster.find((account) => account.id === notice.from);
  const title = own ? player.name+'（妳）' : member?.name || (notice.from ? '@'+notice.from : '水群紀錄');
  const meta = [notice.from ? '@'+notice.from : '', 'P.'+notice.turn,
    notice.replyTo ? '回覆 @'+notice.replyTo : ''].filter(Boolean).join(' · ');
  const item = thread(title,meta,notice.message);
  item.card.classList.add(own ? 'group-own' : 'group-guest');
  if (member) item.body.append(button('回覆',() => setGroupReply(notice),'group-reply-action'));
  return item.card;
}

function displayMessages() {
  const list = $('messages');
  const s = active?.state;
  const ids = new Set((s?.blocked || []).map((g) => g.id));
  const filtered = messageRows.filter((n) => n.channel === channel && (channel === 'group' || !ids.has(n.from)));
  if (channel !== 'group') filtered.reverse();
  const roster = s && channel === 'group' ? groupAccounts(s.player) : [];
  groupForm.hidden = Boolean(chatContact) || channel !== 'group' || !s;
  const contacts = s?.guests || [];
  list.replaceChildren(...filtered.map((notice) => {
    if (channel === 'group') {
      const item = groupMessage(notice,s.player,roster);
      if (notice.turn === groupArrival) item.classList.add('group-arrival');
      return item;
    }
    const guest = s.guests.find((g) => g.id === notice.from);
    const medium = channel === 'dm' ? regions[s.player.region][0] : socials[channel];
    const item = thread(guest?.name || medium,'P.'+notice.turn+(guest ? ' · @'+guest.id : ''),notice.message);
    if (guest && channel === 'dm') item.body.append(button('開啟對話',() => openChat(guest.id)));
    return item.card;
  }));
  if (channel === 'dm' && contacts.length) {
    const bar = node('div',null,'wrap');
    bar.append(...contacts.map((g) => button(g.name,() => openChat(g.id))));
    list.prepend(bar);
  }
  if (!filtered.length && (channel !== 'dm' || !contacts.length)) {
    list.append(noData(!s ? '開局之後會在這裡看到訊息。'
      : channel === 'group' ? '水群等妳開個話題。' : '目前這些回合裡沒有訊息。'));
  }
  $('older-messages').hidden = Boolean(chatContact) || !s || messageBefore <= 0;
  for (const b of $('channels').children) b.setAttribute('aria-pressed',String(b.dataset.channel === channel));
}
async function loadMessages(older = false) {
  const tick = ++messageTick;
  const slot = active;
  if (!slot) {
    messageRows = [];
    messageBefore = 0;
    displayMessages();
    return;
  }
  try {
    const ending = older ? messageBefore - 1 : slot.state.turn;
    if (ending < 0) return;
    const data = await readRows(slot.id,pageLength,ending);
    if (tick !== messageTick) return;
    const added = data.flatMap((r) => r.notices);
    messageRows = older ? [...added,...messageRows] : added;
    messageBefore = data[0]?.turn || 0;
    displayMessages();
  } catch (e) { message(e.message,true); }
}
function displayContacts() {
  const s = active?.state;
  const list = $('contacts');
  $('commission').replaceChildren(node('h3','付費委託'));
  if (!s || s.offered === s.resolved) $('commission').append(node('p','目前沒有待處理的委託。','hint'));
  else {
    $('commission').append(node('p','為付費檔案庫製作一支匿名成人氛圍企劃的幕後短片。先在檔案庫交付，再領取'+regions[s.player.region][2]+'使用權。'));
    $('commission').append(button('前往處理',() => chooseAction(s.lastPaid > s.offered ? 'accept' : 'release')));
  }
  if (!s?.guests.length) {
    list.replaceChildren(noData('收到合作邀約後，對方會出現在這裡。'));
    return;
  }
  list.replaceChildren(...s.guests.map((g) => {
    const card = thread(g.name,'@'+g.id+' · '+g.followers.toLocaleString('zh-TW')+' 位追蹤者',
      creatorCraft(g.craft)+' · '+g.account+'\n'+g.temperament+'\n合作 '+g.projects+' 次');
    const bar = node('div',null,'wrap');
    bar.append(button('傳私信',() => openChat(g.id),'primary'),button('安排合作',() => chooseAction('collab',g.id)),
      button('移除',() => {
        if (busy || !confirm('移除 '+g.name+' 並停止收到對方的邀請？')) return;
        perform(async () => {
          active = await updateSlot(active,blockGuest(active.state,g.id));
          pending = null;
          displayContacts();
          message('已移除 @'+g.id+'。');
        });
      },'quiet'));
    card.body.append(bar);
    return card.card;
  }));
}
function chooseAction(kind,target = '') {
  navigate('home');
  refreshActions(kind);
  $('action-options').open = kind !== 'story';
  if (target) $('target').value = target;
  moveForm.elements.detail.focus();
}
async function displayVault() {
  const tick = ++slotListTick;
  pinsForm.hidden = !active;
  if (active) {
    pinsForm.elements.pins.value = active.state.pins;
    $('story-memory').textContent = active.state.memory || '目前還沒有模型摘要。';
  }
  try {
    const slots = await listSlots();
    if (tick !== slotListTick) return;
    $('slots').replaceChildren(...slots.map((slot) => {
      const card = node('article',null,'card slot');
      const isActive = slot.id === active?.id;
      card.append(node('h3',slot.name),node('small','P.'+slot.state.turn+' · '+new Date(slot.updatedAt).toLocaleString('zh-TW')));
      if (isActive) card.append(node('p','正在遊玩','active-marker'));
      const bar = node('div',null,'wrap');
      bar.append(button('開啟',async () => {
        if (await perform(() => openSlot(slot.id))) {
          navigate('home');
          message('已載入存檔。');
        }
      },'primary'),button('匯出',() => perform(async () => { await exportSlot(slot.id); message('JSON 備份已產生。'); })),
      button('另存一份',() => perform(async () => {
        const backup = await snapshot(slot.id);
        await newSlot((backup.name+'・副本').slice(0,80),backup.state,backup.timeline);
        await displayVault();
        message('已建立獨立副本。');
      })),button('刪除',() => {
        if (busy || !confirm('刪除「'+slot.name+'」的裝置存檔？')) return;
        perform(async () => {
          await writeSlot(slot,[],slot.revision,true);
          if (active?.id === slot.id) {
            active = null; rows = []; pending = null; setActiveId(); updateCaption();
          }
          await displayVault();
          message('已刪除存檔。');
        });
      },'quiet'));
      card.append(bar);
      return card;
    }));
    if (!slots.length) $('slots').append(noData('還沒有存檔。'));
  } catch { $('slots').replaceChildren(noData('無法讀取瀏覽器的存檔資料。')); }
}
async function openSlot(id) {
  const slot = await getSlot(id);
  ensure(slot,'找不到這份存檔。');
  slot.state = validateWorld(slot.state);
  const history = await readRows(id,pageLength,slot.state.turn);
  ensure(history.at(-1)?.turn === slot.state.turn,'找不到最後一回合。請以 JSON 備份還原。');
  active = slot;
  rows = history;
  pending = null;
  setActiveId(id);
  moveForm.elements.detail.value = readDraft();
  updateCaption();
}
async function exportSlot(id) {
  const backup = await snapshot(id);
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  const link = node('a');
  link.href = url;
  link.download = 'midnight-'+backup.state.player.id+'-P'+backup.state.turn+'.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),2000);
}
function navigate(next) {
  if (busy && next !== screen) return;
  const changed = screen !== next;
  screen = next;
  for (const b of navButtons) {
    if (b.dataset.screen === next) b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
    $('screen-'+b.dataset.screen).hidden = b.dataset.screen !== next;
  }
  if (next === 'home') displayHome();
  if (next === 'social') {
    chatContact = ''; chatTick++; setChatPanel(false);
    setGroupReply(null); groupForm.reset();
    messageRows = []; messageBefore = 0; displayMessages(); void loadMessages();
  }
  if (next === 'contacts') displayContacts();
  if (next === 'archive') void displayArchive();
  if (next === 'vault') void displayVault();
  if (changed) animateIn($('screen-'+next));
  window.scrollTo(0,0);
}
function locked(value) {
  busy = value;
  $('settings-open').disabled = value;
  for (const b of navButtons) b.disabled = value;
  for (const form of [playerForm,moveForm,pinsForm,chatForm,groupForm]) {
    for (const e of form.elements) e.disabled = value;
  }
  showCustomMode();
}
async function perform(fn,status = '') {
  if (busy) return false;
  locked(true);
  message(status);
  try { await fn(); return true; }
  catch (e) {
    message(e?.name === 'QuotaExceededError' ? '瀏覽器存檔空間已滿。請先匯出舊存檔再清理空間。' : e?.message || '操作未完成。',true);
    return false;
  } finally { locked(false); }
}

async function commitInteraction(input) {
  const token = active.id+':'+active.revision+':'+JSON.stringify(input);
  const draft = pending?.key === token ? pending.draft : nextTurn(active.state,input);
  pending = {key:token,draft};
  const reply = await narrate(prefs,draft.state,draft.row,input,rows);
  const state = {...draft.state,memory:reply?.memory || draft.state.memory};
  const row = {...draft.row,narration:reply?.narration || draft.row.narration};
  if (reply?.dialogue?.length) {
    row.dialogue = [...row.dialogue.filter((line) => line.id === 'player'),...reply.dialogue];
  }
  active = await updateSlot(active,state,row);
  rows = [...rows,row].slice(-Math.max(pageLength,rows.length));
  pending = null;
  message('P.'+state.turn+' 已存檔。');
  return row;
}

$('studio-all-notices').addEventListener('click',() => navigate('social'));
$('archive-start').addEventListener('click',() => displayArchive(pageLength-1));
$('archive-older').addEventListener('click',() => displayArchive(Math.floor(archiveEnd/pageLength)*pageLength-1));
$('archive-newer').addEventListener('click',() => displayArchive(archiveEnd+pageLength));
$('archive-latest').addEventListener('click',() => displayArchive());
$('chat-back').addEventListener('click',() => { if (!busy) navigate('social'); });
$('chat-older').addEventListener('click',() => { if (!busy) void loadChat(true); });
chatForm.addEventListener('submit',async (event) => {
  event.preventDefault();
  if (!active || !chatContact || busy) return;
  const guest = active.state.guests.find((g) => g.id === chatContact);
  if (!guest) return;
  const detail = chatForm.elements.content.value.trim();
  if (!detail) {
    message('請先輸入妳想說的話。',true);
    return;
  }
  const threadContext = chatLines(chatRows,guest).slice(-4).map(({id,text}) => ({id,text:text.slice(0,300)}));
  await perform(async () => {
    const row = await commitInteraction({kind:'talk',target:chatContact,detail,threadContext});
    if (!chatRows.length || chatRows.at(-1).turn < row.turn-1) await loadChat();
    else { chatRows.push(row); renderChat(); }
    chatForm.elements.content.value = '';
  },guest.name+'正在回覆…');
  chatForm.elements.content.focus();
});

for (const b of navButtons) b.addEventListener('click',() => navigate(b.dataset.screen));
for (const [id,label] of Object.entries(socials)) {
  const b = button(label,() => {
    if (busy || channel === id) return;
    channel = id;
    displayMessages();
    animateIn($('messages'),4);
  });
  b.dataset.channel = id;
  $('channels').append(b);
}
$('group-reply-clear').addEventListener('click',() => setGroupReply(null));
groupForm.addEventListener('submit',async (event) => {
  event.preventDefault();
  if (busy || !active || channel !== 'group') return;
  const detail = groupForm.elements.content.value.trim();
  if (!detail) {
    message('請先輸入水群訊息。',true);
    return;
  }
  const threadContext = messageRows.filter((notice) => notice.channel === 'group').slice(-6)
    .map(({from,message,replyTo}) => ({id:from,text:message.slice(0,220),replyTo}));
  const sent = await perform(async () => {
    const row = await commitInteraction({kind:'group-talk',target:groupReply?.id,
      replyText:groupReply?.text,detail,threadContext});
    groupArrival = row.turn;
    await loadMessages();
    groupArrival = -1;
    groupForm.reset();
  },'水群收到了妳的訊息…');
  if (sent) {
    setGroupReply(null);
    groupForm.scrollIntoView({behavior:reducedMotion.matches ? 'instant' : 'smooth',block:'nearest'});
  }
  groupForm.elements.content.focus({preventScroll:true});
});
$('older-messages').addEventListener('click',() => loadMessages(true));
$('action').addEventListener('change',() => { $('target-box').hidden = $('action').value !== 'collab'; });
moveForm.elements.detail.addEventListener('input',saveDraft);
$('older').addEventListener('click',async () => {
  if (!active || !rows[0]?.turn || busy) return;
  const slot = active;
  const before = rows[0].turn;
  try {
    const earlier = await readRows(slot.id,pageLength,before-1);
    if (active?.id !== slot.id || rows[0].turn !== before) return;
    rows = [...earlier,...rows];
    displayTimeline('older');
  } catch (e) { message(e.message,true); }
});
playerForm.elements.mode.addEventListener('change',showCustomMode);
playerForm.addEventListener('invalid',(e) => {
  const explanations = {
    id: 'X 帳號請填 2～24 個英文字母、數字或底線，例如 K_0。',
    name: '請填寫藝名。',
    customMode: '請填寫你的自訂合作偏好。',
  };
  startStatus(explanations[e.target.name] || e.target.validationMessage,true);
},true);
playerForm.addEventListener('submit',async (e) => {
  e.preventDefault();
  if (busy) return;
  const { customMode: enteredMode, ...player } = Object.fromEntries(new FormData(playerForm));
  if (player.mode === 'custom') {
    player.mode = enteredMode?.trim() || '';
    if (!player.mode) {
      startStatus('請填寫你的自訂合作偏好。',true);
      customMode.focus();
      return;
    }
  }
  startStatus('正在建立新局…');
  const started = await perform(async () => {
    const token = JSON.stringify(player);
    const draft = pending?.key === token ? pending.draft : startWorld(player);
    pending = { key:token,draft };
    const reply = await narrate(prefs,draft.state,draft.row,null,[]);
    const state = { ...draft.state,memory:reply?.memory || draft.state.memory };
    const row = { ...draft.row,narration:reply?.narration || draft.row.narration };
    active = await newSlot(player.name.trim()+' · '+state.opening,state,[row]);
    rows = [row];
    pending = null;
    setActiveId(active.id);
    moveForm.elements.detail.value = readDraft();
    updateCaption();
    displayHome();
    message('已開局並自動存檔。');
  },'正在建立新局…');
  startStatus(started ? '' : $('banner').textContent,!started);
});
moveForm.addEventListener('submit',async (e) => {
  e.preventDefault();
  if (!active) return;
  const input = Object.fromEntries(new FormData(moveForm));
  const raw = input.detail.trim();
  const cmd = raw.replace(/^【(.*)】$/,'$1').toLowerCase();
  const views = { '//手機':'social','查看手機':'social','查看x':'social','查看tg':'social',
    '查看私信':'social','//面板':'contacts','//查看訂製':'contacts' };
  if (Object.hasOwn(views,cmd)) {
    if (cmd === '查看x') channel = 'x';
    if (cmd === '查看tg') channel = 'group';
    if (cmd === '查看私信') channel = 'dm';
    moveForm.elements.detail.value = ''; saveDraft();
    navigate(views[cmd]); message();
    return;
  }
  const remove = cmd.match(/^\/\/(?:刪除|封鎖|拉黑)\s+@?([a-z0-9_]{2,24})$/);
  if (remove) {
    await perform(async () => {
      active = await updateSlot(active,blockGuest(active.state,remove[1]));
      pending = null;
      moveForm.elements.detail.value = ''; saveDraft();
      displayHome(); message('已移除 @'+remove[1]+'。');
    });
    return;
  }
  if (cmd.startsWith('//')) { message('指令可用 //手機、//面板、//查看訂製 或 //刪除 @ID。',true); return; }
  await perform(async () => {
    await commitInteraction(input);
    $('action').value = 'story';
    $('action-options').open = false;
    moveForm.elements.detail.value = '';
    saveDraft();
    displayHome();
  },prefs.provider === 'demo' ? '正在處理行動…' : '正在等待模型旁白…');
});

$('new-slot').addEventListener('click',() => {
  if (busy) return;
  active = null; rows = []; pending = null; setActiveId(); updateCaption();
  playerForm.reset();
  showCustomMode();
  startStatus();
  navigate('home'); message('舊進度已保留在存檔清單。');
});
$('import-file').addEventListener('click',() => { if (!busy) $('backup-input').click(); });
$('backup-input').addEventListener('change',async () => {
  const file = $('backup-input').files[0];
  $('backup-input').value = '';
  if (!file) return;
  const success = await perform(async () => {
    let raw;
    try { raw = JSON.parse(await file.text()); } catch { throw new Error('無法讀取 JSON 檔案。'); }
    const backup = readBackup(raw);
    const slot = await newSlot(backup.name,backup.state,backup.timeline);
    await openSlot(slot.id);
    message('已匯入為獨立存檔。');
  },'正在匯入備份…');
  if (success) navigate('home');
});
$('persist-device').addEventListener('click',() => perform(async () => {
  const result = await navigator.storage?.persist?.();
  $('persist-status').textContent = result ? '瀏覽器已允許持久儲存。手動清除網站資料前仍請匯出備份。'
    : '瀏覽器未授予持久儲存。仍可使用自動存檔與 JSON 匯出。';
}));
pinsForm.addEventListener('submit',(e) => {
  e.preventDefault();
  if (!active) return;
  const pins = pinsForm.elements.pins.value.trim();
  perform(async () => {
    active = await updateSlot(active,{...active.state,pins});
    pending = null;
    message('已儲存釘選記憶。');
  });
});

const dialog = $('settings');
function providerInForm(opening = false) {
  if (opening) {
    prefsForm.elements.provider.value = prefs.provider;
    prefsForm.elements.context.value = prefs.context;
  }
  const provider = prefsForm.elements.provider.value;
  const live = provider !== 'demo';
  $('live-settings').hidden = !live;
  prefsForm.elements.key.value = '';
  prefsForm.elements.remember.checked = live && isRemembered(provider);
  prefsForm.elements.model.value = live ? prefs[provider] : '';
  $('key-status').textContent = live && localKey(provider) ? '已有金鑰。留空可沿用。' : '尚未設定金鑰。預設只在這個分頁期間保留。';
  $('clear-key').disabled = !live || !localKey(provider);
}
$('settings-open').addEventListener('click',() => { providerInForm(true); dialog.showModal(); });
$('settings-close').addEventListener('click',() => dialog.close());
prefsForm.elements.provider.addEventListener('change',() => providerInForm());
$('clear-key').addEventListener('click',() => {
  const provider = prefsForm.elements.provider.value;
  if (provider === 'demo') return;
  const removed = setKey(provider,'',false);
  providerInForm();
  $('key-status').textContent = removed ? '已清除此供應商的金鑰。' : '瀏覽器拒絕儲存操作，請檢查網站資料設定。';
});
prefsForm.addEventListener('submit',(e) => {
  e.preventDefault();
  const provider = prefsForm.elements.provider.value;
  const live = provider !== 'demo';
  const model = prefsForm.elements.model.value.trim();
  if (live && !modelOK(model)) { $('key-status').textContent = '請輸入有效的 API 模型 ID。'; return; }
  const value = live ? prefsForm.elements.key.value.trim() || localKey(provider) : '';
  if (live && !value) { $('key-status').textContent = '請先輸入這家供應商的 API 金鑰。'; return; }
  const ok = !live || setKey(provider,value,prefsForm.elements.remember.checked);
  prefs = {...prefs,provider,context:prefsForm.elements.context.value};
  if (live) prefs[provider] = model;
  try { localStorage.setItem(profilesKey,JSON.stringify(prefs)); } catch {}
  prefsForm.elements.key.value = '';
  updateCaption();
  dialog.close();
  message(ok ? '已套用模型與上下文設定。' : '已套用設定。瀏覽器不允許儲存金鑰，這次只保留在目前頁面。');
});

async function init() {
  locked(true);
  try {
    const list = await listSlots();
    let last;
    try { last = localStorage.getItem(activeKey); } catch {}
    const slot = list.find((s) => s.id === last) || list[0];
    if (slot) await openSlot(slot.id);
    displayHome();
    updateCaption();
    startStatus();
  } catch {
    const error = '無法初始化瀏覽器存檔。請用一般瀏覽分頁開啟 GitHub Pages 遊戲，並允許網站儲存資料。';
    message(error,true);
    startStatus(error,true);
  }
  finally { locked(false); }
}
void init();

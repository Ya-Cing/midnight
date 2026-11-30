export const regions = {
  中國: ['微信', '上海', '外灘攝影棚使用權'],
  台灣: ['LINE', '台北', '信義區攝影棚使用權'],
  日本: ['LINE', '東京', '六本木攝影棚使用權'],
  韓國: ['KakaoTalk', '首爾', '江南區攝影棚使用權'],
};

const cast = [
  ['noirlin', '林徹', '冷調燈光', '提議共用攝影棚，設備由他準備，收益平分。'],
  ['junframe', '俊也', '街頭紀實', '搭檔臨時取消，問妳願不願意先看企劃簡報。'],
  ['sundayhao', '阿皓', '生活短片', '看過妳的預告，主動提出幫忙試拍。'],
  ['riverxu', '徐河', '配樂剪輯', '想談一支以城市環境音為主的短片。'],
  ['liangstill', '梁序', '極簡棚拍', '請妳先就場地與素材使用權開條件。'],
  ['daybreakyu', '俞白', '晨光人像', '手邊有一檔新企劃，想先交換分鏡。'],
  ['monocheng', '程默', '黑白造型', '提出聯名拍攝，附上明確的撤回與授權條款。'],
  ['orbitshen', '沈岸', '城市夜景', '問妳是否想合作一組夜景企劃。'],
];

export const actions = {
  story: '自由行動', teaser: '發布 X 預告', group: '到水群發花絮',
  release: '更新付費檔案庫', collab: '確認合作', rest: '休整一回合',
  accept: '完成並領取訂製酬勞', decline: '婉拒本次委託',
};

export function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
const isText = (value, max) => typeof value === 'string' && value.length <= max;
const count = (value, min = 0, max = 10000000) =>
  Number.isSafeInteger(value) && value >= min && value <= max;
const idOK = (id) => typeof id === 'string' && /^[a-z0-9]{1,24}$/i.test(id);
const isList = (value, max, check) => Array.isArray(value) && value.length <= max && value.every(check);
const findCast = (id) => cast.find((row) => row[0] === id);

export function character(input) {
  requireThat(object(input) && idOK(input.id) && isText(input.name, 30) &&
    input.name.trim() && Object.hasOwn(regions, input.region) &&
    ['單人為主', '合作為主', '平衡'].includes(input.mode) &&
    isText(input.style, 80) && isText(input.look, 160) && isText(input.notes, 500),
  '請填寫角色卡，X ID 限英文字母與數字，最多 24 字。');
  const { id, name, region, mode, style, look, notes } = input;
  return { id, name: name.trim(), region, mode, style: style.trim(), look: look.trim(), notes: notes.trim() };
}

export function validateState(s) {
  requireThat(object(s) && s.version === 1, '存檔格式不符。');
  character(s.player);
  const validGuest = (g) => object(g) && Boolean(findCast(g.id)) && count(g.projects, 0, s.turn);
  const validLog = (e) => object(e) && count(e.turn, 0, s.turn) && isText(e.text, 300);
  requireThat(count(s.turn, 0, 100000) && count(s.followers) && count(s.cash) &&
    count(s.members) && count(s.pending, 0, 40) && count(s.risk, 0, 5) &&
    count(s.stage, 0, 2) && count(s.lastRelease, 0, s.turn) &&
    isText(s.theme, 80) && count(s.repeats, 0, s.turn) &&
    typeof s.breakthrough === 'boolean' && count(s.commission, 0, s.turn) &&
    count(s.commissionResolved, 0, s.commission) &&
    isList(s.guests, 5, validGuest) && isList(s.blocked, cast.length, (id) => Boolean(findCast(id))) &&
    new Set([...s.guests.map((g) => g.id), ...s.blocked]).size === s.guests.length + s.blocked.length &&
    object(s.channels) && ['x', 'group', 'paid', 'dm'].every((key) => isList(s.channels[key], 12, validLog)) &&
    isList(s.anchors, 12, validLog) && isList(s.rewards, 12, (entry) => isText(entry, 100)),
  '存檔的回合、名單或營運資料不完整。');
  return s;
}

export function guestInfo(id) {
  const [handle, name, style, invitation] = findCast(id);
  return { handle, name, style, invitation };
}

export function profile(s) {
  const rank = ['查無此人', '底層透明', '略有起色', '萬粉新人', '圈內熟面孔', '圈內頂流'];
  const wealth = ['勉強餬口', '略有盈餘', '穩定小康', '圈內富婆', '財富自由'];
  return {
    popularity: rank[[1, 100, 10000, 50000, 200000].filter((n) => s.followers >= n).length],
    wealth: wealth[[400, 1200, 4000, 12000].filter((n) => s.cash >= n).length],
    risk: s.risk >= 4 ? '紅燈' : s.risk >= 2 ? '黃燈' : '綠燈',
    price: s.followers >= 50000 ? 248 : s.followers >= 1000 ? 98 : 38,
  };
}

function record(log, turn, text) {
  log.push({ turn, text });
  if (log.length > 12) log.shift();
}

function invite(s, amount, random) {
  const candidates = cast.filter(([id]) => !s.blocked.includes(id) && !s.guests.some((g) => g.id === id));
  for (let i = 0; i < amount && s.guests.length < 5 && candidates.length; i++) {
    const [[id, name, , invitation]] = candidates.splice(Math.floor(random() * candidates.length), 1);
    s.guests.push({ id, projects: 0 });
    record(s.channels.dm, s.turn, `@${id}・${name}｜${invitation}`);
  }
}

export function commission(s) {
  if (!s.commission || s.commission === s.commissionResolved) return '目前沒有新委託。檔案庫累積會員後，可能收到品牌或金主提案。';
  return `付費會員邀請妳製作一支「城市夜景 × 幕後紀錄」短片，構圖與合作對象由妳決定。酬勞是${regions[s.player.region][2]}。請在遊戲中安排一次檔案庫更新後交件，也可直接婉拒。`;
}

function start(input) {
  const player = character(input);
  return {
    version: 1, player, turn: 0, followers: 0, cash: 240, members: 0,
    pending: 0, risk: 0, stage: 0, lastRelease: 0, theme: '', repeats: 0,
    breakthrough: false, commission: 0, commissionResolved: 0, guests: [], blocked: [],
    channels: { x: [], group: [], paid: [], dm: [] }, anchors: [], rewards: [],
  };
}

function hook(s) {
  if (!s.breakthrough) return '妳可以先發布一則預告，或去公共水群放出花絮。';
  const dm = s.channels.dm.at(-1);
  if (dm?.turn === s.turn) return dm.text;
  if (s.risk >= 4) return 'X 曝光受到限制。休整一回合，或回檔案庫更新近況。';
  if (s.commission > s.commissionResolved) return '檔案庫有一份新委託，手機裡可以查看條件。';
  if (s.stage === 1) return '有人在預告下詢問後續。要把花絮放到水群嗎？';
  if (s.stage === 2) return '水群有人開始問入群方式。檔案庫更新後才會結算這波引流。';
  return '下一則預告要延續這次的風格，還是換個題材？';
}

export function advance(state, input, random = Math.random) {
  requireThat(object(input) && typeof input.kind === 'string', '無法辨識這個操作。');
  if (input.kind === 'start') {
    requireThat(state === null, '本局已開場。');
    const s = start(input.player);
    return { state: s, event: `${regions[s.player.region][1]}入夜，妳的 X 帳號剛建立。${s.player.name}檔案庫還空著，私信裡也沒有合作邀約。手邊有 240 USDT，今晚先從哪裡開始？`, hook: hook(s) };
  }
  const s = structuredClone(validateState(state));
  if (input.kind === 'block') {
    const id = isText(input.target, 25) ? input.target.toLowerCase().replace(/^@/, '') : '';
    requireThat(s.guests.some((g) => g.id === id), '合作名單中找不到這個 X ID。');
    s.guests = s.guests.filter((g) => g.id !== id);
    s.blocked.push(id);
    s.channels.dm = s.channels.dm.filter((e) => !e.text.startsWith(`@${id}・`));
    record(s.anchors, s.turn, `永久移除 @${id}。`);
    return { state: s, event: `已封鎖 @${id}。`, hook: '', system: true };
  }
  requireThat(Object.hasOwn(actions, input.kind) && isText(input.text, 1200), '行動說明最多 1200 字。');
  const detail = input.text.trim();
  requireThat(input.kind !== 'story' || detail, '請輸入妳想採取的行動。');
  s.turn++;
  let event;
  switch (input.kind) {
    case 'teaser': {
      const theme = (detail || s.player.style || '日常人像').slice(0, 80);
      s.repeats = theme === s.theme ? s.repeats + 1 : 1;
      s.theme = theme;
      const reach = Math.min(80 + Math.floor(s.followers * 0.05), 5000);
      const gained = Math.max(1, Math.round(reach * (s.risk >= 4 ? 0.15 : 1) / s.repeats));
      s.followers += gained;
      s.pending = Math.min(40, Math.ceil(gained * 0.05));
      s.stage = 1;
      event = `X 上線了一則「${theme}」預告，新增 ${gained} 位追蹤者。這一回合沒有付費收入。`;
      record(s.channels.x, s.turn, event);
      break;
    }
    case 'group':
      event = s.stage ? '水群開始討論這則花絮，有幾位群友問起檔案庫的入群方式。' : '第一則花絮引來幾句回覆。帶著 X 預告回來，才有機會把興趣轉為訂閱。';
      if (s.stage) s.stage = 2;
      record(s.channels.group, s.turn, event);
      break;
    case 'release': {
      const added = s.stage === 2 ? s.pending : 0;
      const income = added * profile(s).price;
      s.cash += income;
      s.members += added;
      s.pending = 0;
      s.stage = 0;
      s.risk = Math.max(0, s.risk - 1);
      s.lastRelease = s.turn;
      event = `檔案庫已更新。新增 ${added} 名付費會員，本回合入帳 ${income} USDT。`;
      record(s.channels.paid, s.turn, event);
      if (added && s.commission === s.commissionResolved) s.commission = s.turn;
      break;
    }
    case 'collab': {
      const guest = s.guests.find((g) => g.id === input.target);
      requireThat(guest, '請先從合作名單選擇邀約對象。');
      requireThat(s.cash >= 80, '場地與器材預算需要 80 USDT。');
      s.cash -= 80;
      guest.projects++;
      event = `妳與 @${guest.id} 確認分鏡、授權及拍攝邊界，完成一次預錄合作。籌備支出 80 USDT。`;
      record(s.channels.dm, s.turn, event);
      break;
    }
    case 'rest':
      s.risk = Math.max(0, s.risk - 2);
      event = '妳留了一回合整理素材、確認行程，社群警戒下降。';
      break;
    case 'accept':
      requireThat(s.commission > s.commissionResolved, '目前沒有待處理的委託。');
      requireThat(s.lastRelease > s.commission, '請先用「更新付費檔案庫」安排委託作品交付。');
      s.commissionResolved = s.commission;
      event = `委託確認完成。妳獲得${regions[s.player.region][2]}。`;
      s.rewards.push(regions[s.player.region][2]);
      if (s.rewards.length > 12) s.rewards.shift();
      record(s.channels.paid, s.turn, event);
      break;
    case 'decline':
      requireThat(s.commission > s.commissionResolved, '目前沒有待處理的委託。');
      s.commissionResolved = s.commission;
      event = '妳婉拒了這次委託。';
      record(s.channels.paid, s.turn, event);
      break;
    default:
      event = `妳決定：${detail.slice(0, 240)}`;
  }
  if (['teaser', 'group'].includes(input.kind)) {
    if (!s.breakthrough) {
      invite(s, 1 + Math.floor(random() * 2), random);
      s.breakthrough = true;
    } else if (s.turn % 3 === 0 || (!s.guests.length && s.blocked.length)) {
      invite(s, 1, random);
    }
  }
  if (s.members && s.turn - s.lastRelease > 4 && input.kind !== 'rest' && input.kind !== 'decline') {
    s.risk = Math.min(5, s.risk + 1);
  }
  if (s.turn % 6 === 0 && s.cash >= 30 && input.kind !== 'decline') {
    s.cash -= 30;
    event += ' 本回合另有 30 USDT 的道具及器材維護支出。';
  }
  record(s.anchors, s.turn, event.slice(0, 300));
  return { state: s, event, hook: hook(s) };
}

export function validateSave(save) {
  requireThat(object(save) && save.version === 1 &&
    isList(save.history, 150, (item) => object(item) && count(item.turn) &&
      isText(item.action, 1300) && isText(item.narration, 5000) &&
      isText(item.event, 400) && isText(item.hook, 400)), '無法讀取這份存檔。');
  validateState(save.state);
  requireThat(save.history.length && save.history.at(-1).turn === save.state.turn &&
    save.history.every((item, i) => item.turn <= save.state.turn &&
      (!i || item.turn >= save.history[i - 1].turn)), '存檔回合與紀錄不一致。');
  return save;
}

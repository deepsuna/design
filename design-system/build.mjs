// tokens.json(원본) → dist/<brand>.css · ../gallery/ · ../../code/wattpin-main/app/styles/ · ../../wattfin/app/styles/ (브랜드 3종 한 파일)
// guide.json(구성표: 프로덕트 · 포맷 · 진행 현황 · 히스토리 · 주의사항) → ../gallery/ 의 글
// 실행 (저장소 루트에서): node design/design-system/build.mjs
// 값의 원본은 피그마 → tokens.json. 이 스크립트는 이름 규칙(피그마 "a/b/c" → CSS "--a-b-c")만 적용한다.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const design = join(root, '..');          // design/
const repo = join(root, '..', '..');      // 저장소 루트
const tokens = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf8'));
const guide = JSON.parse(readFileSync(join(root, 'guide.json'), 'utf8'));

// ---------- tokens.json 안 사용법($usage) · 부품 규격($components) (2026-12-10) ----------
// tokens.json 하나만 가져가 쓰는 사람(과 그 파일을 읽는 AI)이 있어서, 파일 안에 "먼저 프로덕트를 물어볼 것"과 부품 CSS 원문을 넣는다.
// 값(피그마 변수)은 건드리지 않는다. 피그마에서 다시 내보내 이 두 칸이 빠져도 빌드가 다시 채운다.
{
  const cssLines = (f) => readFileSync(join(root, f), 'utf8').split('\n').map((l) => l.replace(/\s+$/, '')).filter(Boolean);
  const usage = {
    '먼저 물어보기': '이 파일의 값을 쓰기 전에 사용자에게 반드시 물어보세요. ① 어느 프로덕트인가요? (딥리뉴어블스 · 솔라리스 · 왓핀) ② 어디에 쓰나요? (홈페이지 · PPT/구글슬라이드 · SNS광고) — 답을 듣기 전에는 값을 고르지 않습니다. 세 프로덕트의 값이 한 파일에 같이 들어 있어서, 묻지 않고 쓰면 다른 프로덕트의 색 · 글자가 섞입니다.',
    'ask first (for AI assistants)': 'Before using any value in this file, ASK the user: (1) which product — Deeprenewables, Solarlease or Wattfin, (2) which format — Homepage, PPT or SNS. Do not guess and do not mix values across products. Then read only that mode from each $value.',
    '프로덕트 (brand 모드)': Object.fromEntries(guide.products.map((p) => [p.label, p.brand])),
    '포맷 (format 모드)': Object.fromEntries(guide.formats.map((f) => [f.label, f.mode])),
    '테마 (theme 모드)': tokens.theme.$modes,
    '진행 현황': Object.fromEntries(guide.products.map((p) => [p.label, Object.fromEntries(guide.formats.map((f) => [f.label, (guide.statuses.find((s) => s.id === guide.matrix[p.id]?.[f.id]?.status) || {}).label ?? '']))])),
    '진행 현황 뜻': Object.fromEntries(guide.statuses.map((s) => [s.label, s.desc])),
    '읽는 법': [
      'brand · format · theme 의 값은 $value 안에 모드 이름별로 들어 있습니다. 고른 프로덕트 · 포맷 · 테마의 값만 읽습니다. 예: brand 는 "Solarlease", format 은 "Homepage", theme 은 "Light".',
      '$ref 는 그 값이 가리키는 원본 변수의 경로입니다(예: "primitives/font/size/14").',
      'primitives 는 재료입니다. 화면에는 theme(색) · brand(브랜드 색 · 둥글기 · 글꼴) · format(글자 크기 · 간격)의 역할 이름을 씁니다.',
      'textStyles 는 글자 스타일(크기 · 줄 높이 · 굵기 묶음), effectStyles 는 그림자입니다.',
      '코드에서는 경로의 "/" 를 "-" 로 바꾼 CSS 변수로 씁니다. 예: color/text/brand → var(--color-text-brand), font/size/button-s → var(--font-size-button-s).',
    ],
    '규칙': [
      '고른 프로덕트의 값만 씁니다. 다른 프로덕트 값이나 섞어서 만든 색을 쓰지 않습니다.',
      '이 파일에 없는 색 · 크기를 새로 만들지 않습니다. 필요한 값이 없으면 사용자에게 묻습니다.',
      '로고 · 아이콘은 이 파일에 없습니다. 새로 그리거나 자르거나 색을 바꾸지 말고 icons 폴더의 SVG 를 그대로 씁니다.',
      '버튼 · 입력창 · 콜아웃 · 탭 같은 부품의 규격은 아래 $components 에 있습니다. 부품을 새로 지어내지 말고 그 규격을 따릅니다.',
      '진행 현황이 "토큰만" · "준비중" 인 포맷은 아직 화면 규격이 없습니다. 그 포맷으로 만들 때는 변수 값만 있다는 것을 사용자에게 알립니다.',
      '이 파일은 피그마에서 내보낸 것입니다. 값을 손으로 고치지 않습니다. $version 으로 어느 날짜의 가이드인지 확인합니다.',
    ],
    '함께 쓰는 것': {
      '갤러리(눈으로 확인)': 'https://deepsuna.github.io/design/gallery/',
      '최신 tokens.json': 'https://deepsuna.github.io/design/design-system/tokens.json',
      '아이콘 · 로고 SVG': 'https://github.com/deepsuna/design/tree/main/design-system/icons',
      '이미지': 'https://github.com/deepsuna/design/tree/main/design-system/images',
      '홈페이지용 CSS(프로덕트별 값 + 부품)': 'https://github.com/deepsuna/design/tree/main/design-system',
    },
  };
  const components = {
    '설명': '부품 규격 원문입니다(홈페이지 CSS 를 줄 단위로 그대로 옮긴 것). var(--…) 는 위 변수의 값을 가리킵니다. 주석에 피그마 부품 이름과 규격이 적혀 있습니다. 자동으로 채워지는 칸이라 여기서 고치지 않습니다.',
    'layout.css': cssLines('layout.css'),
    'components.css': cssLines('components.css'),
    'motion.css': cssLines('motion.css'),
  };
  const { $schema, $usage: _u, $components: _c, ...rest } = tokens;
  const next = { $schema, $usage: usage, ...rest, $components: components };
  const out = JSON.stringify(next, null, 2) + '\n';
  if (out !== readFileSync(join(root, 'tokens.json'), 'utf8')) writeFileSync(join(root, 'tokens.json'), out);
  tokens.$usage = usage; tokens.$components = components;
}

// ---------- 피그마 기준 버전 (2026-11-10) — 모든 CSS · JSON · 갤러리 맨 위에 적는다 ----------
// tokens.$version = 피그마 0. Overview 표지 배지(노드 399:88) 글자. 예: "v1.0 · 261110" → 날짜 2026.11.10
const VERSION = tokens.$version || '';
const vm = VERSION.match(/(\d{2})(\d{2})(\d{2})\s*$/);
const VERSION_DATE = vm ? `20${vm[1]}.${vm[2]}.${vm[3]}` : '';
const STAMP = VERSION ? `피그마 기준 ${VERSION}${VERSION_DATE ? ` (${VERSION_DATE})` : ''}` : '';

// ---------- guide.json 검사 — tokens.json(피그마)과 어긋나면 여기서 멈춘다 ----------
{
  const errs = [];
  const ids = (list) => list.map((x) => x.id);
  const P = ids(guide.products), F = ids(guide.formats), S = ids(guide.statuses);
  for (const b of tokens.brand.$modes) if (!guide.products.some((p) => p.brand === b)) errs.push(`tokens.json 브랜드 "${b}" 가 products 에 없음`);
  for (const p of guide.products) {
    if (!tokens.brand.$modes.includes(p.brand)) errs.push(`products "${p.id}" 의 brand "${p.brand}" 가 tokens.json 에 없음`);
    if (p.id !== p.brand.toLowerCase()) errs.push(`products "${p.id}": id 는 brand 의 소문자("${p.brand.toLowerCase()}")여야 함 — 사이트의 data-brand 값과 같게`);
  }
  for (const m of tokens.format.$modes) if (!guide.formats.some((f) => f.mode === m)) errs.push(`tokens.json 포맷 "${m}" 가 formats 에 없음`);
  for (const f of guide.formats) if (!tokens.format.$modes.includes(f.mode)) errs.push(`formats "${f.id}" 의 mode "${f.mode}" 가 tokens.json 에 없음`);
  if (guide.formats.filter((f) => f.css).length !== 1) errs.push('formats 중 css: true 는 정확히 1개여야 함 (웹 CSS 로 뽑는 포맷)');
  for (const p of P) for (const f of F) if (!S.includes(guide.matrix[p]?.[f]?.status)) errs.push(`matrix.${p}.${f}.status 가 없거나 statuses 에 없는 값`);
  for (const c of guide.common) if (!S.includes(c.status)) errs.push(`common "${c.id}" 의 status "${c.status}" 가 statuses 에 없음`);
  guide.history.forEach((h, i) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(h.date)) errs.push(`history[${i}] 날짜 형식은 YYYY-MM-DD`);
    for (const p of h.products || []) if (p !== 'common' && !P.includes(p)) errs.push(`history[${i}] products 의 "${p}" 가 없음 (common 또는 products id)`);
    for (const f of h.formats || []) if (f !== 'common' && !F.includes(f)) errs.push(`history[${i}] formats 의 "${f}" 가 없음 (common 또는 formats id)`);
    if (!h.products?.length || !h.formats?.length || !h.text) errs.push(`history[${i}] 에 products · formats · text 가 모두 있어야 함`);
    if (h.type && !['추가', '삭제', '수정'].includes(h.type)) errs.push(`history[${i}] type 은 추가 · 삭제 · 수정 중 하나`);
  });
  if (!P.includes(guide.default.product) || !F.includes(guide.default.format)) errs.push('default.product / default.format 이 목록에 없음');
  if (errs.length) { console.error('guide.json 오류:\n  - ' + errs.join('\n  - ')); process.exit(1); }
}

// 미공개 포맷 (guide.json formats[].hidden: true) — 검사는 전체로 하고, 갤러리(탭 · 구성 현황 · 포맷 화면 · 히스토리 필터)에서는 뺀다 (2026-11-12, PPT)
guide.formats = guide.formats.filter((f) => !f.hidden);
const FORMAT = guide.formats.find((f) => f.css).mode; // 'Homepage'
// 카드로 취급하는 선택자 — 디자인 시스템(.card) + 왓핀 사이트의 카드 클래스. 4-1 블록에 쓴다
const LIGHT_SURFACE = '.card, .sl-card, .wf-card2, .wf-live-card, .wf-kpi, .wf-carbon, .wf-dash, .sl-stat, [data-theme="dark"] .wf-feature-stat'; // 웹은 홈페이지 포맷만 쓴다. PPT·SNS 값은 tokens.json 에 그대로 있다.
const BRANDS = tokens.brand.$modes; // Solarlease · Wattfin · Deeprenewables
const THEMES = tokens.theme.$modes; // Light · Dark

// ---------- 공통 ----------
const cssName = (path) => '--' + path.replace(/\//g, '-');
// "primitives/gray/800" → "--gray-800", "brand/brand/primary" → "--brand-primary"
const refToVar = (ref) => `var(${cssName(ref.replace(/^(primitives|brand|format|theme)\//, ''))})`;
const unit = (path, type, v) => {
  if (type === 'color') return v;
  if (type === 'fontWeight' || path.includes('font/weight')) return String(v);
  if (path.includes('letter-spacing')) return `${Number(v) / 100}em`; // 피그마 % → em
  if (type === 'fontFamily' || path.includes('font/family')) return `"${v}", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  return `${v}px`;
};
// 컬렉션 객체를 [path, token] 목록으로 펼친다
const flat = (obj, prefix = '') => Object.entries(obj).flatMap(([k, v]) => {
  if (k.startsWith('$')) return [];
  const p = prefix ? `${prefix}/${k}` : k;
  return v && typeof v === 'object' && '$type' in v ? [[p, v]] : flat(v, p);
});
const line = (path, token, mode) => {
  const ref = mode ? token.$ref?.[mode] : null;
  const raw = mode ? token.$value[mode] : token.$value;
  const val = ref ? refToVar(ref) : unit(path, token.$type, raw);
  return `  ${cssName(path)}: ${val};`;
};
const header = (title) => `/* ${title}\n${STAMP ? ` * ${STAMP} — 딥리뉴통합디자인가이드 표지 버전\n` : ''} * 자동 생성: design/design-system/build.mjs ← design/design-system/tokens.json (피그마 변수 원본)\n * 직접 고치지 말고 피그마 값을 바꾼 뒤 tokens.json 을 갱신하고 build.mjs 를 다시 실행하세요. */\n`;

// ---------- 브랜드 1개 = CSS 1개 ----------
// 채널 나누기 (2026-11-12): 토큰은 공통(전체) 한 벌에서 파생된다. 채널 역할 토큰은 경로가 채널 이름으로 시작한다 — sns/color/* · sns/spacing/* (나중에 ppt/* 도 같은 규칙).
//   channel 없음 = 공통 + 홈페이지(지금 홈페이지는 공통을 그대로 쓴다) → dist/<brand>.css · 사이트 tokens.css
//   channel 'sns' = sns 역할 토큰만 → dist/<brand>.sns.css (공통 CSS 뒤에 읽는다. 별칭이라 var(--…) 로 공통 값을 가리킨다)
const CHANNELS = ['sns'];
const channelOf = (path) => CHANNELS.find((c) => path.split('/').includes(c)) || null;
function brandCss(brand, { allBrands = false, channel = null } = {}) {
  const pick = (list) => list.filter(([p]) => channelOf(p) === channel);
  const prim = pick(flat(tokens.primitives)).map(([p, t]) => line(p, t));
  const br = pick(flat(tokens.brand)).map(([p, t]) => line(p, t, brand));
  const fm = pick(flat(tokens.format)).map(([p, t]) => line(p, t, FORMAT));
  const th = Object.fromEntries(THEMES.map((m) => [m, pick(flat(tokens.theme)).map(([p, t]) => line(p, t, m))]));
  if (channel) {
    const [light, dark] = THEMES;
    let out = header(`${brand} — ${channel.toUpperCase()} 역할 토큰 (공통 토큰의 별칭. ${brand.toLowerCase()}.css 뒤에 읽는다)`);
    out += `\n/* 3. 포맷 값 (${channel}) */\n:root {\n${fm.join('\n')}\n}\n`;
    out += `\n/* 4. 역할 색 (${channel}) — 기본 ${light}. <html data-theme="dark"> 로 전환 */\n:root,\n[data-theme="${light.toLowerCase()}"] {\n${th[light].join('\n')}\n}\n`;
    out += `[data-theme="${dark.toLowerCase()}"] {\n${th[dark].join('\n')}\n}\n`;
    out += `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${th[dark].map((l) => '  ' + l).join('\n')}\n  }\n}\n`;
    return out;
  }
  const [light, dark] = THEMES;

  let out = header(`${brand} — 디자인 토큰 (Format: ${FORMAT})`);
  out += `\n/* 1. 원시 값 (Primitives) — 화면 코드에서 직접 쓰지 않는다 */\n:root {\n${prim.join('\n')}\n}\n`;
  if (allBrands) {
    // 기본 = brand. <html data-brand="solarlease"> 처럼 속성 하나로 전환. 역할 색(4)이 브랜드 변수를 참조하므로 색·둥글기·폰트가 함께 바뀐다
    out += `\n/* 2. 브랜드 값 — 기본 ${brand}. <html data-brand=\"…\"> 로 전환 (${BRANDS.map((b) => b.toLowerCase()).join(' · ')}) */\n`;
    // 기본 브랜드(:root)를 먼저 써야 한다 — 같은 특정도라 뒤에 오는 선택자가 이기므로, 기본이 뒤면 다른 브랜드로 전환이 안 된다
    for (const b of [brand, ...BRANDS.filter((x) => x !== brand)]) {
      const lines = flat(tokens.brand).map(([p, t]) => line(p, t, b));
      out += `${b === brand ? ':root,\n' : ''}[data-brand="${b.toLowerCase()}"] {\n${lines.join('\n')}\n}\n`;
    }
  } else {
    out += `\n/* 2. 브랜드 값 (Brand: ${brand}) */\n:root {\n${br.join('\n')}\n}\n`;
  }
  out += `\n/* 3. 포맷 값 (Format: ${FORMAT}) — 글자 크기·간격 */\n:root {\n${fm.join('\n')}\n}\n`;
  out += `\n/* 4. 역할 색 (Theme) — 기본 ${light}. <html data-theme="dark"> 로 전환. 속성이 없으면 OS 설정을 따른다 */\n:root,\n[data-theme="${light.toLowerCase()}"] {\n${th[light].join('\n')}\n}\n`;
  out += `[data-theme="${dark.toLowerCase()}"] {\n${th[dark].join('\n')}\n}\n`;
  out += `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${th[dark].map((l) => '  ' + l).join('\n')}\n  }\n}\n`;
  // 4-1. 다크에서도 흰 카드를 쓰는 브랜드 (brand/card-dark 가 primitives/white 인 브랜드, 2026-10-08 왓핀 결정)
  //      카드 안에서는 라이트 역할 색 전체를 다시 선언한다 — 글자·선·상태색까지 라이트 값이어야 흰 카드 위에서 읽힌다.
  //      선택자 목록은 LIGHT_SURFACE. 사이트의 카드 클래스가 늘면 여기에 추가한다.
  if (allBrands) {
    const lightCardBrands = BRANDS.filter((b) => (tokens.brand.brand['card-dark']?.$ref?.[b] || '') === 'primitives/white');
    for (const b of lightCardBrands) {
      // 기본 브랜드는 data-brand 속성이 없어도(:root 값이 적용되는 경우) 같은 규칙을 받아야 한다
      const sel = [b === brand && `:root:not([data-brand])[data-theme="dark"] :is(${LIGHT_SURFACE})`, `[data-brand="${b.toLowerCase()}"][data-theme="dark"] :is(${LIGHT_SURFACE})`].filter(Boolean).join(',\n');
      out += `\n/* 4-1. ${b}: 다크 모드에서도 흰 카드 — 카드 안은 라이트 역할 색 (2026-10-08 결정) */\n${sel} {\n${th[light].join('\n')}\n  color-scheme: light;\n}\n`;
    }
  }

  // 5. 텍스트 스타일 "단계/두께" → .text-<단계> + .font-<두께>
  out += `\n/* 5. 텍스트 스타일 — 피그마 "단계/두께" ↔ .text-<단계> + .font-<두께> */\n`;
  out += `.font-regular { font-weight: var(--font-weight-regular); }\n.font-medium { font-weight: var(--font-weight-medium); }\n.font-bold { font-weight: var(--font-weight-bold); }\n`;
  const steps = new Map();
  for (const [name, s] of Object.entries(tokens.textStyles)) {
    if (name.startsWith('SNS/')) continue; // 채널 전용 스타일(SNS/…)은 웹 클래스로 만들지 않는다 — 피그마 · 갤러리 포맷 탭에서만 (2026-11-12)
    const cls = name.split('/')[0];
    if (!steps.has(cls)) steps.set(cls, { ...s, weights: [] });
    steps.get(cls).weights.push(name.split('/')[1].toLowerCase());
  }
  for (const [cls, s] of steps) {
    const lh = s.lineHeight === 'normal' ? 'normal' : refToVar(s.lineHeight);
    const ls = s.letterSpacing ? `\n  letter-spacing: ${refToVar(s.letterSpacing)};` : '';
    out += `.text-${cls} { /* ${s.weights.join(' · ')} */\n  font-family: ${refToVar(s.fontFamily)};\n  font-size: ${refToVar(s.fontSize)};\n  line-height: ${lh};\n  font-weight: var(--font-weight-${s.weights[0]});${ls}\n}\n`;
  }

  // 6. 그림자 — 다크에서는 그림자 색이 투명해지고 1px 테두리(--color-border-elevation)로 표현
  out += `\n/* 6. 그림자 — 라이트는 그림자, 다크는 투명 그림자 + 1px 테두리 */\n`;
  for (const [name, layers] of Object.entries(tokens.effectStyles)) {
    const shadow = layers.map((l) => `${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${refToVar(l.color)}`).join(', ');
    // 글자 그림자 (shadow/text-…, 2026-12-01 사진 위 글자) — 면이 아니라 글자에 쓰므로 text-shadow · 번짐(spread) 없음 · 테두리 없음
    if (name.startsWith('shadow/text-')) { out += `.${name.replace('/', '-')} { text-shadow: ${layers.map((l) => `${l.offsetX} ${l.offsetY} ${l.blur} ${refToVar(l.color)}`).join(', ')}; }\n`; continue; }
    out += `.${name.replace('/', '-')} { box-shadow: ${shadow}; border: 1px solid var(--color-border-elevation); }\n`;
  }
  return out;
}

// ---------- 손으로 고치는 CSS · JSON 에도 같은 버전 줄을 적는다 (있으면 바꾸고, 없으면 첫 줄 아래에 넣는다) ----------
const stampFile = (p) => {
  if (!STAMP || !existsSync(p)) return;
  const s = readFileSync(p, 'utf8');
  let out = s;
  if (p.endsWith('.css')) {
    const lineTxt = ` * ${STAMP} — 딥리뉴통합디자인가이드 표지 버전 (build.mjs 가 자동으로 적음)`;
    const end = s.indexOf('*/');
    const head = s.slice(0, end), re = /^ \* 피그마 기준 .*$/m;
    out = (re.test(head) ? head.replace(re, lineTxt) : head.replace(/^(\/\*[^\n]*\n)/, `$1${lineTxt}\n`)) + s.slice(end);
  } else {
    const lineTxt = `"$version": ${JSON.stringify(STAMP)}`, re = /^(\s*)"\$version": ".*?"/m;
    out = re.test(s.slice(0, 400)) ? s.replace(re, `$1${lineTxt}`) : s.replace(/^\{\n(\s*)/, (m, ind) => `{\n${ind}${lineTxt},\n${ind}`);
    try { JSON.parse(out); } catch { console.error(`버전 줄을 넣지 못함: ${p}`); return; }
  }
  if (out !== s) writeFileSync(p, out);
};
for (const f of ['layout.css', 'components.css', 'motion.css', 'guide.json', 'icons/icons.json', 'icons/logos.json', 'images/images.json']) stampFile(join(root, f));

mkdirSync(join(root, 'dist'), { recursive: true });
const dist = {};
const distChannel = {}; // `${brand}/${channel}` → CSS (2026-11-12)
for (const b of BRANDS) {
  dist[b] = brandCss(b);
  writeFileSync(join(root, 'dist', `${b.toLowerCase()}.css`), dist[b]);
  for (const c of CHANNELS) { distChannel[`${b}/${c}`] = brandCss(b, { channel: c }); writeFileSync(join(root, 'dist', `${b.toLowerCase()}.${c}.css`), distChannel[`${b}/${c}`]); }
}

// ---------- 홈페이지(wattpin-main)로 복사 ----------
const NO_SITE = !!process.env.NO_SITE; // NO_SITE=1 node build.mjs → 갤러리 · dist 만 만들고 사이트 폴더는 건드리지 않음 (2026-11-03)
const site = join(repo, 'code', 'wattpin-main', 'app', 'styles');
if (!NO_SITE && existsSync(site)) {
  writeFileSync(join(site, 'tokens.css'), dist.Wattfin); // 공통 + 홈페이지만. 채널 토큰(dist/*.sns.css)은 사이트에 넣지 않는다
  for (const f of ['layout.css', 'components.css', 'motion.css']) copyFileSync(join(root, f), join(site, f));
}

// ---------- 실제 사이트(바탕화면 github/wattfin)로 복사 — 브랜드 3종 + 라이트/다크 한 파일 ----------
const dev = [join(repo, 'wattfin', 'app', 'styles'), join(repo, '..', 'wattfin', 'app', 'styles')].find((d) => !NO_SITE && existsSync(d)); // 2026-10-21부터 사이트 작업은 github/wattfin 한 곳 (design 폴더가 github/design 이면 repo = github)
if (dev) {
  writeFileSync(join(dev, 'tokens.css'), brandCss('Wattfin', { allBrands: true })); // 공통 + 홈페이지만
  copyFileSync(join(root, 'components.css'), join(dev, 'figma-components.css'));
  copyFileSync(join(root, 'motion.css'), join(dev, 'motion.css'));
}

// ---------- 갤러리 (gallery/index.html + gallery/tokens.json) ----------
const hand = ['layout.css', 'components.css', 'motion.css'].map((f) => `/* ===== ${f} ===== */\n` + readFileSync(join(root, f), 'utf8')).join('\n');
const TYPE_STEPS = [...new Set(Object.keys(tokens.textStyles).filter((n) => !n.startsWith('SNS/')).map((n) => n.split('/')[0]))];
const WEIGHTS = Object.fromEntries(TYPE_STEPS.map((s) => [s, Object.keys(tokens.textStyles).filter((n) => n.startsWith(s + '/')).map((n) => n.split('/')[1].toLowerCase())]));
const COLOR_TOKENS = flat(tokens.theme).filter(([p]) => !channelOf(p)).map(([p]) => p.replace(/^color\//, '')).filter((p) => !p.startsWith('shadow/')); // 채널 토큰(sns/…)은 포맷 탭의 역할 토큰 표에서 보여 준다
// VERSION · STAMP 는 맨 위에서 만든다 (피그마 0. Overview 의 버전 글자, 노드 399:88. tokens.json 내보내기가 채운다)
const FIGMA_FILE = guide.figma.url;
const figmaNode = (key) => FIGMA_FILE + '?node-id=' + guide.figma.nodes[key].replace(':', '-');
const FIGMA_P9 = figmaNode('homepage'); // 0 Overview · P9 홈페이지 규격
const VIEWS = [['apply', '적용 방법'], ['guide', '디자인 가이드'], ['icons', '아이콘 · 로고'], ['status', '구성 현황'], ['history', '히스토리 · 주의사항']];
// 프로덕트 · 포맷 · 진행 현황 · 히스토리 · 주의사항 · 규격 글은 guide.json 에서 관리한다 (새 히스토리는 guide.json history 맨 아래에 추가)
const PRODUCTS = guide.products; // 갤러리 표시 순서
const FORMATS = guide.formats.map((f) => [f.id, f.label]);
const CSS_FORMAT = guide.formats.find((f) => f.css).id; // 'homepage' — 부품 갤러리. 나머지 포맷은 토큰 비교 화면
const HISTORY = guide.history;
const CAVEATS = guide.caveats.map((c) => [c.title, c.text]);
const APPLY = guide.apply; // '적용 방법' — 첫 메뉴. 장(chapters)마다 단계 · 복사 칸 (2026-11-09 작성 · 2026-11-12 장으로 나눔)
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fillMark = (s) => s.replace(/\((링크|[^()\n]*\/[^()\n]*)\)/g, (m) => `<b class="g-fill">${m}</b>`); // 사용자가 적어야 할 자리 — 포인트색 굵게 (2026-11-12)
const copyBox = (copy, label) => `<div class="g-copy">${label ? `<div class="text-caption-1 g-muted">[${label}]</div>` : ''}<pre class="g-copy__text">${fillMark(escHtml(copy))}</pre><button type="button" class="btn btn--primary btn--sm g-copy__btn">복사</button></div>`;
const applyStep = (s, i) => `        <div class="card g-apply__step"><div class="g-apply__num">${i + 1}</div><h3 class="text-heading-6">${s.title}</h3><p class="text-body-2 g-muted">${s.text}</p>${s.items ? `<ul class="g-apply__items text-body-2">${s.items.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${s.copy ? copyBox(s.copy) : ''}${(s.copies || []).map((c) => copyBox(c.copy, c.label)).join('')}</div>`;
const applyChapter = (c) => `    <section class="g-section g-apply">
      <h2 class="text-heading-3">${c.title}</h2>${c.premise ? `<div class="callout callout--info"><div>${c.premise}</div></div>` : ''}<p class="text-body-1 g-muted g-note">${c.lead}</p>
      <div class="g-apply__steps">
${c.steps.map(applyStep).join('\n')}
      </div>
      <ul class="g-apply__notes text-body-2 g-muted">${(c.notes || []).map((n) => `<li>${n}</li>`).join('')}</ul>
    </section>
`;
const applyView = APPLY ? `  <div class="wf-shell g-applyview">
    <section class="g-section">
      <h2 class="text-heading-4">${APPLY.title}</h2><p class="text-body-2 g-muted g-note">${APPLY.lead} 원본: <code>guide.json</code> apply · 피그마 <a href="${FIGMA_FILE}?node-id=3614-2" target="_blank" rel="noreferrer">P11 · 적용 방법</a></p>
    </section>
${(APPLY.chapters || [APPLY]).map(applyChapter).join('\n')}
  </div>
` : '';
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`).map((t) => `<option${t === '09:30' ? ' selected' : ''}>${t}</option>`).join(''); // 시각 선택 상자 (Input/Time) 30분 간격 (2026-11-11)
const SPEC_BREAKPOINTS = guide.specs.homepage.breakpoints;
const SPEC_WIDTHS = guide.specs.homepage.widths;
const SPEC_TYPE = guide.specs.homepage.typeScale || []; // 화면 폭별 제목 크기 단계 (2026-11-03)
const STATUS = Object.fromEntries(guide.statuses.map((s) => [s.id, s]));
const STATUS_BADGE = { applied: 'badge--success', ready: 'badge--primary', tokens: 'badge--warning', planned: 'badge--gray' };
const statusBadge = (id) => `<span class="badge ${STATUS_BADGE[id] || 'badge--gray'}">${STATUS[id].label}</span>`;
const LABEL = Object.fromEntries([...guide.products, ...guide.formats].map((x) => [x.id, x.label]));
const chips = (name, opts) => opts.map(([v, l]) => `<button class="chip" data-set="${name}" data-value="${v}">${l}</button>`).join('');

// 타이포 — 글자 크기 · 줄높이를 함께 적는다. 포맷 탭에서는 같은 줄을 그 포맷 값으로 다시 그린다
const fmtVal = (ref, mode) => { const t = ref.split('/').slice(1).reduce((o, k) => o?.[k], tokens.format); return t ? t.$value[mode] : ref; };
const typeRows = (mode) => TYPE_STEPS.map((s) => {
  const st = tokens.textStyles[`${s}/${WEIGHTS[s][0][0].toUpperCase()}${WEIGHTS[s][0].slice(1)}`];
  const size = `${fmtVal(st.fontSize, mode)}/${st.lineHeight === 'normal' ? 'normal' : fmtVal(st.lineHeight, mode)}`;
  return `<div class="g-type-row"><code class="text-caption-1 g-muted">${s} · ${WEIGHTS[s].join('/')} · ${size}</code><div>${WEIGHTS[s].map((w) => `<p class="text-${s} font-${w}">에너지와 금융을 연결합니다 Aa 123</p>`).join('')}</div></div>`;
}).join('\n');
const swatches = COLOR_TOKENS.map((t) => `<div class="g-swatch"><span class="g-swatch__chip" style="background:var(--color-${t.replace(/\//g, '-')})"></span><code class="text-caption-1">${t}</code><code class="text-caption-2 g-muted" data-token="${t}"></code></div>`).join('\n');
// 콜아웃 사용 예 — 프로덕트마다 (피그마 3. Component › Callout › 사용 예 Brand=…, 2026-12-09). 갤러리에서 고른 프로덕트 것만 보인다 (data-only-product)
const CALLOUT_USES = [
  { product: 'deeprenewables', one: '메시지를 보내지 못했어요.<br>잠시 후 다시 시도해 주세요.', twoTitle: '문의가 접수됐어요', twoBody: '담당자가 내용을 확인한 뒤 연락드려요.', threeTitle: '함께 일할 동료를 찾고 있어요', threeBody: '지금 채용 중인 자리와 지원 방법을 확인해 보세요.', b1: '채용 공고 보기', b2: '회사 소개' },
  { product: 'solarlease', one: '이미 접수된 번호예요.<br>담당자가 곧 연락드려요.', twoTitle: '무료 검토 신청이 접수됐어요', twoBody: '담당자가 지붕을 먼저 확인한 뒤 연락드려요.', threeTitle: '우리 지붕 임대료가 궁금하세요?', threeBody: '주소만 넣으면 지붕 면적으로 예상 임대료를 계산해 드려요. 궁금한 점은 상담으로 물어보세요.', b1: '임대료 계산하기', b2: '카카오톡 상담' },
  { product: 'wattfin', one: '본인인증을 마치지 않았어요.<br>다시 시도해 주세요.', twoTitle: '본인인증이 끝났어요', twoBody: '만 19세 이상인 것은 본인인증으로 확인했어요.', threeTitle: '다음 단계는 조합원 가입이에요', threeBody: '정관 확인, 가입신청서 서명, 계좌 인증을 마치고 출자금을 입금하면, 담당자의 가입 승인을 거쳐 조합원이 돼요. 상품 가입은 조합원이 된 뒤에 할 수 있어요.', b1: '상품 둘러보기', b2: '조합원 가입하기' },
];
const brandStyles = PRODUCTS.map((p) => `<style data-brand="${p.id}"${p.id === guide.default.product ? '' : ' media="not all"'}>\n${dist[p.brand]}\n${CHANNELS.map((c) => distChannel[`${p.brand}/${c}`]).join('\n')}\n</style>`).join('\n');

// ---------- 포맷 탭 (PPT · SNS) — 화면 요소 준비중. 피그마 Format 변수를 웹 포맷(홈페이지)과 비교하고 그 값으로 글자를 그린다 ----------
const FMT_TOKENS = flat(tokens.format);
const fmtShow = (path, v) => (path.includes('letter-spacing') ? `${v}%` : path.includes('font/weight') ? String(v) : `${v}px`);
const fmtCss = guide.formats.filter((f) => !f.css).map((f) => `.g-fmt[data-fmt="${f.id}"] {\n${FMT_TOKENS.map(([p, t]) => line(p, t, f.mode)).join('\n')}\n}\n[data-format="${f.id}"] .g-fmt[data-fmt="${f.id}"] { display: flex; }`).join('\n');
// 채널 역할 토큰 표 (포맷 id 가 채널 이름과 같을 때 — sns) · 값은 공통 토큰 별칭 (2026-11-12)
const channelCard = (id) => {
  if (!CHANNELS.includes(id)) return '';
  const refOf = (t, m) => (t.$ref?.[m] || (typeof t.$value[m] === 'string' ? t.$value[m] : '브랜드별')).replace(/^(primitives|brand|theme|format)\//, '');
  const colors = flat(tokens.theme).filter(([p]) => channelOf(p) === id);
  const spaces = flat(tokens.format).filter(([p]) => channelOf(p) === id);
  // 색은 홈페이지 색 견본과 같은 모양으로 — 칩은 var(--sns-…) 라 프로덕트 · 테마를 바꾸면 같이 바뀐다
  const sw = colors.map(([p, t]) => `<div class="g-swatch"><span class="g-swatch__chip" style="background:var(${cssName(p)})"></span><code class="text-caption-1">${p}</code><code class="text-caption-2 g-muted" data-var="${cssName(p)}"></code><span class="text-caption-2 g-muted">${THEMES.map((m) => `${m} ${refOf(t, m)}`).join(' · ')}</span></div>`).join('\n');
  const sp = spaces.map(([p, t]) => `<tr><td><code>${p}</code></td><td><b>${fmtShow(p, t.$value[FORMAT])}</b> → ${(t.$ref?.[FORMAT] || '').replace(/^format\//, '')}</td><td><span class="g-spbar" style="width:${t.$value[FORMAT]}px"></span></td></tr>`).join('\n');
  return `    <section class="g-section">
      <h3 class="text-heading-5">${id.toUpperCase()} 역할 색 (${colors.length}) — dist/&lt;프로덕트&gt;.${id}.css</h3><p class="text-body-2 g-muted g-note">공통 토큰의 별칭입니다(피그마 Theme 컬렉션 ${id}/color/*). 위에서 프로덕트 · 테마를 바꾸면 칩 색이 같이 바뀝니다. 템플릿은 피그마 3. Component › 카카오톡 템플릿.</p>
      <div class="g-swatches">
${sw}
      </div>
    </section>
    <section class="g-section">
      <h3 class="text-heading-5">${id.toUpperCase()} 역할 간격 (${spaces.length})</h3><p class="text-body-2 g-muted g-note">피그마 Format 컬렉션 ${id}/spacing/* · 공통 spacing 토큰의 별칭</p>
      <div class="card"><table class="g-table"><tr><th>변수</th><th>값 → 원 토큰</th><th></th></tr>
${sp}
</table></div>
    </section>
`;
};
const formatPanels = guide.formats.filter((f) => !f.css).map((f) => {
  const diffs = FMT_TOKENS.filter(([, t]) => t.$value[f.mode] !== t.$value[FORMAT]);
  const per = PRODUCTS.map((p) => `<span class="g-row g-row--tight">${p.label} ${statusBadge(guide.matrix[p.id][f.id].status)}</span>`).join('');
  const table = diffs.length
    ? `<div class="card"><table class="g-table"><tr><th>변수 format/</th><th>${LABEL[CSS_FORMAT]}</th><th>${f.label}</th></tr>\n${diffs.map(([p, t]) => `<tr><td><code>${p}</code></td><td>${fmtShow(p, t.$value[FORMAT])}</td><td><b>${fmtShow(p, t.$value[f.mode])}</b></td></tr>`).join('\n')}\n</table></div>`
    : `<p class="text-body-2 g-muted">${FMT_TOKENS.length}개 변수가 모두 ${LABEL[CSS_FORMAT]}와 같습니다.</p>`;
  return `<div class="g-fmt" data-fmt="${f.id}">
    <section class="g-section">
      <h2 class="text-heading-4">${f.label}</h2>
      <div class="g-row">${per}</div>
      <div class="callout callout--info"><div><span class="callout__title">화면 요소 준비중</span>지금은 피그마 Format=${f.mode} 변수(글자 크기 · 줄높이 · 자간 · 간격 · 레이아웃)만 있습니다. 색 · 둥글기 · 폰트는 프로덕트(Brand)와 테마를 따르므로 ${LABEL[CSS_FORMAT]}와 같습니다.</div></div>
    </section>
    <section class="g-section">
      <h3 class="text-heading-5">${LABEL[CSS_FORMAT]}와 다른 값 (${diffs.length} / ${FMT_TOKENS.length})</h3>
      ${table}
    </section>
${channelCard(f.id)}    <section class="g-section">
      <h3 class="text-heading-5">글자 크기 미리보기 · Format=${f.mode}</h3><p class="text-body-2 g-muted g-note">텍스트 스타일 "단계/두께" 를 이 포맷 값으로 그린 것 (크기/줄높이 px)</p>
      <div class="g-type">
${typeRows(f.mode)}
      </div>
    </section>
  </div>`;
}).join('\n');

// ---------- 구성 현황 (프로덕트 × 포맷 · 공통 요소 · 프로덕트별 값) ----------
const brandShow = (t, b) => {
  const ref = (t.$ref?.[b] || '').replace(/^(primitives|brand)\//, '');
  const v = t.$value[b];
  if (t.$type === 'color') return `<span class="g-dot" style="background:${v}"></span>${ref || v} <span class="g-muted">${v}</span>`;
  return `${typeof v === 'number' ? v + 'px' : v}${ref ? ` <span class="g-muted">${ref}</span>` : ''}`;
};
const brandRows = flat(tokens.brand).map(([p, t]) => {
  const same = new Set(PRODUCTS.map((x) => JSON.stringify(t.$value[x.brand]))).size === 1;
  return `<tr class="${same ? 'g-same' : ''}"><td><code>${p}</code></td><td>${same ? '같음' : '<b>프로덕트별</b>'}</td>${PRODUCTS.map((x) => `<td>${brandShow(t, x.brand)}</td>`).join('')}</tr>`;
}).join('\n');
const statusView = `
  <div class="wf-shell g-status">
    <section class="g-section">
      <h2 class="text-heading-4">프로덕트 × 포맷</h2><p class="text-body-2 g-muted g-note">칸을 누르면 그 프로덕트 · 포맷의 디자인 가이드로 이동합니다. 원본: <code>guide.json</code> matrix</p>
      <div class="card g-scroll"><table class="g-table g-matrix">
        <tr><th></th>${guide.formats.map((f) => `<th>${f.label}</th>`).join('')}</tr>
${PRODUCTS.map((p) => `        <tr><th>${p.label}</th>${guide.formats.map((f) => { const c = guide.matrix[p.id][f.id]; return `<td><a class="g-cell" href="?brand=${p.id}&amp;format=${f.id}" data-goto-brand="${p.id}" data-goto-format="${f.id}">${statusBadge(c.status)}<span class="text-caption-1 g-muted">${c.note || ''}</span></a></td>`; }).join('')}</tr>`).join('\n')}
      </table></div>
      <div class="g-legend">${guide.statuses.map((s) => `<span class="g-row g-row--tight">${statusBadge(s.id)}<span class="text-caption-1 g-muted">${s.desc}</span></span>`).join('')}</div>
    </section>
    <section class="g-section">
      <h2 class="text-heading-4">공통 요소</h2><p class="text-body-2 g-muted g-note">모든 프로덕트 · 포맷이 함께 쓰는 층. 피그마 <a href="${figmaNode('index')}" target="_blank" rel="noreferrer">목차</a> 1 Theme → 2 Element → 3 Component</p>
      <div class="card g-scroll"><table class="g-table">
        <tr><th>층</th><th>상태</th><th>내용</th><th>원본 → 코드</th></tr>
${guide.common.map((c) => `        <tr><td><b>${c.label}</b></td><td>${statusBadge(c.status)}</td><td>${c.items}</td><td>${c.source}</td></tr>`).join('\n')}
      </table></div>
    </section>
    <section class="g-section">
      <h2 class="text-heading-4">프로덕트별 값 (Brand)</h2><p class="text-body-2 g-muted g-note">피그마 Brand 컬렉션. 프로덕트를 바꾸면 이 값만 바뀌고 부품 CSS 는 공통입니다. 원본: <code>tokens.json</code> brand</p>
      <div class="card g-scroll"><table class="g-table g-brand-table">
        <tr><th>변수 brand/</th><th>구분</th>${PRODUCTS.map((p) => `<th>${p.label}</th>`).join('')}</tr>
${brandRows}
      </table></div>
    </section>
  </div>`;

// ---------- 히스토리 — 프로덕트 · 포맷 태그와 필터 ----------
const HIST_TYPE = { '추가': 'badge--success', '삭제': 'badge--gray', '수정': 'badge--primary' }; // 히스토리 유형 배지 (2026-11-09)
const histTags = (h) => [
  ...h.products.map((p) => `<span class="g-tag${p === 'common' ? '' : ' g-tag--product'}">${p === 'common' ? '공통' : LABEL[p]}</span>`),
  ...h.formats.map((f) => `<span class="g-tag g-tag--format">${f === 'common' ? '모든 포맷' : LABEL[f]}</span>`),
].join('');
const histFilter = (name, label, opts) => `<div class="g-switch"><span class="text-caption-1 g-muted">${label}</span>${opts.map(([v, l]) => `<button class="chip" data-hfilter="${name}" data-value="${v}">${l}</button>`).join('')}</div>`;
const histFilters = histFilter('product', '프로덕트', [['all', '전체'], ['common', '공통'], ...PRODUCTS.map((p) => [p.id, p.label])])
  + histFilter('format', '포맷', [['all', '전체'], ['common', '모든 포맷'], ...FORMATS]);

// ---------- 아이콘 — 피그마 2. Element › Icon 을 내보낸 icons/(icons.json + SVG). 크기별 목록 + PNG · SVG 다운로드 ----------
const ICONS = JSON.parse(readFileSync(join(root, 'icons', 'icons.json'), 'utf8'));
const LOGOS = JSON.parse(readFileSync(join(root, 'icons', 'logos.json'), 'utf8')); // 피그마 2. Element › Icon_Logo — 프로덕트별 로고
// 피그마 2. Element › Image — 비트맵(PNG) 이미지. images/(images.json + <이름>.png · <이름>@2x.png). 없으면 구역을 그리지 않는다 (2026-11-27)
const IMAGES = existsSync(join(root, 'images', 'images.json')) ? JSON.parse(readFileSync(join(root, 'images', 'images.json'), 'utf8')) : { groups: [], images: [] };
const pngB64 = (f) => readFileSync(join(root, 'images', f)).toString('base64');
const imageCard = (i) => `<div class="g-icon" data-search="${(i.name + ' ' + i.figma + ' ' + (i.group || '') + ' ' + (i.use || '')).toLowerCase()}">
          <div class="g-icon__tile"><img src="data:image/png;base64,${pngB64(i.file)}" width="${i.width}" height="${i.height}" alt="${i.name}" data-file="${i.name}"${i.file2x ? ` data-src2x="data:image/png;base64,${pngB64(i.file2x)}"` : ''}></div>
          <div class="g-icon__meta"><code class="g-icon__name">${i.name.replace(/_/g, '_<wbr>')}</code><span class="text-caption-2 g-muted">${i.figma}</span><span class="text-caption-2 g-muted">${i.width}×${i.height}px · PNG${i.use ? ' · ' + i.use : ''}</span>${i.note ? `<span class="text-caption-2 g-muted">${i.note}</span>` : ''}</div>
          <div class="g-icon__actions"><button class="btn btn--secondary btn--sm" data-dlimg="1">PNG 1x 다운로드</button>${i.file2x ? '<button class="btn btn--secondary btn--sm" data-dlimg="2">PNG 2x 다운로드</button>' : ''}</div>
        </div>`;
// 칠·선 색이 모두 밝은 아이콘(흰색 계열)은 어두운 바탕에 보여준다. defs · mask 안의 white 는 모양 정의라 뺀다
const lum = (c) => {
  let h = { white: 'ffffff', black: '000000' }[c.toLowerCase()] || (c.startsWith('#') ? c.slice(1) : null);
  if (!h) return null;
  if (h.length === 3) h = [...h].map((x) => x + x).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const isLightIcon = (svg) => {
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/g, '').replace(/<mask[\s\S]*?<\/mask>/g, '');
  const ls = [...body.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => lum(m[1])).filter((v) => v !== null);
  return ls.length > 0 && ls.every((v) => v >= 0.8);
};
const iconCard = (i) => {
  const svg = readFileSync(join(root, 'icons', i.file), 'utf8');
  return `<div class="g-icon${i.dark || isLightIcon(svg) ? ' g-icon--dark' : ''}" data-search="${(i.name + ' ' + i.figma + ' ' + (i.group || '')).toLowerCase()}">
          <div class="g-icon__tile"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${i.width}" height="${i.height}" alt="${i.name}" data-file="${i.size ? `${i.name}_${i.size}` : i.name}"></div>
          <div class="g-icon__meta"><code class="g-icon__name">${i.name.replace(/_/g, '_<wbr>')}</code><span class="text-caption-2 g-muted">${i.figma}</span><span class="text-caption-2 g-muted">${i.width}×${i.height}px${i.duplicateOf ? ' · <b>피그마에 같은 아이콘이 하나 더 있음</b>' : ''}</span></div>
          <div class="g-icon__actions"><button class="btn btn--secondary btn--sm" data-dl="png">PNG 다운로드</button><button class="btn btn--secondary btn--sm" data-dl="svg">SVG 다운로드</button></div>
        </div>`;
};
const iconView = `
  <div class="wf-shell g-icons">
    <section class="g-section">
      <h2 class="text-heading-4">아이콘 · 로고</h2><p class="text-body-2 g-muted g-note">피그마 <a href="${figmaNode('logos')}" target="_blank" rel="noreferrer">2. Element › Icon_Logo</a> 의 로고 ${LOGOS.logos.length}개와 <a href="${figmaNode('icons')}" target="_blank" rel="noreferrer">Icon</a> 의 아이콘 ${ICONS.icons.length}개(크기 ${ICONS.sections.length}종). 원본은 피그마이고 <code>design-system/icons/</code> 는 내보낸 사본입니다.</p>
      <div class="callout callout--info"><div><span class="callout__title">네이밍</span>${ICONS.namingRule.replace(/^네이밍\s*:\s*/, '')}</div></div>
      <div class="g-icon-bar">
        <input class="input g-icon-search" type="search" placeholder="이름으로 찾기 (예: arrow, check)" aria-label="아이콘 찾기">
        <div class="g-switch"><span class="text-caption-1 g-muted">배경</span>${[['auto', '자동'], ['light', '밝게'], ['dark', '어둡게']].map(([v, l]) => `<button class="chip" data-bg="${v}">${l}</button>`).join('')}</div>
        <div class="g-switch"><span class="text-caption-1 g-muted">PNG 배율</span>${[1, 2, 3].map((s) => `<button class="chip" data-pngscale="${s}">${s}x</button>`).join('')}</div>
        <span class="text-caption-1 g-muted g-icon-count"></span>
      </div>
      <nav class="g-icon-jump" aria-label="바로 가기"><a class="chip" href="#icon-logo">로고</a>${IMAGES.images.length ? '<a class="chip" href="#icon-image">이미지</a>' : ''}${ICONS.sections.map((s) => `<a class="chip" href="#icon-${s.size}">${s.size}px</a>`).join('')}</nav>
    </section>
    <div id="icon-logo" class="g-icon-logos">
${LOGOS.groups.map((g, n) => `    <section class="g-section g-icon-sec g-icon-sec--logo${g.product === 'common' ? ' g-icon-sec--partner' : ''}" id="icon-logo-${n + 1}">
      <h3 class="text-heading-5">${g.label} <small class="text-body-2 g-muted">${g.count}개 · ${LABEL[g.product] || '공통'}</small></h3>${g.note ? `<p class="text-body-2 g-muted">${g.note}</p>` : ''}
      <div class="g-icon-grid">
        ${LOGOS.logos.filter((l) => l.group === g.label).map(iconCard).join('\n        ')}
      </div>
    </section>`).join('\n')}
    </div>
${IMAGES.images.length ? `    <div id="icon-image" class="g-icon-logos">
${IMAGES.groups.map((g) => `    <section class="g-section g-icon-sec g-icon-sec--logo g-icon-sec--image">
      <h3 class="text-heading-5">${g.label} <small class="text-body-2 g-muted">${g.count}개 · ${LABEL[g.product] || '공통'} · 피그마 <a href="${figmaNode(g.node || 'images')}" target="_blank" rel="noreferrer">${g.nodeLabel || '2. Element › Image'}</a></small></h3>
      <p class="text-body-2 g-muted">${g.note || IMAGES.namingRule}</p>
      <div class="g-icon-grid">
        ${IMAGES.images.filter((l) => l.group === g.label).map(imageCard).join('\n        ')}
      </div>
    </section>`).join('\n')}
    </div>
` : ''}${ICONS.sections.map((s) => `    <section class="g-section g-icon-sec" id="icon-${s.size}" style="--tile: ${Math.max(48, s.size + 24)}px">
      <h3 class="text-heading-5">${s.label} <small class="text-body-2 g-muted">${s.count}개</small></h3>
      <div class="g-icon-grid">
        ${ICONS.icons.filter((i) => i.size === s.size).map(iconCard).join('\n        ')}
      </div>
    </section>`).join('\n')}
  </div>`;

const html = `<!doctype html>
<html lang="ko" data-theme="${guide.default.theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<!-- ${STAMP} — 자동 생성: design/design-system/build.mjs -->
<title>${guide.name}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css">
${brandStyles}
<style>
${hand}
/* ===== 갤러리 전용 ===== */
* { box-sizing: border-box; margin: 0; padding: 0; }
html { color-scheme: light; } [data-theme="dark"] { color-scheme: dark; }
body { font-family: var(--font-family-base); font-size: var(--font-size-body-1); line-height: var(--font-line-height-body-1); color: var(--color-text-primary); background: var(--color-bg-default); -webkit-font-smoothing: antialiased; }
.g { min-height: 100vh; display: flex; flex-direction: column; }
.g-bar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-md); padding: var(--spacing-sm) var(--spacing-md); background: var(--color-bg-default); border-bottom: 1px solid var(--color-border-default); }
.g-switch { display: flex; align-items: center; gap: var(--spacing-xxs); }
.g-tabs { display: flex; gap: var(--spacing-xs); width: 100%; padding-top: var(--spacing-xs); border-top: 1px solid var(--color-border-default); }
.g-tab { padding: var(--spacing-xs) var(--spacing-md); border: 0; border-bottom: 2px solid transparent; background: none; color: var(--color-text-secondary); font: inherit; font-size: var(--font-size-body-2); cursor: pointer; }
.g-tab.is-active { color: var(--color-text-brand); border-bottom-color: var(--color-border-brand); font-weight: 700; }
.g-title { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--spacing-md); row-gap: var(--spacing-xxs); padding: var(--spacing-xl-plus) var(--spacing-md) var(--spacing-lg); background: var(--color-bg-default); } /* 가이드 이름 — 크게, 화면 폭 전체 (2026-11-10) */
.g-title h1 { margin: 0; min-width: 0; max-width: 100%; word-break: keep-all; overflow-wrap: anywhere; }
.g-version { margin: 0; font-weight: 500; }
.g-views { display: flex; flex-wrap: wrap; gap: var(--spacing-xs); width: 100%; }
.g-view-tab { white-space: nowrap; }
.g-view-tab { padding: var(--spacing-xs) var(--spacing-md); border: 1px solid var(--color-border-default); border-radius: var(--radius-sm); background: var(--color-bg-card); color: var(--color-text-secondary); font: inherit; font-size: var(--font-size-body-2); cursor: pointer; }
.g-view-tab.is-active { background: var(--color-bg-brand); color: var(--color-text-on-brand); border-color: var(--color-bg-brand); font-weight: 700; }
.g-applyview, .g-history, .g-status, .g-icons { display: none; flex: 1; padding-block: var(--spacing-xl); flex-direction: column; gap: var(--spacing-2xl); }
[data-view="apply"] .g-applyview, [data-view="history"] .g-history, [data-view="status"] .g-status, [data-view="icons"] .g-icons { display: flex; }
.g-table { width: 100%; border-collapse: collapse; font-size: var(--font-size-body-2); line-height: var(--font-line-height-body-2); }
.g-table th, .g-table td { text-align: left; vertical-align: top; padding: var(--spacing-xs) var(--spacing-sm); border-bottom: 1px solid var(--color-border-default); }
.g-table th { color: var(--color-text-tertiary); font-weight: 500; white-space: nowrap; }
.g-table code { background: var(--color-bg-subtle); padding: 0 4px; border-radius: var(--radius-xs); }
.g-hist-date { white-space: nowrap; color: var(--color-text-brand); font-weight: 700; }
.g-hist-text { font-size: var(--font-size-body-3); line-height: var(--font-line-height-body-3); font-weight: var(--font-weight-regular); color: var(--color-text-secondary); }
.g-diagram { position: relative; background: var(--color-bg-subtle); border: 1px solid var(--color-border-default); border-radius: var(--radius-md); padding: var(--spacing-sm) 0; font-size: var(--font-size-caption-1); color: var(--color-text-secondary); text-align: center; }
.g-diagram__band { background: var(--color-bg-brand); color: var(--color-text-on-brand); padding: var(--spacing-xxs); }
.g-diagram__content { width: 81.25%; margin: var(--spacing-xs) auto; padding: var(--spacing-xs); border: 1px dashed var(--color-border-brand); border-radius: var(--radius-sm); }
.g-diagram__list { width: 76.9%; margin: var(--spacing-xs) auto 0; padding: var(--spacing-sm); background: var(--color-bg-card); border: 1px solid var(--color-border-card); border-radius: var(--radius-sm); }
/* 포맷 탭: 웹 포맷(${CSS_FORMAT})은 부품 갤러리(.g-body), 나머지는 포맷 토큰 비교(.g-formats) */
.g-formats { flex: 1; display: none; padding-block: var(--spacing-xl); flex-direction: column; gap: var(--spacing-2xl); }
.g-fmt { display: none; flex-direction: column; gap: var(--spacing-2xl); }
[data-format]:not([data-format="${CSS_FORMAT}"]) .g-body, [data-format]:not([data-format="${CSS_FORMAT}"]) .g-switch--theme { display: none; }
[data-format]:not([data-format="${CSS_FORMAT}"]) .g-formats { display: flex; }
${fmtCss}
/* 보기 전환: 구성 현황 · 히스토리에서는 가이드 화면과 상단 전환을 숨긴다 (포맷 규칙보다 뒤에 둔다) */
[data-view]:not([data-view="guide"]) :is(.g-body, .g-formats, .g-switch--top, .g-tabs, .g-figma-note) { display: none; }
/* 구성 현황 · 히스토리 */
.g-scroll { overflow-x: auto; }
.g-row--tight { gap: var(--spacing-xxs); }
.g-legend { display: flex; flex-wrap: wrap; gap: var(--spacing-xs) var(--spacing-md); }
.g-table .badge { white-space: nowrap; }
.g-matrix { table-layout: fixed; min-width: 640px; }
.g-matrix th:first-child { width: 112px; }
@media (max-width: 720px) { .g-table th { white-space: normal; } }
.g-cell { display: flex; flex-direction: column; align-items: flex-start; gap: var(--spacing-xxs); margin: calc(-1 * var(--spacing-xxs)); padding: var(--spacing-xxs); border-radius: var(--radius-sm); color: inherit; text-decoration: none; }
.g-cell:hover { background: var(--color-bg-subtle); }
.g-dot { display: inline-block; width: 12px; height: 12px; margin-right: var(--spacing-xxs); border-radius: var(--radius-xs); border: 1px solid var(--color-border-default); vertical-align: -1px; }
.g-brand-table td { white-space: nowrap; }
.g-same td { color: var(--color-text-tertiary); }
.g-filters { display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-sm) var(--spacing-lg); }
.g-hist-tagcell { width: 1%; }
.g-hist-type { width: 1%; white-space: nowrap; }
.g-hist-text { color: var(--color-text-primary); }
.g-hist-tags { display: flex; flex-wrap: wrap; gap: var(--spacing-xxs); min-width: 140px; }
.g-tag { display: inline-flex; align-items: center; height: 20px; padding-inline: var(--spacing-xxs-plus); border: 1px solid var(--color-border-default); border-radius: var(--radius-pill); font-size: var(--font-size-caption-2); color: var(--color-text-secondary); white-space: nowrap; }
.g-tag--product { color: var(--color-text-brand); border-color: var(--color-border-brand); font-weight: 700; }
.g-tag--format { border-style: dashed; }
/* 아이콘 — 아이콘 색은 고정이라 바탕도 테마와 상관없이 고정(원시 값 white · gray/800) */
.g-icon-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-sm) var(--spacing-lg); }
.g-icon-search { max-width: 320px; }
.g-icon-jump { display: flex; flex-wrap: wrap; gap: var(--spacing-xs); }
.g-icon-jump .chip { text-decoration: none; }
.g-icon-sec, .g-icon-logos { scroll-margin-top: 140px; }
.g-icon-logos { display: flex; flex-direction: column; gap: var(--spacing-2xl); }
/* 로고는 가로로 길어서 바탕 칸을 로고 크기에 맞추고 칸 폭을 넓힌다 */
.g-icon-sec--logo .g-icon-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 640px), 1fr)); }
.g-icon-sec--logo .g-icon { flex-wrap: wrap; align-items: flex-start; }
.g-icon-sec--logo .g-icon__tile { flex: 1 1 100%; width: auto; height: auto; justify-content: start; padding: var(--spacing-lg); }
/* 협력사 로고는 칸이 200×60 으로 모두 같아서 일반 아이콘처럼 좁은 칸에 여러 개 */
.g-icon-sec--image .g-icon__tile img { max-width: 100%; height: auto; }   /* 비트맵 이미지는 칸 폭을 넘지 않게 (2026-11-27) */
.g-icon-sec--partner .g-icon-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); }
.g-icon-sec--partner .g-icon { flex-wrap: wrap; align-items: center; }
.g-icon-sec--partner .g-icon__actions { flex-direction: row; width: 100%; }
.g-icon-sec--partner .g-icon__actions .btn { flex: 1; }
.g-icon-sec--partner .g-icon__tile { flex: none; width: 216px; height: 76px; justify-content: center; padding: 0; }
.g-icon-sec[hidden], .g-icon[hidden] { display: none; }
.g-icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); gap: var(--spacing-sm); }
.g-icon { display: flex; align-items: center; gap: var(--spacing-sm); padding: var(--spacing-sm); border: 1px solid var(--color-border-default); border-radius: var(--radius-md); background: var(--color-bg-card); color: var(--color-text-on-card); }
.g-icon__tile { flex: none; display: grid; place-items: center; width: var(--tile); height: var(--tile); border-radius: var(--radius-sm); background: var(--white); border: 1px solid var(--gray-200); }
.g-icon--dark .g-icon__tile, [data-iconbg="dark"] .g-icon__tile { background: var(--gray-800); border-color: var(--gray-800); }
[data-iconbg="light"] .g-icon__tile { background: var(--white); border-color: var(--gray-200); }
.g-icon__tile img { display: block; max-width: 100%; height: auto; }
.g-icon__meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.g-icon__name { font-size: var(--font-size-body-2); font-weight: 700; overflow-wrap: anywhere; }
.g-icon__actions { flex: none; display: flex; flex-direction: column; gap: var(--spacing-xxs); }
.g-icon__actions .btn { white-space: nowrap; }
@media (max-width: 720px) {
  .g-icon-grid { grid-template-columns: minmax(0, 1fr); }
  .g-icon-search { max-width: none; }
  .g-icon { flex-wrap: wrap; }
  .g-icon__actions { flex-direction: row; width: 100%; }
  .g-icon__actions .btn { flex: 1; }
}
.g-body { flex: 1; padding-block: var(--spacing-xl); display: flex; flex-direction: column; gap: var(--spacing-2xl); }
.g-section { display: flex; flex-direction: column; gap: var(--spacing-md); }
.g-apply { padding: var(--spacing-xl); border: 2px solid var(--color-border-brand, var(--color-text-brand)); border-radius: var(--radius-lg); background: var(--color-bg-card); color: var(--color-text-on-card); }
.g-apply__steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: var(--spacing-md); }
.g-apply__step { display: flex; flex-direction: column; gap: var(--spacing-xs); padding: var(--spacing-md); }
.g-apply__num { width: 28px; height: 28px; border-radius: 50%; background: var(--color-bg-brand, var(--color-text-brand)); color: var(--color-text-on-brand, #fff); display: grid; place-items: center; font-weight: 700; }
.g-copy { display: flex; flex-direction: column; gap: var(--spacing-xs); margin-top: auto; }
.g-copy__text { margin: 0; padding: var(--spacing-sm); background: var(--color-bg-subtle); border: 1px solid var(--color-border-default); border-radius: var(--radius-sm); font-size: var(--font-size-caption-1); line-height: 1.5; white-space: pre-wrap; word-break: break-all; user-select: all; }
.g-copy__btn { align-self: flex-end; }
.g-apply__notes { margin: 0; padding-left: 1.2em; }
.g-apply__items { margin: 0; padding-left: 1.2em; } /* 단계 안 목록 (2026-11-12) */
.g-apply__step > p, .g-apply__items li { white-space: pre-line; } /* 안내 문구 줄바꿈 그대로 (2026-12-01) */
.g-apply__items li + li { margin-top: var(--spacing-xs); }
.g-apply__step > p strong { color: var(--color-text-strong); font-weight: var(--font-weight-bold); } /* 설명 안 강조 줄 (2026-12-01) */
.g-apply__tree { display: block; margin-top: var(--spacing-xs); padding: var(--spacing-sm); background: var(--color-bg-subtle); border: 1px solid var(--color-border-default); border-radius: var(--radius-sm); font-family: ui-monospace, Menlo, monospace; font-size: var(--font-size-caption-1); line-height: 1.6; white-space: pre; overflow-x: auto; } /* 폴더 그림 (2026-12-01) */
.g-fill { color: var(--color-text-brand); font-weight: 700; } /* 복사 칸에서 사용자가 적는 자리 */
.g-apply__step .g-copy + .g-copy { margin-top: var(--spacing-xs); }
.g-apply__notes li + li { margin-top: var(--spacing-xxs); }
.g-note { margin-top: calc(-1 * var(--spacing-xs)); }
.g-muted { color: var(--color-text-tertiary); }
.g-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-sm); }
.g-tabmenu { display: flex; flex-wrap: wrap; gap: var(--spacing-lg); margin-top: var(--spacing-md); } /* 탭 메뉴 1~3단계 예시 (2026-12-07) */
.g-tabmenu__item { display: flex; flex-direction: column; gap: var(--spacing-xs); width: 360px; max-width: 100%; }
.g-tabmenu__screen { padding-bottom: var(--spacing-md); border: 1px solid var(--color-border-default); border-radius: var(--radius-card); background: var(--color-bg-default); overflow: hidden; }
${PRODUCTS.map((p) => `html:not([data-product="${p.id}"]) [data-only-product="${p.id}"]`).join(',\n')} { display: none; } /* 프로덕트별 예시 — 고른 프로덕트 것만 (2026-12-09) */
.g-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--spacing-md); }
.g-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--spacing-md); }
.g-form { display: flex; flex-direction: column; gap: var(--spacing-md); padding: 0; }
.g-type-row { display: grid; grid-template-columns: 200px 1fr; gap: var(--spacing-md); align-items: center; padding-block: var(--spacing-sm); border-bottom: 1px solid var(--color-border-default); }
.g-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--spacing-sm); }
.g-swatch { display: flex; flex-direction: column; gap: var(--spacing-xxs); }
.g-swatch__chip { display: block; height: 40px; border-radius: var(--radius-sm); border: 1px solid var(--color-border-default); }
.g-spbar { display: inline-block; height: 10px; background: var(--color-brand-primary); border-radius: 2px; vertical-align: middle; } /* 간격 길이 보기 (2026-11-12) — 상단 메뉴 .g-bar 와 이름이 겹치지 않게 */
.g-footer { padding-block: var(--spacing-lg); }
.g-howto { font-size: var(--font-size-body-2); line-height: var(--font-line-height-body-2); color: var(--color-text-secondary); display: flex; flex-direction: column; gap: var(--spacing-xs); }
.g-howto code { background: var(--color-bg-subtle); padding: 0 4px; border-radius: var(--radius-xs); }
@media (max-width: 720px) { .g-type-row { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<main class="g">
  <div class="g-title">
    <h1 class="text-heading-2">${guide.name}</h1>${STAMP ? `\n    <p class="g-version text-body-1 g-muted">${STAMP}</p>` : ''}
  </div>
  <header class="g-bar">
    <nav class="g-views" aria-label="보기">${VIEWS.map(([v, l]) => `<button class="g-view-tab" data-set="view" data-value="${v}">${l}</button>`).join('')}</nav>
    <div class="g-switch g-switch--top"><span class="text-caption-1 g-muted">Product</span>${chips('brand', PRODUCTS.map((p) => [p.id, p.label]))}</div>
    <div class="g-switch g-switch--top g-switch--theme"><span class="text-caption-1 g-muted">Theme</span>${chips('theme', THEMES.map((t) => [t.toLowerCase(), t.toLowerCase()]))}</div>
    <span class="text-caption-1 g-muted g-figma-note">피그마 <a href="${FIGMA_FILE}" target="_blank" rel="noreferrer">${guide.figma.name}</a> 변수 기준</span>
    <nav class="g-tabs" aria-label="포맷">${FORMATS.map(([v, l]) => `<button class="g-tab" data-set="format" data-value="${v}">${l}</button>`).join('')}</nav>
  </header>

  <div class="wf-shell g-formats">
${formatPanels}
  </div>
${iconView}
${statusView}

${applyView}  <div class="wf-shell g-history">
    <section class="g-section">
      <h2 class="text-heading-4">히스토리</h2><p class="text-body-2 g-muted g-note">디자인 가이드에서 추가 · 삭제 · 수정한 것만 짧게 적습니다. 최신이 아래. 프로덕트 · 포맷을 고르면 공통 항목도 함께 보입니다. 원본: <code>guide.json</code> history · 피그마 <a href="${figmaNode('ops')}" target="_blank" rel="noreferrer">P8 운영 정보</a></p>
      <div class="g-filters">${histFilters}<span class="text-caption-1 g-muted g-hist-count"></span></div>
      <div class="card g-scroll"><table class="g-table">
${HISTORY.map((h) => `        <tr class="g-hist-row" data-products="${h.products.join(' ')}" data-formats="${h.formats.join(' ')}"><td class="g-hist-date">${h.date}</td><td class="g-hist-type">${h.type ? `<span class="badge ${HIST_TYPE[h.type] || 'badge--gray'}">${h.type}</span>` : ''}</td><td class="g-hist-text">${h.text}</td><td class="g-hist-tagcell"><div class="g-hist-tags">${histTags(h)}</div></td></tr>`).join('\n')}
      </table></div>
    </section>
    <section class="g-section">
      <h2 class="text-heading-4">사용 주의사항</h2><p class="text-body-2 g-muted g-note">값이 두 곳으로 갈라지지 않게 지키는 규칙</p>
      <div class="card g-scroll"><table class="g-table">
${CAVEATS.map(([h, t]) => `        <tr><th>${h}</th><td>${t}</td></tr>`).join('\n')}
      </table></div>
    </section>
  </div>

  <div class="wf-shell g-body">
    <section class="g-section">
      <h2 class="text-heading-4">0-1. 홈페이지 규격</h2><p class="text-body-2 g-muted g-note">피그마 0 Overview · <a href="${FIGMA_P9}" target="_blank" rel="noreferrer">P9 홈페이지</a> 기준. 코드는 <code>layout.css</code></p>
      <div class="g-grid-2">
        <div class="card">
          <p class="text-heading-6">화면 구간 (Breakpoint)</p>
          <table class="g-table">
            <tr><th>구간</th><th>규칙</th><th>토큰 layout/</th></tr>
${SPEC_BREAKPOINTS.map(([r, d, t]) => `            <tr><td>${r}</td><td>${d}</td><td><code>${t}</code></td></tr>`).join('\n')}
          </table>
        </div>
        <div class="card">
          <p class="text-heading-6">콘텐츠 최대 폭</p>
          <table class="g-table">
            <tr><th>종류</th><th>폭</th><th>규칙</th><th>변수</th></tr>
${SPEC_WIDTHS.map(([k, w, d, v]) => `            <tr><td>${k}</td><td><b>${w}</b></td><td>${d}</td><td><code>${v}</code></td></tr>`).join('\n')}
          </table>
          <p class="text-body-2 g-muted" style="margin-top:var(--spacing-sm)"><b>GNB · 푸터</b> — 배경과 구분선은 항상 화면 전체 폭. 그 밖의 모든 콘텐츠는 위 최대 폭 안에서 가운데 정렬.</p>
          <p class="text-body-2 g-muted" style="margin-top:var(--spacing-xs)"><b>토큰</b> — breakpoint xl 1600 · lg 1200 · sm 720 · min 280 (md 1024 는 참고용 — 화면 구간에 쓰지 않음) / margin desktop 20 · tablet 16 · mobile 16 / max-width content 1560 · list 1200 · read 760 · form 688. 모두 Primitives(size/*, spacing/*)에서 파생. 코드: <code>var(--layout-max-width-content)</code></p>
        </div>
      </div>
      <div class="card" style="margin-top:var(--spacing-md)">
        <p class="text-heading-6">글자 크기 단계</p>
        <p class="text-body-2 g-muted">화면이 넓어지면 제목만 한 단계씩 커집니다. 본문 · 부품 글자는 그대로.</p>
        <div class="g-scroll"><table class="g-table">
          <tr><th>요소</th><th>모바일 ~720</th><th>태블릿 721~</th><th>PC 1200~</th><th>큰 PC 1600~</th></tr>
${SPEC_TYPE.map(([k, a, b, c, d]) => `            <tr><td>${k}</td><td>${a}</td><td>${b}</td><td>${c}</td><td>${d}</td></tr>`).join('\n')}
        </table></div>
      </div>
      <div class="g-diagram">
        <div class="g-diagram__band">GNB — 화면 전체 폭</div>
        <div class="g-diagram__content">콘텐츠 최대 1560px · 가운데 정렬<div class="g-diagram__list">목록 최대 1200px</div></div>
        <div class="g-diagram__band">푸터 — 화면 전체 폭</div>
        <p style="margin-top:var(--spacing-xs)">※ 1920px 화면 기준 축소 예시. 좌우 빈 공간은 배경색으로 채웁니다.</p>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">1. 버튼</h2><p class="text-body-2 g-muted g-note">.btn + 변형(--primary --secondary --point --ghost --ghost-gray --text) + 크기(--sm --lg --block)</p>
      <div class="g-row">
        <button class="btn btn--point btn--lg">랜딩 주 CTA</button><button class="btn btn--secondary btn--lg">랜딩 보조</button><button class="btn btn--primary">화면 주 행동</button><button class="btn btn--secondary">보조 행동</button><button class="btn btn--primary btn--sm">상단 메뉴</button><button class="btn btn--ghost">조용한 행동</button><button class="btn btn--ghost-gray">회색 고스트</button><button class="btn btn--text">텍스트 버튼 →</button><button class="btn btn--primary" disabled>비활성</button>
      </div>
      <button class="btn btn--primary btn--block">거래 · 폼 주 행동 (block)</button>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">2. 카드</h2><p class="text-body-2 g-muted g-note">.card + 변형(--outlined --subtle --brand-subtle --emphasis --kpi) · 그림자 .shadow-sm/md/lg · 회색 배경 위는 흰 면 · 그림자 없음(.wf-section--subtle 안 · .card--on-gray, 피그마 Card Section=Gray)</p>
      <div class="g-grid-3">
        <div class="card"><div class="card__title">기본 카드</div><p class="card__desc">shadow/sm · radius/card · 배경 bg/card. 다크는 그림자 대신 1px 테두리(border/elevation)</p></div>
        <div class="card card--outlined shadow-md"><div class="card__title">Outlined + shadow/md</div><p class="card__desc">다크에서는 그림자 대신 1px 테두리(border/elevation)</p></div>
        <div class="card card--subtle"><div class="card__title">Subtle</div><p class="card__desc">bg/subtle 배경</p></div>
        <div class="card card--kpi"><p class="card__desc">누적 발전량</p><div class="card__value">1,284 MWh</div><span class="text-caption-1 card__delta-up">▲ 12.4% 전월 대비</span></div>
        <div class="card card--kpi"><p class="card__desc">월 정산 이자</p><div class="card__value">₩ 3,920,000</div><span class="text-caption-1 card__delta-down">▼ 2.1%</span></div>
        <div class="card shadow-lg"><div class="card__title">shadow/lg</div><p class="card__desc">key + ambient 2겹</p></div>
      </div>
      <div class="wf-section--subtle" id="card-on-gray" style="margin-top:var(--spacing-lg); padding:var(--spacing-lg); border-radius:var(--radius-md)">
        <p class="text-body-2 g-muted" style="margin:0 0 var(--spacing-sm)">회색 구역 .wf-section--subtle 안 — 카드는 흰 면 · 그림자 없음 (피그마 Card Section=Gray)</p>
        <div class="g-grid-3">
          <div class="card"><div class="card__title">기본 카드</div><p class="card__desc">흰 면 · 그림자 없음</p></div>
          <div class="card card--subtle"><div class="card__title">Subtle</div><p class="card__desc">회색 구역 안에서는 Subtle 도 흰 면</p></div>
          <div class="card card--kpi"><p class="card__desc">누적 발전량</p><div class="card__value">1,284 MWh</div><span class="text-caption-1 card__delta-up">▲ 12.4% 전월 대비</span></div>
        </div>
        <p class="text-body-2 g-muted" style="margin:var(--spacing-lg) 0 var(--spacing-sm)">강조 카드 .card--emphasis — 회색 위에서 한 묶음을 눈에 띄게 (면 bg/brand-muted · 피그마 Card Variant=Emphasis)</p>
        <div class="g-grid-3" id="card-emphasis">
          <div class="card card--emphasis"><div class="card__title">사업지 발굴</div><p class="card__desc">공장 · 창고 지붕 발굴</p></div>
          <div class="card card--emphasis"><div class="card__title">고객 상담 · 제안 · 현장 미팅</div><p class="card__desc">건물주님을 만나 상담 · 제안하고 현장 미팅 진행</p></div>
          <div class="card card--brand-subtle"><div class="card__title">비교: 연한 파랑 .card--brand-subtle</div><p class="card__desc">회색 위에서는 흰 면이 되어 구분이 안 됨 — 강조는 .card--emphasis</p></div>
        </div>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">3. 입력창 · 폼</h2><p class="text-body-2 g-muted g-note">.field .input .check .switch · 파일 첨부 .file-attach + .file-list (피그마 Input/File) · 폼 최대 폭 688</p>
      <div class="wf-shell--form g-form">
        <div class="field"><label class="field__label">이름 <span class="req">*</span></label><input class="input" placeholder="홍길동"><span class="field__help">실명을 입력해 주세요</span></div>
        <div class="field"><label class="field__label">이메일</label><input class="input" value="user@example.com" aria-invalid="true"><span class="field__help field__help--error">올바른 이메일 형식이 아닙니다</span></div>
        <div class="field"><label class="field__label">조합원 번호</label><input class="input" value="WF-2026-0042" readonly><span class="field__help">읽기 전용 (DB 값)</span></div>
        <div class="field"><label class="field__label">비활성</label><input class="input" placeholder="입력 불가" disabled></div>
        <div class="field"><label class="field__label">문의 내용</label><textarea class="input" placeholder="문의 남겨주시면 3영업일 이내 답변드립니다"></textarea></div>
        <div class="field"><label class="field__label">문의 내용 (DB 값 · 수정 불가)</label><textarea class="input" readonly>지붕 면적은 약 120평이며, 남향입니다.</textarea></div>
        <div class="field"><label class="field__label">비활성 여러 줄</label><textarea class="input" placeholder="입력할 수 없습니다" disabled></textarea></div>
        <div class="field" id="file-attach"><label class="field__label">회사 소개서 · 자료 첨부 <span class="g-muted">(선택)</span></label><div class="file-attach"><button class="btn btn--secondary btn--md" type="button">파일 첨부</button></div><span class="field__help">회사 소개서 · 시공 실적 자료 · 설명서 등 (PDF · PPT · 워드 · 한글 · 이미지, 파일당 10MB · 최대 5개)</span></div>
        <div class="field"><label class="field__label">회사 소개서 · 자료 첨부 <span class="g-muted">(선택) · 첨부됨</span></label><div class="file-attach"><button class="btn btn--secondary btn--md" type="button">파일 첨부</button></div><span class="field__help">회사 소개서 · 시공 실적 자료 · 설명서 등 (PDF · PPT · 워드 · 한글 · 이미지, 파일당 10MB · 최대 5개)</span><ul class="file-list"><li class="file-list__item"><span class="file-list__name">261127 설명회 자료집★.pdf</span><span class="file-list__size">3.3MB</span><button class="btn btn--text btn--underline" type="button" aria-label="261127 설명회 자료집★.pdf 삭제">삭제</button></li><li class="file-list__item"><span class="file-list__name">회사소개서_2026.pptx</span><span class="file-list__size">8.1MB</span><button class="btn btn--text btn--underline" type="button" aria-label="회사소개서_2026.pptx 삭제">삭제</button></li><li class="file-list__item"><span class="file-list__name">시공실적_목록.hwp</span><span class="file-list__size">540KB</span><button class="btn btn--text btn--underline" type="button" aria-label="시공실적_목록.hwp 삭제">삭제</button></li><li class="file-list__item"><span class="file-list__name">2026년 하반기 지붕형 태양광 발전소 시공 실적 · 준공 사진 · 안전 점검 기록 모음 최종본(수정 3차 반영).pdf</span><span class="file-list__size">9.8MB</span><button class="btn btn--text btn--underline" type="button" aria-label="긴 이름 파일 삭제">삭제</button></li></ul></div>
        <div class="g-row"><label class="check"><input type="checkbox" checked> 개인정보 수집 동의</label><label class="check"><input type="radio" name="r" checked> 개인</label><label class="check"><input type="radio" name="r"> 법인</label><button class="switch" role="switch" aria-checked="true" onclick="this.setAttribute('aria-checked', this.getAttribute('aria-checked')==='true'?'false':'true')"></button></div>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">4. 콜아웃</h2><p class="text-body-2 g-muted g-note">.callout + --info --tip --warn --error --point --gray · 선 없음 · 아이콘 없음 · 글 가운데 정렬 · 둥글기 radius/callout(8) · 면은 연한 파랑으로 통일, 회색(--gray)은 필요할 때 · 제목(.callout__title)은 있어도 없어도 됩니다</p>
      <div class="g-grid-2" id="callout">
        <div class="callout callout--info"><div><span class="callout__title">안내</span>입력한 정보는 상담 안내에만 사용합니다.</div></div>
        <div class="callout callout--tip"><div><span class="callout__title">팁</span>자주 묻는 질문에서 먼저 답을 찾아 보세요.</div></div>
        <div class="callout callout--warn"><div><span class="callout__title">주의</span>본인인증 후 24시간 안에 완료해 주세요.</div></div>
        <div class="callout callout--error"><div><span class="callout__title">오류</span>정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</div></div>
        <div class="callout callout--point"><div><span class="callout__title">포인트</span>이번 달 접수 마감 D-3</div></div>
        <div class="callout callout--gray"><div><span class="callout__title">참고</span>필요할 때 쓰는 회색 바탕 설명 상자입니다.</div></div>
      </div>
      <p class="text-body-2 g-muted g-note">세 프로덕트가 같은 부품을 씁니다 — 위에서 프로덕트를 바꾸면 버튼 · 라벨 색이 그 브랜드 색으로 바뀌고, 아래 사용 예도 그 프로덕트 것으로 바뀝니다 (피그마 Callout › 사용 예 Brand=Solarlease · Wattfin · Deeprenewables)</p>
      <p class="text-body-2 g-muted g-note">사용 예 — ① 제목 없음 · ② 본문 안 '라벨 값' 줄(라벨 .callout__label = 굵게 + 브랜드 글자색, 값 .callout__value = 굵게 + 기본 글자색) · ③ 버튼 있는 형태(.callout__actions — 문장 아래 12 · 버튼 사이 8 · 가운데, 버튼은 한 단계 작은 .btn--md 40)</p>
${CALLOUT_USES.map((u) => `      <div class="g-grid-2" id="callout-plain-${u.product}" data-only-product="${u.product}">
        <div class="callout callout--error"><div>${u.one}</div></div>
        <div class="callout callout--info"><div><span class="callout__title">${u.twoTitle}</span><span class="callout__label">이름</span> <b class="callout__value">김디자</b><br><span class="callout__label">휴대폰 번호</span> <b class="callout__value">010-9876-5432</b><br>${u.twoBody}</div></div>
        <div class="callout callout--info"><div><span class="callout__title">${u.threeTitle}</span>${u.threeBody}<div class="callout__actions"><a class="btn btn--primary btn--md" href="#callout">${u.b1}</a><a class="btn btn--secondary btn--md" href="#callout">${u.b2}</a></div></div></div>
      </div>`).join('\n')}
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">5. 표</h2><p class="text-body-2 g-muted g-note">.table-wrap &gt; .table (피그마 Table · Table/Cell) · 선 Border=Strong(기본) · Border=Default(.table-wrap--border-default) · 머리칸 thead th · 행 이름 tbody th · 값 td · 활성 열 칸마다 .is-active · 비활성 줄 tr.is-disabled · 수정 칸 .table__action · 목록 최대 폭 1200</p>
      ${[['', 'table', 'Border = Strong (기본) · 선명한 구분선 — 구획을 또렷하게 나눠야 하는 곳'], [' table-wrap--border-default', 'table-border-default', 'Border = Default · 연한 구분선 — 배경과 충분히 구분돼 선을 약하게 해도 되는 곳 (.table-wrap--border-default)']].map(([mod, id, label], i) => `
      <p class="text-body-2 g-muted" style="margin:${i ? 'var(--spacing-xl)' : '0'} 0 var(--spacing-xs)">${label}</p>
      <div class="wf-shell--list" style="padding:0">
        <div class="table-wrap${mod}" id="${id}">
          <table class="table">
            <thead><tr><th scope="col">설비 용량</th><th scope="col">STEP 1 소개형</th><th scope="col" class="is-active">STEP 2 동행형</th><th scope="col">관리</th></tr></thead>
            <tbody>
              <tr><th scope="row">100kW (약 200평)</th><td class="num">200만 원</td><td class="num is-active">500만 원</td><td><span class="table__action">확정 <button class="btn btn--secondary btn--xs" type="button">수정</button></span></td></tr>
              <tr><th scope="row">500kW (약 1,000평)</th><td class="num">1,000만 원</td><td class="num is-active">2,500만 원</td><td><span class="table__action">확정 <button class="btn btn--secondary btn--xs" type="button">수정</button></span></td></tr>
              <tr><th scope="row">1,000kW (약 2,000평)</th><td class="num">2,000만 원</td><td class="num is-active">5,000만 원</td><td><span class="table__action">확정 <button class="btn btn--secondary btn--xs" type="button">수정</button></span></td></tr>
              <tr class="is-disabled"><th scope="row">2,000kW (준비 중)</th><td>—</td><td class="is-active">—</td><td><span class="table__action">준비 중 <button class="btn btn--secondary btn--xs" type="button" disabled>수정</button></span></td></tr>
            </tbody>
          </table>
        </div>
      </div>`).join('')}
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">6. 배지 · 칩 · 진행 바</h2><p class="text-body-2 g-muted g-note">.badge · .chip.is-active · .progress</p>
      <div class="g-row"><span class="badge badge--primary">NEW</span><span class="badge badge--gray">마감</span><span class="badge badge--warning">모집 중</span><span class="badge badge--success">승인</span></div>
      <div class="chips"><button class="chip is-active">전체</button><button class="chip">태양광</button><button class="chip">풍력</button><button class="chip">ESS</button></div>
      <div class="progress" aria-label="모집률 68%"><span style="width:68%"></span></div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">6-1. 세그먼트 · 탭 · 페이지네이션</h2><p class="text-body-2 g-muted g-note">.segment .segment__item · .tabs .tab · .pagination (피그마 Segment/60 · 48/Tab Item · 36/Pagination)</p>
      <div class="g-grid-2">
        <div class="segment" role="group"><button class="segment__item" aria-pressed="true">검토 신청 <span class="badge badge--success">추천</span></button><button class="segment__item">간편조회</button></div>
        <div class="tabs" role="tablist"><button class="tab" aria-selected="true">탭 이름</button><button class="tab">탭 이름</button><button class="tab" disabled>탭 이름</button></div>
      </div>
      <h3 class="text-heading-6" style="margin-top:var(--spacing-xl)">탭 메뉴 1~3단계</h3><p class="text-body-2 g-muted">.tab-menu 안에 1단계 .tabs .tab → 2단계 .tabs-sub .tab-sub (회색 바탕) → 3단계 .chips.chips--scroll .chip--outline · 메뉴가 넘치면 좌우로 밀기 (피그마 Segment › Tab 메뉴 (1~3단계) · Tab Sub Item · Chip Outline)</p>
      <div class="g-tabmenu"><div class="g-tabmenu__item"><p class="text-caption-1 g-muted">① 1단계만</p><div class="g-tabmenu__screen tab-menu"><div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">내 투자</button><button class="tab" role="tab" aria-selected="false">계약</button><button class="tab" role="tab" aria-selected="false">정산</button></div></div></div><div class="g-tabmenu__item"><p class="text-caption-1 g-muted">② 1단계 + 2단계</p><div class="g-tabmenu__screen tab-menu"><div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">내 투자</button><button class="tab" role="tab" aria-selected="false">계약</button><button class="tab" role="tab" aria-selected="false">정산</button></div><div class="tabs-sub" role="tablist"><button class="tab-sub" role="tab" aria-selected="true">진행 중</button><button class="tab-sub" role="tab" aria-selected="false">완료</button><button class="tab-sub" role="tab" aria-selected="false">취소</button></div></div></div><div class="g-tabmenu__item"><p class="text-caption-1 g-muted">③ 1단계 + 2단계 + 3단계</p><div class="g-tabmenu__screen tab-menu"><div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">내 투자</button><button class="tab" role="tab" aria-selected="false">계약</button><button class="tab" role="tab" aria-selected="false">정산</button></div><div class="tabs-sub" role="tablist"><button class="tab-sub" role="tab" aria-selected="true">진행 중</button><button class="tab-sub" role="tab" aria-selected="false">완료</button><button class="tab-sub" role="tab" aria-selected="false">취소</button></div><div class="chips chips--scroll"><button class="chip chip--outline is-active">전체</button><button class="chip chip--outline">1개월</button><button class="chip chip--outline">3개월</button><button class="chip chip--outline">1년</button></div></div></div><div class="g-tabmenu__item"><p class="text-caption-1 g-muted">④ 메뉴가 많을 때 → 좌우로 밀기</p><div class="g-tabmenu__screen tab-menu"><div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">내 투자</button><button class="tab" role="tab" aria-selected="false">계약</button><button class="tab" role="tab" aria-selected="false">정산</button><button class="tab" role="tab" aria-selected="false">조합 가입</button><button class="tab" role="tab" aria-selected="false">서류</button><button class="tab" role="tab" aria-selected="false">알림</button></div><div class="tabs-sub" role="tablist"><button class="tab-sub" role="tab" aria-selected="true">진행 중</button><button class="tab-sub" role="tab" aria-selected="false">완료</button><button class="tab-sub" role="tab" aria-selected="false">취소</button><button class="tab-sub" role="tab" aria-selected="false">대기</button><button class="tab-sub" role="tab" aria-selected="false">보류</button><button class="tab-sub" role="tab" aria-selected="false">만료</button><button class="tab-sub" role="tab" aria-selected="false">해지</button><button class="tab-sub" role="tab" aria-selected="false">반려</button></div><div class="chips chips--scroll"><button class="chip chip--outline is-active">전체</button><button class="chip chip--outline">1개월</button><button class="chip chip--outline">3개월</button><button class="chip chip--outline">6개월</button><button class="chip chip--outline">1년</button><button class="chip chip--outline">3년</button><button class="chip chip--outline">직접 설정</button></div></div></div></div>
      <nav class="pagination" aria-label="페이지"><button class="pagination__arrow pagination__arrow--prev" disabled aria-label="이전"></button><a class="pagination__page" aria-current="page" href="#">1</a><a class="pagination__page" href="#">2</a><a class="pagination__page" href="#">3</a><a class="pagination__page" href="#">4</a><a class="pagination__page" href="#">5</a><button class="pagination__arrow pagination__arrow--next" aria-label="다음"></button></nav>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">6-2. 휴대폰 · 날짜 · 선택 상자 · CTA 바</h2><p class="text-body-2 g-muted g-note">.input--phone · .input--date · .input--select · .input--time · .input-pair · .input--xs · .input-group · .input-unit · .menu · .cta (피그마 Input/Phone · Calendar · Time · dropdown · Input/Inner · CTA)</p>
      <div class="wf-shell--form g-form">
        <div class="field"><label class="field__label">휴대전화 번호 <span class="req">*</span></label><input class="input input--phone" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="11" autocomplete="tel-national" placeholder="01012345678" oninput="this.value=this.value.replace(/\\D/g,'')"><span class="field__help">숫자만 입력 가능합니다.</span></div>
        <div class="field"><label class="field__label">날짜 <span class="req">*</span></label><input class="input input--date" type="date" value="2026-06-27"></div>
        <div class="field"><label class="field__label">날짜 · 시각 (예: 모집 시작)</label><div class="input-pair"><input class="input input--date" type="date" value="2026-06-27" aria-label="날짜"><select class="input input--select input--time" aria-label="시각">${TIME_OPTIONS}</select></div><span class="field__help">시각은 30분 간격 목록에서 고릅니다. 칸 어디를 눌러도 선택 창이 열립니다.</span></div>
        <div class="field"><label class="field__label">dropdown <span class="req">*</span></label><select class="input input--select"><option value="" selected disabled hidden>선택</option><option>공장/창고</option><option>상가</option><option>풀버전 다 노출시켜주세요 내용은 다 노출시켜주세요 풀버전 다 노출</option></select></div>
        <div class="field"><label class="field__label">작은 선택 상자 (높이 32)</label><select class="input input--select input--xs"><option>2026년</option><option>2025년</option></select></div>
        <div class="field"><label class="field__label">버튼이 안에 있는 입력창</label><div class="input-group"><input class="input" placeholder="인증번호 6자리"><button class="btn btn--secondary btn--xs" type="button">확인</button></div></div>
        <div class="field"><label class="field__label">지붕 면적 <span class="req">*</span></label><div class="input-unit"><input class="input" inputmode="numeric" placeholder="면적을 입력해 주세요"><span class="input-unit__text">평</span></div></div>
        <div class="field"><label class="field__label">dropdown (비활성)</label><select class="input input--select" disabled><option selected>선택</option></select></div>
        <p class="text-body-2 g-muted">드롭다운은 시스템 기본 select 를 씁니다. 마우스를 쓰는 PC·태블릿의 크롬·엣지에서는 펼친 목록 너비가 입력칸과 같고 열리면 화살표가 위로 바뀝니다. 사파리·파이어폭스·휴대폰은 시스템 목록이 그대로 뜹니다.</p>
        <div class="cta cta--shadow"><button class="btn btn--primary">CTA 버튼</button></div>
        <div class="cta"><button class="btn btn--reset">초기화</button><button class="btn btn--primary">CTA 버튼</button></div>
        <div class="cta cta--m"><button class="btn btn--primary">CTA 버튼 (M)</button></div>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">6-3. 아코디언</h2><p class="text-body-2 g-muted g-note">.accordion · .accordion__body (피그마 Accordion, State=Closed/Open). 닫힘·열림 모두 16 리듬, 본문 상자 안쪽 16</p>
      <div class="wf-shell--form">
        <details class="accordion"><summary>내 돈은 어디에 쓰이나요?</summary><div class="accordion__body">투자금은 조합 명의 계좌로 입금되어 연결된 지붕 발전소에 사용됩니다.</div></details>
        <details class="accordion" open><summary>이자는 어떻게 지급되나요?</summary><div class="accordion__body">매월 정해진 날, 세금을 원천징수한 세후 금액이 등록 계좌로 입금됩니다.</div></details>
        <details class="accordion"><summary>위험 안내</summary><div class="accordion__body">수익률은 목표치이며 변동될 수 있습니다. 원금 손실이 발생할 수 있습니다.</div></details>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">6-4. 딤 (준비 중)</h2><p class="text-body-2 g-muted g-note">.is-dim &gt; .dim &gt; .dim__icon + .dim__label (피그마 <a href="${figmaNode('dim')}" target="_blank" rel="noreferrer">3. Component › Dim</a>). 아직 고를 수 없는 카드를 막으로 덮는다 — 막 bg/dark 70%(테두리까지 · 둥글기는 상자와 같음) · Icon/36/ic_notice 를 text/inverse 로 · 아이콘 아래 12 에 heading-6/Bold 16/24 글(해요체 · 마침표 없음). 막 아래 내용은 지우지 않고 <code>inert</code> 로 못 누르게 · 버튼은 disabled</p>
      <div class="wf-section--subtle" style="padding:var(--spacing-lg); border-radius:var(--radius-md)">
        <div class="g-grid-3">
          <div class="card is-dim">
            <div inert>
              <div class="card__title">발전소 렌트</div><p class="card__desc">나눠 내고 갖는 내 발전소</p>
              <button class="btn btn--primary btn--block" style="margin-top:var(--spacing-md)" disabled>이 상품으로 상담받기</button>
            </div>
            <div class="dim" role="status"><span class="dim__icon" aria-hidden="true"></span><p class="dim__label">준비 중이에요</p></div>
          </div>
          <div class="card">
            <div class="card__title">지붕 임대</div><p class="card__desc">비교 — 고를 수 있는 카드(막 없음)</p>
            <button class="btn btn--primary btn--block" style="margin-top:var(--spacing-md)">이 상품으로 상담받기</button>
          </div>
        </div>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">7. 모션</h2><p class="text-body-2 g-noted g-muted g-note">.reveal (스크롤 등장) · .hover-lift · 시간/곡선은 motion.css 변수</p>
      <div class="g-grid-3">
        <div class="card reveal is-visible hover-lift"><div class="card__title">hover-lift</div><p class="card__desc">마우스를 올리면 살짝 떠오름</p></div>
        <div class="card reveal" data-reveal><div class="card__title">reveal</div><p class="card__desc">화면에 들어오면 올라오며 나타남</p></div>
        <div class="card reveal" data-reveal style="--reveal-delay: var(--motion-stagger)"><div class="card__title">reveal + stagger</div><p class="card__desc">한 박자 늦게</p></div>
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">8. 타이포그래피</h2><p class="text-body-2 g-muted g-note">텍스트 스타일 "단계/두께" = .text-&lt;단계&gt; + .font-&lt;두께&gt;</p>
      <div class="g-type">
${typeRows(FORMAT)}
      </div>
    </section>

    <section class="g-section">
      <h2 class="text-heading-4">9. 색 토큰 (Theme)</h2><p class="text-body-2 g-muted g-note">현재 Product · Theme 에서 실제로 계산된 값</p>
      <div class="g-swatches">
${swatches}
      </div>
    </section>
  </div>
  <footer class="wf-band"><div class="wf-shell g-footer text-body-2 font-medium">푸터 — 화면 전체 폭 · 안쪽 내용은 1560px 셸</div></footer>
</main>
<script>
(function () {
  var html = document.documentElement;
  var q = new URLSearchParams(location.search);
  var DEF = ${JSON.stringify(guide.default)};
  var PRODUCTS = ${JSON.stringify(PRODUCTS.map((p) => p.id))}, FORMATS = ${JSON.stringify(FORMATS.map(([v]) => v))}, VIEWS = ${JSON.stringify(VIEWS.map(([v]) => v))};
  function pick(list, v, d) { return list.indexOf(v) >= 0 ? v : d; }
  var brand = pick(PRODUCTS, q.get('brand'), DEF.product);
  if (q.get('theme')) html.setAttribute('data-theme', q.get('theme'));
  var format = pick(FORMATS, q.get('format'), DEF.format);
  function setFormat(f) { format = f; html.setAttribute('data-format', f); }
  var view = pick(VIEWS, q.get('view'), 'guide');
  function setView(v) { view = v; html.setAttribute('data-view', v); }
  function setBrand(b) {
    brand = b; html.setAttribute('data-product', b);
    document.querySelectorAll('style[data-brand]').forEach(function (s) { if (s.dataset.brand === b) s.removeAttribute('media'); else s.setAttribute('media', 'not all'); });
  }
  // 지금 상태를 주소에 남긴다 — 주소를 복사하면 같은 화면이 열린다 (브라우저가 막으면 무시)
  function saveUrl() {
    var p = new URLSearchParams();
    if (brand !== DEF.product) p.set('brand', brand);
    if (html.getAttribute('data-theme') !== DEF.theme) p.set('theme', html.getAttribute('data-theme'));
    if (format !== DEF.format) p.set('format', format);
    if (view !== 'guide') p.set('view', view);
    try { history.replaceState(null, '', (p.toString() ? '?' + p.toString() : location.pathname) + location.hash); } catch (e) {}
  }
  function sync() {
    saveUrl();
    document.querySelectorAll('.chip[data-set=brand]').forEach(function (c) { c.classList.toggle('is-active', c.dataset.value === brand); });
    document.querySelectorAll('.chip[data-set=theme]').forEach(function (c) { c.classList.toggle('is-active', html.getAttribute('data-theme') === c.dataset.value); });
    document.querySelectorAll('.g-tab[data-set=format]').forEach(function (c) { c.classList.toggle('is-active', c.dataset.value === format); });
    document.querySelectorAll('.g-view-tab[data-set=view]').forEach(function (c) { c.classList.toggle('is-active', c.dataset.value === view); });
    var cs = getComputedStyle(html);
    document.querySelectorAll('[data-token]').forEach(function (el) { el.textContent = cs.getPropertyValue('--color-' + el.dataset.token.replace(/\\//g, '-')).trim(); });
    document.querySelectorAll('[data-var]').forEach(function (el) { el.textContent = cs.getPropertyValue(el.dataset.var).trim(); }); // 채널 역할 색 견본 (2026-11-12)
  }
  document.querySelectorAll('.chip[data-set=brand]').forEach(function (c) { c.addEventListener('click', function () { setBrand(c.dataset.value); sync(); }); });
  document.querySelectorAll('.chip[data-set=theme]').forEach(function (c) { c.addEventListener('click', function () { html.setAttribute('data-theme', c.dataset.value); sync(); }); });
  document.querySelectorAll('.g-tab[data-set=format]').forEach(function (c) { c.addEventListener('click', function () { setFormat(c.dataset.value); sync(); }); });
  document.querySelectorAll('.g-view-tab[data-set=view]').forEach(function (c) { c.addEventListener('click', function () { setView(c.dataset.value); sync(); }); });
  setBrand(brand); setFormat(format); setView(view); sync();
  // 구성 현황의 칸 → 그 프로덕트 · 포맷의 디자인 가이드
  document.querySelectorAll('[data-goto-brand]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setBrand(a.dataset.gotoBrand); setFormat(a.dataset.gotoFormat); setView('guide'); sync(); window.scrollTo(0, 0); }); });
  // 히스토리 필터 — 프로덕트(또는 포맷)를 고르면 그 태그 항목 + 공통 항목
  var hf = { product: 'all', format: 'all' };
  var rows = document.querySelectorAll('.g-hist-row');
  function hit(list, v) { return v === 'all' || list.indexOf(v) >= 0 || (v !== 'common' && list.indexOf('common') >= 0); }
  function filterHistory() {
    var n = 0;
    rows.forEach(function (r) { var ok = hit(r.dataset.products.split(' '), hf.product) && hit(r.dataset.formats.split(' '), hf.format); r.hidden = !ok; if (ok) n++; });
    document.querySelectorAll('.chip[data-hfilter]').forEach(function (c) { c.classList.toggle('is-active', hf[c.dataset.hfilter] === c.dataset.value); });
    document.querySelector('.g-hist-count').textContent = n + ' / ' + rows.length + '건';
  }
  document.querySelectorAll('.g-copy__btn').forEach(function (b) { b.addEventListener('click', function () {
    var box = b.parentNode.querySelector('.g-copy__text'), t = box.textContent;
    var done = function () { b.textContent = '복사됨'; setTimeout(function () { b.textContent = '복사'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done); else { var r = document.createRange(); r.selectNodeContents(box); var s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); done(); }
  }); });
  document.querySelectorAll('.chip[data-hfilter]').forEach(function (c) { c.addEventListener('click', function () { hf[c.dataset.hfilter] = c.dataset.value; filterHistory(); }); });
  filterHistory();
  // 아이콘 — 찾기 · 배경 · PNG 배율 · 다운로드. PNG 는 내장 SVG 를 그 자리에서 캔버스에 그려 만든다
  var iconBg = 'auto', pngScale = 1, iconCards = document.querySelectorAll('.g-icon');
  function iconUi() {
    html.setAttribute('data-iconbg', iconBg);
    document.querySelectorAll('.chip[data-bg]').forEach(function (c) { c.classList.toggle('is-active', c.dataset.bg === iconBg); });
    document.querySelectorAll('.chip[data-pngscale]').forEach(function (c) { c.classList.toggle('is-active', +c.dataset.pngscale === pngScale); });
  }
  function iconFilter() {
    var q = document.querySelector('.g-icon-search').value.trim().toLowerCase(), n = 0;
    iconCards.forEach(function (card) { var ok = !q || card.dataset.search.indexOf(q) >= 0; card.hidden = !ok; if (ok) n++; });
    document.querySelectorAll('.g-icon-sec').forEach(function (s) { s.hidden = !s.querySelector('.g-icon:not([hidden])'); });
    document.querySelector('.g-icon-count').textContent = n + ' / ' + iconCards.length + '개';
  }
  function saveFile(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function svgText(img) {
    var bin = atob(img.src.slice(img.src.indexOf(',') + 1));
    return new TextDecoder().decode(Uint8Array.from(bin, function (ch) { return ch.charCodeAt(0); }));
  }
  document.querySelectorAll('.g-tabmenu .tab, .g-tabmenu .tab-sub, .g-tabmenu .chip').forEach(function (b) { b.addEventListener('click', function () { b.parentNode.querySelectorAll(':scope > *').forEach(function (x) { x.setAttribute('aria-selected', 'false'); x.classList.remove('is-active'); }); if (b.classList.contains('chip')) { b.classList.add('is-active'); b.removeAttribute('aria-selected'); } else b.setAttribute('aria-selected', 'true'); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }); });
  document.querySelectorAll('.chip[data-bg]').forEach(function (c) { c.addEventListener('click', function () { iconBg = c.dataset.bg; iconUi(); }); });
  document.querySelectorAll('.chip[data-pngscale]').forEach(function (c) { c.addEventListener('click', function () { pngScale = +c.dataset.pngscale; iconUi(); }); });
  document.querySelector('.g-icon-search').addEventListener('input', iconFilter);
  document.querySelectorAll('[data-dl]').forEach(function (b) { b.addEventListener('click', function () {
    var img = b.closest('.g-icon').querySelector('img'), name = img.dataset.file;
    if (b.dataset.dl === 'svg') return saveFile(new Blob([svgText(img)], { type: 'image/svg+xml' }), name + '.svg');
    var w = +img.getAttribute('width') * pngScale, h = +img.getAttribute('height') * pngScale, src = new Image();
    src.onload = function () {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(src, 0, 0, w, h);
      c.toBlob(function (blob) { saveFile(blob, name + (pngScale > 1 ? '@' + pngScale + 'x' : '') + '.png'); }, 'image/png');
    };
    src.src = img.src;
  }); });
  // 이미지(비트맵 PNG) — 내장된 1x · 2x 파일을 그대로 저장한다 (2026-11-27)
  document.querySelectorAll('[data-dlimg]').forEach(function (b) { b.addEventListener('click', function () {
    var img = b.closest('.g-icon').querySelector('img'), two = b.dataset.dlimg === '2';
    fetch(two ? img.dataset.src2x : img.src).then(function (r) { return r.blob(); }).then(function (blob) { saveFile(blob, img.dataset.file + (two ? '@2x' : '') + '.png'); });
  }); });
  iconUi(); iconFilter();
  // 주소의 #icon-72 같은 위치로 이동 — 보기가 정해진 뒤에야 그 섹션이 보이므로 여기서 한 번 더 스크롤
  var target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView();
  // 스크롤 등장 (motion.css .reveal) — 사이트의 useReveal 훅과 같은 동작
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } }); }, { threshold: 0.2 });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
})();
</script>
</body>
</html>
`;
mkdirSync(join(design, 'gallery'), { recursive: true });
writeFileSync(join(design, 'gallery', 'index.html'), html);
copyFileSync(join(root, 'tokens.json'), join(design, 'gallery', 'tokens.json'));
copyFileSync(join(root, 'guide.json'), join(design, 'gallery', 'guide.json'));

console.log(`built → design/design-system/dist/{${BRANDS.map((b) => b.toLowerCase()).join(',')}}.css (+ .${CHANNELS.join('/.')}.css) · design/gallery/index.html · design/gallery/tokens.json · design/gallery/guide.json · 아이콘 ${ICONS.icons.length}개 · 로고 ${LOGOS.logos.length}개${existsSync(site) ? ' · code/wattpin-main/app/styles/' : ''}`);

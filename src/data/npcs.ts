import { ScenarioId } from './scenarios';

export type NpcAvatarType =
  | 'principal'
  | 'nurse'
  | 'nutritionist'
  | 'science'
  | 'pe'
  | 'friend_boy'
  | 'friend_girl'
  | 'librarian'
  | 'artist'
  | 'guard'
  | 'janitor'
  | 'kid';

export interface NpcDialogueChoice {
  label: string;
  playerLine: string;
  npcReply: string;
  mood: 'happy' | 'laugh' | 'serious' | 'cheer';
  tip?: string;
  suggestWaypointId?: ScenarioId;
}

export interface CampusNpc {
  id: string;
  name: string;
  role: string;
  zoneLabel: string;
  floor: 1 | 2;
  isIndoor: boolean;
  position: { x: number; y: number; z: number };
  facingYaw: number;
  accentColor: string;
  avatarType: NpcAvatarType;
  style: {
    jacketColor: number;
    pantsColor: number;
    hairColor: number;
    tieColor: number;
    backpackColor: number;
    skinColor?: number;
  };
  ambientBubble: string;
  ambientBubbleAfterFix?: string;
  situationDesc: string;
  relatedScenarioId?: ScenarioId;
  healsPlayer?: boolean;
  greeting: string;
  greetingAfterFix?: string;
  choices: NpcDialogueChoice[];
}

export const CAMPUS_NPCS: CampusNpc[] = [
  {
    id: 'principal',
    name: '김안전 교장선생님',
    role: '교장선생님',
    zoneLabel: '본관 앞 광장',
    floor: 1,
    isIndoor: false,
    position: { x: -4.2, y: 0, z: 11.2 },
    facingYaw: 0.35,
    accentColor: '#38bdf8',
    avatarType: 'principal',
    style: {
      jacketColor: 0x334155,
      pantsColor: 0x1e293b,
      hairColor: 0x94a3b8,
      tieColor: 0xf59e0b,
      backpackColor: 0x1e293b,
    },
    ambientBubble: '안전학교 프로젝트에 온 걸 환영하네!',
    situationDesc: '정문 앞 「안전학교 프로젝트」 간판 아래에서 순찰대원을 반갑게 맞이하는 중',
    greeting:
      '어서 오게, 학생 안전 순찰대장! 우리 「안전학교 프로젝트」 캠퍼스는 지금 쉬는 시간이라 곳곳이 북적북적하다네. 교실부터 급식실, 과학실, 2층 도서관까지 둘러보며 위험한 상황이 보이면 꼭 도와주게나!',
    choices: [
      {
        label: '어디부터 순찰하면 좋을까요?',
        playerLine: '교장선생님! 지금 제일 급하게 확인해봐야 할 곳이 어디인가요?',
        npcReply:
          '음, 방금 본관 1층 복도에서 아이들이 뛰노는 소리가 크게 들리더군! 복도랑 중앙 계단 쪽을 먼저 가보고, 2층 계단을 올라가면 도서관과 미술실도 있으니 천천히 살펴보게.',
        mood: 'serious',
        tip: 'M키(또는 안전 수첩 버튼)를 누르면 40곳의 사고 지점을 한눈에 보고 바로 이동할 수 있습니다.',
        suggestWaypointId: 'hallway',
      },
      {
        label: '간판이 새로 바뀌어서 멋져요!',
        playerLine: '본관 위 「안전학교 프로젝트」 간판이 정말 잘 보이네요!',
        npcReply:
          '하하, 그렇지? 특정 학교 이름이 아니라 전국 모든 학생이 함께 만드는 안전 캠퍼스라는 뜻을 담았지. 자네가 배지를 많이 모을수록 학교가 점점 더 안전해질 걸세!',
        mood: 'happy',
        tip: '캠퍼스 곳곳의 선생님·친구들과 대화하면 숨은 이야기와 보너스 안전 점수를 얻을 수 있어요.',
      },
      {
        label: '사고를 겪으면 체력이 깎이나요?',
        playerLine: '계단에서 미끄러지거나 다치면 어떻게 회복하나요?',
        npcReply:
          '걱정 말게! 본관 1층 중앙에 있는 보건실에 가면 박보건 선생님이 시원하게 치료해 주신다네. 물론 아예 다치지 않도록 계단과 복도에서는 천천히 걷는 게 최고지!',
        mood: 'cheer',
      },
    ],
  },
  {
    id: 'nurse',
    name: '박보건 선생님',
    role: '보건선생님',
    zoneLabel: '1층 보건실',
    floor: 1,
    isIndoor: true,
    position: { x: 5.5, y: 0, z: -8.2 },
    facingYaw: 0.15,
    accentColor: '#34d399',
    avatarType: 'nurse',
    style: {
      jacketColor: 0xf8fafc,
      pantsColor: 0x38bdf8,
      hairColor: 0x3b2f2f,
      tieColor: 0xef4444,
      backpackColor: 0x0ea5e9,
    },
    ambientBubble: '다친 데 있으면 보건실로 어서 와!',
    ambientBubbleAfterFix: '약품 정리 도와줘서 정말 고마워!',
    situationDesc: '하얀 가운을 입고 구급함과 얼음찜질팩을 정리하며 웃고 있는 중',
    relatedScenarioId: 'nurse_med',
    healsPlayer: true,
    greeting:
      '어머, 순찰대장 왔구나! 쉬는 시간마다 뛰어다니다 무릎 까져서 오는 친구들이 너무 많아. 잠깐, 너도 순찰하느라 지쳤지? 선생님이 얼음팩이랑 비타민 챙겨줄게! (안전체력 100% 회복!)',
    greetingAfterFix:
      '아까 약품 안전 수칙까지 완벽하게 챙겨줘서 보건실이 훨씬 든든해졌어! 언제든 순찰하다 다치거나 피곤하면 여기로 와서 체력 회복하고 가렴!',
    choices: [
      {
        label: '가장 많이 다쳐서 오는 사고가 뭐예요?',
        playerLine: '선생님, 보건실에 제일 자주 오는 부상이 어떤 거예요?',
        npcReply:
          '단연 1위는 복도·계단에서 뛰다가 넘어지는 찰과상과 발목 접질림이야! 2위는 화장실 물기 때문에 미끄러지는 사고고. 뛰지 않기만 해도 보건실이 절반은 한가해질 텐데 말이야.',
        mood: 'serious',
        tip: '출혈이 있을 땐 깨끗한 거즈로 직접 압박하고, 삔 곳은 15분간 냉찜질 후 보건실에 방문하세요.',
      },
      {
        label: '코피가 나면 고개를 뒤로 젖히나요?',
        playerLine: '친구 코피가 나면 고개를 뒤로 젖히고 목 뒤를 치면 되죠?',
        npcReply:
          '앗, 절대 안 돼! 고개를 뒤로 젖히면 피가 목구멍으로 넘어가서 구토나 기도 막힘이 생길 수 있어. 고개를 살짝 앞으로 숙이고 콧방울을 10분간 꾹 눌러줘야 해!',
        mood: 'laugh',
        tip: '코피 응급처치: 고개는 앞으로 숙이고, 양쪽 콧방울을 10분간 부드럽게 압박하기!',
      },
      {
        label: '치료해 주셔서 감사합니다!',
        playerLine: '덕분에 힘이 펄펄 나요! 다시 순찰 다녀올게요!',
        npcReply:
          '그래그래, 순찰대장도 뛰지 말고 조심해서 다녀! 혹시 친구가 다친 걸 보면 당황하지 말고 바로 선생님 불러오는 거 잊지 마!',
        mood: 'cheer',
      },
    ],
  },
  {
    id: 'nutritionist',
    name: '최급식 영양사 선생님',
    role: '영양사 선생님',
    zoneLabel: '1층 급식실',
    floor: 1,
    isIndoor: true,
    position: { x: -33.2, y: 0, z: -5.5 },
    facingYaw: 0.4,
    accentColor: '#fb923c',
    avatarType: 'nutritionist',
    style: {
      jacketColor: 0xfef3c7,
      pantsColor: 0x475569,
      hairColor: 0x292524,
      tieColor: 0xf97316,
      backpackColor: 0x94a3b8,
    },
    ambientBubble: '오늘 급식 치즈돈까스랑 미역국이야~',
    ambientBubbleAfterFix: '급식실 바닥 닦아줘서 너무 고마워!',
    situationDesc: '급식실 배식대 앞에서 맛있는 냄새와 함께 학생들을 맞이하는 중',
    relatedScenarioId: 'cafe_spill',
    greeting:
      '안녕! 오늘 메뉴가 치즈돈까스랑 따끈한 소고기 미역국이라 애들이 엄청 들떴어! 그런데 빨리 먹으려고 식판 들고 뛰거나 장난치는 친구들이 있어서 걱정이야.',
    greetingAfterFix:
      '방금 바닥 국물 사고도 깔끔하게 해결해 줬구나! 덕분에 오늘 점심시간은 아무도 안 미끄러지고 맛있게 먹을 수 있겠어!',
    choices: [
      {
        label: '치즈돈까스라니!! 저도 빨리 뛰어가야겠어요!',
        playerLine: '헐 치즈돈까스요?! 당장 달려가서 1등으로 줄 설래요!',
        npcReply:
          '어허! 순찰대장이 그러면 어떡해~ 돈까스는 넉넉하게 튀겨놨으니까 절대 뛰지 마! 뜨거운 국 들고 부딪히면 맛있는 밥도 못 먹고 화상 입는다고!',
        mood: 'laugh',
        tip: '식판은 반드시 두 손으로 수평을 유지해 천천히 옮기세요.',
        suggestWaypointId: 'cafe_soup',
      },
      {
        label: '급식실에서 제일 조심할 점이 뭐예요?',
        playerLine: '급식실 순찰할 때 어떤 위험을 집중해서 보면 될까요?',
        npcReply:
          '네 가지야! 뜨거운 국 화상, 바닥에 흘린 국물 미끄러짐, 젓가락 입에 물고 걷기, 그리고 급하게 먹다 목이 막히는 기도 폐쇄! 안쪽 테이블을 꼭 살펴봐 줘.',
        mood: 'serious',
        suggestWaypointId: 'cafe_choke',
      },
    ],
  },
  {
    id: 'science_teacher',
    name: '이과학 선생님',
    role: '과학 선생님',
    zoneLabel: '1층 과학실',
    floor: 1,
    isIndoor: true,
    position: { x: 33.4, y: 0, z: -5.8 },
    facingYaw: -0.45,
    accentColor: '#a78bfa',
    avatarType: 'science',
    style: {
      jacketColor: 0xe2e8f0,
      pantsColor: 0x312e81,
      hairColor: 0x1e1b4b,
      tieColor: 0x7c3aed,
      backpackColor: 0x4c1d95,
    },
    ambientBubble: '실험 전엔 보안경! 냄새는 손바람으로!',
    ambientBubbleAfterFix: '알코올램프 안전하게 껐구나, 훌륭해!',
    situationDesc: '보안경을 이마에 올리고 실험대 위 기구들을 점검하는 중',
    relatedScenarioId: 'lab_heat',
    greeting:
      '오, 안전 순찰대장! 마침 잘 왔어. 오늘 5교시 연소 실험을 준비 중인데, 학생들이 호기심이 너무 넘쳐서 알코올램프에 장난을 치거나 깨진 비커를 맨손으로 줍곤 해!',
    greetingAfterFix:
      '역시 과학적 사고력과 안전 의식을 겸비했군! 아까 알코올램프 불꽃도 완벽하게 처리해 줬지? 훌륭한 과학자가 될 자질이 보여!',
    choices: [
      {
        label: '알코올램프는 입으로 후~ 불어 끄면 안 되나요?',
        playerLine: '선생님, 생일 초처럼 입으로 후 불면 빨리 꺼지지 않나요?',
        npcReply:
          '으악, 절대 금물!! 입으로 불면 불꽃이 알코올 통 안으로 역화해서 폭발할 수 있어! 반드시 뚜껑을 옆에서 살짝 덮어 산소를 차단해야 한단다.',
        mood: 'serious',
        tip: '알코올램프는 뚜껑으로 덮어 끄고, 화재 시 물 대신 젖은 걸레나 모래로 덮으세요.',
        suggestWaypointId: 'lab_heat',
      },
      {
        label: '실험실 냄새 맡는 법을 알려주세요!',
        playerLine: '시약 냄새를 확인할 때 코를 가까이 대면 안 되죠?',
        npcReply:
          '정답! 고개를 약간 떨어뜨리고 손바닥으로 공기를 살살 부쳐서 맡아야 해. 직접 들이마시면 기도가 다칠 수 있거든. 안쪽 실험대들도 한번 점검해 볼래?',
        mood: 'happy',
        suggestWaypointId: 'lab_chem',
      },
    ],
  },
  {
    id: 'janitor',
    name: '김반장 주무관님',
    role: '시설 주무관님',
    zoneLabel: '1층 화장실 앞',
    floor: 1,
    isIndoor: true,
    position: { x: 18.2, y: 0, z: -2.0 },
    facingYaw: 0.25,
    accentColor: '#38bdf8',
    avatarType: 'janitor',
    style: {
      jacketColor: 0x0284c7,
      pantsColor: 0x1e293b,
      hairColor: 0x52525b,
      tieColor: 0xfacc15,
      backpackColor: 0x0369a1,
    },
    ambientBubble: '아이고, 누가 또 화장실 물을 틀어놨나...',
    ambientBubbleAfterFix: '수도꼭지 잠그고 표지판 세워줘서 고마워!',
    situationDesc: '화장실 입구에서 밀대와 노란 미끄럼주의 표지판을 들고 한숨 쉬는 중',
    relatedScenarioId: 'restroom',
    greeting:
      '어이구, 순찰대장 학생! 방금 화장실 안에서 물 넘치는 소리가 들리지 않아? 누군가 장난치고 수도꼭지를 안 잠그고 나간 모양이야. 바닥이 젖으면 누가 들어오다 꽈당 넘어질 텐데 큰일이네!',
    greetingAfterFix:
      '이야, 순찰대장이 벌써 수도꼭지도 잠그고 미끄럼 주의 표지판까지 세워뒀구먼! 자네 덕분에 오늘 화장실 사고는 완벽하게 예방됐어. 정말 고맙네!',
    choices: [
      {
        label: '제가 지금 바로 확인해 볼게요!',
        playerLine: '주무관님 걱정 마세요! 제가 화장실 들어가서 확인하고 정리할게요!',
        npcReply:
          '오, 역시 든든하구먼! 들어갈 때 절대 뛰지 말고 조심조심 걸어 들어가게. 물웅덩이를 밟고 뛰면 스케이트 타듯 휙 미끄러진다네!',
        mood: 'cheer',
        suggestWaypointId: 'restroom',
      },
      {
        label: '식수대 쪽도 바닥이 미끄럽던데요?',
        playerLine: '화장실 옆 식수대에서도 친구들이 물장난을 치고 있었어요.',
        npcReply:
          '맞아, 식수대 주변도 물이 튀면 엄청 미끄럽지. 물 마실 땐 장난치지 말고 흘린 물은 휴지로 닦아주는 습관이 중요하다네!',
        mood: 'serious',
        suggestWaypointId: 'hallway_fountain',
      },
    ],
  },
  {
    id: 'corridor_duo',
    name: '민수 (장난꾸러기)',
    role: '1학년 친구',
    zoneLabel: '1층 중앙 복도',
    floor: 1,
    isIndoor: true,
    position: { x: -12.6, y: 0, z: 1.5 },
    facingYaw: 1.3,
    accentColor: '#fbbf24',
    avatarType: 'friend_boy',
    style: {
      jacketColor: 0x2563eb,
      pantsColor: 0x1e293b,
      hairColor: 0x1c1917,
      tieColor: 0xef4444,
      backpackColor: 0xf59e0b,
    },
    ambientBubble: '야! 매점까지 누가 먼저 가나 내기할래?!',
    ambientBubbleAfterFix: '알았어, 이제 복도에선 살살 걸을게~',
    situationDesc: '복도에서 출발 자세를 취하며 친구와 달리기 내기를 하려는 중',
    relatedScenarioId: 'hallway',
    greeting:
      '야야! 순찰대장! 마침 잘 만났다! 지금 복도 끝에서 계단까지 3초 만에 주파하기 내기하려고 하는데, 너도 같이 뛸래?! 아, 교실 문 열려도 내가 피하면 되지 뭐~',
    greetingAfterFix:
      '에휴~ 알았어, 아까 너한테 복도 안전 수칙 듣고 반성했어! 진짜 갑자기 교실 문 열렸으면 코 부딪힐 뻔했잖아. 이제 우측통행으로 걸어 다닐게!',
    choices: [
      {
        label: '안 돼! 갑자기 교실 문 열리면 크게 다쳐!',
        playerLine: '민수야, 복도에서 뛰다가 교실 문에 부딪히면 이마 찢어지고 친구도 다쳐!',
        npcReply:
          '으음... 말 듣고 보니까 진짜 무섭네. 저번에도 옆 반 애가 문에 부딪혀서 혹이 달걀만 하게 났었거든. 알았어, 달리기 내기는 운동장 나가서 할게!',
        mood: 'serious',
        tip: '복도에서는 우측통행으로 천천히 걷고, 교실 문 앞에서는 속도를 줄이세요.',
      },
      {
        label: '뛰기 내기는 운동장 트랙에서 정정당당하게 하자!',
        playerLine: '달리기 실력은 넓은 운동장에서 보여줘야지! 복도에선 걸어가자!',
        npcReply:
          '오! 그 말도 일리가 있네! 좋아, 점심시간에 운동장 가서 제대로 붙자! 복도에서는 안전하게 우측통행~',
        mood: 'happy',
      },
    ],
  },
  {
    id: 'soccer_captain',
    name: '수진 (축구부 주장)',
    role: '축구부 주장',
    zoneLabel: '안전학교 운동장',
    floor: 1,
    isIndoor: false,
    position: { x: -13.5, y: 0, z: 22.5 },
    facingYaw: -0.6,
    accentColor: '#10b981',
    avatarType: 'friend_girl',
    style: {
      jacketColor: 0x059669,
      pantsColor: 0x0f172a,
      hairColor: 0x27272a,
      tieColor: 0xfacc15,
      backpackColor: 0x065f46,
    },
    ambientBubble: '골대 매달리면 진짜 큰일 난다고!!',
    ambientBubbleAfterFix: '운동장이 안전해져서 축구할 맛 난다!',
    situationDesc: '운동장 중앙에서 축구공을 옆에 끼고 주변을 살피며 외치는 중',
    relatedScenarioId: 'rocks',
    greeting:
      '어이, 순찰대장! 저쪽 구석 좀 봐봐. 누가 장난으로 운동장에 돌멩이를 던지고 있고, 저기 골대에 매달려서 그네 타는 애들도 있더라! 경기하다 다칠까 봐 신경 쓰여 죽겠어.',
    greetingAfterFix:
      '와, 돌 던지던 친구까지 말려줘서 고마워! 이제 마음 놓고 패스 연습할 수 있겠다. 역시 우리 학교 최고의 안전 수호대야!',
    choices: [
      {
        label: '골대가 그렇게 쉽게 넘어지나요?',
        playerLine: '축구 골대 엄청 무거워 보이는데 매달린다고 넘어지나요?',
        npcReply:
          '완전 위험해! 고정 안 된 이동식 골대에 사람이 매달리면 무게중심이 앞으로 쏠려서 그대로 덮쳐버려. 실제로 학교에서 제일 무서운 중대 사고 중 하나야!',
        mood: 'serious',
        suggestWaypointId: 'yard_goal',
      },
      {
        label: '돌 던지는 친구한테 지금 가볼게!',
        playerLine: '알겠어! 돌 던지기랑 모래 장난부터 바로 가서 정리하고 올게!',
        npcReply:
          '응, 부탁해! 운동장에선 공만 차고 돌이나 모래는 절대 던지면 안 된다는 걸 확실히 알려줘!',
        mood: 'cheer',
        suggestWaypointId: 'rocks',
      },
    ],
  },
  {
    id: 'pe_teacher',
    name: '정체육 선생님',
    role: '체육 선생님',
    zoneLabel: '동쪽 체육관',
    floor: 1,
    isIndoor: true,
    position: { x: 40.2, y: 0, z: 24.5 },
    facingYaw: -1.35,
    accentColor: '#22c55e',
    avatarType: 'pe',
    style: {
      jacketColor: 0x0f766e,
      pantsColor: 0x0f172a,
      hairColor: 0x18181b,
      tieColor: 0xfef08a,
      backpackColor: 0x115e59,
    },
    ambientBubble: '자~ 체육관 들어오면 준비운동부터! 하나 둘!',
    ambientBubbleAfterFix: '안전매트 점검 완료! 완벽한 자세야!',
    situationDesc: '체육관 입구에서 호루라기를 목에 걸고 힘차게 스트레칭 시범을 보이는 중',
    relatedScenarioId: 'gym_mat',
    greeting:
      '삐익~! 반갑다 순찰대장! 체육관에 잘 왔다! 요즘 친구들이 마음만 급해서 준비운동도 안 하고 바로 뜀틀을 넘거나 농구 시합을 하다가 발목을 삐는 경우가 많아!',
    greetingAfterFix:
      '오! 뜀틀 앞 안전매트까지 확인해 줬구나! 운동 실력보다 100배 중요한 게 바로 안전하게 운동하는 습관이지! 최고다!',
    choices: [
      {
        label: '준비운동을 꼭 5분 넘게 해야 하나요?',
        playerLine: '선생님, 그냥 바로 뛰면서 몸 풀면 안 되나요?',
        npcReply:
          '하하, 차가운 고무줄을 갑자기 확 당기면 뚝 끊어지지? 근육과 인대도 똑같아! 목·어깨·허리·무릎·발목을 5분만 풀어줘도 부상 위험이 확 줄어든다!',
        mood: 'happy',
        suggestWaypointId: 'gym_warmup',
      },
      {
        label: '뜀틀 착지할 때 주의할 점은요?',
        playerLine: '뜀틀 넘을 때 제일 중요한 안전 수칙이 뭔가요?',
        npcReply:
          '첫째, 착지 지점에 두꺼운 안전매트가 밀리지 않게 깔려 있는지 확인! 둘째, 앞사람이 완전히 매트를 벗어난 뒤에 출발하기! 지금 안쪽 매트도 확인해 볼래?',
        mood: 'serious',
        suggestWaypointId: 'gym_mat',
      },
    ],
  },
  {
    id: 'playground_kid',
    name: '서연 (놀이터 친구)',
    role: '저학년 친구',
    zoneLabel: '서쪽 놀이터',
    floor: 1,
    isIndoor: false,
    position: { x: -41.5, y: 0, z: 25.0 },
    facingYaw: 0.9,
    accentColor: '#f472b6',
    avatarType: 'kid',
    style: {
      jacketColor: 0xec4899,
      pantsColor: 0x334155,
      hairColor: 0x451a03,
      tieColor: 0xfef08a,
      backpackColor: 0xf472b6,
    },
    ambientBubble: '미끄럼틀 거꾸로 올라가면 안 되는데~',
    ambientBubbleAfterFix: '언니·오빠 덕분에 놀이터가 재밌고 안전해!',
    situationDesc: '놀이터 미끄럼틀과 철봉 앞에서 친구들을 걱정스럽게 바라보는 중',
    relatedScenarioId: 'yard_slide',
    greeting:
      '안녕 순찰대장! 저기 봐, 미끄럼틀 내려오는 쪽으로 거꾸로 올라가려는 애가 있어! 위에서 내려오는 친구랑 쿵 부딪히면 어떡해? 철봉에서도 손 놓고 묘기 부리려던데 무서워!',
    greetingAfterFix:
      '와아~ 순찰대장이 안전하게 놀자고 알려줘서 이제 다들 차례차례 줄 서서 타! 고마워!',
    choices: [
      {
        label: '미끄럼틀은 계단으로 올라가서 앉아서 내려와야지!',
        playerLine: '맞아, 서연아! 미끄럼틀 역주행은 진짜 위험해. 내가 가서 알려줄게!',
        npcReply:
          '응! 꼭 앉아서 다리부터 내려오고, 내려오자마자 비켜줘야 안 부딪힌다고 전해줘!',
        mood: 'cheer',
        suggestWaypointId: 'yard_slide',
      },
      {
        label: '철봉 탈 때 조심할 것도 있니?',
        playerLine: '철봉 쪽도 위험해 보이는데 어떻게 놀아야 안전할까?',
        npcReply:
          '두 손으로 꽉 잡고, 밑에 친구가 지나갈 땐 내려오면 안 돼! 그리고 물 묻은 손으로 잡으면 미끄러져서 떨어진대!',
        mood: 'happy',
        suggestWaypointId: 'yard_bars',
      },
    ],
  },
  {
    id: 'crossing_guard',
    name: '이배움 지킴이 선생님',
    role: '배움터 지킴이',
    zoneLabel: '정문 · 스쿨존 통학로',
    floor: 1,
    isIndoor: false,
    position: { x: 6.2, y: 0, z: 43.4 },
    facingYaw: -2.6,
    accentColor: '#facc15',
    avatarType: 'guard',
    style: {
      jacketColor: 0xeab308,
      pantsColor: 0x1e293b,
      hairColor: 0x64748b,
      tieColor: 0x1d4ed8,
      backpackColor: 0x334155,
    },
    ambientBubble: '횡단보도에선 멈추고! 좌우 살피고! 손 들고!',
    ambientBubbleAfterFix: '오늘 등하굣길도 안전 무사고 달성!',
    situationDesc: '형광 안전조끼를 입고 스쿨존 횡단보도 앞을 든든하게 지키는 중',
    relatedScenarioId: 'gate_crosswalk',
    greeting:
      '반가워요, 학생 안전 순찰대장! 매일 아침 등하굣길 여기서 지켜보면요, 초록불 켜지자마자 앞만 보고 뛰어나가거나 스마트폰 보면서 걷는 친구들이 꼭 있어요. 아찔할 때가 한두 번이 아니랍니다!',
    greetingAfterFix:
      '횡단보도 안전 수칙을 완벽하게 익혔군요! 학생 스스로 멈추고 좌우를 살피는 습관이 최고의 교통사고 예방법이랍니다!',
    choices: [
      {
        label: '초록불이면 바로 건너도 되는 거 아니에요?',
        playerLine: '신호등이 초록불로 바뀌면 차가 다 멈추니까 바로 뛰어가도 되죠?',
        npcReply:
          '천만에요! 신호가 바뀌어도 미처 못 멈추고 지나가는 차량이 있을 수 있어요. 반드시 3초 멈춤, 차가 완전히 선 걸 눈으로 확인하고 손을 들고 건너야 해요!',
        mood: 'serious',
        suggestWaypointId: 'gate_crosswalk',
      },
      {
        label: '교내 자전거 탈 때 수칙도 알려주세요!',
        playerLine: '정문 옆 자전거 거치대까지 자전거 타고 들어가도 되나요?',
        npcReply:
          '교문 안쪽은 걸어 다니는 친구들이 많아서 반드시 자전거에서 내려 끌고 이동해야 해요! 도로 주행할 땐 헬멧 착용도 필수랍니다!',
        mood: 'happy',
        suggestWaypointId: 'gate_bike',
      },
    ],
  },
  {
    id: 'librarian',
    name: '하은 (2층 도서부원)',
    role: '2층 도서부',
    zoneLabel: '2층 도서관',
    floor: 2,
    isIndoor: true,
    position: { x: -11.5, y: 4.2, z: -7.5 },
    facingYaw: 0.7,
    accentColor: '#c084fc',
    avatarType: 'librarian',
    style: {
      jacketColor: 0x6d28d9,
      pantsColor: 0x1e293b,
      hairColor: 0x1f2937,
      tieColor: 0xe9d5ff,
      backpackColor: 0x4c1d95,
    },
    ambientBubble: '쉿! 2층 도서관에 잘 왔어~ 책장 조심!',
    ambientBubbleAfterFix: '안전 발판 써줘서 고마워, 조용한 도서관 최고!',
    situationDesc: '2층 도서관 서가 옆에서 손가락을 입에 대며 조용히 속삭이는 중',
    relatedScenarioId: 'f2_library',
    greeting:
      '쉿~ 안녕 순찰대장! 2층까지 올라오느라 수고했어! 도서관에서 제일 위험한 게 뭔지 알아? 높은 책장 꼭대기에 있는 만화책 꺼내려고 회전의자나 책장 칸을 밟고 올라가는 거야!',
    greetingAfterFix:
      '아까 책장 안전 수칙까지 완벽하게 챙겨줬네! 이제 우리 2층 도서관에선 책장이 넘어질 걱정이 없겠어. 고마워~',
    choices: [
      {
        label: '손이 안 닿으면 어떻게 꺼내야 해?',
        playerLine: '(속닥속닥) 위 칸 책은 어떻게 꺼내는 게 안전해?',
        npcReply:
          '바퀴 없는 튼튼한 안전 발판을 쓰거나, 사서 선생님·도서부원에게 부탁하면 돼! 바퀴 달린 의자는 밟는 순간 휙 굴러가서 엄청 크게 다쳐!',
        mood: 'serious',
        suggestWaypointId: 'f2_library',
      },
      {
        label: '2층 복도 쪽에도 위험한 곳이 있어?',
        playerLine: '2층에 올라온 김에 다른 위험한 곳도 다 보고 가려고!',
        npcReply:
          '응! 2층 복도 창문 난간이랑 방충망 쪽에 기대는 친구들이 있어. 그리고 옆에 2층 미술실에 도윤이도 있으니까 꼭 들러봐!',
        mood: 'happy',
        suggestWaypointId: 'window',
      },
    ],
  },
  {
    id: 'artist',
    name: '도윤 (2층 미술부)',
    role: '2층 미술부 에이스',
    zoneLabel: '2층 미술실',
    floor: 2,
    isIndoor: true,
    position: { x: 14.5, y: 4.2, z: -7.6 },
    facingYaw: -0.5,
    accentColor: '#f43f5e',
    avatarType: 'artist',
    style: {
      jacketColor: 0xbe123c,
      pantsColor: 0x1e293b,
      hairColor: 0x292524,
      tieColor: 0xfde047,
      backpackColor: 0x881337,
    },
    ambientBubble: '예술은 폭발이지만 안전은 철벽이지!',
    ambientBubbleAfterFix: '미술실 안전 완벽! 이제 걸작만 그리면 돼!',
    situationDesc: '이젤 앞에서 붓을 들고 포즈를 잡으며 미술실 안전을 강조하는 중',
    relatedScenarioId: 'f2_art',
    greeting:
      '오호, 2층 미술실에 온 안전 순찰대장이군! 난 미술부 에이스 도윤이야. 지금 학교 안전 포스터를 그리는 중인데, 애들이 물감 물통을 엎질러 놓거나 조각도를 장난처럼 휘둘러서 정신이 없어!',
    greetingAfterFix:
      '이야, 미술실 도구 안전까지 완벽하게 정리했네! 너의 멋진 활약을 오늘 내 안전 포스터 주인공으로 그려 넣어야겠어!',
    choices: [
      {
        label: '미술실에서 제일 위험한 도구가 뭐야?',
        playerLine: '물감이나 붓 말고 조심해야 할 도구가 뭐가 있어?',
        npcReply:
          '조각도랑 커터칼! 절대 몸 쪽으로 당겨 깎지 말고 바깥쪽으로 밀어야 해. 그리고 물감이나 접착제는 환기 잘 시키고, 손에 묻으면 바로 비누로 씻어야 해!',
        mood: 'serious',
        suggestWaypointId: 'f2_art',
      },
      {
        label: '2층 창밖으로 종이비행기 날려도 돼?',
        playerLine: '포스터 망친 종이로 창밖으로 비행기 날리면 재밌겠다!',
        npcReply:
          '안 돼안 돼! 2층 창밖으로 지우개나 종이, 물건을 던지면 아래 지나가는 친구가 맞거나 놀라서 다칠 수 있어! 쓰레기는 꼭 교실 쓰레기통에!',
        mood: 'laugh',
        suggestWaypointId: 'f2_drop',
      },
    ],
  },
];

export const NPC_MAP: Record<string, CampusNpc> = Object.fromEntries(
  CAMPUS_NPCS.map((n) => [n.id, n]),
);

/** Vivid short situational shouts floating over active Hazard NPCs in 3D */
export const HAZARD_NPC_BUBBLES: Partial<Record<ScenarioId, string>> = {
  stairs: '으악! 계단에서 뛰면 빨라!',
  stairs_rail: '난간 타고 내려가면 꿀잼~',
  hallway: '복도에서 잡기놀이 하자!!',
  hallway_door: '문 확 열어젖힌다~!',
  rocks: '저 멀리 돌 던져볼래!',
  yard_goal: '골대 매달리기 대결하자!',
  yard_bars: '철봉에서 손 놓고 버티기!',
  gym_mat: '매트 없어도 점프 가능!',
  restroom: '물 틀어놓고 그냥 갈래~',
  class_chair: '의자 뒤로 젖히기 짱 편해!',
  cafe_soup: '뜨거운 국 들고 뛰어!!',
  cafe_chopsticks: '젓가락 물고 걸어가야지~',
  lab_heat: '불꽃 더 키워볼까?!',
  lab_cutter: '칼날 길게 뽑아야 잘 잘려!',
  window: '2층 난간 밖 구경할래!',
  f2_drop: '창밖으로 지우개 던져볼까?',
  f2_art: '조각도 들고 장난치자~',
  f2_library: '회전의자 밟고 꺼내야지!',
  gate_crosswalk: '차 안 오니까 빨간불에 뛰자!',
  gate_phone: '게임하면서 걸어가야지~',
};

export type MainQuestStage =
  | 'not_started'
  | 'searching_mina'
  | 'report_sato'
  | 'deliver_tea'
  | 'completed';

export type BeachcomberStage = 'not_started' | 'active' | 'completed';
export type PostcardStage =
  | 'not_started'
  | 'go_postbox'
  | 'check_ren'
  | 'report_aoi'
  | 'completed';

export interface QuestProgressState {
  main: MainQuestStage;
  beachcomber: BeachcomberStage;
  postcards: PostcardStage;
  secretFound: boolean;
}

export const INITIAL_QUEST_STATE: QuestProgressState = {
  main: 'not_started',
  beachcomber: 'not_started',
  postcards: 'not_started',
  secretFound: false,
};

export type CutsceneId = 'mina_sketch' | 'lighthouse_beacon' | 'secret_shrine';

export interface CutsceneKeyframe {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface CutsceneDef {
  id: CutsceneId;
  title: string;
  caption: string;
  durationSec: number;
  keyframes: CutsceneKeyframe[];
}

export const CUTSCENE_DEFS: Record<CutsceneId, CutsceneDef> = {
  mina_sketch: {
    id: 'mina_sketch',
    title: 'HARBOR SKETCHBOOK',
    caption: 'MINA POINTS ACROSS THE SPARKLING BAY TOWARD SUNSET LIGHTHOUSE POINT.',
    durationSec: 5.4,
    keyframes: [
      { pos: [14.2, 8.3, -27.2], lookAt: [8.0, 5.2, -36.0] },
      { pos: [3.0, 10.6, -26.5], lookAt: [-16.0, 4.0, -34.0] },
      { pos: [-14.0, 11.4, -22.0], lookAt: [-33.5, 10.5, -29.0] },
    ],
  },
  lighthouse_beacon: {
    id: 'lighthouse_beacon',
    title: 'SHIOKAZE BEACON LIT',
    caption: 'KEEPER TARO IGNITES THE GOLDEN LENS AS EVENING BREEZES SWEEP THE HARBOR.',
    durationSec: 6.0,
    keyframes: [
      { pos: [-26.2, 7.6, -22.2], lookAt: [-33.5, 9.2, -29.0] },
      { pos: [-24.0, 14.5, -20.0], lookAt: [-33.5, 15.8, -29.0] },
      { pos: [-18.5, 16.5, -36.5], lookAt: [-32.0, 13.8, -28.0] },
    ],
  },
  secret_shrine: {
    id: 'secret_shrine',
    title: 'HIDDEN INARI FOX SHRINE',
    caption: 'THE CRIMSON TORII ECHOES WITH A CLEAR CHIME BEHIND SHIOKAZE STREET.',
    durationSec: 5.4,
    keyframes: [
      { pos: [-9.9, 5.1, 1.5], lookAt: [-17.5, 4.7, 1.5] },
      { pos: [-14.4, 5.2, 2.8], lookAt: [-19.2, 4.9, 1.5] },
      { pos: [-16.3, 5.7, -0.4], lookAt: [-19.2, 5.0, 1.5] },
    ],
  },
};

export type QuestEffect =
  | 'start_main'
  | 'found_mina'
  | 'give_tea'
  | 'complete_main'
  | 'start_beachcomber'
  | 'complete_beachcomber'
  | 'start_postcards'
  | 'checked_ren'
  | 'complete_postcards';

export interface DialogueChoice {
  label: string;
  nextNodeId: string;
  effect?: QuestEffect;
  triggerCutscene?: CutsceneId;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  text: string;
  choices?: DialogueChoice[];
  effectOnEnter?: QuestEffect;
  triggerCutscene?: CutsceneId;
}

export interface NPCDefinition {
  id: 'sato' | 'aoi' | 'ren' | 'mina' | 'kaito' | 'taro';
  name: string;
  role: string;
  position: { x: number; y: number; z: number };
  facingYaw: number;
  shirtColor: number;
  hairColor: number;
  accentColor: number;
  style: 'chef' | 'student' | 'traveler' | 'daughter' | 'beachcomber' | 'keeper';
}

export const NPC_DEFINITIONS: NPCDefinition[] = [
  {
    id: 'aoi',
    name: 'AOI',
    role: 'LOCAL STUDENT',
    position: { x: -6.4, y: 2.24, z: 11.0 },
    facingYaw: 1.35,
    shirtColor: 0xf4efe6,
    hairColor: 0x2a3342,
    accentColor: 0x2c6e91,
    style: 'student',
  },
  {
    id: 'ren',
    name: 'REN',
    role: 'SCENIC TRAVELER',
    position: { x: 0.4, y: 7.4, z: -0.2 },
    facingYaw: 3.1,
    shirtColor: 0x5c7c89,
    hairColor: 0x4b3b34,
    accentColor: 0xd94e43,
    style: 'traveler',
  },
  {
    id: 'sato',
    name: 'CHEF SATO',
    role: 'HARBOR CAFE OWNER',
    position: { x: -9.6, y: 5.88, z: -23.1 },
    facingYaw: 1.55,
    shirtColor: 0xfff8ee,
    hairColor: 0x3b3532,
    accentColor: 0xf2b84b,
    style: 'chef',
  },
  {
    id: 'mina',
    name: 'MINA',
    role: "SATO'S DAUGHTER",
    position: { x: 11.2, y: 5.88, z: -30.8 },
    facingYaw: 2.95,
    shirtColor: 0x7fd1d8,
    hairColor: 0x242833,
    accentColor: 0xf2b84b,
    style: 'daughter',
  },
  {
    id: 'kaito',
    name: 'KAITO',
    role: 'BEACHCOMBER',
    position: { x: 28.5, y: -0.35, z: -25.5 },
    facingYaw: -1.3,
    shirtColor: 0xf2b84b,
    hairColor: 0x342c2a,
    accentColor: 0x1f8ac0,
    style: 'beachcomber',
  },
  {
    id: 'taro',
    name: 'KEEPER TARO',
    role: 'LIGHTHOUSE KEEPER',
    position: { x: -30.5, y: 5.88, z: -26.2 },
    facingYaw: 1.15,
    shirtColor: 0x24495c,
    hairColor: 0x626b75,
    accentColor: 0xd94e43,
    style: 'keeper',
  },
];

export const BEACHCOMBER_GOAL = {
  shells: 4,
  floats: 3,
};

export function getQuestObjectiveText(state: QuestProgressState): {
  title: string;
  detail: string;
} {
  switch (state.main) {
    case 'not_started':
      return {
        title: 'VISIT HARBOR CAFE',
        detail: 'HEAD UPHILL PAST THE OVERPASS TO TALK WITH CHEF SATO AT HARBOR CAFE.',
      };
    case 'searching_mina':
      return {
        title: 'FIND MINA BY THE SEA',
        detail: 'CHEF SATO IS WORRIED! CHECK THE EASTERN COASTAL OVERLOOK FOR MINA.',
      };
    case 'report_sato':
      return {
        title: 'REPORT BACK TO SATO',
        detail: 'MINA IS SAFE! RETURN TO HARBOR CAFE TO LET CHEF SATO KNOW.',
      };
    case 'deliver_tea':
      return {
        title: 'DELIVER TEA TO LIGHTHOUSE',
        detail: "TAKE SATO'S ROASTED TEA WEST TO KEEPER TARO AT SUNSET LIGHTHOUSE POINT.",
      };
    case 'completed':
      return {
        title: 'LIGHTHOUSE BEACON LIT',
        detail: 'ALL TOWN STORIES COMPLETE! EXPLORE THE SANDY COVES & SECRET SHRINE.',
      };
  }
}

export function getSideQuestSummaries(
  state: QuestProgressState,
  counts: { shells: number; floats: number }
): Array<{ id: string; title: string; progress: string; done: boolean }> {
  const beachText =
    state.beachcomber === 'completed'
      ? 'DONE'
      : `${Math.min(counts.shells, BEACHCOMBER_GOAL.shells)}/${BEACHCOMBER_GOAL.shells} SHELLS · ${Math.min(counts.floats, BEACHCOMBER_GOAL.floats)}/${BEACHCOMBER_GOAL.floats} FLOATS`;

  let postcardText = 'TALK TO AOI';
  if (state.postcards === 'go_postbox') postcardText = 'DROP AT POSTBOX';
  else if (state.postcards === 'check_ren') postcardText = 'ASK REN ON BRIDGE';
  else if (state.postcards === 'report_aoi') postcardText = 'RETURN TO AOI';
  else if (state.postcards === 'completed') postcardText = 'DONE';

  return [
    {
      id: 'beachcomber',
      title: 'TIDE TREASURES',
      progress: beachText,
      done: state.beachcomber === 'completed',
    },
    {
      id: 'postcards',
      title: 'HARBOR POSTCARD',
      progress: postcardText,
      done: state.postcards === 'completed',
    },
  ];
}

export function getInitialNodeId(
  npcId: NPCDefinition['id'],
  state: QuestProgressState,
  counts: { shells: number; floats: number } = { shells: 0, floats: 0 }
): string {
  if (npcId === 'sato') {
    if (state.main === 'not_started') return 'sato_intro';
    if (state.main === 'searching_mina') return 'sato_waiting';
    if (state.main === 'report_sato') return 'sato_reunion';
    if (state.main === 'deliver_tea') return 'sato_tea_reminder';
    return 'sato_done';
  }
  if (npcId === 'mina') {
    if (state.main === 'not_started' || state.main === 'searching_mina') return 'mina_intro';
    return 'mina_after';
  }
  if (npcId === 'taro') {
    if (state.main === 'deliver_tea') return 'taro_deliver_tea';
    if (state.main === 'completed') return 'taro_lit_done';
    return 'taro_intro';
  }
  if (npcId === 'kaito') {
    if (state.beachcomber === 'completed') return 'kaito_done';
    if (
      state.beachcomber === 'active' &&
      counts.shells >= BEACHCOMBER_GOAL.shells &&
      counts.floats >= BEACHCOMBER_GOAL.floats
    ) {
      return 'kaito_complete';
    }
    if (state.beachcomber === 'active') return 'kaito_waiting';
    return 'kaito_intro';
  }
  if (npcId === 'aoi') {
    if (state.postcards === 'not_started') return 'aoi_intro';
    if (state.postcards === 'go_postbox') return 'aoi_waiting_postbox';
    if (state.postcards === 'check_ren') return 'aoi_waiting_ren';
    if (state.postcards === 'report_aoi') return 'aoi_postcard_done';
    return state.main === 'searching_mina' ? 'aoi_clue' : 'aoi_after_postcard';
  }
  // ren
  if (state.postcards === 'check_ren') return 'ren_ferry_check';
  return state.main === 'searching_mina' ? 'ren_clue' : 'ren_intro';
}

export const DIALOGUE_NODES: Record<string, DialogueNode> = {
  // Chef Sato (Main Quest)
  sato_intro: {
    id: 'sato_intro',
    speaker: 'CHEF SATO',
    text: "WELCOME TO HARBOR CAFE! ACTUALLY... HAVE YOU SEEN MY DAUGHTER MINA? I THOUGHT SHE'D BE HOME BY NOW...",
    choices: [
      { label: "I'LL GO FIND HER!", nextNodeId: 'sato_accept', effect: 'start_main' },
      { label: 'WHERE DOES SHE USUALLY GO?', nextNodeId: 'sato_hint', effect: 'start_main' },
    ],
  },
  sato_accept: {
    id: 'sato_accept',
    speaker: 'CHEF SATO',
    text: 'THANK YOU SO MUCH! SHE USUALLY SKETCHES THE FISHING BOATS ALONG THE EASTERN COASTAL OVERLOOK.',
  },
  sato_hint: {
    id: 'sato_hint',
    speaker: 'CHEF SATO',
    text: 'TRY THE STONE PROMENADE TO THE EAST! YOU CAN ALSO TAKE THE WOODEN STAIRS DOWN TO CRESCENT BEACH.',
  },
  sato_waiting: {
    id: 'sato_waiting',
    speaker: 'CHEF SATO',
    text: 'ANY SIGN OF MINA YET? CHECK THE EASTERN EDGE OF THE COASTAL OVERLOOK BY THE SEA!',
  },
  sato_reunion: {
    id: 'sato_reunion',
    speaker: 'CHEF SATO',
    text: "PHEW, JUST SKETCHING BY THE RAILING! SINCE YOU'RE HEADED OUT, COULD YOU BRING THIS THERMOS OF ROASTED TEA TO KEEPER TARO AT THE WEST LIGHTHOUSE?",
    choices: [
      { label: 'HAPPY TO DELIVER IT!', nextNodeId: 'sato_tea_given', effect: 'give_tea' },
    ],
  },
  sato_tea_given: {
    id: 'sato_tea_given',
    speaker: 'CHEF SATO',
    text: "TARO WATCHES OVER SUNSET LIGHTHOUSE POINT JUST WEST OF THE CAFE. HE'S ABOUT TO LIGHT THE EVENING BEACON!",
  },
  sato_tea_reminder: {
    id: 'sato_tea_reminder',
    speaker: 'CHEF SATO',
    text: 'THE WEST GATE PAST THE CAFE LEADS STRAIGHT TO KEEPER TARO AND THE LIGHTHOUSE!',
  },
  sato_done: {
    id: 'sato_done',
    speaker: 'CHEF SATO',
    text: 'LOOK AT THAT LIGHTHOUSE GLOW OVER THE BAY! GRAB AN ICED MATCHA WHENEVER YOU LIKE.',
  },

  // Mina (Main Quest + Harbor Cutscene)
  mina_intro: {
    id: 'mina_intro',
    speaker: 'MINA',
    text: 'THE SUNLIGHT ON THE WATER LOOKS LIKE LITTLE WHITE STARS TODAY... OH! DID DAD SEND YOU TO FIND ME?',
    effectOnEnter: 'found_mina',
    choices: [
      {
        label: 'LOOK OUT TOWARD THE LIGHTHOUSE (CUTSCENE)',
        nextNodeId: 'mina_view',
        triggerCutscene: 'mina_sketch',
      },
      { label: 'TELL HER TO HEAD BACK SOON', nextNodeId: 'mina_reply' },
    ],
  },
  mina_reply: {
    id: 'mina_reply',
    speaker: 'MINA',
    text: 'OOPS, I LOST TRACK OF TIME SKETCHING! TELL DAD I AM PACKING MY SKETCHBOOK NOW!',
  },
  mina_view: {
    id: 'mina_view',
    speaker: 'MINA',
    text: "ISN'T THAT VIEW DREAMY? YOU CAN SEE THE FISHING BOATS AND SUNSET LIGHTHOUSE POINT ALL AT ONCE!",
  },
  mina_after: {
    id: 'mina_after',
    speaker: 'MINA',
    text: 'IF YOU CLIMB DOWN THE WOODEN BEACH STAIRS BEHIND ME, YOU CAN COLLECT SEASHELLS ON CRESCENT BEACH!',
  },

  // Keeper Taro (Zone D - Sunset Lighthouse Point)
  taro_intro: {
    id: 'taro_intro',
    speaker: 'KEEPER TARO',
    text: 'WELCOME TO SUNSET LIGHTHOUSE POINT! ONCE CHEF SATO SENDS UP MY EVENING TEA, ILL FIRE UP THE GOLDEN BEACON.',
  },
  taro_deliver_tea: {
    id: 'taro_deliver_tea',
    speaker: 'KEEPER TARO',
    text: "AH, SATO'S WARM HOJICHA TEA! THAT SMELLS WONDERFUL. READY TO WATCH SHIOKAZE LIGHTHOUSE COME ALIVE?",
    choices: [
      {
        label: 'LIGHT THE BEACON! (CUTSCENE)',
        nextNodeId: 'taro_lit_done',
        effect: 'complete_main',
        triggerCutscene: 'lighthouse_beacon',
      },
    ],
  },
  taro_lit_done: {
    id: 'taro_lit_done',
    speaker: 'KEEPER TARO',
    text: 'THE GOLDEN LENS IS SPINNING BRIGHTLY OVER THE BAY. EVERY SAILOR IN SHIOKAZE HILLS CAN SEE HOME NOW!',
  },

  // Kaito (Zone C - Beachcomber Side Quest)
  kaito_intro: {
    id: 'kaito_intro',
    speaker: 'KAITO',
    text: 'LOW TIDE WASHED TONS OF COLORFUL SEASHELLS AND VINTAGE GLASS FLOATS ONTO BOTH BEACHES! HELP ME GATHER 4 SHELLS AND 3 GLASS FLOATS?',
    choices: [
      {
        label: "COUNT ME IN! I'LL COMB THE SHORE.",
        nextNodeId: 'kaito_accept',
        effect: 'start_beachcomber',
      },
      { label: 'WHAT ARE GLASS FLOATS?', nextNodeId: 'kaito_lore', effect: 'start_beachcomber' },
    ],
  },
  kaito_accept: {
    id: 'kaito_accept',
    speaker: 'KAITO',
    text: 'AWESOME! CHECK THIS EAST CRESCENT BEACH AND THE LOWER TIDEPOOL SHORE BELOW THE HARBOR PROMENADE!',
  },
  kaito_lore: {
    id: 'kaito_lore',
    speaker: 'KAITO',
    text: 'FISHERMEN USED HOLLOW GLASS SPHERES WRAPPED IN ROPE TO KEEP NETS AFLOAT. COLLECT 4 SHELLS AND 3 FLOATS AND SHOW ME!',
  },
  kaito_waiting: {
    id: 'kaito_waiting',
    speaker: 'KAITO',
    text: 'KEEP WALKING OVER THE SHINY SHELLS AND GLASS FLOATS ALONG THE SAND! BRING ME 4 SHELLS AND 3 FLOATS.',
  },
  kaito_complete: {
    id: 'kaito_complete',
    speaker: 'KAITO',
    text: 'WHOA, THOSE SCALLOPS AND GLASS FLOATS SPARKLE IN THE SUNLIGHT! THANKS FOR HELPING COMPLETE MY TIDE COLLECTION!',
    effectOnEnter: 'complete_beachcomber',
  },
  kaito_done: {
    id: 'kaito_done',
    speaker: 'KAITO',
    text: 'BEST BEACH DAY EVER! FEEL FREE TO FIND EVERY LAST SHELL AND GLASS FLOAT ALONG THE TIDE!',
  },

  // Aoi (Zone A - Postcard Side Quest + Town Tips)
  aoi_intro: {
    id: 'aoi_intro',
    speaker: 'AOI',
    text: 'MY COUSIN LIVES OVER ON THE MAINLAND, AND I FINISHED THIS HARBOR POSTCARD! COULD YOU DROP IT IN THE RED POSTBOX ACROSS THE STREET?',
    choices: [
      {
        label: "SURE, I'LL MAIL IT AT THE POSTBOX!",
        nextNodeId: 'aoi_accept_postcard',
        effect: 'start_postcards',
      },
      { label: 'NICE BAKERY AWNING!', nextNodeId: 'aoi_shop' },
      { label: 'ANY SECRETS IN TOWN?', nextNodeId: 'aoi_secret_hint' },
    ],
  },
  aoi_accept_postcard: {
    id: 'aoi_accept_postcard',
    speaker: 'AOI',
    text: 'THANK YOU! THE VERMILION POSTBOX IS RIGHT ACROSS THE CROSSWALK—WALK UP AND PRESS [E] TO DROP IT IN!',
  },
  aoi_waiting_postbox: {
    id: 'aoi_waiting_postbox',
    speaker: 'AOI',
    text: 'JUST PRESS [E] BY THE VERMILION RED POSTBOX ACROSS THE STREET TO MAIL MY POSTCARD!',
  },
  aoi_waiting_ren: {
    id: 'aoi_waiting_ren',
    speaker: 'AOI',
    text: 'MAILED IT ALREADY? AWESOME! COULD YOU ASK REN UP ON THE OVERPASS IF THE MAIL FERRY HAS DOCKED?',
  },
  aoi_postcard_done: {
    id: 'aoi_postcard_done',
    speaker: 'AOI',
    text: 'THE FERRY IS RIGHT ON TIME? HURRAY!! THANKS FOR HELPING ME OUT—CHECK BEHIND THESE WEST SHOPS FOR A HIDDEN BAMBOO PATH!',
    effectOnEnter: 'complete_postcards',
  },
  aoi_after_postcard: {
    id: 'aoi_after_postcard',
    speaker: 'AOI',
    text: 'DID YOU SPOT THE SECRET TORII GATE TUCKED IN THE BAMBOO ALLEY BEHIND THE WEST SHOPS?',
  },
  aoi_shop: {
    id: 'aoi_shop',
    speaker: 'AOI',
    text: 'THE BAKERY UNDER THIS YELLOW AWNING SELLS WARM MELONPAN EVERY AFTERNOON. SMELLS SO GOOD!',
  },
  aoi_secret_hint: {
    id: 'aoi_secret_hint',
    speaker: 'AOI',
    text: 'PSSSST! SQUEEZE INTO THE GAP BEHIND THE WEST OVERPASS STAIRS—THERE IS AN OLD BAMBOO PATH HIDDEN BACK THERE!',
  },
  aoi_clue: {
    id: 'aoi_clue',
    speaker: 'AOI',
    text: 'LOOKING FOR MINA? I SAW HER WALKING UPHILL PAST THE OVERPASS WITH HER SKETCHBOOK!',
  },

  // Ren (Overpass)
  ren_intro: {
    id: 'ren_intro',
    speaker: 'REN',
    text: 'FROM THIS OVERPASS YOU CAN SEE THE HILLSIDE STREET, THE HARBOR, AND EVEN THE OLD LIGHTHOUSE CAPE!',
    choices: [
      { label: 'ANY HIDDEN SPOTS NEARBY?', nextNodeId: 'ren_secret' },
      { label: 'ANY PHOTO TIPS?', nextNodeId: 'ren_tip' },
    ],
  },
  ren_ferry_check: {
    id: 'ren_ferry_check',
    speaker: 'REN',
    text: 'THE MAIL FERRY? YEP, JUST SPOTTED ITS HULL CLEARING THE HARBOR! LET AOI KNOW HER POSTCARD WILL SAIL TODAY!',
    effectOnEnter: 'checked_ren',
  },
  ren_secret: {
    id: 'ren_secret',
    speaker: 'REN',
    text: 'FROM UP HERE I SPOTTED RED TORII WOOD BEHIND THE WEST BUILDINGS! TRY WALKING BEHIND THE WEST OVERPASS STAIRCASE!',
  },
  ren_tip: {
    id: 'ren_tip',
    speaker: 'REN',
    text: 'TRY PHOTO MODE ON THE RIGHT HUD TO FRAME THE SEA AND LIGHTHOUSE WITHOUT ANY MENUS IN THE WAY!',
  },
  ren_clue: {
    id: 'ren_clue',
    speaker: 'REN',
    text: 'MINA? YEAH! SHE PASSED BY A FEW MINUTES AGO HEADING EAST ALONG THE COASTAL OVERLOOK RAILING!',
  },
};

export function applyQuestEffect(
  current: QuestProgressState,
  effect?: QuestEffect
): QuestProgressState {
  if (!effect) return current;
  const next = { ...current };

  switch (effect) {
    case 'start_main':
      if (next.main === 'not_started') next.main = 'searching_mina';
      break;
    case 'found_mina':
      if (next.main === 'not_started' || next.main === 'searching_mina') {
        next.main = 'report_sato';
      }
      break;
    case 'give_tea':
      if (next.main === 'report_sato') next.main = 'deliver_tea';
      break;
    case 'complete_main':
      if (next.main === 'deliver_tea') next.main = 'completed';
      break;
    case 'start_beachcomber':
      if (next.beachcomber === 'not_started') next.beachcomber = 'active';
      break;
    case 'complete_beachcomber':
      if (next.beachcomber === 'active' || next.beachcomber === 'not_started') {
        next.beachcomber = 'completed';
      }
      break;
    case 'start_postcards':
      if (next.postcards === 'not_started') next.postcards = 'go_postbox';
      break;
    case 'checked_ren':
      if (next.postcards === 'check_ren') next.postcards = 'report_aoi';
      break;
    case 'complete_postcards':
      if (next.postcards === 'report_aoi') next.postcards = 'completed';
      break;
  }
  return next;
}

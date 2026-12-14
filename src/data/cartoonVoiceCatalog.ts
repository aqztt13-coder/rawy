import type { VoiceId } from './voiceCatalog';

export interface CartoonVoiceProfile {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  emoji: string;
  voiceName: VoiceId;
  direction: string;
}

export const CARTOON_VOICES: CartoonVoiceProfile[] = [
  { id:'bubbly-sidekick',nameAr:'فرفوش',nameEn:'Bubbly Sidekick',descriptionAr:'مرح وقفزات صوتية مفعمة بالحيوية',descriptionEn:'Bubbly, playful and energetic',emoji:'😄',voiceName:'Puck',direction:'Original animated sidekick performance: bright, buoyant, playful, quick reactions, lively pitch movement, crisp articulation, cheerful comic timing. Do not imitate any known character or actor.' },
  { id:'curious-kid',nameAr:'فضولي',nameEn:'Curious Kid',descriptionAr:'طفولي فضولي وسريع التعجب',descriptionEn:'Curious childlike wonder',emoji:'🤔',voiceName:'Leda',direction:'Original youthful animated character: curious, innocent, bright, expressive rising intonation, quick questions, warm childlike energy without imitating a real child or known character.' },
  { id:'mischief-maker',nameAr:'مشاكس',nameEn:'Mischief Maker',descriptionAr:'مراوغ ومشاكس بنبرة مرحة',descriptionEn:'Mischievous and cheeky',emoji:'😜',voiceName:'Fenrir',direction:'Original mischievous cartoon character: cheeky, playful, slightly raspy edge, teasing emphasis, quick comic pauses and expressive reactions.' },
  { id:'tiny-hero',nameAr:'بطل صغير',nameEn:'Tiny Hero',descriptionAr:'شجاع وحماسي رغم صوته الصغير',descriptionEn:'Small but heroic',emoji:'🦸',voiceName:'Zephyr',direction:'Original small animated hero: youthful bright tone, confident energy, determined emphasis, lively rhythm and optimistic heroic delivery.' },
  { id:'gentle-giant',nameAr:'العملاق اللطيف',nameEn:'Gentle Giant',descriptionAr:'صوت عميق وودود ومطمئن',descriptionEn:'Deep, gentle and kind',emoji:'🧸',voiceName:'Gacrux',direction:'Original gentle giant character: warm low register, soft resonance, kind and reassuring, slow deliberate phrasing with a tender humorous touch.' },
  { id:'comic-villain',nameAr:'شرير كوميدي',nameEn:'Comic Villain',descriptionAr:'مبالغ ودرامي بطريقة مضحكة',descriptionEn:'Dramatic but funny villain',emoji:'🦹',voiceName:'Algenib',direction:'Original theatrical cartoon antagonist: playful gravelly texture, exaggerated dramatic emphasis, sly pauses, theatrical but humorous rather than frightening.' },
  { id:'adventure-girl',nameAr:'مغامِرة',nameEn:'Brave Adventurer',descriptionAr:'واثقة ونشيطة ومليئة بالحماس',descriptionEn:'Confident and adventurous',emoji:'🧭',voiceName:'Autonoe',direction:'Original animated adventurer: confident bright voice, energetic forward momentum, clear expressive articulation and courageous optimism.' },
  { id:'speedy-sprite',nameAr:'البرق',nameEn:'Speedy Sprite',descriptionAr:'سريع الإيقاع وخفيف الظل',descriptionEn:'Fast and light-hearted',emoji:'⚡',voiceName:'Callirrhoe',direction:'Original fast-talking cartoon sprite: nimble, light, quick but intelligible pacing, playful rhythm and sparkling enthusiasm.' },
  { id:'happy-robot',nameAr:'روبوت مرح',nameEn:'Happy Robot',descriptionAr:'آلي لطيف بإيقاع منتظم ومبهج',descriptionEn:'Friendly rhythmic robot',emoji:'🤖',voiceName:'Iapetus',direction:'Original friendly cartoon robot: precise clean diction, lightly rhythmic and measured cadence, cheerful synthetic-like character acting without robotic distortion.' },
  { id:'excited-creature',nameAr:'مخلوق متحمس',nameEn:'Excited Creature',descriptionAr:'عفوي ومندهش وكثير الانفعال',descriptionEn:'Excitable animated creature',emoji:'🐾',voiceName:'Sadachbia',direction:'Original animated creature: exuberant, spontaneous, expressive bursts, playful surprise and energetic reactions while keeping every word understandable.' },
  { id:'storybook-narrator',nameAr:'حكواتي كرتوني',nameEn:'Storybook Narrator',descriptionAr:'راوٍ دافئ يضفي سحراً على الحكاية',descriptionEn:'Warm magical storyteller',emoji:'📚',voiceName:'Charon',direction:'Original animated storybook narrator: warm, vivid, expressive storytelling, inviting cadence, gentle dramatic emphasis and clear narration.' },
  { id:'mystic-wizard',nameAr:'الساحر الظريف',nameEn:'Whimsical Wizard',descriptionAr:'غامض وهادئ مع لمسة سحرية',descriptionEn:'Mysterious and whimsical',emoji:'🪄',voiceName:'Algieba',direction:'Original whimsical wizard: smooth slightly mysterious tone, measured pacing, soft theatrical emphasis and playful wonder.' },
  { id:'funny-clown',nameAr:'المهرج',nameEn:'Funny Clown',descriptionAr:'كوميدي واسع التعبير ومليء بالمفاجآت',descriptionEn:'Big comic expressions',emoji:'🤡',voiceName:'Puck',direction:'Original friendly clown: buoyant comic timing, exaggerated but pleasant expressions, quick shifts in emphasis and joyful delivery.' },
  { id:'dramatic-actor',nameAr:'الممثل المبالغ',nameEn:'Drama Star',descriptionAr:'انفعالات مسرحية واضحة ومضحكة',descriptionEn:'Theatrical and expressive',emoji:'🎭',voiceName:'Orus',direction:'Original animated theatre performer: highly expressive, theatrical projection, deliberate dramatic pauses and humorous overstatement.' },
  { id:'sunny-princess',nameAr:'الأميرة المرحة',nameEn:'Sunny Princess',descriptionAr:'رقيق ومشرق ومتفائل',descriptionEn:'Gentle, bright and optimistic',emoji:'👑',voiceName:'Aoede',direction:'Original fairytale princess character: graceful, light, warm and optimistic, clear melodic phrasing without singing or imitating any existing character.' },
  { id:'funny-elder',nameAr:'الجد الظريف',nameEn:'Funny Grandpa',descriptionAr:'حكيم وودود مع دعابة لطيفة',descriptionEn:'Wise with a playful wink',emoji:'🧓',voiceName:'Schedar',direction:'Original lovable elder character: mature warm tone, relaxed pace, gentle humor, knowing emphasis and friendly storytelling.' },
  { id:'space-alien',nameAr:'الفضائي',nameEn:'Space Visitor',descriptionAr:'غريب الأطوار وفضولي ومرح',descriptionEn:'Quirky curious visitor',emoji:'👽',voiceName:'Umbriel',direction:'Original quirky space visitor: curious, playful, unusual rhythmic phrasing, light expressive pitch movement, intelligible natural speech.' },
  { id:'shy-friend',nameAr:'الصديق الخجول',nameEn:'Shy Friend',descriptionAr:'خافت ولطيف ثم يزداد ثقة',descriptionEn:'Soft-spoken and sweet',emoji:'🙈',voiceName:'Achernar',direction:'Original shy animated friend: gentle soft-spoken delivery, hesitant starts, kind warmth and gradually confident phrasing.' },
  { id:'loyal-pal',nameAr:'الصديق الوفي',nameEn:'Loyal Pal',descriptionAr:'ودود ومخلص ويبعث الطمأنينة',descriptionEn:'Friendly and reassuring',emoji:'🐶',voiceName:'Achird',direction:'Original loyal animated companion: friendly approachable warmth, upbeat reassurance, clear conversational phrasing and sincere enthusiasm.' },
  { id:'grumpy-comedian',nameAr:'المتذمر الظريف',nameEn:'Grumpy Comedian',descriptionAr:'متذمر بخفة ظل ونبرة ساخرة',descriptionEn:'Grumpy with comic charm',emoji:'😤',voiceName:'Alnilam',direction:'Original grumpy comic character: dry humorous delivery, slightly stern texture, understated sarcasm, expressive pauses and a lovable edge.' },
];

export function getCartoonVoice(id: unknown): CartoonVoiceProfile | undefined {
  return typeof id === 'string' ? CARTOON_VOICES.find((voice) => voice.id === id) : undefined;
}

export function buildCartoonVoiceDirection(profile: CartoonVoiceProfile, energy: unknown): string {
  const numericEnergy = Number(energy);
  const level = Number.isFinite(numericEnergy) ? Math.max(0, Math.min(100, numericEnergy)) : 65;
  const energyDirection = level < 34
    ? 'Keep the performance gentle and restrained, with subtle emotion.'
    : level < 68
      ? 'Use a balanced animated performance with noticeable but controlled expression.'
      : 'Use lively high-energy cartoon acting, vivid reactions and stronger expressive emphasis, while keeping speech clear.';
  return profile.direction + ' ' + energyDirection + ' Speak naturally in the language of the supplied text. Do not add sound effects, music, extra words or laughter unless written in the script.';
}

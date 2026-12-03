import type { StoryItem, VoiceId } from '../types/story';

export interface VoiceProfile {
  id: VoiceId;
  labelAr: string;
  labelEn: string;
  characterAr: string;
  characterEn: string;
  pitchLabelAr: string;
  pitchLabelEn: string;
}

export interface StylePreset {
  id: string;
  labelAr: string;
  labelEn: string;
  prompt: string;
}

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'Charon',
    labelAr: 'شارون',
    labelEn: 'Charon',
    characterAr: 'صوت عميق ووقور يناسب الحكايات التراثية والملحمية',
    characterEn: 'Deep, resonant voice ideal for heritage tales and epics',
    pitchLabelAr: 'طبقة عميقة',
    pitchLabelEn: 'Deep',
  },
  {
    id: 'Kore',
    labelAr: 'كوري',
    labelEn: 'Kore',
    characterAr: 'نبرة دافئة ومتزنة لقراءة القصص الأدبية والهادئة',
    characterEn: 'Warm, balanced tone for literary and serene storytelling',
    pitchLabelAr: 'طبقة متزنة',
    pitchLabelEn: 'Warm',
  },
  {
    id: 'Zephyr',
    labelAr: 'زفير',
    labelEn: 'Zephyr',
    characterAr: 'أداء شاعري ناعم يلائم قصص ما قبل النوم والتأملات',
    characterEn: 'Soft, poetic delivery suited for bedtime and calm tales',
    pitchLabelAr: 'طبقة ناعمة',
    pitchLabelEn: 'Soft',
  },
  {
    id: 'Puck',
    labelAr: 'باك',
    labelEn: 'Puck',
    characterAr: 'حيوية وإشراق لقصص الأطفال والحوارات الخفيفة',
    characterEn: 'Bright, lively energy for children stories and dialogue',
    pitchLabelAr: 'طبقة حيوية',
    pitchLabelEn: 'Bright',
  },
  {
    id: 'Fenrir',
    labelAr: 'فنرير',
    labelEn: 'Fenrir',
    characterAr: 'قوة وحزم لمشاهد المغامرة والتشويق الدرامي',
    characterEn: 'Firm, expressive delivery for adventure and suspense',
    pitchLabelAr: 'طبقة درامية',
    pitchLabelEn: 'Bold',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'hakawati',
    labelAr: 'حكواتي تراثي',
    labelEn: 'Classic Storyteller',
    prompt: 'Classic Arabic storyteller narration, unhurried, expressive pauses, warm theatrical presence',
  },
  {
    id: 'bedtime',
    labelAr: 'سرد هادئ للنوم',
    labelEn: 'Calm Bedtime',
    prompt: 'Gentle, soothing bedtime story voice, soft pacing, comforting and serene',
  },
  {
    id: 'suspense',
    labelAr: 'إثارة وتشويق',
    labelEn: 'Dramatic Suspense',
    prompt: 'Dramatic audiobook performance with cinematic tension, deliberate pauses, vivid emotion',
  },
  {
    id: 'children',
    labelAr: 'قصص الأطفال',
    labelEn: 'Playful Kids',
    prompt: 'Cheerful, warm, animated children storybook narrator with clear articulation',
  },
];

export const STARTER_STORIES: StoryItem[] = [
  {
    id: 'story-desert-navigator',
    title: 'حكاية الفلكي والأسطرلاب الذهبي',
    category: 'heritage',
    mode: 'single',
    voiceName: 'Charon',
    secondaryVoiceName: 'Kore',
    speaker1Name: 'الراوي',
    speaker2Name: 'سيف',
    stylePresetId: 'hakawati',
    customStyle: STYLE_PRESETS[0].prompt,
    coverImage: '/src/assets/images/story_desert_navigator_1796287124567.jpg',
    updatedAt: '2026-12-01T10:00:00Z',
    content: `في ليلةٍ صافيةٍ من ليالي البادية، صعد الفلكيُّ سيفٌ إلى أعلى كثيبٍ رمليٍّ وهو يحمل أسطرلابه النحاسيّ القديم. كانت النجوم تتلألأ كأنها مصابيحُ معلقةٌ في قبةٍ من اللازورد، والرياح تهمس فوق الرمال الساكنة.

رفع سيفٌ الأسطرلاب نحو الأفق، وراح يقيسُ المسافة بين نجم الشمال والهلال الفضيّ. لم يكن يبحثُ عن طريقٍ في الصحراء فحسب، بل كان يتتبّع خريطةً نسيَها المسافرون منذ مئة عام؛ خريطةً تقود إلى واحةٍ تنبتُ فيها أشجارُ الرمان على حافة السراب.

وعندما اصطفّت ثلاثةُ كواكبَ لامعةٍ على خطٍّ واحد، ابتسم سيفٌ وهمس لنفسه: الآن يبدأ السفر الحقيقي، فكلُّ نجمٍ في السماء هو حكايةٌ تنتظرُ من يقرأها.`,
  },
  {
    id: 'story-courtyard-library',
    title: 'سرُّ المخطوطة في المكتبة الأندلسية',
    category: 'dialogue',
    mode: 'dialogue',
    voiceName: 'Kore',
    secondaryVoiceName: 'Puck',
    speaker1Name: 'الراوي',
    speaker2Name: 'ليلى',
    stylePresetId: 'suspense',
    customStyle: STYLE_PRESETS[2].prompt,
    coverImage: '/src/assets/images/story_clockwork_library_1796287125358.jpg',
    updatedAt: '2026-12-01T11:30:00Z',
    content: `الراوي: في فناء المكتبة الهادئ، تسلّلت أشعة الشمس عبر الأقواس الحجرية لتستقر فوق طاولة الأرز القديمة.
ليلى: انظر إلى هذا الكتاب المغلّف بالجلد، صفحاته تحتوي على رسومٍ لنوافير موسيقية!
الراوي: فتحت ليلى المخطوطة بحذر، فإذا بنسائم الفناء تحرّك الأوراق المذهّبة وكأنها تهمس بلحنٍ قديم.
ليلى: أظنُّ أن صانع هذه المكتبة لم يجمع الكتب وحدها، بل خبّأ بينها نغماتِ الماء والضوء.
الراوي: ومع إغلاق الغلاف برفق، دوّى صوتُ النافورة في وسط الفناء، معلناً بداية فصلٍ جديدٍ من البحث والاكتشاف.`,
  },
  {
    id: 'story-moonlight-boat',
    title: 'القارب الورقيُّ ومنارة القمر',
    category: 'children',
    mode: 'single',
    voiceName: 'Zephyr',
    secondaryVoiceName: 'Puck',
    speaker1Name: 'الراوي',
    speaker2Name: 'نور',
    stylePresetId: 'bedtime',
    customStyle: STYLE_PRESETS[1].prompt,
    coverImage: '/src/assets/images/story_moonlight_lantern_1796287124686.jpg',
    updatedAt: '2026-12-01T12:15:00Z',
    content: `طوت الطفلةُ نور ورقةً بيضاء ناعمة، وصنعت منها قارباً صغيراً ذا رايةٍ حمراء، ثم وضعته برفقٍ فوق صفحة البحر الهادئ عند الغسق.

تقدّم القارب الورقيُّ فوق الأمواج الفضية دون أن يبتلّ، يرافقه نسيمٌ لطيفٌ وضوءٌ دافئٌ ينبعث من منارةٍ بعيدةٍ تقف على صخرةٍ عالية. كانت المنارة ترسل شعاعها الذهبيّ نحو القمر المضيء، فصار البحر كله طريقاً مرصوفاً بالنجوم.

وهكذا أبحر القارب الصغير حتى حافة الحلم، يحمل أمنيةً هادئةً بنومٍ هانئٍ وليلةٍ مليئةٍ بالطمأنينة.`,
  },
  {
    id: 'story-glass-observatory',
    title: 'The Clockmaker of Quiet Hours',
    category: 'adventure',
    mode: 'single',
    voiceName: 'Kore',
    secondaryVoiceName: 'Charon',
    speaker1Name: 'Narrator',
    speaker2Name: 'Elias',
    stylePresetId: 'hakawati',
    customStyle: STYLE_PRESETS[0].prompt,
    updatedAt: '2026-12-01T13:00:00Z',
    content: `At the top of the limestone street stood a workshop whose brass pendulum never hurried. Inside, Elias tuned pocket watches not to measure meetings, but to keep pace with gentle rain and turning pages.

One autumn evening, a traveler placed a silent silver compass on the cedar bench. When Elias listened closely, he heard no ticking gears at all—only the faint murmur of distant tides waiting to be charted once more.`,
  },
];

import type { StoryItem, VoiceId } from '../types/story';

import { VOICE_PROFILES } from './voiceCatalog';
export { VOICE_PROFILES } from './voiceCatalog';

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
  { id: 'hakawati', labelAr: 'حكواتي تراثي', labelEn: 'Classic Storyteller', prompt: 'Classic Arabic storyteller narration, warm theatrical presence, measured pacing, expressive pauses, clear articulation.' },
  { id: 'bedtime', labelAr: 'هادئ للنوم', labelEn: 'Calm Bedtime', prompt: 'Gentle soothing bedtime narration, soft intimate delivery, relaxed pacing, reassuring warmth, subtle pauses.' },
  { id: 'suspense', labelAr: 'تشويق وغموض', labelEn: 'Suspense', prompt: 'Cinematic suspense narration, controlled tension, lower restrained delivery, deliberate pauses, build anticipation without shouting.' },
  { id: 'children', labelAr: 'قصص الأطفال', labelEn: 'Children', prompt: 'Playful animated children story narration, friendly expressive character acting, lively rhythm, clear articulation, natural enthusiasm.' },
  { id: 'sad', labelAr: 'حزين ومؤثر', labelEn: 'Sad & Emotional', prompt: 'Deeply emotional sorrowful storytelling, intimate restrained sadness, gentle slower pacing, fragile warmth, natural breaths and meaningful pauses. Avoid melodrama.' },
  { id: 'cartoon', labelAr: 'كرتوني مرح', labelEn: 'Cartoon Character', prompt: 'Animated cartoon character performance, playful changes in energy, expressive reactions, lively rhythm, distinct character acting, clear words. Keep it natural and avoid exaggerated squeaking.' },
  { id: 'elderly', labelAr: 'شخصية كبيرة وحكيمة', labelEn: 'Wise Elder', prompt: 'Mature elderly storyteller persona, calm grounded resonance, measured deliberate pacing, gentle gravelly texture, experienced and reassuring presence.' },
  { id: 'epic', labelAr: 'ملحمي وسينمائي', labelEn: 'Epic & Cinematic', prompt: 'Epic cinematic narration, confident resonant delivery, broad emotional range, deliberate dramatic pauses, rising intensity at key moments.' },
  { id: 'whisper', labelAr: 'همس قريب', labelEn: 'Intimate Whisper', prompt: 'Close intimate near-whisper delivery, soft controlled volume, careful articulation, slow pacing, subtle suspense and breath detail.' },
  { id: 'news', labelAr: 'مذيع وثائقي', labelEn: 'Documentary', prompt: 'Professional documentary narrator, clear informative delivery, even pacing, composed authority, precise pronunciation and restrained expression.' },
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

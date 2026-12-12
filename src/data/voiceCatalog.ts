export type VoiceGroup = 'soft' | 'deep' | 'bright' | 'clear' | 'neutral';

export const VOICE_PROFILES = [
  { id: 'Achernar', labelAr: 'أكيرنار', labelEn: 'Achernar', characterAr: 'صوت ناعم ولطيف', characterEn: 'Soft', pitchLabelAr: 'ناعم', pitchLabelEn: 'Soft', group: 'soft' },
  { id: 'Achird', labelAr: 'أشِرد', labelEn: 'Achird', characterAr: 'صوت ودود وقريب', characterEn: 'Friendly', pitchLabelAr: 'ودود', pitchLabelEn: 'Friendly', group: 'bright' },
  { id: 'Algenib', labelAr: 'ألجنيب', labelEn: 'Algenib', characterAr: 'صوت أجش وخشن الملمس', characterEn: 'Gravelly', pitchLabelAr: 'أجش', pitchLabelEn: 'Gravelly', group: 'deep' },
  { id: 'Algieba', labelAr: 'ألجيبـا', labelEn: 'Algieba', characterAr: 'صوت سلس وانسيابي', characterEn: 'Smooth', pitchLabelAr: 'سلس', pitchLabelEn: 'Smooth', group: 'soft' },
  { id: 'Alnilam', labelAr: 'النيلم', labelEn: 'Alnilam', characterAr: 'صوت حازم وثابت', characterEn: 'Firm', pitchLabelAr: 'حازم', pitchLabelEn: 'Firm', group: 'deep' },
  { id: 'Aoede', labelAr: 'أويدي', labelEn: 'Aoede', characterAr: 'صوت خفيف ومنساب', characterEn: 'Breezy', pitchLabelAr: 'منساب', pitchLabelEn: 'Breezy', group: 'soft' },
  { id: 'Autonoe', labelAr: 'أوتونوي', labelEn: 'Autonoe', characterAr: 'صوت مشرق وواضح الحضور', characterEn: 'Bright', pitchLabelAr: 'مشرق', pitchLabelEn: 'Bright', group: 'bright' },
  { id: 'Callirrhoe', labelAr: 'كاليروي', labelEn: 'Callirrhoe', characterAr: 'صوت عفوي وسهل الاستماع', characterEn: 'Easy-going', pitchLabelAr: 'عفوي', pitchLabelEn: 'Easy-going', group: 'bright' },
  { id: 'Charon', labelAr: 'شارون', labelEn: 'Charon', characterAr: 'صوت معلوماتي مناسب للسرد', characterEn: 'Informative', pitchLabelAr: 'معلوماتي', pitchLabelEn: 'Informative', group: 'deep' },
  { id: 'Despina', labelAr: 'ديسبينا', labelEn: 'Despina', characterAr: 'صوت سلس ومتوازن', characterEn: 'Smooth', pitchLabelAr: 'سلس', pitchLabelEn: 'Smooth', group: 'soft' },
  { id: 'Enceladus', labelAr: 'إنسيلادوس', labelEn: 'Enceladus', characterAr: 'صوت هوائي وخفيف النفس', characterEn: 'Breathy', pitchLabelAr: 'هوائي', pitchLabelEn: 'Breathy', group: 'soft' },
  { id: 'Erinome', labelAr: 'إيرينومي', labelEn: 'Erinome', characterAr: 'صوت واضح ومحدد', characterEn: 'Clear', pitchLabelAr: 'واضح', pitchLabelEn: 'Clear', group: 'clear' },
  { id: 'Fenrir', labelAr: 'فنرير', labelEn: 'Fenrir', characterAr: 'صوت متحمس عالي التعبير', characterEn: 'Excitable', pitchLabelAr: 'متحمس', pitchLabelEn: 'Excitable', group: 'bright' },
  { id: 'Gacrux', labelAr: 'جاكروكس', labelEn: 'Gacrux', characterAr: 'صوت ناضج ورزين', characterEn: 'Mature', pitchLabelAr: 'ناضج', pitchLabelEn: 'Mature', group: 'deep' },
  { id: 'Iapetus', labelAr: 'يابيتوس', labelEn: 'Iapetus', characterAr: 'صوت واضح ومباشر', characterEn: 'Clear', pitchLabelAr: 'واضح', pitchLabelEn: 'Clear', group: 'clear' },
  { id: 'Kore', labelAr: 'كوري', labelEn: 'Kore', characterAr: 'صوت حازم ومستقر', characterEn: 'Firm', pitchLabelAr: 'حازم', pitchLabelEn: 'Firm', group: 'deep' },
  { id: 'Laomedeia', labelAr: 'لاوميديا', labelEn: 'Laomedeia', characterAr: 'صوت مبهج ومتفائل', characterEn: 'Upbeat', pitchLabelAr: 'مبهج', pitchLabelEn: 'Upbeat', group: 'bright' },
  { id: 'Leda', labelAr: 'ليدا', labelEn: 'Leda', characterAr: 'صوت شبابي', characterEn: 'Youthful', pitchLabelAr: 'شاب', pitchLabelEn: 'Youthful', group: 'bright' },
  { id: 'Orus', labelAr: 'أوروس', labelEn: 'Orus', characterAr: 'صوت قوي وحازم', characterEn: 'Firm', pitchLabelAr: 'حازم', pitchLabelEn: 'Firm', group: 'deep' },
  { id: 'Puck', labelAr: 'باك', labelEn: 'Puck', characterAr: 'صوت مبهج وحيوي', characterEn: 'Upbeat', pitchLabelAr: 'حيوي', pitchLabelEn: 'Upbeat', group: 'bright' },
  { id: 'Pulcherrima', labelAr: 'بولشيرّيما', labelEn: 'Pulcherrima', characterAr: 'صوت متقدم وواضح الحضور', characterEn: 'Forward', pitchLabelAr: 'بارز', pitchLabelEn: 'Forward', group: 'deep' },
  { id: 'Rasalgethi', labelAr: 'رأس الجاثي', labelEn: 'Rasalgethi', characterAr: 'صوت معلوماتي واضح', characterEn: 'Informative', pitchLabelAr: 'معلوماتي', pitchLabelEn: 'Informative', group: 'clear' },
  { id: 'Sadachbia', labelAr: 'سعد الأخبية', labelEn: 'Sadachbia', characterAr: 'صوت حيوي ونشيط', characterEn: 'Lively', pitchLabelAr: 'حيوي', pitchLabelEn: 'Lively', group: 'bright' },
  { id: 'Sadaltager', labelAr: 'سعد التاجر', labelEn: 'Sadaltager', characterAr: 'صوت خبير ومتمكن', characterEn: 'Knowledgeable', pitchLabelAr: 'خبير', pitchLabelEn: 'Knowledgeable', group: 'clear' },
  { id: 'Schedar', labelAr: 'صدر', labelEn: 'Schedar', characterAr: 'صوت متزن ومحايد', characterEn: 'Even', pitchLabelAr: 'متزن', pitchLabelEn: 'Even', group: 'neutral' },
  { id: 'Sulafat', labelAr: 'سلافات', labelEn: 'Sulafat', characterAr: 'صوت دافئ', characterEn: 'Warm', pitchLabelAr: 'دافئ', pitchLabelEn: 'Warm', group: 'soft' },
  { id: 'Umbriel', labelAr: 'أومبرييل', labelEn: 'Umbriel', characterAr: 'صوت عفوي ومريح', characterEn: 'Easy-going', pitchLabelAr: 'عفوي', pitchLabelEn: 'Easy-going', group: 'bright' },
  { id: 'Vindemiatrix', labelAr: 'فينديمياتريكس', labelEn: 'Vindemiatrix', characterAr: 'صوت لطيف وهادئ', characterEn: 'Gentle', pitchLabelAr: 'لطيف', pitchLabelEn: 'Gentle', group: 'soft' },
  { id: 'Zephyr', labelAr: 'زفير', labelEn: 'Zephyr', characterAr: 'صوت مشرق وخفيف', characterEn: 'Bright', pitchLabelAr: 'مشرق', pitchLabelEn: 'Bright', group: 'bright' },
  { id: 'Zubenelgenubi', labelAr: 'الزّبن الجنوبي', labelEn: 'Zubenelgenubi', characterAr: 'صوت عفوي وغير متكلف', characterEn: 'Casual', pitchLabelAr: 'عفوي', pitchLabelEn: 'Casual', group: 'neutral' },
] as const;

export type VoiceId = typeof VOICE_PROFILES[number]['id'];
export type VoiceProfile = typeof VOICE_PROFILES[number];
export const VOICE_IDS: VoiceId[] = VOICE_PROFILES.map((voice) => voice.id);

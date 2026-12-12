import type { LanguageCode } from '../src/types.ts';

interface TopicRule {
  keywords: string[];
  en: string;
  hi: string;
}

const EMERGENCY_KEYWORDS = [
  'chest pain',
  'heart attack',
  'breathing',
  'shortness of breath',
  'unconscious',
  'fainted',
  'stroke',
  'severe bleeding',
  'suicide',
  'seizure',
  'सीने में दर्द',
  'सांस',
  'बेहोश',
  'खून',
];

const TOPIC_RULES: TopicRule[] = [
  {
    keywords: ['fever', 'temperature', 'chills', 'बुखार', 'तापमान'],
    en: `A mild fever is often the body's natural response to common viral or seasonal infections. General supportive comfort measures include resting, staying well-hydrated with water or oral rehydration fluids, and wearing light clothing.\n\nWhen to consult a doctor: Please seek medical attention promptly if fever stays high (above 102°F / 38.9°C), lasts more than 3 days, occurs in an infant, or is accompanied by severe headache, stiff neck, rash, or difficulty breathing.\n\nNote: This is general educational information only and not a diagnosis or prescription.`,
    hi: `हल्का बुखार अक्सर सामान्य वायरल या मौसमी संक्रमण के प्रति शरीर की स्वाभाविक प्रतिक्रिया होती है। आराम करना, पर्याप्त पानी या ओआरएस तरल पदार्थ पीना और हल्के कपड़े पहनना सामान्य रूप से मददगार होता है।\n\nडॉक्टर से कब मिलें: यदि बुखार 102°F (38.9°C) से अधिक हो, 3 दिन से ज़्यादा रहे, छोटे बच्चे को हो, या तेज सिरदर्द, गर्दन में अकड़न, चकत्ते या सांस लेने में कठिनाई हो, तो तुरंत डॉक्टर से संपर्क करें।\n\nनोट: यह केवल सामान्य शैक्षिक जानकारी है, कोई निदान या दवा की सलाह नहीं।`,
  },
  {
    keywords: ['headache', 'migraine', 'सिरदर्द', 'माइग्रेन'],
    en: `Common headaches are frequently linked to dehydration, eye strain from prolonged screen use, stress, or irregular sleep schedules. Resting in a quiet dimly lit room, drinking water, and taking regular screen breaks can support general comfort.\n\nWhen to consult a doctor: Seek urgent evaluation if a headache starts suddenly like a "thunderclap," follows a head injury, or comes with vision changes, fever, confusion, or numbness.\n\nNote: Educational guidance only — consult a General Physician or Neurologist for recurring headaches.`,
    hi: `सामान्य सिरदर्द अक्सर पानी की कमी, लंबे समय तक स्क्रीन देखने से आंखों की थकान, तनाव या अनियमित नींद से जुड़ा होता है। शांत कमरे में आराम करना, पानी पीना और स्क्रीन से ब्रेक लेना राहत दे सकता है।\n\nडॉक्टर से कब मिलें: यदि सिरदर्द अचानक बहुत तेज शुरू हो, सिर की चोट के बाद हो, या धुंधली दृष्टि, बुखार, भ्रम या सुन्नपन के साथ आए, तो तुरंत चिकित्सा सहायता लें।\n\nनोट: यह केवल सामान्य जानकारी है; बार-बार सिरदर्द होने पर डॉक्टर से परामर्श करें।`,
  },
  {
    keywords: ['cough', 'cold', 'sore throat', 'throat', 'जुकाम', 'खांसी', 'गले'],
    en: `Mild cough, nasal congestion, or throat scratchiness are commonly associated with upper respiratory irritation, dry air, or seasonal allergies. Warm fluids, steam inhalation, honey-warm water (for adults/children over 1 year), and rest are general wellness habits.\n\nWhen to consult a doctor: Contact an ENT Specialist or General Physician if symptoms worsen after 7–10 days, or urgently if there is wheezing, high fever, or shortness of breath.`,
    hi: `हल्की खांसी, बंद नाक या गले में खराश अक्सर मौसम बदलने, सूखी हवा या एलर्जी से जुड़े होते हैं। गुनगुने तरल पदार्थ, भाप लेना और पर्याप्त आराम सामान्य देखभाल में सहायक होते हैं।\n\nडॉक्टर से कब मिलें: यदि लक्षण 7-10 दिनों में बेहतर न हों या तेज बुखार, घरघराहट या सांस फूलने की समस्या हो, तो तुरंत डॉक्टर से मिलें।`,
  },
  {
    keywords: ['skin', 'rash', 'itch', 'acne', 'त्वचा', 'खुजली', 'दाने'],
    en: `Mild skin irritation or dryness can stem from weather changes, fragrances, soaps, or mild contact sensitivities. Using fragrance-free moisturizers, lukewarm water, and avoiding harsh scrubbing helps protect the skin barrier.\n\nWhen to consult a doctor: Seek care right away if a rash spreads rapidly, blisters, causes fever, or occurs with facial/lip swelling. For persistent skin concerns, you can book a Dermatologist in the Doctors tab.`,
    hi: `त्वचा में हल्की जलन या रूखापन मौसम, साबुन, खुशबूदार उत्पादों या संवेदनशीलता के कारण हो सकता है। बिना खुशबू वाला मॉइस्चराइज़र और गुनगुना पानी त्वचा के लिए सौम्य रहता है।\n\nडॉक्टर से कब मिलें: यदि चकत्ते तेजी से फैलें, छाले हों, बुखार आए या चेहरे/होंठ पर सूजन हो, तो तुरंत डॉक्टर को दिखाएं।`,
  },
  {
    keywords: ['tooth', 'dental', 'gum', 'दांत', 'मसूड़े'],
    en: `Temporary tooth sensitivity or gum irritation is commonly linked to plaque buildup, cold/sweet triggers, or brushing too firmly. Gentle brushing with a soft-bristle brush and warm saltwater rinses may help mild discomfort.\n\nWhen to consult a doctor: Schedule a Dentist visit if pain lasts over 1–2 days, or seek urgent care if there is facial swelling, fever, or difficulty swallowing.`,
    hi: `दांतों में झनझनाहट या मसूड़ों की हल्की परेशानी प्लाक, ठंडी/मीठी चीजों या जोर से ब्रश करने से हो सकती है। मुलायम ब्रश और गुनगुने नमक पानी से कुल्ला सामान्य रूप से सहायक हो सकता है।\n\nडॉक्टर से कब मिलें: यदि दर्द 1-2 दिन से अधिक रहे या चेहरे पर सूजन और बुखार आए, तो तुरंत दंत चिकित्सक से मिलें।`,
  },
  {
    keywords: ['eye', 'vision', 'screen', 'आंख', 'नज़र', 'दृष्टि'],
    en: `Digital eye strain often causes dryness, blurred focus, or tired eyes after extended laptop or phone sessions. Practicing the 20-20-20 rule (every 20 minutes, look at something 20 feet away for 20 seconds) and adjusting screen brightness helps.\n\nWhen to consult a doctor: Seek urgent eye care for sudden vision loss, severe eye pain, flashes of light, or eye injury.`,
    hi: `लंबे समय तक मोबाइल या कंप्यूटर देखने से आंखों में सूखापन और थकान हो सकती है। हर 20 मिनट में 20 फीट दूर 20 सेकंड देखने (20-20-20 नियम) से आराम मिलता है।\n\nडॉक्टर से कब मिलें: अचानक दृष्टि कम होने, आंखों में तेज दर्द या चोट लगने पर तुरंत नेत्र विशेषज्ञ से संपर्क करें।`,
  },
  {
    keywords: ['sleep', 'stress', 'diet', 'hydration', 'water', 'wellness', 'नींद', 'तनाव', 'आहार', 'पानी'],
    en: `Foundational daily wellness rests on four steady pillars: 7–8 hours of consistent sleep, balanced whole-food meals with fiber and protein, regular hydration throughout the day, and 20–30 minutes of light movement such as brisk walking.\n\nYou can also explore our verified Specialists directory anytime for personalized preventive checkups.`,
    hi: `दैनिक स्वास्थ्य के चार प्रमुख आधार हैं: 7-8 घंटे की नियमित नींद, संतुलित पौष्टिक आहार, दिन भर पर्याप्त पानी पीना और रोज़ाना 20-30 मिनट की हल्की शारीरिक गतिविधि जैसे तेज चलना।\n\nव्यक्तिगत जांच के लिए आप डॉक्टर टैब से विशेषज्ञ अपॉइंटमेंट भी बुक कर सकते हैं।`,
  },
];

export function generateDemoHealthReply(message: string, language: LanguageCode): string {
  const lower = message.toLowerCase();

  if (EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return language === 'hi'
      ? `महत्वपूर्ण सुरक्षा सूचना: आपके द्वारा बताए गए लक्षण (जैसे सीने में दर्द, सांस लेने में कठिनाई, बेहोशी या गंभीर रक्तस्राव) तत्काल चिकित्सा आपातकाल का संकेत हो सकते हैं।\n\nकृपया इस चैट की प्रतीक्षा न करें—तुरंत अपने नजदीकी अस्पताल के इमरजेंसी विभाग में जाएं या स्थानीय आपातकालीन हेल्पलाइन (जैसे भारत में 112 / 108) पर कॉल करें।\n\nयह AI Health Care डेमो सहायक किसी आपातकालीन सेवा या डॉक्टर का विकल्प नहीं है।`
      : `Important Safety Notice: The symptoms you mentioned (such as chest pain, trouble breathing, fainting, or severe bleeding) can signal an urgent medical emergency.\n\nPlease do not wait for an online chat response—call your local emergency number immediately (such as 112 / 108 / 911) or go to the nearest emergency room.\n\nThis AI Health Care educational assistant cannot diagnose conditions or provide emergency care.`;
  }

  for (const rule of TOPIC_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return language === 'hi' ? rule.hi : rule.en;
    }
  }

  return language === 'hi'
    ? `मैं AI Health Care का शैक्षिक स्वास्थ्य सहायक हूँ। मैं सामान्य स्वास्थ्य, जीवनशैली, लक्षणों की बुनियादी समझ और डॉक्टर से कब मिलें जैसी जानकारी दे सकता हूँ।\n\nआप पूछ सकते हैं: "बुखार में सामान्य देखभाल", "आंखों की थकान कैसे कम करें", "नींद और पोषण के सुझाव", या "सिरदर्द के सामान्य कारण"।\n\nयाद रखें: मैं किसी बीमारी का निदान नहीं करता और न ही दवा की खुराक बताता हूँ। व्यक्तिगत जांच के लिए कृपया 'डॉक्टर' अनुभाग से परामर्श बुक करें।`
    : `I am the AI Health Care educational assistant. I can share general wellness guidance, explain common everyday symptoms in simple terms, and highlight warning signs for when to see a doctor.\n\nTry asking about: fever comfort care, headaches, seasonal cough/cold, skin care, dental hygiene, digital eye strain, or sleep & nutrition.\n\nReminder: I do not diagnose conditions, prescribe medicines, or replace a licensed doctor. You can book a consultation with a specialist anytime in the Doctors section.`;
}

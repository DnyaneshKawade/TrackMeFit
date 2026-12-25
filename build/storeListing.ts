// Play Store listing text in English and Hindi (spec T-266).
// DK pastes these into Play Console: Main store listing, then Translations → Hindi.
// Play limits: name 30 characters, short description 80, full description 4,000.
// Play's metadata rules: no price or ranking words (free, best, #1, top) in the name.

export interface StoreListing {
  lang: 'en-IN' | 'hi-IN'
  name: string
  short: string
  full: string
}

export const LISTING_EN: StoreListing = {
  lang: 'en-IN',
  name: 'Track Me Fit: Diet and Gym',
  short: 'Diet and workout tracker for India. Indian foods, meal plans and gym plans.',
  full: `Track Me Fit is a diet and workout app made for India. No ads. No paid plan.

Log Indian food in seconds
• Over 2,000 Indian dishes, in roti, katori and plate sizes.
• Type a meal in one line, like "2 roti, 1 katori dal".
• Log your usual meal in one tap, or copy yesterday.
• Scan a packet's barcode.

A meal plan that fits you
• Daily calories and protein, set by you or your coach.
• A simple meal plan from foods you like, veg or non-veg.
• Tick off what you ate. One tap logs the whole plan.

Gym plans that grow with you
• Ready-made plans, or build your own.
• Over 400 exercises, with sets, reps and weight.
• The app tells you when to add weight, and when to take a light week.
• Records and graphs for every lift.

Ask a question
• Over 10,000 short answers on food, gym and weight.
• Ask in English or Hinglish, like "vajan kaise kam kare".
• Answers use your own targets and weight.

See your progress
• Weight graph with the real trend, not daily ups and downs.
• Progress photos and body measurements.
• Challenges like "Log food 21 days", and badges you keep.

Friends and coaches
• Follow friends, see their workouts and cheer them on.
• Work with a coach who sets your targets and plans.
• Coaches see who needs help today, and reply in one tap.
• Coaches can set habits, share plans as text and get paid by UPI.

Your data stays yours
• Friends see workouts only, never your food, weight or photos.
• Download a report or delete your account any time.

Track Me Fit is not a medical app. If you have a health condition, follow your doctor's advice.`,
}

export const LISTING_HI: StoreListing = {
  lang: 'hi-IN',
  name: 'Track Me Fit: डाइट और जिम',
  short: 'भारत के लिए डाइट और वर्कआउट ऐप। भारतीय खाना, मील प्लान और जिम प्लान।',
  full: `Track Me Fit भारत के लिए बना डाइट और वर्कआउट ऐप है। कोई विज्ञापन नहीं। कोई पेड प्लान नहीं।

भारतीय खाना सेकंडों में लिखें
• 2,000 से ज़्यादा भारतीय व्यंजन, रोटी, कटोरी और प्लेट के नाप में।
• पूरा खाना एक लाइन में लिखें, जैसे "2 roti, 1 katori dal"।
• अपना रोज़ का खाना एक टैप में जोड़ें, या कल का खाना कॉपी करें।
• पैकेट का बारकोड स्कैन करें।

आपके लिए मील प्लान
• रोज़ की कैलोरी और प्रोटीन, जो आप या आपके कोच तय करें।
• आपकी पसंद के खाने से आसान मील प्लान, वेज या नॉन-वेज।
• जो खाया उस पर टिक करें। एक टैप में पूरा प्लान लॉग हो जाता है।

जिम प्लान जो आपके साथ बढ़ें
• तैयार प्लान चुनें, या अपना प्लान बनाएं।
• 400 से ज़्यादा एक्सरसाइज़, सेट, रेप्स और वज़न के साथ।
• ऐप बताता है कब वज़न बढ़ाना है, और कब हल्का हफ़्ता लेना है।
• हर लिफ्ट के रिकॉर्ड और ग्राफ़।

सवाल पूछें
• खाने, जिम और वज़न पर 10,000 से ज़्यादा छोटे जवाब।
• अंग्रेज़ी या हिंग्लिश में पूछें, जैसे "vajan kaise kam kare"।
• जवाब आपके अपने टारगेट और वज़न के हिसाब से।

अपनी प्रगति देखें
• वज़न का ग्राफ़, असली ट्रेंड के साथ, रोज़ के उतार-चढ़ाव नहीं।
• प्रोग्रेस फ़ोटो और शरीर का नाप।
• "21 दिन खाना लॉग करें" जैसे चैलेंज, और बैज जो आपके रहते हैं।

दोस्त और कोच
• दोस्तों को फ़ॉलो करें, उनके वर्कआउट देखें और हौसला बढ़ाएं।
• कोच के साथ काम करें, जो आपके टारगेट और प्लान तय करे।
• कोच देखते हैं कि आज किसे मदद चाहिए, और एक टैप में जवाब देते हैं।
• कोच आदतें तय कर सकते हैं, प्लान टेक्स्ट में भेज सकते हैं और UPI से फ़ीस ले सकते हैं।

आपका डेटा आपका है
• दोस्त सिर्फ़ वर्कआउट देखते हैं, आपका खाना, वज़न या फ़ोटो कभी नहीं।
• कभी भी रिपोर्ट डाउनलोड करें या अपना अकाउंट डिलीट करें।

Track Me Fit मेडिकल ऐप नहीं है। अगर आपको कोई बीमारी है, तो अपने डॉक्टर की सलाह मानें।`,
}

export const LISTINGS = [LISTING_EN, LISTING_HI]

// Words Play does not allow in an app's name (price, ranking or promotion).
export const BANNED_IN_NAME = ['free', 'best', 'top', '#1', 'no. 1', 'number one', 'new', 'sale', 'discount', 'मुफ़्त', 'फ्री', 'सबसे अच्छा']

// Hinglish versions of the first Ask cards (spec T-247). Friendly, local
// and simple, like a friend who knows fitness. Same facts as the English.

import type { AskHinglish } from '../../types'

export const HI_BASICS: Record<string, AskHinglish> = {
  'loss-how': {
    q: 'Vajan kaise kam kare?',
    answer: [
      'Aapka body roz kuch calories burn karta hai. Usse thoda kam khao, toh body jama fat use karti hai.',
      'Koi khana magic nahi hai. Chawal, roti, ghee sab chalega. Din ka total sabse zyada matter karta hai.',
      'Dheere chalo. Hafte me aadha kg kam karna best hai. Muscle bachi rehti hai.',
      'Har meal me protein lo. Aadhi plate sabzi ya salad se bharo.',
      'Zyada chalo, aur hafte me 2 se 3 din weights uthao.',
    ],
    step: 'Aaj jo bhi khao, sab log karo. Chai aur biscuit bhi.',
  },
  'loss-slow': {
    q: 'Mera vajan kam kyu nahi ho raha?',
    answer: [
      'Ye bahut common hai. Aap kuch galat nahi kar rahe.',
      'Vajan roz 1 se 2 kg upar neeche hota hai. Paani, namak aur khana iski wajah hai.',
      'Ek din nahi, hafte ka average dekho.',
      'Chhoti cheezein jud jaati hain. Ghee, biscuit aur meethi chai se 300 calories ho sakti hain.',
      'Weights shuru karne par muscle me paani rukta hai. Fat kam hota hai, scale same rehta hai.',
      'Teen hafte dhyan se log karo. Average na hile, toh thoda kam khayenge.',
    ],
    step: 'Roz subah toilet ke baad vajan lo. Hafte ka average dekho.',
  },
  'loss-belly': {
    q: 'Pet ki charbi kaise kam kare?',
    answer: [
      'Fat kahan se pehle jaayega, ye aap chun nahi sakte.',
      'Crunches pet ki muscle mazboot karte hain. Upar ki charbi nahi jalate.',
      'Poore body ka fat kam hoga, tab pet bhi kam hoga.',
      'Thoda kam khao, zyada chalo aur weights uthao. Bas yahi plan hai.',
      'Achhi neend aur kam tension bhi madad karte hain.',
    ],
    step: 'Aaj naabhi ke paas kamar naapo. Chaar hafte baad phir naapo.',
  },
  'gain-how': {
    q: 'Vajan kaise badhaye?',
    answer: [
      'Body jitna burn karti hai, usse thoda zyada khao. Shuru me roz 300 calories extra.',
      'Hafte me teen din weights uthao. Tab extra khana muscle banega, sirf fat nahi.',
      'Teen meal aur do snacks lo. Doodh, nuts, kela aur peanut butter roti easy hain.',
      'Hafte me pav se aadha kg badhana sahi hai.',
      'Bahut khane par bhi vajan na badhe? Doctor ko dikhao. Thyroid check karwao.',
    ],
    step: 'Aaj ek glass doodh aur thode moongfali add karo.',
  },
  'gain-muscle': {
    q: 'Muscle kaise banaye?',
    answer: [
      'Bhaari uthane se muscle thakti hai, phir badhti hai.',
      'Har hafte thoda weight ya ek rep badhao.',
      'Har muscle ke liye hafte me 10 se 20 tough sets karo.',
      'Har set me 1 se 3 rep baaki rakh ke ruko. Har set fail karna zaroori nahi.',
      'Har kg vajan par 1.6 g protein lo. 7 se 9 ghante soya karo.',
    ],
    step: 'Aaj apne weights likh lo. Agle hafte thoda badhana.',
  },
  'protein-how-much': {
    q: 'Roz kitna protein chahiye?',
    answer: [
      'Weights uthate ho, toh har kg vajan par 1.6 g protein lo.',
      '60 kg ke ho, toh roz lagbhag 100 g.',
      'Fat kam kar rahe ho, toh thoda zyada lo. Har kg par 2 g tak theek hai.',
      'Isse meals me baant do. Har meal me 25 se 30 g achha hai.',
      'Healthy kidney ke liye ye safe hai. Kidney ki bimari hai, toh doctor se poocho.',
    ],
    step: 'Kal kitna protein khaya, apne food log me dekho.',
  },
  'protein-veg': {
    q: 'Vegetarian log protein kaise poora kare?',
    answer: [
      'Bina meat ke bhi protein poora ho sakta hai. Bas thoda plan karo.',
      'Paneer, dahi, doodh, soya chunks aur tofu achhe hain. Chana, rajma aur dal bhi.',
      '100 g paneer me 18 g protein hai. Ek katori dal me 7 g.',
      'Dal chawal ya dal roti saath khao. Dono milke poora protein dete hain.',
      'Whey bhi doodh se banta hai, toh veg hai.',
    ],
    step: 'Aaj ek meal me dahi ya soya add karo.',
  },
  'protein-whey': {
    q: 'Kya whey protein safe hai?',
    answer: [
      'Whey doodh se nikla protein hai. Ye khana hai, dawai nahi.',
      'Healthy logon ke liye roz 1 se 2 scoop safe hai.',
      'Zaroori nahi hai. Bas protein poora karne ka easy tareeka hai.',
      'Lab test report wala brand lo. Kuch sasti powder me protein kam hota hai.',
      'Doodh se pet kharab hota hai? Whey isolate try karo.',
    ],
  },
  'indian-rice': {
    q: 'Kya diet me chawal kha sakte hai?',
    answer: [
      'Haan, bilkul. Chawal khud mota nahi karta. Zyada total calories karti hain.',
      'Ek katori pake chawal me 130 calories hain. Ek roti me 100.',
      'Chawal zyada kha lena easy hai. Katori se naap ke lo.',
      'Dal, sabzi aur dahi ke saath khao. Pet bhara rehta hai.',
      'Raat ko chawal bhi chalega. Time nahi, din ka total matter karta hai.',
    ],
    step: 'Agli meal me chawal ek katori se naap ke lo.',
  },
  'indian-roti': {
    q: 'Kitni roti kha sakte hai?',
    answer: [
      'Sabke liye ek number nahi hai. Ye aapki din ki calories par depend hai.',
      'Bina ghee ki roti me 100 calories hain. Ek chammach ghee ke saath 145.',
      'Vajan kam karne wale aksar ek meal me 2 roti lete hain.',
      'Saath me dal ya paneer aur badi katori sabzi lo.',
    ],
  },
  'indian-paneer': {
    q: 'Kya paneer vajan kam karne me accha hai?',
    answer: [
      'Paneer me protein zyada hai, toh pet bhara rehta hai.',
      'Fat bhi zyada hai. 100 g paneer me 260 calories hain.',
      'Low fat paneer ya tofu me same protein, kam calories.',
      'Kam tel me banao. Tikka ya bhurji, bhaari gravy se behtar hai.',
    ],
  },
  'indian-sweets': {
    q: 'Kya diet me meetha kha sakte hai?',
    answer: [
      'Haan, thoda meetha chalega. Mana karne se aur mann karta hai.',
      'Plan karke khao. Ek gulab jamun me 150 calories hain.',
      'Khane ke baad khao, khaali pet nahi. Chhota piece kaafi hai.',
      'Tyohaar ko enjoy karo. Ek din se mehnat kharab nahi hoti.',
    ],
    step: 'Is hafte ek pasand ki mithai plan karo.',
  },
  'train-start': {
    q: 'Workout kaise shuru kare?',
    answer: [
      'Chhota shuru karo. Hafte me teen din, 30 se 45 minute kaafi hai.',
      'Squats, push ups aur rows seekho. Ye kayi muscles ek saath chalate hain.',
      'Itna weight lo jo 10 se 12 baar sahi se uthe.',
      'Shuru me ek do din dard normal hai. Kuch hafton me kam ho jaata hai.',
      'Workouts tab me ghar aur gym ke plan hain. Ek chuno, 8 hafte follow karo.',
    ],
    step: 'Is hafte ke teen din chuno aur calendar me daal do.',
  },
  'train-cardio-or-weights': {
    q: 'Cardio ya weights, kya behtar hai?',
    answer: [
      'Dono achhe hain, alag tareeke se. Dono karna best hai.',
      'Weights muscle banate aur bachate hain. Fat jaata hai, muscle nahi.',
      'Cardio dil ke liye achha hai. Chalna bhi cardio hai.',
      'Achha hafta: 2 se 3 din weights. Roz 7,000 se 10,000 kadam.',
      'Fat loss ke liye khana sabse zyada matter karta hai.',
    ],
  },
  'train-walk': {
    q: 'Roz kitne kadam chalna chahiye?',
    answer: [
      'Zyada kadam achhe hain. 8,000 tak bada fayda dikhta hai.',
      'Theek 10,000 zaroori nahi. Ye number ek purane ad se aaya tha.',
      'Abhi 3,000 chalte ho? Agle hafte 4,000 karo. Thoda thoda badhao.',
      'Khane ke baad 10 minute chalna sugar ke liye achha hai.',
    ],
    step: 'Agli meal ke baad 10 minute chalo.',
  },
  'train-sore': {
    q: 'Workout ke baad muscle me dard kyu hota hai?',
    answer: [
      'Ek do din baad dard normal hai. Naya ya tough kaam karne par hota hai.',
      'Ye achhe ya bure workout ki nishani nahi hai.',
      'Aap phir bhi train kar sakte ho. Halka chalna aksar aaram deta hai.',
      'Joint me tez dard ya sujan alag hai. Wo move band karo.',
    ],
  },
  'sleep-how-much': {
    q: 'Kitni neend chahiye?',
    answer: [
      'Zyada tar logon ko 7 se 9 ghante chahiye. Teens ko 8 se 10.',
      'Neend me muscle repair hoti hai. Bhookh bhi control me rehti hai.',
      'Roz ek hi time par so jao. Kamra andhera aur thanda rakho.',
      'Sone se 30 minute pehle phone rakh do. 3 baje ke baad chai coffee band.',
    ],
    step: 'Aaj raat sone ka alarm lagao.',
  },
  'sleep-weight': {
    q: 'Kya neend se vajan par asar hota hai?',
    answer: [
      'Haan, bahut. Kam sone walon ka fat kam ghata, muscle zyada gayi.',
      'Kam neend se agle din bhookh zyada lagti hai. Meetha aur tala mann karta hai.',
      'Achhi neend diet ki sabse easy madad hai.',
    ],
  },
  'water-how-much': {
    q: 'Roz kitna paani pina chahiye?',
    answer: [
      'Zyada tar logon ko 2 se 3 litre chahiye. Garmi ya paseena ho toh zyada.',
      'Easy check: halka peela pishaab matlab theek hai. Gaadha peela matlab aur piyo.',
      'Khane se pehle paani pet bhara feel karata hai. Fat nahi jalata.',
    ],
    step: 'Aaj paani ki bottle paas rakho.',
  },
  'water-weight': {
    q: 'Raat bhar me vajan kyu badh gaya?',
    answer: [
      '1 se 2 kg ka achanak badhna paani hai, fat nahi.',
      'Namkeen khana, zyada carbs, tough workout ya periods se paani rukta hai.',
      '1 kg fat ke liye 7,700 extra calories chahiye. Ek din me ye mushkil hai.',
      'Hafte ka average dekho. Progress tab ye dikhata hai.',
    ],
  },
  'safety-pain': {
    q: 'Kya dard me workout kare?',
    answer: [
      'Normal muscle dard me train kar sakte ho.',
      'Tez dard, joint me dard ya sujan ho, toh nahi.',
      'Koi move dard de, toh band karo. Halka weight ya doosra move lo.',
      'Ek hafte se zyada dard rahe, toh doctor ya physio ko dikhao.',
    ],
  },
  'safety-see-doctor': {
    q: 'Doctor ko kab dikhana chahiye?',
    answer: [
      'Please jaldi doctor ko dikhao. Ye app bimari check nahi kar sakti.',
      'Seene me dard, behoshi ya saans ki dikkat? Turant help lo. 112 call karo.',
      'Khana chhod diya hai ya jaan bujh ke ulti karte ho? Doctor se baat karo. Help milti hai.',
      'Doctor ok bole, tab plan par wapas aao.',
    ],
  },
  'habits-start': {
    q: 'Exercise ki aadat kaise banaye?',
    answer: [
      'Aadat chhote, easy kadmon se banti hai. Pehle motivation zaroori nahi.',
      'Kisi roz ke kaam se jodo. Jaise, subah chai ke baad 10 minute walk.',
      'Itna chhota rakho ki mana na kar sako. Do push ups bhi chalega.',
      'Har din tick karo. Progress dekhke aur mann karta hai.',
      'Nayi aadat ko easy lagne me do mahine lagte hain.',
    ],
    step: 'Ye line poori karo: "Main ___ ke baad ___ karunga."',
  },
  'habits-bad-day': {
    q: 'Aaj bahut zyada kha liya. Ab kya kare?',
    answer: [
      'Ye normal hai, sabke saath hota hai. Ek din se mehnat kharab nahi hoti.',
      'Kal meal skip mat karna. Isse aur zyada khana ho jaata hai.',
      'Agli meal se normal plan par wapas aao. Yahi sabse zaroori hai.',
      'Socho kyu hua. Bahut bhookh, thakaan ya party? Agli baar plan karo.',
    ],
  },
  'myth-night-eating': {
    q: 'Kya raat ko khane se mota hote hai?',
    answer: [
      'Khud se nahi. Din ki total calories time se zyada matter karti hain.',
      'Raat ko TV ke saath extra snacks asli problem hai.',
      'Sone se 2 se 3 ghante pehle dinner khatam karo. Neend achhi aayegi.',
    ],
  },
  'myth-sweat': {
    q: 'Kya zyada paseena matlab zyada fat burn?',
    answer: [
      'Nahi. Paseena sirf paani hai jo body ko thanda karta hai.',
      'Paseene se gaya vajan paani peete hi wapas aa jaata hai.',
      'Sweat belt aur plastic suit fat nahi jalate. Zyada garmi safe nahi hai.',
    ],
  },
}

// Hinglish versions: supplements, drinks, women, health, moves and mind
// (spec T-247). Same facts as the English cards.

import type { AskHinglish } from '../../types'

export const HI_HEALTH: Record<string, AskHinglish> = {
  'supp-creatine': {
    q: 'Kya creatine safe hai, aur kaam karta hai?',
    answer: [
      'Creatine sabse zyada study kiya gaya supplement hai. Healthy logon ke liye safe hai.',
      'Isse ek do rep zyada lagte hain. Mahino me thodi zyada taakat aati hai.',
      'Roz 3 se 5 g creatine monohydrate lo. Kisi bhi time.',
      'Shuru me muscle me 1 kg paani badh sakta hai. Ye fat nahi hai.',
      'Kidney ki bimari hai, toh pehle doctor se poocho.',
    ],
  },
  'supp-need': {
    q: 'Kya fit hone ke liye supplements chahiye?',
    answer: [
      'Nahi. Khana, training aur neend hi sab kaam karte hain.',
      'Protein powder aur creatine thoda help karte hain.',
      'Vitamin D kam ho blood test me, tab lo. India me ye common hai.',
      'Fat burner aur test booster aksar kuch nahi karte.',
      'Online kuch powder me chhupi dawai hoti hai. Lab report wala brand lo.',
    ],
  },
  'supp-fat-burner': {
    q: 'Kya fat burner goliyan kaam karti hai?',
    answer: [
      'Zyada tar fat burner koi khaas kaam nahi karte.',
      'Inme aksar caffeine hota hai. Haath kaanpte hain aur neend kharab hoti hai.',
      'Kuch me chhupi dawai hoti hai jo dil ke liye safe nahi.',
      'Asli fat burner hai thoda kam khana, chalna aur weights.',
    ],
  },
  'supp-vitamin-d': {
    q: 'Kya mujhe vitamin D chahiye?',
    answer: [
      'Bahut Indians me vitamin D kam hota hai. Hum din bhar andar rehte hai.',
      'Ye haddi aur muscle ke liye zaroori hai. Kam ho toh thakaan aur dard hota hai.',
      'Pata karne ka ek hi tareeka hai: blood test.',
      'Kam ho toh doctor dose dega. Khud se badi dose mat lo.',
      'Subah 15 se 20 minute dhoop bhi help karti hai.',
    ],
  },
  'vit-iron': {
    q: 'Khoon ki kami ho toh iron kaise badhaye?',
    answer: [
      'India me iron ki kami bahut common hai, khaas kar auraton me.',
      'Dal, chana, rajma aur hari sabzi achhe hain. Gud, khajoor aur nimbu wala poha bhi.',
      'Saath me nimbu, amla ya tamatar lo. Vitamin C iron badhata hai.',
      'Khane ke saath chai mat piyo. Ek ghanta ruko.',
      'Bahut thakaan ho toh blood test karwao.',
    ],
  },
  'drink-tea': {
    q: 'Kya chai vajan kam karne me buri hai?',
    answer: [
      'Chai theek hai. Cheeni aur doodh calories badhate hain, chai nahi.',
      'Do chammach cheeni wali chai me 90 calories hain.',
      'Roz chaar cup matlab 400 calories. Aadhi chammach cheeni bada farak hai.',
      'Neend ki dikkat ho, toh 3 baje ke baad chai band.',
    ],
    step: 'Aaj chai me ek chammach cheeni kam karo.',
  },
  'drink-coffee': {
    q: 'Kya workout se pehle coffee achhi hai?',
    answer: [
      'Haan, coffee se workout thoda easy lagta hai.',
      'Training se 30 se 60 minute pehle piyo.',
      'Roz 4 chhote cup tak safe hai.',
      'Black coffee me calories nahi. Cheeni aur cream se calories badhti hain.',
    ],
  },
  'drink-alcohol': {
    q: 'Kya daaru se vajan kam hona ruk jaata hai?',
    answer: [
      'Daaru me bahut calories hain. Ek badi beer me 250.',
      'Peene par body pehle alcohol jalati hai. Fat burning ruk jaati hai.',
      'Saath me snacks bhi zyada kha lete hai.',
      'Neend aur muscle repair bhi kharab hota hai. Kam peena hi behtar hai.',
    ],
  },
  'women-periods': {
    q: 'Kya periods me workout kar sakte hai?',
    answer: [
      'Haan, agar mann ho toh. Kuch auraton ka dard chalne se kam hota hai.',
      'Bhaari din par walk ya halka yoga kaafi hai.',
      'Periods ke aas paas 1 se 2 kg paani badhta hai. Wo chala jaata hai.',
      'Bahut tez dard ya bahut bleeding ho, toh doctor ko dikhao.',
    ],
  },
  'women-pcos': {
    q: 'PCOS me vajan kaise kam kare?',
    answer: [
      'PCOS me vajan dheere ghatta hai, par ghatta hai.',
      'Sirf 5% vajan kam karne se periods aur hormones sudhar sakte hain.',
      'Har meal me protein aur fibre lo. Dal, sabzi, paneer aur ande achhe hain.',
      'Hafte me 2 se 3 din weights aur roz walk karo.',
      'Dawai ke liye doctor ke saath kaam karo.',
    ],
  },
  'women-pregnancy': {
    q: 'Kya pregnancy me exercise kar sakte hai?',
    answer: [
      'Zyada tar healthy pregnancy me haan. Ye maa aur baby dono ke liye achha hai.',
      'Hafte me 150 minute halka kaam karo. Walk aur pregnancy yoga achhe hain.',
      'Ye vajan kam karne ka time nahi hai. Achha khao.',
      'Bleeding, dard ya chakkar aaye, toh turant doctor ko call karo.',
    ],
  },
  'cond-diabetes': {
    q: 'Sugar ho toh kya khaye?',
    answer: [
      'Indian khana kha sakte ho. Kitna aur kiske saath, ye matter karta hai.',
      'Aadhi plate sabzi, saath me dal, paneer ya ande. Chawal roti chauthai.',
      'Meethe drinks aur mithai sabse pehle kam karo.',
      'Har meal ke baad chhoti walk sugar kam karti hai.',
      'Dawai lete raho. Bade badlav se pehle doctor se poocho.',
    ],
  },
  'cond-bp': {
    q: 'BP kaise kam kare?',
    answer: [
      'Khana aur exercise BP kaafi kam karte hain. Dawai ke saath best kaam karte hain.',
      'Namak kam karo. Achaar, papad, namkeen aur packet food pehle kam karo.',
      'Sabzi, fal, dal aur dahi zyada khao.',
      'Roz 30 minute walk karo. Kuch kg vajan kam karna bhi help karta hai.',
      'BP ki dawai khud se band mat karo.',
    ],
  },
  'cond-thyroid': {
    q: 'Thyroid me vajan kaise kam kare?',
    answer: [
      'Haan, ho sakta hai. Dawai sahi ho, toh vajan normal tarah ghatta hai.',
      'Thyroid kam ho toh body thoda dheere burn karti hai.',
      'Goli khaali pet lo, jaise doctor bole.',
      'Thoda kam khao, protein poora lo aur weights uthao.',
    ],
  },
  'age-teens': {
    q: 'Kya teenagers weights utha sakte hai?',
    answer: [
      'Haan. Sahi form se weights teens ke liye safe hai.',
      'Isse height nahi rukti. Ye myth hai.',
      'Halka shuru karo, pehle form seekho.',
      'Teens ko strict diet nahi karni chahiye. Aap abhi badh rahe ho.',
    ],
  },
  'age-older': {
    q: 'Kya 50 ya 60 me shuru karna late hai?',
    answer: [
      'Kabhi late nahi hota. 70 aur 80 saal ke log bhi taakat badhate hain.',
      'Umar ke saath muscle ghatti hai. Weights isse dheere karte hain.',
      'Chair squats, deewar push ups aur walk se shuru karo.',
      'Har meal me protein lo. Dil, joint ya BP ki dikkat ho toh doctor se poocho.',
    ],
  },
  'move-squat': {
    q: 'Squat sahi tareeke se kaise kare?',
    answer: [
      'Pair kamar se thoda chaude rakho. Panje thode bahar.',
      'Jaise kursi par baith rahe ho, waise peeche aur neeche jao. Chhaati upar.',
      'Ghutne panjon se aage jaana normal aur safe hai.',
      'Jitna neeche kamar seedhi rahe, utna jao. Phir zameen dhakel ke utho.',
    ],
    step: 'Aaj kursi tak 10 dheere squats karo.',
  },
  'move-pushup': {
    q: 'Zyada push ups kaise kare?',
    answer: [
      'Easy push up se shuru karo. Haath deewar, table ya bed par rakho.',
      'Sar se edi tak body seedhi rakho.',
      '3 sets karo, 1 se 2 rep baaki rakh ke ruko.',
      '15 easy rep ho jaaye, toh haath neeche lao. Jaldi zameen par aa jaoge.',
    ],
    step: 'Aaj deewar ya table par 3 sets push ups karo.',
  },
  'move-plank': {
    q: 'Plank kitni der hold kare?',
    answer: [
      'Time se zyada form matter karta hai. 20 se 60 second hold karo.',
      'Body seedhi line me. Pet aur hips tight, kamar neeche na jaaye.',
      'Teen chhote hold ek lambe kaanpte hold se behtar hain.',
      'Plank se pet ki charbi khud se nahi jalti.',
    ],
  },
  'move-deadlift': {
    q: 'Kya deadlift kamar ke liye buri hai?',
    answer: [
      'Sahi se karo toh deadlift kamar mazboot karti hai.',
      'Bar pairon ke paas rakho. Hips peeche, kamar seedhi.',
      'Halka shuru karo, pehle move seekho.',
      'Tez dard ya pair me dard jaaye, toh ruk jao.',
    ],
  },
  'home-workout': {
    q: 'Kya bina gym ghar par fit ho sakte hai?',
    answer: [
      'Haan. Shuru ke liye body weight kaafi hai. Kitabon wala bag bhi chalega.',
      'Muscle tough sets se badhti hai, machine se nahi.',
      'Squats, push ups, lunges aur plank. Teen round, hafte me teen din.',
      'Dheere dheere tough karo. Rep badhao ya bag me weight daalo.',
    ],
    step: 'Kitabon se bhara bag pakad ke 10 squats karo.',
  },
  'yoga-enough': {
    q: 'Kya sirf yoga se vajan kam hoga?',
    answer: [
      'Yoga flexibility, balance, tension aur neend ke liye bahut achha hai.',
      'Halka yoga tez walk se kam calories jalata hai.',
      'Vajan zyada tar khane se ghatta hai.',
      'Muscle ke liye hafte me do din squats, push ups karo.',
    ],
  },
  'cardio-run-start': {
    q: 'Daudna kaise shuru kare?',
    answer: [
      'Walk aur run mix karo. 1 minute daudo, 2 minute chalo.',
      'Har hafte thoda zyada daudo. 8 se 10 hafte me 30 minute ho jaayega.',
      'Itna dheere daudo ki baat kar sako.',
      'Har hafte 10% se zyada mat badhao.',
    ],
  },
  'mind-stress-eating': {
    q: 'Tension me zyada khana kyu khata hu?',
    answer: [
      'Bahut log aisa karte hain. Khana thodi der dimaag shaant karta hai.',
      'Khane se pehle ruko. Poocho: bhookh hai, ya tension, bore ya thakaan?',
      'Bhookh nahi hai, toh 10 minute kuch aur karo. Walk, paani ya dost ko call.',
      'Snacks nazar se door rakho. Fal, chana ya dahi paas rakho.',
      'Khud par narmi rakho. Guilt se aur zyada khana hota hai.',
    ],
    step: 'Snack ka mann ho? 10 minute ruko, pehle paani piyo.',
  },
  'mind-motivation-lost': {
    q: 'Motivation khatam ho gaya, kya karu?',
    answer: [
      'Motivation sabka upar neeche hota hai. Aadatein low din me kaam aati hain.',
      'Aaj chhota rakho. 5 minute walk bhi count hota hai.',
      'Kyu shuru kiya tha, yaad karo. Likh ke saamne rakho.',
      'Progress tab me apni jeet dekho.',
      'Kisi bhi din naye sire se shuru kar sakte ho.',
    ],
    step: 'Aaj sirf 5 minute koi bhi movement karo.',
  },
  'mind-body-image': {
    q: 'Mujhe apna body bilkul accha nahi lagta. Kya karu?',
    answer: [
      'Bahut log aisa feel karte hain. Aapki keemat vajan se nahi hai.',
      'Social media ki photos edit hoti hain. Asli body alag dikhti hai.',
      'Body kya kar sakti hai, uspe dhyan do. Zyada uthana, zyada chalna.',
      'Khud se waise baat karo jaise dost se karte ho.',
      'Ye feeling rukti nahi, ya khana chhod rahe ho? Doctor ya counsellor se baat karo.',
    ],
  },
  'indian-dal': {
    q: 'Kya dal protein ke liye achhi hai?',
    answer: [
      'Dal me protein hai, par log jitna sochte hain usse kam.',
      'Ek katori pakki dal me 6 se 9 g protein hai.',
      'Fibre bhi hai, toh pet bhara rehta hai.',
      'Zyada protein chahiye? Gaadhi dal banao, ya saath me paneer, dahi ya soya lo.',
      'Moong, masoor, chana, sab achhi hain. Jo pasand ho, wo lo.',
    ],
  },
  'indian-eggs': {
    q: 'Roz kitne ande kha sakte hai?',
    answer: [
      'Healthy logon ke liye roz 1 se 3 ande theek hain.',
      'Ek ande me 6 g protein aur 70 calories hain. Peele hisse me vitamins hain.',
      'Ande se zyada tar logon ka cholesterol thoda hi badhta hai.',
      'Dil ki bimari, sugar ya high cholesterol hai? Doctor se poocho.',
      'Ubla anda ya kam tel ki bhurji best hai.',
    ],
  },
  'indian-ghee': {
    q: 'Ghee accha hai ya bura?',
    answer: [
      'Ghee na magic hai, na zeher. Ye fat hai, aur fat me calories zyada hain.',
      'Ek chammach ghee me 45 calories hain. Teen chammach jaldi jud jaati hain.',
      'Naap ke daalo. Roz 1 se 2 chammach zyada tar plans me chalega.',
      'Dil ke liye khana sarson ya moongfali ke tel me banao.',
    ],
  },
  'myth-spot-carbs': {
    q: 'Kya carbs se mota hote hai?',
    answer: [
      'Nahi. Burn se zyada calories khane se mota hote hai. Carbs bas ek hissa hain.',
      'Keto kuch logon par kaam karta hai, kyunki calories kam hoti hain.',
      'Carbs tough workout ki energy dete hain. Roti, chawal, fal aur dal sab chalega.',
      'Best diet wo hai jo aap saalon tak chala sako.',
    ],
  },
}

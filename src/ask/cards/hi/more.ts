// Hinglish versions: dishes, gym, and batch 4 cards (spec T-247).

import type { AskHinglish } from '../../types'

export const HI_MORE: Record<string, AskHinglish> = {
  'dish-poha-upma': {
    q: 'Kya poha ya upma accha nashta hai?',
    answer: [
      'Haan, dono achhe hain. Halke hain aur jaldi pachte hain.',
      'Akele me protein kam hai, toh jaldi bhookh lag sakti hai.',
      'Moongfali, sprouts, matar ya sabzi daalo. Saath me dahi, doodh ya ande lo.',
      'Tel kam rakho. Poori kadhai ke liye 1 se 2 chammach kaafi hai.',
    ],
    step: 'Apne pohe ke saath ek katori dahi ya do ande lo.',
  },
  'dish-idli-dosa': {
    q: 'Kya idli dosa vajan kam karne me achhe hai?',
    answer: [
      'Haan. Idli steam hoti hai, toh tel bahut kam hai.',
      'Sambar me dal aur sabzi hai. Protein aur fibre milta hai.',
      'Masala dosa aur ghee roast me tel zyada hai.',
      'Nariyal chutney thodi lo. Teen idli aur badi katori sambar achha meal hai.',
    ],
    step: 'Agli baar extra sambar aur kam chutney maango.',
  },
  'dish-biryani': {
    q: 'Kya diet me biryani kha sakte hai?',
    answer: [
      'Haan, kha sakte ho. Ek khane se progress nahi rukti.',
      'Biryani me chawal aur tel zyada hai. Ek plate poora meal hai.',
      'Ek plate lo, do nahi. Chawal se zyada chicken, anda ya paneer lo.',
      'Saath me raita aur salad lo. Pet bharta hai, calories kam.',
      'Log karo aur bina guilt ke enjoy karo.',
    ],
    step: 'Agli baar pehle aadhi plate salad aur raita se bharo.',
  },
  'dish-samosa-snacks': {
    q: 'Kya kabhi kabhi samosa pakode chalenge?',
    answer: [
      'Haan, kabhi kabhi theek hai. Tale snacks me calories zyada hain.',
      'Ek samosa do roti jitna hai, par pet kam bharta hai.',
      'Zyada tar din bhuna chana, makhana, fal ya sprouts chaat lo.',
      'Samosa khao toh dheere enjoy karo. Doosra skip karo.',
    ],
    step: 'Chai ke time ke liye bhuna chana ya makhana ready rakho.',
  },
  'dish-chole-rajma': {
    q: 'Kya rajma chole protein ke liye achhe hai?',
    answer: [
      'Haan. Ek katori me 7 se 9 g protein hai.',
      'Fibre bhi bahut hai, toh der tak pet bhara rehta hai.',
      'Chawal ya roti ke saath khao. Dono milke poora protein.',
      'Gravy me tel kam rakho. Pyaaz, tamatar aur masale se swaad aata hai.',
    ],
    step: 'Aaj lunch me ek katori rajma, chole ya dal lo.',
  },
  'dish-curd': {
    q: 'Kya dahi health aur vajan ke liye accha hai?',
    answer: [
      'Haan, dahi bahut achha hai. Protein, calcium aur pet ke achhe bacteria.',
      'Ek katori dahi me 4 se 6 g protein. Hung curd me double.',
      'Chaas pet bharti hai aur calories bahut kam hain.',
      'Raat ko dahi zyada tar logon ke liye theek hai.',
    ],
    step: 'Ek meal me dahi ya ek glass chaas add karo.',
  },
  'dish-fruits': {
    q: 'Kya fal me cheeni hai toh bura hai?',
    answer: [
      'Nahi, poora fal achha hai. Uski cheeni ke saath fibre aur vitamins hain.',
      'Kela aur aam theek hain. Roz ek chalega.',
      'Juice alag hai. Fibre nikal jaata hai, toh cheeni zyada ho jaati hai.',
      'Roz 2 se 3 fal khao. Mausam ka fal lo.',
      'Sugar hai? Fal meal ke saath khao, aur doctor se poocho.',
    ],
    step: 'Aaj juice ki jagah poora fal khao.',
  },
  'dish-nuts': {
    q: 'Roz kitne badam ya nuts khaye?',
    answer: [
      'Roz ek chhoti mutthi kaafi hai. Lagbhag 20 se 30 g.',
      'Nuts dil ke liye achhe hain aur pet bhara rakhte hain.',
      'Calories bhi zyada hain. Do mutthi jaldi jud jaati hain.',
      'Moongfali sasti aur achhi hai. Badam, akhrot, kaju bhi theek.',
    ],
    step: 'Ek mutthi nuts naap lo. Wahi aapka amount hai.',
  },
  'dish-jaggery-honey': {
    q: 'Kya gud ya shahad cheeni se behtar hai?',
    answer: [
      'Bas thoda sa. Gud aur shahad bhi zyada tar cheeni hi hain.',
      'Inme minerals bahut thode hain.',
      'Vajan ke liye ye cheeni jaise hi count hote hain.',
      'Koi bhi meetha kam karo. Kuch hafton me aadat ho jaati hai.',
    ],
    step: 'Chai se ek chammach cheeni ya gud kam karo.',
  },
  'dish-millets': {
    q: 'Kya ragi jowar bajra gehun se behtar hai?',
    answer: [
      'Millets achhi choice hain. Inme fibre aur minerals zyada hain.',
      'Ragi me calcium bahut hai. Bajra me iron.',
      'Sugar ke liye thoda help karte hain.',
      'Vajan ke liye amount zyada matter karta hai. Roti toh roti hai.',
      'Millet aata gehun ke aate me mila ke banao. Belna easy hoga.',
    ],
    step: 'Is hafte ek jowar, bajra ya ragi roti try karo.',
  },
  'dish-vrat': {
    q: 'Vrat me kya khaye?',
    answer: [
      'Vrat ka khana bhaari ho sakta hai. Sabudana, aloo aur tala khana.',
      'Dahi, doodh, paneer, moongfali aur makhana se protein lo.',
      'Tala nahi, bhuna lo. Fal aur chaas halke hain.',
      'Poore din vrat ho toh paani poora piyo.',
      'Sugar hai ya dawai lete ho? Vrat se pehle doctor se poocho.',
    ],
    step: 'Agle vrat ke liye ek protein wala khana plan karo.',
  },
  'dish-eating-out': {
    q: 'Bahar khate hue diet kaise sambhale?',
    answer: [
      'Bahar khana enjoy karo. Kuch simple choices bahut help karti hain.',
      'Creamy gravy ki jagah tandoori ya grilled lo.',
      'Pehle salad, soup ya protein lo. Baaki kam khaoge.',
      'Dessert share karo, ya do teen bite lo.',
      'Ek bada khana hafta kharab nahi karta. Agli meal se normal.',
    ],
    step: 'Agli baar bahar ek tandoori ya grilled dish lo.',
  },
  'gym-reps-sets': {
    q: 'Kitne sets aur reps lagaye?',
    answer: [
      'Muscle ke liye 6 se 15 reps achhe hain. Halka ya bhaari dono chalega.',
      'Sabse zaroori: har set 1 se 3 rep baaki rakh ke roko.',
      'Har muscle ke liye hafte me 10 tough sets. Do din me baanto.',
      'Naye ho toh har exercise ke 2 se 3 sets.',
    ],
    step: 'Agle set me 2 rep baaki rakh ke ruko.',
  },
  'gym-progress': {
    q: 'Taakat kaise badhti rahe?',
    answer: [
      'Time ke saath thoda zyada karo. Isse progressive overload kehte hain.',
      'Set easy lage toh ek rep ya thoda weight badhao.',
      'Pehle form sahi rakho. Galat form se zyada weight count nahi.',
      'Protein poora lo aur 7 se 9 ghante so. Muscle aaram me badhti hai.',
      '3 hafte atke ho? Ek halka hafta lo, phir badhao.',
    ],
    step: 'Aaj apne weights likho, taaki agle hafte beat kar sako.',
  },
  'gym-rest': {
    q: 'Sets ke beech kitna rest kare?',
    answer: [
      'Squats aur rows jaise bade moves ke baad 2 se 3 minute.',
      'Curls jaise chhote moves ke baad 1 se 2 minute.',
      'Lamba rest zyada reps deta hai. Isse muscle badhti hai.',
      'Chhota rest zyada fat nahi jalata.',
    ],
    step: 'Timer lagao aur bade sets ke baad 2 minute ruko.',
  },
  'gym-warmup': {
    q: 'Kya workout se pehle warm up zaroori hai?',
    answer: [
      'Haan, chhota warm up achha hai. Body ready hoti hai.',
      '5 minute halka chalo ya cycle karo. Phir pehli exercise ke halke sets.',
      'Lifting se pehle lambi stretching zaroori nahi.',
    ],
    step: 'Pehli exercise se pehle 2 bahut halke sets karo.',
  },
  'gym-split': {
    q: 'Full body kare ya ek din ek muscle?',
    answer: [
      'Dono kaam karte hain. Hafte ke total tough sets zyada matter karte hain.',
      'Har muscle hafte me do baar train karna thoda behtar hai.',
      'Hafte me 3 din? Har baar full body achha hai.',
      '4 se 6 din? Upper lower ya push pull legs.',
      'Wo plan chuno jo mahino tak kar sako.',
    ],
    step: 'Is hafte sach me kitne din train kar sakte ho, gino.',
  },
  'gym-abs': {
    q: 'Six pack abs kaise banaye?',
    answer: [
      'Abs sabke hote hain. Dikhne ke liye body fat kam hona chahiye.',
      'Crunches muscle banate hain, pet ki charbi nahi jalate.',
      'Diet se dheere fat kam karna main step hai. Mahine lagte hain.',
      'Hafte me 2 se 3 baar plank aur leg raises karo.',
      'Health ke liye six pack zaroori nahi.',
    ],
    step: 'Is hafte do workouts me plank ke 3 sets add karo.',
  },
  'gym-knees': {
    q: 'Kya squats ghutno ke liye bure hai?',
    answer: [
      'Nahi. Sahi form se squats ghutne mazboot karte hain.',
      'Ghutne panjon se aage jaana normal aur safe hai.',
      'Body weight se shuru karo. Jitna theek lage, utna neeche.',
      'Tez dard ho toh ruko. Training ke baad halka dard normal hai.',
      'Dard rahe ya sujan ho? Doctor ya physio ko dikhao.',
    ],
    step: 'Aaj kursi tak 2 dheere sets squats karo.',
  },
  'myth-metabolism': {
    q: 'Kya meri body dheere burn karti hai?',
    answer: [
      'Body shayad hi kabhi kharab hoti hai. Badi body zyada burn karti hai.',
      '20 se 60 saal tak burn lagbhag same rehta hai.',
      'Diet se burn thoda ghatta hai. Muscle aur chalna isse upar rakhte hain.',
      'Thyroid se dheere ho sakta hai. Blood test se check karo.',
    ],
    step: 'Aaj ek meal ke baad 10 minute chalo.',
  },
  'myth-cheat-meal': {
    q: 'Kya cheat meal theek hai?',
    answer: [
      'Ek plan kiya treat meal theek hai. Ise cheating kehne se guilt aata hai.',
      'Poora cheat day hafte ki mehnat kharab kar sakta hai.',
      'Agle din vajan badhega. Wo zyada tar paani aur namak hai.',
      'Enjoy karo, aur agli meal se normal.',
    ],
    step: 'Is hafte ek treat meal plan karo aur dheere enjoy karo.',
  },
  'loss-fasting': {
    q: 'Kya intermittent fasting kaam karti hai?',
    answer: [
      'Kar sakti hai, agar isse total kam khate ho.',
      'Studies me ye baaki diets jaisi hi hai. Magic nahi.',
      'Kuch logon ko kam meals pasand hain. Kuch ko baad me zyada bhookh lagti hai.',
      'Khane ke time me protein poora lo.',
      'Pregnant, 18 se kam, sugar ya eating disorder? Pehle doctor se poocho.',
    ],
    step: 'Try karo toh raat me 12 ghante ke gap se shuru karo.',
  },
  'gain-skinny-fat': {
    q: 'Patla hu par pet nikla hai, kya karu?',
    answer: [
      'Ye bahut common hai. Vajan kam nahi, muscle zyada chahiye.',
      'Hafte me 3 din weights. Squats, push ups, rows aur press.',
      'Normal jitna khao. Protein har kg par 1.6 g.',
      'Mahino me fat ghatega, muscle badhegi. Scale shayad na hile.',
      'Har mahine photo lo aur kamar naapo.',
    ],
    step: 'Aaj kamar naap lo, taaki baad me farak dikhe.',
  },
  'sleep-cant-sleep': {
    q: 'Neend nahi aati, kya karu?',
    answer: [
      'Roz ek hi time par so aur utho, weekend par bhi.',
      'Sone se 30 se 60 minute pehle screen band. Kamra andhera aur thanda.',
      '2 baje ke baad chai coffee nahi. Raat ko bhaari khana nahi.',
      'Subah dhoop lo. Isse body ki ghadi set hoti hai.',
      '3 hafte se zyada neend kharab? Doctor se baat karo.',
    ],
    step: 'Aaj raat sone se 30 minute pehle phone rakh do.',
  },
}

// Hinglish versions of batch 4 cards (spec T-247).

import type { AskHinglish } from '../../types'

export const HI_BATCH4: Record<string, AskHinglish> = {
  'loss-speed': {
    q: 'Vajan kitni jaldi kam karna chahiye?',
    answer: [
      'Hafte me aadha se ek kg achhi speed hai.',
      'Isse tez ghatane me muscle jaati hai. Wapas bhi aa jaata hai.',
      'Pehle hafte zyada ghatta hai. Wo zyada tar paani hai.',
      'Dheere aur lagataar ghatana zindagi bhar chalta hai.',
    ],
    step: '4 din nahi, 4 hafte ka goal rakho.',
  },
  'loss-count-calories': {
    q: 'Kya vajan kam karne ke liye calories ginna zaroori hai?',
    answer: [
      'Zaroori nahi, par help karta hai. Log karne wale zyada ghatate hain.',
      'Hum aksar kam guess karte hain. Tel, snacks aur drinks bhool jaate hai.',
      'Kuch hafte log karo, amount samajh aa jaayega. Phir relax.',
      'Bina gine: aadhi plate sabzi, chauthai protein.',
    ],
    step: 'Sirf ek din jo bhi khao, sab log karo.',
  },
  'loss-loose-skin': {
    q: 'Kya vajan kam karne ke baad skin latak jaayegi?',
    answer: [
      'Bahut zyada vajan kam karne par thodi skin latak sakti hai.',
      'Thoda vajan kam karne par aksar nahi hota.',
      'Dheere ghatane se skin ko time milta hai.',
      'Weights uthao. Muscle khaali jagah bharti hai.',
    ],
    step: 'Hafte me do strength workouts add karo.',
  },
  'cardio-hiit': {
    q: 'Kya HIIT normal cardio se behtar hai?',
    answer: [
      'HIIT me thodi der tez kaam, phir aaram.',
      'Time bachta hai. Fat loss me normal cardio jaisa hi hai.',
      'Body par bhaari hai. Hafte me do baar kaafi hai.',
      'Naye ho? Pehle tez walk se shuru karo.',
    ],
    step: '5 round karo: 30 second tez walk, 90 second dheere.',
  },
  'cardio-skipping-cycling': {
    q: 'Kya rassi kudna ya cycling achhi exercise hai?',
    answer: [
      'Haan. Rassi, cycling aur swimming sab achha cardio hai.',
      'Jo pasand ho, wo chuno. Tab zyada baar karoge.',
      'Rassi shuru me ghutno par bhaari hai. Ek minute se shuru karo.',
      'Cycling aur swimming joints par halke hain.',
    ],
    step: 'Aaj 5 minute apna pasandida cardio karo.',
  },
  'home-bands': {
    q: 'Kya bands ya bina weight muscle ban sakti hai?',
    answer: [
      'Haan. Muscle mehnat se badhti hai, weight kahan se aaya ye matter nahi.',
      'Bands aur body weight tab kaam karte hain jab sets tough hon.',
      'Dheere tough karo. Rep badhao ya tight band lo.',
      'Dumbbells ya bands saste hain aur bahut kaam aate hain.',
    ],
    step: 'Push ups, squats aur band rows, har ek ke 3 sets.',
  },
  'yoga-surya': {
    q: 'Kya surya namaskar achhi exercise hai?',
    answer: [
      'Haan. Kayi muscles chalti hain aur dil tez hota hai.',
      'Tez karo toh kayi round halka cardio ban jaate hain.',
      '3 se 5 dheere round se shuru karo. Hafton me badhao.',
      'Kamar ya kalai me dard ho toh dheere karo.',
    ],
    step: 'Kal subah 5 dheere round surya namaskar karo.',
  },
  'yoga-flexibility': {
    q: 'Body flexible kaise kare?',
    answer: [
      'Zyada tar din stretch karo. Har stretch 30 second, 2 se 3 baar.',
      'Workout ya walk ke baad stretch karo, jab muscle garam ho.',
      'Poori range me weights uthana bhi flexibility badhata hai.',
      'Halka khinchav tak jao, dard tak nahi.',
    ],
    step: 'Aaj raat 30 second pair chhoone wala stretch hold karo.',
  },
  'women-menopause': {
    q: 'Menopause me fit kaise rahe?',
    answer: [
      'Is time fat aksar pet par jaata hai. Ye common hai.',
      'Strength training sabse zaroori hai. Haddi aur muscle bachti hai.',
      'Har meal me protein lo. Calcium aur vitamin D bhi.',
      'Neend mushkil ho sakti hai. Thanda kamra aur fix time help karte hain.',
      'Doctor se symptoms ke baare me baat karo.',
    ],
    step: 'Hafte me do strength workouts add karo.',
  },
  'women-after-baby': {
    q: 'Delivery ke baad exercise kab shuru kare?',
    answer: [
      'Normal delivery ke baad halki walk jaldi shuru ho sakti hai.',
      'Tough workout se pehle doctor ki haan lo. Aksar 6 hafte baad.',
      'C-section ke baad zyada time lagta hai.',
      'Doodh pilate ho toh extra khana chahiye. Strict diet mat karo.',
      'Leak ya neeche bhaaripan lage? Doctor ya physio ko dikhao.',
    ],
  },
  'cond-cholesterol': {
    q: 'Cholesterol kaise kam kare?',
    answer: [
      'Fibre zyada khao. Oats, dal, rajma, fal aur sabzi help karte hain.',
      'Tala khana, vanaspati, makhan aur ghee kam karo.',
      'Sarson ya moongfali ka tel thoda use karo.',
      'Exercise aur vajan kam karna bhi help karta hai.',
      'Doctor ki dawai lete raho. Sirf khana kaafi na ho.',
    ],
    step: 'Aaj ek katori oats ya dal lo.',
  },
  'cond-fatty-liver': {
    q: 'Fatty liver me kya kare?',
    answer: [
      'Thoda vajan kam karna sabse zyada help karta hai. 5 se 10% bhi bada farak.',
      'Cheeni, meethe drinks, maida aur daaru kam karo.',
      'Exercise bina zyada vajan ghataye bhi help karti hai.',
      'Doctor se follow up karte raho.',
    ],
    step: 'Aaj ek meetha drink paani se badlo.',
  },
  'cond-back-pain': {
    q: 'Kamar dard me exercise kar sakte hai?',
    answer: [
      'Zyada tar kamar dard me halka chalna aaram se behtar hai.',
      'Walk, bird dog aur bridge se shuru karo.',
      'Jo move dard badhaye, wo halka karo.',
      'Kam baitho. Har 30 se 60 minute utho aur chalo.',
      'Pair me dard jaaye, sunn ho ya kamzori? Jaldi doctor ko dikhao.',
    ],
    step: 'Aaj har ghante 2 minute utho aur chalo.',
  },
  'cond-gut': {
    q: 'Gas, acidity ya kabz kaise theek kare?',
    answer: [
      'Fibre zyada khao. Fal, sabzi, dal aur saabut anaaj.',
      'Din bhar paani poora piyo.',
      'Khane ke baad walk karo. Khana aage badhta hai.',
      'Acidity me chhote meal lo. Sone se 2 ghante pehle khana band.',
      'Dard, khoon ya bina wajah vajan ghate? Doctor ko dikhao.',
    ],
    step: 'Dinner ke baad ek glass paani aur 10 minute walk.',
  },
  'supp-multivitamin': {
    q: 'Kya multivitamin lena chahiye?',
    answer: [
      'Mixed khana khane walon ko zyada tar zaroorat nahi.',
      'Vegetarian aur vegan logon ko aksar B12 chahiye. Blood test se check karo.',
      'Bahut Indians me vitamin D aur iron kam hota hai. Pehle test karo.',
      'Fish nahi khate? Omega 3 help kar sakta hai. Akhrot aur alsi me bhi hai.',
    ],
    step: 'Doctor se B12 aur vitamin D test maango.',
  },
  'supp-bcaa-bars': {
    q: 'Kya BCAA ya protein bar chahiye?',
    answer: [
      'Protein poora ho toh BCAA zaroori nahi.',
      'Protein bar easy hain, par kayi me cheeni zyada hai.',
      'Mass gainer zyada tar cheeni hai. Doodh, kela aur peanut butter jaisa hi kaam.',
      'Pre-workout zyada tar caffeine hai. Ek coffee bhi wahi karti hai.',
    ],
    step: 'Wo paisa ande, paneer ya dal par lagao.',
  },
  'drink-coconut-soda': {
    q: 'Kya nariyal pani, cold drink ya diet coke theek hai?',
    answer: [
      'Nariyal pani theek hai. Thodi cheeni aur achhe namak hain.',
      'Cold drink me cheeni bahut hai. Calories aati hain, pet nahi bharta.',
      'Diet soda me cheeni nahi. Normal se behtar, par paani best hai.',
      'Energy drinks me caffeine zyada hai. Khaas kar teens skip karo.',
    ],
    step: 'Is hafte ek cold drink paani ya chaas se badlo.',
  },
  'myth-women-bulky': {
    q: 'Kya weights se ladkiyan bulky ho jaati hai?',
    answer: [
      'Nahi. Auraton me badi muscle banane wala hormone bahut kam hai.',
      'Weights se body tight aur mazboot hoti hai.',
      'Haddi bhi mazboot hoti hai. Umar ke saath ye zaroori hai.',
      'Badi muscle ke liye saalon ki mehnat aur bahut khana chahiye.',
    ],
    step: 'Is hafte squats aur rows ke 3 sets try karo.',
  },
  'myth-toning': {
    q: 'Haath ya jaangh ki charbi kaise kam kare?',
    answer: [
      'Toning matlab kam fat aur thodi zyada muscle.',
      'Ek jagah se fat nahi jala sakte. Body khud chunti hai.',
      'Hafte me 2 se 3 baar poori body train karo. Thoda kam khao.',
      'Mahino me fat ghatega, haath aur jaangh tight honge.',
    ],
    step: 'Workout me push ups aur lunges ke 3 sets add karo.',
  },
  'protein-kidney': {
    q: 'Kya zyada protein se kidney kharab hoti hai?',
    answer: [
      'Healthy kidney ke liye zyada protein safe hai, studies kehti hain.',
      'Roz har kg par 1.6 se 2 g kaafi hai.',
      'Zyada protein lo toh paani bhi poora piyo.',
      'Kidney ki bimari hai? Doctor kam protein batayega.',
    ],
  },
  'protein-timing': {
    q: 'Workout ke baad kya khaye, protein kab le?',
    answer: [
      'Din ka total sabse zyada matter karta hai. Time thoda hi.',
      'Protein 3 se 4 meals me baanto. Har meal 20 se 40 g.',
      'Training se kuch ghante pehle ya baad meal theek hai.',
      'Khaali pet subah train karte ho? Baad me jaldi protein lo.',
    ],
    step: 'Kal nashte me ek protein wala khana add karo.',
  },
  'habits-consistency': {
    q: 'Fitness me regular kaise rahe?',
    answer: [
      'Aadat ko kisi roz ke kaam se jodo. Jaise dinner ke baad walk.',
      'Shuru karna easy banao. Raat ko joote nikal ke rakho.',
      'Ek din miss theek hai. Do din lagataar miss mat karo.',
      'Aadat ko apne aap hone me 2 mahine lagte hain.',
      'Track karo. Apni jeet dekh ke aage badhte ho.',
    ],
    step: 'Is hafte workout ka ek time aur jagah fix karo.',
  },
  'sleep-nap': {
    q: 'Kya dopahar ko sona accha hai?',
    answer: [
      '10 se 30 minute ki chhoti neend energy deti hai.',
      'Lambi neend se susti aati hai. Raat ki neend bhi bigadti hai.',
      'Ho sake toh 3 baje se pehle so.',
      'Din bhar thakaan rehti hai? Raat ki neend check karo, ya doctor ko dikhao.',
    ],
    step: 'Agar so rahe ho, toh 20 minute ka alarm lagao.',
  },
}

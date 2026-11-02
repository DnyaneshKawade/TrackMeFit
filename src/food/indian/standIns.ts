// Close USDA foods used until real label values arrive (T-031a, T-031b).
// DK chose this for paneer on 2 Nov 2026, then asked to combine similar
// work. Dishes using one are shown as a close guess, never "Checked". A label
// value for the ingredient replaces its stand-in at once.

export interface StandIn {
  /** The exact USDA SR Legacy description. */
  usda: string
  /** The everyday name shown in "Jaggery numbers come from a similar food". */
  word: string
  /** For a food made by cooking the water off: how many times stronger it
   * is than the USDA food. Khoya is about 4.4 times buffalo milk. */
  times?: number
}

const millet: StandIn = { usda: 'Millet, raw', word: 'millet' }

export const STAND_INS: Record<string, StandIn> = {
  // Fresh cheese, like paneer; the meal plan uses the same one.
  'tmf:ing:paneer': { usda: 'Cheese, fresh, queso fresco', word: 'paneer' },
  // Both are unrefined cane sugar, about 380 calories per 100 g.
  'tmf:ing:jaggery': { usda: 'Sugars, brown', word: 'jaggery' },
  // Poha is pressed white rice.
  'tmf:ing:poha': { usda: 'Rice, white, long-grain, regular, raw, unenriched', word: 'poha' },
  'tmf:ing:ragi-flour': { usda: 'Millet flour', word: 'ragi' },
  'tmf:ing:north-samak-rice': millet,
  'tmf:ing:south-foxtail-millet': millet,
  'tmf:ing:south-little-millet': millet,
  'tmf:ing:south-pearl-millet': millet,
  'tmf:ing:south2-kodo-millet': millet,
  // Another dry Indian bean with about the same protein.
  'tmf:ing:horse-gram': { usda: 'Mothbeans, mature seeds, raw', word: 'horse gram' },
  // Roasted chana and its flour; the meal plan uses the same one for sattu.
  'tmf:ing:south-roasted-gram': { usda: 'Chickpeas (garbanzo beans, bengal gram), mature seeds, raw', word: 'roasted gram' },
  'tmf:ing:sattu': { usda: 'Chickpeas (garbanzo beans, bengal gram), mature seeds, raw', word: 'sattu' },
  // Soya chunks are defatted soy flour, pressed.
  'tmf:ing:soya-chunks': { usda: 'Soy flour, defatted', word: 'soya chunks' },
  'tmf:ing:vermicelli': { usda: 'Pasta, dry, enriched', word: 'vermicelli' },
  'tmf:ing:snacks-whey-protein': { usda: 'Beverages, Whey protein powder isolate', word: 'whey' },
  // Khoya is buffalo milk cooked down: 1 kg of milk makes about 225 g, so
  // 4.4 times the milk. That gives about 427 calories, close to Indian tables.
  'tmf:ing:khoya': { usda: 'Milk, indian buffalo, fluid', word: 'khoya', times: 4.4 },
  'tmf:ing:south-matta-rice': { usda: 'Rice, brown, medium-grain, raw (Includes foods for USDA\'s Food Distribution Program)', word: 'matta rice' },
}

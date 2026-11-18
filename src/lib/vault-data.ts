export type Ritual = {
  id: string;
  title: string;
  category: string;
  moon: string;
  minutes: number;
  materials: string[];
  steps: string[];
  words: string;
};

export const RITUALS: Ritual[] = [
  { id: "salt-ring", title: "The Salt Ring of Protection", category: "Protection", moon: "Waning", minutes: 10,
    materials: ["A bowl of coarse salt", "One white candle", "A small mirror"],
    steps: ["Cleanse your hands with water and sit facing north.", "Pour a circle of salt around the candle.", "Light the candle and hold the mirror toward the door.", "Breathe slowly and picture a silver wall around your home.", "Let the candle burn 10 minutes, then snuff it (never blow)."],
    words: "Salt to bind and light to see, no harm shall pass the door to me." },
  { id: "bay-leaf-money", title: "Bay Leaf Money Draw", category: "Money", moon: "Waxing", minutes: 7,
    materials: ["3 dried bay leaves", "A pen", "A green or gold candle", "Your wallet"],
    steps: ["On each leaf write one amount or goal.", "Light the candle and pass each leaf over the flame (do not burn).", "Fold the leaves together and hold them to your heart.", "Visualise the money already in your hands for 3 minutes.", "Keep the leaves in your wallet until the full moon."],
    words: "Leaf of laurel, gold of sun, what I call to me is done." },
  { id: "rose-honey", title: "Rose & Honey Sweetening Jar", category: "Love", moon: "Waxing", minutes: 12,
    materials: ["A small jar with lid", "Honey", "Dried rose petals", "Pink candle", "Paper and pen"],
    steps: ["Write your name and the quality of love you wish for.", "Fold the paper toward you three times and place it in the jar.", "Add rose petals, then cover with honey.", "Close the jar and set the pink candle on top.", "Light it and speak the words; let it burn down safely."],
    words: "As honey is sweet and roses are kind, the love meant for me is drawn to find." },
  { id: "cord-cut", title: "Cord Cutting Release", category: "Release", moon: "Waning", minutes: 15,
    materials: ["Two small candles", "A piece of string", "Scissors", "A fireproof dish"],
    steps: ["Tie each end of the string to the base of a candle.", "One candle is you, the other is the bond to release.", "Light both and speak what you are letting go of.", "When ready, cut the string in the middle.", "Burn the string pieces in the dish and bury the ashes."],
    words: "I free you, I free me, what was bound now goes free." },
  { id: "home-cleanse", title: "Rosemary Home Cleanse", category: "Home", moon: "New", minutes: 10,
    materials: ["A rosemary bundle", "A bowl of water with salt", "An open window"],
    steps: ["Open one window in the home.", "Light the rosemary and let it smoke gently.", "Walk clockwise through every room, corners first.", "Sprinkle salt water at the main door.", "Close the window and say the words to seal the home."],
    words: "Smoke and salt, clear this space, only blessings in this place." },
  { id: "road-opener", title: "Road Opener Key", category: "Luck", moon: "New", minutes: 8,
    materials: ["An old key", "An orange candle", "Cinnamon"],
    steps: ["Sprinkle a line of cinnamon in front of the candle.", "Light the candle and hold the key in your dominant hand.", "Name the door you want opened in your life.", "Turn the key three times in the air.", "Carry the key with you for 7 days."],
    words: "Key of brass and fire bright, open my road, bring me light." },
  { id: "full-moon-water", title: "Full Moon Water Charge", category: "Manifesting", moon: "Full", minutes: 5,
    materials: ["A glass jar of water", "A piece of paper"],
    steps: ["Write your intention and tape it to the jar.", "Place the jar where moonlight can reach it.", "Hold your hands over it and breathe your wish into the water.", "Leave it overnight.", "Drink a sip each morning for 3 days."],
    words: "Mother moon, full and bright, charge this water with your light." },
  { id: "visibility", title: "Sunrise Visibility Charm", category: "Work", moon: "Waxing", minutes: 6,
    materials: ["A yellow candle", "A coin", "Your CV or business card"],
    steps: ["At sunrise, place the coin on your document.", "Light the candle beside it.", "Speak aloud the opportunity you want.", "Visualise people noticing and choosing you.", "Keep the coin in your work bag."],
    words: "Seen and heard, chosen first, my gifts shine bright, my doors burst." },
];

export const LIBRARY = [
  { file: "create-your-reality.pdf", title: "Realifestation – Create Your Reality", tag: "Main book", tier: 1 },
  { file: "angel-numbers.pdf", title: "Angel Numbers: What They're Trying to Tell You", tag: "Bonus", tier: 1 },
  { file: "signs-omens.pdf", title: "Signs & Omens: Guide to The Universe Signals", tag: "Bonus", tier: 1 },
  { file: "hidden-chapter.pdf", title: "Hidden Chapter: 50 Rituals Hidden From The Public", tag: "Bonus", tier: 1 },
  { file: "moon-manifesting.pdf", title: "Moon Manifesting – 12-Month Lunar Journal", tag: "Manifester's Set", tier: 2 },
  { file: "manifest-2027.pdf", title: "Manifest: FULL 2027 Manifesting Workbook", tag: "Manifester's Set bonus", tier: 2 },
  { file: "spell-book.pdf", title: "The Spell Book for New Witches", tag: "Ancestral Library", tier: 3 },
  { file: "almanac.pdf", title: "The Almanac: 100 Workings for the Whole Year", tag: "Ancestral Library bonus", tier: 3 },
];

const SYNODIC = 29.530588853;
const KNOWN_NEW = Date.UTC(2000, 0, 6, 18, 14);

export function moonInfo(date: Date) {
  const age = ((((date.getTime() - KNOWN_NEW) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const illum = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  let name: string, emoji: string, group: string, advice: string;
  if (age < 1.85) { name = "New Moon"; emoji = "🌑"; group = "New"; advice = "Plant seeds: set intentions, cleanse your home, open new roads."; }
  else if (age < 7.38) { name = "Waxing Crescent"; emoji = "🌒"; group = "Waxing"; advice = "Draw things in: money, love and opportunities grow now."; }
  else if (age < 9.23) { name = "First Quarter"; emoji = "🌓"; group = "Waxing"; advice = "Take action: push your goals and work spells forward."; }
  else if (age < 14.77) { name = "Waxing Gibbous"; emoji = "🌔"; group = "Waxing"; advice = "Refine and amplify: strengthen spells already cast."; }
  else if (age < 16.61) { name = "Full Moon"; emoji = "🌕"; group = "Full"; advice = "Peak power: charge water, crystals and any manifesting work."; }
  else if (age < 22.15) { name = "Waning Gibbous"; emoji = "🌖"; group = "Waning"; advice = "Give thanks and release what no longer serves you."; }
  else if (age < 23.99) { name = "Last Quarter"; emoji = "🌗"; group = "Waning"; advice = "Cut cords, break bad habits, banish negativity."; }
  else if (age < 27.68) { name = "Waning Crescent"; emoji = "🌘"; group = "Waning"; advice = "Protect and rest: warding and quiet reflection."; }
  else { name = "New Moon"; emoji = "🌑"; group = "New"; advice = "Plant seeds: set intentions, cleanse your home, open new roads."; }
  return { age, illum, name, emoji, group, advice };
}

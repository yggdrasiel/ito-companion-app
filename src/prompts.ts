export type PromptCategory =
  | "Everyday"
  | "Food & Drink"
  | "Pop Culture"
  | "Silly & Weird"
  | "Life & Opinions"
  | "Actions & Sounds";

export interface ItoPrompt {
  id: string;
  text: string;
  category: PromptCategory;
  lowLabel?: string;
  highLabel?: string;
}

export const PROMPT_CATEGORIES: PromptCategory[] = [
  "Everyday",
  "Food & Drink",
  "Pop Culture",
  "Silly & Weird",
  "Life & Opinions",
  "Actions & Sounds",
];

export const ITO_PROMPTS: ItoPrompt[] = [
  // Everyday
  { id: "ev-1", text: "Size of an animal", category: "Everyday", lowLabel: "Tiny", highLabel: "Massive" },
  { id: "ev-2", text: "How bad it feels to lose something", category: "Everyday", lowLabel: "Glad it's gone", highLabel: "Devastating" },
  { id: "ev-3", text: "Usefulness on a deserted island", category: "Everyday", lowLabel: "Completely useless", highLabel: "Saves your life" },
  { id: "ev-4", text: "How annoying something is", category: "Everyday", lowLabel: "Not annoying at all", highLabel: "Infuriating" },
  { id: "ev-5", text: "Weight of something in a house", category: "Everyday", lowLabel: "Featherlight", highLabel: "Impossible to lift" },
  { id: "ev-6", text: "Speed of a mode of transportation", category: "Everyday", lowLabel: "Barely moving", highLabel: "Fastest on Earth" },
  { id: "ev-7", text: "How nice the weather is", category: "Everyday", lowLabel: "Miserable", highLabel: "Perfect day" },
  { id: "ev-8", text: "How much you enjoy doing a chore", category: "Everyday", lowLabel: "Pure torture", highLabel: "Actually love it" },
  { id: "ev-9", text: "How good a place is to fall asleep", category: "Everyday", lowLabel: "Impossible to sleep", highLabel: "Out in seconds" },
  { id: "ev-10", text: "How good a birthday gift is", category: "Everyday", lowLabel: "Terrible gift", highLabel: "Dream gift" },
  { id: "ev-11", text: "How soft something is", category: "Everyday", lowLabel: "Rock hard", highLabel: "Softest thing ever" },
  { id: "ev-12", text: "How good something smells", category: "Everyday", lowLabel: "Disgusting", highLabel: "Smells amazing" },
  { id: "ev-13", text: "How often you open an app on your phone", category: "Everyday", lowLabel: "Never open it", highLabel: "Every 5 minutes" },
  { id: "ev-14", text: "How comfortable an item of clothing is", category: "Everyday", lowLabel: "Unbearable", highLabel: "Peak cozy" },
  { id: "ev-15", text: "How loud an everyday sound is", category: "Everyday", lowLabel: "Silent", highLabel: "Eardrum shattering" },

  // Food & Drink
  { id: "fd-1", text: "How good a pizza topping is", category: "Food & Drink", lowLabel: "Ruins the pizza", highLabel: "Best topping ever" },
  { id: "fd-2", text: "How good an ice cream flavor is", category: "Food & Drink", lowLabel: "Disgusting", highLabel: "Best flavor ever" },
  { id: "fd-3", text: "How good a road trip snack is", category: "Food & Drink", lowLabel: "Terrible choice", highLabel: "Must-have" },
  { id: "fd-4", text: "How messy a food is to eat", category: "Food & Drink", lowLabel: "Zero mess", highLabel: "Need a shower" },
  { id: "fd-5", text: "How good a breakfast food is", category: "Food & Drink", lowLabel: "Gross", highLabel: "Best breakfast ever" },
  { id: "fd-6", text: "How refreshing a drink is when you're super thirsty", category: "Food & Drink", lowLabel: "Makes it worse", highLabel: "Life-saving" },
  { id: "fd-7", text: "How good a fast food chain is", category: "Food & Drink", lowLabel: "Never go there", highLabel: "S-Tier" },
  { id: "fd-8", text: "How good a dessert is", category: "Food & Drink", lowLabel: "Gross", highLabel: "Best dessert ever" },
  { id: "fd-9", text: "How annoying a fruit is to eat or prepare", category: "Food & Drink", lowLabel: "Zero effort", highLabel: "Requires surgery" },
  { id: "fd-10", text: "How long you could eat a food every day", category: "Food & Drink", lowLabel: "Won't take 1 bite", highLabel: "Eat it forever" },
  { id: "fd-11", text: "How excited you are to get a Halloween candy", category: "Food & Drink", lowLabel: "Throw it away", highLabel: "Guard with your life" },
  { id: "fd-12", text: "How spicy a food or sauce is", category: "Food & Drink", lowLabel: "Not spicy at all", highLabel: "Call an ambulance" },
  { id: "fd-13", text: "How good a condiment or sauce is", category: "Food & Drink", lowLabel: "Ruins everything", highLabel: "Put it on everything" },

  // Pop Culture
  { id: "pc-1", text: "How good a superpower would be to have", category: "Pop Culture", lowLabel: "Completely useless", highLabel: "God-tier" },
  { id: "pc-2", text: "How strong a fictional character is in a fight", category: "Pop Culture", lowLabel: "Knocked out instantly", highLabel: "Unbeatable" },
  { id: "pc-3", text: "How scary a movie villain is", category: "Pop Culture", lowLabel: "Not scary at all", highLabel: "Nightmare fuel" },
  { id: "pc-4", text: "How iconic a video game is", category: "Pop Culture", lowLabel: "Nobody knows it", highLabel: "All-time classic" },
  { id: "pc-5", text: "How much you'd want to live in a fictional world", category: "Pop Culture", lowLabel: "Absolute nightmare", highLabel: "Move there today" },
  { id: "pc-6", text: "How likely a board game is to ruin friendships", category: "Pop Culture", lowLabel: "Totally peaceful", highLabel: "Table flip" },
  { id: "pc-7", text: "How good a cartoon character would be as a roommate", category: "Pop Culture", lowLabel: "Evict today", highLabel: "Bestie for life" },
  { id: "pc-8", text: "How hype a song is at karaoke", category: "Pop Culture", lowLabel: "Kills the vibe", highLabel: "Whole room screaming" },
  { id: "pc-9", text: "How fun a historical figure would be at dinner", category: "Pop Culture", lowLabel: "Walk out immediately", highLabel: "Best dinner ever" },
  { id: "pc-10", text: "How good a holiday is", category: "Pop Culture", lowLabel: "Worst holiday", highLabel: "Best day of the year" },
  { id: "pc-11", text: "How sad a movie is", category: "Pop Culture", lowLabel: "Zero tears", highLabel: "Ugly sobbing" },
  { id: "pc-12", text: "How much you'd trust a celebrity to babysit your pet", category: "Pop Culture", lowLabel: "Never in a million years", highLabel: "100% trust" },

  // Silly & Weird
  { id: "sw-1", text: "How hard an animal would be to beat in a fair fight", category: "Silly & Weird", lowLabel: "Easy win", highLabel: "Zero chance" },
  { id: "sw-2", text: "How believable an excuse for being late is", category: "Silly & Weird", lowLabel: "Nobody buys it", highLabel: "100% believable" },
  { id: "sw-3", text: "How good something is to say on a first date", category: "Silly & Weird", lowLabel: "Instant walkout", highLabel: "Instant soulmate" },
  { id: "sw-4", text: "How weird it is to find something in your pocket", category: "Silly & Weird", lowLabel: "Completely normal", highLabel: "Call the police" },
  { id: "sw-5", text: "How good an animal would be as a house-trained pet", category: "Silly & Weird", lowLabel: "Terrible pet", highLabel: "Dream pet" },
  { id: "sw-6", text: "How useful an item is in a zombie apocalypse", category: "Silly & Weird", lowLabel: "Completely useless", highLabel: "Ultimate survival gear" },
  { id: "sw-7", text: "How good a name is for a pet goldfish", category: "Silly & Weird", lowLabel: "Terrible name", highLabel: "Comedy gold" },
  { id: "sw-8", text: "How terrifying something would be if it were 10x bigger", category: "Silly & Weird", lowLabel: "Not scary at all", highLabel: "Apocalyptic" },
  { id: "sw-9", text: "How extravagant a purchase is after winning $100M", category: "Silly & Weird", lowLabel: "Boring & practical", highLabel: "Absurdly extravagant" },
  { id: "sw-10", text: "How bad it is if your phone dies somewhere", category: "Silly & Weird", lowLabel: "No big deal", highLabel: "Total panic" },
  { id: "sw-11", text: "How illegal something feels even though it's legal", category: "Silly & Weird", lowLabel: "Totally innocent", highLabel: "Feels like a felony" },
  { id: "sw-12", text: "How effective a disguise is to sneak into a VIP party", category: "Silly & Weird", lowLabel: "Caught immediately", highLabel: "Master of stealth" },
  { id: "sw-13", text: "How impressive a party trick is", category: "Silly & Weird", lowLabel: "Not impressive at all", highLabel: "Mind-blowing" },

  // Life & Opinions
  { id: "lo-1", text: "How important a life skill is", category: "Life & Opinions", lowLabel: "Completely useless", highLabel: "Essential to survive" },
  { id: "lo-2", text: "How stressful a job is", category: "Life & Opinions", lowLabel: "Zero stress", highLabel: "Grey hair in a week" },
  { id: "lo-3", text: "How good a vacation destination is", category: "Life & Opinions", lowLabel: "Worst trip ever", highLabel: "Dream vacation" },
  { id: "lo-4", text: "How useful a school subject is in adult life", category: "Life & Opinions", lowLabel: "Never used it", highLabel: "Use it every day" },
  { id: "lo-5", text: "How much something affects your mood", category: "Life & Opinions", lowLabel: "Ruins your whole day", highLabel: "Pure euphoria" },
  { id: "lo-6", text: "How luxurious something feels", category: "Life & Opinions", lowLabel: "Rock bottom", highLabel: "Pure royalty" },
  { id: "lo-7", text: "How hard a sport is to play", category: "Life & Opinions", lowLabel: "Anyone can do it", highLabel: "Superhuman" },
  { id: "lo-8", text: "How expensive a hobby is", category: "Life & Opinions", lowLabel: "Free", highLabel: "Bankruptcy" },
  { id: "lo-9", text: "How good a trait is in a friend", category: "Life & Opinions", lowLabel: "Total dealbreaker", highLabel: "Absolute must" },
  { id: "lo-10", text: "How good a roommate habit is", category: "Life & Opinions", lowLabel: "Instant eviction", highLabel: "Dream roommate" },
  { id: "lo-11", text: "How impressive something people brag about actually is", category: "Life & Opinions", lowLabel: "Embarrassing", highLabel: "Genuinely impressive" },
  { id: "lo-12", text: "How nervous a life moment makes you", category: "Life & Opinions", lowLabel: "Completely calm", highLabel: "Heart pounding" },

  // Actions & Sounds (great for charades / acting / noises where typed clues are optional!)
  { id: "as-1", text: "Make an animal sound", category: "Actions & Sounds", lowLabel: "Adorable", highLabel: "Terrifying" },
  { id: "as-2", text: "Make a facial expression", category: "Actions & Sounds", lowLabel: "Completely deadpan", highLabel: "Mind-blown" },
  { id: "as-3", text: "Act out how tired you are", category: "Actions & Sounds", lowLabel: "Wide awake", highLabel: "Fast asleep" },
  { id: "as-4", text: "Say \"Hello\"", category: "Actions & Sounds", lowLabel: "Furious", highLabel: "Overjoyed" },
  { id: "as-5", text: "Do a dance move", category: "Actions & Sounds", lowLabel: "Zero rhythm", highLabel: "Main stage pro" },
  { id: "as-6", text: "Make a sound effect", category: "Actions & Sounds", lowLabel: "Whisper quiet", highLabel: "Explosion" },
  { id: "as-7", text: "Strike a superhero pose", category: "Actions & Sounds", lowLabel: "Zero power", highLabel: "Final boss" },
  { id: "as-8", text: "Act out eating something spicy", category: "Actions & Sounds", lowLabel: "Not spicy at all", highLabel: "Breathing fire" },
  { id: "as-9", text: "Give a laugh", category: "Actions & Sounds", lowLabel: "Deadpan / no laugh", highLabel: "Maniacal villain" },
  { id: "as-10", text: "Act out lifting an imaginary box", category: "Actions & Sounds", lowLabel: "Weightless", highLabel: "Impossible to budge" },
  { id: "as-11", text: "Give a thumbs up", category: "Actions & Sounds", lowLabel: "Pure sarcasm", highLabel: "100% hyped" },
  { id: "as-12", text: "Act out tasting something", category: "Actions & Sounds", lowLabel: "Gagging", highLabel: "Chef's kiss" },
];

export function getRandomPrompt(excludeId?: string): ItoPrompt {
  const pool = excludeId
    ? ITO_PROMPTS.filter((p) => p.id !== excludeId)
    : ITO_PROMPTS;
  const list = pool.length > 0 ? pool : ITO_PROMPTS;
  return list[Math.floor(Math.random() * list.length)];
}

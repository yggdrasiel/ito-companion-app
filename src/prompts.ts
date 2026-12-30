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
  { id: "ev-2", text: "Things you'd hate to lose", category: "Everyday", lowLabel: "Meh", highLabel: "Devastating" },
  { id: "ev-3", text: "Items to bring to a deserted island", category: "Everyday", lowLabel: "Useless", highLabel: "Essential" },
  { id: "ev-4", text: "How annoying a minor inconvenience is", category: "Everyday", lowLabel: "Barely noticeable", highLabel: "Infuriating" },
  { id: "ev-5", text: "Things in a house by weight", category: "Everyday", lowLabel: "Featherlight", highLabel: "Back-breaking" },
  { id: "ev-6", text: "Modes of transportation by speed", category: "Everyday", lowLabel: "Snail pace", highLabel: "Blazing fast" },
  { id: "ev-7", text: "Weather conditions by how much you enjoy them", category: "Everyday", lowLabel: "Miserable", highLabel: "Perfect" },
  { id: "ev-8", text: "Chores by how much you dread doing them", category: "Everyday", lowLabel: "Easy", highLabel: "Pure torture" },
  { id: "ev-9", text: "Places to fall asleep", category: "Everyday", lowLabel: "Terrible", highLabel: "Heavenly" },
  { id: "ev-10", text: "Gifts you'd want for your birthday", category: "Everyday", lowLabel: "Regift immediately", highLabel: "Dream gift" },
  { id: "ev-11", text: "Things that are soft", category: "Everyday", lowLabel: "Barely soft", highLabel: "Cloud-level" },
  { id: "ev-12", text: "Things that smell amazing", category: "Everyday", lowLabel: "Faintly nice", highLabel: "Intoxicating" },
  { id: "ev-13", text: "Things that smell terrible", category: "Everyday", lowLabel: "Mildly funky", highLabel: "Biohazard" },
  { id: "ev-14", text: "Things you do right when you wake up", category: "Everyday", lowLabel: "Rarely", highLabel: "Non-negotiable" },
  { id: "ev-15", text: "Apps on your phone by how often you open them", category: "Everyday", lowLabel: "Once a year", highLabel: "Every 5 minutes" },
  { id: "ev-16", text: "Clothing items by comfort", category: "Everyday", lowLabel: "Unbearable", highLabel: "Peak cozy" },

  // Food & Drink
  { id: "fd-1", text: "Pizza toppings", category: "Food & Drink", lowLabel: "Crime against food", highLabel: "Elite" },
  { id: "fd-2", text: "Ice cream flavors", category: "Food & Drink", lowLabel: "Skip it", highLabel: "Double scoop" },
  { id: "fd-3", text: "Snacks for a road trip", category: "Food & Drink", lowLabel: "Terrible choice", highLabel: "Must-have" },
  { id: "fd-4", text: "Foods by how messy they are to eat", category: "Food & Drink", lowLabel: "Spotless", highLabel: "Need a shower" },
  { id: "fd-5", text: "Breakfast foods", category: "Food & Drink", lowLabel: "Sad", highLabel: "Legendary" },
  { id: "fd-6", text: "Drinks when you're super thirsty", category: "Food & Drink", lowLabel: "Makes it worse", highLabel: "Life-saving" },
  { id: "fd-7", text: "Fast food chains", category: "Food & Drink", lowLabel: "Avoid", highLabel: "S-Tier" },
  { id: "fd-8", text: "Desserts", category: "Food & Drink", lowLabel: "Pass", highLabel: "Save room for this" },
  { id: "fd-9", text: "Fruits by how annoying they are to peel or prepare", category: "Food & Drink", lowLabel: "Eat whole", highLabel: "Requires surgery" },
  { id: "fd-10", text: "Foods you could eat every day for a year", category: "Food & Drink", lowLabel: "Quit on Day 2", highLabel: "Bring it on" },
  { id: "fd-11", text: "Candy from trick-or-treating", category: "Food & Drink", lowLabel: "Trade away", highLabel: "Guard with your life" },
  { id: "fd-12", text: "Spiciness of a food or sauce", category: "Food & Drink", lowLabel: "Water", highLabel: "Call an ambulance" },
  { id: "fd-13", text: "Condiments and sauces", category: "Food & Drink", lowLabel: "Keep it away", highLabel: "Put it on everything" },
  { id: "fd-14", text: "Midnight snacks", category: "Food & Drink", lowLabel: "Regret", highLabel: "Pure bliss" },

  // Pop Culture
  { id: "pc-1", text: "Superpowers you'd want to have", category: "Pop Culture", lowLabel: "Pointless", highLabel: "God-tier" },
  { id: "pc-2", text: "Fictional characters in a fistfight", category: "Pop Culture", lowLabel: "Knocked out instantly", highLabel: "Unbeatable" },
  { id: "pc-3", text: "Movie villains by how scary they are", category: "Pop Culture", lowLabel: "Goofy", highLabel: "Nightmare fuel" },
  { id: "pc-4", text: "Video games by how iconic they are", category: "Pop Culture", lowLabel: "Obscure", highLabel: "Hall of Fame" },
  { id: "pc-5", text: "Fictional worlds you'd want to live in", category: "Pop Culture", lowLabel: "Instant death", highLabel: "Pack my bags" },
  { id: "pc-6", text: "Board games by how likely they are to ruin friendships", category: "Pop Culture", lowLabel: "Peaceful", highLabel: "Table flip" },
  { id: "pc-7", text: "Cartoon characters as your roommate", category: "Pop Culture", lowLabel: "Evict today", highLabel: "Bestie for life" },
  { id: "pc-8", text: "Famous songs everyone tries to sing at karaoke", category: "Pop Culture", lowLabel: "Crowd goes quiet", highLabel: "Whole room screaming" },
  { id: "pc-9", text: "Historical figures to invite to dinner", category: "Pop Culture", lowLabel: "Awkward silence", highLabel: "Unforgettable night" },
  { id: "pc-10", text: "Holidays by how much hype they deserve", category: "Pop Culture", lowLabel: "Overrated", highLabel: "Best day of the year" },
  { id: "pc-11", text: "Animated movies by how hard they make you cry", category: "Pop Culture", lowLabel: "Dry eyes", highLabel: "Ugly sobbing" },
  { id: "pc-12", text: "Celebrities you'd trust to babysit your pet", category: "Pop Culture", lowLabel: "Never", highLabel: "100% safe" },

  // Silly & Weird
  { id: "sw-1", text: "Animals you think you could beat in a fair fight", category: "Silly & Weird", lowLabel: "Easy win", highLabel: "I'm toast" },
  { id: "sw-2", text: "Excuses for being late to work or class", category: "Silly & Weird", lowLabel: "Totally believable", highLabel: "Completely unhinged" },
  { id: "sw-3", text: "Things you definitely shouldn't say on a first date", category: "Silly & Weird", lowLabel: "A little weird", highLabel: "Run for the exit" },
  { id: "sw-4", text: "Weird things to find in your pocket", category: "Silly & Weird", lowLabel: "Normal", highLabel: "Call the police" },
  { id: "sw-5", text: "Animals as a pet if they were house-trained", category: "Silly & Weird", lowLabel: "Still no", highLabel: "Dream companion" },
  { id: "sw-6", text: "Weapons in a zombie apocalypse", category: "Silly & Weird", lowLabel: "Useless", highLabel: "Ultimate survivor" },
  { id: "sw-7", text: "Names for a pet goldfish", category: "Silly & Weird", lowLabel: "Boring", highLabel: "Comedy gold" },
  { id: "sw-8", text: "Things that would be terrifying if they were 10x bigger", category: "Silly & Weird", lowLabel: "Still cute", highLabel: "Apocalyptic" },
  { id: "sw-9", text: "Things you'd buy first if you won $100 million", category: "Silly & Weird", lowLabel: "Practical", highLabel: "Ridiculously extravagant" },
  { id: "sw-10", text: "Places you do NOT want your phone to die", category: "Silly & Weird", lowLabel: "No big deal", highLabel: "Total panic" },
  { id: "sw-11", text: "Things that feel illegal even though they aren't", category: "Silly & Weird", lowLabel: "Normal", highLabel: "Feels like a heist" },
  { id: "sw-12", text: "Disguises to sneak into a VIP party", category: "Silly & Weird", lowLabel: "Caught immediately", highLabel: "Master of stealth" },
  { id: "sw-13", text: "Things to yell while jumping out of a plane", category: "Silly & Weird", lowLabel: "Uninspired", highLabel: "Legendary" },
  { id: "sw-14", text: "Useless skills that are still impressive at parties", category: "Silly & Weird", lowLabel: "Mildly neat", highLabel: "Mind-blowing" },

  // Life & Opinions
  { id: "lo-1", text: "Skills everyone should learn in life", category: "Life & Opinions", lowLabel: "Optional", highLabel: "Essential" },
  { id: "lo-2", text: "Jobs by how stressful they seem", category: "Life & Opinions", lowLabel: "Chill", highLabel: "Grey hair in a week" },
  { id: "lo-3", text: "Vacation destinations", category: "Life & Opinions", lowLabel: "Stay home", highLabel: "Bucket list #1" },
  { id: "lo-4", text: "School subjects by usefulness in adult life", category: "Life & Opinions", lowLabel: "Never used it", highLabel: "Use it daily" },
  { id: "lo-5", text: "Things that instantly boost your mood", category: "Life & Opinions", lowLabel: "Small smile", highLabel: "Pure euphoria" },
  { id: "lo-6", text: "Small luxuries that feel rich", category: "Life & Opinions", lowLabel: "Nice perk", highLabel: "Royalty" },
  { id: "lo-7", text: "Sports by how hard they are to play", category: "Life & Opinions", lowLabel: "Easy to pick up", highLabel: "Superhuman" },
  { id: "lo-8", text: "Hobbies by how expensive they get", category: "Life & Opinions", lowLabel: "Basically free", highLabel: "Bankruptcy" },
  { id: "lo-9", text: "Qualities in a great friend", category: "Life & Opinions", lowLabel: "Nice bonus", highLabel: "Absolute must" },
  { id: "lo-10", text: "Red flags in a roommate", category: "Life & Opinions", lowLabel: "Tolerable", highLabel: "Moving out tonight" },
  { id: "lo-11", text: "Things people brag about", category: "Life & Opinions", lowLabel: "Nobody cares", highLabel: "Actually impressive" },
  { id: "lo-12", text: "Moments in life by how nervous they make you", category: "Life & Opinions", lowLabel: "Calm", highLabel: "Heart pounding" },

  // Actions & Sounds (great for charades / acting / noises where typed clues are optional!)
  { id: "as-1", text: "Make a sound of an animal (by how scary it is)", category: "Actions & Sounds", lowLabel: "Adorable", highLabel: "Terrifying" },
  { id: "as-2", text: "Give a facial expression (from bored to mind-blown)", category: "Actions & Sounds", lowLabel: "Zero emotion", highLabel: "Total shock" },
  { id: "as-3", text: "Act out how tired you are", category: "Actions & Sounds", lowLabel: "Wide awake", highLabel: "Completely zonked" },
  { id: "as-4", text: "Say \"Hello\" in a tone from unfriendly to overjoyed", category: "Actions & Sounds", lowLabel: "Ice cold", highLabel: "Best day ever" },
  { id: "as-5", text: "Do a dance move (from awkward to pro)", category: "Actions & Sounds", lowLabel: "Two left feet", highLabel: "Main stage star" },
  { id: "as-6", text: "Make a sound effect (from quietest to loudest)", category: "Actions & Sounds", lowLabel: "Whisper", highLabel: "Explosion" },
  { id: "as-7", text: "Strike a superhero pose (from weak to epic)", category: "Actions & Sounds", lowLabel: "Sidekick energy", highLabel: "Final boss" },
  { id: "as-8", text: "Act out reacting to spicy food", category: "Actions & Sounds", lowLabel: "Mild", highLabel: "Breathing fire" },
  { id: "as-9", text: "Laugh (from polite chuckle to evil supervillain)", category: "Actions & Sounds", lowLabel: "Polite haha", highLabel: "Maniacal" },
  { id: "as-10", text: "Act out how heavy an imaginary box is", category: "Actions & Sounds", lowLabel: "Empty", highLabel: "Solid lead" },
  { id: "as-11", text: "Give a thumbs up (from sarcastic to genuinely thrilled)", category: "Actions & Sounds", lowLabel: "Passive-aggressive", highLabel: "100% hyped" },
  { id: "as-12", text: "Act out tasting something (from disgusting to Michelin star)", category: "Actions & Sounds", lowLabel: "Gagging", highLabel: "Chef's kiss" },
];

export function getRandomPrompt(excludeId?: string): ItoPrompt {
  const pool = excludeId
    ? ITO_PROMPTS.filter((p) => p.id !== excludeId)
    : ITO_PROMPTS;
  const list = pool.length > 0 ? pool : ITO_PROMPTS;
  return list[Math.floor(Math.random() * list.length)];
}

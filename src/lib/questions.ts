export interface Question {
  id: number;
  topic: string;
  question: string;
  optionA: string;
  optionB: string;
}

export const topics = [
  { id: "food", name: "Food & Drinks", emoji: "pixel-food" },
  { id: "travel", name: "Travel & Adventure", emoji: "pixel-travel" },
  { id: "movies", name: "Movies & Shows", emoji: "pixel-movie" },
  { id: "lifestyle", name: "Lifestyle", emoji: "pixel-lifestyle" },
  { id: "romance", name: "Romance", emoji: "pixel-romance" },
  { id: "wouldyou", name: "Would You Rather", emoji: "pixel-question" },
  { id: "scenarios", name: "Scenarios", emoji: "pixel-scenario" },
  { id: "dreams", name: "Dreams & Future", emoji: "pixel-dream" },
];

export const questions: Question[] = [
  // Food & Drinks
  { id: 1, topic: "food", question: "Which would you pick for a date night dinner?", optionA: "Cozy home-cooked meal together", optionB: "Fancy restaurant downtown" },
  { id: 2, topic: "food", question: "Your go-to comfort food?", optionA: "Pizza", optionB: "Ramen / Noodles" },
  { id: 3, topic: "food", question: "Morning drink of choice?", optionA: "Coffee", optionB: "Tea / Matcha" },
  { id: 4, topic: "food", question: "Sweet or savory for a snack?", optionA: "Sweet treats", optionB: "Savory snacks" },
  { id: 5, topic: "food", question: "If we could only eat one cuisine forever?", optionA: "Italian", optionB: "Japanese" },
  { id: 6, topic: "food", question: "Breakfast style?", optionA: "Big hearty breakfast", optionB: "Light and simple" },
  { id: 7, topic: "food", question: "Cooking together means...", optionA: "One cooks, one watches & tastes", optionB: "Both cooking side by side" },
  { id: 8, topic: "food", question: "Ice cream or cake?", optionA: "Ice cream", optionB: "Cake" },

  // Travel & Adventure
  { id: 9, topic: "travel", question: "Dream vacation vibe?", optionA: "Beach & relaxation", optionB: "City exploring & culture" },
  { id: 10, topic: "travel", question: "How do you prefer to travel?", optionA: "Planned itinerary", optionB: "Spontaneous adventure" },
  { id: 11, topic: "travel", question: "Ideal trip length?", optionA: "Quick weekend getaway", optionB: "Long 2-week adventure" },
  { id: 12, topic: "travel", question: "Where would you rather go?", optionA: "Europe (Paris, Rome...)", optionB: "Asia (Tokyo, Bali...)" },
  { id: 13, topic: "travel", question: "Road trip or fly there?", optionA: "Road trip with playlists", optionB: "Fly and get there fast" },
  { id: 14, topic: "travel", question: "Hotel or Airbnb?", optionA: "Cute Airbnb", optionB: "Nice hotel with room service" },
  { id: 15, topic: "travel", question: "Adventure activity together?", optionA: "Hiking in nature", optionB: "Snorkeling / Water sports" },
  { id: 16, topic: "travel", question: "Travel souvenir style?", optionA: "Matching keychains / magnets", optionB: "Polaroid photos together" },

  // Movies & Shows
  { id: 17, topic: "movies", question: "Movie night genre?", optionA: "Comedy / Rom-com", optionB: "Thriller / Horror" },
  { id: 18, topic: "movies", question: "Binge watch or one episode at a time?", optionA: "Binge the whole season!", optionB: "One episode, savor it" },
  { id: 19, topic: "movies", question: "Cinema or couch?", optionA: "Movie theater date", optionB: "Cozy couch with blankets" },
  { id: 20, topic: "movies", question: "Animated movies?", optionA: "Studio Ghibli vibes", optionB: "Disney / Pixar vibes" },
  { id: 21, topic: "movies", question: "Snack during movies?", optionA: "Popcorn", optionB: "Candy / Chocolate" },
  { id: 22, topic: "movies", question: "Rewatch favorites or try new stuff?", optionA: "Rewatch our favorites", optionB: "Always something new" },
  { id: 23, topic: "movies", question: "K-drama or anime?", optionA: "K-drama", optionB: "Anime" },
  { id: 24, topic: "movies", question: "Who falls asleep during movies first?", optionA: "Probably me", optionB: "Probably my partner" },

  // Lifestyle
  { id: 25, topic: "lifestyle", question: "Morning person or night owl?", optionA: "Early bird", optionB: "Night owl" },
  { id: 26, topic: "lifestyle", question: "Ideal weekend?", optionA: "Chill at home together", optionB: "Go out and explore" },
  { id: 27, topic: "lifestyle", question: "Pet preference?", optionA: "Dog", optionB: "Cat" },
  { id: 28, topic: "lifestyle", question: "Social battery?", optionA: "Love big group hangouts", optionB: "Prefer just us or small group" },
  { id: 29, topic: "lifestyle", question: "Exercise together?", optionA: "Gym / workout buddies", optionB: "Walks and yoga" },
  { id: 30, topic: "lifestyle", question: "Phone habit?", optionA: "Always on the phone", optionB: "Try to stay off it" },
  { id: 31, topic: "lifestyle", question: "Cleaning style?", optionA: "Clean as we go", optionB: "Big cleaning session once a week" },
  { id: 32, topic: "lifestyle", question: "Shopping together?", optionA: "Love it, let's browse!", optionB: "Get what we need, get out" },

  // Romance
  { id: 33, topic: "romance", question: "Love language?", optionA: "Words & quality time", optionB: "Physical touch & gifts" },
  { id: 34, topic: "romance", question: "Ideal date?", optionA: "Candlelit dinner", optionB: "Fun activity (arcade, mini golf)" },
  { id: 35, topic: "romance", question: "Who says 'I love you' more?", optionA: "Probably me", optionB: "Probably my partner" },
  { id: 36, topic: "romance", question: "Matching outfits?", optionA: "Yes, so cute!", optionB: "Nah, we're good" },
  { id: 37, topic: "romance", question: "Anniversary celebration?", optionA: "Grand surprise gesture", optionB: "Simple & meaningful" },
  { id: 38, topic: "romance", question: "PDA level?", optionA: "Hold hands everywhere", optionB: "Keep it private" },
  { id: 39, topic: "romance", question: "Goodnight texts when apart?", optionA: "Always, no matter what", optionB: "Sometimes, when we remember" },
  { id: 40, topic: "romance", question: "Who's the big spoon?", optionA: "Me!", optionB: "My partner!" },

  // Would You Rather
  { id: 41, topic: "wouldyou", question: "Would you rather...", optionA: "Read each other's minds for a day", optionB: "Switch bodies for a day" },
  { id: 42, topic: "wouldyou", question: "Would you rather...", optionA: "Never argue but sometimes disagree silently", optionB: "Always talk it out even if it's heated" },
  { id: 43, topic: "wouldyou", question: "Would you rather...", optionA: "Live in a tiny apartment in the city together", optionB: "Big house in the countryside together" },
  { id: 44, topic: "wouldyou", question: "Would you rather...", optionA: "Have a personal chef", optionB: "Have a personal travel planner" },
  { id: 45, topic: "wouldyou", question: "Would you rather...", optionA: "Relive our first date", optionB: "Fast forward to see our future" },
  { id: 46, topic: "wouldyou", question: "Would you rather...", optionA: "Always be warm together", optionB: "Always be cool together" },
  { id: 47, topic: "wouldyou", question: "Would you rather...", optionA: "Have telepathy with each other", optionB: "Be able to teleport to each other" },
  { id: 48, topic: "wouldyou", question: "Would you rather...", optionA: "Give up social media forever", optionB: "Give up eating out forever" },

  // Scenarios
  { id: 49, topic: "scenarios", question: "It's raining and plans got cancelled. What do we do?", optionA: "Build a blanket fort & watch movies", optionB: "Cook something fancy together" },
  { id: 50, topic: "scenarios", question: "We won a free trip anywhere! Where?", optionA: "Maldives - crystal clear waters", optionB: "Switzerland - snowy mountains" },
  { id: 51, topic: "scenarios", question: "We find a stray kitten. What do we do?", optionA: "Adopt it immediately!", optionB: "Find it a good home" },
  { id: 52, topic: "scenarios", question: "Power goes out for the whole evening...", optionA: "Candlelit board games", optionB: "Stargazing outside" },
  { id: 53, topic: "scenarios", question: "We're at a party and it's boring...", optionA: "Sneak out and get food", optionB: "Make it fun ourselves" },
  { id: 54, topic: "scenarios", question: "One of us is stressed about work...", optionA: "Give space and comfort food", optionB: "Talk it all out together" },
  { id: 55, topic: "scenarios", question: "We accidentally wore matching outfits...", optionA: "Lean into it, take cute photos", optionB: "One of us changes, lol" },
  { id: 56, topic: "scenarios", question: "It's 2 AM and we're both awake...", optionA: "Late night drive with music", optionB: "Midnight snack raid" },

  // Dreams & Future
  { id: 57, topic: "dreams", question: "Dream home?", optionA: "Modern city apartment with a view", optionB: "Cozy cottage with a garden" },
  { id: 58, topic: "dreams", question: "Future fur baby?", optionA: "Golden retriever", optionB: "Ragdoll cat" },
  { id: 59, topic: "dreams", question: "Dream wedding vibe?", optionA: "Small intimate ceremony", optionB: "Big celebration with everyone" },
  { id: 60, topic: "dreams", question: "Grow old together doing...", optionA: "Traveling the world", optionB: "Building a cozy life at home" },
  { id: 61, topic: "dreams", question: "Retirement plan?", optionA: "Beach house somewhere warm", optionB: "Mountain cabin in the woods" },
  { id: 62, topic: "dreams", question: "If we started a business together?", optionA: "Cute cafe / bakery", optionB: "Online brand / content" },
  { id: 63, topic: "dreams", question: "Kids' names - who picks?", optionA: "We both decide together", optionB: "Each picks one name" },
  { id: 64, topic: "dreams", question: "Our couple bucket list priority?", optionA: "See the Northern Lights", optionB: "Learn to dance together" },
];

export function getQuestionsByTopic(topicId: string): Question[] {
  return questions.filter((q) => q.topic === topicId);
}

export function getRandomQuestions(topicIds: string[], count: number = 10): Question[] {
  const filtered = questions.filter((q) => topicIds.includes(q.topic));
  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

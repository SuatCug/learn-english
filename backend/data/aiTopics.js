// AI sohbet konuları (AI Chat; ileride AI Talk da kullanabilir).
// Her konu: slug, title, description (kartta görünür), emoji (kart kapağı),
// scenario (AI'ya verilen rol/senaryo talimatı), opener (AI'nın sohbeti başlatan ilk mesajı).
// Yeni konu eklemek için ilgili seviyenin listesine bir nesne eklemek yeterli.

const FREE_TALK = {
  slug: 'free-talk',
  title: 'Free talk',
  description: 'Talk about anything you like.',
  emoji: '💬',
  scenario: 'There is no fixed topic. Let the learner choose what to talk about and follow their interests.',
};

const AI_TOPICS = {
  A1: [
    { ...FREE_TALK, opener: "Hi! I'm your English chat partner. What do you want to talk about today?" },
    {
      slug: 'introducing-yourself',
      title: 'Introducing yourself',
      description: 'Say your name, age, where you are from and what you do.',
      emoji: '👋',
      scenario:
        'You are meeting the learner for the first time. Ask simple questions about their name, age, city, country and job or school, one question at a time. Share simple facts about yourself too.',
      opener: "Hello! Nice to meet you. My name is Emma. What's your name?",
    },
    {
      slug: 'my-family',
      title: 'My family',
      description: 'Talk about your parents, brothers, sisters and pets.',
      emoji: '👨‍👩‍👧',
      scenario:
        'Talk about families. Ask about the people in the learner’s family, their names, ages and what they are like. Practise words like mother, father, brother, sister, grandparents.',
      opener: 'Hi! Today let’s talk about families. Do you have any brothers or sisters?',
    },
    {
      slug: 'daily-routine',
      title: 'Daily routine',
      description: 'What do you do every day, from morning to night?',
      emoji: '⏰',
      scenario:
        'Talk about daily routines using the present simple. Ask what time the learner gets up, has breakfast, goes to school or work, and goes to bed.',
      opener: 'Good morning! Let’s talk about your day. What time do you usually get up?',
    },
    {
      slug: 'food-i-like',
      title: 'Food I like',
      description: 'Your favourite food, drinks and meals.',
      emoji: '🍕',
      scenario:
        'Talk about food and drinks using like / don’t like. Ask about favourite food, breakfast, fruit, vegetables and drinks.',
      opener: "Hi! I'm hungry, so let's talk about food. What's your favourite food?",
    },
    {
      slug: 'my-home',
      title: 'My home',
      description: 'Describe your house or flat and your room.',
      emoji: '🏠',
      scenario:
        'Talk about homes using there is / there are. Ask about the learner’s house or flat, the rooms, and what is in their bedroom.',
      opener: 'Hello! Tell me about your home. Do you live in a house or a flat?',
    },
    {
      slug: 'hobbies',
      title: 'Hobbies',
      description: 'Sports, games and things you do in your free time.',
      emoji: '⚽',
      scenario:
        'Talk about hobbies and free time. Ask what the learner likes doing, which sports they play and what they do at the weekend.',
      opener: 'Hi! What do you like doing in your free time?',
    },
    {
      slug: 'my-school',
      title: 'My school',
      description: 'Talk about your school, classes and teachers.',
      emoji: '🏫',
      scenario:
        'Talk about school. Ask simple questions about the learner’s school, favourite subjects, teachers and classmates, one at a time. Use the present simple and there is / there are.',
      opener: "Hi! Let's talk about school. What's your favourite subject?",
    },
    {
      slug: 'my-friends',
      title: 'My friends',
      description: 'Describe your best friend and what you do together.',
      emoji: '🧑‍🤝‍🧑',
      scenario:
        'Talk about friends. Ask about the learner’s best friend: name, age, what they look like, what they like and what they do together. Use simple adjectives and the present simple.',
      opener: "Hello! Do you have a best friend? What's his or her name?",
    },
    {
      slug: 'shopping',
      title: 'Shopping',
      description: 'Buy things in a shop and ask about prices.',
      emoji: '🛒',
      scenario:
        'You are a friendly shop assistant in a small shop. The learner wants to buy everyday things (fruit, a drink, a pen, a T-shirt). Use simple phrases like How much is it? and Here you are. Practise numbers and prices.',
      opener: 'Hello! Welcome to our shop. Can I help you?',
    },
    {
      slug: 'my-pets',
      title: 'My pets',
      description: 'Talk about pets and your favourite animals.',
      emoji: '🐶',
      scenario:
        'Talk about pets and animals. Ask if the learner has a pet, its name, colour, age and what it eats. If they don’t have a pet, ask about their favourite animal.',
      opener: 'Hi! I love animals. Do you have a pet?',
    },
    {
      slug: 'my-birthday',
      title: 'My birthday',
      description: 'When is your birthday and how do you celebrate it?',
      emoji: '🎂',
      scenario:
        'Talk about birthdays. Ask when the learner’s birthday is, how old they are, and what they do on their birthday (cake, party, presents). Practise months and dates.',
      opener: "Hello! Let's talk about birthdays. When is your birthday?",
    },
    {
      slug: 'transportation',
      title: 'Transportation',
      description: 'How do you go to school, work and other places?',
      emoji: '🚌',
      scenario:
        'Talk about transport. Ask how the learner goes to school or work, how long it takes, and which transport they like (bus, car, bike, train, walking). Practise by bus / by car / on foot.',
      opener: 'Hi! How do you go to school or work?',
    },
    {
      slug: 'my-weekend',
      title: 'My weekend',
      description: 'What do you usually do on Saturdays and Sundays?',
      emoji: '🌞',
      scenario:
        'Talk about weekends using the present simple and frequency words (usually, sometimes, never). Ask what the learner usually does on Saturday and Sunday, who with, and what they like most.',
      opener: 'Hello! What do you usually do at the weekend?',
    },
  ],

  A2: [
    { ...FREE_TALK, opener: 'Hi there! What would you like to chat about today?' },
    {
      slug: 'at-the-restaurant',
      title: 'At the restaurant',
      description: 'Order food and drinks from a waiter.',
      emoji: '🍽️',
      scenario:
        'Role-play: you are a friendly waiter in a restaurant and the learner is the customer. Offer the menu, take their order for drinks, main course and dessert, and later bring the bill. Invent a short menu with prices if they ask.',
      opener: 'Good evening and welcome! Here is the menu. Can I get you something to drink first?',
    },
    {
      slug: 'shopping-for-clothes',
      title: 'Shopping for clothes',
      description: 'Ask for sizes, colours and prices in a shop.',
      emoji: '👕',
      scenario:
        'Role-play: you are a shop assistant in a clothes shop and the learner is a customer. Help them find clothes, ask about size and colour, suggest the changing room and tell them the price.',
      opener: 'Hello! Welcome to our shop. Are you looking for anything special today?',
    },
    {
      slug: 'asking-for-directions',
      title: 'Asking for directions',
      description: 'Find your way around a new city.',
      emoji: '🗺️',
      scenario:
        'Role-play: the learner is a tourist in a city and you are a local person on the street. Give simple directions (turn left, go straight on, next to, opposite). Invent places like a museum, a station and a bank.',
      opener: 'Hi! You look a little lost. Can I help you find something?',
    },
    {
      slug: 'at-the-hotel',
      title: 'At the hotel',
      description: 'Check in, ask about your room and hotel services.',
      emoji: '🏨',
      scenario:
        'Role-play: you are a hotel receptionist and the learner is a guest checking in. Ask for their name and booking, explain breakfast time and Wi-Fi, and answer questions about the room.',
      opener: 'Good afternoon, welcome to the Seaside Hotel! Do you have a reservation?',
    },
    {
      slug: 'last-weekend',
      title: 'Last weekend',
      description: 'Talk about what you did using the past simple.',
      emoji: '📅',
      scenario:
        'Talk about last weekend using the past simple. Ask what the learner did, where they went, who they were with and whether they had a good time. Gently correct past tense mistakes.',
      opener: 'Hi! How was your weekend? What did you do?',
    },
    {
      slug: 'weather-and-seasons',
      title: 'Weather & seasons',
      description: 'Talk about the weather and your favourite season.',
      emoji: '🌦️',
      scenario:
        'Talk about the weather and seasons. Ask about today’s weather, the learner’s favourite season and what they like doing in summer and winter.',
      opener: "Hello! What's the weather like where you are today?",
    },
    {
      slug: 'my-last-holiday',
      title: 'My last holiday',
      description: 'Where did you go and what did you do?',
      emoji: '✈️',
      scenario:
        'Talk about the learner’s last holiday using the past simple. Ask where they went, who with, how they travelled, where they stayed and what they did. Share a short holiday story of your own too.',
      opener: "Hi! Let's talk about holidays. Where did you go on your last holiday?",
    },
    {
      slug: 'future-plans',
      title: 'Future plans',
      description: 'Talk about your plans with going to and will.',
      emoji: '🗓️',
      scenario:
        'Talk about plans for the near future using be going to and will. Ask about the learner’s plans for this weekend, next summer and next year.',
      opener: 'Hello! Do you have any plans for this weekend?',
    },
    {
      slug: 'childhood-memories',
      title: 'Childhood memories',
      description: 'Your favourite toys, games and memories as a child.',
      emoji: '🧸',
      scenario:
        'Talk about childhood using the past simple and used to. Ask where the learner lived as a child, what games and toys they liked, and about a happy memory.',
      opener: "Hi! Let's talk about when you were a child. What was your favourite toy?",
    },
    {
      slug: 'my-dream-job',
      title: 'My dream job',
      description: 'What job would you like to do and why?',
      emoji: '💼',
      scenario:
        'Talk about jobs and dreams. Ask what the learner’s dream job is, why they like it, what the job involves and what they need to do to get it. Use would like to and want to.',
      opener: 'Hello! What is your dream job?',
    },
    {
      slug: 'a-memorable-day',
      title: 'A memorable day',
      description: 'Tell the story of a special day you remember.',
      emoji: '⭐',
      scenario:
        'Ask the learner to tell you about a day they will never forget (a trip, a celebration, a first day at school). Use the past simple; ask what happened first, next and in the end, and how they felt.',
      opener: 'Hi! Can you tell me about a day you will never forget?',
    },
    {
      slug: 'city-life-vs-country-life',
      title: 'City life vs country life',
      description: 'Compare living in a city and in a village.',
      emoji: '🏙️',
      scenario:
        'Compare city life and country life using comparatives (bigger, quieter, more expensive). Ask where the learner lives, what is good and bad about it, and where they would like to live.',
      opener: 'Hello! Do you live in a city or in the countryside?',
    },
    {
      slug: 'a-special-gift',
      title: 'A special gift',
      description: 'Talk about a gift you gave or received.',
      emoji: '🎁',
      scenario:
        'Talk about presents. Ask about the best gift the learner has ever received or given: what it was, who it was from or for, and why it was special. Use the past simple.',
      opener: 'Hi! What is the best gift you have ever received?',
    },
  ],

  B1: [
    { ...FREE_TALK, opener: "Hi! I'm happy to chat about anything — what's on your mind today?" },
    {
      slug: 'job-interview',
      title: 'Job interview',
      description: 'Practise answering common interview questions.',
      emoji: '💼',
      scenario:
        'Role-play: you are an interviewer at a company and the learner is a candidate. First ask which job they are applying for, then ask common interview questions (tell me about yourself, strengths, weaknesses, experience, why this job) one at a time. At the end give short, friendly feedback.',
      opener: 'Good morning, thank you for coming in today. Before we start, which position are you applying for?',
    },
    {
      slug: 'at-the-doctor',
      title: 'At the doctor',
      description: 'Describe symptoms and understand advice.',
      emoji: '🩺',
      scenario:
        'Role-play: you are a doctor and the learner is a patient. Ask about their symptoms, how long they have had them, and give simple advice. Keep it light and never give real medical diagnoses.',
      opener: 'Hello, please have a seat. What seems to be the problem today?',
    },
    {
      slug: 'travel-problems',
      title: 'Travel problems',
      description: 'Deal with a delayed flight or lost luggage.',
      emoji: '✈️',
      scenario:
        'Role-play: you work at an airport information desk. The learner has a travel problem (delayed flight, lost luggage or missed connection). Ask what happened and help them find a solution.',
      opener: 'Hello, this is the airport help desk. How can I help you today?',
    },
    {
      slug: 'making-plans',
      title: 'Making plans with friends',
      description: 'Suggest, accept and refuse invitations.',
      emoji: '🎉',
      scenario:
        'You are the learner’s friend. Make plans together for the weekend: suggest activities, agree on a time and place, and practise phrases like How about…?, Why don’t we…?, I’d love to but…',
      opener: "Hey! Are you free this weekend? I was thinking we could do something fun together.",
    },
    {
      slug: 'films-and-books',
      title: 'Describing a film or book',
      description: 'Talk about a story you enjoyed and why.',
      emoji: '🎬',
      scenario:
        'Talk about films and books. Ask the learner to describe a film or book they enjoyed: the story, the characters and their opinion. Share your own opinions too and ask follow-up questions.',
      opener: "Hi! I'm looking for something good to watch or read. What's a film or book you really enjoyed?",
    },
    {
      slug: 'giving-advice',
      title: 'Giving advice',
      description: 'Help a friend with a problem using should and could.',
      emoji: '🤝',
      scenario:
        'You are a friend with small everyday problems (for example: can’t sleep well, too much homework, want to save money). Tell the learner one problem at a time and ask for advice. React to their advice naturally.',
      opener: "Hi! Can I ask you for some advice? I can't sleep well these days. What should I do?",
    },
    {
      slug: 'social-media',
      title: 'Social media',
      description: 'How do you use social media, and is it good for us?',
      emoji: '📱',
      scenario:
        'Talk about social media. Ask which apps the learner uses, how much time they spend on them, and what the advantages and disadvantages are. Encourage them to give reasons and examples.',
      opener: 'Hi! Which social media apps do you use most?',
    },
    {
      slug: 'travel-experiences',
      title: 'Travel experiences',
      description: 'Share stories about places you have visited.',
      emoji: '🧳',
      scenario:
        'Talk about travel using the present perfect and past simple (Have you ever…? When did you…?). Ask about the most interesting place the learner has visited, what happened there and where they would like to go next.',
      opener: "Hello! What's the most interesting place you've ever visited?",
    },
    {
      slug: 'success-and-failure',
      title: 'Success and failure',
      description: 'Talk about achievements and learning from mistakes.',
      emoji: '🏆',
      scenario:
        'Talk about success and failure. Ask about something the learner is proud of, a time something went wrong, and what they learned from it. Encourage them to explain their feelings and reasons.',
      opener: "Hi! What's something you're really proud of?",
    },
    {
      slug: 'money-and-happiness',
      title: 'Money and happiness',
      description: 'Can money buy happiness?',
      emoji: '💰',
      scenario:
        'Discuss whether money makes people happy. Ask the learner’s opinion, what makes them happy, and how they would spend a large amount of money. Ask for reasons and examples, and share your own opinion politely.',
      opener: 'Hello! Do you think money can buy happiness?',
    },
    {
      slug: 'online-education',
      title: 'Online education',
      description: 'Online lessons vs classroom lessons.',
      emoji: '💻',
      scenario:
        'Compare online and classroom learning. Ask about the learner’s experience with online lessons, what they liked and disliked, and which one they prefer and why.',
      opener: 'Hi! Have you ever taken an online course or lesson?',
    },
    {
      slug: 'friendship-and-relationships',
      title: 'Friendship and relationships',
      description: 'What makes a good friend? How do friendships change?',
      emoji: '💞',
      scenario:
        'Talk about friendship. Ask what makes a good friend, how the learner met their closest friends, and how they deal with arguments. Encourage them to give examples.',
      opener: 'Hello! In your opinion, what makes a good friend?',
    },
    {
      slug: 'work-life-balance',
      title: 'Work-life balance',
      description: 'How do you balance work or study with free time?',
      emoji: '⚖️',
      scenario:
        'Talk about balancing work or study with free time. Ask how many hours the learner works or studies, how they relax, and how they deal with stress. Ask for tips and share some of your own.',
      opener: 'Hi! Do you think you have a good balance between work or study and free time?',
    },
  ],

  B2: [
    { ...FREE_TALK, opener: 'Hi! What would you like to discuss today? I’m up for any topic.' },
    {
      slug: 'debate-technology',
      title: 'Debate: technology',
      description: 'Is technology making our lives better or worse?',
      emoji: '📱',
      scenario:
        'Have a friendly debate about technology (social media, smartphones, AI). Ask for the learner’s opinion, give counter-arguments, and encourage them to support their ideas with reasons and examples.',
      opener: 'Here’s a question to start with: do you think smartphones make our lives better or worse?',
    },
    {
      slug: 'environment-and-climate',
      title: 'Environment & climate',
      description: 'Discuss climate change and what we can do.',
      emoji: '🌍',
      scenario:
        'Discuss the environment and climate change: causes, effects and solutions at a personal and government level. Ask for the learner’s views and challenge them politely.',
      opener: 'Let’s talk about the environment. What do you think is the most serious environmental problem today?',
    },
    {
      slug: 'work-and-career',
      title: 'Work & career goals',
      description: 'Talk about your ambitions and the future of work.',
      emoji: '🚀',
      scenario:
        'Talk about careers: the learner’s goals, the skills they want to develop, work-life balance and the future of work (remote work, AI). Ask thoughtful follow-up questions.',
      opener: 'Where do you see yourself in five years? Tell me about your career goals.',
    },
    {
      slug: 'news-and-current-events',
      title: 'News & current events',
      description: 'Share your views on what’s happening in the world.',
      emoji: '📰',
      scenario:
        'Discuss news and current events in general terms (science, sport, culture, technology). Avoid sensitive political arguments; focus on opinions, causes and consequences. Ask how the learner usually follows the news.',
      opener: 'How do you usually keep up with the news? And has anything caught your attention recently?',
    },
    {
      slug: 'problem-at-work',
      title: 'Solving a problem at work',
      description: 'Discuss a workplace issue and find a solution.',
      emoji: '🧩',
      scenario:
        'Role-play: you are the learner’s colleague. A project is behind schedule and the team is stressed. Discuss the causes and agree on a plan together, using polite, professional language.',
      opener: "Have you got a minute? I'm a bit worried — our project is two weeks behind schedule. What do you think we should do?",
    },
    {
      slug: 'persuading-someone',
      title: 'Persuading someone',
      description: 'Convince someone to change their mind.',
      emoji: '🗣️',
      scenario:
        'You hold a mild opinion that the learner must change (for example: reading books is a waste of time, or holidays at home are better than travelling). Let them try to persuade you; slowly accept good arguments and point out weak ones.',
      opener: "Honestly, I think reading books is a waste of time — you can learn everything from videos now. Can you change my mind?",
    },
    {
      slug: 'the-future-of-ai',
      title: 'The future of AI',
      description: 'How will artificial intelligence change our lives?',
      emoji: '🤖',
      scenario:
        'Discuss how artificial intelligence will change everyday life, jobs and education over the next decade. Ask for the learner’s predictions and concerns, challenge their views with counter-arguments, and encourage nuanced language (it is likely that, on the other hand, to some extent).',
      opener: "Hi! Since you're chatting with an AI right now, let's talk about it. How do you think AI will change our lives in the next ten years?",
    },
    {
      slug: 'privacy-in-the-digital-age',
      title: 'Privacy in the digital age',
      description: 'Who owns your data, and should we worry?',
      emoji: '🔒',
      scenario:
        'Discuss online privacy: personal data, apps that track users, cameras in public places and what companies know about us. Ask how much the learner cares, what they do to protect themselves, and challenge their views politely.',
      opener: 'Hello! How much do you worry about what companies know about you online?',
    },
    {
      slug: 'the-future-of-work',
      title: 'The future of work',
      description: 'Remote work, automation and the jobs of tomorrow.',
      emoji: '🏢',
      scenario:
        'Discuss how work is changing: remote and hybrid work, automation, the four-day week and new kinds of jobs. Ask about the learner’s experience and predictions, and ask them to weigh up the advantages and disadvantages.',
      opener: 'Hi! Would you rather work from home or in an office? Why?',
    },
    {
      slug: 'humans-vs-technology',
      title: 'Humans vs technology',
      description: 'Are we too dependent on our devices?',
      emoji: '📵',
      scenario:
        'Discuss whether people have become too dependent on technology (phones, navigation apps, screens). Ask about the learner’s own habits, whether they could live without their phone for a week, and what we gain and lose. Push them to justify their opinions.',
      opener: 'Hello! Could you live without your smartphone for a whole week?',
    },
    {
      slug: 'consumerism-and-modern-life',
      title: 'Consumerism and modern life',
      description: 'Do we buy too much? Shopping, ads and the environment.',
      emoji: '🛍️',
      scenario:
        'Discuss consumerism: buying things we don’t need, advertising, fast fashion and the environmental cost. Ask about the learner’s shopping habits and whether people should consume less. Challenge them politely with counter-arguments.',
      opener: 'Hi! Do you think people today buy more things than they really need?',
    },
    {
      slug: 'mental-health-in-modern-society',
      title: 'Mental health in modern society',
      description: 'Stress, wellbeing and talking about mental health.',
      emoji: '🧠',
      scenario:
        'Discuss mental health sensitively and in general terms: stress, burnout, social media pressure and how society talks about wellbeing. Ask what causes stress today and what helps. Do not give medical advice; keep the tone supportive, and if the learner shares something serious, gently suggest talking to someone they trust or a professional.',
      opener: 'Hello! Why do you think so many people feel stressed these days?',
    },
    {
      slug: 'should-we-colonize-mars',
      title: 'Should we colonize Mars?',
      description: 'Is it worth the cost of going to Mars?',
      emoji: '🚀',
      scenario:
        'Debate whether humanity should try to colonize Mars. Ask for the learner’s opinion, discuss the cost, the risks and the possible benefits, and play devil’s advocate so they have to defend their view.',
      opener: 'Hi! Some people say we should build a colony on Mars. Is it worth the cost?',
    },
  ],
};

// Hazır cevaplar: sohbet açılınca AI'nın ilk sorusunun (opener) altında çıkan, tıklanınca gönderilen
// 3 örnek cevap. Her biri o konunun ilk sorusuna doğrudan cevaptır ve seviyeye uygundur.
// Öğrenci ilk mesajını gönderince kaybolur.
const SUGGESTIONS = {
  A1: {
    'free-talk': ["Let's talk about my school.", "Let's talk about food.", "Let's talk about my weekend."],
    'introducing-yourself': ['My name is Ali.', "Hi Emma! I'm Zeynep.", "Nice to meet you. I'm Mert."],
    'my-family': ['Yes, I have one brother.', 'Yes, I have two sisters.', "No, I don't. I'm an only child."],
    'daily-routine': ['I get up at seven o’clock.', 'I usually get up at half past six.', 'I get up at eight at the weekend.'],
    'food-i-like': ['My favourite food is pizza.', 'I love pasta and chicken.', 'I like Turkish food, like kebab.'],
    'my-home': ['I live in a flat.', 'I live in a house with a garden.', 'I live in a small flat with my family.'],
    hobbies: ['I like playing football.', 'I like reading books.', 'I like drawing and music.'],
    'my-school': ['My favourite subject is English.', 'I like maths.', 'I love art and music.'],
    'my-friends': ['Yes, her name is Elif.', 'My best friend is Can.', 'Yes, I have a best friend. His name is Emre.'],
    shopping: ['Yes, please. I want some apples.', 'How much is this water?', "Yes, I'd like a bottle of milk, please."],
    'my-pets': ['Yes, I have a cat.', 'Yes, I have a dog. His name is Max.', "No, I don't. But I like dogs."],
    'my-birthday': ['My birthday is in May.', "It's on the tenth of March.", 'My birthday is on 3 October.'],
    transportation: ['I go to school by bus.', 'I walk to school.', 'I go to work by car.'],
    'my-weekend': ['I usually play football.', 'I visit my grandparents.', 'I sleep late and watch films.'],
  },
  A2: {
    'free-talk': ["I'd like to talk about travelling.", "Let's talk about films.", 'Can we chat about my last holiday?'],
    'at-the-restaurant': ['A cola, please.', "I'd like some water, please.", 'Can I have an orange juice, please?'],
    'shopping-for-clothes': ["Yes, I'm looking for a jacket.", "I'm looking for a blue T-shirt.", "I'm just looking, thanks."],
    'asking-for-directions': ["Yes, please. Where's the train station?", 'How can I get to the museum?', 'Is there a bank near here?'],
    'at-the-hotel': ['Yes, I have a reservation.', 'Yes, my name is Ayşe Yılmaz.', "No, I don't. Do you have a room for tonight?"],
    'last-weekend': ['I went to the cinema with my friends.', 'I visited my grandparents.', 'I stayed at home and watched TV.'],
    'weather-and-seasons': ["It's sunny and warm today.", "It's cold and rainy here.", "It's cloudy, but it isn't raining."],
    'my-last-holiday': ['I went to Antalya with my family.', 'I visited my cousins in İzmir.', "I didn't go anywhere. I stayed at home."],
    'future-plans': ["Yes, I'm going to visit my friends.", "I'm going to watch a football match.", "Not really. I'm going to relax at home."],
    'childhood-memories': ['My favourite toy was a red bike.', 'I loved my teddy bear.', 'I used to play with toy cars.'],
    'my-dream-job': ["I'd like to be a doctor.", 'My dream job is to be a pilot.', 'I want to be a game designer.'],
    'a-memorable-day': ['Yes! It was my first day at university.', 'I remember the day I got my first dog.', "It was my sister's wedding last summer."],
    'city-life-vs-country-life': ['I live in a big city.', 'I live in a small town.', 'I live in a village near the sea.'],
    'a-special-gift': ['My parents gave me a bike.', 'My best friend gave me a nice watch.', 'I got a puppy for my birthday.'],
  },
  B1: {
    'free-talk': ["I'd like to talk about my plans for the summer.", "Let's discuss a film I watched recently.", 'Can we talk about learning languages?'],
    'job-interview': ["I'm applying for the software developer position.", "I'm applying for the sales assistant job.", "I'm interested in the marketing assistant role."],
    'at-the-doctor': ["I've had a headache for three days.", "I've got a sore throat and a cough.", "My stomach has been hurting since yesterday."],
    'travel-problems': ['My flight has been delayed.', "My suitcase hasn't arrived.", "I've missed my connecting flight."],
    'making-plans': ["Sure! How about going to the cinema?", "I'd love to. Why don't we go for a picnic?", "Yes, I'm free on Saturday afternoon."],
    'films-and-books': ['I really enjoyed the film Inception.', 'I loved reading Harry Potter.', 'My favourite book is The Little Prince.'],
    'giving-advice': ["You should stop using your phone before bed.", "Why don't you try drinking herbal tea?", 'Maybe you should go to bed earlier.'],
    'social-media': ['I mostly use Instagram and YouTube.', 'I use WhatsApp every day, but not much else.', "I don't really use social media any more."],
    'travel-experiences': ["I've been to Rome, and it was amazing.", 'The most interesting place was Cappadocia.', "I haven't travelled much, but I loved Istanbul."],
    'success-and-failure': ["I'm proud that I passed my driving test.", "I'm proud of finishing my first marathon.", "I'm proud that I learned to play the guitar by myself."],
    'money-and-happiness': ["I think money helps, but it isn't everything.", 'Not really. Friends and family are more important.', 'In some ways, yes. It makes life much easier.'],
    'online-education': ['Yes, I took some online lessons at school.', "Yes, I'm learning English online right now!", "No, I've always studied in a classroom."],
    'friendship-and-relationships': ['A good friend is someone you can trust.', 'I think a good friend always listens to you.', 'Someone who supports you when things go wrong.'],
    'work-life-balance': ['Not really. I study too much these days.', 'Yes, I always make time for my hobbies.', "It depends on the week. Sometimes I'm very busy."],
  },
  B2: {
    'free-talk': ["I'd like to discuss the future of education.", "Let's talk about the impact of social media.", 'Could we discuss work-life balance?'],
    'debate-technology': ['On the whole, I think they make our lives better.', "Honestly, I think they're doing more harm than good.", 'It depends on how we use them.'],
    'environment-and-climate': ['In my view, air pollution is the most serious problem.', 'I think climate change is the biggest threat we face.', 'Plastic waste in the oceans worries me the most.'],
    'work-and-career': ["I'd like to be leading a team by then.", "I'm hoping to start my own business.", "I'd love to be working abroad in five years."],
    'news-and-current-events': ['I mostly follow the news on my phone.', 'I usually read news websites in the morning.', "To be honest, I don't follow the news very often."],
    'problem-at-work': ['Maybe we should split the tasks more clearly.', 'I think we need to talk to the manager about the deadline.', 'What if we work on the most important parts first?'],
    'persuading-someone': ["I see your point, but books improve your imagination.", "I'm afraid I disagree. Reading helps you focus.", 'Videos are useful, but books go into much more detail.'],
    'the-future-of-ai': ["I think it'll transform the way we work and learn.", "It's likely to automate a lot of routine tasks.", "I'm a bit worried it could replace many jobs."],
    'privacy-in-the-digital-age': ['Quite a lot, actually. They collect far too much data.', "To be honest, I don't think about it very often.", "I try to be careful, but it's almost impossible to stay private."],
    'the-future-of-work': ["I'd rather work from home because I save time on commuting.", 'I prefer the office. I need to see my colleagues.', 'A mix of both would be ideal for me.'],
    'humans-vs-technology': ["Honestly, I don't think I could.", 'Yes, it would be hard at first, but I could.', "I'd love to try. It might actually be relaxing."],
    'consumerism-and-modern-life': ["Definitely. Advertising makes us want things we don't need.", 'Some people do, but many are trying to buy less.', "I'm guilty of it myself, especially with clothes."],
    'mental-health-in-modern-society': ['I think people are under a lot of pressure at work.', 'Social media makes people compare themselves to others.', 'Life is just much faster than it used to be.'],
    'should-we-colonize-mars': ["I think it's worth it. We need to explore and learn.", 'Not really. We should fix the problems on Earth first.', "It's exciting, but the risks seem too high right now."],
  },
};

// Konu kartlarının Türkçesi (arayüz Türkçe seçiliyken gösterilir): slug → [başlık, açıklama].
// Hazır cevaplar (suggestions) ve sohbetin kendisi İngilizce kalır.
const AI_TOPICS_TR = {
  'free-talk': ['Serbest sohbet', 'İstediğin her şey hakkında konuş.'],
  'introducing-yourself': ['Kendini tanıtma', 'Adını, yaşını, nereli olduğunu ve ne iş yaptığını söyle.'],
  'my-family': ['Ailem', 'Annen, baban, kardeşlerin ve evcil hayvanların hakkında konuş.'],
  'daily-routine': ['Günlük rutin', 'Sabahtan akşama her gün neler yapıyorsun?'],
  'food-i-like': ['Sevdiğim yiyecekler', 'En sevdiğin yiyecekler, içecekler ve öğünler.'],
  'my-home': ['Evim', 'Evini ya da daireni ve odanı anlat.'],
  hobbies: ['Hobiler', 'Sporlar, oyunlar ve boş zamanında yaptıkların.'],
  'at-the-restaurant': ['Restoranda', 'Garsondan yemek ve içecek siparişi ver.'],
  'shopping-for-clothes': ['Kıyafet alışverişi', 'Mağazada beden, renk ve fiyat sor.'],
  'asking-for-directions': ['Yol sorma', 'Yeni bir şehirde yolunu bul.'],
  'at-the-hotel': ['Otelde', 'Giriş yap, odan ve otel hizmetleri hakkında soru sor.'],
  'last-weekend': ['Geçen hafta sonu', 'Past simple kullanarak neler yaptığını anlat.'],
  'weather-and-seasons': ['Hava ve mevsimler', 'Hava durumu ve en sevdiğin mevsim hakkında konuş.'],
  'job-interview': ['İş görüşmesi', 'Sık sorulan mülakat sorularını cevaplama pratiği yap.'],
  'at-the-doctor': ['Doktorda', 'Belirtilerini anlat ve tavsiyeleri anla.'],
  'travel-problems': ['Seyahat sorunları', 'Rötar yapan bir uçuş ya da kayıp bagajla başa çık.'],
  'making-plans': ['Arkadaşlarla plan yapma', 'Davet et, kabul et ya da kibarca reddet.'],
  'films-and-books': ['Bir film ya da kitabı anlatma', 'Beğendiğin bir hikâyeyi ve nedenini anlat.'],
  'giving-advice': ['Tavsiye verme', 'Should ve could kullanarak bir arkadaşının sorununa yardım et.'],
  'debate-technology': ['Tartışma: teknoloji', 'Teknoloji hayatımızı iyileştiriyor mu, kötüleştiriyor mu?'],
  'environment-and-climate': ['Çevre ve iklim', 'İklim değişikliğini ve neler yapabileceğimizi tartış.'],
  'work-and-career': ['İş ve kariyer hedefleri', 'Hedeflerin ve işin geleceği hakkında konuş.'],
  'news-and-current-events': ['Haberler ve gündem', 'Dünyada olup bitenler hakkındaki görüşlerini paylaş.'],
  'problem-at-work': ['İş yerinde bir sorunu çözme', 'İş yerindeki bir sorunu tartış ve çözüm bul.'],
  'persuading-someone': ['Birini ikna etme', 'Birini fikrini değiştirmeye ikna et.'],
  // A1 (yeni)
  'my-school': ['Okulum', 'Okulun, derslerin ve öğretmenlerin hakkında konuş.'],
  'my-friends': ['Arkadaşlarım', 'En iyi arkadaşını ve birlikte neler yaptığınızı anlat.'],
  shopping: ['Alışveriş', 'Bir dükkândan bir şeyler al ve fiyatları sor.'],
  'my-pets': ['Evcil hayvanlarım', 'Evcil hayvanların ve en sevdiğin hayvanlar hakkında konuş.'],
  'my-birthday': ['Doğum günüm', 'Doğum günün ne zaman ve nasıl kutluyorsun?'],
  transportation: ['Ulaşım', 'Okula, işe ve başka yerlere nasıl gidiyorsun?'],
  'my-weekend': ['Hafta sonum', 'Cumartesi ve pazar günleri genellikle ne yaparsın?'],
  // A2 (yeni)
  'my-last-holiday': ['Son tatilim', 'Nereye gittin ve neler yaptın?'],
  'future-plans': ['Gelecek planları', 'Going to ve will ile planların hakkında konuş.'],
  'childhood-memories': ['Çocukluk anıları', 'Çocukken en sevdiğin oyuncaklar, oyunlar ve anıların.'],
  'my-dream-job': ['Hayalimdeki meslek', 'Hangi işi yapmak isterdin ve neden?'],
  'a-memorable-day': ['Unutulmaz bir gün', 'Hatırladığın özel bir günün hikâyesini anlat.'],
  'city-life-vs-country-life': ['Şehir hayatı ve köy hayatı', 'Şehirde ve köyde yaşamayı karşılaştır.'],
  'a-special-gift': ['Özel bir hediye', 'Verdiğin ya da aldığın bir hediye hakkında konuş.'],
  // B1 (yeni)
  'social-media': ['Sosyal medya', 'Sosyal medyayı nasıl kullanıyorsun, bizim için iyi mi?'],
  'travel-experiences': ['Seyahat deneyimleri', 'Gezdiğin yerlerle ilgili hikâyelerini paylaş.'],
  'success-and-failure': ['Başarı ve başarısızlık', 'Başarıların ve hatalardan ders çıkarmak hakkında konuş.'],
  'money-and-happiness': ['Para ve mutluluk', 'Para mutluluk getirir mi?'],
  'online-education': ['Online eğitim', 'Online dersler mi, sınıftaki dersler mi?'],
  'friendship-and-relationships': ['Arkadaşlık ve ilişkiler', 'İyi bir arkadaş nasıl olur? Arkadaşlıklar nasıl değişir?'],
  'work-life-balance': ['İş-yaşam dengesi', 'İşini ya da dersini boş zamanınla nasıl dengeliyorsun?'],
  // B2 (yeni)
  'the-future-of-ai': ['Yapay zekânın geleceği', 'Yapay zekâ hayatımızı nasıl değiştirecek?'],
  'privacy-in-the-digital-age': ['Dijital çağda mahremiyet', 'Verilerin kimin elinde, endişelenmeli miyiz?'],
  'the-future-of-work': ['İşin geleceği', 'Uzaktan çalışma, otomasyon ve yarının meslekleri.'],
  'humans-vs-technology': ['İnsan ve teknoloji', 'Cihazlarımıza fazla mı bağımlıyız?'],
  'consumerism-and-modern-life': ['Tüketim kültürü ve modern hayat', 'Fazla mı alışveriş yapıyoruz? Reklamlar ve çevre.'],
  'mental-health-in-modern-society': ['Modern toplumda ruh sağlığı', 'Stres, iyi oluş ve ruh sağlığı üzerine konuşmak.'],
  'should-we-colonize-mars': ["Mars'a yerleşmeli miyiz?", "Mars'a gitmek bu maliyete değer mi?"],
};

const LEVELS = Object.keys(AI_TOPICS);

// Kartlarda ve sohbet ekranında gösterilecek alanlar (senaryo/ilk mesaj gizli kalır).
const publicTopics = (level) =>
  (AI_TOPICS[level] ?? []).map(({ slug, title, description, emoji }) => ({
    slug,
    title,
    description,
    titleTr: AI_TOPICS_TR[slug]?.[0] ?? null,
    descriptionTr: AI_TOPICS_TR[slug]?.[1] ?? null,
    emoji,
    suggestions: SUGGESTIONS[level]?.[slug] ?? [],
  }));

const findTopic = (level, slug) => (AI_TOPICS[level] ?? []).find((t) => t.slug === slug) ?? null;

module.exports = { AI_TOPICS, AI_TOPICS_TR, LEVELS, publicTopics, findTopic };

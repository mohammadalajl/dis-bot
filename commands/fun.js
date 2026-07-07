const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const cache = require('../utils/cache');
const helpers = require('../utils/helpers');
const https = require('https');

const roasts = [
  "You're not stupid; you just have bad luck thinking.",
  "If I wanted to kill myself, I'd climb your ego and jump to your IQ.",
  "You're so ugly, when you look in the mirror, your reflection looks away.",
  "Your secrets are safe with me. I never listen anyway.",
  "You're like a cloud. When you disappear, it's a beautiful day.",
  "I'd agree with you but then we'd both be wrong.",
  "You're proof that evolution can go in reverse.",
  "You bring everyone so much joy… when you leave.",
  "Somewhere out there, a tree is tirelessly producing oxygen for you. I think you owe it an apology.",
  "If my dog had a face like yours, I'd shave its butt and teach it to walk backwards.",
  "You're not a complete idiot, some parts are missing.",
  "I've seen salads more intimidating than you.",
  "You're the reason the gene pool needs a lifeguard.",
  "If you're going to be two-faced, at least make one of them pretty.",
  "You're so dense, light bends around you.",
  "Brains aren't everything. In your case, they're nothing.",
  "I'd tell you to go outside, but the sun doesn't want you either.",
  "You're like a software update. I see you, but I ignore you.",
  "You're so annoying, even your echo tells you to shut up.",
  "You're not pretty enough to be this dumb.",
];

const compliments = [
  "You're like a ray of sunshine on a cloudy day!",
  "You have a heart of gold!",
  "You're smarter than a fifth grader... and most adults too!",
  "You're the human equivalent of a puppy - pure joy!",
  "You have an infectious smile!",
  "You're more reliable than my Wi-Fi!",
  "You're a wonderful human being!",
  "You're so cool, even ice gets jealous!",
  "You're the main character in everyone's story!",
  "You have the spirit of a champion!",
  "You're a masterpiece!",
  "You're the reason some people believe in goodness!",
  "You glow differently!",
  "Your energy is unmatched!",
  "You're a walking green flag!",
  "You're so kind, even villains would spare you!",
  "You're literally the best thing since sliced bread!",
  "You have the aura of a protagonist!",
  "You're doing amazing, sweetie!",
  "You're a 10/10 human being!",
];

const jokes = [
  "Why don't scientists trust atoms? Because they make up everything!",
  "Why did the scarecrow win an award? He was outstanding in his field!",
  "What do you call a fake noodle? An impasta!",
  "Why don't eggs tell jokes? They'd crack each other up!",
  "What do you call a bear with no teeth? A gummy bear!",
  "Why did the math book look so sad? Because it had too many problems!",
  "What do you call a fish wearing a bowtie? Sofishticated!",
  "How does a penguin build its house? Igloos it together!",
  "Why did the bicycle fall over? Because it was two tired!",
  "What do you call a sleeping bull? A bull-dozer!",
  "Why couldn't the leopard play hide and seek? Because he was always spotted!",
  "What do you call a bear caught in the rain? A drizzily bear!",
  "How do you organize a space party? You planet!",
  "Why did the golfer wear two pairs of pants? In case he got a hole in one!",
  "What's orange and sounds like a parrot? A carrot!",
  "Why did the banana go to the doctor? Because it wasn't peeling well!",
  "What do you call an angry chef? A griddle!",
  "Why did the coffee file a police report? It got mugged!",
  "What do you call a pig that does karate? A pork chop!",
  "Why did the chicken join a band? Because it had drumsticks!",
];

const facts = [
  "Honey never spoils. Archaeologists found 3000-year-old honey in Egyptian tombs that was still edible!",
  "Octopuses have three hearts and blue blood.",
  "Bananas are berries, but strawberries aren't.",
  "A group of flamingos is called a 'flamboyance'.",
  "The Eiffel Tower can be 15 cm taller during summer due to thermal expansion.",
  "Wombat poop is cube-shaped to prevent it from rolling away.",
  "Cows have best friends and get stressed when separated.",
  "A day on Venus is longer than a year on Venus.",
  "The dot over the letters 'i' and 'j' is called a tittle.",
  "Butterflies taste with their feet.",
  "The shortest war in history lasted only 38 minutes.",
  "A jiffy is an actual unit of time: 1/100th of a second.",
  "There are more trees on Earth than stars in the Milky Way.",
  "A bolt of lightning contains enough energy to toast 100,000 slices of bread.",
  "Octopuses can change their skin texture to blend in with rocks and coral.",
  "The unicorn is the national animal of Scotland.",
  "You can hear a blue whale's heartbeat from over 2 miles away.",
  "The Twitter bird's name is Larry.",
  "A cloud can weigh over a million pounds.",
  "There's a species of jellyfish that is biologically immortal.",
];

const insults = [
  "May your day be as pleasant as you are.",
  "I've met rocks with more charisma than you.",
  "You're not the dumbest person alive, but you better hope they don't die.",
  "You're like a cloud — when you disappear, it's a beautiful day.",
  "You have the charm of a malfunctioning vending machine.",
  "I'd call you a tool, but that would imply you're useful.",
  "You're the human version of a typo.",
  "You're 50% of the reason bad things happen.",
  "You have the personality of a wet napkin.",
  "If brains were dynamite, you couldn't blow your nose.",
  "You're like a broken clock — wrong twice a day.",
  "You're the Wi-Fi of people — weak connection and nobody wants you.",
  "Even Google couldn't find a reason to like you.",
  "You're living proof that you can survive without a brain.",
  "Your energy is the reason 'do not disturb' signs exist.",
  "You're the loading screen of people.",
  "Your personality is like a demo version — limited and full of ads.",
  "You're the off-brand version of a person.",
  "Even Siri is tired of your questions.",
  "If you were any more basic, you'd be a starter pack.",
];

const advice = [
  "Drink more water. Your brain and skin will thank you.",
  "Don't take life too seriously. Nobody gets out alive anyway.",
  "If a friendship costs your peace, it's too expensive.",
  "You don't have to attend every argument you're invited to.",
  "Be the person you needed when you were younger.",
  "Your 20s are for making mistakes, not for having your life together.",
  "Sleep is not a luxury, it's a necessity.",
  "The best time to start was yesterday. The next best time is now.",
  "Don't set yourself on fire to keep others warm.",
  "Comparison is the thief of joy.",
  "It's okay to outgrow people who don't grow.",
  "You are not your worst mistake.",
  "Nobody is thinking about you as much as you think they are. Be free.",
  "If it won't matter in 5 years, don't spend more than 5 minutes being upset about it.",
  "Sometimes 'faking it till you make it' actually works.",
  "The people who mind don't matter, and the people who matter don't mind.",
  "Progress, not perfection.",
  "You can't pour from an empty cup. Take care of yourself first.",
  "Let go of who you think you're supposed to be and embrace who you are.",
  "Your current situation is not your final destination.",
];

const questions = [
  'It is certain.', 'It is decidedly so.', 'Without a doubt.',
  'Yes definitely.', 'You may rely on it.', 'As I see it, yes.',
  'Most likely.', 'Outlook good.', 'Yes.', 'Signs point to yes.',
  'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.',
  'Cannot predict now.', 'Concentrate and ask again.',
  "Don't count on it.", 'My reply is no.', 'My sources say no.',
  'Outlook not so good.', 'Very doubtful.',
];

const pickups = [
  "Are you a magician? Because whenever I look at you, everyone else disappears.",
  "Do you have a map? I keep getting lost in your eyes.",
  "If you were a vegetable, you'd be a cute-cumber.",
  "Are you Wi-Fi? Because I'm feeling a connection.",
  "Do you have a Band-Aid? I just scraped my knee falling for you.",
  "Is your name Google? Because you've got everything I've been searching for.",
  "Are you Australian? Because you meet all of my koala-fications.",
  "Are you a time traveler? Because I see you in my future.",
  "If you were a burger, you'd be the McGorgeous.",
  "Are you a campfire? Because you're hot and I want to be near you.",
  "Do you like Star Wars? Because Yoda one for me.",
  "Are you made of copper and tellurium? Because you're Cu-Te.",
  "Is your dad a baker? Because you're a cutie pie.",
  "Are you a parking ticket? Because you've got fine written all over you.",
  "Do you believe in love at first sight, or should I walk by again?",
];

const eightballResponses = [
  'It is certain.', 'It is decidedly so.', 'Without a doubt.',
  'Yes definitely.', 'You may rely on it.', 'As I see it, yes.',
  'Most likely.', 'Outlook good.', 'Yes.', 'Signs point to yes.',
  'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.',
  'Cannot predict now.', 'Concentrate and ask again.',
  "Don't count on it.", 'My reply is no.', 'My sources say no.',
  'Outlook not so good.', 'Very doubtful.',
];

const wouldYouRather = [
  ['Have the ability to fly', 'Be invisible'],
  ['Be able to read minds', 'Be able to time travel'],
  ['Live without music', 'Live without movies'],
  ['Always be cold', 'Always be hot'],
  ['Be super strong', 'Be super fast'],
  ['Speak all languages', 'Talk to animals'],
  ['Have unlimited food', 'Have unlimited money'],
  ['Be famous', 'Be rich'],
  ['Never have to sleep', 'Never have to eat'],
  ['Be 2 feet taller', 'Be 1 foot shorter'],
  ['Live in the ocean', 'Live in space'],
  ['Have a photographic memory', 'Be able to forget anything at will'],
  ['Be the funniest person in the room', 'Be the smartest person in the room'],
  ['Be able to teleport anywhere', 'Be able to time travel'],
  ['Have a million dollars', 'Save a stranger\'s life'],
  ['Be able to talk to your past self', 'Be able to talk to your future self'],
  ['Always tell the truth', 'Always lie'],
  ['Lose all your memories', 'Never be able to make new ones'],
  ['Live in a treehouse', 'Live in a submarine'],
  ['Have a pet dinosaur', 'Have a pet dragon'],
  ['Be able to stop time', 'Be able to rewind time'],
  ['Have infinite stamina', 'Have infinite strength'],
  ['Be the best player on a losing team', 'Be the worst player on a winning team'],
  ['Sleep 12 hours a day', 'Sleep 4 hours a day'],
  ['Be able to breathe underwater', 'Be able to fly'],
];

const topics = [
  'cats', 'dogs', 'pizza', 'sleep', 'money', 'love', 'life', 'coding',
  'gaming', 'music', 'movies', 'food', 'travel', 'weather',
];

function random(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const fun = [
  {
    name: 'snipe',
    aliases: ['s'],
    async execute(msg, args) {
      const data = cache.snipeCache.get(msg.channel.id);
      if (!data) return msg.channel.send({ embeds: [helpers.errorEmbed('Nothing to snipe in this channel!')] });

      const user = args[0] ? msg.mentions.users.first() : null;
      if (user && data.author.id !== user.id) return msg.channel.send({ embeds: [helpers.errorEmbed(`No sniped messages from ${user.username} in this channel.`)] });

      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setAuthor({ name: data.author.tag, iconURL: data.author.displayAvatarURL() })
        .setDescription(data.content || '*No text content*')
        .setFooter({ text: `Deleted in #${msg.channel.name}` })
        .setTimestamp(data.createdAt);

      if (data.attachments.length > 0) embed.setImage(data.attachments[0]);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'editsnipe',
    aliases: ['es'],
    async execute(msg, args) {
      const data = cache.editsnipeCache.get(msg.channel.id);
      if (!data) return msg.channel.send({ embeds: [helpers.errorEmbed('Nothing to editsnipe in this channel!')] });

      const user = args[0] ? msg.mentions.users.first() : null;
      if (user && data.author.id !== user.id) return msg.channel.send({ embeds: [helpers.errorEmbed(`No editsniped messages from ${user.username} in this channel.`)] });

      const embed = new EmbedBuilder()
        .setColor(0xFFA500)
        .setAuthor({ name: data.author.tag, iconURL: data.author.displayAvatarURL() })
        .addFields(
          { name: 'Before', value: data.oldContent || '*Empty*', inline: false },
          { name: 'After', value: data.newContent || '*Empty*', inline: false },
        )
        .setFooter({ text: `Edited in #${msg.channel.name}` })
        .setTimestamp(data.createdAt);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: '8ball',
    aliases: ['eightball', 'magicball', 'ask'],
    async execute(msg, args) {
      const question = args.join(' ');
      if (!question) return msg.channel.send({ embeds: [helpers.errorEmbed('Ask a question! Usage: `&8ball <question>`')] });

      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle('🎱 Magic 8-Ball')
        .addFields(
          { name: 'Question', value: question, inline: false },
          { name: 'Answer', value: random(eightballResponses), inline: false },
        )
        .setFooter({ text: `Asked by ${msg.author.username}` });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'roast',
    aliases: ['burn'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const roast = random(roasts);
      const text = target
        ? `${target}, ${roast}`
        : `${msg.author.username}, ${roast}`;

      const embed = new EmbedBuilder()
        .setColor(0xFF4500)
        .setTitle('🔥 Roast')
        .setDescription(`🔥 ${text}`)
        .setFooter({ text: 'oof' });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'compliment',
    aliases: ['wholesome'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const compliment = random(compliments);
      const text = target
        ? `${target}, ${compliment}`
        : `${msg.author.username}, ${compliment}`;

      const embed = new EmbedBuilder()
        .setColor(0xFF69B4)
        .setTitle('💖 Compliment')
        .setDescription(text);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'rate',
    aliases: ['rating'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;
      const score = helpers.random(0, 10);
      const emojis = ['😱', '💀', '😬', '😐', '🙂', '😊', '👍', '🔥', '💯', '✨', '🌟'];
      const stars = '⭐'.repeat(Math.max(1, Math.ceil(score / 2)));

      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle(`📊 Rating`)
        .setDescription(`I rate **${target.username}** **${score}/10**\n${stars} ${emojis[score]}`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'howgay',
    aliases: ['gayrate', 'gayscale'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;
      const percent = helpers.random(0, 100);
      const bar = '█'.repeat(Math.ceil(percent / 10)) + '░'.repeat(10 - Math.ceil(percent / 10));
      const flags = ['🏳️‍🌈', '🌈', '💖', '✨'];

      const embed = new EmbedBuilder()
        .setColor(0xFF69B4)
        .setTitle('🏳️‍🌈 Gay Meter')
        .setDescription(`**${target.username}** is **${percent}%** gay\n${bar} ${random(flags)}`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'simp',
    aliases: ['simprate', 'simpometer'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;
      const percent = helpers.random(0, 100);
      const bar = '█'.repeat(Math.ceil(percent / 10)) + '░'.repeat(10 - Math.ceil(percent / 10));
      const titles = ['Sigma', 'Chad', 'Normal', 'Kinda sus', 'Sussy', 'Simp', 'Mega Simp', 'Ultimate Simp', 'Lord of Simps'];

      const embed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle('👑 Simp Meter')
        .setDescription(`**${target.username}** is **${percent}%** simp\n${bar}\nRank: **${titles[Math.floor(percent / 12)]}**`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'pp',
    aliases: ['ppsize', 'dicksize'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;
      const size = helpers.random(1, 20);
      const pp = '='.repeat(Math.max(1, size - 2));
      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle('📏 PP Size')
        .setDescription(`**${target.username}**'s PP\n8${pp}D\n**${size}cm**`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'mock',
    aliases: ['mockify', 'spongebob'],
    async execute(msg, args) {
      const text = args.join(' ');
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&mock <text>`')] });

      const mocked = [...text].map((c, i) => i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join('');
      const embed = new EmbedBuilder()
        .setColor(0xFFD700)
        .setTitle('🧽 Mock')
        .setDescription(mocked);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'reverse',
    aliases: ['rev', 'backwards'],
    async execute(msg, args) {
      const text = args.join(' ');
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&reverse <text>`')] });

      const reversed = [...text].reverse().join('');
      const embed = new EmbedBuilder()
        .setColor(0x00BFFF)
        .setTitle('↩️ Reverse')
        .setDescription(reversed);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'clap',
    aliases: ['clapify'],
    async execute(msg, args) {
      const text = args.join(' ');
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&clap <text>`')] });

      const clapped = text.split(' ').join(' 👏 ');
      const embed = new EmbedBuilder()
        .setColor(0xFFD700)
        .setTitle('👏 Clap')
        .setDescription(`👏 ${clapped} 👏`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'pick',
    aliases: ['choose', 'which'],
    async execute(msg, args) {
      const text = args.join(' ');
      if (!text || !text.includes('|')) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&pick <option1> | <option2> | ...`')] });

      const options = text.split('|').map(s => s.trim()).filter(Boolean);
      if (options.length < 2) return msg.channel.send({ embeds: [helpers.errorEmbed('Need at least 2 options!')] });

      const chosen = random(options);
      const embed = new EmbedBuilder()
        .setColor(config.colors.success)
        .setTitle('🤔 I Choose')
        .setDescription(`**${chosen}**`)
        .setFooter({ text: `Picked from ${options.length} options` });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'wouldyourather',
    aliases: ['wyr'],
    async execute(msg, args) {
      const pair = random(wouldYouRather);
      const embed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle('🤷 Would You Rather')
        .setDescription(`**Option 1:** ${pair[0]}\n**Option 2:** ${pair[1]}`)
        .setFooter({ text: `${msg.author.username} — react with 1️⃣ or 2️⃣` });

      const botMsg = await msg.channel.send({ embeds: [embed] });
      await botMsg.react('1️⃣');
      await botMsg.react('2️⃣');
    },
  },
  {
    name: 'joke',
    aliases: ['jokes', 'laugh'],
    async execute(msg, args) {
      const joke = random(jokes);
      const embed = new EmbedBuilder()
        .setColor(0xFFD700)
        .setTitle('😂 Joke')
        .setDescription(joke);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'fact',
    aliases: ['facts', 'randomfact'],
    async execute(msg, args) {
      const fact = random(facts);
      const embed = new EmbedBuilder()
        .setColor(0x00CED1)
        .setTitle('🧠 Random Fact')
        .setDescription(fact);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'insult',
    aliases: ['diss'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const insult = random(insults);
      const text = target
        ? `${target}, ${insult}`
        : `${msg.author.username}, ${insult}`;

      const embed = new EmbedBuilder()
        .setColor(0xDC143C)
        .setTitle('😤 Insult')
        .setDescription(text);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'advice',
    aliases: ['tip', 'lifetip'],
    async execute(msg, args) {
      const tip = random(advice);
      const embed = new EmbedBuilder()
        .setColor(0x32CD32)
        .setTitle('💡 Advice')
        .setDescription(`"${tip}"`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'pickupline',
    aliases: ['pickup', 'rizz'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const line = random(pickups);
      const text = target
        ? `${target}, ${line}`
        : `${msg.author.username}, ${line}`;

      const embed = new EmbedBuilder()
        .setColor(0xFF69B4)
        .setTitle('💌 Pickup Line')
        .setDescription(text);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'vaporwave',
    aliases: ['aesthetic', 'vw'],
    async execute(msg, args) {
      const text = args.join(' ');
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&vaporwave <text>`')] });

      const vaporwaved = [...text].map(c => c === ' ' ? '   ' : ` ${c}`).join('').trim();
      const embed = new EmbedBuilder()
        .setColor(0xFF00FF)
        .setTitle('🌆 Vaporwave')
        .setDescription(`\`\`\`\n${vaporwaved}\n\`\`\``);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'emojify',
    aliases: ['emoji'],
    async execute(msg, args) {
      const text = args.join(' ').toLowerCase();
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&emojify <text>`')] });

      const letters = {
        a: '🇦', b: '🇧', c: '🇨', d: '🇩', e: '🇪', f: '🇫', g: '🇬',
        h: '🇭', i: '🇮', j: '🇯', k: '🇰', l: '🇱', m: '🇲', n: '🇳',
        o: '🇴', p: '🇵', q: '🇶', r: '🇷', s: '🇸', t: '🇹', u: '🇺',
        v: '🇻', w: '🇼', x: '🇽', y: '🇾', z: '🇿', 0: '0️⃣', 1: '1️⃣',
        2: '2️⃣', 3: '3️⃣', 4: '4️⃣', 5: '5️⃣', 6: '6️⃣', 7: '7️⃣',
        8: '8️⃣', 9: '9️⃣', '?': '❓', '!': '❗', '.': '⏺️', ',': '⏸️',
        ' ': '  ',
      };

      const result = [...text].map(c => letters[c] || c).join(' ');
      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle('🔤 Emojified')
        .setDescription(result);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'dadjoke',
    aliases: ['dadjokes', 'daddyjoke'],
    async execute(msg, args) {
      const dadJokes = [
        "I'm reading a book on anti-gravity. It's impossible to put down!",
        "What do you call a fish with no eyes? A fsh.",
        "Why don't skeletons fight each other? They don't have the guts.",
        "What do you call a factory that makes okay products? A satisfactory.",
        "I used to play piano by ear, but now I use my hands.",
        "Why did the bicycle fall over? It was two-tired.",
        "How does a penguin build its house? Igloos it together.",
        "I told my wife she should embrace her mistakes. She gave me a hug.",
        "What do you call cheese that isn't yours? Nacho cheese.",
        "Why did the scarecrow win an award? He was outstanding in his field.",
        "I'm on a seafood diet. I see food and I eat it.",
        "What do you call a can opener that doesn't work? A can't opener.",
        "I would tell you a construction joke, but I'm still working on it.",
        "What do you call a snowman with a six-pack? An abdominal snowman!",
        "I got my daughter a fridge for her birthday. I can't wait to see her face light up when she opens it.",
        "How do you make holy water? You boil the hell out of it.",
        "What's the best thing about Switzerland? I don't know, but the flag is a big plus.",
        "Why did the math book look so sad? Because it had too many problems.",
        "What do you call a bear with no teeth? A gummy bear.",
        "I'm friends with all electricians. We have great current connections!",
      ];
      const embed = new EmbedBuilder()
        .setColor(0xFFD700)
        .setTitle('👨 Random Dad Joke')
        .setDescription(`"${random(dadJokes)}"`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'topic',
    aliases: ['randomtopic', 'talkabout'],
    async execute(msg, args) {
      const topic = random(topics);

      const prompts = [
        `What's your favorite thing about **${topic}**?`,
        `If you could change one thing about **${topic}**, what would it be?`,
        `What was your best experience with **${topic}**?`,
        `Describe **${topic}** in three words.`,
        `What's an unpopular opinion you have about **${topic}**?`,
        `If **${topic}** were a person, what would they be like?`,
        `What's the most underrated thing about **${topic}**?`,
        `Would you rather be an expert in **${topic}** or never experience it again?`,
      ];

      const embed = new EmbedBuilder()
        .setColor(0x00CED1)
        .setTitle('💬 Random Topic')
        .setDescription(`**${random(prompts)}**`)
        .setFooter({ text: `Suggested by ${msg.author.username}` });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'coin',
    aliases: ['toss'],
    async execute(msg, args) {
      const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
      const emoji = result === 'Heads' ? '👑' : '🌊';
      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle('🪙 Coin Flip')
        .setDescription(`${emoji} **${result}**!`);

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'emojirain',
    aliases: ['rain', 'emojispam'],
    async execute(msg, args) {
      const emojis = ['🍀', '🎉', '💖', '🌟', '🔥', '✨', '🎊', '💯', '🌈', '⭐', '💫', '🌸'];
      const e = args[0] || random(emojis);
      const lines = Array.from({ length: 5 }, () => Array.from({ length: 10 }, () => e).join('')).join('\n');
      const embed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle('🌧️ Emoji Rain')
        .setDescription(lines);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'quote',
    aliases: ['quotemessage'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      if (!target) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&quote @user [message]`')] });

      let text = args.slice(1).join(' ');
      if (!text) {
        const messages = await msg.channel.messages.fetch({ limit: 20 });
        const found = messages.find(m => m.author.id === target.id && m.id !== msg.id);
        if (found) text = found.content;
        else return msg.channel.send({ embeds: [helpers.errorEmbed('No recent messages from that user found.')] });
      }

      const embed = new EmbedBuilder()
        .setColor(0x808080)
        .setAuthor({ name: target.tag, iconURL: target.displayAvatarURL() })
        .setDescription(`"${text}"`)
        .setFooter({ text: `Quoted by ${msg.author.username}` });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'baddie',
    aliases: ['goth', 'gothgirl'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;

      const fallbackGifs = [
        'https://cdn.nekos.life/neko/neko_196.jpg',
        'https://cdn.nekos.life/neko/neko_197.jpg',
        'https://cdn.nekos.life/neko/neko_198.jpg',
        'https://cdn.nekos.life/neko/neko_199.jpg',
        'https://cdn.nekos.life/neko/neko_200.jpg',
      ];

      let gifUrl = null;
      try {
        const data = await new Promise((resolve, reject) => {
          https.get('https://nekos.life/api/v2/img/neko', res => {
            let d = '';
            res.on('data', c => d += c);
            res.on('end', () => { try { resolve(JSON.parse(d).url); } catch { reject(); } });
          }).on('error', reject);
        });
        if (data) gifUrl = data;
      } catch {}

      if (!gifUrl) gifUrl = random(fallbackGifs);

      const captions = [
        `**${target.username}** is serving dark energy 🖤`,
        `**${target.username}** is giving major goth vibes 🦇`,
        `**${target.username}** is a certified baddie 🔥`,
        `**${target.username}** woke up and chose darkness ⚫`,
        `**${target.username}** is too hot to handle 🥀`,
        `**${target.username}** is the queen of the night 👑`,
        `**${target.username}** is dripping in black lipstick 💋`,
        `**${target.username}** is that spooky baddie 🕸️`,
      ];

      const embed = new EmbedBuilder()
        .setColor(0x2C0E3A)
        .setTitle('🦇 Baddie')
        .setDescription(random(captions))
        .setImage(gifUrl)
        .setFooter({ text: `&baddie | requested by ${msg.author.username}` });

      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'femboy',
    aliases: ['femboi', 'fb'],
    async execute(msg, args) {
      const target = msg.mentions.users.first() || msg.author;

      const fallbackGifs = [
        'https://cdn.nekos.life/neko/neko_191.jpg',
        'https://cdn.nekos.life/neko/neko_192.jpg',
        'https://cdn.nekos.life/neko/neko_193.jpg',
        'https://cdn.nekos.life/neko/neko_194.jpg',
        'https://cdn.nekos.life/neko/neko_195.jpg',
      ];

      let gifUrl = null;
      try {
        const data = await new Promise((resolve, reject) => {
          https.get('https://nekos.life/api/v2/img/neko', res => {
            let d = '';
            res.on('data', c => d += c);
            res.on('end', () => { try { resolve(JSON.parse(d).url); } catch { reject(); } });
          }).on('error', reject);
        });
        if (data) gifUrl = data;
      } catch {}

      if (!gifUrl) gifUrl = random(fallbackGifs);

      const captions = [
        `**${target.username}** is giving major femboy energy 🎀`,
        `**${target.username}** is the cutest femboy ever ✨`,
        `**${target.username}** is breaking gender norms 👑`,
        `**${target.username}** is serving looks and thigh highs 🦵`,
        `**${target.username}** is too adorable 🥺`,
        `**${target.username}** is living their best life 💖`,
        `**${target.username}** is the ultimate femboy 💅`,
        `**${target.username}** is cute and they know it 🌸`,
      ];

      const embed = new EmbedBuilder()
        .setColor(0xFFB6C1)
        .setTitle('🎀 Femboy')
        .setDescription(random(captions))
        .setImage(gifUrl)
        .setFooter({ text: `&femboy | requested by ${msg.author.username}` });

      msg.channel.send({ embeds: [embed] });
    },
  },
];

module.exports = fun;

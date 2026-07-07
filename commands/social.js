const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const https = require('https');

const SFW_API = [
  action => `https://api.otakugifs.xyz/gif?reaction=${action}`,
  action => `https://nekos.life/api/v2/img/${action}`,
  action => `https://api.purrbot.site/v2/img/sfw/${action}/gif`,
];

const altActions = {
  kill: ['punch', 'slap'],
  fuck: ['kiss', 'cuddle'],
};

function tryFetch(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const gifUrl = parsed.url || parsed.link || null;
          resolve(gifUrl);
        } catch { resolve(null); }
      });
    }).on('error', () => resolve(null));
  });
}

async function fetchGif(action) {
  const actionsToTry = [action, ...(altActions[action] || [])];
  for (const act of actionsToTry) {
    for (const buildUrl of SFW_API) {
      const url = buildUrl(act);
      const result = await tryFetch(url);
      if (result) return result;
    }
  }
  return null;
}

const actions = {
  hug:     { emoji: '🤗', text: (a, t) => `**${a}** hugs **${t}** tightly! 🤗`, self: 'hugs themselves... lonely? 🥺' },
  pat:     { emoji: '🖐️', text: (a, t) => `**${a}** pats **${t}** on the head 🖐️`, self: 'pats themselves... headpats for me! 🥹' },
  kiss:    { emoji: '😘', text: (a, t) => `**${a}** kisses **${t}**! 😘💕`, self: 'kisses themselves... quite flexible! 🤸' },
  slap:    { emoji: '✋', text: (a, t) => `**${a}** slaps **${t}** across the face! ✋😲`, self: 'slaps themselves... why?! 😱' },
  cuddle:  { emoji: '🫂', text: (a, t) => `**${a}** cuddles **${t}** warmly 🫂💕`, self: 'cuddles themselves... cozy! 🥰' },
  punch:   { emoji: '👊', text: (a, t) => `**${a}** punches **${t}**! 👊💥`, self: 'punches themselves... the ultimate combo! 😵' },
  lick:    { emoji: '👅', text: (a, t) => `**${a}** licks **${t}**! 👅😋`, self: 'licks themselves... yum? 🤔' },
  bite:    { emoji: '🦷', text: (a, t) => `**${a}** bites **${t}** gently! 🦷`, self: 'bites themselves... ouch! 🩹' },
  highfive:{ emoji: '🖐️', text: (a, t) => `**${a}** high-fives **${t}**! 🖐️✨`, self: 'high-fives themself... awkward! 😅' },
  poke:    { emoji: '👉', text: (a, t) => `**${a}** pokes **${t}**! 👈😏`, self: 'pokes themselves... hello? 📞' },
  wave:    { emoji: '👋', text: (a, t) => `**${a}** waves at **${t}**! 👋`, self: 'waves at everyone! 👋😊' },
  dance:   { emoji: '💃', text: (a, t) => `**${a}** dances with **${t}**! 💃🕺`, self: 'is busting a move! 💃🎶' },
  blush:   { emoji: '😊', text: (a, t) => `**${a}** blushes at **${t}**... 😊💖`, self: 'is blushing! 😊💕' },
  bonk:    { emoji: '🔨', text: (a, t) => `**${a}** bonks **${t}** on the head! 🔨💢`, self: 'bonks themselves... horny jail! 🚔' },
  smug:    { emoji: '😏', text: (a, t) => `**${a}** gives **${t}** a smug look... 😏`, self: 'is feeling smug! 😏✨' },
  stare:   { emoji: '👀', text: (a, t) => `**${a}** stares at **${t}**... 👀`, self: 'stares into the void... 👀🌌' },
  nom:     { emoji: '🍽️', text: (a, t) => `**${a}** noms on **${t}**! 🍽️😋`, self: 'noms on some food! 🍽️😋' },
  yeet:    { emoji: '🚀', text: (a, t) => `**${a}** yeets **${t}** into the sun! ☀️🚀`, self: 'yeets themselves away! 🌠' },
  handhold:{ emoji: '🤝', text: (a, t) => `**${a}** holds hands with **${t}**... so lewd! 🤝😳`, self: 'holds their own hand! 🥹' },
  handshake:{ emoji: '🤝', text: (a, t) => `**${a}** shakes hands with **${t}**! 🤝`, self: 'shakes hands with... themself? 😅' },
  facepalm:{ emoji: '🤦', text: (a, t) => `**${a}** facepalms at **${t}**... 🤦`, self: 'facepalms... smh 🤦' },
  shrug:   { emoji: '🤷', text: (a, t) => `**${a}** shrugs at **${t}**... 🤷`, self: 'shrugs... idk 🤷' },
  boop:    { emoji: '👉', text: (a, t) => `**${a}** boops **${t}**'s nose! 👉👈`, self: 'boops themselves on the nose! 🥴' },
  nuzzle:  { emoji: '🥺', text: (a, t) => `**${a}** nuzzles **${t}**! 🥺💕`, self: 'nuzzles into a pillow... comfy! 🛏️' },
  wink:    { emoji: '😉', text: (a, t) => `**${a}** winks at **${t}**! 😉💫`, self: 'winks... smooth! 😉' },
  glomp:   { emoji: '💨', text: (a, t) => `**${a}** glomps **${t}**! 💨💥`, self: 'glomp... nothing there! 💨' },
  bully:   { emoji: '😈', text: (a, t) => `**${a}** bullies **${t}**! 😈`, self: 'bullies... nobody! 😤' },
  tickle:  { emoji: '😂', text: (a, t) => `**${a}** tickles **${t}**! 😂`, self: 'tickles themselves... hehe! 😄' },
  kill:    { emoji: '🔪', text: (a, t) => `**${a}** kills **${t}**! 🔪💀`, self: 'commits sudoku... wait no! 💀' },
  fuck:    { emoji: '🔞', text: (a, t) => `**${a}** fucks **${t}**! 🔞💦`, self: 'fucks themselves... impressive! 🍆' },
};

const socialCmds = [];

for (const [name, action] of Object.entries(actions)) {
  socialCmds.push({
    name,
    aliases: [],
    async execute(msg, args) {
      const mention = msg.mentions.users.first();
      const target = mention && mention.id !== msg.author.id ? mention : null;

      const title = target
        ? action.text(msg.author.username, target.username)
        : `${msg.author.username} ${action.self}`;

      const embed = new EmbedBuilder()
        .setTitle(`${action.emoji} ${name.charAt(0).toUpperCase() + name.slice(1)}`)
        .setDescription(title)
        .setColor(config.colors.info)
        .setFooter({ text: `&${name}` });

      const gifUrl = await fetchGif(name);
      if (gifUrl) embed.setImage(gifUrl);

      msg.channel.send({ embeds: [embed] });
    },
  });
}

module.exports = socialCmds;

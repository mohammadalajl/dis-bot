const { Client, GatewayIntentBits, ActivityType, Collection, Events } = require('discord.js');
const config = require('./config.json');
const db = require('./database');
const cache = require('./utils/cache');

const economyCmds = require('./commands/economy');
const gamesCmds = require('./commands/games');
const games2Cmds = require('./commands/games2');
const shopCmds = require('./commands/shop');
const utilityCmds = require('./commands/utility');
const adminCmds = require('./commands/admin');
const socialCmds = require('./commands/social');
const afkCmds = require('./commands/afk');
const funCmds = require('./commands/fun');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = new Collection();
const allCommands = [...economyCmds, ...gamesCmds, ...games2Cmds, ...shopCmds, ...utilityCmds, ...adminCmds, ...socialCmds, ...afkCmds, ...funCmds];
for (const cmd of allCommands) {
  commands.set(cmd.name, cmd);
  for (const alias of (cmd.aliases || [])) {
    commands.set(alias, cmd);
  }
}

// --- Spam Protection ---
const spamTracker = new Map(); // guildId -> Map<userId, { count, timer }>

const SPAM_THRESHOLD = 5;       // messages
const SPAM_WINDOW = 3000;       // ms
const MUTE_DURATION = 600_000;  // 10 min

function resetSpamCount(guildId, userId) {
  const guild = spamTracker.get(guildId);
  if (!guild) return;
  guild.delete(userId);
}

function checkSpam(message) {
  if (!message.guild) return;
  if (message.member?.permissions?.has('ManageMessages')) return; // skip mods/admins

  const guildId = message.guild.id;
  const userId = message.author.id;

  if (!spamTracker.has(guildId)) spamTracker.set(guildId, new Map());
  const guild = spamTracker.get(guildId);

  if (!guild.has(userId)) {
    guild.set(userId, { count: 0, timer: null });
  }

  const entry = guild.get(userId);
  entry.count++;

  if (entry.timer) clearTimeout(entry.timer);
  entry.timer = setTimeout(() => resetSpamCount(guildId, userId), SPAM_WINDOW);

  if (entry.count >= SPAM_THRESHOLD) {
    // Apply 10 min timeout
    const member = message.member;
    if (member && member.moderatable) {
      member.timeout(MUTE_DURATION, 'Auto-spam protection')
        .then(() => {
          message.channel.send(`🔇 ${message.author}, you've been muted for 10 minutes for spamming.`)
            .catch(() => {});
        })
        .catch(() => {});
    }
    resetSpamCount(guildId, userId);
  }
}
// -----------------------

// --- Snipe Cache ---
client.on(Events.MessageDelete, message => {
  if (message.author?.bot) return;
  cache.snipeCache.set(message.channel.id, {
    content: message.content || '',
    author: message.author,
    attachments: [...(message.attachments?.values() || [])].map(a => a.url),
    createdAt: Date.now(),
  });
});

client.on(Events.MessageUpdate, (oldMessage, newMessage) => {
  if (oldMessage.author?.bot) return;
  if (oldMessage.content === newMessage.content) return;
  cache.editsnipeCache.set(oldMessage.channel.id, {
    oldContent: oldMessage.content || '',
    newContent: newMessage.content || '',
    author: oldMessage.author,
    createdAt: Date.now(),
  });
});
// -----------------------

client.on('error', err => console.error('Client error:', err));

client.once('clientReady', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  client.user.setActivity(`&help | ${allCommands.length} commands`, { type: ActivityType.Playing });
});

function parseArgs(content) {
  const parts = content.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  return parts.map(p => p.replace(/^"(.*)"$/, '$1'));
}

client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.guild) return;

  // Run spam check on every message
  checkSpam(message);

  // --- AFK System ---
  // 1. Remove AFK if user sends any message
  const userAfk = db.getAfk(message.author.id, message.guild.id);
  if (userAfk) {
    db.removeAfk(message.author.id, message.guild.id);
    message.channel.send(`👋 Welcome back ${message.author}, I've removed your AFK!`).catch(() => {});
  }

  // 2. Check if any mentioned user is AFK
  for (const mentioned of message.mentions.users.values()) {
    if (mentioned.bot || mentioned.id === message.author.id) continue;
    const afk = db.getAfk(mentioned.id, message.guild.id);
    if (afk) {
      const elapsed = Math.floor((Date.now() / 1000) - afk.since);
      const mins = Math.floor(elapsed / 60);
      const hrs = Math.floor(mins / 60);
      const timeStr = hrs > 0 ? `${hrs}h ${mins % 60}m ago` : mins > 0 ? `${mins}m ago` : 'just now';
      message.channel.send(
        `💤 **${mentioned.username}** is AFK (${timeStr})\n**Reason:** ${afk.reason}`
      ).catch(() => {});
      break; // only notify about the first AFK mention
    }
  }
  // ------------------

  if (!message.content.startsWith('&')) return;

  const args = parseArgs(message.content.slice(1));
  const commandName = args.shift()?.toLowerCase();
  if (!commandName) return;

  const cmd = commands.get(commandName);
  if (!cmd) return;

  try {
    await cmd.execute(message, args);
  } catch (err) {
    console.error(`Error executing ${commandName}:`, err);
    message.channel.send('❌ An error occurred while executing that command.').catch(() => {});
  }
});

process.on('SIGINT', () => { console.log('\nShutting down...'); db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });

const token = process.env.DISCORD_TOKEN || config.token;
if (!token) {
  console.error('No token found! Set DISCORD_TOKEN env var or add token to config.json');
  process.exit(1);
}
client.login(token);

const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');
const registry = require('./registry');

const utility = [
  {
    name: 'help',
    aliases: ['commands', 'cmds'],
    async execute(msg, args) {
      // Per-command help
      if (args.length > 0) {
        const search = args[0].toLowerCase();
        const entry = registry.find(r => r.name === search || r.aliases.includes(search));
        if (!entry) {
          return msg.channel.send(`❌ Command \`${search}\` not found. Do \`&help\` for all commands.`);
        }
        const embed = new EmbedBuilder()
          .setTitle(`📖 Help: &${entry.name}`)
          .setColor(config.colors.info)
          .addFields(
            { name: 'Description', value: entry.description, inline: false },
            { name: 'Usage', value: entry.usage, inline: false },
            { name: 'Category', value: entry.category, inline: true },
            { name: 'Aliases', value: entry.aliases.length > 0 ? entry.aliases.map(a => `\`&${a}\``).join(', ') : 'None', inline: true },
          )
          .setFooter({ text: 'Gamble responsibly!' });
        return msg.channel.send({ embeds: [embed] });
      }

      const embed = new EmbedBuilder()
        .setTitle('🎰 Gambling Bot Commands (Prefix: &)')
        .setColor(0xFFD700)
        .setDescription('Use `&help <command>` for detailed info about a command.');

      const categories = {};
      for (const entry of registry) {
        if (!categories[entry.category]) categories[entry.category] = [];
        categories[entry.category].push(entry.name);
      }

      for (const [cat, cmds] of Object.entries(categories)) {
        const vals = cmds.map(c => `\`&${c}\``).join(' ');
        embed.addFields({ name: cat, value: vals, inline: false });
      }

      embed.setFooter({ text: 'Gamble responsibly!' });
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'stats',
    aliases: ['statistics'],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const inv = db.getInventory(userId);
      const embed = new EmbedBuilder()
        .setTitle(`📊 ${msg.author.username}'s Stats`).setColor(config.colors.info).setThumbnail(msg.author.displayAvatarURL())
        .addFields(
          { name: '💵 Wallet', value: helpers.formatMoney(data.wallet), inline: true },
          { name: '🏦 Bank', value: `${helpers.formatMoney(data.bank)} / ${helpers.formatMoney(data.bank_max)}`, inline: true },
          { name: '📊 Net Worth', value: helpers.formatMoney(data.wallet + data.bank), inline: true },
          { name: '📈 Total Earned', value: helpers.formatMoney(data.total_earned || 0), inline: true },
          { name: '📉 Total Lost', value: helpers.formatMoney(data.total_lost || 0), inline: true },
          { name: '🎯 Win Rate', value: data.total_earned + data.total_lost > 0 ? `${Math.round((data.total_earned / (data.total_earned + data.total_lost)) * 100)}%` : 'N/A', inline: true },
          { name: '📅 Daily Streak', value: `${data.daily_streak || 0} days`, inline: true },
          { name: '🎒 Items', value: `${inv.length}`, inline: true },
          { name: '🃏 Blackjack Wins', value: `${data.blackjack_wins || 0}`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'about',
    aliases: ['botinfo', 'info', 'author'],
    async execute(msg, args) {
      const totalUsers = msg.client.users.cache.size;
      const totalGuilds = msg.client.guilds.cache.size;
      const totalCommands = registry.length;
      const uptime = process.uptime();
      const days = Math.floor(uptime / 86400);
      const hours = Math.floor((uptime % 86400) / 3600);
      const minutes = Math.floor((uptime % 3600) / 60);
      const uptimeStr = `${days}d ${hours}h ${minutes}m`;

      let owner = 'Unknown';
      try {
        const app = await msg.client.application.fetch();
        if (app.owner) {
          owner = app.owner.tag || app.owner.username || 'Unknown';
        }
      } catch {}

      const embed = new EmbedBuilder()
        .setTitle('🤖 About Gambling Bot')
        .setColor(config.colors.info)
        .setThumbnail(msg.client.user.displayAvatarURL())
        .addFields(
          { name: '👑 Owner', value: owner, inline: true },
          { name: '⚙️ Version', value: '2.0.0', inline: true },
          { name: '📦 Commands', value: `${totalCommands}`, inline: true },
          { name: '🖥️ Servers', value: `${totalGuilds}`, inline: true },
          { name: '👥 Users', value: `${totalUsers}`, inline: true },
          { name: '⏱️ Uptime', value: uptimeStr, inline: true },
          { name: '💾 Database', value: 'SQLite (better-sqlite3)', inline: true },
          { name: '📚 Library', value: 'discord.js v14', inline: true },
        )
        .setFooter({ text: 'Made with ❤️' });
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'leaderboard',
    aliases: ['lb', 'top'],
    async execute(msg, args) {
      const top = db.getLeaderboard(10);
      if (top.length === 0) return msg.channel.send({ embeds: [helpers.simpleEmbed('🏆 Leaderboard', 'No data yet!', config.colors.economy)] });

      const embed = new EmbedBuilder().setTitle('🏆 Leaderboard').setColor(0xFFD700);
      let desc = '';
      for (let i = 0; i < top.length; i++) {
        const entry = top[i];
        let user;
        try { user = await msg.client.users.fetch(entry.user_id); } catch (_) { user = null; }
        const name = user ? user.username : `Unknown (${entry.user_id.slice(0, 6)})`;
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`;
        desc += `${medal} ${name} — ${helpers.formatMoney(entry.net_worth)}\n`;
      }
      embed.setDescription(desc);
      msg.channel.send({ embeds: [embed] });
    },
  },
];

module.exports = utility;

const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');

function getAmount(arg) {
  if (!arg) return null;
  const n = parseInt(arg.replace(/[,kKmMbB]/g, m => ({ k: '000', m: '000000', b: '000000000' })[m.toLowerCase()] || ''));
  return isNaN(n) ? null : n;
}

async function resolveMember(msg, userId) {
  try { return await msg.guild.members.fetch(userId); } catch { return null; }
}

const admin = [
  // ===== BAN =====
  {
    name: 'ban',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.BanMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Ban Members` permission.')] });
      const user = msg.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!user) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&ban @user [reason]`')] });

      const member = await resolveMember(msg, user.id);
      if (member && !member.bannable) return msg.channel.send({ embeds: [helpers.errorEmbed('I cannot ban that user.')] });

      await msg.guild.members.ban(user.id, { reason });
      const embed = new EmbedBuilder()
        .setTitle('🔨 Ban').setColor(config.colors.error)
        .setDescription(`${user.tag} was banned.`)
        .addFields({ name: 'Reason', value: reason, inline: false }, { name: 'Moderator', value: msg.author.tag, inline: true });
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== KICK =====
  {
    name: 'kick',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.KickMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Kick Members` permission.')] });
      const user = msg.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!user) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&kick @user [reason]`')] });

      const member = await resolveMember(msg, user.id);
      if (!member || !member.kickable) return msg.channel.send({ embeds: [helpers.errorEmbed('I cannot kick that user.')] });

      await member.kick(reason);
      const embed = new EmbedBuilder()
        .setTitle('👢 Kick').setColor(config.colors.error)
        .setDescription(`${user.tag} was kicked.`)
        .addFields({ name: 'Reason', value: reason, inline: false }, { name: 'Moderator', value: msg.author.tag, inline: true });
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== MUTE =====
  {
    name: 'mute',
    aliases: ['timeout'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator) && !msg.member.roles.cache.some(r => r.name.toLowerCase() === 'owner')) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission or `owner` role.')] });
      if (!msg.guild.members.me.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('Bot is missing `Moderate Members` permission.')] });
      const user = msg.mentions.users.first();
      const timeStr = args[1];
      const reason = args.slice(2).join(' ') || 'No reason provided';

      if (!user || !timeStr) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&mute @user <time> [reason]`\nTime: 10s, 5m, 2h, 1d')] });

      const member = await resolveMember(msg, user.id);
      if (!member) return msg.channel.send({ embeds: [helpers.errorEmbed('User not found in this server.')] });
      if (!member.moderatable) return msg.channel.send({ embeds: [helpers.errorEmbed('I cannot mute that user. Their highest role is above or equal to mine.')] });

      const match = timeStr.match(/^(\d+)(s|m|h|d)$/);
      if (!match) return msg.channel.send({ embeds: [helpers.errorEmbed('Invalid time format. Use e.g. 10s, 5m, 2h, 1d')] });

      const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
      const ms = parseInt(match[1]) * mult[match[2]];
      if (ms > 2419200000) return msg.channel.send({ embeds: [helpers.errorEmbed('Timeout cannot exceed 28 days.')] });

      await member.timeout(ms, reason);
      db.addMuted(user.id, msg.guild.id, Date.now() + ms);
      const embed = new EmbedBuilder()
        .setTitle('🔇 Mute').setColor(config.colors.error)
        .setDescription(`${user.tag} was muted for **${timeStr}**.`)
        .addFields({ name: 'Reason', value: reason, inline: false }, { name: 'Moderator', value: msg.author.tag, inline: true });
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== UNMUTE =====
  {
    name: 'unmute',
    aliases: ['untimeout'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator) && !msg.member.roles.cache.some(r => r.name.toLowerCase() === 'owner')) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission or `owner` role.')] });
      if (!msg.guild.members.me.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('Bot is missing `Moderate Members` permission.')] });
      const user = msg.mentions.users.first();
      if (!user) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&unmute @user`')] });

      const member = await resolveMember(msg, user.id);
      if (!member) return msg.channel.send({ embeds: [helpers.errorEmbed('User not found in this server.')] });

      await member.timeout(null);
      db.removeMuted(user.id, msg.guild.id);
      const embed = new EmbedBuilder().setTitle('🔊 Unmute').setColor(config.colors.success).setDescription(`${user.tag} was unmuted.`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== UNMUTE ALL =====
  {
    name: 'unmuteall',
    aliases: ['untimeoutall'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator) && !msg.member.roles.cache.some(r => r.name.toLowerCase() === 'owner')) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission or `owner` role.')] });
      if (!msg.guild.members.me.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('Bot is missing `Moderate Members` permission.')] });

      const mutedList = db.getMutedInGuild(msg.guild.id);
      if (mutedList.length === 0) return msg.channel.send({ embeds: [helpers.simpleEmbed('🔊 Unmute All', 'No muted users found in database.', config.colors.success)] });

      let success = 0;
      for (const entry of mutedList) {
        try {
          const member = await resolveMember(msg, entry.user_id);
          if (member && member.moderatable) {
            await member.timeout(null);
          }
          db.removeMuted(entry.user_id, msg.guild.id);
          success++;
        } catch {}
      }

      const embed = new EmbedBuilder()
        .setTitle('🔊 Unmute All').setColor(config.colors.success)
        .setDescription(`Processed **${success}**/${mutedList.length} users.`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== CLEAR =====
  {
    name: 'clear',
    aliases: ['purge', 'delete'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Messages` permission.')] });
      const amount = parseInt(args[0]);
      if (!amount || amount < 1 || amount > 100) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&clear <1-100>`')] });

      const messages = await msg.channel.messages.fetch({ limit: amount });
      await msg.channel.bulkDelete(messages, true);
      const reply = await msg.channel.send({ embeds: [helpers.successEmbed(`Deleted **${messages.size}** messages.`)] });
      setTimeout(() => reply.delete().catch(() => {}), 3000);
    },
  },
  // ===== WARN =====
  {
    name: 'warn',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Moderate Members` permission.')] });
      const target = msg.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!target) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&warn @user [reason]`')] });

      const data = db.getOrCreateUser(target.id);
      const warnings = data.warnings ? JSON.parse(data.warnings) : [];
      warnings.push({ reason, by: msg.author.id, at: Date.now() });
      db.updateUser(target.id, { warnings: JSON.stringify(warnings) });

      const embed = new EmbedBuilder()
        .setTitle('⚠️ Warning').setColor(0xFFA500)
        .setDescription(`${target} has been warned.`)
        .addFields(
          { name: 'Reason', value: reason, inline: false },
          { name: 'Warn #', value: `${warnings.length}`, inline: true },
          { name: 'Moderator', value: msg.author.tag, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== WARNINGS =====
  {
    name: 'warnings',
    aliases: ['warns'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Moderate Members` permission.')] });
      const target = msg.mentions.users.first() || msg.author;
      const data = db.getOrCreateUser(target.id);
      const warnings = data.warnings ? (typeof data.warnings === 'string' ? JSON.parse(data.warnings) : data.warnings) : [];

      if (warnings.length === 0) return msg.channel.send({ embeds: [helpers.simpleEmbed('⚠️ Warnings', `${target.username} has no warnings.`, 0xFFA500)] });

      const list = warnings.map((w, i) => `**#${i + 1}** — ${w.reason}\n<@${w.by}> — <t:${Math.floor(w.at / 1000)}:R>`);
      const embed = new EmbedBuilder()
        .setTitle(`⚠️ ${target.username}'s Warnings (${warnings.length})`).setColor(0xFFA500)
        .setDescription(list.join('\n\n'));
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== SLOWMODE =====
  {
    name: 'slowmode',
    aliases: ['slow'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Channels` permission.')] });
      const sec = parseInt(args[0]);
      if (isNaN(sec) || sec < 0 || sec > 21600) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&slowmode <0-21600>` (0 to disable)')] });

      await msg.channel.setRateLimitPerUser(sec);
      const embed = sec === 0
        ? helpers.successEmbed('Slowmode disabled.')
        : helpers.simpleEmbed('⏳ Slowmode', `Slowmode set to **${sec}s** in ${msg.channel}.`, config.colors.info);
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== LOCK =====
  {
    name: 'lock',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Channels` permission.')] });
      await msg.channel.permissionOverwrites.edit(msg.guild.roles.everyone, { SendMessages: false });
      msg.channel.send({ embeds: [helpers.simpleEmbed('🔒 Locked', `🔒 ${msg.channel} has been locked.`, config.colors.error)] });
    },
  },
  // ===== UNLOCK =====
  {
    name: 'unlock',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Channels` permission.')] });
      await msg.channel.permissionOverwrites.edit(msg.guild.roles.everyone, { SendMessages: null });
      msg.channel.send({ embeds: [helpers.simpleEmbed('🔓 Unlocked', `🔓 ${msg.channel} has been unlocked.`, config.colors.success)] });
    },
  },
  // ===== SAY =====
  {
    name: 'say',
    aliases: ['echo'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Messages` permission.')] });
      const text = args.join(' ');
      if (!text) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&say <message>`')] });
      await msg.delete().catch(() => {});
      msg.channel.send(text);
    },
  },
  // ===== EMBED =====
  {
    name: 'embed',
    aliases: ['sendembed'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Messages` permission.')] });
      const text = args.join(' ');
      const parts = text.split('|').map(s => s.trim());
      if (!parts[0]) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&embed <title> | <description>`')] });

      const embed = new EmbedBuilder()
        .setTitle(parts[0] || null)
        .setDescription(parts[1] || null)
        .setColor(config.colors.info)
        .setFooter({ text: `By ${msg.author.tag}` });
      await msg.delete().catch(() => {});
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== POLL =====
  {
    name: 'poll',
    aliases: [],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Messages` permission.')] });
      const question = args.join(' ');
      if (!question) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&poll <question>`')] });

      await msg.delete().catch(() => {});
      const embed = new EmbedBuilder()
        .setTitle('📊 Poll').setColor(config.colors.info)
        .setDescription(question)
        .setFooter({ text: `By ${msg.author.tag}` });
      const pollMsg = await msg.channel.send({ embeds: [embed] });
      await pollMsg.react('✅');
      await pollMsg.react('❌');
      await pollMsg.react('🤷');
    },
  },
  // ===== ROLE =====
  {
    name: 'role',
    aliases: ['addrole'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Roles` permission.')] });
      const user = msg.mentions.users.first();
      const roleName = args.slice(1).join(' ');
      if (!user || !roleName) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&role @user <role name>`')] });

      const member = await resolveMember(msg, user.id);
      if (!member) return msg.channel.send({ embeds: [helpers.errorEmbed('User not found in this server.')] });

      const role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase() || r.id === roleName);
      if (!role) return msg.channel.send({ embeds: [helpers.errorEmbed('Role not found.')] });

      await member.roles.add(role);
      const embed = new EmbedBuilder().setTitle('✅ Role Added').setColor(config.colors.success)
        .setDescription(`Gave **${role.name}** to ${user}`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== REMOVEROLE =====
  {
    name: 'removerole',
    aliases: ['takerole'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Manage Roles` permission.')] });
      const user = msg.mentions.users.first();
      const roleName = args.slice(1).join(' ');
      if (!user || !roleName) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&removerole @user <role name>`')] });

      const member = await resolveMember(msg, user.id);
      if (!member) return msg.channel.send({ embeds: [helpers.errorEmbed('User not found in this server.')] });

      const role = msg.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase() || r.id === roleName);
      if (!role) return msg.channel.send({ embeds: [helpers.errorEmbed('Role not found.')] });

      await member.roles.remove(role);
      const embed = new EmbedBuilder().setTitle('✅ Role Removed').setColor(config.colors.success)
        .setDescription(`Removed **${role.name}** from ${user}`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== USERINFO =====
  {
    name: 'userinfo',
    aliases: ['ui', 'whois'],
    async execute(msg, args) {
      const user = msg.mentions.users.first() || msg.author;
      const member = await resolveMember(msg, user.id);

      const embed = new EmbedBuilder()
        .setTitle(user.tag).setColor(config.colors.info).setThumbnail(user.displayAvatarURL())
        .addFields(
          { name: 'ID', value: user.id, inline: true },
          { name: 'Created', value: `<t:${Math.floor(user.createdAt / 1000)}:R>`, inline: true },
          { name: 'Bot?', value: user.bot ? 'Yes' : 'No', inline: true },
        );
      if (member) {
        embed.addFields(
          { name: 'Joined', value: `<t:${Math.floor(member.joinedAt / 1000)}:R>`, inline: true },
          { name: `Roles (${member.roles.cache.size - 1})`, value: member.roles.cache.filter(r => r.name !== '@everyone').map(r => r.name).join(', ') || 'None', inline: false },
        );
      }
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== SERVERINFO =====
  {
    name: 'serverinfo',
    aliases: ['si', 'guildinfo'],
    async execute(msg, args) {
      const guild = msg.guild;
      const owner = await guild.fetchOwner();
      const embed = new EmbedBuilder()
        .setTitle(guild.name).setColor(config.colors.info).setThumbnail(guild.iconURL())
        .addFields(
          { name: 'ID', value: guild.id, inline: true },
          { name: 'Owner', value: owner.user.tag, inline: true },
          { name: 'Created', value: `<t:${Math.floor(guild.createdAt / 1000)}:R>`, inline: true },
          { name: 'Members', value: `${guild.memberCount}`, inline: true },
          { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true },
          { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
          { name: 'Boost Level', value: `${guild.premiumTier || 0}`, inline: true },
          { name: 'Boosts', value: `${guild.premiumSubscriptionCount || 0}`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== ADMIN ECONOMY =====
  {
    name: 'addmoney',
    aliases: ['addbal'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission.')] });
      const target = msg.mentions.users.first();
      const amount = getAmount(args[1]);
      if (!target || !amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&addmoney @user <amount>`')] });

      const data = db.getOrCreateUser(target.id);
      db.updateUser(target.id, { wallet: data.wallet + amount, total_earned: (data.total_earned || 0) + amount });
      const embed = new EmbedBuilder().setTitle('💰 Money Added').setColor(config.colors.success)
        .setDescription(`Added ${helpers.formatMoney(amount)} to ${target}\nNew balance: ${helpers.formatMoney(data.wallet + amount)}`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'removemoney',
    aliases: ['removebal'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission.')] });
      const target = msg.mentions.users.first();
      const amount = getAmount(args[1]);
      if (!target || !amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&removemoney @user <amount>`')] });

      const data = db.getOrCreateUser(target.id);
      db.updateUser(target.id, { wallet: Math.max(0, data.wallet - amount) });
      const embed = new EmbedBuilder().setTitle('💰 Money Removed').setColor(config.colors.error)
        .setDescription(`Removed ${helpers.formatMoney(amount)} from ${target}\nNew balance: ${helpers.formatMoney(Math.max(0, data.wallet - amount))}`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'setmoney',
    aliases: ['setbal'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission.')] });
      const target = msg.mentions.users.first();
      const amount = getAmount(args[1]);
      if (!target || amount === null || amount < 0) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&setmoney @user <amount>`')] });

      db.updateUser(target.id, { wallet: amount });
      const embed = new EmbedBuilder().setTitle('💰 Wallet Set').setColor(config.colors.info)
        .setDescription(`Set ${target}'s wallet to ${helpers.formatMoney(amount)}`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'reset',
    aliases: ['resetuser'],
    async execute(msg, args) {
      if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) return msg.channel.send({ embeds: [helpers.errorEmbed('You need `Administrator` permission.')] });
      const target = msg.mentions.users.first();
      if (!target) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&reset @user`')] });

      db.updateUser(target.id, { wallet: 100, bank: 0, total_earned: 0, total_lost: 0, daily_streak: 0, warnings: '[]' });
      const embed = new EmbedBuilder().setTitle('🔄 User Reset').setColor(config.colors.info)
        .setDescription(`${target}'s economy data has been reset.`);
      msg.channel.send({ embeds: [embed] });
    },
  },
];

module.exports = admin;

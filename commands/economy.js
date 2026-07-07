const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');

function getUser(msg) {
  return msg.mentions.users.first() || msg.author;
}

function getAmount(arg) {
  if (!arg) return null;
  if (arg.toLowerCase() === 'all') return -1;
  const n = parseInt(arg.replace(/[,kKmMbB]/g, m => ({ k: '000', m: '000000', b: '000000000' })[m.toLowerCase()] || ''));
  return isNaN(n) ? null : n;
}

const economy = [
  {
    name: 'balance',
    aliases: ['bal', 'money'],
    async execute(msg, args) {
      const target = getUser(msg);
      const data = db.getOrCreateUser(target.id);
      const embed = new EmbedBuilder()
        .setTitle(`${target.username}'s Balance`)
        .setColor(config.colors.economy)
        .setThumbnail(target.displayAvatarURL())
        .addFields(
          { name: '💵 Wallet', value: helpers.formatMoney(data.wallet), inline: true },
          { name: '🏦 Bank', value: `${helpers.formatMoney(data.bank)} / ${helpers.formatMoney(data.bank_max)}`, inline: true },
          { name: '📊 Net Worth', value: helpers.formatMoney(data.wallet + data.bank), inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'daily',
    aliases: [],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const now = Date.now();
      const cooldown = 86400000;

      if (now - data.last_daily < cooldown) {
        return msg.channel.send({ embeds: [helpers.cooldownEmbed('daily', cooldown - (now - data.last_daily))] });
      }

      let streak = data.daily_streak || 0;
      if (now - data.last_daily < cooldown * 2) streak += 1;
      else streak = 1;

      const base = 100;
      const streakBonus = Math.min(streak * 10, 300);
      const total = base + streakBonus;

      db.updateUser(userId, {
        wallet: data.wallet + total,
        daily_streak: streak,
        last_daily: now,
        total_earned: (data.total_earned || 0) + total,
      });

      let charmBonus = 0;
      if (db.hasItem(userId, 'lucky_charm') && Math.random() < 0.3) {
        charmBonus = helpers.random(50, 300);
        db.updateUser(userId, {
          wallet: data.wallet + total + charmBonus,
          total_earned: (data.total_earned || 0) + total + charmBonus,
        });
      }

      const embed = new EmbedBuilder()
        .setTitle('📅 Daily Reward')
        .setColor(config.colors.daily)
        .setDescription(`Day **${streak}** streak!`)
        .addFields(
          { name: 'Base', value: helpers.formatMoney(base), inline: true },
          { name: 'Streak Bonus', value: helpers.formatMoney(streakBonus), inline: true },
          { name: 'Total', value: helpers.formatMoney(total), inline: true },
        );
      if (charmBonus > 0) embed.addFields({ name: '🍀 Lucky Charm!', value: `Extra ${helpers.formatMoney(charmBonus)}!`, inline: false });
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'weekly',
    aliases: [],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const now = Date.now();
      const cooldown = 604800000;
      if (now - data.last_weekly < cooldown) return msg.channel.send({ embeds: [helpers.cooldownEmbed('weekly', cooldown - (now - data.last_weekly))] });

      const amount = helpers.random(500, 2000);
      db.updateUser(userId, { wallet: data.wallet + amount, last_weekly: now, total_earned: (data.total_earned || 0) + amount });
      const embed = new EmbedBuilder().setTitle('📅 Weekly Reward').setColor(0x9B59B6).setDescription(`You claimed ${helpers.formatMoney(amount)}!`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'monthly',
    aliases: [],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const now = Date.now();
      const cooldown = 2592000000;
      if (now - data.last_monthly < cooldown) return msg.channel.send({ embeds: [helpers.cooldownEmbed('monthly', cooldown - (now - data.last_monthly))] });

      const amount = helpers.random(3000, 10000);
      db.updateUser(userId, { wallet: data.wallet + amount, last_monthly: now, total_earned: (data.total_earned || 0) + amount });
      const embed = new EmbedBuilder().setTitle('📅 Monthly Reward').setColor(0xE67E22).setDescription(`You claimed ${helpers.formatMoney(amount)}!`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'give',
    aliases: ['share', 'send'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const amount = getAmount(args[1]);
      const userId = msg.author.id;

      if (!target) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&give @user <amount>`')] });
      if (target.id === userId) return msg.channel.send({ embeds: [helpers.errorEmbed('You cannot give money to yourself!')] });
      if (target.bot) return msg.channel.send({ embeds: [helpers.errorEmbed('You cannot give money to bots!')] });
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Specify a valid amount.')] });

      const data = db.getOrCreateUser(userId);
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      db.updateUser(userId, { wallet: data.wallet - amount });
      const td = db.getOrCreateUser(target.id);
      db.updateUser(target.id, { wallet: td.wallet + amount });

      const embed = new EmbedBuilder()
        .setTitle('💸 Money Sent')
        .setColor(config.colors.success)
        .setDescription(`${msg.author} gave **${helpers.formatMoney(amount)}** to ${target}`)
        .addFields({ name: 'Your Balance', value: helpers.formatMoney(data.wallet - amount), inline: true });
      msg.channel.send({ embeds: [embed] });
      try { await target.send(`📥 ${msg.author.username} gave you ${helpers.formatMoney(amount)}!`); } catch (_) {}
    },
  },
  {
    name: 'rob',
    aliases: ['steal'],
    async execute(msg, args) {
      const target = msg.mentions.users.first();
      const userId = msg.author.id;

      if (!target) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&rob @user`')] });
      if (target.id === userId) return msg.channel.send({ embeds: [helpers.errorEmbed("You can't rob yourself!")] });
      if (target.bot) return msg.channel.send({ embeds: [helpers.errorEmbed("You can't rob bots!")] });

      const data = db.getOrCreateUser(userId);
      const td = db.getOrCreateUser(target.id);
      if (td.wallet <= 0) return msg.channel.send({ embeds: [helpers.errorEmbed('That user has no money in their wallet!')] });

      const cooldown = 300000;
      const lastRob = db.getRobCooldown(userId, target.id);
      if (Date.now() - lastRob < cooldown) return msg.channel.send({ embeds: [helpers.cooldownEmbed('rob', cooldown - (Date.now() - lastRob))] });
      if (data.wallet < 50) return msg.channel.send({ embeds: [helpers.errorEmbed('You need at least $50 as bail money!')] });

      db.setRobCooldown(userId, target.id, Date.now());

      const hasArmor = db.hasItem(target.id, 'armor');
      const successRate = 0.25;
      const embed = new EmbedBuilder().setTitle('🔫 Robbery').setColor(config.colors.rob).setDescription(`${msg.author} attempts to rob ${target}...`);

      if (Math.random() < successRate) {
        const maxStolen = Math.min(td.wallet, Math.floor(td.wallet * helpers.random(20, 50) / 100));
        const stolen = helpers.random(Math.floor(maxStolen * 0.3), maxStolen);
        db.updateUser(target.id, { wallet: td.wallet - stolen });
        db.updateUser(userId, { wallet: data.wallet + stolen, total_earned: (data.total_earned || 0) + stolen });
        embed.setDescription(`✅ **Success!** ${msg.author} stole **${helpers.formatMoney(stolen)}** from ${target}!`);
        if (hasArmor) embed.addFields({ name: '🛡️ Armor', value: 'Target had armor but you got through!', inline: false });
      } else {
        const fine = helpers.random(50, 300);
        db.updateUser(userId, { wallet: data.wallet - fine, total_lost: (data.total_lost || 0) + fine });
        embed.setDescription(`❌ **Failed!** ${msg.author} got caught and paid **${helpers.formatMoney(fine)}** fine!`).setColor(config.colors.error);
      }
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'work',
    aliases: [],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const now = Date.now();
      const cooldown = 3600000;
      if (now - data.last_work < cooldown) return msg.channel.send({ embeds: [helpers.cooldownEmbed('work', cooldown - (now - data.last_work))] });

      const jobs = [
        { name: 'Software Developer', pay: helpers.random(200, 600) },
        { name: 'Streamer', pay: helpers.random(100, 1000) },
        { name: 'Chef', pay: helpers.random(100, 350) },
        { name: 'Driver', pay: helpers.random(80, 300) },
        { name: 'Bartender', pay: helpers.random(50, 250) },
        { name: 'Freelancer', pay: helpers.random(150, 700) },
        { name: 'Trader', pay: helpers.random(300, 800) },
        { name: 'Musician', pay: helpers.random(100, 450) },
        { name: 'Doctor', pay: helpers.random(400, 900) },
        { name: 'Lawyer', pay: helpers.random(500, 1200) },
        { name: 'Astronaut', pay: helpers.random(600, 1500) },
        { name: 'Influencer', pay: helpers.random(200, 2000) },
      ];

      const job = jobs[helpers.random(0, jobs.length - 1)];
      db.updateUser(userId, { wallet: data.wallet + job.pay, last_work: now, total_earned: (data.total_earned || 0) + job.pay });

      const embed = new EmbedBuilder().setTitle('💼 Work').setColor(config.colors.economy).setDescription(`You worked as a **${job.name}** and earned ${helpers.formatMoney(job.pay)}!`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'beg',
    aliases: [],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      const now = Date.now();
      const cooldown = 45000;
      if (now - data.last_beg < cooldown) return msg.channel.send({ embeds: [helpers.cooldownEmbed('beg', cooldown - (now - data.last_beg))] });

      const amount = helpers.random(1, 75);
      db.updateUser(userId, { wallet: data.wallet + amount, last_beg: now, total_earned: (data.total_earned || 0) + amount });

      const responses = [
        `A kind stranger gave you ${helpers.formatMoney(amount)}!`,
        `You begged on the street and got ${helpers.formatMoney(amount)}!`,
        `Someone felt bad for you and handed you ${helpers.formatMoney(amount)}!`,
        `You found ${helpers.formatMoney(amount)} on the ground while begging!`,
        `A wealthy person tossed you ${helpers.formatMoney(amount)}!`,
        `A tourist felt generous and gave you ${helpers.formatMoney(amount)}!`,
        `You sang a sad song and earned ${helpers.formatMoney(amount)}!`,
      ];
      const embed = new EmbedBuilder().setTitle('🥺 Begging').setColor(0xE67E22).setDescription(responses[helpers.random(0, responses.length - 1)]);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'deposit',
    aliases: ['dep'],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);

      let amount = getAmount(args[0]);
      if (amount === null) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&deposit <amount | all>`')] });
      if (amount === -1) amount = data.wallet;
      if (amount < 1) return;
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });
      if (data.bank + amount > data.bank_max) return msg.channel.send({ embeds: [helpers.errorEmbed(`Bank full! Capacity: ${helpers.formatMoney(data.bank_max)}`)] });

      db.updateUser(userId, { wallet: data.wallet - amount, bank: data.bank + amount });
      const embed = new EmbedBuilder().setTitle('🏦 Deposit').setColor(config.colors.success).setDescription(`Deposited ${helpers.formatMoney(amount)}`)
        .addFields(
          { name: '💵 Wallet', value: helpers.formatMoney(data.wallet - amount), inline: true },
          { name: '🏦 Bank', value: `${helpers.formatMoney(data.bank + amount)} / ${helpers.formatMoney(data.bank_max)}`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'withdraw',
    aliases: ['with'],
    async execute(msg, args) {
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);

      let amount = getAmount(args[0]);
      if (amount === null) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&withdraw <amount | all>`')] });
      if (amount === -1) amount = data.bank;
      if (amount < 1) return;
      if (data.bank < amount) return msg.channel.send({ embeds: [helpers.errorEmbed(`You only have ${helpers.formatMoney(data.bank)} in the bank!`)] });

      db.updateUser(userId, { wallet: data.wallet + amount, bank: data.bank - amount });
      const embed = new EmbedBuilder().setTitle('🏦 Withdraw').setColor(config.colors.success).setDescription(`Withdrew ${helpers.formatMoney(amount)}`)
        .addFields(
          { name: '💵 Wallet', value: helpers.formatMoney(data.wallet + amount), inline: true },
          { name: '🏦 Bank', value: `${helpers.formatMoney(data.bank - amount)} / ${helpers.formatMoney(data.bank_max)}`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
];

module.exports = economy;

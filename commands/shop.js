const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');

const SHOP_ITEMS = [
  { id: 'fishing_rod', name: 'Fishing Rod', price: 500, description: 'Catch fish for extra money (use: `&use fishing_rod`)' },
  { id: 'lucky_charm', name: 'Lucky Charm', price: 1000, description: '30% chance for extra daily reward' },
  { id: 'gamblers_manual', name: "Gambler's Manual", price: 2500, description: 'Improves blackjack payout to 2.2x' },
  { id: 'armor', name: 'Armor', price: 2000, description: 'Reduces rob success rate against you to 20%' },
  { id: 'vault', name: 'Vault Upgrade', price: 7500, description: 'Adds +10,000 bank capacity' },
  { id: 'diamond_ring', name: 'Diamond Ring', price: 25000, description: 'Luxury flex item' },
  { id: 'gold_watch', name: 'Gold Watch', price: 50000, description: 'Premium flex item - +50% daily reward' },
  { id: 'lambo', name: 'Lamborghini', price: 250000, description: 'Ultimate luxury - +$1000 daily passive' },
];

const shop = [
  {
    name: 'shop',
    aliases: ['store'],
    async execute(msg, args) {
      const embed = new EmbedBuilder()
        .setTitle('🛒 Shop').setColor(config.colors.shop)
        .setDescription('Use `&buy <item>` to purchase!\nUse `&inventory` to see your items.');
      for (const item of SHOP_ITEMS) {
        embed.addFields({ name: `${item.name} — ${helpers.formatMoney(item.price)}`, value: `*${item.description}*\nID: \`${item.id}\``, inline: false });
      }
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'buy',
    aliases: ['purchase'],
    async execute(msg, args) {
      const itemId = args[0]?.toLowerCase();
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);

      if (!itemId) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&buy <item>` — check `&shop` for items.')] });
      const item = SHOP_ITEMS.find(i => i.id === itemId);
      if (!item) return msg.channel.send({ embeds: [helpers.errorEmbed('Invalid item! Check `&shop`.')] });
      if (data.wallet < item.price) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(item.price, data.wallet)] });

      if (itemId === 'vault') {
        db.updateUser(userId, { wallet: data.wallet - item.price, bank_max: data.bank_max + 10000 });
      } else if (itemId === 'gold_watch' || itemId === 'lambo') {
        db.addItem(userId, itemId);
        db.updateUser(userId, { wallet: data.wallet - item.price });
      } else {
        if (db.hasItem(userId, itemId)) return msg.channel.send({ embeds: [helpers.errorEmbed('You already own this item!')] });
        db.addItem(userId, itemId);
        db.updateUser(userId, { wallet: data.wallet - item.price });
      }

      const embed = new EmbedBuilder().setTitle('✅ Purchase Successful').setColor(config.colors.success)
        .setDescription(`You bought **${item.name}** for ${helpers.formatMoney(item.price)}!`);
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'inventory',
    aliases: ['inv', 'items'],
    async execute(msg, args) {
      const userId = msg.author.id;
      const items = db.getInventory(userId);
      if (!items || items.length === 0) return msg.channel.send({ embeds: [helpers.simpleEmbed('🎒 Inventory', 'Empty! Buy from `&shop`.', config.colors.info)] });

      const itemNames = items.map(it => {
        const si = SHOP_ITEMS.find(s => s.id === it.item_id);
        return `• **${si ? si.name : it.item_id}** x${it.quantity}`;
      });
      const embed = new EmbedBuilder().setTitle('🎒 Inventory').setColor(config.colors.shop).setDescription(itemNames.join('\n'));
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'use',
    aliases: ['activate'],
    async execute(msg, args) {
      const itemId = args[0]?.toLowerCase();
      const userId = msg.author.id;
      if (!itemId) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&use <item>`')] });
      if (!db.hasItem(userId, itemId)) return msg.channel.send({ embeds: [helpers.errorEmbed("You don't own that item!")] });

      if (itemId === 'fishing_rod') {
        const fish = ['🐟 Salmon', '🐠 Tuna', '🐡 Pufferfish', '🐋 Whale', '🦈 Shark', '🐟 Trout', '🐠 Mackerel'][helpers.random(0, 6)];
        const caught = helpers.random(1, 50);
        const data = db.getOrCreateUser(userId);
        db.updateUser(userId, { wallet: data.wallet + caught, total_earned: (data.total_earned || 0) + caught });
        const embed = new EmbedBuilder().setTitle('🎣 Fishing').setColor(config.colors.success)
          .setDescription(`You caught a **${fish}** and sold it for ${helpers.formatMoney(caught)}!`);
        return msg.channel.send({ embeds: [embed] });
      }

      if (itemId === 'lucky_charm') {
        const data = db.getOrCreateUser(userId);
        const bonus = helpers.random(50, 200);
        db.updateUser(userId, { wallet: data.wallet + bonus, total_earned: (data.total_earned || 0) + bonus });
        const embed = new EmbedBuilder().setTitle('🍀 Lucky Charm').setColor(config.colors.success)
          .setDescription(`Your lucky charm glows and gives you ${helpers.formatMoney(bonus)}!`);
        return msg.channel.send({ embeds: [embed] });
      }

      msg.channel.send({ embeds: [helpers.errorEmbed("That item can't be used with `&use`!")] });
    },
  },
];

module.exports = shop;
module.exports.SHOP_ITEMS = SHOP_ITEMS;

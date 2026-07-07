const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');

function getAmount(arg) {
  if (!arg) return null;
  const n = parseInt(arg.replace(/[,kKmMbB]/g, m => ({ k: '000', m: '000000', b: '000000000' })[m.toLowerCase()] || ''));
  return isNaN(n) ? null : n;
}

const games = [
  {
    name: 'coinflip',
    aliases: ['cf', 'flip'],
    async execute(msg, args) {
      const choice = args[0]?.toLowerCase();
      const amount = getAmount(args[1]);
      const data = db.getOrCreateUser(msg.author.id);
      if (!choice || !['heads', 'tails', 'h', 't'].includes(choice)) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&coinflip <heads|tails> <amount>`')] });
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Specify a valid amount.')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const normalized = choice === 'h' ? 'heads' : choice === 't' ? 'tails' : choice;
      const result = Math.random() < 0.5 ? 'heads' : 'tails';
      const won = normalized === result;

      db.updateUser(msg.author.id, { wallet: data.wallet - amount });
      if (won) {
        db.updateUser(msg.author.id, { wallet: data.wallet + amount * 2, total_earned: (data.total_earned || 0) + amount });
      } else {
        db.updateUser(msg.author.id, { total_lost: (data.total_lost || 0) + amount });
      }

      const embed = new EmbedBuilder()
        .setTitle('🪙 Coinflip').setColor(won ? config.colors.success : config.colors.error)
        .addFields(
          { name: 'Result', value: result === 'heads' ? '👑 Heads' : '🌊 Tails', inline: true },
          { name: 'Your Bet', value: normalized === 'heads' ? '👑 Heads' : '🌊 Tails', inline: true },
          { name: 'Outcome', value: won ? `✅ Won **${helpers.formatMoney(amount)}**!` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: false },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'dice',
    aliases: ['roll'],
    async execute(msg, args) {
      const prediction = args[0]?.toLowerCase();
      const amount = getAmount(args[1]);
      const data = db.getOrCreateUser(msg.author.id);
      if (!prediction || !['over', 'under', 'exact', 'even', 'odd'].includes(prediction)) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&dice <over|under|exact|even|odd> <amount>`')] });
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Specify a valid amount.')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const d1 = helpers.random(1, 6), d2 = helpers.random(1, 6), sum = d1 + d2;
      let won = false, multi = 0, desc = '';
      const checks = {
        under: [sum < 7, 2, 'Under 7'],
        over: [sum > 7, 2, 'Over 7'],
        exact: [sum === 7, 5, 'Exactly 7'],
        even: [sum % 2 === 0 && sum !== 7, 2, 'Even (excl. 7)'],
        odd: [sum % 2 === 1 && sum !== 7, 2, 'Odd (excl. 7)'],
      };
      [won, multi, desc] = checks[prediction];

      db.updateUser(msg.author.id, { wallet: data.wallet - amount });
      let payout = 0;
      if (won) { payout = Math.floor(amount * multi); db.updateUser(msg.author.id, { wallet: data.wallet - amount + payout, total_earned: (data.total_earned || 0) + payout - amount }); }
      else { db.updateUser(msg.author.id, { total_lost: (data.total_lost || 0) + amount }); }

      const embed = new EmbedBuilder().setTitle('🎲 Dice Roll').setColor(won ? config.colors.success : config.colors.error)
        .addFields(
          { name: 'Dice', value: `🎲 ${d1} + 🎲 ${d2} = **${sum}**`, inline: false },
          { name: 'Your Bet', value: desc, inline: true },
          { name: 'Outcome', value: won ? `✅ Won **${helpers.formatMoney(payout - amount)}**!` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'slots',
    aliases: ['slot', 'spin'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const data = db.getOrCreateUser(msg.author.id);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&slots <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const symbols = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣', '⭐', '🔔'];
      const r = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => symbols[helpers.random(0, symbols.length - 1)]));

      const display = `\`\`\`ansi
╔════════════════╗
║ ${r[0][0]}  ║  ${r[0][1]}  ║  ${r[0][2]}  ║
║════════════════║
║ ${r[1][0]}  ║  ${r[1][1]}  ║  ${r[1][2]}  ║  < PAYLINE
║════════════════║
║ ${r[2][0]}  ║  ${r[2][1]}  ║  ${r[2][2]}  ║
╚════════════════╝
\`\`\``;

      const c = r[1];
      let won = false, payout = 0, winDesc = 'No luck!';
      if (c[0] === c[1] && c[1] === c[2]) {
        won = true; const m = { '💎': 10, '7️⃣': 7, '⭐': 5, '🔔': 4 }[c[0]] || 3;
        payout = amount * m; winDesc = `🎉 **Three of a kind!** (${c[0]}) x${m}`;
      } else if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) {
        won = true; payout = Math.floor(amount * 1.5); winDesc = '👍 **Two of a kind!** x1.5';
      } else if (c.includes('💎')) {
        won = true; payout = Math.floor(amount * 1.2); winDesc = '💎 **Diamond found!** x1.2';
      }

      db.updateUser(msg.author.id, { wallet: data.wallet - amount });
      if (won) { db.updateUser(msg.author.id, { wallet: data.wallet - amount + payout, total_earned: (data.total_earned || 0) + payout - amount }); }
      else { db.updateUser(msg.author.id, { total_lost: (data.total_lost || 0) + amount }); }

      const embed = new EmbedBuilder().setTitle('🎰 Slots').setColor(won ? config.colors.success : config.colors.error).setDescription(display)
        .addFields(
          { name: 'Bet', value: helpers.formatMoney(amount), inline: true },
          { name: 'Result', value: won ? `✅ Won **${helpers.formatMoney(payout)}**` : `❌ Lost **${helpers.formatMoney(amount)}**`, inline: true },
          { name: 'Win Info', value: winDesc, inline: false },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'blackjack',
    aliases: ['bj'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const userId = msg.author.id;
      let data = db.getOrCreateUser(userId);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&blackjack <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const suits = ['♠', '♥', '♦', '♣'], values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      let deck = [];
      for (const s of suits) for (const v of values) deck.push({ s, v });
      helpers.shuffleArray(deck);

      function cVal(c) { if (c.v === 'A') return 11; if (['J','Q','K'].includes(c.v)) return 10; return parseInt(c.v); }
      function hVal(h) { let v = h.reduce((s, c) => s + cVal(c), 0); let aces = h.filter(c => c.v === 'A').length; while (v > 21 && aces > 0) { v -= 10; aces--; } return v; }
      function cD(c) { return `${(c.s === '♥' || c.s === '♦') ? '🔴' : '⚫'}${c.v}${c.s}`; }

      const player = [deck.pop(), deck.pop()], dealer = [deck.pop(), deck.pop()];
      let pv = hVal(player), dv = hVal(dealer), gameOver = false, resultText = '';

      const hasManual = db.hasItem(userId, 'gamblers_manual');
      const bjMulti = hasManual ? 2.2 : 2;

      db.updateUser(userId, { wallet: data.wallet - amount });
      data = db.getOrCreateUser(userId);

      if (pv === 21 && dv === 21) { gameOver = true; resultText = "🤝 **Push!** Both Blackjack!"; db.updateUser(userId, { wallet: data.wallet + amount }); }
      else if (pv === 21) { gameOver = true; resultText = '🎉 **Blackjack!** You win!'; const w = Math.floor(amount * bjMulti); db.updateUser(userId, { wallet: data.wallet + w, total_earned: (data.total_earned || 0) + w - amount }); }

      const embed = new EmbedBuilder().setTitle('🃏 Blackjack').setColor(config.colors.game).setDescription(`Bet: ${helpers.formatMoney(amount)}`);

      function buildFields(over) {
        embed.spliceFields(0, embed.data.fields?.length || 0);
        embed.addFields(
          { name: `🎴 Your Hand (${hVal(player)})`, value: player.map(cD).join(' | '), inline: false },
          { name: `🃏 Dealer${over ? ` (${hVal(dealer)})` : ''}`, value: over ? dealer.map(cD).join(' | ') : `${cD(dealer[0])} | ❓`, inline: false },
        );
        if (over) embed.addFields({ name: 'Result', value: resultText, inline: false });
        return embed;
      }

      if (gameOver) return msg.channel.send({ embeds: [buildFields(true)] });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('hit').setLabel('Hit').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('stand').setLabel('Stand').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('dd').setLabel('Double Down').setStyle(ButtonStyle.Success),
      );

      const botMsg = await msg.channel.send({ embeds: [buildFields(false)], components: [row] });
      const collector = botMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30000 });
      let doubled = false, playerDone = false;

      collector.on('collect', async (btn) => {
        if (btn.user.id !== userId) return btn.reply({ content: 'Not your game!', ephemeral: true });

        if (btn.customId === 'hit') { player.push(deck.pop()); pv = hVal(player);
          if (pv > 21) { gameOver = true; resultText = `💥 **Bust!** (${pv})`; db.updateUser(userId, { total_lost: (data.total_lost || 0) + amount }); }
          else if (pv === 21) playerDone = true;
        } else if (btn.customId === 'stand') playerDone = true;
        else if (btn.customId === 'dd' && !doubled) {
          if (db.getOrCreateUser(userId).wallet < amount) return btn.reply({ content: 'Not enough to double down!', ephemeral: true });
          doubled = true; db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet - amount });
          player.push(deck.pop()); pv = hVal(player);
          if (pv > 21) { gameOver = true; resultText = `💥 **Bust on double down!** (${pv})`; db.updateUser(userId, { total_lost: (data.total_lost || 0) + amount * 2 }); }
          else playerDone = true;
        }

        if (playerDone && !gameOver) {
          while (hVal(dealer) < 17) dealer.push(deck.pop());
          const pf = hVal(player), df = hVal(dealer);
          if (df > 21) { resultText = `🎉 **Dealer busts!** (${pf} vs ${df})`; const win = amount * (doubled ? 4 : 2); db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + win, total_earned: (data.total_earned || 0) + (doubled ? amount : amount) }); }
          else if (pf > df) { resultText = `🎉 **You win!** (${pf} vs ${df})`; const win = amount * (doubled ? 4 : 2); db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + win, total_earned: (data.total_earned || 0) + (doubled ? amount : amount) }); }
          else if (pf === df) { resultText = `🤝 **Push!** (${pf} vs ${df})`; db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount * (doubled ? 2 : 1) }); }
          else { resultText = `😔 **Dealer wins.** (${pf} vs ${df})`; }
          gameOver = true;
        }

        if (gameOver) { await btn.update({ embeds: [buildFields(true)], components: [] }); collector.stop(); }
        else { await btn.update({ embeds: [buildFields(false)], components: [row] }); }
      });

      collector.on('end', async () => {
        if (!gameOver) {
          while (hVal(dealer) < 17) dealer.push(deck.pop());
          const pf = hVal(player), df = hVal(dealer);
          if (df > 21) { resultText = `🎉 **Dealer busts!** (${pf} vs ${df})`; db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount * 2, total_earned: (data.total_earned || 0) + amount }); }
          else if (pf > df) { resultText = `🎉 **You win!** (${pf} vs ${df})`; db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount * 2, total_earned: (data.total_earned || 0) + amount }); }
          else if (pf === df) { resultText = `🤝 **Push!** (${pf} vs ${df})`; db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount }); }
          else { resultText = `😔 **Dealer wins.** (${pf} vs ${df})`; }
          gameOver = true; await botMsg.edit({ embeds: [buildFields(true)], components: [] }).catch(() => {});
        }
      });
    },
  },
  {
    name: 'roulette',
    aliases: ['roul'],
    async execute(msg, args) {
      const type = args[0]?.toLowerCase();
      const amount = getAmount(args[1]);
      const data = db.getOrCreateUser(msg.author.id);
      const valid = ['red', 'black', 'odd', 'even', 'low', 'high', 'dozen1', 'dozen2', 'dozen3'];
      if (!type || !valid.includes(type)) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&roulette <red|black|odd|even|low|high|dozen1|dozen2|dozen3> <amount>`')] });
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Specify a valid amount.')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const num = helpers.random(0, 36);
      const reds = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
      const isRed = reds.includes(num), isBlack = num !== 0 && !isRed;
      let won = false, multi = 0;
      const bets = { red: [isRed, 2], black: [isBlack, 2], odd: [num % 2 === 1 && num !== 0, 2], even: [num % 2 === 0 && num !== 0, 2], low: [num >= 1 && num <= 18, 2], high: [num >= 19 && num <= 36, 2], dozen1: [num >= 1 && num <= 12, 3], dozen2: [num >= 13 && num <= 24, 3], dozen3: [num >= 25 && num <= 36, 3] };
      [won, multi] = bets[type];
      const ball = isRed ? '🔴' : isBlack ? '⚫' : '🟢';

      db.updateUser(msg.author.id, { wallet: data.wallet - amount });
      let payout = 0;
      if (won) { payout = amount * multi; db.updateUser(msg.author.id, { wallet: data.wallet - amount + payout, total_earned: (data.total_earned || 0) + payout - amount }); }
      else { db.updateUser(msg.author.id, { total_lost: (data.total_lost || 0) + amount }); }

      const embed = new EmbedBuilder().setTitle('🎡 Roulette').setColor(won ? config.colors.success : config.colors.error)
        .addFields(
          { name: 'Ball', value: `${ball} **${num}**`, inline: true },
          { name: 'Bet', value: type.replace('dozen', 'Dozen ').replace(/^\w/, c => c.toUpperCase()), inline: true },
          { name: 'Outcome', value: won ? `✅ Won **${helpers.formatMoney(payout - amount)}**!` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: false },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  {
    name: 'crash',
    aliases: [],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&crash <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      db.updateUser(userId, { wallet: data.wallet - amount });

      const crashPoint = 1 + Math.random() * 5;
      let current = 1.0;
      const inc = 0.01;
      const interval = 120;
      let crashed = false, cashedOut = false;

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cashout').setLabel('💰 Cash Out').setStyle(ButtonStyle.Success),
      );

      const embed = new EmbedBuilder().setTitle('📈 Crash').setColor(0x00FF00)
        .setDescription(`Multiplier: **${current.toFixed(2)}x**\nBet: ${helpers.formatMoney(amount)}\nCashout: ${helpers.formatMoney(amount)}`)
        .setFooter({ text: 'Cash out before it crashes!' });

      const botMsg = await msg.channel.send({ embeds: [embed], components: [row] });
      const timer = setInterval(async () => {
        if (crashed || cashedOut) { clearInterval(timer); return; }
        current = parseFloat((current + inc).toFixed(2));
        const potential = Math.floor(amount * current);
        if (current >= crashPoint) {
          crashed = true;
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`💥 **Crashed!** at ${current.toFixed(2)}x\nLost ${helpers.formatMoney(amount)}`).setFooter(null);
          await botMsg.edit({ embeds: [embed], components: [] }).catch(() => {}); clearInterval(timer);
        } else {
          embed.setDescription(`Multiplier: **${current.toFixed(2)}x**\nBet: ${helpers.formatMoney(amount)}\nCashout: ${helpers.formatMoney(potential)}`);
          try { await botMsg.edit({ embeds: [embed], components: [row] }); } catch (_) {}
        }
      }, interval);

      const collector = botMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30000 });
      collector.on('collect', async (btn) => {
        if (btn.user.id !== userId) return btn.reply({ content: 'Not your game!', ephemeral: true });
        if (crashed || cashedOut) return;
        cashedOut = true;
        const payout = Math.floor(amount * current);
        db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount });
        embed.setColor(config.colors.success).setDescription(`✅ **Cashed out!** at ${current.toFixed(2)}x\nWon **${helpers.formatMoney(payout)}**`).setFooter(null);
        await btn.update({ embeds: [embed], components: [] }); clearInterval(timer);
      });
      collector.on('end', async () => {
        if (!crashed && !cashedOut) {
          crashed = true;
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`⏰ **Timed out!** Crashed at ${current.toFixed(2)}x\nLost ${helpers.formatMoney(amount)}`).setFooter(null);
          try { await botMsg.edit({ embeds: [embed], components: [] }); } catch (_) {}
          clearInterval(timer);
        }
      });
    },
  },
];

module.exports = games;

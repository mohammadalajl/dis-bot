const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const db = require('../database');
const helpers = require('../utils/helpers');
const config = require('../config.json');

function getAmount(arg) {
  if (!arg) return null;
  const n = parseInt(arg.replace(/[,kKmMbB]/g, m => ({ k: '000', m: '000000', b: '000000000' })[m.toLowerCase()] || ''));
  return isNaN(n) ? null : n;
}

const games2 = [
  // ===== HORSE =====
  {
    name: 'horse',
    aliases: ['horserace'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const pick = args[1]?.toLowerCase();
      const data = db.getOrCreateUser(msg.author.id);
      const names = ['Thunder', 'Lightning', 'Shadow', 'Blaze', 'Storm', 'Phantom'];
      const emojis = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
      const odds = [3.5, 4.0, 3.0, 5.0, 4.5, 6.0];
      const horseIdx = names.findIndex(n => n.toLowerCase().startsWith(pick));

      if (!amount || amount < 1 || horseIdx === -1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&horse <amount> <horse>`\nHorses: Thunder, Lightning, Shadow, Blaze, Storm, Phantom')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      db.updateUser(msg.author.id, { wallet: data.wallet - amount });
      const positions = [0, 0, 0, 0, 0, 0];
      let winner = -1;
      const raceLen = 20;

      const raceEmbed = new EmbedBuilder().setTitle('🏇 Horse Race').setColor(config.colors.game).setDescription('Race starting...');
      const botMsg = await msg.channel.send({ embeds: [raceEmbed] });

      for (let step = 0; step < 30; step++) {
        if (winner >= 0) break;
        await new Promise(r => setTimeout(r, 800));
        for (let i = 0; i < 6; i++) {
          if (positions[i] < raceLen - 1) {
            positions[i] += Math.random() < 0.5 + (i === horseIdx ? 0.05 : 0) ? 1 : 0;
            if (Math.random() < 0.15) positions[i] = Math.min(positions[i] + 1, raceLen - 1);
          }
          if (positions[i] >= raceLen - 1 && winner < 0) winner = i;
        }
        const lines = names.map((n, i) => `**${n}** ${emojis[i]} ${'█'.repeat(Math.floor(positions[i] / 2))}${'░'.repeat(Math.floor((raceLen - positions[i]) / 2))}`).join('\n');
        raceEmbed.setDescription(`**Race in progress!**\n\n${lines}\n\nYour bet: **${names[horseIdx]}** (${helpers.formatMoney(amount)})`);
        try { await botMsg.edit({ embeds: [raceEmbed] }); } catch (_) {}
      }

      if (winner < 0) winner = helpers.random(0, 5);
      const won = horseIdx === winner;
      const results = names.map((n, i) => `${i === winner ? '🏆' : '  '} ${emojis[i]} ${n}`).join('\n');

      const finalEmbed = new EmbedBuilder().setTitle('🏇 Race Results').setColor(won ? config.colors.success : config.colors.error);
      let payout = 0;
      if (won) { payout = Math.floor(amount * odds[horseIdx]); db.updateUser(msg.author.id, { wallet: db.getOrCreateUser(msg.author.id).wallet + payout, total_earned: (db.getOrCreateUser(msg.author.id).total_earned || 0) + payout - amount }); }
      else { db.updateUser(msg.author.id, { total_lost: (db.getOrCreateUser(msg.author.id).total_lost || 0) + amount }); }

      finalEmbed.addFields(
        { name: '🏁 Results', value: results, inline: false },
        { name: 'Your Horse', value: `${emojis[horseIdx]} ${names[horseIdx]}`, inline: true },
        { name: 'Winner', value: `${emojis[winner]} ${names[winner]}`, inline: true },
        { name: 'Outcome', value: won ? `✅ Won **${helpers.formatMoney(payout)}**! (x${odds[horseIdx].toFixed(1)})` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: false },
      );
      await botMsg.edit({ embeds: [finalEmbed] });
    },
  },
  // ===== LOTTERY =====
  {
    name: 'lottery',
    aliases: ['lotto'],
    async execute(msg, args) {
      const sub = args[0]?.toLowerCase();

      if (sub === 'info' || !sub) {
        const tickets = db.getLotteryTickets();
        const total = tickets.reduce((s, t) => s + t.tickets, 0);
        const jackpot = total * 100;
        const embed = new EmbedBuilder().setTitle('🎰 Lottery').setColor(config.colors.game)
          .setDescription(`Total tickets: **${total}**\nJackpot: **${helpers.formatMoney(jackpot)}**\nTickets: **$100 each**\n\nDraw when **200 tickets** sold!`)
          .addFields({ name: 'Play', value: '`&lottery buy <count>`', inline: false });
        return msg.channel.send({ embeds: [embed] });
      }

      if (sub === 'buy') {
        const count = parseInt(args[1]) || 1;
        if (count < 1 || count > 100) return msg.channel.send({ embeds: [helpers.errorEmbed('Buy 1-100 tickets.')] });
        const cost = count * 100;
        const userId = msg.author.id;
        const data = db.getOrCreateUser(userId);
        if (data.wallet < cost) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(cost, data.wallet)] });

        db.updateUser(userId, { wallet: data.wallet - cost, total_lost: (data.total_lost || 0) + cost });
        db.addLotteryTickets(userId, count);

        const all = db.getLotteryTickets();
        const total = all.reduce((s, t) => s + t.tickets, 0);
        const embed = new EmbedBuilder().setTitle('🎰 Lottery').setColor(config.colors.success)
          .setDescription(`You bought **${count}** ticket${count > 1 ? 's' : ''} for ${helpers.formatMoney(cost)}!\nTotal tickets: **${total}**`);

        if (total >= 200) {
          const winner = all[helpers.random(0, all.length - 1)];
          const prize = total * 80;
          db.updateUser(winner.user_id, { wallet: db.getOrCreateUser(winner.user_id).wallet + prize, total_earned: (db.getOrCreateUser(winner.user_id).total_earned || 0) + prize });
          embed.addFields({ name: '🎉 Lottery Drawn!', value: `<@${winner.user_id}> won **${helpers.formatMoney(prize)}**!`, inline: false });
          db.clearLottery();
        }
        return msg.channel.send({ embeds: [embed] });
      }

      msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&lottery info` or `&lottery buy <count>`')] });
    },
  },
  // ===== MINES =====
  {
    name: 'mines',
    aliases: ['mine'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const mineCount = parseInt(args[1]) || 3;
      const userId = msg.author.id;
      let data = db.getOrCreateUser(userId);

      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&mines <amount> [bombs=3]`')] });
      if (mineCount < 1 || mineCount > 5) return msg.channel.send({ embeds: [helpers.errorEmbed('Bombs must be 1-5.')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const gridSize = 5, total = gridSize * gridSize;
      let mines = new Set();
      while (mines.size < mineCount) mines.add(helpers.random(0, total - 1));
      let revealed = new Set(), gameOver = false;

      const multipliers = { 1: 1.5, 2: 2.0, 3: 2.8, 4: 4.0, 5: 6.0 };

      db.updateUser(userId, { wallet: data.wallet - amount });

      function getGrid() {
        let g = '';
        for (let r = 0; r < gridSize; r++) {
          for (let c = 0; c < gridSize; c++) {
            const idx = r * gridSize + c;
            g += revealed.has(idx) ? (mines.has(idx) ? '💣' : '💎') : '⬛';
          }
          g += '\n';
        }
        return g;
      }

      function getMultiplier() {
        let safe = 0;
        for (const r of revealed) if (!mines.has(r)) safe++;
        return (multipliers[mineCount] || 1.5) + safe * 0.3;
      }

      const embed = new EmbedBuilder().setTitle('💣 Mines').setColor(config.colors.game)
        .setDescription(`Bet: ${helpers.formatMoney(amount)}\nBombs: ${mineCount}\n\n${getGrid()}`);

      const rows = [];
      for (let r = 0; r < 5; r++) {
        const row = new ActionRowBuilder();
        for (let c = 0; c < 5; c++) {
          row.addComponents(new ButtonBuilder().setCustomId(`m_${r * 5 + c}`).setLabel(`${r * 5 + c + 1}`).setStyle(ButtonStyle.Secondary));
        }
        rows.push(row);
      }
      rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('cashout').setLabel('💰 Cash Out').setStyle(ButtonStyle.Success)));

      const botMsg = await msg.channel.send({ embeds: [embed], components: rows });
      const collector = botMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

      collector.on('collect', async (btn) => {
        if (btn.user.id !== userId) return btn.reply({ content: 'Not your game!', ephemeral: true });
        if (gameOver) return;

        if (btn.customId === 'cashout') {
          gameOver = true;
          const multi = getMultiplier();
          const payout = Math.floor(amount * multi);
          db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount });
          embed.setColor(config.colors.success).setDescription(`✅ **Cashed out!** ${helpers.formatMoney(payout)} (x${multi.toFixed(2)})\n\n${getGrid()}`).setFooter(null);
          await btn.update({ embeds: [embed], components: [] }); collector.stop(); return;
        }

        const idx = parseInt(btn.customId.replace('m_', ''));
        if (revealed.has(idx)) return btn.reply({ content: 'Already revealed!', ephemeral: true });
        revealed.add(idx);

        if (mines.has(idx)) {
          gameOver = true;
          for (const m of mines) revealed.add(m);
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`💥 **Hit a bomb!** Lost ${helpers.formatMoney(amount)}\n\n${getGrid()}`).setFooter(null);
          await btn.update({ embeds: [embed], components: [] }); collector.stop();
        } else {
          embed.setDescription(`Bet: ${helpers.formatMoney(amount)}\nBombs: ${mineCount}\nRevealed: ${[...revealed].filter(r => !mines.has(r)).length} safe\nCashout: ${helpers.formatMoney(Math.floor(amount * getMultiplier()))} (x${getMultiplier().toFixed(2)})\n\n${getGrid()}`);
          await btn.update({ embeds: [embed], components: rows });
        }
      });

      collector.on('end', async () => {
        if (!gameOver) {
          gameOver = true;
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`⏰ **Timed out!** Lost ${helpers.formatMoney(amount)}\n\n${getGrid()}`).setFooter(null);
          try { await botMsg.edit({ embeds: [embed], components: [] }); } catch (_) {}
        }
      });
    },
  },
  // ===== TOWER =====
  {
    name: 'tower',
    aliases: [],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const userId = msg.author.id;
      let data = db.getOrCreateUser(userId);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&tower <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      db.updateUser(userId, { wallet: data.wallet - amount });

      let floor = 0;
      const maxFloors = 10;
      let gameOver = false;

      function getMultiplier(f) { return 1 + f * 0.5; }

      function buildFloorButtons(f) {
        const bRows = [];
        for (let r = 0; r < 2; r++) {
          const row = new ActionRowBuilder();
          for (let c = 0; c < 3; c++) {
            row.addComponents(new ButtonBuilder().setCustomId(`t_${f}_${r * 3 + c}`).setLabel('⬆️').setStyle(ButtonStyle.Secondary));
          }
          bRows.push(row);
        }
        return bRows;
      }

      const cashoutRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('t_cashout').setLabel('💰 Cash Out').setStyle(ButtonStyle.Success));
      const embed = new EmbedBuilder().setTitle('🗼 Tower').setColor(config.colors.game)
        .setDescription(`Floor: **${floor + 1}** / ${maxFloors}\nMultiplier: **x${getMultiplier(floor).toFixed(2)}**\nCashout: ${helpers.formatMoney(Math.floor(amount * getMultiplier(floor)))}\n\nChoose a platform!`);

      const botMsg = await msg.channel.send({ embeds: [embed], components: [...buildFloorButtons(floor), cashoutRow] });
      const collector = botMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

      collector.on('collect', async (btn) => {
        if (btn.user.id !== userId) return btn.reply({ content: 'Not your game!', ephemeral: true });
        if (gameOver) return;

        if (btn.customId === 't_cashout') {
          gameOver = true;
          const multi = getMultiplier(floor);
          const payout = Math.floor(amount * multi);
          db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount });
          embed.setColor(config.colors.success).setDescription(`✅ **Cashed out!** Floor ${floor}/${maxFloors}\nWon **${helpers.formatMoney(payout)}** (x${multi.toFixed(2)})`).setFooter(null);
          await btn.update({ embeds: [embed], components: [] }); collector.stop(); return;
        }

        floor++;
        const safe = helpers.random(0, 5);
        const chosen = parseInt(btn.customId.split('_')[2]);

        if (chosen !== safe) {
          gameOver = true;
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`💥 **Floor ${floor} collapsed!** You fell!\nLost ${helpers.formatMoney(amount)}`).setFooter(null);
          await btn.update({ embeds: [embed], components: [] }); collector.stop();
        } else if (floor >= maxFloors) {
          gameOver = true;
          const multi = getMultiplier(floor);
          const payout = Math.floor(amount * multi);
          db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount });
          embed.setColor(config.colors.success).setDescription(`🏆 **You reached the top!** Floor ${floor}/${maxFloors}\nWon **${helpers.formatMoney(payout)}** (x${multi.toFixed(2)})`).setFooter(null);
          await btn.update({ embeds: [embed], components: [] }); collector.stop();
        } else {
          embed.setDescription(`Floor: **${floor + 1}** / ${maxFloors}\nMultiplier: **x${getMultiplier(floor).toFixed(2)}**\nCashout: ${helpers.formatMoney(Math.floor(amount * getMultiplier(floor)))}\n\n✅ Safe! Choose next!`);
          await btn.update({ embeds: [embed], components: [...buildFloorButtons(floor), cashoutRow] });
        }
      });

      collector.on('end', async () => {
        if (!gameOver) {
          gameOver = true;
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error).setDescription(`⏰ **Timed out!** Lost ${helpers.formatMoney(amount)}`).setFooter(null);
          try { await botMsg.edit({ embeds: [embed], components: [] }); } catch (_) {}
        }
      });
    },
  },
  // ===== WHEEL =====
  {
    name: 'wheel',
    aliases: ['wheeloffortune'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&wheel <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const segments = [
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x1.5', multi: 1.5, color: 0xE67E22, emoji: '🟠' },
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x2', multi: 2, color: 0xF1C40F, emoji: '🟡' },
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x3', multi: 3, color: 0x2ECC71, emoji: '🟢' },
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x5', multi: 5, color: 0x3498DB, emoji: '🔵' },
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x10', multi: 10, color: 0x9B59B6, emoji: '🟣' },
        { label: 'Lose', multi: 0, color: 0xFF0000, emoji: '💀' },
        { label: 'x1.2', multi: 1.2, color: 0x1ABC9C, emoji: '🩵' },
      ];

      const idx = helpers.random(0, segments.length - 1);
      const result = segments[idx];

      db.updateUser(userId, { wallet: data.wallet - amount });
      let payout = 0;
      if (result.multi > 0) { payout = Math.floor(amount * result.multi); db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount }); }
      else { db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount }); }

      const embed = new EmbedBuilder().setTitle('🎡 Wheel of Fortune').setColor(result.color)
        .setDescription(`**🎡 Landed on: ${result.emoji} ${result.label}**`)
        .addFields(
          { name: 'Bet', value: helpers.formatMoney(amount), inline: true },
          { name: 'Outcome', value: result.multi > 0 ? `✅ Won **${helpers.formatMoney(payout)}**!` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== BACCARAT =====
  {
    name: 'baccarat',
    aliases: ['bac'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const bet = args[1]?.toLowerCase();
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);

      if (!amount || amount < 1 || !['player', 'banker', 'tie'].includes(bet)) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&baccarat <amount> <player|banker|tie>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      function draw() { const v = helpers.random(0, 12); return v >= 10 ? 0 : v; }
      let p1 = draw(), p2 = draw(), b1 = draw(), b2 = draw();
      let pT = (p1 + p2) % 10, bT = (b1 + b2) % 10;

      if (pT <= 5) { const p3 = draw(); pT = (pT + p3) % 10; if (bT <= 5) { const b3 = draw(); bT = (bT + b3) % 10; } }
      else if (bT <= 5) { const b3 = draw(); bT = (bT + b3) % 10; }

      const result = pT > bT ? 'player' : bT > pT ? 'banker' : 'tie';
      const won = bet === result;
      const multi = bet === 'tie' ? 8 : 1.95;

      db.updateUser(userId, { wallet: data.wallet - amount });
      let payout = 0;
      if (won) { payout = Math.floor(amount * multi); db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + payout - amount }); }
      else { db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount }); }

      const embed = new EmbedBuilder().setTitle('🎴 Baccarat').setColor(won ? config.colors.success : config.colors.error)
        .addFields(
          { name: '🎴 Player', value: `${p1} + ${p2} = **${pT}**`, inline: true },
          { name: '🏦 Banker', value: `${b1} + ${b2} = **${bT}**`, inline: true },
          { name: 'Result', value: result === 'player' ? '🎴 **Player wins!**' : result === 'banker' ? '🏦 **Banker wins!**' : '🤝 **Tie!**', inline: false },
          { name: 'Your Bet', value: bet.charAt(0).toUpperCase() + bet.slice(1), inline: true },
          { name: 'Outcome', value: won ? `✅ Won **${helpers.formatMoney(payout)}**!` : `❌ Lost **${helpers.formatMoney(amount)}**!`, inline: true },
        );
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== RPS =====
  {
    name: 'rps',
    aliases: ['rockpaperscissors'],
    async execute(msg, args) {
      const choice = args[0]?.toLowerCase();
      const amount = getAmount(args[1]);
      const userId = msg.author.id;
      const data = db.getOrCreateUser(userId);
      if (!choice || !['rock', 'paper', 'scissors', 'r', 'p', 's'].includes(choice)) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&rps <rock|paper|scissors> <amount>`')] });
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Specify a valid amount.')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      const short = { r: 'rock', p: 'paper', s: 'scissors' };
      const c = short[choice] || choice;
      const choices = ['rock', 'paper', 'scissors'];
      const emojis = { rock: '🪨', paper: '📄', scissors: '✂️' };
      const bot = choices[helpers.random(0, 2)];

      let result = '';
      if (c === bot) result = 'tie';
      else if ((c === 'rock' && bot === 'scissors') || (c === 'paper' && bot === 'rock') || (c === 'scissors' && bot === 'paper')) result = 'win';
      else result = 'lose';

      db.updateUser(userId, { wallet: data.wallet - amount });
      let payout = 0;
      if (result === 'tie') { db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount }); payout = amount; }
      else if (result === 'win') { payout = Math.floor(amount * 2); db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + payout, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + amount }); }
      else { db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount }); }

      const resultText = result === 'win' ? '✅ **You win!**' : result === 'lose' ? '❌ **You lose!**' : '🤝 **Tie!**';
      const embed = new EmbedBuilder().setTitle('✂️ RPS').setColor(result === 'win' ? config.colors.success : result === 'lose' ? config.colors.error : config.colors.info)
        .setDescription(`${emojis[c]} **${c}** vs ${emojis[bot]} **${bot}**\n\n${resultText}`)
        .addFields({ name: 'Outcome', value: result === 'win' ? `Won ${helpers.formatMoney(amount)}!` : result === 'tie' ? 'Money returned!' : `Lost ${helpers.formatMoney(amount)}!`, inline: false });
      msg.channel.send({ embeds: [embed] });
    },
  },
  // ===== TRIVIA =====
  {
    name: 'trivia',
    aliases: ['quiz'],
    async execute(msg, args) {
      const amount = getAmount(args[0]);
      const userId = msg.author.id;
      let data = db.getOrCreateUser(userId);
      if (!amount || amount < 1) return msg.channel.send({ embeds: [helpers.errorEmbed('Usage: `&trivia <amount>`')] });
      if (data.wallet < amount) return msg.channel.send({ embeds: [helpers.insufficientFundsEmbed(amount, data.wallet)] });

      db.updateUser(userId, { wallet: data.wallet - amount });

      const questions = [
        { q: 'What is the capital of France?', options: ['London', 'Paris', 'Berlin', 'Madrid'], answer: 1 },
        { q: 'What planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Saturn'], answer: 2 },
        { q: 'What is the largest mammal?', options: ['Elephant', 'Blue Whale', 'Giraffe', 'Hippopotamus'], answer: 1 },
        { q: 'What year did WW2 end?', options: ['1944', '1945', '1946', '1947'], answer: 1 },
        { q: 'What is the chemical symbol for gold?', options: ['Go', 'Gd', 'Au', 'Ag'], answer: 2 },
        { q: 'Who painted the Mona Lisa?', options: ['Michelangelo', 'Da Vinci', 'Raphael', 'Donatello'], answer: 1 },
        { q: 'What is the speed of light (km/s)?', options: ['~200k', '~250k', '~300k', '~350k'], answer: 2 },
        { q: 'How many bones in adult human body?', options: ['186', '206', '226', '256'], answer: 1 },
        { q: 'What element is needed for combustion?', options: ['Nitrogen', 'Hydrogen', 'Oxygen', 'Carbon'], answer: 2 },
        { q: 'What is √144?', options: ['10', '11', '12', '13'], answer: 2 },
        { q: 'Which country has the most population?', options: ['China', 'India', 'USA', 'Indonesia'], answer: 1 },
      ];

      const q = questions[helpers.random(0, questions.length - 1)];
      const letters = ['🇦', '🇧', '🇨', '🇩'];

      const embed = new EmbedBuilder().setTitle('❓ Trivia').setColor(config.colors.game)
        .setDescription(`**${q.q}**\n\n${q.options.map((o, i) => `${letters[i]} ${o}`).join('\n')}\n\nReward: **${helpers.formatMoney(amount * 2)}**\nTime: **15s**`);

      const row = new ActionRowBuilder();
      for (let i = 0; i < 4; i++) row.addComponents(new ButtonBuilder().setCustomId(`triv_${i}`).setEmoji(letters[i]).setStyle(ButtonStyle.Primary));

      const botMsg = await msg.channel.send({ embeds: [embed], components: [row] });
      const collector = botMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 15000 });
      let answered = false;

      collector.on('collect', async (btn) => {
        if (btn.user.id !== userId) return btn.reply({ content: 'Not your question!', ephemeral: true });
        if (answered) return;
        answered = true;

        const picked = parseInt(btn.customId.replace('triv_', ''));
        const correct = picked === q.answer;

        if (correct) {
          db.updateUser(userId, { wallet: db.getOrCreateUser(userId).wallet + amount * 2, total_earned: (db.getOrCreateUser(userId).total_earned || 0) + amount });
          embed.setColor(config.colors.success)
            .setDescription(`**${q.q}**\n\n${q.options.map((o, i) => `${picked === i ? '👉' : '  '} ${letters[i]} ${o}${i === q.answer ? ' ✅' : ''}`).join('\n')}\n\n✅ **Correct!** You won ${helpers.formatMoney(amount * 2)}!`);
        } else {
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error)
            .setDescription(`**${q.q}**\n\n${q.options.map((o, i) => `${picked === i ? '👉' : '  '} ${letters[i]} ${o}${i === q.answer ? ' ✅' : ''}`).join('\n')}\n\n❌ **Wrong!** Answer: **${q.options[q.answer]}**. Lost ${helpers.formatMoney(amount)}!`);
        }
        await btn.update({ embeds: [embed], components: [] }); collector.stop();
      });

      collector.on('end', async () => {
        if (!answered) {
          db.updateUser(userId, { total_lost: (db.getOrCreateUser(userId).total_lost || 0) + amount });
          embed.setColor(config.colors.error)
            .setDescription(`**${q.q}**\n\n${q.options.map((o, i) => `${letters[i]} ${o}`).join('\n')}\n\n⏰ **Time ran out!** Lost ${helpers.formatMoney(amount)}!`);
          try { await botMsg.edit({ embeds: [embed], components: [] }); } catch (_) {}
        }
      });
    },
  },
];

module.exports = games2;

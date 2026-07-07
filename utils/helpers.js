const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');

function formatMoney(amount) {
  return `💰 $${Number(amount).toLocaleString()}`;
}

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function simpleEmbed(title, description, color = config.colors.info) {
  return new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(color);
}

function errorEmbed(description) {
  return simpleEmbed('❌ Error', description, config.colors.error);
}

function successEmbed(description) {
  return simpleEmbed('✅ Success', description, config.colors.success);
}

function balanceEmbed(user, data) {
  return new EmbedBuilder()
    .setTitle(`${user.username}'s Balance`)
    .setColor(config.colors.economy)
    .setThumbnail(user.displayAvatarURL())
    .addFields(
      { name: '💵 Wallet', value: formatMoney(data.wallet), inline: true },
      { name: '🏦 Bank', value: `${formatMoney(data.bank)} / ${formatMoney(data.bank_max)}`, inline: true },
      { name: '📊 Net Worth', value: formatMoney(data.wallet + data.bank), inline: true },
    );
}

function cooldownEmbed(action, remainingMs) {
  const mins = Math.ceil(remainingMs / 60000);
  const secs = Math.ceil((remainingMs % 60000) / 1000);
  if (mins >= 1) {
    return errorEmbed(`⏳ You must wait **${mins} minute${mins > 1 ? 's' : ''}** before using \`${action}\` again.`);
  }
  return errorEmbed(`⏳ You must wait **${secs} second${secs > 1 ? 's' : ''}** before using \`${action}\` again.`);
}

function insufficientFundsEmbed(needed, current) {
  return errorEmbed(`You need ${formatMoney(needed)} but only have ${formatMoney(current)}!`);
}

module.exports = {
  formatMoney,
  random,
  shuffleArray,
  simpleEmbed,
  errorEmbed,
  successEmbed,
  balanceEmbed,
  cooldownEmbed,
  insufficientFundsEmbed,
};

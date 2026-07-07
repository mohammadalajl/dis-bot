const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const config = require('../config.json');

const afkCmd = [
  {
    name: 'afk',
    aliases: ['away'],
    async execute(msg, args) {
      const reason = args.join(' ') || 'AFK';
      db.setAfk(msg.author.id, msg.guild.id, reason);
      const embed = new EmbedBuilder()
        .setTitle('🛌 AFK')
        .setDescription(`${msg.author}, you are now AFK.\n**Reason:** ${reason}\n\nYou'll be marked back when you send a message.`)
        .setColor(config.colors.info);
      msg.channel.send({ embeds: [embed] });
    },
  },
];

module.exports = afkCmd;

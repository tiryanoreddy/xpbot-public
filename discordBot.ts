import { Client, GatewayIntentBits, Events, Partials, EmbedBuilder } from 'discord.js';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

interface UserData {
  xp: number;
  level: number;
}

const userXP: Map<string, UserData> = new Map();

// 🟨 XP Role Mapping
const levelRoles: Record<number, string> = {
  1: '123456789012345678',
  5: '234567890123456789',
  10: '345678901234567890'
};

function calculateXPNeeded(level: number): number {
  return 5 * level * level + 50 * level + 100;
}

function getUserData(userId: string): UserData {
  if (!userXP.has(userId)) {
    userXP.set(userId, { xp: 0, level: 0 });
  }
  return userXP.get(userId)!;
}

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;

  const userData = getUserData(message.author.id);
  userData.xp += Math.floor(Math.random() * 15) + 10;

  const xpNeeded = calculateXPNeeded(userData.level);
  if (userData.xp >= xpNeeded) {
    userData.xp -= xpNeeded;
    userData.level++;

    await message.channel.send(
      \`\${message.author} leveled up to **Level \${userData.level}**! 🎉\`
    );

    const roleId = levelRoles[userData.level];
    if (roleId) {
      const role = message.guild.roles.cache.get(roleId);
      if (role) {
        const member = await message.guild.members.fetch(message.author.id);
        await member.roles.add(role);
        message.channel.send(\`\${message.author} has earned the role **\${role.name}**!\`);
      }
    }
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;

  const prefix = '!';
  if (!message.content.startsWith(prefix)) return;

  const [command] = message.content.slice(prefix.length).trim().split(' ');

  if (command === 'rank') {
    const userData = getUserData(message.author.id);
    const nextXP = calculateXPNeeded(userData.level);
    const progress = Math.floor((userData.xp / nextXP) * 100);

    const embed = new EmbedBuilder()
      .setTitle(\`\${message.author.username}'s Rank\`)
      .addFields(
        { name: 'Level', value: \`\${userData.level}\`, inline: true },
        { name: 'XP', value: \`\${userData.xp} / \${nextXP}\`, inline: true },
        { name: 'Progress', value: \`\${progress}%\`, inline: true }
      )
      .setColor(0x00AE86)
      .setThumbnail(message.author.displayAvatarURL());

    message.channel.send({ embeds: [embed] });
  }
});

client.once(Events.ClientReady, (c) => {
  console.log(\`✅ Logged in as \${c.user.tag}\`);
});

client.login(process.env.DISCORD_TOKEN);
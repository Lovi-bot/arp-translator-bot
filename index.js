import { Client, GatewayIntentBits, Partials } from 'discord.js';
import fetch from 'node-fetch';

// ==========================
// 🔧 KONFIGURATION
// ==========================

// Bot-Token kommt als ENV-Variable aus Railway
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;

// Name deines Family-Chats
const FAMILY_CHANNEL_NAME = 'family-chat';

// Exakte Namen der Chat-Sprachkanäle (später anpassbar)
const LANGUAGE_CHANNELS = {
  en: 'chat-english',
  de: 'chat-deutsch',
  es: 'chat-spanish',
  pl: 'chat-polish',
  ru: 'chat-russian',
  fr: 'chat-french',
  ar: 'chat-arabic',
  tr: 'chat-turkish'
};

// Übersetzungs-API (kostenlos)
const TRANSLATE_URL = 'https://libretranslate.com/translate';

// ==========================
// 🤖 DISCORD CLIENT
// ==========================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// ==========================
// 🌐 Text übersetzen
// ==========================

async function translateText(text, targetLang) {
  try {
    const res = await fetch(TRANSLATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
        source: 'auto',
        target: targetLang,
        format: 'text'
      })
    });

    if (!res.ok) {
      console.error(`Fehler bei Übersetzung (${targetLang}):`, res.status, await res.text());
      return null;
    }

    const data = await res.json();
    return data.translatedText || null;
  } catch (err) {
    console.error('Übersetzungsfehler:', err);
    return null;
  }
}

// ==========================
// 📩 Nachrichten-Handler
// ==========================

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild || !message.channel) return;

  if (message.channel.name !== FAMILY_CHANNEL_NAME) return;

  const originalText = message.content?.trim();
  if (!originalText) return;

  console.log(`Family-Chat: ${message.author.tag}: ${originalText}`);

  const guild = message.guild;

  for (const [langCode, channelName] of Object.entries(LANGUAGE_CHANNELS)) {
    const targetChannel = guild.channels.cache.find(
      (ch) => ch.name === channelName && ch.isTextBased()
    );

    if (!targetChannel) {
      console.warn(`Kanal für ${langCode}: ${channelName} nicht gefunden.`);
      continue;
    }

    const translated = await translateText(originalText, langCode);
    if (!translated) {
      console.warn(`Übersetzung fehlgeschlagen für ${langCode}`);
      continue;
    }

    const header = `**[Family-Chat → ${langCode.toUpperCase()}]** von **${message.author.username}**:`;
    await targetChannel.send({
      content: `${header}\n${translated}`
    });
  }
});

// ==========================
// 🚀 Bot starten
// ==========================

client.once('ready', () => {
  console.log(`Bot eingeloggt als ${client.user.tag}`);
});

if (!DISCORD_TOKEN) {
  console.error('Fehler: Kein DISCORD_TOKEN gesetzt!');
} else {
  client.login(DISCORD_TOKEN);
}

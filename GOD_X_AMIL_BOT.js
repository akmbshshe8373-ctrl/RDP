// ╔══════════════════════════════════════════════════════════════╗
// ║                    👑 GØD X AMIL BOT ⚡                      ║
// ║        ᚔ᚜ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ᚛ᚔ                       ║
// ║    WhatsApp Baileys Multi-Device Core + Poll + Arise Media   ║
// ║         + 10-Line War Styles + Fleet Synchronizer 💣        ║
// ╚══════════════════════════════════════════════════════════════╝

import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    delay,
    fetchLatestBaileysVersion,
    Browsers,
    downloadMediaMessage,
    jidNormalizedUser
} from '@whiskeysockets/baileys';
import { Boom }          from '@hapi/boom';
import pino              from 'pino';
import fs                from 'fs';
import path              from 'path';
import http              from 'http';
import readline          from 'readline';
import { execFile }      from 'child_process';
import { promisify }     from 'util';

const execFileAsync = promisify(execFile);
const MENU_PORT = parseInt(process.env.MENU_PORT || '3030', 10);
// list  = .menu sends a tappable WhatsApp list inside chat (default)
// image = .menu sends the manga screen-menu card image (video style)
// html  = .menu sends the HTML file instead
const MENU_DELIVERY = (process.env.MENU_DELIVERY || 'html').toLowerCase();

// Comic-style "screen menu" HTML (matches the forwarded image menu card in chat)
const SCREEN_MENU_HTMLS = [
    './GOD_X_AMIL_SCREEN_MENU.html',
    'c:/Users/amila/Desktop/GOD_X_AMIL_SCREEN_MENU.html',
    'c:/Users/amila/Downloads/ANTI-GRAVITY/GOD_X_AMIL_SCREEN_MENU.html'
];

/** Native tappable WhatsApp list menu — stays inside the chat, no browser. */
async function sendInteractiveMenu(socket, chat) {
    const row = (title, description, rowId) => ({ title, description, rowId });
    const listMessage = {
        title: '👑 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 ⚡',
        description: 'Tap any option to run it instantly 👇',
        buttonText: 'OPEN MENU',
        listType: 1,
        footerText: 'AMIL',
        sections: [
            { title: '📜 MENU', rows: [
                row('Beranda', 'Main screen menu', '.menu'),
                row('Semua Fitur', 'All commands • page 1', '.menu all 1'),
                row('Profil Bot', 'Mode, prefix, tema', '.menu profil'),
                row('Cari Fitur', 'Search a command', '.menu search menu')
            ]},
            { title: 'ℹ️ INFO', rows: [
                row('.ping', 'Check bot latency', '.ping'),
                row('.status', 'System status', '.status')
            ]},
            { title: '🤖 AI', rows: [
                row('.aiimg', 'Generate AI image', '.aiimg'),
                row('.tts', 'Text to speech', '.tts')
            ]},
            { title: '🎵 MUSIC', rows: [
                row('.song', 'Play trending hit', '.song'),
                row('.phonk', 'Play phonk track', '.phonk')
            ]},
            { title: '👑 OWNER', rows: [
                row('.admin', 'Claim owner in DM', '.admin'),
                row('.menusong', 'Toggle auto menu song', '.menusong'),
                row('.add', 'Pair new bot node', '.add')
            ]},
            { title: '📁 KATEGORI', rows: [
                row('Sovereign', 'Arrival commands', '.menu sovereign'),
                row('PFP & Music', 'Profile photos & songs', '.menu pfp'),
                row('Authority', 'Owner / public control', '.menu authority'),
                row('NC (f1-f5)', 'Name change cycles', '.menu nc'),
                row('War & Raid', 'Spam / attack set', '.menu war'),
                row('Slide', 'Auto reply set', '.menu slide'),
                row('Group', 'Group management', '.menu group')
            ]}
        ]
    };
    // Baileys v6 sendMessage() treats listMessage as media, so send it
    // through the low-level relay path instead. Fallback = HTML document.
    try {
        await socket.relayMessage(chat, { listMessage }, {});
        return true;
    } catch (e) {
        console.error('[MenuList] Native list failed:', e.message);
        await sendHtmlMenuDocument(socket, chat);
        return false;
    }
}

async function sendHtmlMenuDocument(socket, chat) {
    const htmlPath = SCREEN_MENU_HTMLS.find(p => fs.existsSync(p));
    if (!htmlPath) {
        await socket.sendMessage(chat, { text: '❌ GOD_X_AMIL_SCREEN_MENU.html not found.' });
        return false;
    }
    await socket.sendMessage(chat, {
        document: fs.readFileSync(htmlPath),
        fileName: 'GOD_X_AMIL_SCREEN_MENU.html',
        mimetype: 'text/html',
        caption: `🃏 *GØD X AMIL • SCREEN MENU*\nOpen in any browser for interactive search, tabs & tap-to-copy!`
    });
    return true;
}

const BROWSER_CANDIDATES = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

/**
 * Render the manga "screen menu" card to a tightly-cropped PNG.
 * Height is computed from the view so WhatsApp never shows a blank bottom area.
 */
async function renderMenuCardPng(queryParams = '') {
    const browserPath = BROWSER_CANDIDATES.find(p => fs.existsSync(p));
    if (!browserPath) return null;
    ensureDir('./store');

    const q = queryParams || '';
    let height;
    if (/tab=profile/.test(q)) height = 575;
    else if (/tab=home/.test(q)) height = 900;
    else if (/tab=all/.test(q)) height = 640;
    else height = 895; // category / sub-category / search (7 rows + pager)

    const outPath = path.resolve(`./store/menu_shot_${Date.now()}.png`);
    const url = `http://127.0.0.1:${MENU_PORT}/?shot=1${q ? '&' + q : ''}`;
    try {
        await execFileAsync(browserPath, [
            '--headless=new',
            '--disable-gpu',
            '--no-sandbox',
            '--hide-scrollbars',
            '--default-background-color=00000000',
            `--window-size=460,${height}`,
            '--force-device-scale-factor=2',
            '--virtual-time-budget=1500',
            `--screenshot=${outPath}`,
            url
        ], { timeout: 15000 });
        if (fs.existsSync(outPath)) {
            const buf = fs.readFileSync(outPath);
            try { fs.unlinkSync(outPath); } catch {}
            return buf;
        }
    } catch (e) {
        console.error('[MenuRender] Screenshot error:', e.message);
        try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch {}
    }
    return null;
}

// ─────────────────────────────────────────────────────────────
//  STORAGE PATHS
// ─────────────────────────────────────────────────────────────
const PATH_AUTH    = (id) => `./sessions/${id}`;
const PATH_USERS   = './store/users.json';
const PATH_NETWORK = './store/network.json';
const PATH_TIMING  = './store/timing.json';
const PATH_ARISE   = './store/arise.json';
const PATH_THEMES  = './store/themes.json';
const PATH_CONFIG  = './store/config.json';
const PATH_PFPS    = './store/pfps.json';
const DIR_PFPS     = './store/pfps';

const CUSTOM_PATHS = [
    "c:/Users/amila/OneDrive/Desktop/KUCH BHI.txt",
    "c:/Users/amila/Desktop/KUCH BHI.txt",
    "./KUCH BHI.txt",
    "./custom_lines.txt"
];

function getCustomLines() {
    for (const p of CUSTOM_PATHS) {
        if (fs.existsSync(p)) {
            try {
                const content = fs.readFileSync(p, 'utf8');
                const lines = content.split('\n')
                    .map(l => l.trim())
                    .filter(l => l && !l.startsWith('#'));
                if (lines.length > 0) return lines;
            } catch {}
        }
    }
    return [];
}

// ─────────────────────────────────────────────────────────────
//  EMOJI BANKS (Name Change Sets)
// ─────────────────────────────────────────────────────────────
const SETS = {
    faces:   ['🤡','🥸','😶‍🌫️','🫠','🥴','🤑','😈','👿','😵‍💫','🤧','🥲','😬','🫡','🧑‍💻','🧐'],
    hearts:  ['🎋','🎍','🪴','🎑','🌾','🍀','🌴','🪦','🌵','🎄','🍄','🍃','🌿','🍁','🌴'],
    hands:   ['🍕','🍔','🌮','🍜','🍣','🍩','🧁','🍰','🧋','🥞','🫔','🥙','🧆','🥗','🫕'],
    flowers: ['🏗️','🏚️','🏠','🏡','🏢','🏣','🏤','🏥','🏦','🏧','🏨','🏩','🏪','🏫','🏬'],
    sky:     ['⚽','🏀','🏈','⚾','🎾','🏐','🏐','🥏','🎱','🏑','🏒','🥍','🏸','🥊','🪃'],
    animals: ['🎸','🎹','🎺','🎻','🥁','🪕','🎷','🪗','🎙️','🎚️','🎛️','📻','🪘','🪈','🎼'],
    fruits:  ['🚂','🛳️','🏎️','🚁','🛻','🚡','🛶','🚤','🚠','🛺','🚜','🏍️','🛵','🚲','🛴'],
};

const FLAG_CYCLE = [
    '🇳🇵','🇧🇩','🇱🇰','🇲🇾','🇹🇭','🇻🇳','🇵🇭','🇮🇩','🇸🇬','🇰🇿',
    '🇺🇿','🇦🇿','🇬🇪','🇮🇶','🇮🇷','🇸🇾','🇯🇴','🇱🇧','🇾🇪','🇲🇳'
];

const EMO_CYCLE = [
    '🪬','🧿','🪩','🪸','🪼','🫎','🪿','🦤','🪭','🪮',
    '🪈','🪗','🪘','🪃','🪁','🫙','🪣','🫗','🪤','🪆'
];

const WORD_CYCLE = [
    '👑 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐒𝐎𝐕𝐄𝐑𝐄𝐈𝐆𝐍 𝐄𝐌𝐏𝐈𝐑𝐄 🇮🇳🔥',
    '⚡ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐔𝐍𝐒𝐓𝐎𝐏𝐏𝐀𝐁𝐋𝐄 𝐅𝐎𝐑𝐂𝐄 🇧🇩👑',
    '🔱 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐑𝐎𝐘𝐀𝐋 𝐃𝐎𝐌𝐈𝐍𝐈𝐎𝐍 🇳🇵✨',
    '🐉 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐃𝐑𝐀𝐆𝐎𝐍 𝐒𝐔𝐏𝐑𝐄𝐌𝐀𝐂𝐘 🇧🇹⚡',
    '🪐 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐆𝐀𝐋𝐀𝐂𝐓𝐈𝐂 𝐓𝐇𝐑𝐎𝐍𝐄 🇱🇰👑',
    '🔥 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐋𝐄𝐆𝐄𝐍𝐃 𝐍𝐄𝐕𝐄𝐑 𝐅𝐀𝐋𝐋𝐒 🇺🇸🔱',
    '💎 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐂𝐑𝐎𝐖𝐍 𝐎𝐅 𝐆𝐋𝐎𝐑𝐘 🇬🇧⚡',
    '🦁 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐓𝐇𝐄 𝐀𝐑𝐄𝐍𝐀 🇨🇦👑',
    '⚔️ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐈𝐍𝐕𝐈𝐍𝐂𝐈𝐁𝐋𝐄 𝐑𝐄𝐈𝐆𝐍 🇦🇺🔥',
    '🛡️ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐄𝐓𝐄𝐑𝐍𝐀𝐋 𝐋𝐄𝐆𝐀𝐂𝐘 🇷🇺🔱',
    '🌟 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐒𝐔𝐏𝐑𝐄𝐌𝐄 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 🇨🇳⚡',
    '👁️ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐍𝐄𝐗𝐔𝐒 𝐎𝐕𝐄𝐑𝐋𝐎𝐑𝐃 🇰🇷👑',
    '🌪️ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐒𝐓𝐎𝐑𝐌 𝐁𝐑𝐈𝐍𝐆𝐄𝐑 🇧🇷🔥',
    '🏆 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐂𝐇𝐀𝐌𝐏𝐈𝐎𝐍 𝐄𝐃𝐈𝐓𝐈𝐎𝐍 🇫🇷🔱',
    '✨ 𓆩𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋𓆪 • 𝐈𝐌𝐏𝐄𝐑𝐈𝐀𝐋 𝐏𝐎𝐖𝐄𝐑 🇩🇪👑'
];

const CUSTOM_SLIDE_LINES = [
    '👑 𝐁𝐎𝐋 𓆩🐉𓆪 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 • 𝐒𝐔𝐏𝐑𝐄𝐌𝐄 𝐄𝐌𝐏𝐄𝐑𝐎𝐑 ⚡',
    '⚡ 𝐒𝐈𝐃𝐄 𝐇𝐀𝐓𝐓 𝐍𝐎𝐑𝐌𝐈𝐄 • 𝐀𝐌𝐈𝐋 𝐎𝐍 𝐓𝐎𝐏 👑',
    '🔥 𝐋𝐄𝐆𝐄𝐍𝐃𝐒 𝐃𝐎𝐍𝐓 𝐓𝐀𝐋𝐊 • 𝐓𝐇𝐄𝐘 𝐑𝐔𝐋𝐄 🔱',
    '🐉 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 • 𝐔𝐍𝐁𝐄𝐀𝐓𝐀𝐁𝐋𝐄 𝐒𝐓𝐘𝐋𝐄 💎',
    '🪐 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐓𝐇𝐄 𝐑𝐎𝐘𝐀𝐋 𝐃𝐄𝐂𝐊 ⚡',
    '✨ 𝐏𝐎𝐖𝐄𝐑 • 𝐒𝐏𝐄𝐄𝐃 • 𝐏𝐑𝐄𝐂𝐈𝐒𝐈𝐎𝐍 — 𝐀𝐌𝐈𝐋 👑'
];

const WAR_4_STYLES = [
    '〘{TARGET}〙 👑 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 • 𝐒𝐔𝐏𝐑𝐄𝐌𝐄 𝐑𝐄𝐈𝐆𝐍 ⚡',
    '{TARGET} ☬ 𝐀𝐌𝐈𝐋 𝐎𝐍 𝐓𝐎𝐏 — 𝐍𝐎 𝐂𝐎𝐌𝐏𝐄𝐓𝐈𝐓𝐈𝐎𝐍 🔥',
    '{TARGET} 亗 𝐓𝐇𝐄 𝐂𝐑𝐎𝐖𝐍 𝐁𝐄𝐋𝐎𝐍𝐆𝐒 𝐓𝐎 𝐀𝐌𝐈𝐋 👑',
    '{TARGET} ꧁༒☬ 𝐒𝐀𝐋𝐔𝐓𝐄 𝐓𝐇𝐄 𝐊𝐈𝐍𝐆 • 𝐀𝐌𝐈𝐋 ☬༒꧂',
    '{TARGET} 亗 𝐀𝐌𝐈𝐋 ⚡ 𝐍𝐀𝐀𝐌 𝐘𝐀𝐀𝐃 𝐑𝐀𝐊𝐇 🔥👑',
    '{TARGET} 𓆩🔥𓆪 𝐔𝐍𝐒𝐓𝐎𝐏𝐏𝐀𝐁𝐋𝐄 𝐅𝐎𝐑𝐂𝐄 • 𝐀𝐌𝐈𝐋 𓆩🔥𓆪',
    '{TARGET} 亗 𝐑𝐎𝐘𝐀𝐋 𝐒𝐓𝐀𝐍𝐃𝐀𝐑𝐃 • 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 亗 😈',
    '{TARGET} 亗 𝐋𝐄𝐆𝐄𝐍𝐃𝐀𝐑𝐘 𝐒𝐓𝐀𝐓𝐔𝐒 • 𝐀𝐌𝐈𝐋 亗',
    '{TARGET} 𝐓𝐇𝐄 𝐎𝐍𝐄 𝐀𝐍𝐃 𝐎𝐍𝐋𝐘 • 𝐀𝐌𝐈𝐋 𓆩⚡𓆪',
    '{TARGET} ⚡ 𝐒𝐏𝐄𝐄𝐃 & 𝐏𝐑𝐄𝐂𝐈𝐒𝐈𝐎𝐍 • 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 ⚡',
    '{TARGET} 亗 𝐄𝐌𝐏𝐈𝐑𝐄 𝐎𝐅 𝐀𝐌𝐈𝐋 • 𝐍𝐄𝐕𝐄𝐑 𝐃𝐎𝐖𝐍 亗'
];

/**
 * 10 Lines Generator with *Bold* format & Double Spacing
 */
function render15LineBomb(templateStr, targetName) {
    const cleanTarget = (targetName || '').trim() || 'TARGET';
    const singleLine = templateStr.replace(/\{TARGET\}/g, cleanTarget);
    const lines = [];
    for (let i = 0; i < 10; i++) {
        lines.push(`*${singleLine}*`);
    }
    return lines.join('\n\n');
}

/**
 * Parses target and millisecond delay from command arguments (Default: 200ms)
 */
function parseTargetAndMs(args, defaultMs = 200) {
    if (!args || args.length === 0) {
        return { target: 'TARGET', ms: defaultMs };
    }
    const last = args[args.length - 1];
    if (/^\d+$/.test(last)) {
        const msVal = parseInt(last, 10);
        const nameParts = args.slice(0, args.length - 1);
        const target = nameParts.join(' ').trim() || 'TARGET';
        return { target, ms: Math.max(msVal, 0) };
    }
    return { target: args.join(' ').trim() || 'TARGET', ms: defaultMs };
}

// ─────────────────────────────────────────────────────────────
//  FONT CONVERTERS
// ─────────────────────────────────────────────────────────────
const GLYPH = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',
    m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ',
    A:'ᴀ',B:'ʙ',C:'ᴄ',D:'ᴅ',E:'ᴇ',F:'ғ',G:'ɢ',H:'ʜ',I:'ɪ',J:'ᴊ',K:'ᴋ',L:'ʟ',
    M:'ᴍ',N:'ɴ',O:'ᴏ',P:'ᴘ',Q:'ǫ',R:'ʀ',S:'ꜱ',T:'ᴛ',U:'ᴜ',V:'ᴠ',W:'ᴡ',X:'x',Y:'ʏ',Z:'ᴢ'
};
const g = str => String(str).split('').map(c => GLYPH[c] ?? c).join('');

const DRAGON_GLYPH = {
    A:'𝗔',B:'𝗕',C:'𝗖',D:'𝗗',E:'𝗘',F:'𝗙',G:'𝗚',H:'𝗛',I:'𝗜',J:'𝗝',K:'𝗞',L:'𝗟',
    M:'𝗠',N:'𝗡',O:'𝗢',P:'𝗣',Q:'𝗤',R:'𝗥',S:'𝗦',T:'𝗧',U:'𝗨',V:'𝗩',W:'𝗪',X:'𝗫',
    Y:'𝗬',Z:'𝗭',
    a:'𝗮',b:'𝗯',c:'𝗰',d:'𝗱',e:'𝗲',f:'𝗳',g:'𝗴',h:'𝗵',i:'𝗶',j:'𝗷',k:'𝗸',l:'𝗹',
    m:'𝗺',n:'𝗻',o:'𝗼',p:'𝗽',q:'𝗾',r:'𝗿',s:'𝘀',t:'𝘁',u:'𝘂',v:'𝘃',w:'𝘄',x:'𝘅',
    y:'𝘆',z:'𝘇',
    0:'𝟬',1:'𝟭',2:'𝟮',3:'𝟯',4:'𝟰',5:'𝟱',6:'𝟲',7:'𝟳',8:'𝟴',9:'𝟵'
};
const dark = str => [...String(str)].map(c => DRAGON_GLYPH[c] ?? c).join('');

// ─────────────────────────────────────────────────────────────
//  SOVEREIGN ARRIVAL BANNER BUILDER (Luxury Symmetrical Unicode Design)
// ─────────────────────────────────────────────────────────────
function buildArrivalText(userTag = 'AMIL', customCaption = '') {
    const rawTag = String(userTag).replace('@s.whatsapp.net', '').replace(/@.+/, '');
    const cleanCaption = String(customCaption || '')
        .replace(/🏴\s*\*?SOVEREIGN ARRIVAL\*?\s*🏴/gi, '')
        .replace(/━❬\s*𓆩『.*?』𓆪\s*❭━/gi, '')
        .replace(/亗\s*.*?\s*亗.*?(?:\n|$)/gi, '')
        .replace(/👑\s*@\S+/gi, '')
        .replace(/🤖\s*GØD X AMIL BOT[^\n]*/gi, '')
        .replace(/🔥\s*SUPREME EMPEROR[^\n]*/gi, '')
        .replace(/🔱\s*░≪[^≫]*≫░\s*🔱/gi, '')
        .replace(/╭[━\s\S]*?╰[━\s]*/g, '')
        .trim();

    return `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃   👑 ᚔ᚜ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ᚛ᚔ 👑   ┃
┃   ⚡ ░≪ 𝐒𝐎𝐕𝐄𝐑𝐄𝐈𝐆𝐍 𝐀𝐑𝐑𝐈𝐕𝐀𝐋 ≫░ ⚡   ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

*亗 𝐒𝐔𝐏𝐑𝐄𝐌𝐄 𝐄𝐌𝐏𝐄𝐑𝐎𝐑 • 𝐀𝐌𝐈𝐋 👑 𝐍𝐀𝐀𝐌 𝐘𝐀𝐀𝐃 𝐑𝐀𝐊𝐇 🔥⚡*
${cleanCaption ? `\n💬 *${cleanCaption}*\n` : ''}
╭━━━━━━━━━━━━━━━━━━━━╮
┃ 👑 𝐎𝐰𝐧𝐞𝐫: @${rawTag}
┃ 🤖 𝐍𝐨𝐝𝐞: 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 ⚡
┃ 🔥 𝐒𝐭𝐚𝐭𝐮𝐬: 𝐒𝐔𝐏𝐑𝐄𝐌𝐄 𝐄𝐌𝐏𝐄𝐑𝐎𝐑 🔱
╰━━━━━━━━━━━━━━━━━━━━╯

━❬ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ❭━
🔱 ░≪ 𝑃𝑂𝑊𝐸𝑅𝐸𝐷 𝐵𝑌 𝐀𝐌𝐈𝐋 ≫░ 🔱`;
}

// ─────────────────────────────────────────────────────────────
//  MULTI-BOT NODE BADGES & REACTION PERSONALITIES
// ─────────────────────────────────────────────────────────────
const NODE_PROFILES = [
    { name: 'ALPHA',   emoji: '👑', badge: '👑 ᚔ GØD X AMIL ALPHA ᚔ 👑',   role: 'COMMANDER' },
    { name: 'PHOENIX', emoji: '⚡', badge: '⚡ ᚔ GØD X AMIL PHOENIX ᚔ ⚡', role: 'STRIKER' },
    { name: 'VORTEX',  emoji: '🔱', badge: '🔱 ᚔ GØD X AMIL VORTEX ᚔ 🔱',  role: 'WARLORD' },
    { name: 'TITAN',   emoji: '🪐', badge: '🪐 ᚔ GØD X AMIL TITAN ᚔ 🪐',   role: 'DESTROYER' },
    { name: 'DRAGON',  emoji: '🐉', badge: '🐉 ᚔ GØD X AMIL DRAGON ᚔ 🐉',  role: 'OVERLORD' },
    { name: 'REAPER',  emoji: '🩸', badge: '🩸 ᚔ GØD X AMIL REAPER ᚔ 🩸',  role: 'EXECUTOR' },
    { name: 'SHADOW',  emoji: '☠️', badge: '☠️ ᚔ GØD X AMIL SHADOW ᚔ ☠️',  role: 'ASSASSIN' },
    { name: 'SPECTER', emoji: '👁️', badge: '👁️ ᚔ GØD X AMIL SPECTER ᚔ 👁️', role: 'NEXUS' }
];

function getNodeProfile(sessionId) {
    const num = parseInt(String(sessionId || 'X1').replace(/\D/g, ''), 10) || 1;
    const idx = (num - 1) % NODE_PROFILES.length;
    return NODE_PROFILES[idx];
}

const PHONK_TRACKS = [
    'Metamorphosis Interworld',
    'Murder In My Mind Kordhell',
    'Sahara Hensonn',
    'Rave Dxrk',
    'Close Eyes DVRST',
    'Override KSLV Noh',
    'Neon Blade MoonDeity',
    'Funk Universo Irokz',
    'Slava Funk MVSTERIOUS',
    'Montagem Mysterious Game'
];

// ─────────────────────────────────────────────────────────────
//  TRENDING NEW 2024-2026 HINDI/PUNJABI/DESI & PHONK HITS
// ─────────────────────────────────────────────────────────────
const TRENDING_NEW_TRACKS = [
    ...PHONK_TRACKS,
    'Winning Speech Karan Aujla',
    'Tauba Tauba Karan Aujla',
    'Softly Karan Aujla',
    'White Brown Black Karan Aujla',
    'Admiring You Karan Aujla',
    'Antidote Karan Aujla',
    '52 Bars Karan Aujla',
    'On Top Karan Aujla',
    'With You AP Dhillon',
    'Dil Nu AP Dhillon',
    'Summer High AP Dhillon',
    'Excuses AP Dhillon',
    'Brown Munde AP Dhillon',
    'Old Money AP Dhillon',
    'Cheques Shubh',
    'Still Rollin Shubh',
    'Baller Shubh',
    'King Shit Shubh',
    'One Love Shubh',
    'Supreme Shubh',
    'Soulmate Badshah Arijit Singh',
    'Players Badshah Karan Aujla',
    'Genda Phool Badshah',
    'Hass Hass Diljit Dosanjh Sia',
    'Born to Shine Diljit Dosanjh',
    'Naina Diljit Dosanjh Badshah',
    'Lover Diljit Dosanjh',
    'G.O.A.T. Diljit Dosanjh',
    '295 Sidhu Moose Wala',
    'The Last Ride Sidhu Moose Wala',
    'Levels Sidhu Moose Wala',
    'So High Sidhu Moose Wala',
    'Basti Ka Hasti MC Stan',
    'Ek Din Pyaar MC Stan',
    'Maan Meri Jaan King',
    'Tu Aake Dekhle King',
    'O Maahi Arijit Singh',
    'Apna Bana Le Arijit Singh',
    'Chaleya Arijit Singh',
    'Heeriye Jasleen Royal Arijit Singh',
    'Sajni Arijit Singh',
    'Satranga Arijit Singh',
    'Big Dawgs Hanumankind',
    'Millionaire Yo Yo Honey Singh',
    'Glory Yo Yo Honey Singh',
    'Wishes Hasan Raheem Talwiinder',
    'Haseen Talwiinder',
    'Husn Anuv Jain',
    'Jo Tum Mere Ho Anuv Jain',
    'Sahiba Aditya Rikhari'
];

let shuffledSongQueue = [];
function pickNextTrack() {
    if (shuffledSongQueue.length === 0) {
        shuffledSongQueue = [...TRENDING_NEW_TRACKS];
        for (let i = shuffledSongQueue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledSongQueue[i], shuffledSongQueue[j]] = [shuffledSongQueue[j], shuffledSongQueue[i]];
        }
    }
    return shuffledSongQueue.pop();
}

// ─────────────────────────────────────────────────────────────
//  TINTA MANGA CATALOG & SUB-VIEW HELPERS
// ─────────────────────────────────────────────────────────────
const BOT_CATALOG = [
    {
        id: 'sovereign', name: 'Sovereign', icon: '👑',
        commands: [
            { cmd: '.amil', desc: 'Broadcast arrival + PFP + Song' },
            { cmd: '.amilx', desc: 'Set custom arrival media' },
            { cmd: '.resetamil', desc: 'Reset default arrival media' },
            { cmd: '.arise', desc: 'DM arrival setup wizard' }
        ]
    },
    {
        id: 'pfp', name: 'PFP & Music', icon: '📸',
        commands: [
            { cmd: '.setpfp', desc: 'Add 10-20+ PFPs in DM' },
            { cmd: '.donepfp', desc: 'Finish multi-PFP setup' },
            { cmd: '.pfplist', desc: 'Check saved PFP pool status' },
            { cmd: '.delpfp', desc: 'Remove PFP by index' },
            { cmd: '.clearpfp', desc: 'Clear all saved PFPs' },
            { cmd: '.menusong', desc: 'Toggle auto menu song' },
            { cmd: '.song', desc: 'Play from 60+ trending hits' },
            { cmd: '.phonk', desc: 'Play random Phonk hit track' }
        ]
    },
    {
        id: 'authority', name: 'Authority', icon: '🔐',
        commands: [
            { cmd: '.admin', desc: 'Claim bot owner in DM' },
            { cmd: '.unadmin', desc: 'Remove owner status' },
            { cmd: '.sub', desc: 'Grant group sub-user' },
            { cmd: '.unsub', desc: 'Revoke sub-user' },
            { cmd: '.status', desc: 'System RAM, uptime & fleet' },
            { cmd: '.ping', desc: 'Real-time WebSocket latency' },
            { cmd: '.clear', desc: 'Flush cache & message locks' },
            { cmd: '.add', desc: 'Pair new WhatsApp bot node' }
        ]
    },
    {
        id: 'nc', name: 'NC (f1-f5)', icon: '💉',
        commands: [
            { cmd: '.nc', desc: 'Fast subject loop (20-200ms)' },
            { cmd: '.delaync', desc: 'Set NC delay (20-200ms)' },
            { cmd: '.f1', desc: 'NC faces emoji cycle' },
            { cmd: '.f2', desc: 'NC nature & hearts cycle' },
            { cmd: '.f3', desc: 'NC food emoji cycle' },
            { cmd: '.f4', desc: 'NC buildings emoji cycle' },
            { cmd: '.f5', desc: 'NC sports emoji cycle' },
            { cmd: '.stopnc', desc: 'Stop fast NC loop' },
            { cmd: '.fstop', desc: 'Stop f1-f5 NC loops' }
        ]
    },
    {
        id: 'war', name: 'War & Raid', icon: '⚔️',
        commands: [
            { cmd: '.spam', desc: '10-line styled message loop' },
            { cmd: '.attack', desc: 'High-speed styled flood' },
            { cmd: '.triple', desc: '3x burst message loop' },
            { cmd: '.stopspam', desc: 'Stop spam/attack loops' },
            { cmd: '.stoptriple', desc: 'Stop triple loop' }
        ]
    },
    {
        id: 'slide', name: 'Slide', icon: '🎯',
        commands: [
            { cmd: '.slide', desc: 'Auto-reply to target messages' },
            { cmd: '.rslide', desc: 'Auto-reply with random lines' },
            { cmd: '.swipe', desc: 'Reply to all group messages' },
            { cmd: '.txt', desc: 'Timed text flood loop' },
            { cmd: '.stopslide', desc: 'Stop target slide auto-reply' },
            { cmd: '.stopswipe', desc: 'Stop swipe mode' },
            { cmd: '.stoptxt', desc: 'Stop text flood' }
        ]
    },
    {
        id: 'media', name: 'Media & AI', icon: '🎙️',
        commands: [
            { cmd: '.tts', desc: 'Generate AI voice note' },
            { cmd: '.voiceatk', desc: 'Voice note flood loop' },
            { cmd: '.pic', desc: 'Repeated image loop' },
            { cmd: '.aiimg', desc: 'Flux AI image generator' },
            { cmd: '.stopvoice', desc: 'Stop voice flood' },
            { cmd: '.stoppic', desc: 'Stop image flood' }
        ]
    },
    {
        id: 'group', name: 'Group', icon: '👥',
        commands: [
            { cmd: '.lockgc', desc: 'Lock group (Admins only)' },
            { cmd: '.unlockgc', desc: 'Unlock group (Everyone)' },
            { cmd: '.tagall', desc: 'Mention all members' },
            { cmd: '.kick', desc: 'Remove member (reply)' },
            { cmd: '.promote', desc: 'Promote to admin' },
            { cmd: '.demote', desc: 'Demote admin' },
            { cmd: '.leave', desc: 'Bot exits group' },
            { cmd: '.reaction', desc: 'Toggle owner auto-react' },
            { cmd: '.stopall', desc: 'Halt all active loops' }
        ]
    },
    {
        id: 'menuview', name: 'Menu UI', icon: '📜',
        commands: [
            { cmd: '.menu', desc: 'Open main deck + PFP + Song' },
            { cmd: '.menu all', desc: 'Paginated all commands' },
            { cmd: '.menu search', desc: 'Search commands in chat' },
            { cmd: '.menu profil', desc: 'Live Tinta profile card' },
            { cmd: '.menuhtml', desc: 'Send interactive HTML menu' }
        ]
    }
];

const formatUptimeStr = (sec = process.uptime()) => {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`;
};

const ALL_CATALOG_CMDS = () => BOT_CATALOG.flatMap(c => c.commands.map(x => ({ ...x, category: c.name, icon: c.icon })));

const renderProfileText = (hub = null, session = null) => {
    const fleet = hub?.router?.getAll?.() || [];
    const online = fleet.filter(s => s.online).length;
    const totalCmds = ALL_CATALOG_CMDS().length;
    const clock = new Date().toLocaleTimeString('en-GB', { hour12: false });
    return `╔══════════════════════════════╗
║  👤 𝐓𝐈𝐍𝐓𝐀 𝐁𝐎𝐓 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 🃏     ║
╠══════════════════════════════╣
║ 👑 𝐍𝐚𝐦𝐞   : 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋
║ ⚙️ 𝐌𝐨𝐝𝐞   : Owner / Public
║ ⌨️ 𝐏𝐫𝐞𝐟𝐢𝐱 : . / x
║ ⏱️ 𝐔𝐩𝐭𝐢𝐦𝐞 : ${formatUptimeStr()}
║ 🕒 𝐂𝐥𝐨𝐜𝐤  : ${clock}
║ 🤖 𝐅𝐥𝐞𝐞𝐭  : ${online}/${fleet.length || 1} Online
║ ⭐ 𝐅𝐞𝐚𝐭𝐮𝐫𝐞𝐬: ${totalCmds} Commands
║ 📸 𝐏𝐅𝐏𝐬   : ${pfpStore?.items?.length || 0} Saved
║ 🎵 𝐌𝐮𝐬𝐢𝐜  : ${TRENDING_NEW_TRACKS.length} Hits & Phonk
║ 🎨 𝐓𝐡𝐞𝐦𝐞  : Amil
╚══════════════════════════════╝
💡 Tip: Type *.menu all 1* • *.menu search <word>* • *.menuhtml*`;
};

const renderCategoryText = (cat) => {
    const lines = cat.commands.map(c => `│ ✦ *${c.cmd}* ➜ ${c.desc}`).join('\n');
    return `╭── ${cat.icon} ⟨ ${cat.name.toUpperCase()} (${cat.commands.length}) ⟩ ──╮\n${lines}\n╰──────────────────────────────╯\n💡 *.menu* to go back • *.menuhtml* for interactive UI`;
};

const renderSearchText = (query) => {
    const q = query.trim().toLowerCase();
    const hits = ALL_CATALOG_CMDS().filter(c =>
        c.cmd.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
    if (!hits.length) return `🙁 *No matching commands found for:* "${query}"`;
    const lines = hits.slice(0, 15).map(c => `│ ✦ *${c.cmd}* (${c.category}) ➜ ${c.desc}`).join('\n');
    return `╭── 🔍 ⟨ SEARCH: ${query.toUpperCase()} (${hits.length}) ⟩ ──╮\n${lines}\n╰──────────────────────────────╯`;
};

const renderAllPaginatedText = (pageArg = 1) => {
    const all = ALL_CATALOG_CMDS();
    const perPage = 10;
    const totalPages = Math.max(1, Math.ceil(all.length / perPage));
    const page = Math.min(Math.max(1, parseInt(pageArg, 10) || 1), totalPages);
    const slice = all.slice((page - 1) * perPage, page * perPage);
    const lines = slice.map(c => `│ ✦ *${c.cmd}* ➜ ${c.desc}`).join('\n');
    return `╭── 📜 ⟨ ALL COMMANDS • PAGE ${page}/${totalPages} ⟩ ──╮\n${lines}\n╰──────────────────────────────╯\n➡️ Next: *.menu all ${page < totalPages ? page + 1 : 1}*`;
};

// ─────────────────────────────────────────────────────────────
//  MATRIX / NEXUS MENU DECK (Luxury Symmetrical Unicode Design)
// ─────────────────────────────────────────────────────────────
const MENU_TEXT = (hub = null, session = null) => {
    const profile = session ? getNodeProfile(session.id) : NODE_PROFILES[0];
    const fleet = hub?.router?.getAll?.() || [];
    const online = fleet.filter(s => s.online).length;
    const fleetText = fleet.length ? (`${online}/${fleet.length} 𝐀ᴄᴛɪᴠᴇ`) : '𝟏 𝐀ᴄᴛɪᴠᴇ';
    const pfpCount = pfpStore?.items?.length || 0;

    return `╔══════════════════════════════╗
║   👑 𓊈 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 𝐎𝐅𝐅𝐈𝐂𝐈𝐀𝐋 𓊉 ⚡   ║
║   ᚔ᚜ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ᚛ᚔ   ║
╠══════════════════════════════╣
║ ⚡ 𝐍ᴏᴅᴇ   : ${session?.id || 'X1'} • 𓆩${profile.name}𓆪
║ 👑 𝐅ʟᴇᴇᴛ  : ${fleetText}
║ 📸 𝐏𝐅𝐏𝐬   : ${pfpCount} 𝐒ᴀᴠᴇᴅ • 🎵 𝟓𝟎 𝐇ɪᴛꜱ
║ ⌨️ 𝐏ʀᴇғɪx : . / x
╚══════════════════════════════╝

╭── 👑 ⟨ 𝐒𝐎𝐕𝐄𝐑𝐄𝐈𝐆𝐍 • 𝐀𝐌𝐈𝐋 ⟩ ──╮
│ ✦ .amil ➜ 𝐵𝑟𝑜𝑎𝑑𝑐𝑎𝑠𝑡 𝐴𝑟𝑟𝑖𝑣𝑎𝑙
│ ✦ .amilx ➜ 𝑆𝑒𝑡 𝐶𝑢𝑠𝑡𝑜𝑚 𝑀𝑒𝑑𝑖𝑎
│ ✦ .resetamil ➜ 𝑅𝑒𝑠𝑒𝑡 𝐷𝑒𝑓𝑎𝑢𝑙𝑡
╰──────────────────────────────╯

╭── 📸 ⟨ 𝐌𝐔𝐋𝐓𝐈-𝐏𝐅𝐏 & 𝐌𝐔𝐒𝐈𝐂 ⟩ ──╮
│ ✦ .setpfp ➜ 𝐴𝑑𝑑 10-20+ 𝑃𝐹𝑃𝑠 (𝐷𝑀)
│ ✦ .donepfp ➜ 𝐹𝑖𝑛𝑖𝑠ℎ 𝑃𝐹𝑃 𝑆𝑒𝑡𝑢𝑝
│ ✦ .pfplist • .delpfp • .clearpfp
│ ✦ .menusong on/off ➜ 𝐴𝑢𝑡𝑜 𝑇𝑟𝑎𝑐𝑘
│ ✦ .song <name> • .phonk ➜ 60 𝐻𝑖𝑡𝑠
╰──────────────────────────────╯

╭── 🔐 ⟨ 𝐀𝐔𝐓𝐇𝐎𝐑𝐈𝐓𝐘 & 𝐍𝐎𝐃𝐄𝐒 ⟩ ──╮
│ ✦ .admin • .unadmin ➜ 𝑂𝑤𝑛𝑒𝑟
│ ✦ .sub • .unsub ➜ 𝐺𝑟𝑎𝑛𝑡 / 𝑅𝑒𝑣𝑜𝑘𝑒
│ ✦ .status • .ping ➜ 𝐻𝑒𝑎𝑙𝑡ℎ & 𝑆𝑝𝑒𝑒𝑑
│ ✦ .active • .clear ➜ 𝐿𝑜𝑜𝑝𝑠 & 𝐶𝑎𝑐ℎ𝑒
│ ✦ .add <num> ➜ 𝑃𝑎𝑖𝑟 𝑁𝑒𝑤 𝐵𝑜𝑡
╰──────────────────────────────╯

╭── 💉 ⟨ 𝗡𝗖 (20ms-200ms) ⟩ ────╮
│ ✦ .nc [txt] [ms] ➜ 𝐹𝑎𝑠𝑡 𝑁𝐶 𝐿𝑜𝑜𝑝
│ ✦ .delaync <ms> ➜ 𝑆𝑒𝑡 20-200𝑚𝑠
│ ✦ .f1 to .f5 ➜ 𝐶𝑎𝑡𝑒𝑔𝑜𝑟𝑦 𝑆𝑒𝑡𝑠
│ ✦ .stopnc • .fstop ➜ 𝑆𝑡𝑜𝑝 𝑁𝐶
╰──────────────────────────────╯

╭── ⚔️ ⟨ 𝗪𝗔𝗥 & 𝗥𝗔𝗜𝗗 ⟩ ─────────╮
│ ✦ .spam <tgt> ➜ 10-𝐿𝑖𝑛𝑒 𝑅𝑎𝑖𝑑
│ ✦ .attack <tgt> ➜ 𝑊𝑎𝑟 𝐹𝑙𝑜𝑜𝑑
│ ✦ .triple <tgt> ➜ 3𝑥 𝐹𝑖𝑟𝑒 𝐿𝑜𝑜𝑝
│ ✦ .stopspam • .stoptriple
╰──────────────────────────────╯

╭── 🛝 ⟨ 𝗙𝗟𝗢𝗢𝗗 & 𝗦𝗟𝗜𝗗𝗘 ⟩ ───────╮
│ ✦ .slide [txt] [ms] ➜ 𝑆𝑙𝑖𝑑𝑒
│ ✦ .rslide [ms] ➜ 𝑅𝑎𝑛𝑑𝑜𝑚 𝑆𝑡𝑦𝑙𝑒
│ ✦ .swipe [txt] ➜ 𝑆𝑤𝑖𝑝𝑒 𝐹𝑙𝑜𝑜𝑑
│ ✦ .txt [msg] [ms] ➜ 𝑇𝑖𝑚𝑒𝑑 𝐹𝑙𝑜𝑜𝑑
│ ✦ .stopslide • .stopswipe • .stoptxt
╰──────────────────────────────╯

╭── 🎙️ ⟨ 𝗠𝗘𝗗𝗜𝗔 & 𝗔𝗜 ⟩ ─────────╮
│ ✦ .tts <txt> ➜ 𝐴𝐼 𝑉𝑜𝑖𝑐𝑒 𝑁𝑜𝑡𝑒
│ ✦ .voiceatk <txt> ➜ 𝑉𝑜𝑖𝑐𝑒 𝐹𝑙𝑜𝑜𝑑
│ ✦ .pic [ms] ➜ 𝐼𝑚𝑎𝑔𝑒 𝐿𝑜𝑜𝑝
│ ✦ .aiimg <prm> ➜ 𝐹𝑙𝑢𝑥 𝐴𝐼 𝐼𝑚𝑎𝑔𝑒
│ ✦ .stopvoice • .stoppic
╰──────────────────────────────╯

╭── 👥 ⟨ 𝗚𝗥𝗢𝗨𝗣 𝗖𝗢𝗡𝗧𝗥𝗢𝗟 ⟩ ─────╮
│ ✦ .lockgc • .unlockgc ➜ 𝐿𝑜𝑐𝑘/𝑈𝑛𝑙𝑜𝑐𝑘
│ ✦ .tagall ➜ 𝑀𝑒𝑛𝑡𝑖𝑜𝑛 𝐸𝑣𝑒𝑟𝑦𝑜𝑛𝑒
│ ✦ .kick ➜ 𝑅𝑒𝑚𝑜𝑣𝑒 (𝑅𝑒𝑝𝑙𝑦)
│ ✦ .promote • .demote ➜ 𝐴𝑑𝑚𝑖𝑛
│ ✦ .leave ➜ 𝐸𝑥𝑖𝑡 𝐺𝑟𝑜𝑢𝑝
│ ✦ .reaction ➜ 𝑇𝑜𝑔𝑔𝑙𝑒 𝑅𝑒𝑎𝑐𝑡
│ ✦ .stopall • .stop ➜ 𝐻𝑎𝑙𝑡 𝐴𝑙𝑙
╰──────────────────────────────╯

━❬ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ❭━
🔱 ░≪ 𝑃𝑂𝑊𝐸𝑅𝐸𝐷 𝐵𝑌 𝐀𝐌𝐈𝐋 ≫░ 🔱`;
};

// ─────────────────────────────────────────────────────────────
//  NOTIFICATION STRINGS
// ─────────────────────────────────────────────────────────────
const TAG = `━❬ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ❭━`;
const win  = what => `${TAG}\n\n▶ ${dark(what)} ${dark('ACTIVATED')}`;
const lose = what => `${TAG}\n\n◼ ${dark(what)} ${dark('DEACTIVATED')}`;
const HALT_MESSAGE = killed => `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃   🚀 ᚔ᚜ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ᚛ᚔ- 𝐇𝐘𝐏𝐄𝐑𝐒𝐂𝐀𝐋𝐄 🚀   ┃
┃   🔱 ░≪ 𝐆ᴏᴅ𝘅 𝐀ᴍɪʟ • 𓆩🐉𓆪 𝐇ᴀʟᴛᴇᴅ 』
『 𝐅ᴏʀ 𝐀ʟʟ 𝐏ʀᴏᴄᴇssᴇs 』≫░ 🔱          ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

${g('all active loops stopped')} • ${killed}`;

// ─────────────────────────────────────────────────────────────
//  PERSISTENCE HELPERS
// ─────────────────────────────────────────────────────────────
const ensureDir = p => { const d = p.includes('/') ? p.substring(0, p.lastIndexOf('/')) : '.'; if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); };
const readJson  = (p, def) => { try { if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')); } catch {} return { ...def }; };
const writeJson = (p, d)   => { try { ensureDir(p); fs.writeFileSync(p, JSON.stringify(d, null, 2)); } catch {} };

let userData  = readJson(PATH_USERS,  { owners: [], subs: {} });
if (!userData || typeof userData !== 'object' || Array.isArray(userData)) userData = {};
if (!Array.isArray(userData.owners)) userData.owners = [];
if (!userData.subs || typeof userData.subs !== 'object' || Array.isArray(userData.subs)) userData.subs = {};

let timingMap = readJson(PATH_TIMING, { f1: 500, f2: 500, f3: 500, f4: 500, f5: 500, f6: 500, f7: 500, nc: 20 });
const clampNcDelay = (val) => {
    const num = parseFloat(val);
    if (isNaN(num)) return 20;
    return Math.min(Math.max(Math.round(num), 20), 200);
};
timingMap.nc = clampNcDelay(timingMap.nc);
let ariseData = readJson(PATH_ARISE, {});
let themeData = readJson(PATH_THEMES, {});
let botConfig = readJson(PATH_CONFIG, { autoReaction: true, reactionEmoji: '👑' });
let pfpStore  = readJson(PATH_PFPS, { items: [], index: 0, menuSong: true });
if (!Array.isArray(pfpStore.items)) pfpStore.items = [];
if (typeof pfpStore.index !== 'number') pfpStore.index = 0;
if (typeof pfpStore.menuSong !== 'boolean') pfpStore.menuSong = true;

const THEMES = {
    cyber:   { label: 'CYBER',   icon: '⚡', glyph: '░▒▓' },
    inferno: { label: 'INFERNO', icon: '🔥', glyph: '▓█▓' },
    ice:     { label: 'ICE',     icon: '❄️', glyph: '·˚·' }
};

const saveUsers  = () => writeJson(PATH_USERS,  userData);
const saveTiming = () => writeJson(PATH_TIMING, timingMap);
const saveArise  = () => writeJson(PATH_ARISE, ariseData);
const saveThemes = () => writeJson(PATH_THEMES, themeData);
const saveConfig = () => writeJson(PATH_CONFIG, botConfig);
const savePfps   = () => writeJson(PATH_PFPS, pfpStore);

function addPfpBuffer(buf) {
    if (!fs.existsSync(DIR_PFPS)) fs.mkdirSync(DIR_PFPS, { recursive: true });
    const fileName = `pfp_${Date.now()}_${pfpStore.items.length + 1}.jpg`;
    const filePath = path.join(DIR_PFPS, fileName);
    fs.writeFileSync(filePath, buf);
    pfpStore.items.push({ file: filePath, addedAt: Date.now() });
    savePfps();
    return pfpStore.items.length;
}

function getNextPfp() {
    pfpStore.items = pfpStore.items.filter(item => item?.file && fs.existsSync(item.file));
    if (pfpStore.items.length === 0) return null;
    const idx = pfpStore.index % pfpStore.items.length;
    const chosen = pfpStore.items[idx];
    pfpStore.index = (idx + 1) % pfpStore.items.length;
    savePfps();
    try {
        return {
            buffer: fs.readFileSync(chosen.file),
            position: idx + 1,
            total: pfpStore.items.length
        };
    } catch {
        return null;
    }
}

function removePfpAt(oneBasedIndex) {
    const idx = oneBasedIndex - 1;
    if (idx < 0 || idx >= pfpStore.items.length) return false;
    const [removed] = pfpStore.items.splice(idx, 1);
    if (removed?.file && fs.existsSync(removed.file)) {
        try { fs.unlinkSync(removed.file); } catch {}
    }
    if (pfpStore.items.length === 0) pfpStore.index = 0;
    else pfpStore.index = pfpStore.index % pfpStore.items.length;
    savePfps();
    return true;
}

function clearAllPfps() {
    for (const item of pfpStore.items) {
        if (item?.file && fs.existsSync(item.file)) {
            try { fs.unlinkSync(item.file); } catch {}
        }
    }
    pfpStore.items = [];
    pfpStore.index = 0;
    savePfps();
}

const isOwner = j => {
    if (!j) return false;
    const cleanJ = String(j).split('@')[0].split(':')[0];
    return userData.owners.some(o => {
        if (o === j) return true;
        const cleanO = String(o).split('@')[0].split(':')[0];
        return cleanO && cleanO === cleanJ;
    });
};
const getTheme = chat => THEMES[themeData[chat]] || THEMES.cyber;
const isSub = (j, g) => userData.subs[g]?.includes(j) || false;
const canUse = (j, g) => isOwner(j) || isSub(j, g);

const grantOwner = j => { if (!userData.owners.includes(j)) { userData.owners.push(j); saveUsers(); return true; } return false; };
const revokeOwner = j => { const i = userData.owners.indexOf(j); if (i > -1) { userData.owners.splice(i, 1); saveUsers(); return true; } return false; };
const grantSub = (j, grp) => { if (!userData.subs[grp]) userData.subs[grp] = []; if (!userData.subs[grp].includes(j)) { userData.subs[grp].push(j); saveUsers(); return true; } return false; };
const revokeSub = (j, grp) => { if (userData.subs[grp]) { const i = userData.subs[grp].indexOf(j); if (i > -1) { userData.subs[grp].splice(i, 1); saveUsers(); return true; } } return false; };

const SET_KEYS = { f1: 'faces', f2: 'hearts', f3: 'hands', f4: 'flowers', f5: 'sky' };
const ALL_NC_EMOJIS = Object.values(SETS).flat();
const ALL_NC_DELAY = 1000;

// Diverse expressive face emojis for Admin auto-reactions
const FACE_REACTIONS = [
    '😎', '😈', '😏', '🥶', '🥵', '🗿', '💀', '🤩', 
    '🫡', '😼', '🤡', '🫠', '😜', '🤫', '👺', '👻',
    '😂', '🤑', '🤪', '🥳', '🤠', '🤐', '🤨', '🤯',
    '🥱', '🤓', '🧐', '👀', '🔥', '👑', '⚡', '🦁', '🥷'
];

const groupMetaCache = new Map();
async function getGroupAdmins(socket, chat) {
    if (!socket || !chat) return new Set();
    const now = Date.now();
    const cached = groupMetaCache.get(chat);
    if (cached && (now - cached.time < 45000)) {
        return cached.admins;
    }
    try {
        const meta = await socket.groupMetadata(chat);
        const adminSet = new Set();
        if (Array.isArray(meta?.participants)) {
            for (const p of meta.participants) {
                if (p.admin === 'admin' || p.admin === 'superadmin') {
                    if (p.id) adminSet.add(p.id);
                    if (p.lid) adminSet.add(p.lid);
                    const num = String(p.id || '').split('@')[0].split(':')[0];
                    if (num) adminSet.add(num);
                    const lidNum = String(p.lid || '').split('@')[0].split(':')[0];
                    if (lidNum) adminSet.add(lidNum);
                }
            }
        }
        groupMetaCache.set(chat, { time: now, admins: adminSet });
        return adminSet;
    } catch {
        return cached?.admins || new Set();
    }
}

function isSenderAdmin(who, adminSet) {
    if (!who || !adminSet) return false;
    if (adminSet.has(who)) return true;
    const cleanWho = String(who).split('@')[0].split(':')[0];
    if (adminSet.has(cleanWho)) return true;
    for (const a of adminSet) {
        if (String(a).split('@')[0].split(':')[0] === cleanWho) return true;
    }
    return false;
}

const ALL_BOT_COMMANDS = new Set([
    'menu', 'help', 'deck', 'menuhtml', 'profil', 'profile', 'cari',
    'admin', 'unadmin', 'stopadmin', 'sub', 'unsub', 'stopsub', 'add', 'addbot',
    'spam', 'attack', 'stopspam', 'stopattack', 'stop', 'abort',
    'triple', 'stoptriple',
    'nc', 'xnc', 'stopnc', 'xstopnc', 'killnc', 'ncstop', 'delaync', 'ncdelay',
    'f1', 'f2', 'f3', 'f4', 'f5', 'fstop',
    'swipe', 'stopswipe', 'slide', 'stopslide', 'rslide', 'stoprslide', 'txt', 'stoptxt',
    'song', 'music', 'newsong', 'phonk',
    'voice', 'tts', 'voiceatk', 'ttsatk', 'audio',
    'pic', 'image', 'stopimg', 'stoppic', 'aiimg',
    'tagall', 'kick', 'promote', 'demote', 'leave', 'lockgc', 'unlockgc', 'lock', 'unlock',
    'xamil', 'amil', 'arrival', 'xarrival', 'arise', 'cancelarise',
    'xamilx', 'amilx', 'setamil', 'setxamil', 'resetamil', 'delamil', 'resetxamil', 'delxamil',
    'setarrival', 'xsetarrival', 'setarise', 'xsetarise', 'resetarrival',
    'setpfp', 'xpfp', 'addpfp', 'donepfp', 'pfplist', 'pfps', 'delpfp', 'clearpfp', 'resetpfp', 'menusong',
    'ping', 'status', 'active', 'live', 'clear', 'flush', 'reaction', 'stopall'
]);

// ─────────────────────────────────────────────────────────────
//  NATIVE FETCH-BASED TTS
// ─────────────────────────────────────────────────────────────
const makeTTS = async (text, lang = 'hi') => {
    try {
        const clean = encodeURIComponent(String(text).slice(0, 200));
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${clean}&tl=${lang}&client=tw-ob`;
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) throw new Error(`TTS HTTP error ${res.status}`);
        const buffer = Buffer.from(await res.arrayBuffer());
        return { buffer, mimetype: 'audio/mpeg', ptt: true };
    } catch (e) {
        throw new Error(`TTS failed: ${e.message}`);
    }
};

// ─────────────────────────────────────────────────────────────
//  ANIMATION & FETCH HELPERS
// ─────────────────────────────────────────────────────────────
const editAnimation = async (socket, jid, frames, interval = 500, options = {}) => {
    if (!socket || !frames?.length) return null;
    try {
        const first = await socket.sendMessage(jid, { text: frames[0], ...options });
        for (let i = 1; i < frames.length; i++) {
            await delay(interval);
            await socket.sendMessage(jid, { text: frames[i], edit: first.key });
        }
        return first;
    } catch (e) {
        console.error('[ANIMATION]', e.message);
        return null;
    }
};

const fetchWithTimeout = async (url, timeout = 30000, as = 'arrayBuffer') => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url, {
            signal: controller.signal,
            headers: { 'user-agent': 'XGodAmilBot/2.0' }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return as === 'json' ? await response.json() : Buffer.from(await response.arrayBuffer());
    } finally {
        clearTimeout(timer);
    }
};

const SAAVN_MIRRORS = [
    'https://saavnapi-six.vercel.app/api/search/songs?query={q}&page=1&limit=5',
    'https://jiosaavn-api-sigma.vercel.app/api/search/songs?query={q}&page=1&limit=5',
    'https://jio-saavn-api.vercel.app/api/search/songs?query={q}&page=1&limit=5'
];

const findSong = async query => {
    let lastError = null;
    const cleanQ = encodeURIComponent(query.trim());
    for (const mirror of SAAVN_MIRRORS) {
        try {
            const data = await fetchWithTimeout(mirror.replace('{q}', cleanQ), 8000, 'json');
            const results = data?.data?.results || data?.results;
            if (!results || !results.length) continue;
            // Pick a song from results (if multiple, pick top or random among top 3 for variety)
            const song = results[0];
            const downloads = song.downloadUrl || [];
            const preferred = ['320kbps', '160kbps', '96kbps'];
            let audioUrl = null;
            for (const quality of preferred) {
                audioUrl = downloads.find(item => item.quality === quality)?.url;
                if (audioUrl) break;
            }
            audioUrl ||= downloads.at(-1)?.url;
            if (!audioUrl) continue;
            const primary = song.artists?.primary || [];
            return {
                title: song.name || 'Unknown',
                artist: primary.map(a => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
                url: audioUrl,
                image: song.image?.at(-1)?.url
            };
        } catch (e) { lastError = e; }
    }
    throw new Error(lastError?.message || 'song search failed');
};

const isRateErr = e => {
    const msg = (e?.message || '').toLowerCase();
    const code = e?.output?.statusCode;
    return msg.includes('rate') || msg.includes('overlimit') || msg.includes('wait') ||
           msg.includes('spam') || msg.includes('too many') || code === 429 || code === 503;
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = t => new Promise(r => rl.question(t, r));

const unwrapIncomingMessage = message => {
    let current = message;
    for (let i = 0; i < 5; i++) {
        const key = current && Object.keys(current)[0];
        if (key === 'ephemeralMessage' || key === 'viewOnceMessage' ||
            key === 'viewOnceMessageV2' || key === 'documentWithCaptionMessage') {
            current = current[key]?.message || current;
        } else break;
    }
    return current || {};
};

const normalizeJid = jid => String(jid || '').replace(/:\d+(?=@)/, '');
const sameJid = (a, b) => normalizeJid(a) === normalizeJid(b);

// ═════════════════════════════════════════════
//  ROUTER
// ═════════════════════════════════════════════
class Router {
    constructor() {
        this.registry = new Map();
        this.processed = new Map();
        setInterval(() => {
            const n = Date.now();
            for (const [k, v] of this.processed) if (n - v > 90000) this.processed.delete(k);
        }, 90000);
    }
    attach(id, session) { this.registry.set(id, session); }
    detach(id) { this.registry.delete(id); }
    dedupe(msgId) {
        if (!msgId) return false;
        if (this.processed.has(msgId)) return false;
        this.processed.set(msgId, Date.now());
        return true;
    }
    push(cmd, payload, fromId, notify = true) {
        const alive = [...this.registry.values()].filter(s => s.online);
        return Promise.all(alive.map(s => s.handle(cmd, payload, s.id === fromId && notify).catch(e => console.error(`[${s.id}]`, e.message))));
    }
    pushAll(cmd, payload, fromId, notify = true) {
        const all = [...this.registry.values()];
        return Promise.all(all.map(s => s.handle(cmd, payload, s.id === fromId && notify).catch(e => console.error(`[${s.id}]`, e.message))));
    }
    getAll() { return [...this.registry.values()]; }
    getAlive() { return [...this.registry.values()].filter(s => s.online); }
    getPrimary() { const a = this.getAlive(); return a[0] || null; }
}

// ═════════════════════════════════════════════
//  SESSION
// ═════════════════════════════════════════════
class Session {
    constructor(id, phone, hub, notifyJid = null) {
        this.id        = id;
        this.phone     = phone;
        this.hub       = hub;
        this.notifyJid = notifyJid;
        this.socket    = null;
        this.online    = false;
        this.self      = null;
        this.didPair   = false;

        this.nameLoops     = new Map();
        this.wordLoop      = new Map();
        this.flagLoop      = new Map();
        this.emojiLoop     = new Map();
        this.spamLoop      = new Map();
        this.swipeLoop     = new Map();
        this.txtLoop       = new Map();
        this.slideLoop     = new Map();
        this.allNcLoop     = new Map();
        this.fdescLoop     = new Map();
        this.gcpfpLoop     = new Map();
        this.ariseSessions = new Set();
        this.pfpSessions   = new Set();
        this.voiceLoop     = new Map();
        this.imgLoop       = new Map();
        this.pollLoop      = new Map();
    }

    async _sendPairCode(code) {
        const msg =
            `${TAG}\n\n` +
            `🔑 *${g('pairing code for')} ${this.id}*\n\n` +
            `╔══════════════╗\n` +
            `║   ${code}   ║\n` +
            `╚══════════════╝\n\n` +
            `📱 ${g('number')}: ${this.phone}\n\n` +
            `📋 ${g('steps')}:\n` +
            `  1. ${g('open whatsapp on the phone')}\n` +
            `  2. ${g('settings → linked devices')}\n` +
            `  3. ${g('link a device')}\n` +
            `  4. ${g('link with phone number instead')}\n` +
            `  5. ${g('enter the code above')}`;

        for (let attempt = 0; attempt < 3; attempt++) {
            const first = this.hub.router.getPrimary();
            if (first && first.socket && first.online && this.notifyJid) {
                try {
                    await first.socket.sendMessage(this.notifyJid, { text: msg });
                    console.log(`[${this.id}] ✅ Pairing code sent to WhatsApp chat`);
                    return;
                } catch (e) { console.error(`[${this.id}] pair notify err:`, e.message); }
            }
            await delay(2000);
        }
        console.log(`\n[${this.id}] 🔑 PAIR CODE (enter on phone): ${code}\n`);
    }

    async init() {
        try {
            const authDir = PATH_AUTH(this.id);
            if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });
            const { state, saveCreds } = await useMultiFileAuthState(authDir);
            const { version } = await fetchLatestBaileysVersion();
            const pairNeeded = !state.creds.registered;

            this.socket = makeWASocket({
                auth: state, version,
                logger: pino({ level: 'silent' }),
                browser: Browsers.ubuntu('Chrome'),
                printQRInTerminal: false,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 0,
                keepAliveIntervalMs: 25000,
                syncFullHistory: false,
                markOnlineOnConnect: false
            });

            this.socket.ev.on('connection.update', async upd => {
                const { connection, lastDisconnect } = upd;

                if ((connection === 'connecting' || upd.qr) && pairNeeded && this.phone && !this.didPair && !state.creds.registered) {
                    this.didPair = true;
                    await delay(2500);
                    try {
                        const cleanPhone = String(this.phone).replace(/\D/g, '');
                        const code = await this.socket.requestPairingCode(cleanPhone);
                        console.log(`\n[${this.id}] 🔑 PAIR CODE → ${code}\n`);
                        await this._sendPairCode(code);
                    } catch (e) {
                        console.error(`[${this.id}] pair code err:`, e.message);
                        this.didPair = false;
                        const first = this.hub.router.getPrimary();
                        if (first?.socket && first.online && this.notifyJid) {
                            await first.socket.sendMessage(this.notifyJid, {
                                text: `❌ *Pairing failed for +${this.phone}:* ${e.message}`
                            }).catch(() => {});
                        }
                    }
                }

                if (connection === 'close') {
                    const code = (lastDisconnect?.error instanceof Boom) ? lastDisconnect.error.output.statusCode : 500;
                    this.online = false;
                    console.log(`[${this.id}] Connection closed (code ${code})`);
                    if (code === DisconnectReason.loggedOut || code === 401) {
                        console.log(`[${this.id}] Logged out — unlinking session`);
                        this.hub.unlink(this.id);
                    } else if (code === 440) {
                        console.log(`[${this.id}] Replaced session (440) — waiting 10s before reconnect`);
                        await delay(10000);
                        this.init();
                    } else {
                        await delay(4000);
                        this.init();
                    }
                } else if (connection === 'open') {
                    this.online = true;
                    this.self = this.socket.user.id.split(':')[0] + '@s.whatsapp.net';
                    console.log(`[${this.id}] ✅ Connected as: ${this.self}`);
                    if (this.notifyJid && !pairNeeded) {
                        const first = this.hub.router.getPrimary();
                        if (first && first.id !== this.id && first.socket && first.online) {
                            try {
                                await first.socket.sendMessage(this.notifyJid, {
                                    text: `${TAG}\n\n✅ Node ${this.id} (+${this.self?.split('@')[0]}) ${g('is now online and operational')} 🟢`
                                });
                            } catch {}
                        }
                    }
                }
            });

            this.socket.ev.on('creds.update', saveCreds);
            this.socket.ev.on('messages.upsert', m => this.receive(m));

            // Send Queue Processor (for sending files via bot)
            if (!this.sendQueueTimer) {
                this.sendQueueTimer = setInterval(async () => {
                    if (!this.online || !this.socket) return;
                    const queueFile = './store/send_queue.json';
                    if (fs.existsSync(queueFile)) {
                        try {
                            const raw = fs.readFileSync(queueFile, 'utf8');
                            if (!raw.trim()) return;
                            const data = JSON.parse(raw);
                            fs.unlinkSync(queueFile);
                            for (const item of data) {
                                const target = item.target;
                                for (const doc of item.documents) {
                                    if (fs.existsSync(doc.path)) {
                                        console.log(`[Queue] Sending ${doc.fileName} to ${target}...`);
                                        await this.socket.sendMessage(target, {
                                            document: fs.readFileSync(doc.path),
                                            fileName: doc.fileName,
                                            mimetype: doc.mimetype || 'application/octet-stream'
                                        });
                                        await delay(1500);
                                    }
                                }
                            }
                        } catch (e) {
                            console.error('[SendQueue Error]:', e.message);
                        }
                    }
                }, 1500);
            }
        } catch (e) { console.error(`[${this.id}] init err:`, e.message); }
    }

    async receive({ messages, type }) {
        try {
            if (type !== 'notify' && type !== 'append') return;
            const raw = messages[0];
            if (!raw?.message) return;
            const fromMe = Boolean(raw.key?.fromMe);
            raw.message = unwrapIncomingMessage(raw.message);

            const mtype = Object.keys(raw.message)[0];
            if (mtype === 'protocolMessage' || mtype === 'senderKeyDistributionMessage') return;

            const chat = raw.key.remoteJid;
            if (!chat) return;
            const isGroup = chat.endsWith('@g.us');
            const who = isGroup ? raw.key.participant : chat;

            const botNum = this.socket?.user?.id?.split(':')[0]?.replace(/\D/g, '');
            const whoNum = String(who).replace(/\D/g, '');
            const isOwn = isOwner(who) || fromMe || (botNum && whoNum && whoNum === botNum);
            const isSb  = isGroup ? isSub(who, chat) : false;
            const allowed = isOwn || isSb;

            // ══ AUTO REACTION (ONLY TO BOT OWNER, NEVER ON BOT ITSELF, RANDOM FACE EMOJIS) ══
            const isBotSelf = fromMe || (botNum && whoNum && whoNum === botNum);
            const isFleetBot = this.hub?.router?.getAll?.()?.some(s => sameJid(s.self, who));
            const isOwnReal = isOwner(who) || (whoNum && userData.owners.some(o => String(o).includes(whoNum)));

            if (botConfig.autoReaction && !isBotSelf && !isFleetBot && isOwnReal && raw.key?.id) {
                const reactionChar = (botConfig.reactionEmoji && botConfig.reactionEmoji !== '👑' && botConfig.reactionEmoji !== 'random')
                    ? botConfig.reactionEmoji
                    : FACE_REACTIONS[Math.floor(Math.random() * FACE_REACTIONS.length)];
                this.socket.sendMessage(chat, {
                    react: { text: reactionChar, key: raw.key }
                }).catch(() => {});
            }

            const primary = this.hub.router.getPrimary();
            if (primary && primary.id !== this.id) {
                return primary.receive({ messages: [raw], type });
            }
            if (!this.hub.router.dedupe(raw.key.id)) return;

            // Slide auto-reply hook (replies to every message from targeted user)
            for (const [, t] of this.slideLoop) {
                if (t.live && t.room === chat && sameJid(t.mark, who)) {
                    const out = t.random && t.lines?.length
                        ? t.lines[t.idx++ % t.lines.length]
                        : (t.txt || 'AMIL RULE');
                    this.socket.sendMessage(chat, { text: dark(out) }, { quoted: raw }).catch(() => {});
                }
            }

            // Swipe hook
            if (isGroup) {
                const sw = this.swipeLoop.get(`${chat}__sw`);
                if (sw?.live) {
                    const bodyTxt = raw.message.conversation || raw.message.extendedTextMessage?.text || '';
                    if (bodyTxt && !/^[.xX~]/.test(bodyTxt)) {
                        this.socket.sendMessage(chat, { text: dark(sw.reply) }, { quoted: raw }).catch(() => {});
                    }
                }
            }

            // ══ MULTI-PFP DM SETUP HOOK (10, 20, or N PFPs) ══
            if (!isGroup && isOwn && this.pfpSessions.has(who)) {
                const txtCheck = (
                    raw.message.conversation ||
                    raw.message.extendedTextMessage?.text ||
                    ''
                ).trim().toLowerCase();

                if (txtCheck === 'done' || txtCheck === '.donepfp' || txtCheck === 'donepfp' || txtCheck === 'xdonepfp') {
                    this.pfpSessions.delete(who);
                    await this.send(chat, `${TAG}\n\n✅ *𝐌𝐔𝐋𝐓𝐈-𝐏𝐅𝐏 𝐒𝐄𝐓𝐔𝐏 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄!*\n📸 Total Saved PFPs: *${pfpStore.items.length}*\n\n✨ Har *.menu* par alag PFP + Trending Song send hoga!`);
                    return;
                }

                const imgMsg = raw.message.imageMessage;
                if (!imgMsg) {
                    await this.send(chat, `📸 *Send a Photo* to add to Menu PFP pool (Current: *${pfpStore.items.length}*)\n✅ Type *.donepfp* or *done* when finished.`);
                    return;
                }

                try {
                    const buf = await downloadMediaMessage(raw, 'buffer', {});
                    const total = addPfpBuffer(buf);
                    await this.send(chat, `✅ *PFP #${total} Saved!* 📸\nSend more photos (10, 20+) or type *done* / *.donepfp* to finish.`);
                } catch (e) {
                    await this.send(chat, `❌ ${g('Could not save PFP:')} ${e.message}`);
                }
                return;
            }

            // ══ ARISE MEDIA SETUP HOOK (Photo, GIF, or Video in DM) ══
            if (!isGroup && isOwn && this.ariseSessions.has(who)) {
                const imgMsg = raw.message.imageMessage;
                const vidMsg = raw.message.videoMessage;
                const mediaMsg = imgMsg || vidMsg;

                if (!mediaMsg) {
                    await this.send(chat, `📸 ${g('Please send a Photo, GIF, or Video with an optional caption now.')}`);
                    return;
                }

                try {
                    const buf = await downloadMediaMessage(raw, 'buffer', {});
                    const isVideo = Boolean(vidMsg);
                    const isGif = Boolean(vidMsg?.gifPlayback);

                    ariseData[who] = {
                        media: buf.toString('base64'),
                        mediaType: isVideo ? 'video' : 'image',
                        gifPlayback: isGif,
                        caption: mediaMsg.caption?.trim() || '',
                        savedAt: Date.now()
                    };
                    saveArise();
                    this.ariseSessions.delete(who);

                    const typeLabel = isGif ? 'GIF' : (isVideo ? 'VIDEO' : 'IMAGE');
                    await this.send(chat, `${TAG}\n\n✅ ${dark(`ARISE ${typeLabel} PROFILE SAVED`)}\n\n${g('Now type xamil or .arise in any group or DM to broadcast!')}`);
                } catch (e) {
                    await this.send(chat, `❌ ${g('Could not save media:')} ${e.message}`);
                }
                return;
            }

            // Extract text body
            const rawBody = (
                raw.message.conversation ||
                raw.message.extendedTextMessage?.text ||
                raw.message.imageMessage?.caption ||
                raw.message.videoMessage?.caption ||
                raw.message.listResponseMessage?.singleSelectReply?.selectedRowId ||
                raw.message.buttonsResponseMessage?.selectedButtonId ||
                ''
            ).trim();

            if (!rawBody) return;

            // Strip leading prefix (. / x / X / ~) if present
            const hasPrefix = /^[.xX~]/.test(rawBody);
            const cleanBody = hasPrefix ? rawBody.slice(1).trim() : rawBody;
            const parts = cleanBody.split(/\s+/);
            let cmd = parts[0].toLowerCase();
            const args = parts.slice(1);
            // Friendly aliases used in the help deck
            if (cmd === 'menuall') { cmd = 'menu'; args.unshift('all'); }
            if (cmd === 'menusearch') cmd = 'menu';
            if (['manu','mn','menuxtmal','menuwala'].includes(cmd)) cmd = 'menu';
            const argText = args.join(' ').trim();

            console.log(`[MSG] [${this.id}] ${isGroup ? 'GROUP' : 'DM'} <${who}>: "${rawBody}" (cmd: "${cmd}")`);

            // ══ RESTRICT COMMANDS TO OWNER / AUTHORIZED USERS ══
            if (ALL_BOT_COMMANDS.has(cmd)) {
                if (!isGroup && (cmd === 'admin' || rawBody.toLowerCase() === '.admin' || rawBody.toLowerCase() === 'admin')) {
                    // allow owner registration in DM
                } else if (!allowed) {
                    // React with laughing emoji
                    this.socket.sendMessage(chat, {
                        react: { text: '😂', key: raw.key }
                    }).catch(() => {});

                    const DENIED_TEXT = 
`*亗 𝐀𝐌𝐈𝐋 𝐎𝐍 𝐓𝐎𝐏 亗* 😂🔥

*𝐎𝐍𝐋𝐘 𝐀𝐔𝐓𝐇𝐎𝐑𝐈𝐙𝐄𝐃 𝐔𝐒𝐄𝐑𝐒 𝐂𝐀𝐍 𝐔𝐒𝐄 𝐓𝐇𝐈𝐒 𝐁𝐎𝐓! 👑*

*𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋* 🔱⚡`;

                    await this.socket.sendMessage(chat, { text: DENIED_TEXT }, { quoted: raw });
                    return;
                }
            }

            // ══ ADMIN & ACCESS COMMANDS ══════════════════════
            if (!isGroup && (cmd === 'admin' || rawBody.toLowerCase() === '.admin' || rawBody.toLowerCase() === 'admin')) {
                const requesterIsLinkedBot = this.hub.router.getAll().some(s => sameJid(s.self, who));
                if (!userData.owners.length || fromMe || requesterIsLinkedBot) {
                    grantOwner(fromMe ? chat : who);
                    await this.send(chat, `${TAG}\n\n👑 ${g('You are now registered as Owner')}\n\n${g('Send')} xmenu ${g('to view your control deck')}`);
                } else if (isOwn) {
                    await this.send(chat, `⚠️ ${g('You are already an owner of this bot')}`);
                } else {
                    await this.send(chat, `❌ ${g('Owner is already claimed')}`);
                }
                return;
            }

            if (!isGroup && (cmd === 'unadmin' || cmd === 'stopadmin') && isOwn) {
                revokeOwner(who);
                await this.send(chat, `✅ ${g('Owner status removed')}`);
                return;
            }

            if (!isGroup && (cmd === 'zip' || cmd === 'script' || cmd === 'file' || cmd === 'files' || cmd === 'botfile' || cmd === 'amilfile') && isOwn) {
                const zipCandidates = [
                    'c:/Users/amila/OneDrive/Desktop/X_GOD_AMIL_BOT.zip',
                    './X_GOD_AMIL_BOT.zip'
                ];
                const jsCandidates = [
                    'c:/Users/amila/OneDrive/Desktop/X_GOD_AMIL_BOT.js',
                    './GOD_X_AMIL_BOT.js'
                ];
                const zipPath = zipCandidates.find(p => fs.existsSync(p));
                const jsPath = jsCandidates.find(p => fs.existsSync(p));

                if (zipPath) {
                    await this.socket.sendMessage(chat, {
                        document: fs.readFileSync(zipPath),
                        fileName: path.basename(zipPath),
                        mimetype: 'application/zip'
                    });
                    await delay(1000);
                }
                if (jsPath) {
                    await this.socket.sendMessage(chat, {
                        document: fs.readFileSync(jsPath),
                        fileName: path.basename(jsPath),
                        mimetype: 'application/javascript'
                    });
                }
                return;
            }

            if (isGroup && (cmd === 'sub' || cmd === 'grant') && isOwn) {
                const target = raw.message.extendedTextMessage?.contextInfo?.participant;
                if (!target) { await this.send(chat, `↩️ ${g('Reply to someone first')}`); return; }
                if (grantSub(target, chat)) await this.send(chat, `✅ ${g('Promoted to sub-user')} 👥`, [target]);
                else await this.send(chat, `⚠️ ${g('Already a sub-user')}`);
                return;
            }

            if (isGroup && (cmd === 'unsub' || cmd === 'stopsub') && isOwn) {
                const target = raw.message.extendedTextMessage?.contextInfo?.participant;
                if (!target) { await this.send(chat, `↩️ ${g('Reply to someone first')}`); return; }
                if (revokeSub(target, chat)) await this.send(chat, `✅ ${g('Sub-user removed')}`, [target]);
                return;
            }

            if (isOwn && (cmd === 'addbot' || cmd === 'add')) {
                const num = argText.replace(/\D/g, '');
                if (num.length < 10) { await this.send(chat, `❌ ${g('Usage')}: xadd 919876543210`); return; }
                await this.send(chat, `${TAG}\n\n⏳ ${g('Creating session for')} +${num}…\n${g('Pairing code will be sent shortly!')}`);
                const result = await this.hub.link(num, chat);
                await this.send(chat, result);
                return;
            }

            // ══ 📸 MULTI-PFP MANAGER COMMANDS (DM / OWNER) ══
            if ((cmd === 'setpfp' || cmd === 'xpfp' || cmd === 'addpfp') && isOwn) {
                const ctx = raw.message.extendedTextMessage?.contextInfo;
                const quotedMsg = ctx?.quotedMessage ? unwrapIncomingMessage(ctx.quotedMessage) : null;
                const imgMsg = quotedMsg?.imageMessage || raw.message.imageMessage;

                if (imgMsg) {
                    try {
                        const downloadSource = quotedMsg?.imageMessage ? {
                            key: { remoteJid: chat, fromMe: false, id: ctx.stanzaId, participant: ctx.participant || (isGroup ? who : undefined) },
                            message: quotedMsg
                        } : raw;
                        const buf = await downloadMediaMessage(downloadSource, 'buffer', {});
                        const total = addPfpBuffer(buf);
                        await this.send(chat, `${TAG}\n\n✅ *PFP #${total} Added!* 📸\n✨ Har *.menu* par alag PFP send hoga!`);
                    } catch (e) {
                        await this.send(chat, `❌ Failed to save PFP: ${e.message}`);
                    }
                    return;
                }

                if (isGroup) {
                    await this.send(chat, `📸 *DM me .setpfp bhejein* aur 10-20 photos ek sath send karein, ya kisi photo par reply karke *.addpfp* likhein!`);
                    return;
                }

                this.pfpSessions.add(who);
                await this.send(chat,
                    `${TAG}\n\n` +
                    `📸 *${dark('MULTI-PFP MENU SETUP')}*\n\n` +
                    `🔹 Ab aap jitni chahein (10, 20+) *Photos* yahan DM me bhejein.\n` +
                    `🔹 Har photo automatically save hoti jayegi.\n` +
                    `🔹 Complete hone par *done* ya *.donepfp* likhein!\n\n` +
                    `📦 Currently Saved: *${pfpStore.items.length} PFPs*`
                );
                return;
            }

            if (cmd === 'donepfp' && isOwn) {
                this.pfpSessions.delete(who);
                await this.send(chat, `${TAG}\n\n✅ *PFP Setup Saved!* Total PFPs: *${pfpStore.items.length}* 📸`);
                return;
            }

            if ((cmd === 'pfplist' || cmd === 'pfps') && isOwn) {
                const nextPos = pfpStore.items.length ? (pfpStore.index % pfpStore.items.length) + 1 : 0;
                await this.send(chat,
                    `${TAG}\n\n` +
                    `📸 *${dark('MENU PFP POOL STATUS')}*\n` +
                    `📦 Total Saved: *${pfpStore.items.length}*\n` +
                    `🔄 Next PFP: *#${nextPos}*\n` +
                    `🎵 Auto Menu Song: *${pfpStore.menuSong ? 'ON' : 'OFF'}*\n\n` +
                    `💡 *.setpfp* (DM) • *.delpfp <num>* • *.clearpfp*`
                );
                return;
            }

            if (cmd === 'delpfp' && isOwn) {
                const num = parseInt(args[0], 10);
                if (isNaN(num) || !removePfpAt(num)) {
                    await this.send(chat, `❌ Usage: *.delpfp <number>* (1 to ${pfpStore.items.length})`);
                    return;
                }
                await this.send(chat, `✅ *PFP #${num} removed!* Remaining: *${pfpStore.items.length}*`);
                return;
            }

            if ((cmd === 'clearpfp' || cmd === 'resetpfp') && isOwn) {
                clearAllPfps();
                await this.send(chat, `🧹 *All Menu PFPs cleared!* Use *.setpfp* in DM to add new ones.`);
                return;
            }

            if (cmd === 'menusong' && isOwn) {
                const opt = args[0]?.toLowerCase();
                if (opt === 'on') pfpStore.menuSong = true;
                else if (opt === 'off') pfpStore.menuSong = false;
                else pfpStore.menuSong = !pfpStore.menuSong;
                savePfps();
                await this.send(chat, `🎵 *Menu Auto-Song:* ${pfpStore.menuSong ? 'ON ✅' : 'OFF ❌'}`);
                return;
            }

            // ══ .ARISE SETUP (DM) ═════════════════════════════
            if ((cmd === 'arise' || cmd === 'xarise') && !isGroup) {
                if (!isOwn) { await this.send(chat, `❌ ${g('Owner access required')}`); return; }
                this.ariseSessions.add(who);
                await this.send(chat,
                    `${TAG}\n\n` +
                    `🏴 ${dark('ARISE MEDIA SETUP')}\n\n` +
                    `📸 ${g('Send a Photo, GIF, or Video with an optional caption now.')}\n` +
                    `❌ ${g('Send xcancelarise to abort setup.')}`
                );
                return;
            }

            if (cmd === 'cancelarise' && !isGroup && isOwn) {
                this.ariseSessions.delete(who);
                await this.send(chat, `✅ ${g('Arise setup cancelled.')}`);
                return;
            }

            // ══ 🎬 xamilx (SET VIDEO/GIF/IMAGE FROM REPLY, CAPTION, OR FILE PATH) ══
            const isSetArrival = (
                cmd === 'xamilx' || cmd === 'amilx' ||
                cmd === 'setamil' || cmd === 'xsetamil' ||
                cmd === 'setarrival' || cmd === 'xsetarrival' ||
                cmd === 'setarise' || cmd === 'xsetarise' ||
                cmd === 'ariseset' || cmd === 'xariseset' ||
                cmd === 'setmedia' || cmd === 'setvid' || cmd === 'setpic'
            );
            if (isSetArrival && allowed) {
                const ctx = raw.message.extendedTextMessage?.contextInfo;
                const quotedMsg = ctx?.quotedMessage ? unwrapIncomingMessage(ctx.quotedMessage) : null;
                const isQuoted = Boolean(quotedMsg?.videoMessage || quotedMsg?.imageMessage);
                const vidMsg = quotedMsg?.videoMessage || raw.message.videoMessage;
                const imgMsg = quotedMsg?.imageMessage || raw.message.imageMessage;
                const targetMedia = vidMsg || imgMsg;

                // Also support local file path if given e.g. xamilx C:\Users\amila\OneDrive\Desktop\...
                const cleanedArgPath = argText.replace(/^["']|["']$/g, '').trim();
                const isLocalFile = cleanedArgPath && fs.existsSync(cleanedArgPath);

                if (!targetMedia && !isLocalFile) {
                    await this.send(chat, 
                        `${TAG}\n\n` +
                        `⚙️ *${dark('SET SOVEREIGN ARRIVAL (PHOTO / VIDEO)')}*\n\n` +
                        `1️⃣ *Method 1 (Reply)*:\n` +
                        `   Reply to any video or photo with: *xamilx*\n\n` +
                        `2️⃣ *Method 2 (Caption)*:\n` +
                        `   Send a video or photo with caption: *xamilx*\n\n` +
                        `3️⃣ *Method 3 (Local File)*:\n` +
                        `   Type: *xamilx "C:\\path\\to\\video.mp4"*\n\n` +
                        `🚀 *Test/Broadcast*: Type *xAmil* in any chat to view!`
                    );
                    return;
                }

                try {
                    let buf;
                    let isVideo = false;
                    let isGif = false;
                    let customCap = '';

                    if (isLocalFile) {
                        buf = fs.readFileSync(cleanedArgPath);
                        const lower = cleanedArgPath.toLowerCase();
                        isVideo = lower.endsWith('.mp4') || lower.endsWith('.mkv') || lower.endsWith('.mov') || lower.endsWith('.webm');
                        isGif = lower.endsWith('.gif');
                    } else {
                        const downloadSource = isQuoted ? {
                            key: {
                                remoteJid: chat,
                                fromMe: false,
                                id: ctx.stanzaId,
                                participant: ctx.participant || (isGroup ? who : undefined)
                            },
                            message: quotedMsg
                        } : raw;

                        buf = await downloadMediaMessage(downloadSource, 'buffer', {});
                        isVideo = Boolean(vidMsg);
                        isGif = Boolean(vidMsg?.gifPlayback);
                        const rawCap = targetMedia?.caption?.trim() || '';
                        customCap = rawCap
                            .replace(/🏴\s*\*?SOVEREIGN ARRIVAL\*?\s*🏴/gi, '')
                            .replace(/━❬\s*𓆩『.*?』𓆪\s*❭━/gi, '')
                            .replace(/亗\s*.*?\s*亗.*?(?:\n|$)/gi, '')
                            .replace(/👑\s*@\S+/gi, '')
                            .replace(/🤖\s*GØD X AMIL BOT[^\n]*/gi, '')
                            .replace(/🔥\s*SUPREME EMPEROR[^\n]*/gi, '')
                            .replace(/🔱\s*░≪[^≫]*≫░\s*🔱/gi, '')
                            .replace(/╭[━\s\S]*?╰[━\s]*/g, '')
                            .trim();
                    }

                    ariseData['global'] = {
                        media: buf.toString('base64'),
                        mediaType: isVideo ? 'video' : 'image',
                        gifPlayback: isGif,
                        caption: customCap,
                        savedAt: Date.now()
                    };
                    ariseData[who] = ariseData['global'];
                    saveArise();

                    ensureDir('./assets');
                    if (isVideo) {
                        fs.writeFileSync('./assets/arrival.mp4', buf);
                    } else {
                        fs.writeFileSync('./assets/arrival.jpg', buf);
                    }

                    const typeLabel = isGif ? 'GIF' : (isVideo ? 'VIDEO' : 'PHOTO');
                    await this.send(chat,
                        `${TAG}\n\n` +
                        `✅ ${dark(`SOVEREIGN ARRIVAL ${typeLabel} SET SUCCESSFULLY`)} 🎬\n\n` +
                        `📢 ${g('Ab kisi bhi chat me')} *xAmil* ${g('bhejein — aapka ye video/photo broadcast ho jayega!')}`
                    );
                } catch (e) {
                    await this.send(chat, `❌ ${g('Failed to save media:')} ${e.message}`);
                }
                return;
            }

            if ((cmd === 'resetamil' || cmd === 'delamil' || cmd === 'resetxamil' || cmd === 'resetarrival') && isOwn) {
                delete ariseData[who];
                delete ariseData['global'];
                saveArise();
                await this.send(chat, `✅ *Sovereign Arrival reset to original Video!* 🎬`);
                return;
            }

            // ══ 🏴 xamil & arrival & arise (BROADCAST IN GROUP/DM) ══
            if ((cmd === 'xamil' || cmd === 'amil' || cmd === 'arrival' || cmd === 'xarrival' || (cmd === 'arise' && isGroup)) && (allowed || isGroup)) {
                const profile = ariseData[who] || ariseData['global'] || Object.values(ariseData)[0];
                const captionText = buildArrivalText(who, profile?.caption);

                const arrivalVidPaths = [
                    './assets/arrival.mp4',
                    'C:/Users/amila/OneDrive/Desktop/WhatsApp Video 2026-10-25 at 6.10.29 PM.mp4'
                ];
                let arrivalVidBuf = null;
                for (const vp of arrivalVidPaths) {
                    if (fs.existsSync(vp)) {
                        try { arrivalVidBuf = fs.readFileSync(vp); break; } catch {}
                    }
                }

                try {
                    const pfp = getNextPfp();
                    // Check rotating PFP first, then custom media, then default video
                    if (pfp?.buffer) {
                        await this.socket.sendMessage(chat, {
                            image: pfp.buffer,
                            caption: captionText,
                            mentions: [who]
                        });
                    } else if (profile?.media) {
                        const buffer = Buffer.from(profile.media, 'base64');
                        if (profile.mediaType === 'video') {
                            await this.socket.sendMessage(chat, {
                                video: buffer,
                                gifPlayback: Boolean(profile.gifPlayback ?? true),
                                caption: captionText,
                                mentions: [who]
                            });
                        } else {
                            await this.socket.sendMessage(chat, {
                                image: buffer,
                                caption: captionText,
                                mentions: [who]
                            });
                        }
                    } else if (arrivalVidBuf) {
                        await this.socket.sendMessage(chat, {
                            video: arrivalVidBuf,
                            gifPlayback: true,
                            caption: captionText,
                            mentions: [who]
                        });
                    } else if (fs.existsSync('./assets/arrival.jpg')) {
                        const localBuf = fs.readFileSync('./assets/arrival.jpg');
                        await this.socket.sendMessage(chat, {
                            image: localBuf,
                            caption: captionText,
                            mentions: [who]
                        });
                    } else {
                        await this.socket.sendMessage(chat, { text: captionText, mentions: [who] });
                    }

                    // 🎶 Send Random 2026 Hit / Phonk Theme Song with Sovereign Arrival (different song every time)
                    (async () => {
                        try {
                            const randomTrack = pickNextTrack();
                            const songInfo = await findSong(randomTrack);
                            if (songInfo?.url) {
                                const audioBuf = await fetchWithTimeout(songInfo.url, 30000, 'arrayBuffer');
                                await this.socket.sendMessage(chat, {
                                    audio: Buffer.from(audioBuf),
                                    mimetype: 'audio/mp4',
                                    fileName: `${songInfo.title.replace(/[\\/:*?"<>|]/g, '')}.mp3`,
                                    ptt: false
                                });
                            }
                        } catch (err) {
                            console.error('[Arrival Song] Failed to send arrival theme:', err.message);
                        }
                    })();
                } catch (e) {
                    await this.socket.sendMessage(chat, { text: captionText, mentions: [who] });
                }
                return;
            }

            // ══ 🎯 ATTACK & SPAM COMMANDS (Available for everyone in groups) ══
            if (isGroup && (cmd === 'attack' || cmd === 'spam')) {
                const quotedUser = raw.message.extendedTextMessage?.contextInfo?.participant;
                let { target, ms } = parseTargetAndMs(args, 500);
                if (target === 'TARGET' && quotedUser) {
                    target = '@' + quotedUser.split('@')[0].split(':')[0];
                }
                await this.hub.router.pushAll('spam_start', { chat, target, ms }, this.id);
                return;
            }

            if (isGroup && (cmd === 'stopattack' || cmd === 'stopspam' || cmd === 'stop' || cmd === 'abort')) {
                await this.hub.router.pushAll('spam_stop', { chat }, this.id);
                return;
            }

            // ══ 🔱 TRIPLE STRIKE ══════════════════════════════
            if (isGroup && cmd === 'triple') {
                const quotedUser = raw.message.extendedTextMessage?.contextInfo?.participant;
                let { target, ms } = parseTargetAndMs(args, 800);
                if (target === 'TARGET' && quotedUser) {
                    target = '@' + quotedUser.split('@')[0].split(':')[0];
                }
                await this.hub.router.pushAll('triple_start', { chat, target, ms }, this.id);
                return;
            }
            if (isGroup && (cmd === 'stoptriple' || cmd === 'stoptriple#')) {
                await this.hub.router.pushAll('triple_stop', { chat }, this.id);
                return;
            }

            // ══ 🛝 SLIDE & SWIPE MODES ════════════════════════
            if (isGroup && cmd === 'swipe') {
                const replyText = argText || '👁️';
                await this.hub.router.pushAll('swipe_start', { chat, reply: replyText }, this.id);
                return;
            }
            if (isGroup && cmd === 'stopswipe') {
                await this.hub.router.pushAll('swipe_stop', { chat }, this.id);
                return;
            }

            if (isGroup && cmd === 'txt') {
                if (args.length < 2) { await this.send(chat, `📋 Usage: .txt [text] [ms] (or xTxt)`); return; }
                const ms = Math.max(parseInt(args[args.length - 1], 10) || 500, 50);
                const txt = args.slice(0, -1).join(' ');
                await this.hub.router.pushAll('txt_start', { chat, txt, ms }, this.id);
                return;
            }
            if (isGroup && (cmd === 'stoptxt' || cmd === 'stops')) {
                await this.hub.router.pushAll('txt_stop', { chat }, this.id);
                return;
            }

            if (isGroup && cmd === 'slide') {
                if (!raw.message.extendedTextMessage?.contextInfo?.quotedMessage) {
                    await this.send(chat, `↩️ ${g('Reply to target message first')}\n📋 .slide [text] [ms]`);
                    return;
                }
                const ms = Math.max(parseInt(args[args.length - 1], 10) || 500, 50);
                const txt = args.slice(0, -1).join(' ') || 'AMIL RULE';
                const ctx = raw.message.extendedTextMessage.contextInfo;
                await this.hub.router.pushAll('slide_start', {
                    chat, txt, ms,
                    mark: ctx.participant || ctx.remoteJid,
                    refId: ctx.stanzaId,
                    refMsg: ctx.quotedMessage
                }, this.id);
                return;
            }

            if (isGroup && cmd === 'rslide') {
                if (!raw.message.extendedTextMessage?.contextInfo?.quotedMessage) {
                    await this.send(chat, `↩️ ${g('Reply to target message first')}\n📋 .rslide [ms]`);
                    return;
                }
                const ms = Math.max(parseInt(args[0], 10) || 1000, 200);
                const ctx = raw.message.extendedTextMessage.contextInfo;
                await this.hub.router.pushAll('slide_start', {
                    chat, txt: '', ms, random: true, lines: CUSTOM_SLIDE_LINES,
                    mark: ctx.participant || ctx.remoteJid,
                    refId: ctx.stanzaId,
                    refMsg: ctx.quotedMessage
                }, this.id);
                return;
            }

            if (isGroup && (cmd === 'stopslide' || cmd === 'stoprslide')) {
                await this.hub.router.pushAll('slide_stop', { chat }, this.id);
                return;
            }

            // ══ 💉 NC IN DM INTERCEPT ══
            const isNcCmd = (cmd === 'nc' || cmd === 'xnc' || cmd === 'stopnc' || cmd === 'xstopnc' || cmd === 'killnc' || cmd === 'ncstop' || cmd === 'delaync' || cmd === 'ncdelay' || cmd === 'fstop' || Object.keys(SET_KEYS).includes(cmd));
            if (!isGroup && isNcCmd) {
                await this.send(chat,
                    `⚠️ *NC (Group Name Changer) Sirf WhatsApp GROUP Me Kaam Karta Hai!*\n\n` +
                    `📌 *Karan*: DM / Personal Chat ka koi Group Title/Subject nahi hota.\n\n` +
                    `👉 *Kaise Chalayein*:\n` +
                    `1️⃣ Bot (+${this.socket.user?.id?.split(':')[0] || 'BOT'}) ko apne kisi group me *Add* karein.\n` +
                    `2️⃣ Bot ko us group ka *Admin* banayein.\n` +
                    `3️⃣ Fir usi group me *.nc* ya *xnc* type karein! 🚀⚡`
                );
                return;
            }

            // ══ 💉 NC NAME CHANGERS (20ms - 200ms Speed Loop) ══
            if (isGroup && (cmd === 'nc' || cmd === 'xnc')) {
                const delayArg = args.find(a => /^(\d+(\.\d+)?)$/.test(a));
                const rawMs = delayArg !== undefined ? parseFloat(delayArg) : (timingMap.nc !== undefined ? timingMap.nc : 20);
                const ms = clampNcDelay(rawMs);
                const txt = args.filter(a => !/^(\d+(\.\d+)?)$/.test(a)).join(' ') || (argText && !/^(\d+(\.\d+)?)$/.test(argText) ? argText : 'AMIL');
                await this.hub.router.pushAll('word_start', { chat, txt, ms }, this.id);
                return;
            }

            if (isGroup && (cmd === 'stopnc' || cmd === 'xstopnc' || cmd === 'killnc' || cmd === 'ncstop')) {
                await this.hub.router.pushAll('word_stop', { chat }, this.id);
                return;
            }

            if (isGroup && (cmd === 'delaync' || cmd === 'ncdelay')) {
                const val = parseFloat(args[0]);
                if (isNaN(val)) {
                    await this.send(chat, `📋 Usage: *.delaync 20* (Min: 20ms, Max: 200ms)`);
                    return;
                }
                const clamped = clampNcDelay(val);
                timingMap.nc = clamped;
                saveTiming();
                await this.send(chat, `✅ *NC Speed set to ${clamped}ms* (Min: 20ms, Max: 200ms) ⏱️⚡`);
                return;
            }

            if (isGroup && cmd === 'allnc') {
                const txt = argText || 'AMIL';
                await this.hub.router.pushAll('allnc_start', { chat, txt }, this.id);
                return;
            }
            if (isGroup && cmd === 'stopallnc') {
                await this.hub.router.pushAll('allnc_stop', { chat }, this.id);
                return;
            }

            for (const [key, setName] of Object.entries(SET_KEYS)) {
                if (isGroup && cmd === key) {
                    const txt = argText || 'AMIL';
                    await this.hub.router.pushAll('nc_start', { chat, txt, key, setName }, this.id);
                    return;
                }
            }
            if (isGroup && cmd === 'fstop') {
                await this.hub.router.pushAll('nc_stop', { chat }, this.id);
                return;
            }

            if (isGroup && cmd === 'conemo') {
                const txt = argText || 'AMIL';
                await this.hub.router.pushAll('flag_start', { chat, txt }, this.id);
                return;
            }
            if (isGroup && cmd === 'stopconemo') {
                await this.hub.router.pushAll('flag_stop', { chat }, this.id);
                return;
            }

            if (isGroup && cmd === 'ncemo') {
                const txt = argText || 'AMIL';
                await this.hub.router.pushAll('emo_start', { chat, txt }, this.id);
                return;
            }
            if (isGroup && cmd === 'stopncemo') {
                await this.hub.router.pushAll('emo_stop', { chat }, this.id);
                return;
            }

            // ══ 🎵 AUDIO & VOICE TTS ══════════════════════════
            if (allowed && (cmd === 'voice' || cmd === 'tts')) {
                if (!argText) { await this.send(chat, `📋 xTts [text]`); return; }
                try {
                    const { buffer, mimetype, ptt } = await makeTTS(argText);
                    await this.socket.sendMessage(chat, { audio: buffer, mimetype, ptt });
                } catch (e) { await this.send(chat, `❌ ${e.message}`); }
                return;
            }

            if (allowed && (cmd === 'voiceatk' || cmd === 'ttsatk' || cmd === 'audio')) {
                if (args.length < 2) { await this.send(chat, `📋 xTtsatk [text] [ms]`); return; }
                const ms = Math.max(parseInt(args[args.length - 1], 10) || 1500, 800);
                const txt = args.slice(0, -1).join(' ');
                await this.hub.router.push('voice_start', { chat, txt, ms }, this.id);
                return;
            }
            if (allowed && (cmd === 'stopvoice' || cmd === 'stopttsatk' || cmd === 'stopaudio')) {
                await this.hub.router.push('voice_stop', { chat }, this.id);
                return;
            }

            // ══ 📷 IMAGE LOOPS ════════════════════════════════
            if (allowed && (cmd === 'img' || cmd === 'pic')) {
                const quotedMsg = raw.message.extendedTextMessage?.contextInfo?.quotedMessage;
                if (!quotedMsg?.imageMessage) {
                    await this.send(chat, `📸 ${g('Reply to an image first')}\n📋 xPic [ms]`);
                    return;
                }
                const ms = Math.max(parseInt(args[0], 10) || 500, 100);
                const ctx = raw.message.extendedTextMessage.contextInfo;
                const qm = { key: { remoteJid: chat, fromMe: false, id: ctx.stanzaId, participant: ctx.participant }, message: quotedMsg };
                try {
                    const buf = await downloadMediaMessage(qm, 'buffer', {});
                    await this.hub.router.push('img_start', {
                        chat, ms,
                        data: buf.toString('base64'),
                        mime: quotedMsg.imageMessage.mimetype || 'image/jpeg'
                    }, this.id);
                } catch (e) { await this.send(chat, `❌ Could not download image`); }
                return;
            }
            if (allowed && (cmd === 'stopimg' || cmd === 'stoppic')) {
                await this.hub.router.push('img_stop', { chat }, this.id);
                return;
            }

            // ══ 🔒 LOCK / UNLOCK GROUP CHAT ══
            if (isGroup && (cmd === 'lockgc' || cmd === 'lock') && allowed) {
                try {
                    await this.socket.groupSettingUpdate(chat, 'announcement');
                    await this.send(chat, `${TAG}\n\n🔒 *𝐆𝐑𝐎𝐔𝐏 𝐋𝐎𝐂𝐊𝐄𝐃!* (Only Admins can send messages)`);
                } catch (e) {
                    await this.send(chat, `❌ *Lock GC failed:* Make sure bot is Admin (${e.message})`);
                }
                return;
            }

            if (isGroup && (cmd === 'unlockgc' || cmd === 'unlock') && allowed) {
                try {
                    await this.socket.groupSettingUpdate(chat, 'not_announcement');
                    await this.send(chat, `${TAG}\n\n🔓 *𝐆𝐑𝐎𝐔𝐏 𝐔𝐍𝐋𝐎𝐂𝐊𝐄𝐃!* (Everyone can send messages)`);
                } catch (e) {
                    await this.send(chat, `❌ *Unlock GC failed:* Make sure bot is Admin (${e.message})`);
                }
                return;
            }

            // ══ 🎵 SONG & MEDIA SEARCH (2024-2026 Latest Hindi/Punjabi & Phonk Hits) ══
            if (cmd === 'song' || cmd === 'music' || cmd === 'newsong' || cmd === 'phonk') {
                let query = argText?.trim();
                if (!query) {
                    query = cmd === 'phonk'
                        ? PHONK_TRACKS[Math.floor(Math.random() * PHONK_TRACKS.length)]
                        : pickNextTrack();
                }
                const wait = await this.socket.sendMessage(chat, { text: `🎵 *AMIL MUSIC DECK*\n🔍 ${g('Searching')}: *${query}*…` });
                try {
                    const info = await findSong(query);
                    if (wait?.key) await this.socket.sendMessage(chat, { text: `🎧 *${info.title}* — ${info.artist}\n⬇️ ${g('Downloading high quality audio…')}`, edit: wait.key });
                    const audioBuf = await fetchWithTimeout(info.url, 45000, 'arrayBuffer');
                    await this.socket.sendMessage(chat, {
                        audio: Buffer.from(audioBuf),
                        mimetype: 'audio/mp4',
                        fileName: `${info.title.replace(/[\\/:*?"<>|]/g, '')}.mp3`,
                        ptt: false
                    });
                    if (wait?.key) await this.socket.sendMessage(chat, { text: `✅ *Now Playing*: ${info.title} — ${info.artist} 🎶`, edit: wait.key });
                } catch (e) {
                    if (wait?.key) await this.socket.sendMessage(chat, { text: `❌ ${g('Song search failed')}: ${e.message}`, edit: wait.key });
                    else await this.send(chat, `❌ ${g('Song search failed')}: ${e.message}`);
                }
                return;
            }

            if (allowed && cmd === 'aiimg') {
                if (!argText) { await this.send(chat, `🎨 Usage: xAiimg [prompt]`); return; }
                const wait = await this.socket.sendMessage(chat, { text: `🎨 Generating AI Image: ${argText}…` });
                try {
                    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(argText)}?width=1024&height=1024&model=flux&nologo=true`;
                    const image = await fetchWithTimeout(url, 70000, 'arrayBuffer');
                    await this.socket.sendMessage(chat, {
                        image,
                        mimetype: 'image/jpeg',
                        caption: `🎨 *AI IMAGE GENERATION*\n📝 Prompt: ${argText}\n⚡ Powered by GØD X AMIL`
                    });
                    if (wait?.key) await this.socket.sendMessage(chat, { text: '✅ Image Sent!', edit: wait.key });
                } catch (e) {
                    if (wait?.key) await this.socket.sendMessage(chat, { text: `❌ AI Image failed: ${e.message}`, edit: wait.key });
                }
                return;
            }

            // ══ 📲 NATIVE TAPPABLE LIST (optional) ══
            if (cmd === 'menulist') {
                await sendInteractiveMenu(this.socket, chat);
                return;
            }

            // ══ 📄 INTERACTIVE HTML MENU DOCUMENT ══
            if (cmd === 'menuhtml') {
                await sendHtmlMenuDocument(this.socket, chat);
                return;
            }

            if (cmd === 'profil' || cmd === 'profile') {
                const imgBuf = await renderMenuCardPng('tab=profile');
                if (imgBuf) {
                    await this.socket.sendMessage(chat, {
                        image: imgBuf,
                        caption: `👤 *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 • 𝐓𝐈𝐍𝐓𝐀 𝐏𝐑𝐎𝐅𝐈𝐋𝐄*\n💡 *.menu* (Home) • *.menu all 1* • *.menuhtml*`
                    });
                } else {
                    await this.send(chat, renderProfileText(this.hub, this));
                }
                return;
            }

            if (cmd === 'cari') {
                if (!argText) { await this.send(chat, `🔍 Usage: *.cari <keyword>*`); return; }
                const imgBuf = await renderMenuCardPng(`q=${encodeURIComponent(argText)}`);
                if (imgBuf) {
                    await this.socket.sendMessage(chat, {
                        image: imgBuf,
                        caption: `🔍 *Search:* "${argText}"\n💡 *.menu* to return home`
                    });
                } else {
                    await this.send(chat, renderSearchText(argText));
                }
                return;
            }

            // ══ 📜 MENU DECK (HTML Tinta Visual Card + Loading Animation + Multi-PFP + 60 Hits) ══
            if (cmd === 'menu' || cmd === 'help' || cmd === 'deck') {
                if (!args.length && MENU_DELIVERY === 'list') {
                    await sendInteractiveMenu(this.socket, chat);
                    return;
                }
                if (!args.length && MENU_DELIVERY === 'html') {
                    await sendHtmlMenuDocument(this.socket, chat);
                    return;
                }
                const sub = args[0]?.toLowerCase();
                let queryParams = 'tab=home';
                let fallbackText = MENU_TEXT(this.hub, this);
                let isSubView = false;

                if (sub === 'profil' || sub === 'profile') {
                    queryParams = 'tab=profile';
                    fallbackText = renderProfileText(this.hub, this);
                    isSubView = true;
                } else if (sub === 'all' || sub === 'semua') {
                    const pg = parseInt(args[1] || '1', 10) || 1;
                    queryParams = `tab=all&page=${pg}`;
                    fallbackText = renderAllPaginatedText(pg);
                    isSubView = true;
                } else if (sub === 'categories' || sub === 'kategori' || sub === 'cat') {
                    queryParams = 'tab=categories';
                    isSubView = true;
                } else if (sub === 'search' || sub === 'cari' || sub === 'find') {
                    const q = args.slice(1).join(' ').trim();
                    if (!q) { await this.send(chat, `🔍 Usage: *.menu search <keyword>*`); return; }
                    queryParams = `q=${encodeURIComponent(q)}`;
                    fallbackText = renderSearchText(q);
                    isSubView = true;
                } else if (sub) {
                    const cat = BOT_CATALOG.find(c =>
                        c.id.toLowerCase() === sub || c.name.toLowerCase().includes(sub)
                    );
                    if (cat) {
                        queryParams = `cat=${encodeURIComponent(cat.id)}`;
                        fallbackText = renderCategoryText(cat);
                        isSubView = true;
                    }
                }

                const t0 = Date.now();
                let animMsg = null;
                if (!isSubView) {
                    const loadFrames = [
                        `⚡ *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 𝐃𝐄𝐂𝐊*\n⏳ 𝐋ᴏᴀᴅɪɴɢ 𝐓ɪɴᴛᴀ 𝐌ᴇɴᴜ…\n[██░░░░░░░░] 20% • 0.0s`,
                        `⚡ *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 𝐃𝐄𝐂𝐊*\n⏳ 𝐑ᴇɴᴅᴇʀɪɴɢ 𝐇𝐓𝐌𝐋 𝐂ᴀʀᴅ…\n[█████░░░░░] 50% • 0.3s`,
                        `⚡ *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 𝐃𝐄𝐂𝐊*\n⏳ 𝐒ʏɴᴄɪɴɢ 𝐏𝐅𝐏 & 𝐓ʀᴀᴄᴋ…\n[████████░░] 80% • 0.6s`,
                        `⚡ *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 𝐃𝐄𝐂𝐊*\n✨ 𝐑ᴇᴀᴅʏ!\n[██████████] 100% • 0.9s`
                    ];
                    animMsg = await editAnimation(this.socket, chat, loadFrames, 250);
                }

                const pfp = getNextPfp();
                if (pfp?.position) queryParams += `&pfp=${pfp.position}`;

                const htmlCardPng = await renderMenuCardPng(queryParams);
                const shortCaption =
                    `🃏 *𝐆Ø𝐃 𝐗 𝐀𝐌𝐈𝐋 • 𝐓𝐈𝐍𝐓𝐀 𝐌𝐀𝐍𝐆𝐀 𝐌𝐄𝐍𝐔*\n` +
                    `📌 *Nav:* *.menu <cat>* • *.menu all 1* • *.menu search <word>* • *.menu profil* • *.menuhtml*`;

                if (htmlCardPng) {
                    await this.socket.sendMessage(chat, {
                        image: htmlCardPng,
                        caption: shortCaption
                    });
                } else if (pfp?.buffer) {
                    await this.socket.sendMessage(chat, {
                        image: pfp.buffer,
                        caption: fallbackText
                    });
                } else {
                    await this.send(chat, fallbackText);
                }

                const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);
                const pfpTag = pfp ? ` • 📸 PFP #${pfp.position}/${pfp.total}` : '';
                if (animMsg?.key) {
                    await this.socket.sendMessage(chat, {
                        text: `✅ *𝐓𝐈𝐍𝐓𝐀 𝐇𝐓𝐌𝐋 𝐌𝐄𝐍𝐔 𝐋𝐎𝐀𝐃𝐄𝐃* (${elapsedSec}s)${pfpTag}`,
                        edit: animMsg.key
                    }).catch(() => {});
                }

                // 🎶 Auto-send a non-repeating song from the 60 Trending & Phonk Tracks (on main menu)
                if (!isSubView && pfpStore.menuSong) {
                    (async () => {
                        try {
                            const track = pickNextTrack();
                            const songInfo = await findSong(track);
                            if (songInfo?.url) {
                                const audioBuf = await fetchWithTimeout(songInfo.url, 30000, 'arrayBuffer');
                                await this.socket.sendMessage(chat, {
                                    audio: Buffer.from(audioBuf),
                                    mimetype: 'audio/mp4',
                                    fileName: `${songInfo.title.replace(/[\\/:*?"<>|]/g, '')}.mp3`,
                                    ptt: false
                                });
                            }
                        } catch (err) {
                            console.error('[Menu Song] Failed:', err.message);
                        }
                    })();
                }
                return;
            }

            if (cmd === 'ping' && allowed) {
                const started = Date.now();
                const probe = await this.socket.sendMessage(chat, { text: '🏓 Testing WhatsApp latency…' });
                const elapsed = Date.now() - started;
                const quality = elapsed < 500 ? '⚡ Ultra Fast' : elapsed < 1200 ? '🟢 Good' : '🔴 Moderate';
                await this.socket.sendMessage(chat, {
                    text: `${TAG}\n\n🏓 ${dark('REAL TIME PING')}\n⏱️ Latency: ${elapsed} ms\n📶 Quality: ${quality}\n📡 Destination: WhatsApp WebSocket`,
                    edit: probe.key
                });
                return;
            }

            if ((cmd === 'status' || cmd === 'active' || cmd === 'live') && allowed) {
                const all = this.hub.router.getAll();
                const online = all.filter(s => s.online).length;
                const mem = process.memoryUsage();
                await this.send(chat,
                    `${TAG}\n\n` +
                    `╭━━━ ${dark('SYSTEM DASHBOARD')} ━━━╮\n` +
                    `│ 🤖 Fleet: ${online}/${all.length} Online\n` +
                    `│ 🧠 Heap RAM: ${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB\n` +
                    `│ 💾 Total RAM: ${(mem.rss / 1024 / 1024).toFixed(1)} MB\n` +
                    `│ 🟢 Uptime: ${Math.floor(process.uptime())}s\n` +
                    `│ 🎨 Theme: ${getTheme(chat).label}\n` +
                    `│ 👑 Auto Reaction: ${botConfig.autoReaction ? `ON (${botConfig.reactionEmoji})` : 'OFF'}\n` +
                    `╰━━━━━━━━━━━━━━━━━━━━╯`
                );
                return;
            }

            if ((cmd === 'clear' || cmd === 'flush') && allowed) {
                this.hub.router.processed.clear();
                await this.send(chat, `${TAG}\n\n🧹 ${dark('CACHE & SESSION LOCKS FLUSHED')}`);
                return;
            }

            if (cmd === 'reaction' && isOwn) {
                const opt = args[0]?.toLowerCase();
                if (opt === 'off') {
                    botConfig.autoReaction = false;
                    saveConfig();
                    await this.send(chat, `✅ ${dark('AUTO REACTION DISABLED')}`);
                } else if (opt === 'on' || opt === 'random') {
                    botConfig.autoReaction = true;
                    botConfig.reactionEmoji = 'random';
                    saveConfig();
                    await this.send(chat, `✅ *Auto Reaction Enabled (Bot Owner Only • Random Face Emojis)* 🎭⚡`);
                } else if (opt === 'all') {
                    botConfig.reactAll = !botConfig.reactAll;
                    saveConfig();
                    await this.send(chat, `✅ ${dark(`REACT ALL MESSAGES: ${botConfig.reactAll ? 'ON' : 'OFF'}`)}`);
                } else if (args[0]) {
                    botConfig.reactionEmoji = args[0];
                    botConfig.autoReaction = true;
                    saveConfig();
                    await this.send(chat, `✅ ${dark('REACTION EMOJI SET TO')}: ${args[0]}`);
                } else {
                    await this.send(chat, `📋 Usage: xReaction [on | off | random | emoji]`);
                }
                return;
            }

            // ══ 🛑 KILLALL / MASTER HALT ══════════════════════
            if ((cmd === 'killall' || cmd === 'stopall' || cmd === 'halt') && allowed) {
                if (!isGroup) { await this.send(chat, `👥 ${g('groups only')}`); return; }
                await this.hub.router.push('kill_all', { chat }, this.id);
                return;
            }

        } catch (e) {
            console.error(`[${this.id}] Error in receive:`, e);
        }
    }

    async handle(cmd, payload, notify = true) {
        const { chat } = payload;
        try {
            switch (cmd) {
                case 'spam_start': {
                    const { target = 'TARGET', ms = 200 } = payload;
                    const safeMs = Math.max(Number(ms) || 200, 0);
                    const tid = `${chat}__sp`;
                    if (this.spamLoop.has(tid)) { this.spamLoop.get(tid).on = false; await delay(20); }
                    const t = { on: true };
                    this.spamLoop.set(tid, t);

                    const customLines = getCustomLines();
                    const usingCustom = customLines.length > 0;
                    const linesPool = usingCustom ? customLines : WAR_4_STYLES;

                    let cycleIdx = 0;
                    (async () => {
                        let sBack = 0;
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(1000); continue; }
                            try {
                                const templateStr = linesPool[cycleIdx % linesPool.length];
                                cycleIdx++;
                                const msgToSend = render15LineBomb(templateStr, target);
                                await this.socket.sendMessage(chat, { text: msgToSend });
                                sBack = 0;
                                if (safeMs > 0) await delay(safeMs);
                            } catch (e) {
                                if (isRateErr(e)) { sBack = Math.min(sBack + 1000, 5000); await delay(sBack); }
                                else if (safeMs > 0) await delay(safeMs);
                            }
                        }
                    })();
                    if (notify) {
                        await this.send(chat,
                            `💣 *GØD X AMIL 10-LINE ATTACK STARTED* 💣\n` +
                            `🎯 Target: ${target}\n` +
                            `⏱️ Speed: ${safeMs}ms\n` +
                            `📂 Source: ${usingCustom ? 'KUCH BHI.txt' : 'War Styles'}\n` +
                            `🛑 Stop: *.stopspam* ya *xStopattack*`
                        );
                    }
                    break;
                }
                case 'spam_stop': {
                    let stopped = false;
                    for (const [k, v] of this.spamLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.spamLoop.delete(k); stopped = true; }
                    }
                    if (notify && stopped) await this.send(chat, '🛑 *ALL ATTACK LOOPS TERMINATED.*');
                    break;
                }
                case 'triple_start': {
                    const { target = 'TARGET', ms = 800 } = payload;
                    const safeMs = Math.max(Number(ms) || 800, 100);
                    const tid = `${chat}__tr`;
                    if (this.spamLoop.has(tid)) { this.spamLoop.get(tid).on = false; await delay(50); }
                    const t = { on: true };
                    this.spamLoop.set(tid, t);

                    const customLines = getCustomLines();
                    const linesPool = customLines.length ? customLines : WAR_4_STYLES;

                    let idx = 0;
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(2000); continue; }
                            try {
                                for (let j = 0; j < 3 && t.on; j++) {
                                    const template = linesPool[idx++ % linesPool.length];
                                    await this.socket.sendMessage(chat, { text: render15LineBomb(template, target) });
                                }
                                await delay(safeMs);
                            } catch { await delay(safeMs); }
                        }
                    })();
                    if (notify) await this.send(chat, win(`xTriple (${safeMs}ms)`));
                    break;
                }
                case 'triple_stop': {
                    const tid = `${chat}__tr`;
                    if (this.spamLoop.has(tid)) {
                        this.spamLoop.get(tid).on = false;
                        this.spamLoop.delete(tid);
                    }
                    if (notify) await this.send(chat, lose('xTriple'));
                    break;
                }
                case 'word_start': {
                    const { txt = 'AMIL', ms = 20 } = payload;
                    const safeMs = clampNcDelay(ms ?? timingMap.nc ?? 20);
                    const tid = `${chat}__nc`;
                    if (this.wordLoop.has(tid)) { this.wordLoop.get(tid).on = false; await delay(20); }
                    const t = { on: true };
                    this.wordLoop.set(tid, t);

                    let idx = 0;
                    (async () => {
                        let errCount = 0;
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(1000); continue; }
                            try {
                                let newSubject;
                                if (txt && txt !== 'AMIL') {
                                    const emo = ALL_NC_EMOJIS[idx % ALL_NC_EMOJIS.length];
                                    newSubject = `${txt} ${emo}`;
                                } else {
                                    newSubject = WORD_CYCLE[idx % WORD_CYCLE.length];
                                }
                                idx++;
                                const trimmed = [...newSubject.trim()].slice(0, 70).join('');
                                await this.socket.groupUpdateSubject(chat, trimmed);
                                errCount = 0;
                                await delay(safeMs);
                            } catch (e) {
                                console.log(`[NC] Subject note:`, e.message);
                                await delay(safeMs < 100 ? 500 : safeMs);
                            }
                        }
                    })();
                    if (notify) {
                        await this.send(chat,
                            `💉 *GØD X AMIL NC INJECT STARTED* 🎲\n` +
                            `👑 Subject Loop: Active\n` +
                            `⚡ Speed: ${safeMs}ms (Min: 20ms, Max: 200ms)\n` +
                            `🛑 Stop: *.stopnc* ya *xStopnc*`
                        );
                    }
                    break;
                }
                case 'word_stop': {
                    let stopped = false;
                    for (const [k, v] of this.wordLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.wordLoop.delete(k); stopped = true; }
                    }
                    for (const [k, v] of this.nameLoops) {
                        if (k.startsWith(chat)) { v.on = false; this.nameLoops.delete(k); stopped = true; }
                    }
                    if (notify && stopped) await this.send(chat, '🛑 *NC INJECT TERMINATED.*');
                    break;
                }
                case 'allnc_start': {
                    const { txt = 'AMIL', ms = 20 } = payload;
                    const safeMs = clampNcDelay(ms ?? timingMap.nc ?? 20);
                    const tid = `${chat}__allnc`;
                    if (this.allNcLoop.has(tid)) { this.allNcLoop.get(tid).on = false; await delay(20); }
                    const t = { on: true };
                    this.allNcLoop.set(tid, t);

                    let idx = 0;
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(1000); continue; }
                            try {
                                const emo = ALL_NC_EMOJIS[idx % ALL_NC_EMOJIS.length];
                                idx++;
                                const trimmed = [...`${txt} ${emo}`.trim()].slice(0, 70).join('');
                                await this.socket.groupUpdateSubject(chat, trimmed);
                                await delay(safeMs);
                            } catch (e) {
                                console.log(`[ALL-NC] Subject note:`, e.message);
                                await delay(safeMs < 100 ? 500 : safeMs);
                            }
                        }
                    })();
                    if (notify) {
                        await this.send(chat, `🎲 *ALL-NC Loop Started (${safeMs}ms)*\n🛑 Stop: *.stopallnc*`);
                    }
                    break;
                }
                case 'allnc_stop': {
                    let stopped = false;
                    for (const [k, v] of this.allNcLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.allNcLoop.delete(k); stopped = true; }
                    }
                    if (notify && stopped) await this.send(chat, '🛑 *ALL-NC TERMINATED.*');
                    break;
                }
                case 'nc_start': {
                    const { txt = 'AMIL', key = 'faces', setName = 'faces' } = payload;
                    const safeMs = Math.max(Number(timingMap[key]) || 1500, 500);
                    const tid = `${chat}__${key}`;
                    if (this.nameLoops.has(tid)) { this.nameLoops.get(tid).on = false; await delay(50); }
                    const t = { on: true };
                    this.nameLoops.set(tid, t);

                    const emojis = SETS[key] || ALL_NC_EMOJIS;
                    let idx = 0;
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(2000); continue; }
                            try {
                                const emo = emojis[idx % emojis.length];
                                idx++;
                                const trimmed = [...`${txt} ${emo}`.trim()].slice(0, 70).join('');
                                await this.socket.groupUpdateSubject(chat, trimmed);
                                await delay(safeMs);
                            } catch (e) {
                                console.log(`[NC-SET] Subject note:`, e.message);
                                await delay(Math.max(safeMs, 1000));
                            }
                        }
                    })();
                    if (notify) await this.send(chat, `🎲 *NC Set [${setName}] Started (${safeMs}ms)*\n🛑 Stop: *.fstop*`);
                    break;
                }
                case 'nc_stop': {
                    let stopped = false;
                    for (const [k, v] of this.nameLoops) {
                        if (k.startsWith(chat)) { v.on = false; this.nameLoops.delete(k); stopped = true; }
                    }
                    if (notify && stopped) await this.send(chat, '🛑 *NC SET TERMINATED.*');
                    break;
                }
                case 'flag_start': {
                    const { txt = 'AMIL' } = payload;
                    const safeMs = 1500;
                    const tid = `${chat}__flag`;
                    if (this.flagLoop.has(tid)) { this.flagLoop.get(tid).on = false; await delay(50); }
                    const t = { on: true };
                    this.flagLoop.set(tid, t);

                    let idx = 0;
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(2000); continue; }
                            try {
                                const flag = FLAG_CYCLE[idx % FLAG_CYCLE.length];
                                idx++;
                                const trimmed = [...`${txt} ${flag}`.trim()].slice(0, 70).join('');
                                await this.socket.groupUpdateSubject(chat, trimmed);
                                await delay(safeMs);
                            } catch (e) {
                                console.log(`[FLAG-NC] Subject note:`, e.message);
                                await delay(1000);
                            }
                        }
                    })();
                    if (notify) await this.send(chat, `🏳️ *Flag NC Started*\n🛑 Stop: *.stopconemo*`);
                    break;
                }
                case 'flag_stop': {
                    let stopped = false;
                    for (const [k, v] of this.flagLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.flagLoop.delete(k); stopped = true; }
                    }
                    if (notify && stopped) await this.send(chat, '🛑 *Flag NC Terminated.*');
                    break;
                }
                case 'emo_start': {
                    const { txt = 'AMIL' } = payload;
                    const safeMs = 1500;
                    const tid = `${chat}__emo`;
                    if (this.emojiLoop.has(tid)) { this.emojiLoop.get(tid).on = false; await delay(50); }
                    const t = { on: true };
                    this.emojiLoop.set(tid, t);

                    let idx = 0;
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(2000); continue; }
                            try {
                                const emo = EMO_CYCLE[idx % EMO_CYCLE.length];
                                idx++;
                                const trimmed = [...`${txt} ${emo}`.trim()].slice(0, 70).join('');
                                await this.socket.groupUpdateSubject(chat, trimmed);
                                await delay(safeMs);
                            } catch (e) {
                                console.log(`[EMO-NC] Subject note:`, e.message);
                                await delay(1000);
                            }
                        }
                    })();
                    if (notify) await this.send(chat, `✨ *Emoji NC Started*\n🛑 Stop: *.stopncemo*`);
                    break;
                }
                case 'emo_stop': {
                    for (const [k, v] of this.emojiLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.emojiLoop.delete(k); }
                    }
                    if (notify) await this.send(chat, '🛑 *Emoji NC Terminated.*');
                    break;
                }
                case 'txt_start': {
                    const { txt, ms = 500 } = payload;
                    const safeMs = Math.max(Number(ms) || 500, 50);
                    const tid = `${chat}__txt`;
                    if (this.txtLoop.has(tid)) { this.txtLoop.get(tid).on = false; await delay(50); }
                    const t = { on: true };
                    this.txtLoop.set(tid, t);
                    (async () => {
                        while (t.on) {
                            if (!this.socket || !this.online) { await delay(2000); continue; }
                            try {
                                await this.socket.sendMessage(chat, { text: txt });
                                await delay(safeMs);
                            } catch { await delay(safeMs); }
                        }
                    })();
                    if (notify) await this.send(chat, `🚀 *Custom Txt Flood Started (${safeMs}ms)*\n🛑 Stop: *.stoptxt*`);
                    break;
                }
                case 'txt_stop': {
                    for (const [k, v] of this.txtLoop) {
                        if (k.startsWith(chat)) { v.on = false; this.txtLoop.delete(k); }
                    }
                    if (notify) await this.send(chat, '🛑 *Txt Flood Terminated.*');
                    break;
                }
                case 'swipe_start': {
                    const { reply = '👁️' } = payload;
                    this.swipeLoop.set(`${chat}__sw`, { live: true, reply });
                    if (notify) await this.send(chat, `🚀 *Swipe Reply Activated*\n🛑 Stop: *.stopswipe*`);
                    break;
                }
                case 'swipe_stop': {
                    this.swipeLoop.delete(`${chat}__sw`);
                    if (notify) await this.send(chat, '🛑 *Swipe Reply Deactivated.*');
                    break;
                }
                case 'slide_start': {
                    const { txt, mark, random, lines } = payload;
                    const tid = `${chat}__sl_${mark}`;
                    const targetState = {
                        live: true,
                        room: chat,
                        mark,
                        txt: txt || 'AMIL RULE',
                        random: Boolean(random),
                        lines: lines || CUSTOM_SLIDE_LINES,
                        idx: 0
                    };
                    this.slideLoop.set(tid, targetState);
                    if (notify) await this.send(chat, `🎯 *Slide Target Locked!* Ab is user ke har message par auto-reply jayega.\n🛑 Stop: *.stopslide*`);
                    break;
                }
                case 'slide_stop': {
                    for (const [k, v] of this.slideLoop) {
                        if (v.room === chat) { v.live = false; this.slideLoop.delete(k); }
                    }
                    if (notify) await this.send(chat, '🛑 *Slide Terminated.*');
                    break;
                }
                case 'kill_all': {
                    let killed = 0;
                    const wipe = (map, check) => {
                        for (const [k, v] of map) {
                            if (check(k, v)) {
                                if (v && typeof v === 'object') {
                                    if ('on' in v) v.on = false;
                                    if ('live' in v) v.live = false;
                                }
                                map.delete(k); killed++;
                            }
                        }
                    };
                    wipe(this.nameLoops, k => k.startsWith(chat));
                    wipe(this.wordLoop,  k => k.startsWith(chat));
                    wipe(this.flagLoop,  k => k.startsWith(chat));
                    wipe(this.emojiLoop, k => k.startsWith(chat));
                    wipe(this.spamLoop,  k => k.startsWith(chat));
                    wipe(this.swipeLoop, k => k.startsWith(chat));
                    wipe(this.txtLoop,   k => k.startsWith(chat));
                    wipe(this.slideLoop, (_, v) => v.room === chat);
                    wipe(this.allNcLoop, k => k.startsWith(chat));
                    wipe(this.fdescLoop, k => k === chat);
                    wipe(this.gcpfpLoop, k => k === chat);
                    wipe(this.voiceLoop, k => k.startsWith(chat));
                    wipe(this.imgLoop,   k => k.startsWith(chat));
                    wipe(this.pollLoop,  k => k.startsWith(chat));

                    if (killed && notify) await this.send(chat, HALT_MESSAGE(killed));
                    break;
                }
            }
        } catch (e) {
            console.error(`[${this.id}] Router command error:`, e.message);
        }
    }

    async send(jid, text, mentions = []) {
        if (!this.socket || !this.online) return false;
        let attempts = 0;
        while (attempts < 3) {
            try {
                await this.socket.sendMessage(jid, { text, ...(mentions.length ? { mentions } : {}) });
                return true;
            } catch (e) {
                attempts++;
                if (isRateErr(e)) await delay(3000);
                else return false;
            }
        }
        return false;
    }
}

// ═════════════════════════════════════════════
//  HUB
// ═════════════════════════════════════════════
class Hub {
    constructor() {
        this.sessions = new Map();
        this.router   = new Router();
        this.disk     = readJson(PATH_NETWORK, { count: 0, list: [] });
        this.count    = this.disk.count || 0;
    }

    _save() {
        writeJson(PATH_NETWORK, {
            count: this.count,
            list: [...this.sessions.entries()].map(([id, s]) => ({ id, phone: s.phone, online: s.online }))
        });
    }

    async boot() {
        const saved = this.disk.list || [];
        if (saved.length) {
            console.log(`[X-GOD-AMIL] Restoring ${saved.length} session(s)…`);
            for (const entry of saved) {
                const ap = PATH_AUTH(entry.id);
                const hasFiles = fs.existsSync(ap) && fs.readdirSync(ap).length > 0;
                let phone = entry.phone;
                if (!hasFiles && !phone) {
                    phone = await question(`Enter phone number for ${entry.id} (e.g. 919876543210): `);
                    phone = phone.replace(/\D/g, '');
                    if (!phone || phone.length < 10) continue;
                }
                const s = new Session(entry.id, phone, this, null);
                this.sessions.set(entry.id, s);
                this.router.attach(entry.id, s);
                await s.init();
                await delay(1500);
            }
            this._save();
        } else {
            console.log('\n[X-GOD-AMIL] No active sessions found.');
            let ph = (process.env.PAIRING_NUMBER || process.argv[2] || '').trim();
            if (!ph) {
                ph = await question('👉 Enter phone number for Primary Bot (e.g. 919876543210) or press Enter to skip: ');
            } else {
                console.log(`[X-GOD-AMIL] Using phone number from configuration: +${ph}`);
            }
            if (ph?.trim()) {
                const c = ph.replace(/\D/g, '');
                if (c.length >= 10) await this.link(c, null);
            } else {
                console.log('[X-GOD-AMIL] Skipped — use xAdd <phone> anytime to connect a bot.\n');
            }
        }

        // Optional auto-link for a new bot node (set AUTO_PAIR_NUMBER before start).
        const autoPair = String(process.env.AUTO_PAIR_NUMBER || '').replace(/\D/g, '');
        if (autoPair.length >= 10) {
            const already = [...this.sessions.values()].some(s => s.phone === autoPair);
            if (!already) {
                const ownerJid = readJson(PATH_USERS, { owners: [] }).owners?.[0] || null;
                console.log(`[X-GOD-AMIL] Linking new bot node for +${autoPair}…`);
                await this.link(autoPair, ownerJid);
            } else {
                console.log(`[X-GOD-AMIL] +${autoPair} is already a linked bot node.`);
            }
        }
    }

    async link(phone, notifyJid = null) {
        const cleanPhone = String(phone || '').replace(/\D/g, '');
        do {
            this.count++;
        } while (this.sessions.has(`X${this.count}`) || fs.existsSync(PATH_AUTH(`X${this.count}`)));
        const id = `X${this.count}`;
        const s = new Session(id, cleanPhone, this, notifyJid);
        this.sessions.set(id, s);
        this.router.attach(id, s);
        await s.init();
        this._save();
        return `${TAG}\n\n⏳ ${g('Session')} ${id} ${g('created for')} +${cleanPhone}\n🔑 ${g('Pairing code will be sent shortly!')}`;
    }

    unlink(id) {
        if (this.sessions.has(id)) {
            this.router.detach(id);
            this.sessions.delete(id);
            this._save();
        }
    }
}

// ─────────────────────────────────────────────────────────────
//  PROCESS START
// ─────────────────────────────────────────────────────────────
console.log(`
╔══════════════════════════════════════════════════════════════╗
║                     👑 GØD X AMIL BOT ⚡                     ║
║         ᚔ᚜ 𓆩『𓍼ֶָ֢˖ ࣪ꨄ 𝐀𝐌𝐈𝐋 .་༘࿐』𓆪 ᚛ᚔ                      ║
║     WhatsApp Multi-Device Baileys Core + Poll + Arise Media  ║
╚══════════════════════════════════════════════════════════════╝
`);

// ─────────────────────────────────────────────────────────────
//  EMBEDDED LIVE TINTA MENU WEB SERVER
// ─────────────────────────────────────────────────────────────
function startMenuServer(hubInstance) {
    const port = MENU_PORT;
    const server = http.createServer(async (req, res) => {
        const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
        const urlPath = parsedUrl.pathname;
        if (urlPath === '/api/pfp') {
            pfpStore.items = pfpStore.items.filter(item => item?.file && fs.existsSync(item.file));
            if (!pfpStore.items.length) {
                res.writeHead(404);
                res.end('No PFP saved');
                return;
            }
            const posParam = parseInt(parsedUrl.searchParams.get('pos') || '0', 10);
            const idx = posParam > 0
                ? (posParam - 1) % pfpStore.items.length
                : (pfpStore.index % pfpStore.items.length);
            const chosen = pfpStore.items[idx];
            res.writeHead(200, { 'Content-Type': 'image/jpeg' });
            res.end(fs.readFileSync(chosen.file));
            return;
        }
        if (urlPath === '/api/status') {
            const all = hubInstance.router.getAll();
            const online = all.filter(s => s.online).length;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                owner: 'AMIL',
                mode: 'Owner / Public',
                prefix: '. / x',
                uptimeSec: Math.floor(process.uptime()),
                pfpCount: pfpStore?.items?.length || 0,
                songCount: TRENDING_NEW_TRACKS.length,
                fleetOnline: online,
                fleetTotal: all.length || 1,
                theme: 'Amil',
                categories: BOT_CATALOG
            }));
            return;
        }
        // Local-only helper: send the screen menu image to a given WhatsApp number.
        if (urlPath === '/api/sendmenu') {
            const raw = parsedUrl.searchParams.get('to') || '';
            const digits = raw.replace(/\D/g, '');
            if (!digits) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ ok: false, error: 'missing to' }));
                return;
            }
            const primary = hubInstance.router.getPrimary();
            if (!primary?.socket) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ ok: false, error: 'no online session' }));
                return;
            }
            try {
                const view = parsedUrl.searchParams.get('view') || 'tab=home';
                const imgBuf = await renderMenuCardPng(view);
                if (!imgBuf) throw new Error('menu render failed');
                const jid = `${digits}@s.whatsapp.net`;
                await primary.socket.sendMessage(jid, {
                    image: imgBuf,
                    caption: `👑 *GØD X AMIL • SCREEN MENU*\n⚡ Video wala comic menu • AMIL edition`,
                    mentions: [jid]
                });
                console.log(`[MenuSend] Screen menu sent to ${digits}`);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ ok: true, to: digits }));
            } catch (e) {
                console.error('[MenuSend] Failed:', e.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ ok: false, error: e.message }));
            }
            return;
        }
        // Serve the comic "screen menu" with LIVE catalog + telemetry injected.
        // This is the exact card rendered to PNG and forwarded in WhatsApp chat.
        const screenPath = SCREEN_MENU_HTMLS.find(p => fs.existsSync(p));
        if (screenPath) {
            const all = hubInstance.router.getAll();
            const menuData = {
                owner: 'AMIL',
                mode: 'Owner / Public',
                prefix: '. / x',
                uptimeSec: Math.floor(process.uptime()),
                pfpCount: pfpStore?.items?.length || 0,
                songCount: TRENDING_NEW_TRACKS.length,
                fleetOnline: all.filter(s => s.online).length,
                fleetTotal: all.length || 1,
                theme: 'Amil',
                categories: BOT_CATALOG
            };
            let html = fs.readFileSync(screenPath, 'utf8');
            const payload = `<script>window.__MENU_DATA__=${JSON.stringify(menuData)};</script>`;
            if (html.includes('</head>')) html = html.replace('</head>', payload + '</head>');
            else html = payload + html;
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
            return;
        }
        const htmlCandidates = [
            './GOD_X_AMIL_MENU.html',
            'c:/Users/amila/Downloads/ANTI-GRAVITY/GOD_X_AMIL_MENU.html',
            'c:/Users/amila/Desktop/GOD_X_AMIL_MENU.html'
        ];
        const htmlPath = htmlCandidates.find(p => fs.existsSync(p));
        if (htmlPath) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(fs.readFileSync(htmlPath));
        } else {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Menu HTML not found');
        }
    });
    server.on('error', err => console.log(`[MenuServer] Port ${port} note: ${err.message}`));
    server.listen(port, '127.0.0.1', () => {
        console.log(`  🌐  Tinta Manga Web Menu running at http://127.0.0.1:${port}`);
    });
    return server;
}

const hub = new Hub();
startMenuServer(hub);
await hub.boot();
rl.close();

console.log(`\n  ✅  GØD X AMIL BOT is active and running.`);
console.log(`  →   Send xAdmin in DM to claim owner 🔐`);
console.log(`  →   Send xMenu in chat to open Matrix Control Deck ⚡\n`);

process.on('uncaughtException', err => console.error('[UNCAUGHT EXCEPTION]', err));
process.on('unhandledRejection', reason => console.error('[UNHANDLED REJECTION]', reason));

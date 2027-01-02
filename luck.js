/* i18n-allow-arabic: luck message content — data, not UI text. */
// Daily hope messages for the "رسالة أمل" product (category key: luck).
// Arabic and English are stored side by side in the database (app_settings,
// key "luck_messages") and mirrored here as a fallback for when the store is
// unreachable. The draw is by INDEX only: the same index always resolves to the
// same pair, so a buyer who switches language sees the same message translated,
// never a new one. Nothing is translated at display time.

export const LUCK_CATEGORY = 'luck';

export const LUCK_MESSAGES = [
 {
  "i": 1,
  "ar": "شغلك النهاردة هيمشي أحسن من المتوقع، وحد هيلاحظ تعبك.",
  "en": "Your work will go better than you expect today, and someone will notice the effort."
 },
 {
  "i": 2,
  "ar": "قرش جاي في وقته النهاردة، وفلوسك هتزيد مش هتقل.",
  "en": "Money is coming your way today — your pocket grows, it doesn't shrink."
 },
 {
  "i": 3,
  "ar": "جسمك هيكون خفيف النهاردة، وطاقتك أعلى من امبارح.",
  "en": "You'll feel light today, with more energy than yesterday."
 },
 {
  "i": 4,
  "ar": "حد بيحبك بيفكر فيك دلوقتي وهيقولك حاجة تفرحك.",
  "en": "Someone who loves you is thinking of you right now and will say something that makes you smile."
 },
 {
  "i": 5,
  "ar": "رحلة نفسك فيها بقت أقرب، وخبر حلو جاي في الطريق.",
  "en": "That trip you keep dreaming about is closer than you think, and good news is on its way."
 },
 {
  "i": 6,
  "ar": "بيتك فيه بركة النهاردة، وحاجة صغيرة هتخليه أحلى.",
  "en": "There's a warm blessing in your home today, and one small thing will make it lovelier."
 },
 {
  "i": 7,
  "ar": "بالك هيرتاح من حاجة كنت شايلها من فترة.",
  "en": "Your mind will finally relax about something you've been carrying for a while."
 },
 {
  "i": 8,
  "ar": "صاحب قديم هيفتكرك النهاردة، واللمة هتبقى حلوة.",
  "en": "An old friend will think of you today, and the catch-up will feel good."
 },
 {
  "i": 9,
  "ar": "فكرة حلوة هتيجي في دماغك النهاردة — اكتبها ونفّذها.",
  "en": "A bright idea will come to you today — write it down and act on it."
 },
 {
  "i": 10,
  "ar": "حاجة كنت خايف تخسرها هتفضل معاك، وحاجة حلوة صغيرة جاية في طريقك.",
  "en": "Something you feared losing will stay with you, and something small and good is on its way."
 },
 {
  "i": 11,
  "ar": "نومك النهاردة هيريّحك، وهتصحى مزاجك حلو.",
  "en": "You'll sleep well tonight and wake up in a good mood."
 },
 {
  "i": 12,
  "ar": "كلمة حلوة هتسمعها من حد قريب هتعدّل يومك كله.",
  "en": "A kind word from someone close will turn your whole day around."
 },
 {
  "i": 13,
  "ar": "مكان جديد هتشوفه قريب وهيعجبك أكتر من اللي متوقع.",
  "en": "A new place you'll see soon will please you more than you expect."
 },
 {
  "i": 14,
  "ar": "حاجة في بيتك كنت مأجلها هتتعمل النهاردة بسهولة.",
  "en": "That thing at home you kept putting off will get done easily today."
 },
 {
  "i": 15,
  "ar": "الضيق اللي كان جواك هيفك النهاردة، وهتحس بخفة.",
  "en": "The heaviness inside you lifts today, and you'll feel lighter."
 },
 {
  "i": 16,
  "ar": "حد من أصحابك هيفرحلك من قلبه على حاجة عملتها.",
  "en": "A friend will be genuinely happy for something you did."
 },
 {
  "i": 17,
  "ar": "تعبك الفترة اللي فاتت هيتحول لحاجة تفرحك قريب.",
  "en": "The effort you put in lately is about to turn into something that makes you happy."
 },
 {
  "i": 18,
  "ar": "باب رزق صغير هيفتحلك النهاردة، خليك منتبه.",
  "en": "A small door of opportunity opens for you today — keep your eyes open."
 },
 {
  "i": 19,
  "ar": "هتحس بنشاط يخليك تعمل حاجات كنت مؤجلها.",
  "en": "You'll feel an energy that helps you do the things you kept putting off."
 },
 {
  "i": 20,
  "ar": "اللي في بالك هيتصرف بطريقة تفرحك، متستعجلش.",
  "en": "The person on your mind will act in a way that delights you — no need to rush."
 },
 {
  "i": 21,
  "ar": "خبر حلو عن مكان أو رحلة هتسمعه النهاردة.",
  "en": "Good news about a place or a trip will reach you today."
 },
 {
  "i": 22,
  "ar": "جو البيت النهاردة هيكون دافي، والضحك هيبقى كتير.",
  "en": "The mood at home will be warm today, with plenty of laughter."
 },
 {
  "i": 23,
  "ar": "هتقرر حاجة وتقول \"أخيرًا ارتحت\" — وهتبقى صح.",
  "en": "You'll make a decision and say \"finally, I can relax\" — and it will be the right one."
 },
 {
  "i": 24,
  "ar": "حد هيسأل عليك من غير ما تطلب، وهتحس إنك محبوب.",
  "en": "Someone will check on you without being asked, and you'll feel loved."
 },
 {
  "i": 25,
  "ar": "حد هيشكرك على شغلك قدام ناس مهمة.",
  "en": "Someone will praise your work in front of people who matter."
 },
 {
  "i": 26,
  "ar": "حاجة كنت محتاجها هتلاقيها بسعر أحسن من اللي كنت متوقع.",
  "en": "Something you needed will come to you at a better price than you expected."
 },
 {
  "i": 27,
  "ar": "جسمك هيردلك التحية النهاردة، وخفة هتحس بيها من أول الصبح.",
  "en": "Your body will thank you today — a lightness you'll feel from the morning."
 },
 {
  "i": 28,
  "ar": "ابتسامة حد قريب منك النهاردة هتفرحك أكتر من أي حاجة.",
  "en": "A smile from someone close will make you happier than anything else today."
 },
 {
  "i": 29,
  "ar": "يومك هيكون فيه وقت لنفسك، وهتستمتع بيه من غير مقاطعة.",
  "en": "Your day will have time for yourself, and you'll enjoy it without interruption."
 },
 {
  "i": 30,
  "ar": "حاجة حلوة هتحصل في البيت تفرح الكل.",
  "en": "Something lovely will happen at home and make everyone happy."
 }
];

export function luckIndexFor(paymentId, lastIndex) {
  const s = String(paymentId || '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 1000003;
  let idx = h % LUCK_MESSAGES.length;
  if (Number.isInteger(lastIndex) && idx === lastIndex) idx = (idx + 1) % LUCK_MESSAGES.length;
  return idx;
}

export function isLuckCategory(value) {
  return String(value || '').trim().toLowerCase() === LUCK_CATEGORY;
}

export function luckPair(index, list) {
  const source = Array.isArray(list) && list.length ? list : LUCK_MESSAGES;
  const row = source[index];
  if (!row) return null;
  return { ar: row.ar || row.en || '', en: row.en || row.ar || '' };
}

// Reads the bilingual list from app_settings (key "luck_messages").
export async function loadLuckMessages(env, prefix) {
  if (!env || !env.url || !env.key) return null;
  try {
    const res = await fetch(
      `${env.url}/rest/v1/${prefix || ''}app_settings?select=value&key=eq.luck_messages&limit=1`,
      { headers: { apikey: env.key, Authorization: `Bearer ${env.key}` } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const raw = rows && rows[0] && rows[0].value;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch (e) {
    return null;
  }
}

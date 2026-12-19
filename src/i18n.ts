import { createContext, useContext } from "react";

export type Lang = "en" | "hi";

const en = {
  "app.name": "Raen Basera",
  "app.tagline": "A bed for every cold night",
  "lang.switch": "हिन्दी",
  "lang.switchLabel": "Switch to Hindi",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.switchLabel": "Switch between light and dark",

  "nav.home": "Home",
  "nav.map": "Map",
  "nav.volunteer": "Volunteer",
  "nav.about": "About",
  "nav.label": "Main",

  "demo.banner": "Demo data. Sampleganj is a made-up city. Nothing here is real.",
  "offline.banner": "No internet. You can still see what was last loaded.",
  "emergency": "Emergency? Call 112",
  "emergency.short": "Call 112",

  "home.report": "Someone is sleeping outside",
  "home.nearest": "Nearest shelters",
  "home.locating": "Finding shelters near you…",
  "home.noShelters": "No shelters found nearby. Call 112 if someone needs help now.",
  "home.needLocation": "Allow location to see shelters near you.",
  "home.useLocation": "Use my location",
  "home.caretaker": "Run a shelter? Update beds",
  "home.demoLocation": "Showing shelters near Sampleganj (demo).",

  "shelter.bedsFree.one": "1 bed free",
  "shelter.bedsFree.other": "{n} beds free",
  "shelter.full": "Full",
  "shelter.of": "of {n} beds",
  "shelter.updated": "Updated {ago}",
  "shelter.fresh": "Up to date",
  "shelter.stale": "Call to confirm",
  "shelter.old": "May be outdated",
  "shelter.call": "Call",
  "shelter.callLabel": "Call {name}",
  "shelter.directions": "Directions",
  "shelter.directionsLabel": "Directions to {name}",
  "shelter.verified": "Verified",
  "shelter.sample": "SAMPLE",
  "shelter.unverified": "Not yet verified",
  "shelter.away": "{d} away",

  "ago.now": "just now",
  "ago.min": "{n} min ago",
  "ago.hour": "{n} h ago",
  "ago.day": "{n} d ago",

  "report.title": "Report someone sleeping outside",
  "report.finding": "Finding your location…",
  "report.found": "Location found",
  "report.foundHint": "Only sent when you tap Send.",
  "report.noGps": "We can't get your location.",
  "report.retryGps": "Try GPS again",
  "report.pinDrop": "Tap the map where the person is.",
  "report.pickNear": "Which shelter is closest to the person?",
  "report.pickNearHint": "We will use that area. Add details in the note.",
  "report.noteLabel": "Short note (optional)",
  "report.notePlaceholder": "near the bus stand, 2 people",
  "report.send": "Send report",
  "report.sending": "Sending…",
  "report.privacy": "Only the location and your note are sent. No name. No photo.",
  "report.realOnly": "For real situations only. Please don't send test or false reports.",
  "report.rateLimit": "You have sent a few reports already. Please wait {n} min.",
  "report.error": "Could not send. Check your connection and try again.",
  "report.sent": "Report sent",
  "report.next":
    "Volunteers nearby can now see it, and one of them may go to check. Reports disappear after 6 hours.",
  "report.nearestShelter": "Nearest shelter, if the person needs a bed now",
  "report.danger": "If the person is unwell, does not respond, or is in danger, call 112 now.",
  "report.another": "Back to home",

  "vol.title": "Volunteer",
  "vol.signIn": "Sign in",
  "vol.name": "Your name",
  "vol.code": "Team code",
  "vol.enter": "Sign in",
  "vol.wrong": "That code is not right.",
  "vol.demoHint": "Demo team code: {code}",
  "vol.hello": "Hello, {name}",
  "vol.signOut": "Sign out",
  "vol.open": "Open reports near you",
  "vol.empty": "No open reports right now. Thank you for checking.",
  "vol.going": "I'm going",
  "vol.done": "Done",
  "vol.notFound": "Couldn't find",
  "vol.mine": "You are on this",
  "vol.minLeft": "{n} min left",
  "vol.reported": "Reported {ago}",
  "vol.noNote": "No note",
  "vol.taken": "Someone else just took this one.",
  "vol.refresh": "Refresh",
  "vol.safety": "Don't go alone at night. Call 112 if someone is unwell or does not respond.",
  "vol.thanks": "Thank you. Marked as done.",
  "vol.thanksNotFound": "Noted. Thank you for trying.",
  "vol.locate": "We need your location to sort reports by distance.",
  "vol.openMap": "Open in maps",

  "care.title": "Update beds",
  "care.shelter": "Your shelter",
  "care.pin": "Shelter PIN",
  "care.beds": "Beds free tonight",
  "care.more": "One more bed",
  "care.less": "One less bed",
  "care.update": "Update",
  "care.updating": "Updating…",
  "care.ok": "Updated. Thank you.",
  "care.wrongPin": "That PIN is not right.",
  "care.demoHint": "Demo PIN: {pin}",
  "care.setFull": "Set to Full",
  "care.needPin": "Enter the PIN first.",

  "map.title": "Map",
  "map.off": "Map off",
  "map.offNote": "No map is set up, so here is a list ordered by distance.",
  "map.legendShelter": "Shelter with beds",
  "map.legendFull": "Shelter full",
  "map.legendReport": "Report",
  "map.loadError": "The map could not load. Showing the list instead.",
  "map.alt": "Map of nearby shelters and reports",
  "map.reportsHidden": "Reports are shown to volunteers only.",

  "about.title": "About",
  "about.what":
    "Raen Basera helps people find a night shelter with free beds. Anyone can report someone sleeping outside, and volunteers can go and help.",
  "about.tipsTitle": "Safety tips for helpers",
  "about.tip1": "Don't go alone at night. Take a friend, or tell someone where you are.",
  "about.tip2": "If someone is unwell or does not respond, call 112 first.",
  "about.tip3": "Don't wake or move someone suddenly. Speak softly from a little distance.",
  "about.tip4": "Don't take photos of people sleeping. Ask before you help.",
  "about.tip5": "Offer, don't force. Everyone is allowed to say no.",
  "about.tip6": "Call the shelter to confirm a bed is free before you take someone there.",
  "about.limitsTitle": "Good to know",
  "about.limits":
    "Bed counts are entered by shelter caretakers and can be out of date. This app does not replace 112.",
  "about.privacyTitle": "Privacy",
  "about.privacy":
    "Reports have no name, no photo and no account. Locations are rounded to about 100 metres and removed after 6 hours.",
  "about.caretaker": "Shelter caretaker? Update beds",

  "common.loading": "Loading…",
  "common.retry": "Try again",
  "common.error": "Something went wrong. Please try again.",
  "common.close": "Close",
  "common.km": "km",
  "common.m": "m",
} as const;

export type Key = keyof typeof en;

const hi: Record<Key, string> = {
  "app.name": "रैन बसेरा",
  "app.tagline": "हर ठंडी रात के लिए एक बिस्तर",
  "lang.switch": "English",
  "lang.switchLabel": "अंग्रेज़ी में बदलें",
  "theme.light": "उजाला",
  "theme.dark": "अँधेरा",
  "theme.switchLabel": "उजाले और अँधेरे के बीच बदलें",

  "nav.home": "होम",
  "nav.map": "नक्शा",
  "nav.volunteer": "स्वयंसेवक",
  "nav.about": "जानकारी",
  "nav.label": "मुख्य मेनू",

  "demo.banner": "डेमो डेटा। संपलगंज एक काल्पनिक शहर है। यहाँ कुछ भी असली नहीं है।",
  "offline.banner": "इंटरनेट नहीं है। जो पहले खुला था, वही दिखेगा।",
  "emergency": "आपातकाल? 112 पर फ़ोन करें",
  "emergency.short": "112 पर फ़ोन करें",

  "home.report": "कोई बाहर सो रहा है",
  "home.nearest": "सबसे पास के रैन बसेरे",
  "home.locating": "आपके पास के रैन बसेरे ढूँढ रहे हैं…",
  "home.noShelters": "पास में कोई रैन बसेरा नहीं मिला। अभी मदद चाहिए तो 112 पर फ़ोन करें।",
  "home.needLocation": "पास के रैन बसेरे देखने के लिए लोकेशन की इजाज़त दें।",
  "home.useLocation": "मेरी लोकेशन इस्तेमाल करें",
  "home.caretaker": "रैन बसेरा चलाते हैं? बिस्तर अपडेट करें",
  "home.demoLocation": "संपलगंज (डेमो) के पास के रैन बसेरे दिखा रहे हैं।",

  "shelter.bedsFree.one": "1 बिस्तर खाली",
  "shelter.bedsFree.other": "{n} बिस्तर खाली",
  "shelter.full": "भरा हुआ",
  "shelter.of": "कुल {n} बिस्तर",
  "shelter.updated": "अपडेट: {ago}",
  "shelter.fresh": "ताज़ा जानकारी",
  "shelter.stale": "फ़ोन करके पक्का करें",
  "shelter.old": "पुरानी हो सकती है",
  "shelter.call": "फ़ोन करें",
  "shelter.callLabel": "{name} को फ़ोन करें",
  "shelter.directions": "रास्ता",
  "shelter.directionsLabel": "{name} का रास्ता",
  "shelter.verified": "जाँचा हुआ",
  "shelter.sample": "नमूना",
  "shelter.unverified": "अभी जाँचा नहीं गया",
  "shelter.away": "{d} दूर",

  "ago.now": "अभी",
  "ago.min": "{n} मिनट पहले",
  "ago.hour": "{n} घंटे पहले",
  "ago.day": "{n} दिन पहले",

  "report.title": "बाहर सोते व्यक्ति की सूचना दें",
  "report.finding": "आपकी जगह ढूँढ रहे हैं…",
  "report.found": "जगह मिल गई",
  "report.foundHint": "यह तभी जाएगी जब आप भेजें दबाएँगे।",
  "report.noGps": "आपकी जगह नहीं मिल पा रही।",
  "report.retryGps": "GPS दोबारा आज़माएँ",
  "report.pinDrop": "नक्शे पर वहाँ टैप करें जहाँ व्यक्ति है।",
  "report.pickNear": "व्यक्ति के सबसे पास कौन-सा रैन बसेरा है?",
  "report.pickNearHint": "हम वही इलाका मानेंगे। बाकी बात नीचे लिख दें।",
  "report.noteLabel": "छोटी जानकारी (ज़रूरी नहीं)",
  "report.notePlaceholder": "बस अड्डे के पास, 2 लोग",
  "report.send": "सूचना भेजें",
  "report.sending": "भेज रहे हैं…",
  "report.privacy": "सिर्फ़ जगह और आपकी लिखी बात जाती है। न नाम, न फ़ोटो।",
  "report.realOnly": "सिर्फ़ असली हालात के लिए। कृपया टेस्ट या झूठी सूचना न भेजें।",
  "report.rateLimit": "आप कुछ सूचनाएँ भेज चुके हैं। कृपया {n} मिनट रुकें।",
  "report.error": "भेज नहीं पाए। नेटवर्क देखकर दोबारा कोशिश करें।",
  "report.sent": "सूचना भेज दी गई",
  "report.next":
    "आस-पास के स्वयंसेवक इसे देख सकते हैं, और कोई जाकर देखेगा। सूचना 6 घंटे बाद हट जाती है।",
  "report.nearestShelter": "सबसे पास का रैन बसेरा, अगर व्यक्ति को अभी बिस्तर चाहिए",
  "report.danger":
    "अगर व्यक्ति बीमार है, जवाब नहीं दे रहा या खतरे में है, तो अभी 112 पर फ़ोन करें।",
  "report.another": "होम पर वापस",

  "vol.title": "स्वयंसेवक",
  "vol.signIn": "लॉग-इन",
  "vol.name": "आपका नाम",
  "vol.code": "टीम कोड",
  "vol.enter": "अंदर जाएँ",
  "vol.wrong": "यह कोड सही नहीं है।",
  "vol.demoHint": "डेमो टीम कोड: {code}",
  "vol.hello": "नमस्ते, {name}",
  "vol.signOut": "लॉग-आउट",
  "vol.open": "आपके पास की खुली सूचनाएँ",
  "vol.empty": "अभी कोई खुली सूचना नहीं है। देखने के लिए धन्यवाद।",
  "vol.going": "मैं जा रहा/रही हूँ",
  "vol.done": "हो गया",
  "vol.notFound": "कोई नहीं मिला",
  "vol.mine": "यह आपके पास है",
  "vol.minLeft": "{n} मिनट बाकी",
  "vol.reported": "सूचना: {ago}",
  "vol.noNote": "कोई जानकारी नहीं",
  "vol.taken": "इसे अभी किसी और ने ले लिया।",
  "vol.refresh": "ताज़ा करें",
  "vol.safety": "रात में अकेले न जाएँ। कोई बीमार है या जवाब नहीं दे रहा तो 112 पर फ़ोन करें।",
  "vol.thanks": "धन्यवाद। हो गया लिख दिया।",
  "vol.thanksNotFound": "लिख लिया। कोशिश करने के लिए धन्यवाद।",
  "vol.locate": "दूरी के हिसाब से सूचनाएँ दिखाने के लिए हमें आपकी लोकेशन चाहिए।",
  "vol.openMap": "नक्शे में खोलें",

  "care.title": "बिस्तर अपडेट करें",
  "care.shelter": "आपका रैन बसेरा",
  "care.pin": "रैन बसेरे का पिन",
  "care.beds": "आज रात खाली बिस्तर",
  "care.more": "एक बिस्तर बढ़ाएँ",
  "care.less": "एक बिस्तर घटाएँ",
  "care.update": "अपडेट करें",
  "care.updating": "अपडेट हो रहा है…",
  "care.ok": "अपडेट हो गया। धन्यवाद।",
  "care.wrongPin": "पिन सही नहीं है।",
  "care.demoHint": "डेमो पिन: {pin}",
  "care.setFull": "भरा हुआ कर दें",
  "care.needPin": "पहले पिन डालें।",

  "map.title": "नक्शा",
  "map.off": "नक्शा बंद है",
  "map.offNote": "नक्शा चालू नहीं है, इसलिए दूरी के हिसाब से सूची दिखा रहे हैं।",
  "map.legendShelter": "बिस्तर वाला रैन बसेरा",
  "map.legendFull": "भरा हुआ रैन बसेरा",
  "map.legendReport": "सूचना",
  "map.loadError": "नक्शा नहीं खुल पाया। इसलिए सूची दिखा रहे हैं।",
  "map.alt": "पास के रैन बसेरों और सूचनाओं का नक्शा",
  "map.reportsHidden": "सूचनाएँ सिर्फ़ स्वयंसेवकों को दिखती हैं।",

  "about.title": "जानकारी",
  "about.what":
    "रैन बसेरा से लोग खाली बिस्तर वाला रैन बसेरा ढूँढ सकते हैं। कोई भी बाहर सोते व्यक्ति की सूचना दे सकता है, और स्वयंसेवक जाकर मदद कर सकते हैं।",
  "about.tipsTitle": "मदद करने वालों के लिए सुरक्षा के सुझाव",
  "about.tip1": "रात में अकेले न जाएँ। किसी को साथ लें, या किसी को बता दें कि आप कहाँ हैं।",
  "about.tip2": "अगर कोई बीमार है या जवाब नहीं दे रहा, तो पहले 112 पर फ़ोन करें।",
  "about.tip3": "किसी को अचानक न जगाएँ, न हिलाएँ। थोड़ी दूर से धीरे बोलें।",
  "about.tip4": "सोते हुए लोगों की फ़ोटो न लें। मदद से पहले उनसे पूछ लें।",
  "about.tip5": "मदद की पेशकश करें, ज़बरदस्ती नहीं। हर किसी को मना करने का हक़ है।",
  "about.tip6": "किसी को ले जाने से पहले रैन बसेरे को फ़ोन करके बिस्तर पक्का कर लें।",
  "about.limitsTitle": "ध्यान रखें",
  "about.limits":
    "बिस्तर की गिनती रैन बसेरे के देखभाल करने वाले डालते हैं और वह पुरानी हो सकती है। यह ऐप 112 की जगह नहीं लेता।",
  "about.privacyTitle": "निजता",
  "about.privacy":
    "सूचना में न नाम होता है, न फ़ोटो, न खाता। जगह लगभग 100 मीटर तक गोल कर दी जाती है और 6 घंटे बाद हटा दी जाती है।",
  "about.caretaker": "रैन बसेरे के देखभालकर्ता? बिस्तर अपडेट करें",

  "common.loading": "खुल रहा है…",
  "common.retry": "दोबारा कोशिश करें",
  "common.error": "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।",
  "common.close": "बंद करें",
  "common.km": "कि.मी.",
  "common.m": "मी",
};

export const dictionaries: Record<Lang, Record<Key, string>> = { en, hi };

export type TFn = (key: Key, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = dictionaries[lang][key] ?? dictionaries.en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function formatAgo(t: TFn, minutes: number): string {
  if (minutes < 1) return t("ago.now");
  if (minutes < 60) return t("ago.min", { n: minutes });
  const h = Math.floor(minutes / 60);
  if (h < 24) return t("ago.hour", { n: h });
  return t("ago.day", { n: Math.floor(h / 24) });
}

export function bedsLabel(t: TFn, n: number): string {
  if (n <= 0) return t("shelter.full");
  return n === 1 ? t("shelter.bedsFree.one") : t("shelter.bedsFree.other", { n });
}

export const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: TFn }>({
  lang: "en",
  setLang: () => {},
  t: (k, v) => translate("en", k, v),
});

export const useI18n = () => useContext(LangContext);

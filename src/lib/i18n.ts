// Tiny hand-rolled i18n — no library, just a dictionary + hook. Good
// enough for a short UI-string list; swap to next-intl if/when we need
// pluralization, date formatting, or namespaces.
//
// Scope: UI strings only. The 900+ question / challenge pool stays in
// English for now — translation of that is a separate bulk job.

import { useEffect, useState } from "react";

export type Locale = "en" | "vi";

// Every UI string keyed by dot-path. Missing translations fall back to
// English.
const TRANSLATIONS: Record<string, Partial<Record<Locale, string>>> = {
  // Brand + taglines
  "brand.subtitle":     { en: "How well do you know each other?", vi: "Bạn hiểu nhau đến mức nào?" },

  // Home screen
  "home.yourName":      { en: "Your name...",            vi: "Tên của bạn..." },
  "home.joinRoom":      { en: "Join Room",               vi: "Tham gia phòng" },
  "home.createRoom":    { en: "Create Room",             vi: "Tạo phòng" },
  "home.orStartNew":    { en: "or start a new room",     vi: "hoặc tạo phòng mới" },
  "home.couple":        { en: "💕 Couple",               vi: "💕 Cặp đôi" },
  "home.friends":       { en: "🤝 Friends",              vi: "🤝 Bạn bè" },
  "home.classic":       { en: "🎀 Classic",              vi: "🎀 Cổ điển" },
  "home.versus":        { en: "⚔️ Vs Mode",              vi: "⚔️ Đối đầu" },
  "home.group":         { en: "👥 Friend Group",         vi: "👥 Nhóm bạn" },
  "home.classicDesc":   { en: "Two players, one bond.",  vi: "Hai người chơi, một mối liên kết." },
  "home.versusDesc":    { en: "Compete against another pair.", vi: "Thi đấu với cặp khác." },
  "home.groupDesc":     { en: "3–8 friends. Who would?", vi: "3–8 người bạn." },
  "home.signInCta":     { en: "Sign in to save your account", vi: "Đăng nhập để lưu tài khoản" },
  "home.howToPlay":     { en: "how to play",             vi: "cách chơi" },
  "home.signedInAs":    { en: "Signed in as",            vi: "Đang đăng nhập là" },
  "home.logOut":        { en: "log out",                 vi: "đăng xuất" },

  // Auth screen
  "auth.welcomeBack":   { en: "Welcome back!",           vi: "Chào mừng trở lại!" },
  "auth.makeAccount":   { en: "Make an account to save your progress", vi: "Tạo tài khoản để lưu tiến trình" },
  "auth.signIn":        { en: "Sign In",                 vi: "Đăng nhập" },
  "auth.signUp":        { en: "Sign Up",                 vi: "Đăng ký" },
  "auth.email":         { en: "Email",                   vi: "Email" },
  "auth.password":      { en: "Password",                vi: "Mật khẩu" },
  "auth.displayName":   { en: "Display name",            vi: "Tên hiển thị" },
  "auth.continueGoogle":{ en: "Continue with Google",    vi: "Tiếp tục với Google" },
  "auth.orWithEmail":   { en: "or with email",           vi: "hoặc bằng email" },
  "auth.continueGuest": { en: "Continue as guest",       vi: "Tiếp tục không đăng nhập" },
  "auth.keepAsGuest":   { en: "Keep playing as guest",   vi: "Tiếp tục chơi không đăng nhập" },
  "auth.signInBtn":     { en: "Sign in",                 vi: "Đăng nhập" },
  "auth.createAccount": { en: "Create account",          vi: "Tạo tài khoản" },
  "auth.needEmailPw":   { en: "Email and password required.", vi: "Cần email và mật khẩu." },
  "auth.needDisplay":   { en: "Pick a display name so your partner knows it's you.", vi: "Chọn tên hiển thị để người kia biết bạn." },
  "auth.confirmEmail":  { en: "Account made! Check your email to confirm, then sign in.", vi: "Tài khoản đã được tạo! Kiểm tra email để xác nhận, rồi đăng nhập." },

  // Lobby
  "lobby.hi":           { en: "Hi,",                     vi: "Xin chào," },
  "lobby.yourRooms":    { en: "YOUR ROOMS",              vi: "PHÒNG CỦA BẠN" },
  "lobby.loading":      { en: "Loading…",                vi: "Đang tải…" },
  "lobby.noRoomsTitle": { en: "No rooms yet!",           vi: "Chưa có phòng nào!" },
  "lobby.noRoomsBody":  { en: "Create your first game below — a room code will appear here after you start.", vi: "Tạo trò chơi đầu tiên bên dưới — mã phòng sẽ xuất hiện ở đây sau khi bạn bắt đầu." },
  "lobby.resume":       { en: "▶ resume",                vi: "▶ tiếp tục" },
  "lobby.waiting":      { en: "· waiting",               vi: "· đang chờ" },
  "lobby.deleteRoom":   { en: "Delete room",             vi: "Xóa phòng" },
  "lobby.deleteConfirm":{ en: "Delete room ",            vi: "Xóa phòng " },

  // Waiting + join
  "waiting.shareCouple":{ en: "Share this code with your partner!", vi: "Chia sẻ mã này với người yêu của bạn!" },
  "waiting.shareFriend":{ en: "Send this code to your friend!",     vi: "Gửi mã này cho bạn của bạn!" },
  "waiting.tapShare":   { en: "Tap the code to share · Waiting for them to join...", vi: "Chạm vào mã để chia sẻ · Đang chờ họ tham gia..." },
  "join.enterCode":     { en: "Enter the room code from your partner!", vi: "Nhập mã phòng của người chơi cùng bạn!" },
  "join.roomCode":      { en: "Room code...",            vi: "Mã phòng..." },
  "common.back":        { en: "Back",                    vi: "Quay lại" },
  "common.cancel":      { en: "Cancel",                  vi: "Hủy" },
  "common.close":       { en: "close",                   vi: "đóng" },

  // Customizing
  "custom.connecting":  { en: "Connecting Love...",      vi: "Đang kết nối..." },
  "custom.squadUp":     { en: "Squad Up...",             vi: "Tập hợp đội..." },
  "custom.mixMatch":    { en: "Mix & match — character, hair, shirt, pants, hat!", vi: "Phối đồ — nhân vật, tóc, áo, quần, mũ!" },
  "custom.ready":       { en: "I'm Ready! ♥",            vi: "Tôi đã sẵn sàng! ♥" },
  "custom.starting":    { en: "Starting...",             vi: "Đang bắt đầu..." },
  "custom.waitingFor":  { en: "Waiting for",             vi: "Đang chờ" },

  // Topic select
  "topics.pickTopics":  { en: "Pick your topics!",       vi: "Chọn chủ đề của bạn!" },
  "topics.hint":        { en: "Each topic has 100+ questions · you'll get 10 Qs + 5 surprise challenges", vi: "Mỗi chủ đề có hơn 100 câu · bạn sẽ nhận 10 câu + 5 thử thách bất ngờ" },
  "topics.pickAtLeast": { en: "Pick at least one topic!", vi: "Chọn ít nhất một chủ đề!" },

  // Settings tabs
  "settings.title":     { en: "Settings",                vi: "Cài đặt" },
  "settings.history":   { en: "history",                 vi: "lịch sử" },
  "settings.sound":     { en: "sound",                   vi: "âm thanh" },
  "settings.achievements":{ en: "achievements",          vi: "thành tựu" },
  "settings.language":  { en: "Language",                vi: "Ngôn ngữ" },
  "settings.sfxToggle": { en: "🔊 Game sound effects",   vi: "🔊 Hiệu ứng âm thanh" },
  "settings.on":        { en: "On",                      vi: "Bật" },
  "settings.off":       { en: "Off",                     vi: "Tắt" },

  // Finish screen
  "finish.seeAnswers":  { en: "📜 See answers",          vi: "📜 Xem câu trả lời" },
  "finish.playAgain":   { en: "Play Again!",             vi: "Chơi lại!" },
  "finish.leaveRoom":   { en: "Leave Room",              vi: "Rời phòng" },
  "finish.saveTitle":   { en: "💾 Save this moment!",    vi: "💾 Lưu khoảnh khắc này!" },
  "finish.saveBody":    { en: "Sign up to keep your hearts, stars, achievements, and the room you decorated. Your game history stays with your account across every device.", vi: "Đăng ký để giữ tim, sao, thành tựu và căn phòng bạn trang trí. Lịch sử trò chơi của bạn sẽ được lưu trên tất cả thiết bị." },
  "finish.createFree":  { en: "Create a free account",   vi: "Tạo tài khoản miễn phí" },

  // Error / generic
  "err.roomNotFound":   { en: "Room not found!",         vi: "Không tìm thấy phòng!" },
  "err.roomFull":       { en: "Room is already full!",   vi: "Phòng đã đầy!" },
  "err.enterName":      { en: "Enter your name!",        vi: "Nhập tên của bạn!" },

  // Store tabs
  "store.title":        { en: "🏪 Store",                vi: "🏪 Cửa hàng" },
  "store.tab.furniture":{ en: "🪑 Furniture",            vi: "🪑 Nội thất" },
  "store.tab.fashion":  { en: "👗 Fashion",              vi: "👗 Thời trang" },
  "store.tab.room":     { en: "🛏 My Room",              vi: "🛏 Phòng của tôi" },
  "store.tab.themes":   { en: "🎨 Themes",               vi: "🎨 Chủ đề" },

  // Language switcher labels
  "lang.en":            { en: "English",                 vi: "English" },
  "lang.vi":            { en: "Tiếng Việt",              vi: "Tiếng Việt" },
  "lang.note":          { en: "Questions remain in English for now.", vi: "Các câu hỏi hiện vẫn giữ tiếng Anh." },
};

const STORAGE_KEY = "soulbond-locale";
let currentLocale: Locale = "en";
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
  if (stored === "vi" || stored === "en") currentLocale = stored;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(locale: Locale) {
  currentLocale = locale;
  if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, locale);
  listeners.forEach((fn) => fn());
}

export function t(key: string, locale?: Locale): string {
  const l = locale ?? currentLocale;
  const entry = TRANSLATIONS[key];
  if (!entry) return key;
  return entry[l] ?? entry.en ?? key;
}

// React hook: re-renders the component when locale changes.
export function useLocale() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((x) => x + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { locale: currentLocale, setLocale, t };
}

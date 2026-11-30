"use strict";

// HIDDENDINOX PARTNERS — проверка регистрации и первого депозита по Trader ID.
// Читает ту же Firebase-базу и ту же схему, что academy/postback.js.

const { Telegraf, Markup } = require("telegraf");
const admin = require("firebase-admin");
const { initFirebase } = require("./academy/firebase-init");

const token = (process.env.PARTNER_BOT_TOKEN || "").trim();
if (!token) throw new Error("PARTNER_BOT_TOKEN is not set");

const { db, reason } = initFirebase({ admin, testMode: false });
if (!db) throw new Error("Firebase init failed: " + (reason || "unknown"));

const bot = new Telegraf(token);
const states = new Map();
const menu = Markup.keyboard([
  ["📋 Проверить регистрацию"],
  ["💰 Проверить первый депозит"]
]).resize();

bot.start(async (ctx) => {
  states.delete(ctx.from.id);
  await ctx.reply(
    "🤝 HIDDENDINOX PARTNERS\n\nВыберите, что хотите проверить по Trader ID клиента:",
    menu
  );
});

bot.hears("📋 Проверить регистрацию", async (ctx) => {
  states.set(ctx.from.id, "registration");
  await ctx.reply("Введите Trader ID клиента (только ID):", Markup.keyboard([["Отмена"]]).resize());
});

bot.hears("💰 Проверить первый депозит", async (ctx) => {
  states.set(ctx.from.id, "ftd");
  await ctx.reply("Введите Trader ID клиента (только ID):", Markup.keyboard([["Отмена"]]).resize());
});

bot.hears("Отмена", async (ctx) => {
  states.delete(ctx.from.id);
  await ctx.reply("Проверка отменена.", menu);
});

bot.on("text", async (ctx) => {
  const mode = states.get(ctx.from.id);
  if (!mode || ctx.message.text.startsWith("/")) return;

  const traderId = ctx.message.text.trim();
  // В проекте Trader ID допускает буквы, цифры, _ и - (до 64 символов).
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(traderId)) {
    return ctx.reply("❌ Некорректный Trader ID. Проверьте ID и отправьте ещё раз.");
  }

  states.delete(ctx.from.id);
  await ctx.reply("⏳ Проверяю данные Pocket Option...");

  try {
    const snap = await db.collection("referrals").doc(traderId).get();
    const academy = snap.exists ? (snap.data().academy || {}) : {};

    if (mode === "registration") {
      if (academy.registration && academy.registration.verified === true) {
        return ctx.reply(
          `✅ РЕГИСТРАЦИЯ ПОДТВЕРЖДЕНА\n\nTrader ID: ${traderId}\n\nПостбек регистрации получен. Клиент может перейти к пополнению счёта.`,
          menu
        );
      }
      return ctx.reply(
        `❌ РЕГИСТРАЦИЯ НЕ НАЙДЕНА\n\nTrader ID: ${traderId}\n\nПодтверждённый постбек регистрации пока не поступил.`,
        menu
      );
    }

    const ftd = academy.first_deposit;
    if (ftd && ftd.verified === true) {
      const amount = Number.isSafeInteger(ftd.amount_cents)
        ? `${(ftd.amount_cents / 100).toFixed(2)} ${ftd.currency || ""}`.trim()
        : "Сумма не указана";
      return ctx.reply(
        `✅ ПЕРВЫЙ ДЕПОЗИТ ПОДТВЕРЖДЁН\n\nTrader ID: ${traderId}\nСумма FTD: ${amount}\n\nПодтверждение получено через постбек Pocket Option.`,
        menu
      );
    }

    return ctx.reply(
      `❌ ПЕРВЫЙ ДЕПОЗИТ НЕ НАЙДЕН\n\nTrader ID: ${traderId}\n\nПодтверждённый FTD пока не поступил.`,
      menu
    );
  } catch (err) {
    console.error("PARTNER BOT CHECK ERROR:", err && (err.code || err.message));
    return ctx.reply("⚠️ Не удалось проверить данные. Попробуйте позже.", menu);
  }
});

bot.catch((err) => console.error("PARTNER BOT ERROR:", err && (err.code || err.message)));

bot.launch({ dropPendingUpdates: true })
  .then(() => console.log("🚀 HIDDENDINOX PARTNERS bot started"))
  .catch((err) => {
    console.error("BOT START ERROR:", err && (err.code || err.message));
    process.exit(1);
  });

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));

export const SCENE = {
  width: 1112,
  height: 336,
  groundY: 280,
} as const;

export const SESSION_MS = 120_000;

export const HERO = {
  x: 145,
  top: 149,
  width: 107,
  height: 129,
  hitboxInsetX: 32,
  hitboxInsetTop: 20,
} as const;

export const PHYSICS = {
  gravity: 2400,
  jumpVelocity: 820,
  speed: 300,
  maxFrameMs: 32,
  stumbleMs: 700,
  stumbleSpeedFactor: 0.45,
} as const;

export const PARALLAX = {
  skyline: 0.28,
  skylineWidth: 1052,
  skylineTop: 57,
  skylineLeft: 31,
  groundWidth: 1112,
  groundTop: 275,
} as const;

export const SPRITES = {
  crate: { width: 31, height: 43 },
  cone: { width: 30, height: 42 },
  barrier: { width: 64, height: 30 },
  stack: { width: 36, height: 64 },
  gem: { width: 20, height: 20 },
  flag: { width: 74, height: 96 },
} as const;

export const SPAWN = {
  minGap: 480,
  maxGap: 780,
  flagEvery: 3,
  obstacles: ["crate", "cone", "barrier", "stack"] as const,
  gemLift: [64, 110, 150],
  startOffset: 700,
} as const;

export interface IMilestone {
  year: string;
  lines: readonly [string, string];
  label: string;
}

export const MILESTONES: readonly IMilestone[] = [
  { year: "Дек. 1990", lines: ["Основан", "Альфа-Банк"], label: "основан банк" },
  { year: "1991", lines: ["Получена", "первая лицензия"], label: "первая лицензия" },
  { year: "1992", lines: ["Первое отделение,", "валютные лицензии"], label: "первое отделение" },
  {
    year: "1993",
    lines: ["Генеральная лицензия,", "дилер ЦБ по ГКО и ОФЗ"],
    label: "генеральная лицензия",
  },
  { year: "1994", lines: ["Банк в SWIFT и", "MasterCard/Europay"], label: "SWIFT и MasterCard" },
  { year: "1996", lines: ["Полноправный", "участник Visa"], label: "участник Visa" },
  {
    year: "1997",
    lines: ["Лицензии брокера,", "дилера и депозитария"],
    label: "брокерские лицензии",
  },
  { year: "1998", lines: ["Банк объединяется", "с «Альфа-Капиталом»"], label: "Альфа-Капитал" },
  {
    year: "2000",
    lines: ["Виртуальные карты", "для оплаты в интернете"],
    label: "виртуальные карты",
  },
  { year: "2002", lines: ["Запущен колл-центр", "для держателей карт"], label: "колл-центр" },
  {
    year: "2008",
    lines: ["Первое в России", "размещение бирж. облигаций"],
    label: "биржевые облигации",
  },
  {
    year: "2010",
    lines: ["Первое банковское", "приложение для Android"],
    label: "приложение Android",
  },
  {
    year: "2013",
    lines: ["«Альфа-Лаборатория»:", "Альфа-Клик и Альфа-Мобайл"],
    label: "Альфа-Лаборатория",
  },
  { year: "2014", lines: ["Балтийский банк", "входит в Альфа-Банк"], label: "Балтийский банк" },
  { year: "Сент. 2019", lines: ["Первым в России", "запущен сервис BaaS"], label: "сервис BaaS" },
  { year: "Июль 2020", lines: ["Открыт первый", "phygital-офис"], label: "phygital-офис" },
  {
    year: "Нояб. 2021",
    lines: ["ИИ помогает в решениях", "по кредитам"],
    label: "ИИ в кредитовании",
  },
  { year: "Февр. 2023", lines: ["Инфраструктура для", "выпуска ЦФА"], label: "выпуск ЦФА" },
  { year: "Дек. 2023", lines: ["Запущен сервис", "«Альфа-Маркет»"], label: "Альфа-Маркет" },
  { year: "Апр. 2025", lines: ["Виртуальный оператор", "«Альфа-Мобайл»"], label: "оператор связи" },
  { year: "Июнь 2025", lines: ["Онлайн-сервис", "«Гарантия сделки»"], label: "Гарантия сделки" },
  { year: "2026", lines: ["Умный кредитный", "кабинет для бизнеса"], label: "кабинет для бизнеса" },
];

export const GAME_COPY = {
  title: "Путешествие по Альфе",
  pill: "ИГРА",
  pause: "Пауза",
  resume: "Продолжить",
  paused: "На паузе",
  hide: "Скрыть игру",
  hint: "Пробел / ↑ — прыжок",
  sound: "Звук выключен",
  jump: "Прыжок",
  overlayPaused: "Игра на паузе",
  overlayFinished: "Сессия завершена",
  again: "Сыграть ещё",
  reducedMotion:
    "Анимация отключена в настройках системы. Нажмите «Продолжить», чтобы запустить игру.",
} as const;

export const STORAGE_PREFIX = "alfa-journey:";

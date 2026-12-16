export type Locale = "ru" | "uk" | "en";
export type Dictionary = (typeof dictionaries)[Locale];

export const locales: { value: Locale; label: string }[] = [
  { value: "ru", label: "RU" },
  { value: "uk", label: "UA" },
  { value: "en", label: "EN" },
];

export const dictionaries = {
  ru: {
    menu: "Меню", services: "Услуги", portfolio: "Портфолио", about: "О нас",
    process: "Этапы работы", reviews: "Отзывы", contacts: "Контакты", signIn: "Войти",
    discussProject: "Обсудить проект", discussTask: "Обсудить задачу", ourServices: "Наши услуги",
    featuredProjects: "Избранные проекты", allProjects: "Все проекты",
    emptyProjects: "Здесь появятся опубликованные проекты. Расскажите о вашей задаче, чтобы обсудить подход и сроки.",
    defaultBenefits: "Прямой контакт с командой проекта\nСогласование стоимости до начала разработки\nДоступ к коду и материалам после запуска",
    status: "Открыты для новых проектов",
    intro: "Проектируем интерфейсы, разрабатываем сайты и автоматизируем процессы для вашего бизнеса.",
    fallbackAbout: "Apex Digital — команда дизайнеров и разработчиков. Работаем напрямую с вами от первой схемы до запуска.",
    defaultSteps: "Обсуждаем задачу и согласуем смету\nРисуем прототип и утверждаем дизайн\nПишем код и подключаем сервисы\nТестируем и запускаем продукт",
    aboutCompany: "О компании", benefits: "Что вы получаете", stages: "Этапы работы",
    reviewsTitle: "Отзывы клиентов", discussTitle: "Обсудим проект?", toTop: "Наверх",
    heroTitle: "Создаём сайты и цифровые продукты", heroLine1: "Создаём сайты", heroLine2: "цифровые", heroLine3: "продукты",
    name: "Имя", email: "Email", company: "Компания", budget: "Бюджет и валюта",
    description: "Описание проекта", sendRequest: "Отправить заявку", all: "Все", openProject: "Открыть проект",
    connectionError: "Проверьте подключение и повторите отправку",
    requestSuccess: "Спасибо! Заявка принята. Ответим по электронной почте.",
  },
  uk: {
    menu: "Меню", services: "Послуги", portfolio: "Портфоліо", about: "Про нас",
    process: "Етапи роботи", reviews: "Відгуки", contacts: "Контакти", signIn: "Увійти",
    discussProject: "Обговорити проєкт", discussTask: "Обговорити завдання", ourServices: "Наші послуги",
    featuredProjects: "Вибрані проєкти", allProjects: "Усі проєкти",
    emptyProjects: "Тут з’являться опубліковані проєкти. Розкажіть про ваше завдання, щоб обговорити підхід і строки.",
    defaultBenefits: "Прямий контакт з командою проєкту\nПогодження вартості до початку розробки\nДоступ до коду й матеріалів після запуску",
    status: "Відкриті для нових проєктів",
    intro: "Проєктуємо інтерфейси, розробляємо сайти й автоматизуємо процеси для вашого бізнесу.",
    fallbackAbout: "Apex Digital — команда дизайнерів і розробників. Працюємо безпосередньо з вами від першої схеми до запуску.",
    defaultSteps: "Обговорюємо завдання й погоджуємо кошторис\nМалюємо прототип і затверджуємо дизайн\nПишемо код і підключаємо сервіси\nТестуємо та запускаємо продукт",
    aboutCompany: "Про компанію", benefits: "Що ви отримуєте", stages: "Етапи роботи",
    reviewsTitle: "Відгуки клієнтів", discussTitle: "Обговоримо проєкт?", toTop: "Нагору",
    heroTitle: "Створюємо сайти та цифрові продукти", heroLine1: "Створюємо сайти", heroLine2: "цифрові", heroLine3: "продукти",
    name: "Ім’я", email: "Email", company: "Компанія", budget: "Бюджет і валюта",
    description: "Опис проєкту", sendRequest: "Надіслати заявку", all: "Усі", openProject: "Відкрити проєкт",
    connectionError: "Перевірте з’єднання та повторіть надсилання",
    requestSuccess: "Дякуємо! Заявку прийнято. Ми відповімо електронною поштою.",
  },
  en: {
    menu: "Menu", services: "Services", portfolio: "Portfolio", about: "About",
    process: "Process", reviews: "Reviews", contacts: "Contact", signIn: "Sign in",
    discussProject: "Discuss project", discussTask: "Discuss task", ourServices: "Our services",
    featuredProjects: "Featured projects", allProjects: "All projects",
    emptyProjects: "Published projects will appear here. Tell us about your task to discuss the approach and timeline.",
    defaultBenefits: "Direct contact with the project team\nCost approval before development begins\nAccess to code and materials after launch",
    status: "Open for new projects",
    intro: "We design interfaces, build websites, and automate business processes.",
    fallbackAbout: "Apex Digital is a team of designers and developers. We work directly with you from the first wireframe to launch.",
    defaultSteps: "Discuss the task and agree on an estimate\nCreate a prototype and approve the design\nWrite code and connect services\nTest and launch the product",
    aboutCompany: "About the company", benefits: "What you get", stages: "How we work",
    reviewsTitle: "Client reviews", discussTitle: "Let’s discuss your project?", toTop: "To top",
    heroTitle: "We build websites and digital products", heroLine1: "We build", heroLine2: "digital", heroLine3: "products",
    name: "Name", email: "Email", company: "Company", budget: "Budget and currency",
    description: "Project description", sendRequest: "Send request", all: "All", openProject: "Open project",
    connectionError: "Check your connection and try again",
    requestSuccess: "Thank you! Your request has been received. We’ll reply by email.",
  },
} as const;

export function isLocale(value: unknown): value is Locale {
  return value === "ru" || value === "uk" || value === "en";
}

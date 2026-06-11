export interface SamplePair {
  id: string;
  title: string;
  description: string;
  baseline: string;
  current: string;
  precomputedBugs: Array<{
    id: string;
    description: string;
    fix: string;
    severity: "low" | "medium" | "high" | "critical";
    box: [number, number, number, number];
  }>;
  precomputedSummary: string;
  precomputedRecommendations: string[];
}

export const SAMPLES: SamplePair[] = [
  {
    id: "auth-form",
    title: "⚡ Форма авторизации (Сдвиг и Стиль)",
    description: "Нарушение сетки отступов, неверный радиус скруглений, некорректная цветовая гамма брендинга и наложение элементов.",
    baseline: "", // Will be drawn on request
    current: "",  // Will be drawn on request
    precomputedSummary: "Верстка формы авторизации имеет критические визуальные регрессии. Сходство с эталоном оценивается в 78%. Присутствуют грубые сдвиги сетки (координаты контейнера), наложения полей ввода на кнопку и опечатки в названии бренда.",
    precomputedRecommendations: [
      "Приведите шрифты к семейству Inter, указанному в базовом UI-kit.",
      "Используйте единый Tailwind класс скругления углов rounded-xl (12px) для всех инпутов.",
      "Рекомендуется настроить автоматическое ESLint-правило для контроля регистра строк брендинга."
    ],
    precomputedBugs: [
      {
        id: "bug_1",
        description: "Текст логотипа 'atomflow tech' написан строчными буквами, смещен влево на 15px и потерял градиентный цвет.",
        fix: "Замените класс text-gray-500 на bg-gradient-to-r from-indigo-400 to-purple-400, добавьте font-medium tracking-wider и верните верхний регистр.",
        severity: "high",
        box: [120, 220, 160, 520]
      },
      {
        id: "bug_2",
        description: "Кнопка 'submit' имеет жесткие углы (rounded-none), окрашена в дефолтный синий цвет вместо индиго и смещена из сетки.",
        fix: "Примените стили: bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg, верните текс 'Продолжить' вместо 'submit'.",
        severity: "critical",
        box: [350, 230, 420, 540]
      },
      {
        id: "bug_3",
        description: "Поле ввода пароля вертикально накладывается на тело CTA-кнопки из-за отсутствия нижнего margin.",
        fix: "Добавьте элементу инпута пароля класс mb-5 (margin-bottom: 20px) или вставьте разделительный gap-4 в flex-контейнер.",
        severity: "high",
        box: [280, 240, 345, 530]
      },
      {
        id: "bug_4",
        description: "Ссылка 'Забыли пароль?' смещена вниз и выходит за границы основной карточки.",
        fix: "Уберите фиксированную высоту карточки h-[400px], заменив на h-auto py-8 для саморегулирования высоты flex-карточки.",
        severity: "medium",
        box: [450, 250, 490, 540]
      }
    ]
  },
  {
    id: "dashboard-bento",
    title: "📊 Bento Grid метрики (Переполнение и Цвета)",
    description: "Текст выходит за границы ячеек, зеленые бейджи успеха ложно окрашены в желтый, нарушено выравнивание мини-графиков.",
    baseline: "",
    current: "",
    precomputedSummary: "Верстка аналитической панели имеет средние визуальные отклонения. Сходство в 88%. Проблема переполнения контейнера в блоке 'Server Health' ломает структуру сетки, а неверный цвет статуса искажает восприятие критичности данных.",
    precomputedRecommendations: [
      "Всегда используйте min-w-0 для flex-элементов внутри сетки, чтобы предотвратить распирание текста.",
      "Реализуйте обрезку длинных строк через truncate с обязательным добавлением title='...' для сохранения доступности UX.",
      "Согласуйте дизайн-токены цветов со статусной библиотекой Tailwind CSS."
    ],
    precomputedBugs: [
      {
        id: "bento_1",
        description: "Заголовок 'Отказоустойчивость' в блоке Server Health переполнен, переносится в 2 строки и ломает вертикальный ритм.",
        fix: "Задайте container flex-wrap: nowrap и ограничьте размер шрифта до text-sm (14px). Пропишите max-width: 150px.",
        severity: "high",
        box: [160, 500, 210, 750]
      },
      {
        id: "bento_2",
        description: "Бейдж Server Status окрашен в предупреждающий грязно-желтый цвет (#EAB308), хотя значение 99.98% является идеальным (зеленым).",
        fix: "Поменяйте класс bg-yellow-500/10 text-yellow-500 на bg-emerald-500/10 text-emerald-400 в соответствии со спецификацией.",
        severity: "medium",
        box: [230, 550, 280, 720]
      },
      {
        id: "bento_3",
        description: "Мини-график Monthly Growth (Средняя карточка) сместился на 18px вправо и перекрывает правый край рамки блока.",
        fix: "Проверьте правый padding карточки (установите p-5 или left-0 right-0 для графика с позицией absolute).",
        severity: "high",
        box: [320, 260, 480, 480]
      }
    ]
  }
];

// Helper to draw the authentic canvas and return data URLs
export function drawSamplePair(sampleId: string): { baseline: string; current: string } {
  const canvasB = document.createElement("canvas");
  const canvasC = document.createElement("canvas");
  
  // Set consistent size
  canvasB.width = 800;
  canvasB.height = 550;
  canvasC.width = 800;
  canvasC.height = 550;
  
  const ctxB = canvasB.getContext("2d")!;
  const ctxC = canvasC.getContext("2d")!;

  if (sampleId === "auth-form") {
    // === DRAW BASELINE AUTH FORM (PIXEL PERFECT) ===
    // 1. Dark background slate-950
    ctxB.fillStyle = "#090d16";
    ctxB.fillRect(0, 0, 800, 550);

    // Decorative gradient circles
    ctxB.beginPath();
    ctxB.arc(150, 150, 100, 0, Math.PI * 2);
    ctxB.fillStyle = "rgba(79, 70, 229, 0.08)";
    ctxB.fill();

    ctxB.beginPath();
    ctxB.arc(650, 400, 120, 0, Math.PI * 2);
    ctxB.fillStyle = "rgba(168, 85, 247, 0.06)";
    ctxB.fill();

    // 2. Card Background
    ctxB.fillStyle = "#151f32";
    ctxB.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctxB.lineWidth = 1;
    roundRect(ctxB, 250, 100, 300, 380, 16);
    ctxB.fill();
    ctxB.stroke();

    // Brand Name: AtomFlow Tech (Centered, Purple Glow)
    ctxB.fillStyle = "#a5b4fc";
    ctxB.font = "bold 18px Inter, system-ui, sans-serif";
    ctxB.textAlign = "center";
    ctxB.fillText("✦ AtomFlow Tech", 400, 150);

    // Header "Войти в систему"
    ctxB.fillStyle = "#ffffff";
    ctxB.font = "600 20px Inter, system-ui, sans-serif";
    ctxB.fillText("Войти в систему", 400, 195);

    // Email Input Box
    ctxB.fillStyle = "#0f172a";
    roundRect(ctxB, 270, 230, 260, 42, 8);
    ctxB.fill();
    ctxB.strokeStyle = "rgba(129, 140, 248, 0.4)"; // indigo border
    ctxB.stroke();

    ctxB.fillStyle = "#94a3b8";
    ctxB.font = "14px Inter, system-ui, sans-serif";
    ctxB.textAlign = "left";
    ctxB.fillText("example@company.com", 285, 256);

    // Password Input Box
    ctxB.fillStyle = "#0f172a";
    roundRect(ctxB, 270, 292, 260, 42, 8);
    ctxB.fill();
    ctxB.strokeStyle = "rgba(255, 255, 255, 0.1)"; 
    ctxB.stroke();

    ctxB.fillStyle = "#64748b";
    ctxB.fillText("••••••••••••••••", 285, 318);

    // CTA Button: Продолжить
    ctxB.fillStyle = "#4f46e5"; // Indigo-600
    roundRect(ctxB, 270, 360, 260, 44, 8);
    ctxB.fill();

    ctxB.fillStyle = "#ffffff";
    ctxB.font = "500 14px Inter, system-ui, sans-serif";
    ctxB.textAlign = "center";
    ctxB.fillText("Продолжить", 400, 387);

    // Footer link
    ctxB.fillStyle = "#cbd5e1";
    ctxB.font = "12px Inter, system-ui, sans-serif";
    ctxB.fillText("Забыли пароль?", 400, 435);



    // === DRAW CURRENT AUTH FORM (WITH REGRESSIONS) ===
    // 1. Dark background slate-950
    ctxC.fillStyle = "#090d16";
    ctxC.fillRect(0, 0, 800, 550);

    // Decorative gradient circles
    ctxC.beginPath();
    ctxC.arc(150, 150, 100, 0, Math.PI * 2);
    ctxC.fillStyle = "rgba(79, 70, 229, 0.08)";
    ctxC.fill();

    ctxC.beginPath();
    ctxC.arc(650, 400, 120, 0, Math.PI * 2);
    ctxC.fillStyle = "rgba(168, 85, 247, 0.06)";
    ctxC.fill();

    // 2. Card Background - SHIFTED to left slightly - and fixed height caused elements to pop
    ctxC.fillStyle = "#151f32";
    ctxC.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctxC.lineWidth = 1;
    roundRect(ctxC, 240, 100, 300, 380, 16); 
    ctxC.fill();
    ctxC.stroke();

    // Brand Name REGRESSION: "atomflow tech" lowercase, standard gray font, shifted left!
    ctxC.fillStyle = "#64748b"; // Generic gray instead of glow indigo
    ctxC.font = "18px Georgia, serif"; // Wrong serif font!
    ctxC.textAlign = "left";
    ctxC.fillText("atomflow tech", 260, 150); // Shifted & uncapitalized!

    // Header "Войти в систему"
    ctxC.fillStyle = "#ffffff";
    ctxC.font = "600 20px Inter, system-ui, sans-serif";
    ctxC.textAlign = "center";
    ctxC.fillText("Войти в систему", 390, 195); // Slightly out of alignment due to card shift

    // Email Input Box - perfect width but card shifted
    ctxC.fillStyle = "#0f172a";
    roundRect(ctxC, 260, 230, 260, 42, 8);
    ctxC.fill();
    ctxC.strokeStyle = "rgba(255, 255, 255, 0.1)"; 
    ctxC.stroke();

    ctxC.fillStyle = "#94a3b8";
    ctxC.font = "14px Inter, system-ui, sans-serif";
    ctxC.textAlign = "left";
    ctxC.fillText("example@company.com", 275, 256);

    // Password Input Box REGRESSION: vertical collision with button, overlaps!
    ctxC.fillStyle = "#0f172a";
    roundRect(ctxC, 260, 290, 260, 42, 8); // Shifted
    ctxC.fill();
    ctxC.strokeStyle = "#ef4444"; // Error red border instead of neutral secondary
    ctxC.stroke();

    ctxC.fillStyle = "#64748b";
    ctxC.fillText("••••••••••••••••", 275, 316);

    // CTA Button REGRESSION: "submit" blue-500, rounded-none (no radius), overlapping background
    ctxC.fillStyle = "#3b82f6"; // Light blue instead of indigo
    roundRect(ctxC, 250, 350, 280, 44, 0); // WIDTH is larger (280) and rounded is 0! Shifted
    ctxC.fill();

    ctxC.fillStyle = "#ffffff";
    ctxC.font = "14px Inter, system-ui, sans-serif";
    ctxC.textAlign = "center";
    ctxC.fillText("submit", 390, 376); // Lowercase submit

    // Footer link REGRESSION: shoved out of card bounds or misaligned
    ctxC.fillStyle = "#94a3b8";
    ctxC.font = "12px Inter, system-ui, sans-serif";
    ctxC.fillText("Забыли пароль?", 390, 470); // Out of container spacing
  } else {
    // === DRAW BENTO GRID METRICS (BASELINE - PIXEL PERFECT) ===
    ctxB.fillStyle = "#0b1329";
    ctxB.fillRect(0, 0, 800, 550);

    ctxB.fillStyle = "#ffffff";
    ctxB.font = "600 22px Inter, system-ui, sans-serif";
    ctxB.textAlign = "left";
    ctxB.fillText("Аналитическая Панель", 40, 55);

    // 3 Cards: Active Users, Monthly Growth, Server Health
    // Card 1
    ctxB.fillStyle = "#111b35";
    ctxB.strokeStyle = "rgba(255,255,255,0.06)";
    roundRect(ctxB, 40, 100, 220, 360, 12);
    ctxB.fill();
    ctxB.stroke();

    ctxB.fillStyle = "#94a3b8";
    ctxB.font = "14px Inter, system-ui, sans-serif";
    ctxB.fillText("Активные Пользователи", 60, 140);

    ctxB.fillStyle = "#38bdf8";
    ctxB.font = "bold 32px Inter, system-ui, sans-serif";
    ctxB.fillText("14,204", 60, 190);

    // Card 2
    ctxB.fillStyle = "#111b35";
    roundRect(ctxB, 280, 100, 220, 360, 12);
    ctxB.fill();
    ctxB.stroke();

    ctxB.fillStyle = "#94a3b8";
    ctxB.font = "14px Inter, system-ui, sans-serif";
    ctxB.fillText("Месячный Прирост", 300, 140);

    ctxB.fillStyle = "#34d399";
    ctxB.font = "bold 32px Inter, system-ui, sans-serif";
    ctxB.fillText("+24.8%", 300, 190);

    // Simple Green mini area chart under baseline Card 2
    ctxB.strokeStyle = "rgba(52, 211, 153, 0.4)";
    ctxB.lineWidth = 3;
    ctxB.beginPath();
    ctxB.moveTo(300, 300);
    ctxB.quadraticCurveTo(350, 250, 400, 320);
    ctxB.lineTo(470, 260);
    ctxB.stroke();

    // Card 3
    ctxB.fillStyle = "#111b35";
    roundRect(ctxB, 520, 100, 240, 360, 12);
    ctxB.fill();
    ctxB.stroke();

    ctxB.fillStyle = "#94a3b8";
    ctxB.fillText("Отказоустойчивость", 540, 140);

    ctxB.fillStyle = "#10b981"; // Status Green emerald
    ctxB.font = "bold 32px Inter, system-ui, sans-serif";
    ctxB.fillText("99.98%", 540, 190);

    // Success Status Badge
    ctxB.fillStyle = "rgba(16, 185, 129, 0.15)";
    roundRect(ctxB, 540, 220, 120, 28, 6);
    ctxB.fill();
    ctxB.fillStyle = "#34d399";
    ctxB.font = "500 12px Inter, system-ui, sans-serif";
    ctxB.fillText("● Идеально", 560, 238);



    // === DRAW CURRENT BENTO GRID METRICS (WITH REGRESSIONS) ===
    ctxC.fillStyle = "#0b1329";
    ctxC.fillRect(0, 0, 800, 550);

    ctxC.fillStyle = "#ffffff";
    ctxC.font = "600 22px Inter, system-ui, sans-serif";
    ctxC.textAlign = "left";
    ctxC.fillText("Аналитическая Панель", 40, 55);

    // Card 1 (Good status)
    ctxC.fillStyle = "#111b35";
    ctxC.strokeStyle = "rgba(255,255,255,0.06)";
    roundRect(ctxC, 40, 100, 220, 360, 12);
    ctxC.fill();
    ctxC.stroke();

    ctxC.fillStyle = "#94a3b8";
    ctxC.font = "14px Inter, system-ui, sans-serif";
    ctxC.fillText("Активные Пользователи", 60, 140);

    ctxC.fillStyle = "#38bdf8";
    ctxC.font = "bold 32px Inter, system-ui, sans-serif";
    ctxC.fillText("14,204", 60, 190);

    // Card 2 (With graphics regression shifted)
    ctxC.fillStyle = "#111b35";
    roundRect(ctxC, 280, 100, 220, 360, 12);
    ctxC.fill();
    ctxC.stroke();

    ctxC.fillStyle = "#94a3b8";
    ctxC.fillText("Месячный Прирост", 300, 140);

    ctxC.fillStyle = "#34d399";
    ctxC.font = "bold 32px Inter, system-ui, sans-serif";
    ctxC.fillText("+24.8%", 300, 190);

    // Mini Chart REGRESSION: Shifted severely out of card bounds (to coordinates around 475)
    ctxC.strokeStyle = "rgba(52, 211, 153, 0.4)";
    ctxC.lineWidth = 3;
    ctxC.beginPath();
    ctxC.moveTo(330, 300);
    ctxC.quadraticCurveTo(390, 250, 440, 320);
    ctxC.lineTo(515, 260); // Out of line! Collides with next card grid
    ctxC.stroke();

    // Card 3 (With multi overflow & status regressions)
    ctxC.fillStyle = "#111b35";
    roundRect(ctxC, 520, 100, 240, 360, 12);
    ctxC.fill();
    ctxC.stroke();

    // Text REGRESSION: Text title is extremely nested/wrapped onto next line due to layout bug
    ctxC.fillStyle = "#94a3b8";
    ctxC.font = "14px Inter, system-ui, sans-serif";
    ctxC.fillText("Отказоустойчи-", 540, 135); // Broken hyphenation / typography spill
    ctxC.fillText("вость сервера", 540, 155); 

    ctxC.fillStyle = "#10b981"; // Value text is okay
    ctxC.font = "bold 32px Inter, system-ui, sans-serif";
    ctxC.fillText("99.98%", 540, 195);

    // Status Badge REGRESSION: Wrong Warning Yellow status color instead of emerald success!
    ctxC.fillStyle = "rgba(234, 179, 8, 0.15)"; // Yellow backdrop
    roundRect(ctxC, 540, 220, 120, 28, 6);
    ctxC.fill();
    ctxC.fillStyle = "#eab308"; // Warning Yellow text!
    ctxC.font = "500 12px Inter, system-ui, sans-serif";
    ctxC.fillText("● Идеально", 560, 238);
  }

  return {
    baseline: canvasB.toDataURL("image/png"),
    current: canvasC.toDataURL("image/png")
  };
}

// Simple legacy canvas border-radius utility
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height - radius);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

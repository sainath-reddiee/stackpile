#!/usr/bin/env node
/* Generate edge-static localized route data + per-locale sitemaps.
 *
 * For every locale with a complete instant-dictionary pack, emits:
 *   assets/i18n-static/<lang>.json   {v,lang,routes:{path:[title,desc,name]}}
 *   sitemap-i18n-<lang>.xml          indexable localized URLs
 *   functions/i18n-locales.js        active locale list for middleware
 * and refreshes sitemap.xml (index) to include the locale sitemaps.
 *
 * Sources: ~/workspace/stackpile-intl-src/out/<lang>/*.json when present,
 * else the shipped assets/i18n-<lang>.js pack parsed in a vm sandbox
 * (es). Article routes are excluded until Batch 3 translates them;
 * middleware 301s /<lang>/blog/<slug> to the English article.
 * Usage: node scripts/generate-i18n-static.js [lang ...]
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createLastmod, I18N_STATE } = require("./lib-sitemap-lastmod");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(process.env.HOME, "workspace/stackpile-intl-src/out");
const ORIGIN = "https://stackpile.dev";
const i18nLm = createLastmod(I18N_STATE);

/* Curated home/page strings per locale (accuracy over template MT).
   descSuffix is appended to page descriptions. */
const LOCALES = {
  es: { hreflang: "es", home: "Stackpile: más de 1.000 herramientas gratuitas en tu dispositivo y pipelines de 1 clic",
    homeDesc: "Todas las herramientas para el trabajo y la vida. Una sola pila, en tu dispositivo: más de 1.000 herramientas gratuitas y 60 pipelines de 1 clic, sin subidas y sin cuenta.",
    suffix: "Gratis, sin subir archivos y sin cuenta: funciona en tu navegador." },
  fr: { hreflang: "fr", home: "Stackpile : plus de 1 000 outils gratuits sur votre appareil et pipelines en 1 clic",
    homeDesc: "Tous les outils pour le travail et la vie. Une seule pile, sur votre appareil : plus de 1 000 outils gratuits et 60 pipelines en 1 clic, sans envoi de fichiers ni compte.",
    suffix: "Gratuit, sans envoi de fichiers ni compte : tout se passe dans votre navigateur." },
  de: { hreflang: "de", home: "Stackpile: über 1.000 kostenlose Tools auf Ihrem Gerät & 1-Klick-Pipelines",
    homeDesc: "Jedes Tool für Arbeit und Leben. Ein Stapel, auf Ihrem Gerät: über 1.000 kostenlose Tools und 52 1-Klick-Pipelines, ohne Upload und ohne Konto.",
    suffix: "Kostenlos, ohne Upload und ohne Konto — direkt im Browser." },
  pt: { hreflang: "pt-BR", home: "Stackpile: mais de 1.000 ferramentas gratuitas no seu dispositivo e pipelines de 1 clique",
    homeDesc: "Todas as ferramentas para o trabalho e para a vida. Uma única pilha, no seu dispositivo: mais de 1.000 ferramentas gratuitas e 60 pipelines de 1 clique, sem uploads e sem conta.",
    suffix: "Grátis, sem upload e sem conta: funciona no seu navegador." },
  id: { hreflang: "id", home: "Stackpile: 1.000+ alat gratis di perangkat Anda & pipeline 1 klik",
    homeDesc: "Semua alat untuk kerja dan kehidupan. Satu tumpukan, di perangkat Anda: 1.000+ alat gratis dan 52 pipeline 1 klik, tanpa unggahan dan tanpa akun.",
    suffix: "Gratis, tanpa unggahan dan tanpa akun — berjalan di browser Anda." },
  vi: { hreflang: "vi", home: "Stackpile: hơn 1.000 công cụ miễn phí trên thiết bị của bạn & pipeline 1 chạm",
    homeDesc: "Mọi công cụ cho công việc và cuộc sống. Một chồng duy nhất, trên thiết bị của bạn: hơn 1.000 công cụ miễn phí và 52 pipeline 1 chạm, không tải lên, không cần tài khoản.",
    suffix: "Miễn phí, không tải lên, không cần tài khoản — chạy ngay trong trình duyệt." },
  ar: { hreflang: "ar", dir: "rtl", home: "Stackpile: أكثر من 1000 أداة مجانية على جهازك وخطوط معالجة بنقرة واحدة",
    homeDesc: "كل الأدوات للعمل والحياة. كومة واحدة، على جهازك: أكثر من 1000 أداة مجانية و52 خط معالجة بنقرة واحدة، بدون رفع ملفات وبدون حساب.",
    suffix: "مجاني، بدون رفع ملفات وبدون حساب — يعمل في متصفحك." },
  ja: { hreflang: "ja", home: "Stackpile: デバイスで使える1,000以上の無料ツールとワンクリック・パイプライン",
    homeDesc: "仕事と生活のためのすべてのツール。ひとつの山、あなたのデバイスに：1,000以上の無料ツールと52のワンクリック・パイプライン、アップロードなし、アカウントなし。",
    suffix: "無料、アップロードなし、アカウントなし — ブラウザで動作します。" },
  it: { hreflang: "it", home: "Stackpile: oltre 1.000 strumenti gratuiti sul tuo dispositivo e pipeline in 1 clic",
    homeDesc: "Tutti gli strumenti per il lavoro e la vita. Un'unica pila, sul tuo dispositivo: oltre 1.000 strumenti gratuiti e 52 pipeline in 1 clic, senza caricamenti e senza account.",
    suffix: "Gratis, senza caricamenti e senza account: funziona nel tuo browser." },
  nl: { hreflang: "nl", home: "Stackpile: 1.000+ gratis tools op je apparaat & 1-klik-pipelines",
    homeDesc: "Elke tool voor werk en leven. Eén stapel, op je apparaat: 1.000+ gratis tools en 52 1-klik-pipelines, zonder uploads en zonder account.",
    suffix: "Gratis, zonder uploads en zonder account — draait in je browser." },
  pl: { hreflang: "pl", home: "Stackpile: ponad 1000 darmowych narzędzi na Twoim urządzeniu i pipeline'y 1 kliknięcia",
    homeDesc: "Wszystkie narzędzia do pracy i życia. Jedna sterta, na Twoim urządzeniu: ponad 1000 darmowych narzędzi i 52 pipeline'y 1 kliknięcia, bez wysyłania plików i bez konta.",
    suffix: "Za darmo, bez wysyłania plików i bez konta — działa w przeglądarce." },
  tr: { hreflang: "tr", home: "Stackpile: cihazınızda 1.000'den fazla ücretsiz araç ve tek tıkla pipeline'lar",
    homeDesc: "İş ve yaşam için her araç. Tek bir yığın, cihazınızda: 1.000'den fazla ücretsiz araç ve 52 tek tıkla pipeline, yükleme yok, hesap yok.",
    suffix: "Ücretsiz, yükleme yok, hesap yok — tarayıcınızda çalışır." },
  ru: { hreflang: "ru", home: "Stackpile: более 1000 бесплатных инструментов на вашем устройстве и пайплайны в 1 клик",
    homeDesc: "Все инструменты для работы и жизни. Одна стопка, на вашем устройстве: более 1000 бесплатных инструментов и 52 пайплайна в 1 клик, без загрузок и без аккаунта.",
    suffix: "Бесплатно, без загрузок и без аккаунта — работает в вашем браузере." },
  uk: { hreflang: "uk", home: "Stackpile: понад 1000 безкоштовних інструментів на вашому пристрої та пайплайни в 1 клік",
    homeDesc: "Усі інструменти для роботи та життя. Одна купа, на вашому пристрої: понад 1000 безкоштовних інструментів і 52 пайплайни в 1 клік, без завантажень і без облікового запису.",
    suffix: "Безкоштовно, без завантажень і без облікового запису — працює у вашому браузері." },
  zh: { hreflang: "zh-CN", home: "Stackpile：设备上 1,000 多个免费工具与一键流水线",
    homeDesc: "工作与生活所需的全部工具。一堆工具，就在您的设备上：1,000 多个免费工具和 52 条一键流水线，无需上传，无需账户。",
    suffix: "免费、无需上传、无需账户——在浏览器中运行。" },
  ko: { hreflang: "ko", home: "Stackpile: 기기에서 쓰는 1,000개 이상의 무료 도구와 원클릭 파이프라인",
    homeDesc: "일과 삶을 위한 모든 도구. 하나의 더미, 당신의 기기에: 1,000개 이상의 무료 도구와 52개의 원클릭 파이프라인, 업로드 없음, 계정 없음.",
    suffix: "무료, 업로드 없음, 계정 없음 — 브라우저에서 실행됩니다." },
};


/* Curated page names per locale (21 indexable page routes). */
const PAGE_NAMES = {
  es: {"/blog":"Guías y tutoriales de herramientas","/categories":"Todas las categorías de herramientas","/discovery":"Descubrimiento: herramientas nuevas","/directory":"Directorio de herramientas","/page/privacy":"Privacidad","/page/security":"Seguridad","/page/contact":"Contacto","/page/coffee":"Apoya a Stackpile","/page/sponsors":"Patrocinadores","/page/about":"Acerca de Stackpile","/page/bug":"Reportar un error","/page/feature":"Solicitar una herramienta o función","/page/terms":"Términos de uso","/page/cookies":"Política de cookies","/page/refunds":"Política de reembolsos","/page/pipelines":"Pipelines de 1 clic","/page/install":"Instalar Stackpile","/page/suite-data-engineering":"Suite de ingeniería de datos","/page/suite-gst-business":"Suite empresarial GST","/page/suite-it-incident":"Suite de incidentes de TI","/page/suite-medical-coding":"Suite de codificación médica","/page/suites":"Suites de Stackpile"},
  fr: {"/blog":"Guides et tutoriels d'outils","/categories":"Toutes les catégories d'outils","/discovery":"Découverte : nouveaux outils","/directory":"Annuaire des outils","/page/privacy":"Confidentialité","/page/security":"Sécurité","/page/contact":"Contact","/page/coffee":"Soutenir Stackpile","/page/sponsors":"Sponsors","/page/about":"À propos de Stackpile","/page/bug":"Signaler un bug","/page/feature":"Demander un outil ou une fonctionnalité","/page/terms":"Conditions d'utilisation","/page/cookies":"Politique de cookies","/page/refunds":"Politique de remboursement","/page/pipelines":"Pipelines en 1 clic","/page/install":"Installer Stackpile","/page/suite-data-engineering":"Suite ingénierie des données","/page/suite-gst-business":"Suite entreprise GST","/page/suite-it-incident":"Suite incidents IT","/page/suite-medical-coding":"Suite de codage médical","/page/suites":"Suites Stackpile"},
  de: {"/blog":"Tool-Anleitungen & How-tos","/categories":"Alle Tool-Kategorien","/discovery":"Entdecken: neue Tools","/directory":"Tool-Verzeichnis","/page/privacy":"Datenschutz","/page/security":"Sicherheit","/page/contact":"Kontakt","/page/coffee":"Stackpile unterstützen","/page/sponsors":"Sponsoren","/page/about":"Über Stackpile","/page/bug":"Fehler melden","/page/feature":"Tool oder Funktion wünschen","/page/terms":"Nutzungsbedingungen","/page/cookies":"Cookie-Richtlinie","/page/refunds":"Rückerstattungsrichtlinie","/page/pipelines":"1-Klick-Pipelines","/page/install":"Stackpile installieren","/page/suite-data-engineering":"Data-Engineering-Suite","/page/suite-gst-business":"GST-Business-Suite","/page/suite-it-incident":"IT-Incident-Suite","/page/suite-medical-coding":"Suite für medizinische Kodierung","/page/suites":"Stackpile-Suites"},
  pt: {"/blog":"Guias e tutoriais de ferramentas","/categories":"Todas as categorias de ferramentas","/discovery":"Descoberta: ferramentas novas","/directory":"Diretório de ferramentas","/page/privacy":"Privacidade","/page/security":"Segurança","/page/contact":"Contato","/page/coffee":"Apoie o Stackpile","/page/sponsors":"Patrocinadores","/page/about":"Sobre o Stackpile","/page/bug":"Relatar um bug","/page/feature":"Solicitar uma ferramenta ou recurso","/page/terms":"Termos de uso","/page/cookies":"Política de cookies","/page/refunds":"Política de reembolso","/page/pipelines":"Pipelines de 1 clique","/page/install":"Instalar o Stackpile","/page/suite-data-engineering":"Suite de engenharia de dados","/page/suite-gst-business":"Suite empresarial GST","/page/suite-it-incident":"Suite de incidentes de TI","/page/suite-medical-coding":"Suite de codificação médica","/page/suites":"Suites do Stackpile"},
  id: {"/blog":"Panduan & tutorial alat","/categories":"Semua kategori alat","/discovery":"Penemuan: alat baru","/directory":"Direktori alat","/page/privacy":"Privasi","/page/security":"Keamanan","/page/contact":"Kontak","/page/coffee":"Dukung Stackpile","/page/sponsors":"Sponsor","/page/about":"Tentang Stackpile","/page/bug":"Laporkan bug","/page/feature":"Minta alat atau fitur","/page/terms":"Ketentuan penggunaan","/page/cookies":"Kebijakan cookie","/page/refunds":"Kebijakan pengembalian dana","/page/pipelines":"Pipeline 1 klik","/page/install":"Instal Stackpile","/page/suite-data-engineering":"Suite rekayasa data","/page/suite-gst-business":"Suite bisnis GST","/page/suite-it-incident":"Suite insiden TI","/page/suite-medical-coding":"Suite pengkodean medis","/page/suites":"Suite Stackpile"},
  vi: {"/blog":"Hướng dẫn & cách dùng công cụ","/categories":"Tất cả danh mục công cụ","/discovery":"Khám phá: công cụ mới","/directory":"Danh bạ công cụ","/page/privacy":"Quyền riêng tư","/page/security":"Bảo mật","/page/contact":"Liên hệ","/page/coffee":"Ủng hộ Stackpile","/page/sponsors":"Nhà tài trợ","/page/about":"Giới thiệu Stackpile","/page/bug":"Báo lỗi","/page/feature":"Yêu cầu công cụ hoặc tính năng","/page/terms":"Điều khoản sử dụng","/page/cookies":"Chính sách cookie","/page/refunds":"Chính sách hoàn tiền","/page/pipelines":"Pipeline 1 chạm","/page/install":"Cài đặt Stackpile","/page/suite-data-engineering":"Bộ kỹ thuật dữ liệu","/page/suite-gst-business":"Bộ doanh nghiệp GST","/page/suite-it-incident":"Bộ sự cố CNTT","/page/suite-medical-coding":"Bộ mã hóa y tế","/page/suites":"Các bộ Stackpile"},
  ar: {"/blog":"أدلة وشروحات الأدوات","/categories":"كل فئات الأدوات","/discovery":"اكتشاف: أدوات جديدة","/directory":"دليل الأدوات","/page/privacy":"الخصوصية","/page/security":"الأمان","/page/contact":"اتصل بنا","/page/coffee":"ادعم Stackpile","/page/sponsors":"الرعاة","/page/about":"حول Stackpile","/page/bug":"الإبلاغ عن خطأ","/page/feature":"طلب أداة أو ميزة","/page/terms":"شروط الاستخدام","/page/cookies":"سياسة ملفات تعريف الارتباط","/page/refunds":"سياسة الاسترداد","/page/pipelines":"خطوط معالجة بنقرة واحدة","/page/install":"تثبيت Stackpile","/page/suite-data-engineering":"حزمة هندسة البيانات","/page/suite-gst-business":"حزمة أعمال GST","/page/suite-it-incident":"حزمة حوادث تقنية المعلومات","/page/suite-medical-coding":"حزمة الترميز الطبي","/page/suites":"حزم Stackpile"},
  ja: {"/blog":"ツールガイドと使い方","/categories":"すべてのツールカテゴリ","/discovery":"発見：新しいツール","/directory":"ツールディレクトリ","/page/privacy":"プライバシー","/page/security":"セキュリティ","/page/contact":"お問い合わせ","/page/coffee":"Stackpileを支援","/page/sponsors":"スポンサー","/page/about":"Stackpileについて","/page/bug":"バグを報告","/page/feature":"ツールや機能をリクエスト","/page/terms":"利用規約","/page/cookies":"Cookieポリシー","/page/refunds":"返金ポリシー","/page/pipelines":"ワンクリック・パイプライン","/page/install":"Stackpileをインストール","/page/suite-data-engineering":"データエンジニアリング・スイート","/page/suite-gst-business":"GSTビジネス・スイート","/page/suite-it-incident":"ITインシデント・スイート","/page/suite-medical-coding":"医療コーディング・スイート","/page/suites":"Stackpileスイート"},
  it: {"/blog":"Guide e tutorial degli strumenti","/categories":"Tutte le categorie di strumenti","/discovery":"Scoperta: nuovi strumenti","/directory":"Elenco degli strumenti","/page/privacy":"Privacy","/page/security":"Sicurezza","/page/contact":"Contatti","/page/coffee":"Sostieni Stackpile","/page/sponsors":"Sponsor","/page/about":"Informazioni su Stackpile","/page/bug":"Segnala un bug","/page/feature":"Richiedi uno strumento o una funzione","/page/terms":"Termini di utilizzo","/page/cookies":"Informativa sui cookie","/page/refunds":"Politica di rimborso","/page/pipelines":"Pipeline in 1 clic","/page/install":"Installa Stackpile","/page/suite-data-engineering":"Suite di ingegneria dei dati","/page/suite-gst-business":"Suite aziendale GST","/page/suite-it-incident":"Suite incidenti IT","/page/suite-medical-coding":"Suite di codifica medica","/page/suites":"Suite Stackpile"},
  nl: {"/blog":"Toolgidsen & how-to's","/categories":"Alle toolcategorieën","/discovery":"Ontdekken: nieuwe tools","/directory":"Tooloverzicht","/page/privacy":"Privacy","/page/security":"Beveiliging","/page/contact":"Contact","/page/coffee":"Steun Stackpile","/page/sponsors":"Sponsors","/page/about":"Over Stackpile","/page/bug":"Bug melden","/page/feature":"Tool of functie aanvragen","/page/terms":"Gebruiksvoorwaarden","/page/cookies":"Cookiebeleid","/page/refunds":"Terugbetalingsbeleid","/page/pipelines":"1-klik-pipelines","/page/install":"Stackpile installeren","/page/suite-data-engineering":"Data-engineeringsuite","/page/suite-gst-business":"GST-businesssuite","/page/suite-it-incident":"IT-incidentsuite","/page/suite-medical-coding":"Suite voor medische codering","/page/suites":"Stackpile-suites"},
  pl: {"/blog":"Przewodniki i instrukcje narzędzi","/categories":"Wszystkie kategorie narzędzi","/discovery":"Odkrywaj: nowe narzędzia","/directory":"Katalog narzędzi","/page/privacy":"Prywatność","/page/security":"Bezpieczeństwo","/page/contact":"Kontakt","/page/coffee":"Wesprzyj Stackpile","/page/sponsors":"Sponsorzy","/page/about":"O Stackpile","/page/bug":"Zgłoś błąd","/page/feature":"Poproś o narzędzie lub funkcję","/page/terms":"Warunki korzystania","/page/cookies":"Polityka cookies","/page/refunds":"Polityka zwrotów","/page/pipelines":"Pipeline'y 1 kliknięcia","/page/install":"Zainstaluj Stackpile","/page/suite-data-engineering":"Pakiet inżynierii danych","/page/suite-gst-business":"Pakiet biznesowy GST","/page/suite-it-incident":"Pakiet incydentów IT","/page/suite-medical-coding":"Pakiet kodowania medycznego","/page/suites":"Pakiety Stackpile"},
  tr: {"/blog":"Araç kılavuzları ve nasıl yapılır","/categories":"Tüm araç kategorileri","/discovery":"Keşif: yeni araçlar","/directory":"Araç dizini","/page/privacy":"Gizlilik","/page/security":"Güvenlik","/page/contact":"İletişim","/page/coffee":"Stackpile'ı destekle","/page/sponsors":"Sponsorlar","/page/about":"Stackpile hakkında","/page/bug":"Hata bildir","/page/feature":"Araç veya özellik iste","/page/terms":"Kullanım şartları","/page/cookies":"Çerez politikası","/page/refunds":"İade politikası","/page/pipelines":"Tek tıkla pipeline'lar","/page/install":"Stackpile'ı yükle","/page/suite-data-engineering":"Veri mühendisliği paketi","/page/suite-gst-business":"GST iş paketi","/page/suite-it-incident":"BT olay paketi","/page/suite-medical-coding":"Tıbbi kodlama paketi","/page/suites":"Stackpile paketleri"},
  ru: {"/blog":"Руководства и инструкции по инструментам","/categories":"Все категории инструментов","/discovery":"Открытия: новые инструменты","/directory":"Каталог инструментов","/page/privacy":"Конфиденциальность","/page/security":"Безопасность","/page/contact":"Контакты","/page/coffee":"Поддержать Stackpile","/page/sponsors":"Спонсоры","/page/about":"О Stackpile","/page/bug":"Сообщить об ошибке","/page/feature":"Запросить инструмент или функцию","/page/terms":"Условия использования","/page/cookies":"Политика cookie","/page/refunds":"Политика возврата","/page/pipelines":"Пайплайны в 1 клик","/page/install":"Установить Stackpile","/page/suite-data-engineering":"Пакет инженерии данных","/page/suite-gst-business":"Бизнес-пакет GST","/page/suite-it-incident":"Пакет ИТ-инцидентов","/page/suite-medical-coding":"Пакет медицинского кодирования","/page/suites":"Пакеты Stackpile"},
  uk: {"/blog":"Посібники та інструкції з інструментів","/categories":"Усі категорії інструментів","/discovery":"Відкриття: нові інструменти","/directory":"Каталог інструментів","/page/privacy":"Конфіденційність","/page/security":"Безпека","/page/contact":"Контакти","/page/coffee":"Підтримати Stackpile","/page/sponsors":"Спонсори","/page/about":"Про Stackpile","/page/bug":"Повідомити про помилку","/page/feature":"Запитати інструмент або функцію","/page/terms":"Умови використання","/page/cookies":"Політика cookie","/page/refunds":"Політика повернення коштів","/page/pipelines":"Пайплайни в 1 клік","/page/install":"Встановити Stackpile","/page/suite-data-engineering":"Пакет інженерії даних","/page/suite-gst-business":"Бізнес-пакет GST","/page/suite-it-incident":"Пакет ІТ-інцидентів","/page/suite-medical-coding":"Пакет медичного кодування","/page/suites":"Пакети Stackpile"},
  zh: {"/blog":"工具指南与使用教程","/categories":"全部工具分类","/discovery":"发现：新工具","/directory":"工具目录","/page/privacy":"隐私","/page/security":"安全","/page/contact":"联系我们","/page/coffee":"支持 Stackpile","/page/sponsors":"赞助商","/page/about":"关于 Stackpile","/page/bug":"报告错误","/page/feature":"请求工具或功能","/page/terms":"使用条款","/page/cookies":"Cookie 政策","/page/refunds":"退款政策","/page/pipelines":"一键流水线","/page/install":"安装 Stackpile","/page/suite-data-engineering":"数据工程套件","/page/suite-gst-business":"GST 业务套件","/page/suite-it-incident":"IT 事件套件","/page/suite-medical-coding":"医疗编码套件","/page/suites":"Stackpile 套件"},
  ko: {"/blog":"도구 가이드 및 사용법","/categories":"모든 도구 카테고리","/discovery":"발견: 새 도구","/directory":"도구 디렉터리","/page/privacy":"개인정보","/page/security":"보안","/page/contact":"문의","/page/coffee":"Stackpile 후원","/page/sponsors":"스폰서","/page/about":"Stackpile 소개","/page/bug":"버그 신고","/page/feature":"도구 또는 기능 요청","/page/terms":"이용 약관","/page/cookies":"쿠키 정책","/page/refunds":"환불 정책","/page/pipelines":"원클릭 파이프라인","/page/install":"Stackpile 설치","/page/suite-data-engineering":"데이터 엔지니어링 스위트","/page/suite-gst-business":"GST 비즈니스 스위트","/page/suite-it-incident":"IT 인시던트 스위트","/page/suite-medical-coding":"의료 코딩 스위트","/page/suites":"Stackpile 스위트"},
};
/* Spanish categories missing from app CAT_I18N (16/27 shipped). */
const ES_CATS = {
  "IT & Workplace": ["TI y lugar de trabajo", "Héroes de TI del día a día: análisis HAR y de registros, incidentes, PR, reuniones, coste cloud, seguridad y carrera. En tu dispositivo, secretos enmascarados."],
  "Civil & Construction": ["Ingeniería civil y construcción", "Calculadoras de estimación, acero, parcelas y obra para ingenieros civiles: cantidades y costes con tus tarifas, referencias IS indicadas, solo preliminares."],
  "VLSI Design": ["Diseño VLSI", "Calculadoras de timing, potencia, síntesis, verificación y diseño físico para ingenieros de chips: pasos trabajados, supuestos indicados, estimaciones iniciales."],
  "Agent Skills": ["Habilidades de agente", "Habilidades de flujo de trabajo para agentes de codificación con IA: el pack de ingeniería de datos con sus presets, personas y packs de inicio."],
  "Money": ["Dinero", "Matemáticas del dinero en India: impuestos, esquemas de ahorro, préstamos y presupuestos diarios, con las tasas indicadas en cada respuesta."],
  "Health": ["Salud", "Números de salud cotidianos: proteína, agua, zonas de frecuencia cardíaca y más. Solo rangos de referencia, nunca un diagnóstico."],
  "Students": ["Estudiantes", "Práctica y conversores para estudiantes: tablas, cálculo mental, velocidad-distancia-tiempo y números romanos."],
  "Productivity": ["Productividad", "Herramientas pequeñas que mantienen el día en marcha: temporizadores, alarmas, listas y contadores."],
  "Office": ["Oficina", "Word, Excel y PowerPoint en el navegador: abre, edita y convierte documentos de Office sin subirlos."],
  "Computer Science": ["Informática", "Sistemas operativos, redes, bases de datos, compiladores y algoritmos: simuladores y solucionadores con cada paso mostrado."],
  "Electrical Engineering": ["Ingeniería eléctrica", "Circuitos, potencia CA, motores, transformadores, dimensionado de cables y puesta a tierra: cálculos trabajados con supuestos y avisos de seguridad."],
};
function appCats(lang) {
  try {
    const s = fs.readFileSync(path.join(ROOT, "assets/js/app-part-10.js"), "utf8");
    const i = s.indexOf("CAT_I18N=");
    let depth = 0, end = -1, inStr = false, esc = false;
    for (let j = i + 9; j < s.length; j++) {
      const c = s[j];
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === '"') inStr = !inStr;
      if (inStr) continue;
      if (c === "{") depth++;
      if (c === "}") { depth--; if (!depth) { end = j; break; } }
    }
    const obj = vm.runInNewContext("(" + s.slice(i + 9, end + 1) + ")");
    return obj[lang] || {};
  } catch (e) { return {}; }
}

function loadPack(lang) {
  const dir = path.join(SRC, lang);
  if (fs.existsSync(path.join(dir, "tools.json"))) {
    const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n), "utf8"));
    return { tools: read("tools.json"), phrases: read("phrases.json"),
             chrome: read("chrome.json"), cats: read("categories.json") };
  }
  const file = path.join(ROOT, "assets", "i18n-" + lang + ".js");
  if (!fs.existsSync(file)) return null;
  const sandbox = { window: {}, TOOL_I18N: {}, I18N: {}, CAT_I18N: {} };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, "utf8"), sandbox);
  return {
    tools: (sandbox.TOOL_I18N || {})[lang] || {},
    phrases: ((sandbox.__SP_PHRASES || {})[lang]) || {},
    chrome: (sandbox.I18N || {})[lang] || {},
    cats: (sandbox.CAT_I18N || {})[lang] || {},
  };
}

/* es phrases live in page-translate.js (PHRASES.es + Object.assign blocks). */
function esPhrases() {
  const s = fs.readFileSync(path.join(ROOT, "assets/js/page-translate.js"), "utf8");
  const out = {};
  const grab = (start) => {
    let i = s.indexOf("{", start), depth = 0, inStr = false, esc = false;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === '"') inStr = !inStr;
      if (inStr) continue;
      if (c === "{") depth++;
      if (c === "}") { depth--; if (!depth) return vm.runInNewContext("(" + s.slice(i, j + 1) + ")"); }
    }
    return {};
  };
  let idx = 0;
  while (true) {
    const a = s.indexOf("Object.assign(PHRASES.es,", idx);
    if (a < 0) break;
    Object.assign(out, grab(a + 24));
    idx = a + 24;
  }
  return out;
}
/* Home FAQ text nodes from index.html, mapped through the phrase pack.
   Batch 4: middleware swaps these server-side on localized home and
   strips the section on non-home localized routes. */
function faqPairs(phrases) {
  const h = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const i = h.indexOf('id="homeFaq"'), j = h.indexOf("</section>", i);
  const texts = [...h.slice(i, j).matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter(Boolean);
  const seen = new Set(), pairs = [];
  for (const t of texts) {
    if (seen.has(t) || t === ".") continue;
    seen.add(t);
    if (phrases[t]) pairs.push([t, phrases[t]]);
  }
  pairs.sort((a, b) => b[0].length - a[0].length);
  return { pairs, total: seen.size - (seen.has(".") ? 1 : 0) };
}

function routeMeta() {
  const s = fs.readFileSync(path.join(ROOT, "functions/route-meta.js"), "utf8");
  return JSON.parse(s.slice(s.indexOf("{")).replace(/;\s*$/, ""));
}
const catSlug = (c) => String(c).toLowerCase().replace(/[^a-z0-9]+/g, "-");
const trunc = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…");
/* Meta-description snippet. Whole sentences up to ~160 chars (Google's
   display limit); only when the FIRST sentence is itself longer does it
   cut at a word boundary with an ellipsis. The old 320-char hard cut
   (applied to description + suffix, then reused as the on-page text)
   ended pages mid-sentence ("... puis…"); the full text now ships as
   entry[3] and the page body uses that. The generic suffix is appended
   only when it still fits. */
const SNIPPET_MAX = 160;
function snippet(desc, suffix) {
  const d = String(desc || "").replace(/\s+/g, " ").trim();
  if (!d) return suffix || "";
  const sentences = d.match(/[^.!?。！？]+[.!?。！？]+(?:["'”’)»]*)\s*|[^.!?。！？]+$/g) || [d];
  let out = "";
  for (const sen of sentences) {
    const next = (out ? out + " " : "") + sen.trim();
    if (next.length > SNIPPET_MAX) break;
    out = next;
  }
  if (!out) {
    const cut = d.slice(0, SNIPPET_MAX - 1);
    const sp = cut.lastIndexOf(" ");
    out = (sp > 80 ? cut.slice(0, sp) : cut).replace(/[\s,;:—-]+$/, "") + "…";
  }
  if (suffix && out.length + 1 + suffix.length <= SNIPPET_MAX + 40 && /[.!?。！？…]$/.test(out)) out += " " + suffix;
  return out;
}

function main() {
  const wanted = process.argv.slice(2);
  const META = routeMeta();
  const routes = META.routes;
  const active = [];
  const report = [];
  fs.mkdirSync(path.join(ROOT, "assets/i18n-static"), { recursive: true });

  for (const lang of Object.keys(LOCALES)) {
    if (wanted.length && !wanted.includes(lang)) continue;
    const pack = loadPack(lang);
    if (!pack) { report.push(lang + ": no pack, skipped"); continue; }
    const toolCount = Object.keys(pack.tools).length;
    const withDesc = Object.values(pack.tools).filter((v) => v && v[1]).length;
    if (toolCount < 1100 || withDesc < 1100) {
      report.push(lang + ": incomplete pack tools=" + toolCount + " desc=" + withDesc + ", skipped");
      continue;
    }
    if (Object.keys(pack.cats).length < 27) {
      pack.cats = Object.assign({}, appCats(lang), lang === "es" ? ES_CATS : {}, pack.cats);
    }
    const cfg = LOCALES[lang];
    const out = {};
    let englishFallback = 0;
    for (const [p, m] of Object.entries(routes)) {
      if (m.x || m.k === "article") continue;
      if (p === "/") { out[p] = [cfg.home, cfg.homeDesc, "Stackpile"]; continue; }
      if (m.k === "tool") {
        const id = p.slice("/tool/".length);
        const t = pack.tools[id];
        if (!t) { englishFallback++; continue; }
        /* [title, meta description, name, FULL description for the body] */
        out[p] = [t[0] + " — Stackpile", snippet(t[1], cfg.suffix), t[0], t[1]];
        continue;
      }
      if (m.k === "category") {
        const entry = Object.entries(pack.cats).find(([c]) => catSlug(c) === p.slice(1));
        if (!entry) { englishFallback++; continue; }
        out[p] = [entry[1][0] + " — Stackpile",
                  trunc((entry[1][1] || entry[1][0]) + " " + cfg.suffix, 320), entry[1][0]];
        continue;
      }
      /* page routes: phrase dictionary by English name, else curated suffix */
      const name = (m.n || "").replace(/ — Stackpile$/, "").replace(/ \| Stackpile$/, "");
      const local = (PAGE_NAMES[lang] && PAGE_NAMES[lang][p]) || pack.phrases[name] || pack.phrases[m.n] || null;
      if (!local) englishFallback++;
      const title = (local || name) + " — Stackpile";
      const desc = trunc((local ? local + ". " : "") + cfg.suffix, 320);
      out[p] = [title, desc, local || name];
    }
    const faqPhrases = lang === "es" ? esPhrases() : pack.phrases;
    for (const [rp, m] of Object.entries(routes)) {
      if (m.k !== "tool") continue;
      const t = pack.tools[rp.slice(6)];
      if (t && m.n && !faqPhrases[m.n]) faqPhrases[m.n] = t[0];
    }
    if (lang === "es") Object.assign(faqPhrases, { "PDF to Word": "PDF a Word", "Word to PDF": "Word a PDF" });
    const faq = faqPairs(faqPhrases);
    const data = { v: 2, lang, hreflang: cfg.hreflang, dir: cfg.dir || "ltr", routes: out, faq: faq.pairs };
    fs.writeFileSync(path.join(ROOT, "assets/i18n-static", lang + ".json"), JSON.stringify(data));
    const urls = Object.keys(out).sort();
    /* Preserve translated blog URLs (generate-i18n-blog.js owns them;
       rerunning this script must not drop them from the sitemap). */
    let blogUrls = [];
    try {
      const idxSrc = fs.readFileSync(path.join(ROOT, "functions/i18n-blog-index.js"), "utf8");
      const blogIndex = JSON.parse(idxSrc.slice(idxSrc.indexOf("{"), idxSrc.lastIndexOf("}") + 1));
      blogUrls = Object.keys(blogIndex)
        .filter((s) => blogIndex[s].includes(lang)).sort()
        .map((s) => "/blog/" + s);
    } catch (e) { /* no blog index yet */ }
    /* Honest lastmod: hash static pack entry (or blog slug presence).
       Blog body hashes are owned by generate-i18n-blog /
       refresh-i18n-sitemap-lastmod — here we only re-stamp when the
       static route strings change, and keep prior blog dates via state. */
    const xml = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
      .concat(urls.map((p) => {
        const e = out[p] || [];
        const key = "/" + lang + (p === "/" ? "/" : p);
        const lastmod = i18nLm.lastmodFor(key, [e[0] || "", e[1] || "", e[2] || ""]);
        return "  <url><loc>" + ORIGIN + key + "</loc><lastmod>" + lastmod + "</lastmod></url>";
      }))
      .concat(blogUrls.map((p) => {
        const key = "/" + lang + p;
        /* Preserve existing blog lastmod when regenerating static-only;
           content hash unknown here — keep prior state date or today. */
        const lastmod = (i18nLm.state[key] && i18nLm.state[key].d) || i18nLm.today;
        if (!i18nLm.state[key]) i18nLm.state[key] = { h: "blog-pending", d: lastmod };
        return "  <url><loc>" + ORIGIN + key + "</loc><lastmod>" + lastmod + "</lastmod></url>";
      }))
      .concat(["</urlset>", ""]).join("\n");
    fs.writeFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), xml);
    active.push(lang);
    report.push(lang + ": tools=" + toolCount + "/" + withDesc + "desc phrases=" +
      Object.keys(pack.phrases).length + " chrome=" + Object.keys(pack.chrome).length +
      " cats=" + Object.keys(pack.cats).length + " staticRoutes=" + urls.length +
      " englishFallbackPages=" + englishFallback + " faq=" + faq.pairs.length + "/" + faq.total);
  }

  /* Middleware locale registry + sitemap index (preserve English children). */
  const allActive = fs.readdirSync(path.join(ROOT, "assets/i18n-static"))
    .filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
  const registry = "/* Generated by scripts/generate-i18n-static.js. Active localized\n" +
    "   static locales (edge-rendered /<lang>/... pages). Do not edit by hand. */\n" +
    "export default " + JSON.stringify(Object.fromEntries(allActive.map((l) => [l, {
      hreflang: LOCALES[l].hreflang, dir: LOCALES[l].dir || "ltr" }]))) + ";\n";
  fs.writeFileSync(path.join(ROOT, "functions/i18n-locales.js"), registry);
  i18nLm.save(true);
  /* Discover locale + skills children from disk (same regex as
     generate-sitemap.js): deriving from allActive alone silently
     dropped sitemap-skills.xml on every rebuild. Locale files were
     written above; sorted => skills last, matching the live index. */
  const children = ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]
    .concat(fs.readdirSync(ROOT).filter((f) => /^sitemap-(i18n-[a-z]+|skills)\.xml$/.test(f)).sort());
  /* Index lastmod per child = newest lastmod inside that child file.
     A blanket "today" for every child (previous behaviour) trains
     Google to ignore lastmod; a stale date hides real changes. */
  const childLastmod = (c) => {
    let maxDate = "";
    try {
      for (const m of fs.readFileSync(path.join(ROOT, c), "utf8").matchAll(/<lastmod>([^<]+)<\/lastmod>/g))
        if (m[1] > maxDate) maxDate = m[1];
    } catch (e) {}
    return maxDate || i18nLm.today;
  };
  const index = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(children.map((c) => "  <sitemap>\n    <loc>" + ORIGIN + "/" + c +
      "</loc>\n    <lastmod>" + childLastmod(c) + "</lastmod>\n  </sitemap>"))
    .concat(["</sitemapindex>", ""]).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), index);
  console.log(report.join("\n"));
  console.log("active locales:", allActive.join(","));
}
main();

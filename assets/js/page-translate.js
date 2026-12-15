/* Stackpile full-page translation (staged, on-device first).
 *
 * Why this exists: the interface chrome (nav/hero/buttons/categories)
 * already switches language via I18N + applyLang(), but tool names,
 * tool descriptions, guides and blog articles stayed English because
 * no assets/i18n-<lang>.js dictionary ever shipped (TOOL_I18N_FILES
 * is empty). A static dictionary for 1,000+ tools x 22 languages
 * would be huge and stale within a week, so page content is
 * translated at display time, on the visitor's device:
 *
 *   1. Bundled phrase dictionary (instant, offline, every browser) —
 *      common headings, blog/guide labels and top tool names in
 *      Hindi, Telugu and Spanish. Also the honest fallback.
 *   2. Chrome/Edge built-in Translator API (`Translator`) — the
 *      browser's own on-device model (Chrome 138+ desktop, Chrome
 *      for Android 161+, Edge 148+). Free, private, no upload, no
 *      model download from Stackpile; the browser fetches its own
 *      language pack once. Covers hi/te/es and most Stackpile
 *      languages (not Urdu at time of writing).
 *   3. Bergamot (Firefox Translations, MPL-2.0) adapter hook — if a
 *      vendored Bergamot worker is present as
 *      window.StackpileBergamot.translateBatch(texts, src, tgt),
 *      it is used for browsers without the Translator API
 *      (Safari/Firefox/mobile). The WASM engine (~5 MB) and one
 *      model per language pair (~20-37 MB) are NOT bundled here:
 *      they must be self-hosted same-origin (CORS + offline) and
 *      lazy-loaded only when a language is picked. Vendored in
 *      assets/vendor/bergamot/ + assets/js/bergamot.js (consent,
 *      progress, Cache Storage, Settings delete).
 *   4. Honest fallback — dictionary + chrome only, with a status
 *      line saying full-page translation is unavailable in this
 *      browser. Nothing is ever sent to a translation server:
 *      the Google Translate website widget is discontinued for new
 *      sites (support ended 1 Oct 2026) and sent page text to
 *      Google; LibreTranslate/Argos needs a server; NLLB-200 is
 *      CC-BY-NC (no commercial use — Stackpile sells sponsors);
 *      OPUS-MT is ~106-137 MB per pair in-browser, 3-5x Bergamot.
 *
 * Safety rules:
 *   - Never translate user content: form fields, contenteditable,
 *     code/pre, [data-no-translate] and tool output areas are
 *     skipped, so inputs and results stay exactly as produced.
 *   - Brand/product/code tokens and numbers are glossary-protected
 *     with placeholders before machine translation and restored
 *     after (Stackpile, Snowflake, dbt, SQL, JSON, PDF, URLs,
 *     emails, numbers with units).
 *   - Originals are kept in a WeakMap; picking English restores the
 *     page byte-for-byte. Translations cache in memory and in
 *     localStorage (page text only, this device only, capped).
 *   - A MutationObserver re-translates SPA re-renders (blog list,
 *     article, tool page) while a non-English language is active.
 */
(function (global) {
  "use strict";

  var RTL = { ar: 1, ur: 1, fa: 1, he: 1 };
  var CACHE_KEY = "stackpile_i18n_cache_v2"; /* v2: v1 cached identity/English outputs forever */
  var CACHE_MAX = 20000; /* home/blog pages hold >6k strings; FIFO thrash re-translated them */
  /* SELECT/OPTION/SVG text and TEXTAREA placeholders are UI text and
     DO translate (coverage audit 15 Dec: dropdown options, 86 button
     input values and textarea placeholders were silently English).
     Only code, user-typed values and non-text media stay skipped. */
  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1,
    NOSCRIPT: 1, CANVAS: 1
  };

  /* ---- bundled phrase dictionary (stage 1 / fallback) ---- */
  var PHRASES = {
    hi: {
      "Run": "चलाएँ",
      "Download": "डाउनलोड करें",
      "Upload": "अपलोड करें",
      "Copy": "कॉपी करें",
      "Clear": "साफ़ करें",
      "Reset": "रीसेट करें",
      "Search": "खोजें",
      "Settings": "सेटिंग्स",
      "Support": "सहायता",
      "Home": "होम",
      "Tools": "टूल",
      "Pipelines": "पाइपलाइन",
      "Open": "खोलें",
      "Close": "बंद करें",
      "Cancel": "रद्द करें",
      "Edit": "बदलें", "View": "देखें", "Preview": "झलक", "Options": "विकल्प", "Advanced": "उन्नत", "Page": "पृष्ठ", "Pages": "पृष्ठ", "Size": "आकार", "Name": "नाम", "Date": "तारीख़", "Time": "समय", "Price": "कीमत", "Total": "कुल", "Amount": "राशि", "Free tools": "मुफ़्त टूल", "No sign-up": "साइन-अप नहीं", "On this device": "इसी डिवाइस पर", "Nothing is uploaded": "कुछ भी अपलोड नहीं होता", "Choose file": "फ़ाइल चुनें", "Drop file here": "फ़ाइल यहाँ छोड़ें", "Loading": "लोड हो रहा है", "Done": "हो गया", "Error": "त्रुटि", "Warning": "चेतावनी", "Yes": "हाँ", "No": "नहीं", "More": "और", "Less": "कम", "Show": "दिखाएँ", "Hide": "छिपाएँ", "Start": "शुरू करें", "Stop": "रोकें", "Try again": "फिर कोशिश करें", "Learn more": "और जानें",
      "Save": "सहेजें",
      "Delete": "हटाएँ",
      "Remove": "हटाएँ",
      "Add": "जोड़ें",
      "Input": "इनपुट",
      "Output": "आउटपुट",
      "Result": "परिणाम",
      "Example": "उदाहरण",
      "Free": "मुफ़्त",
      "Online": "ऑनलाइन",
      "File": "फ़ाइल",
      "Files": "फ़ाइलें",
      "Image": "छवि",
      "Text": "पाठ",
      "Convert": "बदलें",
      "Generate": "बनाएँ",
      "Check": "जाँचें",
      "Calculate": "गणना करें",
      "Share": "साझा करें",
      "Print": "प्रिंट करें",
      "Back": "वापस",
      "Next": "अगला",
      "All": "सभी",
      "New": "नया",
      "How to use": "कैसे उपयोग करें",
      "Worked example": "हल किया हुआ उदाहरण",
      "Questions, answered": "प्रश्न और उत्तर",
      "Also useful for this kind of work": "इस तरह के काम के लिए यह भी उपयोगी है",
      "Export — how you keep the result": "निर्यात — परिणाम कैसे रखें",
      "Read guide": "गाइड पढ़ें",
      "All tools": "सभी टूल",
      "Blog": "ब्लॉग",
      "Categories": "श्रेणियाँ",
      "Featured": "विशेष",
      "Popular": "लोकप्रिय",
      "Merge PDF": "PDF मर्ज करें",
      "Compress PDF": "PDF छोटा करें",
      "Split PDF": "PDF बाँटें",
      "Scan to PDF": "स्कैन करके PDF बनाएँ",
      "PDF to Word": "PDF से Word",
      "Word to PDF": "Word से PDF",
      "JPG to PDF": "JPG से PDF",
      "PDF to JPG": "PDF से JPG",
      "Image Compressor": "छवि छोटा करें",
      "Resize Image": "छवि का आकार बदलें",
      "Convert Image": "छवि बदलें",
      "JSON Formatter": "JSON फ़ॉर्मैटर",
      "SQL Formatter": "SQL फ़ॉर्मैटर",
      "Password Generator": "पासवर्ड बनाएँ",
      "QR Code Generator": "QR कोड बनाएँ",
      "Invoice Generator": "चालान बनाएँ",
      "Resume Builder": "रिज़्यूमे बनाएँ",
      "Nothing leaves this device": "कुछ भी इस डिवाइस से बाहर नहीं जाता",
      "Translating on this device…": "इसी डिवाइस पर अनुवाद हो रहा है…",
      "Download the language model to translate the full page on this device.": "पूरे पेज का अनुवाद इसी डिवाइस पर करने के लिए भाषा मॉडल डाउनलोड करें।",
      "Translation could not finish on this device.": "इस डिवाइस पर अनुवाद पूरा नहीं हो सका।",
      "Download model": "मॉडल डाउनलोड करें", "Retry": "फिर कोशिश करें",
      "Enjoying Stackpile?": "Stackpile अच्छा लग रहा है?",
      "Every tool is free. If it saved you time today, chip in to keep the pile growing.": "हर टूल मुफ़्त है। अगर आज इससे आपका समय बचा, तो इसे बढ़ते रहने में मदद करें।",
      "Not now": "अभी नहीं", "Don't ask again": "फिर न पूछें",
      "Support Stackpile": "Stackpile को सहायता दें",
      "About": "परिचय", "Privacy": "गोपनीयता", "Install Stackpile": "Stackpile इंस्टॉल करें", "Sponsor a slot": "स्लॉट प्रायोजित करें", "Filter categories": "श्रेणियाँ छाँटें", "Browse categories": "श्रेणियाँ देखें", "No category matches.": "कोई श्रेणी मेल नहीं खाती।",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "इस ब्राउज़र में पूरे पेज का अनुवाद अभी उपलब्ध नहीं है। शीर्षक अनुवादित हैं; लेखों के लिए ब्राउज़र का अंतर्निहित अनुवाद उपयोग करें।"
    },
    te: {
      "Run": "అమలు చేయండి",
      "Download": "డౌన్‌లోడ్ చేయండి",
      "Upload": "అప్‌లోడ్ చేయండి",
      "Copy": "కాపీ చేయండి",
      "Clear": "క్లియర్ చేయండి",
      "Reset": "రీసెట్ చేయండి",
      "Search": "వెతకండి",
      "Settings": "సెట్టింగ్‌లు",
      "Support": "మద్దతు",
      "Home": "హోమ్",
      "Tools": "టూల్స్",
      "Pipelines": "పైప్‌లైన్‌లు",
      "Open": "తెరవండి",
      "Close": "మూసివేయండి",
      "Cancel": "రద్దు చేయండి",
      "Edit": "మార్చండి", "View": "చూడండి", "Preview": "ముందస్తు వీక్షణ", "Options": "ఎంపికలు", "Advanced": "అధునాతన", "Page": "పేజీ", "Pages": "పేజీలు", "Size": "పరిమాణం", "Name": "పేరు", "Date": "తేదీ", "Time": "సమయం", "Price": "ధర", "Total": "మొత్తం", "Amount": "మొత్తం", "Free tools": "ఉచిత టూల్స్", "No sign-up": "సైన్-అప్ లేదు", "On this device": "ఈ పరికరంలోనే", "Nothing is uploaded": "ఏదీ అప్‌లోడ్ కాదు", "Choose file": "ఫైల్ ఎంచుకోండి", "Drop file here": "ఫైల్ ఇక్కడ వేయండి", "Loading": "లోడ్ అవుతోంది", "Done": "పూర్తయింది", "Error": "లోపం", "Warning": "హెచ్చరిక", "Yes": "అవును", "No": "కాదు", "More": "మరిన్ని", "Less": "తక్కువ", "Show": "చూపించు", "Hide": "దాచు", "Start": "ప్రారంభించు", "Stop": "ఆపు", "Try again": "మళ్లీ ప్రయత్నించండి", "Learn more": "మరింత తెలుసుకోండి",
      "Save": "సేవ్ చేయండి",
      "Delete": "తొలగించండి",
      "Remove": "తీసివేయండి",
      "Add": "జోడించండి",
      "Input": "ఇన్‌పుట్",
      "Output": "అవుట్‌పుట్",
      "Result": "ఫలితం",
      "Example": "ఉదాహరణ",
      "Free": "ఉచితం",
      "Online": "ఆన్‌లైన్",
      "File": "ఫైల్",
      "Files": "ఫైళ్లు",
      "Image": "చిత్రం",
      "Text": "వచనం",
      "Convert": "మార్చండి",
      "Generate": "సృష్టించండి",
      "Check": "తనిఖీ చేయండి",
      "Calculate": "లెక్కించండి",
      "Share": "పంచుకోండి",
      "Print": "ముద్రించండి",
      "Back": "వెనుకకు",
      "Next": "తదుపరి",
      "All": "అన్నీ",
      "New": "కొత్తది",
      "How to use": "ఎలా ఉపయోగించాలి",
      "Worked example": "చేసి చూపిన ఉదాహరణ",
      "Questions, answered": "ప్రశ్నలు, సమాధానాలు",
      "Also useful for this kind of work": "ఈ రకమైన పనికి ఇది కూడా ఉపయోగపడుతుంది",
      "Export — how you keep the result": "ఎగుమతి — ఫలితాన్ని ఎలా ఉంచుకోవాలి",
      "Read guide": "గైడ్ చదవండి",
      "All tools": "అన్ని టూల్స్",
      "Blog": "బ్లాగ్",
      "Categories": "వర్గాలు",
      "Featured": "ప్రత్యేకం",
      "Popular": "ప్రజాదరణ",
      "Merge PDF": "PDF కలపండి",
      "Compress PDF": "PDF కుదించండి",
      "Split PDF": "PDF విభజించండి",
      "Scan to PDF": "స్కాన్ చేసి PDF చేయండి",
      "PDF to Word": "PDF నుండి Word",
      "Word to PDF": "Word నుండి PDF",
      "JPG to PDF": "JPG నుండి PDF",
      "PDF to JPG": "PDF నుండి JPG",
      "Image Compressor": "చిత్రాన్ని కుదించండి",
      "Resize Image": "చిత్రం పరిమాణం మార్చండి",
      "Convert Image": "చిత్రాన్ని మార్చండి",
      "JSON Formatter": "JSON ఫార్మాటర్",
      "SQL Formatter": "SQL ఫార్మాటర్",
      "Password Generator": "పాస్‌వర్డ్ సృష్టించండి",
      "QR Code Generator": "QR కోడ్ సృష్టించండి",
      "Invoice Generator": "ఇన్‌వాయిస్ సృష్టించండి",
      "Resume Builder": "రెజ్యూమే తయారుచేయండి",
      "Nothing leaves this device": "ఏదీ ఈ పరికరం నుండి బయటకు వెళ్లదు",
      "Translating on this device…": "ఈ పరికరంలోనే అనువదిస్తోంది…",
      "Download the language model to translate the full page on this device.": "పూర్తి పేజీని ఈ పరికరంలోనే అనువదించడానికి భాషా మోడల్‌ను డౌన్‌లోడ్ చేయండి.",
      "Translation could not finish on this device.": "ఈ పరికరంలో అనువాదం పూర్తి కాలేదు.",
      "Download model": "మోడల్ డౌన్‌లోడ్ చేయండి", "Retry": "మళ్లీ ప్రయత్నించండి",
      "Enjoying Stackpile?": "Stackpile నచ్చుతోందా?",
      "Every tool is free. If it saved you time today, chip in to keep the pile growing.": "ప్రతి టూల్ ఉచితం. ఈరోజు ఇది మీ సమయాన్ని ఆదా చేస్తే, దీన్ని పెరుగుతూ ఉండేందుకు సహాయం చేయండి.",
      "Not now": "ఇప్పుడు వద్దు", "Don't ask again": "మళ్లీ అడగవద్దు",
      "Support Stackpile": "Stackpile కు మద్దతు ఇవ్వండి",
      "About": "గురించి", "Privacy": "గోప్యత", "Install Stackpile": "Stackpile ఇన్‌స్టాల్ చేయండి", "Sponsor a slot": "స్లాట్ స్పాన్సర్ చేయండి", "Filter categories": "వర్గాలను ఫిల్టర్ చేయండి", "Browse categories": "వర్గాలను చూడండి", "No category matches.": "ఏ వర్గం సరిపోలలేదు.",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "ఈ బ్రౌజర్‌లో మొత్తం పేజీ అనువాదం ఇంకా అందుబాటులో లేదు. శీర్షికలు అనువదించబడ్డాయి; వ్యాసాల కోసం బ్రౌజర్‌లోని అనువాదాన్ని ఉపయోగించండి."
    },
    es: {
      "Run": "Ejecutar",
      "Download": "Descargar",
      "Upload": "Subir",
      "Copy": "Copiar",
      "Clear": "Limpiar",
      "Reset": "Restablecer",
      "Search": "Buscar",
      "Settings": "Ajustes",
      "Support": "Soporte",
      "Home": "Inicio",
      "Tools": "Herramientas",
      "Pipelines": "Flujos",
      "Open": "Abrir",
      "Close": "Cerrar",
      "Cancel": "Cancelar",
      "Edit": "Editar", "View": "Ver", "Preview": "Vista previa", "Options": "Opciones", "Advanced": "Avanzado", "Page": "Página", "Pages": "Páginas", "Size": "Tamaño", "Name": "Nombre", "Date": "Fecha", "Time": "Hora", "Price": "Precio", "Total": "Total", "Amount": "Cantidad", "Free tools": "Herramientas gratis", "No sign-up": "Sin registro", "On this device": "En este dispositivo", "Nothing is uploaded": "Nada se sube", "Choose file": "Elegir archivo", "Drop file here": "Suelta el archivo aquí", "Loading": "Cargando", "Done": "Listo", "Error": "Error", "Warning": "Aviso", "Yes": "Sí", "No": "No", "More": "Más", "Less": "Menos", "Show": "Mostrar", "Hide": "Ocultar", "Start": "Empezar", "Stop": "Detener", "Try again": "Intentar de nuevo", "Learn more": "Más información",
      "Save": "Guardar",
      "Delete": "Eliminar",
      "Remove": "Quitar",
      "Add": "Añadir",
      "Input": "Entrada",
      "Output": "Salida",
      "Result": "Resultado",
      "Example": "Ejemplo",
      "Free": "Gratis",
      "Online": "En línea",
      "File": "Archivo",
      "Files": "Archivos",
      "Image": "Imagen",
      "Text": "Texto",
      "Convert": "Convertir",
      "Generate": "Generar",
      "Check": "Comprobar",
      "Calculate": "Calcular",
      "Share": "Compartir",
      "Print": "Imprimir",
      "Back": "Atrás",
      "Next": "Siguiente",
      "All": "Todo",
      "New": "Nuevo",
      "How to use": "Cómo se usa",
      "Worked example": "Ejemplo resuelto",
      "Questions, answered": "Preguntas, respondidas",
      "Also useful for this kind of work": "También útil para este tipo de trabajo",
      "Export — how you keep the result": "Exportar: cómo guardar el resultado",
      "Read guide": "Leer la guía",
      "All tools": "Todas las herramientas",
      "Blog": "Blog",
      "Categories": "Categorías",
      "Featured": "Destacadas",
      "Popular": "Populares",
      "Merge PDF": "Combinar PDF",
      "Compress PDF": "Comprimir PDF",
      "Split PDF": "Dividir PDF",
      "Scan to PDF": "Escanear a PDF",
      "PDF to Word": "PDF a Word",
      "Word to PDF": "Word a PDF",
      "JPG to PDF": "JPG a PDF",
      "PDF to JPG": "PDF a JPG",
      "Image Compressor": "Comprimir imagen",
      "Resize Image": "Redimensionar imagen",
      "Convert Image": "Convertir imagen",
      "JSON Formatter": "Formateador JSON",
      "SQL Formatter": "Formateador SQL",
      "Password Generator": "Generador de contraseñas",
      "QR Code Generator": "Generador de códigos QR",
      "Invoice Generator": "Generador de facturas",
      "Resume Builder": "Creador de currículums",
      "Nothing leaves this device": "Nada sale de este dispositivo",
      "Translating on this device…": "Traduciendo en este dispositivo…",
      "Download the language model to translate the full page on this device.": "Descarga el modelo de idioma para traducir la página completa en este dispositivo.",
      "Translation could not finish on this device.": "La traducción no pudo completarse en este dispositivo.",
      "Download model": "Descargar modelo", "Retry": "Reintentar",
      "Enjoying Stackpile?": "¿Te gusta Stackpile?",
      "Every tool is free. If it saved you time today, chip in to keep the pile growing.": "Todas las herramientas son gratis. Si hoy te ahorró tiempo, ayuda a que siga creciendo.",
      "Not now": "Ahora no", "Don't ask again": "No volver a preguntar",
      "Support Stackpile": "Apoyar Stackpile",
      "About": "Acerca de", "Privacy": "Privacidad", "Install Stackpile": "Instalar Stackpile", "Sponsor a slot": "Patrocinar un espacio", "Filter categories": "Filtrar categorías", "Browse categories": "Explorar categorías", "No category matches.": "Ninguna categoría coincide.",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "La traducción de la página completa aún no está disponible en este navegador. Los títulos están traducidos; usa el traductor integrado de tu navegador para los artículos."
    },
    fr: {
      "How to use": "Comment l’utiliser",
      "Worked example": "Exemple résolu",
      "Questions, answered": "Questions et réponses",
      "Read guide": "Lire le guide",
      "All tools": "Tous les outils",
      "Blog": "Blog",
      "Categories": "Catégories",
      "Featured": "À la une",
      "Popular": "Populaires",
      "Nothing leaves this device": "Rien ne quitte cet appareil",
      "Translating on this device…": "Traduction sur cet appareil…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "La traduction complète de la page n’est pas encore disponible dans ce navigateur. Les titres sont traduits ; utilisez le traducteur intégré de votre navigateur pour les articles."
    },
    de: {
      "How to use": "So geht’s",
      "Worked example": "Durchgerechnetes Beispiel",
      "Questions, answered": "Fragen, beantwortet",
      "Read guide": "Anleitung lesen",
      "All tools": "Alle Tools",
      "Blog": "Blog",
      "Categories": "Kategorien",
      "Featured": "Empfohlen",
      "Popular": "Beliebt",
      "Nothing leaves this device": "Nichts verlässt dieses Gerät",
      "Translating on this device…": "Übersetzung auf diesem Gerät…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Die Übersetzung der ganzen Seite ist in diesem Browser noch nicht verfügbar. Überschriften sind übersetzt; nutzen Sie für Artikel die eingebaute Übersetzung Ihres Browsers."
    },
    ja: {
      "How to use": "使い方",
      "Worked example": "実行例",
      "Questions, answered": "質問と回答",
      "Read guide": "ガイドを読む",
      "All tools": "すべてのツール",
      "Blog": "ブログ",
      "Categories": "カテゴリ",
      "Featured": "おすすめ",
      "Popular": "人気",
      "Nothing leaves this device": "この端末から何も出ません",
      "Translating on this device…": "この端末で翻訳中…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "このブラウザではページ全体の翻訳はまだ利用できません。見出しは翻訳されています。記事にはブラウザ内蔵の翻訳をお使いください。"
    },
    pt: {
      "How to use": "Como usar",
      "Worked example": "Exemplo resolvido",
      "Questions, answered": "Perguntas e respostas",
      "Read guide": "Ler o guia",
      "All tools": "Todas as ferramentas",
      "Blog": "Blog",
      "Categories": "Categorias",
      "Featured": "Em destaque",
      "Popular": "Populares",
      "Nothing leaves this device": "Nada sai deste dispositivo",
      "Translating on this device…": "A traduzir neste dispositivo…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "A tradução da página inteira ainda não está disponível neste navegador. Os títulos estão traduzidos; use o tradutor integrado do navegador para os artigos."
    },
    it: {
      "How to use": "Come si usa",
      "Worked example": "Esempio svolto",
      "Questions, answered": "Domande e risposte",
      "Read guide": "Leggi la guida",
      "All tools": "Tutti gli strumenti",
      "Blog": "Blog",
      "Categories": "Categorie",
      "Featured": "In evidenza",
      "Popular": "Popolari",
      "Nothing leaves this device": "Niente esce da questo dispositivo",
      "Translating on this device…": "Traduzione su questo dispositivo…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "La traduzione dell’intera pagina non è ancora disponibile in questo browser. I titoli sono tradotti; per gli articoli usa il traduttore integrato del browser."
    },
    nl: {
      "How to use": "Zo gebruik je het",
      "Worked example": "Uitgewerkt voorbeeld",
      "Questions, answered": "Vragen, beantwoord",
      "Read guide": "Handleiding lezen",
      "All tools": "Alle tools",
      "Blog": "Blog",
      "Categories": "Categorieën",
      "Featured": "Uitgelicht",
      "Popular": "Populair",
      "Nothing leaves this device": "Niets verlaat dit apparaat",
      "Translating on this device…": "Vertalen op dit apparaat…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Vertaling van de hele pagina is in deze browser nog niet beschikbaar. Koppen zijn vertaald; gebruik voor artikelen de ingebouwde vertaling van je browser."
    },
    pl: {
      "How to use": "Jak używać",
      "Worked example": "Rozwiązany przykład",
      "Questions, answered": "Pytania i odpowiedzi",
      "Read guide": "Czytaj przewodnik",
      "All tools": "Wszystkie narzędzia",
      "Blog": "Blog",
      "Categories": "Kategorie",
      "Featured": "Polecane",
      "Popular": "Popularne",
      "Nothing leaves this device": "Nic nie opuszcza tego urządzenia",
      "Translating on this device…": "Tłumaczenie na tym urządzeniu…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Tłumaczenie całej strony nie jest jeszcze dostępne w tej przeglądarce. Nagłówki są przetłumaczone; do artykułów użyj wbudowanego tłumacza przeglądarki."
    },
    ru: {
      "How to use": "Как пользоваться",
      "Worked example": "Разобранный пример",
      "Questions, answered": "Вопросы и ответы",
      "Read guide": "Читать руководство",
      "All tools": "Все инструменты",
      "Blog": "Блог",
      "Categories": "Категории",
      "Featured": "Избранное",
      "Popular": "Популярное",
      "Nothing leaves this device": "Ничего не покидает это устройство",
      "Translating on this device…": "Перевод на этом устройстве…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Перевод всей страницы пока недоступен в этом браузере. Заголовки переведены; для статей используйте встроенный перевод браузера."
    },
    uk: {
      "How to use": "Як користуватися",
      "Worked example": "Розібраний приклад",
      "Questions, answered": "Питання й відповіді",
      "Read guide": "Читати посібник",
      "All tools": "Усі інструменти",
      "Blog": "Блог",
      "Categories": "Категорії",
      "Featured": "Рекомендовані",
      "Popular": "Популярні",
      "Nothing leaves this device": "Нічого не залишає цей пристрій",
      "Translating on this device…": "Переклад на цьому пристрої…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Переклад усієї сторінки ще недоступний у цьому браузері. Заголовки перекладено; для статей скористайтеся вбудованим перекладом браузера."
    },
    tr: {
      "How to use": "Nasıl kullanılır",
      "Worked example": "Çözümlü örnek",
      "Questions, answered": "Sorular ve cevaplar",
      "Read guide": "Kılavuzu oku",
      "All tools": "Tüm araçlar",
      "Blog": "Blog",
      "Categories": "Kategoriler",
      "Featured": "Öne çıkanlar",
      "Popular": "Popüler",
      "Nothing leaves this device": "Hiçbir şey bu cihazdan çıkmaz",
      "Translating on this device…": "Bu cihazda çevriliyor…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Sayfanın tamamının çevirisi bu tarayıcıda henüz yok. Başlıklar çevrildi; makaleler için tarayıcınızın yerleşik çevirisini kullanın."
    },
    ar: {
      "How to use": "كيفية الاستخدام",
      "Worked example": "مثال محلول",
      "Questions, answered": "أسئلة وإجابات",
      "Read guide": "اقرأ الدليل",
      "All tools": "كل الأدوات",
      "Blog": "المدونة",
      "Categories": "التصنيفات",
      "Featured": "مميز",
      "Popular": "شائع",
      "Nothing leaves this device": "لا شيء يغادر هذا الجهاز",
      "Translating on this device…": "جارٍ الترجمة على هذا الجهاز…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "ترجمة الصفحة كاملة غير متاحة بعد في هذا المتصفح. العناوين مترجمة؛ استخدم ترجمة المتصفح المدمجة للمقالات."
    },
    ur: {
      "How to use": "استعمال کیسے کریں",
      "Worked example": "حل شدہ مثال",
      "Questions, answered": "سوالات اور جوابات",
      "Read guide": "رہنما پڑھیں",
      "All tools": "تمام ٹولز",
      "Blog": "بلاگ",
      "Categories": "زمرے",
      "Featured": "نمایاں",
      "Popular": "مقبول",
      "Nothing leaves this device": "کچھ بھی اس ڈیوائس سے باہر نہیں جاتا",
      "Translating on this device…": "اسی ڈیوائس پر ترجمہ ہو رہا ہے…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "اس براؤزر میں پورے صفحے کا ترجمہ ابھی دستیاب نہیں۔ عنوان ترجمہ ہو گئے ہیں؛ مضامین کے لیے براؤزر کا اندرونی ترجمہ استعمال کریں۔"
    },
    zh: {
      "How to use": "如何使用",
      "Worked example": "示例演示",
      "Questions, answered": "问题与解答",
      "Read guide": "阅读指南",
      "All tools": "全部工具",
      "Blog": "博客",
      "Categories": "分类",
      "Featured": "精选",
      "Popular": "热门",
      "Nothing leaves this device": "数据不会离开这台设备",
      "Translating on this device…": "正在这台设备上翻译…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "此浏览器尚不支持整页翻译。标题已翻译；文章请使用浏览器自带的翻译功能。"
    },
    ko: {
      "How to use": "사용 방법",
      "Worked example": "예제 풀이",
      "Questions, answered": "질문과 답변",
      "Read guide": "가이드 읽기",
      "All tools": "모든 도구",
      "Blog": "블로그",
      "Categories": "분류",
      "Featured": "추천",
      "Popular": "인기",
      "Nothing leaves this device": "아무것도 이 기기를 떠나지 않습니다",
      "Translating on this device…": "이 기기에서 번역 중…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "이 브라우저에서는 페이지 전체 번역이 아직 지원되지 않습니다. 제목은 번역되었습니다. 글은 브라우저 내장 번역을 사용하세요."
    },
    id: {
      "How to use": "Cara menggunakan",
      "Worked example": "Contoh terpecahkan",
      "Questions, answered": "Tanya jawab",
      "Read guide": "Baca panduan",
      "All tools": "Semua alat",
      "Blog": "Blog",
      "Categories": "Kategori",
      "Featured": "Unggulan",
      "Popular": "Populer",
      "Nothing leaves this device": "Tidak ada yang meninggalkan perangkat ini",
      "Translating on this device…": "Menerjemahkan di perangkat ini…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Terjemahan seluruh halaman belum tersedia di peramban ini. Judul sudah diterjemahkan; untuk artikel, gunakan terjemahan bawaan peramban Anda."
    },
    vi: {
      "How to use": "Cách sử dụng",
      "Worked example": "Ví dụ mẫu",
      "Questions, answered": "Hỏi và đáp",
      "Read guide": "Đọc hướng dẫn",
      "All tools": "Mọi công cụ",
      "Blog": "Blog",
      "Categories": "Danh mục",
      "Featured": "Nổi bật",
      "Popular": "Phổ biến",
      "Nothing leaves this device": "Không gì rời khỏi thiết bị này",
      "Translating on this device…": "Đang dịch trên thiết bị này…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "Dịch toàn bộ trang chưa khả dụng trong trình duyệt này. Tiêu đề đã được dịch; với bài viết, hãy dùng tính năng dịch tích hợp của trình duyệt."
    },
    bn: {
      "How to use": "কীভাবে ব্যবহার করবেন",
      "Worked example": "সমাধানসহ উদাহরণ",
      "Questions, answered": "প্রশ্ন ও উত্তর",
      "Read guide": "গাইড পড়ুন",
      "All tools": "সব টুল",
      "Blog": "ব্লগ",
      "Categories": "বিভাগ",
      "Featured": "বিশেষ",
      "Popular": "জনপ্রিয়",
      "Nothing leaves this device": "কিছুই এই ডিভাইস ছাড়ে না",
      "Translating on this device…": "এই ডিভাইসেই অনুবাদ হচ্ছে…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "এই ব্রাউজারে পুরো পৃষ্ঠার অনুবাদ এখনো নেই। শিরোনাম অনুবাদ হয়েছে; নিবন্ধের জন্য ব্রাউজারের অন্তর্নির্মিত অনুবাদ ব্যবহার করুন।"
    },
    ta: {
      "How to use": "எப்படிப் பயன்படுத்துவது",
      "Worked example": "தீர்க்கப்பட்ட எடுத்துக்காட்டு",
      "Questions, answered": "கேள்விகளும் பதில்களும்",
      "Read guide": "வழிகாட்டியைப் படிக்கவும்",
      "All tools": "அனைத்துக் கருவிகளும்",
      "Blog": "வலைப்பதிவு",
      "Categories": "வகைகள்",
      "Featured": "சிறப்பு",
      "Popular": "பிரபலம்",
      "Nothing leaves this device": "எதுவும் இந்த சாதனத்தை விட்டு வெளியேறாது",
      "Translating on this device…": "இந்த சாதனத்திலேயே மொழிபெயர்க்கிறது…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.": "இந்த உலாவியில் முழுப் பக்க மொழிபெயர்ப்பு இன்னும் இல்லை. தலைப்புகள் மொழிபெயர்க்கப்பட்டுள்ளன; கட்டுரைகளுக்கு உலாவியின் உள்ளமைந்த மொழிபெயர்ப்பைப் பயன்படுத்தவும்."
    }
  };

/* Hybrid dictionaries (15 Dec 2026): guide/FAQ section headings and
     pipeline-page labels switch instantly in hi/te/es, no model needed.
     Article/guide BODY still goes through the on-device model. */
  Object.assign(PHRASES.hi,{
    "How to use it, step by step":"चरण-दर-चरण कैसे उपयोग करें","Using it, in order":"क्रम से उपयोग करें","The short version, with the details":"संक्षेप में, विवरण सहित",
    "Worked examples to try":"आज़माने के लिए हल किए उदाहरण","Try these first":"पहले ये आज़माएँ","Examples worth running":"चलाने लायक उदाहरण",
    "Common mistakes":"आम गलतियाँ","Tips":"सुझाव","Related guides":"संबंधित गाइड","Related tools":"संबंधित टूल","Read the guide":"गाइड पढ़ें",
    "Guide":"गाइड","Cheatsheet":"चीटशीट","Recipes":"रेसिपी","Tool documentation":"टूल दस्तावेज़","1-Click Pipelines":"1-क्लिक पाइपलाइन",
    "Whole workflows. One tap.":"पूरे वर्कफ़्लो। एक टैप।","See all pipelines":"सभी पाइपलाइन देखें","Run whole pipeline":"पूरी पाइपलाइन चलाएँ",
    "Choose file":"फ़ाइल चुनें","Free forever":"हमेशा मुफ़्त","On-device":"डिवाइस पर","No sign-up":"साइन-अप नहीं",
    "Frequently asked questions":"अक्सर पूछे जाने वाले प्रश्न","Step by step":"चरण-दर-चरण","What it does":"यह क्या करता है",
    "When to use it":"कब उपयोग करें","Limits, honestly":"सीमाएँ, ईमानदारी से","How it works":"यह कैसे काम करता है"});
  Object.assign(PHRASES.te,{
    "How to use it, step by step":"దశలవారీగా ఎలా ఉపయోగించాలి","Using it, in order":"క్రమంలో ఉపయోగించడం","The short version, with the details":"సంక్షిప్తంగా, వివరాలతో",
    "Worked examples to try":"ప్రయత్నించడానికి చేసి చూపిన ఉదాహరణలు","Try these first":"ముందు ఇవి ప్రయత్నించండి","Examples worth running":"అమలు చేయదగిన ఉదాహరణలు",
    "Common mistakes":"సాధారణ తప్పులు","Tips":"చిట్కాలు","Related guides":"సంబంధిత గైడ్‌లు","Related tools":"సంబంధిత టూల్స్","Read the guide":"గైడ్ చదవండి",
    "Guide":"గైడ్","Cheatsheet":"చీట్‌షీట్","Recipes":"రెసిపీలు","Tool documentation":"టూల్ డాక్యుమెంటేషన్","1-Click Pipelines":"1-క్లిక్ పైప్‌లైన్‌లు",
    "Whole workflows. One tap.":"పూర్తి వర్క్‌ఫ్లోలు. ఒక ట్యాప్.","See all pipelines":"అన్ని పైప్‌లైన్‌లు చూడండి","Run whole pipeline":"పూర్తి పైప్‌లైన్ అమలు చేయండి",
    "Choose file":"ఫైల్ ఎంచుకోండి","Free forever":"ఎప్పటికీ ఉచితం","On-device":"పరికరంలోనే","No sign-up":"సైన్-అప్ లేదు",
    "Frequently asked questions":"తరచుగా అడిగే ప్రశ్నలు","Step by step":"దశలవారీగా","What it does":"ఇది ఏమి చేస్తుంది",
    "When to use it":"ఎప్పుడు ఉపయోగించాలి","Limits, honestly":"పరిమితులు, నిజాయితీగా","How it works":"ఇది ఎలా పనిచేస్తుంది"});
  Object.assign(PHRASES.es,{
    "How to use it, step by step":"Cómo usarlo, paso a paso","Using it, in order":"Usarlo, en orden","The short version, with the details":"La versión corta, con los detalles",
    "Worked examples to try":"Ejemplos resueltos para probar","Try these first":"Prueba estos primero","Examples worth running":"Ejemplos que vale la pena ejecutar",
    "Common mistakes":"Errores comunes","Tips":"Consejos","Related guides":"Guías relacionadas","Related tools":"Herramientas relacionadas","Read the guide":"Leer la guía",
    "Guide":"Guía","Cheatsheet":"Hoja de referencia","Recipes":"Recetas","Tool documentation":"Documentación de la herramienta","1-Click Pipelines":"Pipelines de 1 clic",
    "Whole workflows. One tap.":"Flujos completos. Un toque.","See all pipelines":"Ver todos los pipelines","Run whole pipeline":"Ejecutar todo el pipeline",
    "Choose file":"Elegir archivo","Free forever":"Gratis para siempre","On-device":"En el dispositivo","No sign-up":"Sin registro",
    "Frequently asked questions":"Preguntas frecuentes","Step by step":"Paso a paso","What it does":"Qué hace",
    "When to use it":"Cuándo usarlo","Limits, honestly":"Límites, con honestidad","How it works":"Cómo funciona"});


  /* Hybrid dictionaries: 52 pipeline names + short labels, instant. */
  Object.assign(PHRASES.hi,{"Airflow DAG → hardening pack":"Airflow DAG → हार्डनिंग पैक","Audio → Transcript + SRT":"ऑडियो → ट्रांसक्रिप्ट + SRT","Bank Statement → Categorise → Spend Report":"बैंक स्टेटमेंट → वर्गीकरण → खर्च रिपोर्ट","Bank statement → spend report":"बैंक स्टेटमेंट → खर्च रिपोर्ट","Batch images → ZIP":"बैच छवियाँ → ZIP","Bill to savings":"बिल से बचत","CSV → Clean → Chart → PDF report":"CSV → साफ़ करें → चार्ट → PDF रिपोर्ट","CSV → DQ → Parquet-ready → SQL":"CSV → DQ → Parquet-तैयार → SQL","CSV → PDF report":"CSV → PDF रिपोर्ट","CSV/Excel → Snowflake load pack":"CSV/Excel → Snowflake लोड पैक","Camera Scan → Searchable PDF":"कैमरा स्कैन → खोज योग्य PDF","Camera → Edges → Enhance → OCR → Searchable PDF":"कैमरा → किनारे → सुधार → OCR → खोज योग्य PDF","Cloud Bill CSV → Cost Drivers → Savings Report":"क्लाउड बिल CSV → लागत कारक → बचत रिपोर्ट","Deal Details → NDA Draft + Signing Checklist":"डील विवरण → NDA ड्राफ़्ट + हस्ताक्षर चेकलिस्ट","Dependencies → SBOM + Licence Risk Report":"डिपेंडेंसी → SBOM + लाइसेंस जोखिम रिपोर्ट","Diff to release":"Diff से रिलीज़","Email List → Validate → Dedupe → Clean CSV":"ईमेल सूची → सत्यापन → डुप्लिकेट हटाएँ → साफ़ CSV","Email list → clean CSV":"ईमेल सूची → साफ़ CSV","Env deploy check":"Env डिप्लॉय जाँच","Excel → PDF report":"Excel → PDF रिपोर्ट","GST invoices → GSTR-1 summary":"GST इनवॉइस → GSTR-1 सारांश","Git Diff → PR Description → Release Notes":"Git Diff → PR विवरण → रिलीज़ नोट्स","HAR to ticket":"HAR से टिकट","HAR → Redact → Slow-API Report → Vendor Ticket":"HAR → रिडैक्ट → धीमी-API रिपोर्ट → वेंडर टिकट","IP block → VLSM subnet plan pack":"IP ब्लॉक → VLSM सबनेट योजना पैक","Image → Compress → Convert → PDF":"छवि → कंप्रेस → कन्वर्ट → PDF","Image → PDF":"छवि → PDF","Images → Resize/convert → ZIP":"छवियाँ → आकार बदलें/कन्वर्ट → ZIP","Invoice → AI Extract → CSV → SQL":"इनवॉइस → AI एक्सट्रैक्ट → CSV → SQL","Invoice → CSV + SQL":"इनवॉइस → CSV + SQL","JD + Profile → Cover Letter + Outreach + Tracker":"JD + प्रोफ़ाइल → कवर लेटर + आउटरीच + ट्रैकर","JSON → Schema → Mock → DDL":"JSON → स्कीमा → मॉक → DDL","Job pack from a JD":"JD से जॉब पैक","Lecture notes → Flashcards + Quiz":"लेक्चर नोट्स → फ़्लैशकार्ड + क्विज़","Load list → cable + breaker sizing report":"लोड सूची → केबल + ब्रेकर साइज़िंग रिपोर्ट","Logo → brand kit ZIP":"लोगो → ब्रांड किट ZIP","Logs to postmortem":"लॉग से पोस्टमॉर्टम","Logs → Triage → Incident → Postmortem":"लॉग → ट्राइएज → घटना → पोस्टमॉर्टम","Meeting to actions":"मीटिंग से कार्रवाई","Meeting → Actions → Standup + Follow-up":"मीटिंग → कार्रवाई → स्टैंडअप + फ़ॉलो-अप","Menu / Price List → QR Poster + Price Sheet":"मेनू / मूल्य सूची → QR पोस्टर + मूल्य शीट","Merge files → dedupe → report":"फ़ाइलें मर्ज करें → डुप्लिकेट हटाएँ → रिपोर्ट","Merge → Compress → Redact → Protect":"मर्ज → कंप्रेस → रिडैक्ट → सुरक्षित करें","Merge → Protect PDF":"मर्ज → PDF सुरक्षित करें","NDA draft pack":"NDA ड्राफ़्ट पैक","Notes → PDF + DOCX + Slides":"नोट्स → PDF + DOCX + स्लाइड","OpenAPI migration":"OpenAPI माइग्रेशन","OpenAPI v1+v2 → Breaking Diff → Migration":"OpenAPI v1+v2 → ब्रेकिंग Diff → माइग्रेशन","PDF → Images ZIP":"PDF → छवियाँ ZIP","PDF → Page images → ZIP":"PDF → पेज छवियाँ → ZIP","PDF → Split at bookmarks → ZIP":"PDF → बुकमार्क पर विभाजित करें → ZIP","Passport photo → Print sheet":"पासपोर्ट फ़ोटो → प्रिंट शीट","Photo → 35×45 mm → A4 print sheet":"फ़ोटो → 35×45 mm → A4 प्रिंट शीट","Photo → All Social Sizes Pack":"फ़ोटो → सभी सोशल आकार पैक","Photo → social sizes":"फ़ोटो → सोशल आकार","Photos → PDF album":"फ़ोटो → PDF एल्बम","Photos → Resize → PDF album":"फ़ोटो → आकार बदलें → PDF एल्बम","Product photo → marketplace sizes ZIP":"उत्पाद फ़ोटो → मार्केटप्लेस आकार ZIP","QR menu poster":"QR मेनू पोस्टर","Receipts → expense report":"रसीदें → खर्च रिपोर्ट","Room dims → BOQ → cost estimate":"कमरे के आयाम → BOQ → लागत अनुमान","Résumé → ATS → JD match → Tailor → Cover letter":"रिज़्यूमे → ATS → JD मैच → अनुकूलित करें → कवर लेटर","Résumé → JD match → Cover letter":"रिज़्यूमे → JD मैच → कवर लेटर","SBOM risk":"SBOM जोखिम","SQL → dbt model + tests":"SQL → dbt मॉडल + टेस्ट","SQL → lineage → dbt pack":"SQL → लीनिएज → dbt पैक","Scan → OCR → Tables → CSV":"स्कैन → OCR → तालिकाएँ → CSV","Scanned PDF → CSV":"स्कैन किया गया PDF → CSV","Screenshot → Strip Metadata → Compress → Share Sizes":"स्क्रीनशॉट → मेटाडेटा हटाएँ → कंप्रेस → शेयर आकार","Screenshot → share pack":"स्क्रीनशॉट → शेयर पैक","Sign → Flatten → Password protect":"हस्ताक्षर → फ़्लैटन → पासवर्ड सुरक्षित करें","Sign → Flatten → Protect PDF":"हस्ताक्षर → फ़्लैटन → PDF सुरक्षित करें","Snowflake ACCOUNT_USAGE → savings report":"Snowflake ACCOUNT_USAGE → बचत रिपोर्ट","Source schema → medallion pack":"स्रोत स्कीमा → मेडैलियन पैक","Sources → Citations + Outline → Assignment Pack":"स्रोत → उद्धरण + रूपरेखा → असाइनमेंट पैक","Sources → assignment pack":"स्रोत → असाइनमेंट पैक","Spec to RTL pack":"Spec से RTL पैक","Spec → RTL + testbench pack":"Spec → RTL + टेस्टबेंच पैक","Split by bookmarks → ZIP":"बुकमार्क से विभाजित करें → ZIP","Stage + Prod Env → Diff/Mask → Deploy Checklist":"Stage + Prod Env → Diff/मास्क → डिप्लॉय चेकलिस्ट","Timing fix pack":"टाइमिंग फ़िक्स पैक","Timing report → fix pack":"टाइमिंग रिपोर्ट → फ़िक्स पैक","dbt manifest → impact report":"dbt manifest → प्रभाव रिपोर्ट"});
  Object.assign(PHRASES.te,{"Airflow DAG → hardening pack":"Airflow DAG → హార్డెనింగ్ ప్యాక్","Audio → Transcript + SRT":"ఆడియో → ట్రాన్స్‌క్రిప్ట్ + SRT","Bank Statement → Categorise → Spend Report":"బ్యాంక్ స్టేట్‌మెంట్ → వర్గీకరణ → ఖర్చు నివేదిక","Bank statement → spend report":"బ్యాంక్ స్టేట్‌మెంట్ → ఖర్చు నివేదిక","Batch images → ZIP":"బ్యాచ్ చిత్రాలు → ZIP","Bill to savings":"బిల్లు నుండి పొదుపు","CSV → Clean → Chart → PDF report":"CSV → శుభ్రపరచడం → చార్ట్ → PDF నివేదిక","CSV → DQ → Parquet-ready → SQL":"CSV → DQ → Parquet-సిద్ధం → SQL","CSV → PDF report":"CSV → PDF నివేదిక","CSV/Excel → Snowflake load pack":"CSV/Excel → Snowflake లోడ్ ప్యాక్","Camera Scan → Searchable PDF":"కెమెరా స్కాన్ → శోధించదగిన PDF","Camera → Edges → Enhance → OCR → Searchable PDF":"కెమెరా → అంచులు → మెరుగుపరచడం → OCR → శోధించదగిన PDF","Cloud Bill CSV → Cost Drivers → Savings Report":"క్లౌడ్ బిల్లు CSV → ఖర్చు కారకాలు → పొదుపు నివేదిక","Deal Details → NDA Draft + Signing Checklist":"ఒప్పంద వివరాలు → NDA ముసాయిదా + సంతకం చెక్‌లిస్ట్","Dependencies → SBOM + Licence Risk Report":"డిపెండెన్సీలు → SBOM + లైసెన్స్ ప్రమాద నివేదిక","Diff to release":"Diff నుండి విడుదల","Email List → Validate → Dedupe → Clean CSV":"ఇమెయిల్ జాబితా → ధృవీకరణ → నకిలీలు తొలగింపు → శుభ్రమైన CSV","Email list → clean CSV":"ఇమెయిల్ జాబితా → శుభ్రమైన CSV","Env deploy check":"Env డిప్లాయ్ తనిఖీ","Excel → PDF report":"Excel → PDF నివేదిక","GST invoices → GSTR-1 summary":"GST ఇన్‌వాయిస్‌లు → GSTR-1 సారాంశం","Git Diff → PR Description → Release Notes":"Git Diff → PR వివరణ → విడుదల గమనికలు","HAR to ticket":"HAR నుండి టికెట్","HAR → Redact → Slow-API Report → Vendor Ticket":"HAR → రిడాక్ట్ → నెమ్మదైన-API నివేదిక → వెండర్ టికెట్","IP block → VLSM subnet plan pack":"IP బ్లాక్ → VLSM సబ్‌నెట్ ప్రణాళిక ప్యాక్","Image → Compress → Convert → PDF":"చిత్రం → కంప్రెస్ → మార్చడం → PDF","Image → PDF":"చిత్రం → PDF","Images → Resize/convert → ZIP":"చిత్రాలు → సైజు మార్చడం/కన్వర్ట్ → ZIP","Invoice → AI Extract → CSV → SQL":"ఇన్‌వాయిస్ → AI వెలికితీత → CSV → SQL","Invoice → CSV + SQL":"ఇన్‌వాయిస్ → CSV + SQL","JD + Profile → Cover Letter + Outreach + Tracker":"JD + ప్రొఫైల్ → కవర్ లేఖ + ఔట్‌రీచ్ + ట్రాకర్","JSON → Schema → Mock → DDL":"JSON → స్కీమా → మాక్ → DDL","Job pack from a JD":"JD నుండి ఉద్యోగ ప్యాక్","Lecture notes → Flashcards + Quiz":"ఉపన్యాస గమనికలు → ఫ్లాష్‌కార్డ్‌లు + క్విజ్","Load list → cable + breaker sizing report":"లోడ్ జాబితా → కేబుల్ + బ్రేకర్ సైజింగ్ నివేదిక","Logo → brand kit ZIP":"లోగో → బ్రాండ్ కిట్ ZIP","Logs to postmortem":"లాగ్‌ల నుండి పోస్ట్‌మార్టం","Logs → Triage → Incident → Postmortem":"లాగ్‌లు → ట్రయేజ్ → సంఘటన → పోస్ట్‌మార్టం","Meeting to actions":"సమావేశం నుండి చర్యలు","Meeting → Actions → Standup + Follow-up":"సమావేశం → చర్యలు → స్టాండప్ + ఫాలో-అప్","Menu / Price List → QR Poster + Price Sheet":"మెనూ / ధర జాబితా → QR పోస్టర్ + ధర షీట్","Merge files → dedupe → report":"ఫైళ్ల విలీనం → నకిలీలు తొలగింపు → నివేదిక","Merge → Compress → Redact → Protect":"విలీనం → కంప్రెస్ → రిడాక్ట్ → రక్షణ","Merge → Protect PDF":"విలీనం → PDF రక్షణ","NDA draft pack":"NDA ముసాయిదా ప్యాక్","Notes → PDF + DOCX + Slides":"గమనికలు → PDF + DOCX + స్లైడ్‌లు","OpenAPI migration":"OpenAPI మైగ్రేషన్","OpenAPI v1+v2 → Breaking Diff → Migration":"OpenAPI v1+v2 → బ్రేకింగ్ Diff → మైగ్రేషన్","PDF → Images ZIP":"PDF → చిత్రాలు ZIP","PDF → Page images → ZIP":"PDF → పేజీ చిత్రాలు → ZIP","PDF → Split at bookmarks → ZIP":"PDF → బుక్‌మార్క్‌ల వద్ద విభజన → ZIP","Passport photo → Print sheet":"పాస్‌పోర్ట్ ఫోటో → ప్రింట్ షీట్","Photo → 35×45 mm → A4 print sheet":"ఫోటో → 35×45 mm → A4 ప్రింట్ షీట్","Photo → All Social Sizes Pack":"ఫోటో → అన్ని సోషల్ సైజుల ప్యాక్","Photo → social sizes":"ఫోటో → సోషల్ సైజులు","Photos → PDF album":"ఫోటోలు → PDF ఆల్బమ్","Photos → Resize → PDF album":"ఫోటోలు → పరిమాణం మార్చడం → PDF ఆల్బమ్","Product photo → marketplace sizes ZIP":"ఉత్పత్తి ఫోటో → మార్కెట్‌ప్లేస్ సైజులు ZIP","QR menu poster":"QR మెనూ పోస్టర్","Receipts → expense report":"రసీదులు → ఖర్చు నివేదిక","Room dims → BOQ → cost estimate":"గది కొలతలు → BOQ → ఖర్చు అంచనా","Résumé → ATS → JD match → Tailor → Cover letter":"రెజ్యూమే → ATS → JD మ్యాచ్ → అనుకూలీకరణ → కవర్ లేఖ","Résumé → JD match → Cover letter":"రెజ్యూమే → JD మ్యాచ్ → కవర్ లేఖ","SBOM risk":"SBOM ప్రమాదం","SQL → dbt model + tests":"SQL → dbt మోడల్ + టెస్ట్‌లు","SQL → lineage → dbt pack":"SQL → లీనియేజ్ → dbt ప్యాక్","Scan → OCR → Tables → CSV":"స్కాన్ → OCR → పట్టికలు → CSV","Scanned PDF → CSV":"స్కాన్ చేసిన PDF → CSV","Screenshot → Strip Metadata → Compress → Share Sizes":"స్క్రీన్‌షాట్ → మెటాడేటా తొలగింపు → కంప్రెస్ → షేర్ సైజులు","Screenshot → share pack":"స్క్రీన్‌షాట్ → షేర్ ప్యాక్","Sign → Flatten → Password protect":"సంతకం → ఫ్లాటెన్ → పాస్‌వర్డ్ రక్షణ","Sign → Flatten → Protect PDF":"సంతకం → ఫ్లాటెన్ → PDF రక్షణ","Snowflake ACCOUNT_USAGE → savings report":"Snowflake ACCOUNT_USAGE → పొదుపు నివేదిక","Source schema → medallion pack":"మూల స్కీమా → మెడాలియన్ ప్యాక్","Sources → Citations + Outline → Assignment Pack":"మూలాలు → సైటేషన్‌లు + రూపురేఖ → అసైన్‌మెంట్ ప్యాక్","Sources → assignment pack":"మూలాలు → అసైన్‌మెంట్ ప్యాక్","Spec to RTL pack":"Spec నుండి RTL ప్యాక్","Spec → RTL + testbench pack":"Spec → RTL + టెస్ట్‌బెంచ్ ప్యాక్","Split by bookmarks → ZIP":"బుక్‌మార్క్‌ల వారీగా విభజన → ZIP","Stage + Prod Env → Diff/Mask → Deploy Checklist":"Stage + Prod Env → Diff/మాస్క్ → డిప్లాయ్ చెక్‌లిస్ట్","Timing fix pack":"టైమింగ్ ఫిక్స్ ప్యాక్","Timing report → fix pack":"టైమింగ్ నివేదిక → ఫిక్స్ ప్యాక్","dbt manifest → impact report":"dbt manifest → ప్రభావ నివేదిక"});
  Object.assign(PHRASES.es,{"Airflow DAG → hardening pack":"Airflow DAG → paquete de endurecimiento","Audio → Transcript + SRT":"Audio → Transcripción + SRT","Bank Statement → Categorise → Spend Report":"Extracto bancario → Categorizar → Informe de gastos","Bank statement → spend report":"Extracto bancario → informe de gastos","Batch images → ZIP":"Imágenes por lotes → ZIP","Bill to savings":"De factura a ahorros","CSV → Clean → Chart → PDF report":"CSV → Limpiar → Gráfico → informe PDF","CSV → DQ → Parquet-ready → SQL":"CSV → DQ → Listo para Parquet → SQL","CSV → PDF report":"CSV → informe PDF","CSV/Excel → Snowflake load pack":"CSV/Excel → paquete de carga de Snowflake","Camera Scan → Searchable PDF":"Escaneo con cámara → PDF con búsqueda","Camera → Edges → Enhance → OCR → Searchable PDF":"Cámara → Bordes → Mejorar → OCR → PDF con búsqueda","Cloud Bill CSV → Cost Drivers → Savings Report":"CSV de factura en la nube → Factores de costo → Informe de ahorros","Deal Details → NDA Draft + Signing Checklist":"Detalles del acuerdo → Borrador de NDA + Lista de verificación de firma","Dependencies → SBOM + Licence Risk Report":"Dependencias → SBOM + Informe de riesgo de licencias","Diff to release":"De diff a versión","Email List → Validate → Dedupe → Clean CSV":"Lista de correos → Validar → Eliminar duplicados → CSV limpio","Email list → clean CSV":"Lista de correos → CSV limpio","Env deploy check":"Comprobación de despliegue del entorno","Excel → PDF report":"Excel → informe PDF","GST invoices → GSTR-1 summary":"Facturas GST → resumen GSTR-1","Git Diff → PR Description → Release Notes":"Git Diff → Descripción de PR → Notas de la versión","HAR to ticket":"De HAR a ticket","HAR → Redact → Slow-API Report → Vendor Ticket":"HAR → Redactar → Informe de API lenta → Ticket para el proveedor","IP block → VLSM subnet plan pack":"Bloque IP → paquete de plan de subredes VLSM","Image → Compress → Convert → PDF":"Imagen → Comprimir → Convertir → PDF","Image → PDF":"Imagen → PDF","Images → Resize/convert → ZIP":"Imágenes → Redimensionar/convertir → ZIP","Invoice → AI Extract → CSV → SQL":"Factura → Extracción con AI → CSV → SQL","Invoice → CSV + SQL":"Factura → CSV + SQL","JD + Profile → Cover Letter + Outreach + Tracker":"JD + Perfil → Carta de presentación + Contacto + Seguimiento","JSON → Schema → Mock → DDL":"JSON → Esquema → Mock → DDL","Job pack from a JD":"Paquete laboral a partir de una JD","Lecture notes → Flashcards + Quiz":"Apuntes de clase → Tarjetas de estudio + Cuestionario","Load list → cable + breaker sizing report":"Lista de cargas → informe de dimensionamiento de cables + interruptores","Logo → brand kit ZIP":"Logo → kit de marca ZIP","Logs to postmortem":"De registros a post mortem","Logs → Triage → Incident → Postmortem":"Registros → Triaje → Incidente → Post mortem","Meeting to actions":"De reunión a acciones","Meeting → Actions → Standup + Follow-up":"Reunión → Acciones → Standup + Seguimiento","Menu / Price List → QR Poster + Price Sheet":"Menú / Lista de precios → Póster QR + Hoja de precios","Merge files → dedupe → report":"Combinar archivos → eliminar duplicados → informe","Merge → Compress → Redact → Protect":"Combinar → Comprimir → Redactar → Proteger","Merge → Protect PDF":"Combinar → Proteger PDF","NDA draft pack":"Paquete de borrador de NDA","Notes → PDF + DOCX + Slides":"Notas → PDF + DOCX + Diapositivas","OpenAPI migration":"Migración de OpenAPI","OpenAPI v1+v2 → Breaking Diff → Migration":"OpenAPI v1+v2 → Diff incompatible → Migración","PDF → Images ZIP":"PDF → imágenes ZIP","PDF → Page images → ZIP":"PDF → imágenes de páginas → ZIP","PDF → Split at bookmarks → ZIP":"PDF → Dividir en marcadores → ZIP","Passport photo → Print sheet":"Foto de pasaporte → Hoja de impresión","Photo → 35×45 mm → A4 print sheet":"Foto → 35×45 mm → hoja de impresión A4","Photo → All Social Sizes Pack":"Foto → Paquete de todos los tamaños sociales","Photo → social sizes":"Foto → tamaños sociales","Photos → PDF album":"Fotos → álbum PDF","Photos → Resize → PDF album":"Fotos → Redimensionar → álbum PDF","Product photo → marketplace sizes ZIP":"Foto de producto → tamaños de marketplace ZIP","QR menu poster":"Póster de menú QR","Receipts → expense report":"Recibos → informe de gastos","Room dims → BOQ → cost estimate":"Dimensiones de la habitación → BOQ → estimación de costos","Résumé → ATS → JD match → Tailor → Cover letter":"Currículum → ATS → Coincidencia con JD → Adaptar → Carta de presentación","Résumé → JD match → Cover letter":"Currículum → Coincidencia con JD → Carta de presentación","SBOM risk":"Riesgo SBOM","SQL → dbt model + tests":"SQL → modelo dbt + pruebas","SQL → lineage → dbt pack":"SQL → linaje → paquete dbt","Scan → OCR → Tables → CSV":"Escaneo → OCR → Tablas → CSV","Scanned PDF → CSV":"PDF escaneado → CSV","Screenshot → Strip Metadata → Compress → Share Sizes":"Captura de pantalla → Eliminar metadatos → Comprimir → Tamaños para compartir","Screenshot → share pack":"Captura de pantalla → paquete para compartir","Sign → Flatten → Password protect":"Firmar → Aplanar → Proteger con contraseña","Sign → Flatten → Protect PDF":"Firmar → Aplanar → Proteger PDF","Snowflake ACCOUNT_USAGE → savings report":"Snowflake ACCOUNT_USAGE → informe de ahorros","Source schema → medallion pack":"Esquema de origen → paquete medallion","Sources → Citations + Outline → Assignment Pack":"Fuentes → Citas + Esquema → Paquete de tarea","Sources → assignment pack":"Fuentes → paquete de tarea","Spec to RTL pack":"De Spec a paquete RTL","Spec → RTL + testbench pack":"Spec → paquete RTL + testbench","Split by bookmarks → ZIP":"Dividir por marcadores → ZIP","Stage + Prod Env → Diff/Mask → Deploy Checklist":"Entorno Stage + Prod → Diff/Enmascarar → Lista de verificación de despliegue","Timing fix pack":"Paquete de corrección de tiempos","Timing report → fix pack":"Informe de tiempos → paquete de corrección","dbt manifest → impact report":"dbt manifest → informe de impacto"});

  /* ---- glossary protection ---- */
  var PROTECT_RE = /(https?:\/\/[^\s<>"']+|[\w.+-]+@[\w-]+\.[\w.]+|\bStackpile\b|\bSnowflake\b|\bdbt\b|\bSodaCL\b|\bAirflow\b|\bPySpark\b|\bSQL\b|\bJSON\b|\bCSV\b|\bYAML\b|\bXML\b|\bPDF\b|\bJPG\b|\bPNG\b|\bWebP\b|\bQR\b|\bUPI\b|\bGST\b|\bAPI\b|\bURL\b|\bHTML\b|\bCSS\b|₹[\d,]+(?:\.\d+)?|\$\d[\d,]*(?:\.\d+)?)/g; /* plain numbers/units unmasked: MT preserves digits, placeholders did not survive */

  function protect(text) {
    var kept = [];
    var masked = String(text).replace(PROTECT_RE, function (m) {
      kept.push(m);
      return "⟦" + (kept.length - 1) + "⟧";
    });
    return { masked: masked, kept: kept };
  }
  function restore(text, kept) {
    return String(text).replace(/⟦\s*(\d+)\s*⟧|【\s*(\d+)\s*】/g, function (m, i, j) { i = i !== undefined ? i : j;
      return kept[+i] !== undefined ? kept[+i] : m;
    });
  }
  function isTranslatable(text) {
    var t = String(text || "").trim();
    if (t.length < 2) return false;
    if (!/[A-Za-z]{2,}/.test(t)) return false; // numbers/symbols only
    return true;
  }
  /* Split long text on sentence boundaries so no single engine call
     exceeds the Translator API input quota. */
  function chunk(text, max) {
    max = max || 500;
    if (text.length <= max) return [text];
    /* Sentence split that does not break decimals (2.5 MB) or
       abbreviations (e.g. / i.e. / vs.) into nonsense segments. */
    var parts = text.match(/[^.!?\n]+(?:\.(?=\d)|\b(?:e\.g|i\.e|vs|etc|Mr|Dr|approx)\.)?[^.!?\n]*[.!?\n]?\s*/g) || [text];
    var out = [], cur = "";
    parts.forEach(function (p) {
      if (cur && (cur + p).length > max) { out.push(cur); cur = p; }
      else cur += p;
      while (cur.length > max) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
    });
    if (cur) out.push(cur);
    return out;
  }

  /* Language gaps 15 Dec: pipeline descriptions + card buttons +
     hero/chips/FAQ instant dictionary hits hi/te/es. */
  Object.assign(PHRASES.hi,{"Drop a CSV of items (item,type,length_m,width_m,height_m,quantity,rate) and download a BOQ pack: quantities, amounts at YOUR rates, estimate summary and README. Types: concrete, brick, plaster, tiles, paint, excavation, steel, generic. Blank rates stay blank and flagged - no invented market rates.":"आइटमों की CSV डालें (item,type,length_m,width_m,height_m,quantity,rate) और BOQ पैक डाउनलोड करें: मात्राएँ, आपकी दरों पर राशियाँ, अनुमान सारांश और README। प्रकार: concrete, brick, plaster, tiles, paint, excavation, steel, generic। खाली दरें खाली रहती हैं और चिह्नित होती हैं - कोई काल्पनिक बाज़ार दर नहीं।","Drop a text/CSV file: first line the base CIDR (192.168.1.0/24), then name,hosts rows. Get a largest-first VLSM allocation with masks, ranges, waste and free space as CSV + report.":"एक text/CSV फ़ाइल डालें: पहली पंक्ति में base CIDR (192.168.1.0/24), फिर name,hosts पंक्तियाँ। masks, ranges, waste और free space के साथ सबसे बड़े-से-छोटे क्रम में VLSM आवंटन CSV + रिपोर्ट के रूप में पाएँ।","Drop a load list (name,qty,watts, optional voltage/pf/length lines). Get demand load, design current, cable size, MCB rating and voltage-drop check as a report + CSV. Preliminary sizing only.":"load list डालें (name,qty,watts, वैकल्पिक voltage/pf/length पंक्तियाँ)। demand load, design current, cable size, MCB rating और voltage-drop जाँच रिपोर्ट + CSV के रूप में पाएँ। केवल प्रारंभिक sizing।","Profile the file, generate SodaCL checks, clean it, and download a ZIP: cleaned CSV, Snowflake DDL + COPY INTO, dbt source YAML and a profile report.":"फ़ाइल को profile करें, SodaCL checks बनाएँ, उसे साफ़ करें, और ZIP डाउनलोड करें: साफ़ CSV, Snowflake DDL + COPY INTO, dbt source YAML और profile रिपोर्ट।","Format a SELECT, map its upstream tables and output columns, and download a dbt pack: model SQL with source(), schema.yml with suggested tests, and a lineage/impact note.":"SELECT को format करें, उसकी upstream tables और output columns को map करें, और dbt पैक डाउनलोड करें: source() के साथ model SQL, सुझाए गए tests के साथ schema.yml, और lineage/impact नोट।","Drop target/manifest.json: get lineage, blast-radius ranking (most downstream models), untested/orphan models, and a docs ZIP — no dbt install needed.":"target/manifest.json डालें: lineage, blast-radius रैंकिंग (सबसे अधिक downstream models), untested/orphan models, और docs ZIP पाएँ — dbt install की ज़रूरत नहीं।","Drop a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY export: credits by warehouse/day (or longest/queued queries), savings flags, and a PDF + Markdown report. Credits exact; money uses your rate.":"WAREHOUSE_METERING_HISTORY या QUERY_HISTORY export डालें: warehouse/day के अनुसार credits (या सबसे लंबे/queued queries), बचत के संकेत, और PDF + Markdown रिपोर्ट। Credits सटीक; पैसे के लिए आपकी दर का उपयोग होता है।","From a CREATE TABLE DDL or a CSV header: bronze (raw) / silver (typed, deduped) / gold DDL, three dbt models and SodaCL checks in one ZIP.":"CREATE TABLE DDL या CSV header से: bronze (raw) / silver (typed, deduped) / gold DDL, तीन dbt models और SodaCL checks एक ZIP में।","Static-check a DAG file (retries, catchup, start_date, SLA, timeouts), explain its schedule in plain words, and download a hardening report + merge-by-hand snippets. The DAG is never executed.":"DAG फ़ाइल की static जाँच करें (retries, catchup, start_date, SLA, timeouts), उसके schedule को सरल शब्दों में समझाएँ, और hardening रिपोर्ट + हाथ से merge करने वाले snippets डाउनलोड करें। DAG कभी execute नहीं होता।","Strip cookies and tokens from a HAR, rank the slowest APIs, and draft a vendor-ready ticket.":"HAR से cookies और tokens हटाएँ, सबसे धीमे APIs को रैंक करें, और vendor के लिए तैयार ticket का मसौदा बनाएँ।","Group log errors, build a timeline, and draft a blameless postmortem with actions.":"log errors को समूहित करें, timeline बनाएँ, और actions के साथ दोषरहित postmortem का मसौदा बनाएँ।","Turn a git diff into a PR description, changelog entry and user release notes.":"git diff को PR विवरण, changelog प्रविष्टि और उपयोगकर्ता release notes में बदलें।","Extract decisions and owners from notes, then draft standup and follow-up email.":"नोट्स से निर्णय और ज़िम्मेदार लोग निकालें, फिर standup और follow-up email का मसौदा बनाएँ।","Compare two OpenAPI JSON specs, list breaking changes and a migration checklist with semver verdict.":"दो OpenAPI JSON specs की तुलना करें, breaking changes और semver निर्णय के साथ migration checklist सूचीबद्ध करें।","Rank bill services by share and produce a savings-checks report from your own bill data.":"bill services को हिस्सेदारी के अनुसार रैंक करें और अपने bill data से बचत-जाँच रिपोर्ट बनाएँ।","Compare two env/config files with secrets masked and generate a deploy checklist.":"secrets छिपाकर दो env/config फ़ाइलों की तुलना करें और deploy checklist बनाएँ।","Build a CycloneDX-style SBOM from package.json/requirements/pom and flag pinning and licence risks. No vulnerability database claim.":"package.json/requirements/pom से CycloneDX-शैली SBOM बनाएँ और pinning तथा licence जोखिमों को चिह्नित करें। vulnerability database का कोई दावा नहीं।","OCR every page on this device, read the tables, download a CSV.":"इस डिवाइस पर हर पेज OCR करें, tables पढ़ें, CSV डाउनलोड करें।","Take photos of pages (or upload them): edges are detected and straightened, the page is enhanced, OCR runs on this device, and you download a searchable PDF plus the text — and a CSV when a table is found.":"पेजों की फ़ोटो लें (या अपलोड करें): किनारे पहचाने और सीधे किए जाते हैं, पेज बेहतर बनाया जाता है, इस डिवाइस पर OCR चलता है, और आप searchable PDF के साथ text डाउनलोड करते हैं — और table मिलने पर CSV भी।","Merge PDFs, compress, black out emails/phones/cards/PAN/Aadhaar, lock with a password.":"PDFs merge करें, compress करें, emails/phones/cards/PAN/Aadhaar को काला करें, password से lock करें।","Extract invoice fields and line items to CSV and SQL. With your saved AI key the text goes directly to your provider; without a key it extracts locally on this device.":"invoice fields और line items को CSV और SQL में निकालें। आपकी सहेजी AI key के साथ text सीधे आपके provider को जाता है; key के बिना यह इस डिवाइस पर स्थानीय रूप से निकालता है।","Shrink and convert the image, then wrap it in a tidy PDF page.":"image को छोटा और convert करें, फिर उसे एक साफ़ PDF पेज में लपेटें।","Open Résumé Builder Match & Pipelines: ATS check, weighted JD match, reorder-only tailoring, cover letter, export. Local by default; optional AI with your key.":"Résumé Builder Match & Pipelines खोलें: ATS जाँच, weighted JD match, केवल क्रम बदलकर tailoring, cover letter, export। डिफ़ॉल्ट रूप से स्थानीय; आपकी key के साथ वैकल्पिक AI।","Clean the CSV, chart the numbers, download a one-page PDF report.":"CSV साफ़ करें, संख्याओं का chart बनाएँ, एक पेज की PDF रिपोर्ट डाउनलोड करें।","Drop a bank/UPI statement CSV: transactions are categorised (food, transport, bills, EMI…) and you get a cleaned CSV plus a spend summary. On-device — statements never upload.":"bank/UPI statement CSV डालें: लेनदेन वर्गीकृत होते हैं (food, transport, bills, EMI…) और आपको साफ़ CSV के साथ खर्च सारांश मिलता है। डिवाइस पर — statements कभी upload नहीं होते।","Validate syntax, flag role and disposable addresses, remove duplicates, and download clean + rejected CSVs. No SMTP check is claimed.":"syntax मान्य करें, role और disposable पते चिह्नित करें, duplicates हटाएँ, और साफ़ + अस्वीकृत CSVs डाउनलोड करें। SMTP जाँच का कोई दावा नहीं किया जाता।","Pick the job description and your profile/résumé text: matched skills are listed honestly, then a cover letter, outreach email and application tracker are drafted from your words only.":"job description और अपना profile/résumé text चुनें: matched skills ईमानदारी से सूचीबद्ध होती हैं, फिर केवल आपके शब्दों से cover letter, outreach email और application tracker का मसौदा बनता है।","A details file (parties, purpose, term) becomes a mutual-NDA draft in Markdown + printable HTML with a signing checklist. A draft to review, not legal advice.":"details फ़ाइल (parties, purpose, term) signing checklist के साथ Markdown + printable HTML में mutual-NDA मसौदा बन जाती है। समीक्षा के लिए मसौदा, कानूनी सलाह नहीं।","Turn a menu or price list into a printable poster with a QR code of the list, plus a clean price-sheet CSV. Print it, stick it, done.":"menu या price list को सूची के QR code के साथ printable poster में बदलें, साथ में साफ़ price-sheet CSV। छापें, चिपकाएँ, हो गया।","Paste source lines (title, author, year, URL): get APA + MLA citations, an outline scaffold and a formatted assignment starter. Your words, structured.":"source पंक्तियाँ चिपकाएँ (title, author, year, URL): APA + MLA citations, outline ढाँचा और formatted assignment starter पाएँ। आपके शब्द, संरचित।","One photo becomes Instagram square/portrait, story, X, LinkedIn, OG share and YouTube thumbnail sizes — centre-cropped on-device, metadata stripped by re-encoding.":"एक फ़ोटो Instagram square/portrait, story, X, LinkedIn, OG share और YouTube thumbnail आकार बन जाती है — डिवाइस पर centre-cropped, re-encoding से metadata हटाया गया।","Re-encode a screenshot to strip EXIF/metadata, compress it as JPEG, and make chat-friendly and document widths. Check the image for visible secrets first — this does not blur text.":"EXIF/metadata हटाने के लिए screenshot को re-encode करें, JPEG के रूप में compress करें, और chat-अनुकूल तथा document चौड़ाइयाँ बनाएँ। पहले image में दिखने वाले secrets जाँचें — यह text को blur नहीं करता।","Drop a module spec (ports, clock, reset, vectors) and download a SystemVerilog RTL skeleton, self-checking testbench and checklist.":"module spec डालें (ports, clock, reset, vectors) और SystemVerilog RTL skeleton, self-checking testbench और checklist डाउनलोड करें।","Drop an STA report excerpt and get violations ranked by slack with a per-path fix checklist. SDC exceptions are flagged as candidates, never asserted.":"STA report अंश डालें और slack के अनुसार रैंक किए गए violations के साथ प्रति-path fix checklist पाएँ। SDC exceptions उम्मीदवारों के रूप में चिह्नित होते हैं, कभी asserted नहीं।","Turn a batch of photos into one tidy A4 PDF album, one captioned photo per page, resized on this device. HEIC photos only work if your browser can decode them; very large batches are capped at 50 photos.":"फ़ोटो के batch को एक साफ़ A4 PDF album में बदलें, प्रति पेज एक captioned फ़ोटो, इस डिवाइस पर resized। HEIC फ़ोटो तभी काम करती हैं जब आपका browser उन्हें decode कर सके; बहुत बड़े batches 50 फ़ोटो तक सीमित हैं।","Render every PDF page to a JPEG (about 150 dpi) and download them as one ZIP. Pages become pictures — text is no longer selectable in the images. Capped at 100 pages.":"हर PDF पेज को JPEG में render करें (लगभग 150 dpi) और उन्हें एक ZIP के रूप में डाउनलोड करें। पेज तस्वीरें बन जाते हैं — images में text अब selectable नहीं रहता। 100 पेजों तक सीमित।","Resize a batch of images to at most 1600 px on the long side, convert to JPEG and download one ZIP. Transparency becomes white; animated images keep only the first frame. Capped at 100 images.":"images के batch को लंबे किनारे पर अधिकतम 1600 px तक resize करें, JPEG में convert करें और एक ZIP डाउनलोड करें। Transparency सफ़ेद हो जाती है; animated images केवल पहला frame रखती हैं। 100 images तक सीमित।","Add a typed signature (you choose the text, page and corner), flatten form fields so they cannot be edited, then lock the PDF with a password. A typed signature is visual only — it is not a cryptographic digital signature and proves nothing about who signed.":"typed signature जोड़ें (आप text, पेज और कोना चुनते हैं), form fields को flatten करें ताकि वे edit न हों, फिर PDF को password से lock करें। typed signature केवल दृश्य है — यह cryptographic digital signature नहीं है और यह साबित नहीं करता कि किसने हस्ताक्षर किए।","Split a PDF at its top-level bookmarks (the sidebar outline) into one named PDF per section, downloaded as a ZIP. If the PDF has no bookmarks this cannot run — headings that merely look like chapters are not detected.":"PDF को उसके top-level bookmarks (sidebar outline) पर विभाजित करके प्रति section एक नामित PDF बनाएँ, ZIP के रूप में डाउनलोड करें। यदि PDF में bookmarks नहीं हैं तो यह नहीं चल सकता — अध्याय जैसे दिखने वाले headings पहचाने नहीं जाते।","Centre-crop one photo to 35×45 mm and tile copies on an A4 sheet ready to print at 100% scale. No face detection, background removal or official-spec check — you must confirm the photo meets your authority's rules.":"एक फ़ोटो को 35×45 mm पर centre-crop करें और 100% scale पर छापने के लिए तैयार A4 sheet पर copies tile करें। कोई face detection, background removal या official-spec जाँच नहीं — आपको पुष्टि करनी होगी कि फ़ोटो आपके प्राधिकरण के नियमों को पूरा करती है।","Key out a plain/white background on this device (colour key, not AI — busy backgrounds: use AI Background Removal), fit Amazon/Shopify/eBay/Etsy sizes, download one ZIP.":"इस डिवाइस पर plain/white background को key out करें (colour key, AI नहीं — व्यस्त backgrounds: AI Background Removal उपयोग करें), Amazon/Shopify/eBay/Etsy आकारों में fit करें, एक ZIP डाउनलोड करें।","Favicons, apple-touch and Android icons, a 1200×630 OG image, web manifest and the HTML snippet — one ZIP, on this device.":"Favicons, apple-touch और Android icons, 1200×630 OG image, web manifest और HTML snippet — एक ZIP, इस डिवाइस पर।","Read the first sheet, clean it, chart and pivot the numbers, download a PDF report plus the cleaned CSV.":"पहली sheet पढ़ें, उसे साफ़ करें, संख्याओं का chart और pivot बनाएँ, PDF रिपोर्ट के साथ साफ़ CSV डाउनलोड करें।","Merge several Excel/CSV files (columns matched by header name), drop duplicate rows, download the merged CSV and a summary.":"कई Excel/CSV फ़ाइलें merge करें (columns header name से matched), duplicate पंक्तियाँ हटाएँ, merged CSV और सारांश डाउनलोड करें।","Extract date, vendor and total from each receipt PDF/image on this device, total by vendor and month, download an expense XLSX + CSV. Check every total before claiming.":"इस डिवाइस पर प्रत्येक receipt PDF/image से date, vendor और total निकालें, vendor और महीने के अनुसार कुल करें, expense XLSX + CSV डाउनलोड करें। दावा करने से पहले हर total जाँचें।","Summarise outward invoices into B2B/B2C and rate-wise totals with duplicate, GSTIN and cross-foot flags, plus a filing checklist. Summary only — not the portal JSON.":"बाहरी invoices को B2B/B2C और rate-अनुसार कुलों में सारांशित करें, duplicate, GSTIN और cross-foot संकेतों के साथ, साथ में filing checklist। केवल सारांश — portal JSON नहीं।","Infer a JSON Schema from your file, generate deterministic mock rows, and get Postgres + Snowflake DDL — packed in one ZIP, on this device.":"अपनी फ़ाइल से JSON Schema अनुमानित करें, deterministic mock पंक्तियाँ बनाएँ, और Postgres + Snowflake DDL पाएँ — एक ZIP में पैक, इस डिवाइस पर।","Profile the CSV (nulls, duplicates, inferred types), export typed data and SQL DDL with a DQ report. No Parquet writer is bundled, so typed NDJSON is included and labelled — never fake .parquet bytes.":"CSV को profile करें (nulls, duplicates, inferred types), DQ रिपोर्ट के साथ typed data और SQL DDL export करें। कोई Parquet writer शामिल नहीं है, इसलिए typed NDJSON शामिल और labelled है — कभी नकली .parquet bytes नहीं।","Wrap a SELECT as a dbt model with source() placeholders, a schema.yml with name-suggested tests, and singular tests — ZIP ready to drop into a dbt project.":"SELECT को source() placeholders के साथ dbt model के रूप में लपेटें, name-सुझाए गए tests के साथ schema.yml, और singular tests — dbt project में डालने के लिए तैयार ZIP।","Turn Markdown/text notes into a PDF, a Word document and a slide deck in one ZIP. Headings become sections and slides; everything runs on this device.":"Markdown/text नोट्स को एक ZIP में PDF, Word document और slide deck में बदलें। Headings sections और slides बन जाते हैं; सब कुछ इस डिवाइस पर चलता है।","Extract definitions from your notes into Anki-ready flashcards and a multiple-choice quiz with answer key. Extractive and local — cards come from your text, nothing is invented.":"अपने नोट्स से परिभाषाएँ निकालकर Anki-तैयार flashcards और answer key के साथ multiple-choice quiz बनाएँ। Extractive और स्थानीय — cards आपके text से आते हैं, कुछ भी काल्पनिक नहीं।","Transcribe audio on this device with Whisper (model downloads only when you run it) and download SRT + VTT subtitles and a plain transcript in one ZIP. Audio is never uploaded.":"इस डिवाइस पर Whisper से audio transcribe करें (model केवल चलाने पर download होता है) और एक ZIP में SRT + VTT subtitles तथा plain transcript डाउनलोड करें। Audio कभी upload नहीं होता।","▶ Run pipeline":"▶ Pipeline चलाएँ","Run pipeline":"Pipeline चलाएँ","Guide →":"गाइड →","Guide":"गाइड","Copy link":"Link कॉपी करें","Link copied ✓":"Link कॉपी हो गया ✓","Open Résumé Builder →":"Résumé Builder खोलें →","No uploads":"कोई uploads नहीं","No sign-up":"कोई sign-up नहीं","Works offline":"Offline काम करता है","Sponsored":"प्रायोजित","Merge PDFs":"PDFs merge करें","Are these tools really free?":"क्या ये tools सच में मुफ़्त हैं?","Is Stackpile really free?":"क्या Stackpile सच में मुफ़्त है?","Are my files uploaded anywhere?":"क्या मेरी फ़ाइलें कहीं upload होती हैं?","1,000+ free tools + 52 one-click pipelines — documents, images, AI, data, business, career, money, study and more. No uploads, no account (BYOK AI only with your key).":"1,000+ मुफ़्त tools + 52 one-click pipelines — documents, images, AI, data, business, career, money, study और बहुत कुछ। कोई uploads नहीं, कोई account नहीं (BYOK AI केवल आपकी key के साथ)।","Full workbenches for photos, PDFs, data, code and agents — one tap away":"photos, PDFs, data, code और agents के लिए पूर्ण workbenches — एक tap दूर","Not a file job?":"फ़ाइल का काम नहीं है?","Workflow builder":"वर्कफ़्लो बिल्डर","100% on-device":"100% डिवाइस पर","AI only with your key":"AI केवल आपकी key के साथ"});
  Object.assign(PHRASES.te,{"Drop a CSV of items (item,type,length_m,width_m,height_m,quantity,rate) and download a BOQ pack: quantities, amounts at YOUR rates, estimate summary and README. Types: concrete, brick, plaster, tiles, paint, excavation, steel, generic. Blank rates stay blank and flagged - no invented market rates.":"వస్తువుల CSV (item,type,length_m,width_m,height_m,quantity,rate) ను వేసి BOQ ప్యాక్ డౌన్‌లోడ్ చేయండి: పరిమాణాలు, మీ రేట్ల వద్ద మొత్తాలు, అంచనా సారాంశం మరియు README. రకాలు: concrete, brick, plaster, tiles, paint, excavation, steel, generic. ఖాళీ రేట్లు ఖాళీగానే ఉండి ఫ్లాగ్ చేయబడతాయి - కల్పిత మార్కెట్ రేట్లు లేవు.","Drop a text/CSV file: first line the base CIDR (192.168.1.0/24), then name,hosts rows. Get a largest-first VLSM allocation with masks, ranges, waste and free space as CSV + report.":"టెక్స్ట్/CSV ఫైల్‌ను వేయండి: మొదటి లైన్‌లో బేస్ CIDR (192.168.1.0/24), తర్వాత name,hosts వరుసలు. మాస్క్‌లు, రేంజ్‌లు, వృథా మరియు ఖాళీ స్థలంతో పెద్దదాని నుంచి చిన్నదానికి VLSM కేటాయింపును CSV + నివేదికగా పొందండి.","Drop a load list (name,qty,watts, optional voltage/pf/length lines). Get demand load, design current, cable size, MCB rating and voltage-drop check as a report + CSV. Preliminary sizing only.":"లోడ్ జాబితాను (name,qty,watts, ఐచ్ఛిక voltage/pf/length లైన్‌లు) వేయండి. డిమాండ్ లోడ్, డిజైన్ కరెంట్, కేబుల్ సైజు, MCB రేటింగ్ మరియు వోల్టేజ్-డ్రాప్ తనిఖీని నివేదిక + CSV గా పొందండి. ప్రాథమిక సైజింగ్ మాత్రమే.","Profile the file, generate SodaCL checks, clean it, and download a ZIP: cleaned CSV, Snowflake DDL + COPY INTO, dbt source YAML and a profile report.":"ఫైల్‌ను ప్రొఫైల్ చేయండి, SodaCL తనిఖీలను రూపొందించండి, దానిని శుభ్రం చేయండి మరియు ZIP డౌన్‌లోడ్ చేయండి: శుభ్రం చేసిన CSV, Snowflake DDL + COPY INTO, dbt source YAML మరియు ప్రొఫైల్ నివేదిక.","Format a SELECT, map its upstream tables and output columns, and download a dbt pack: model SQL with source(), schema.yml with suggested tests, and a lineage/impact note.":"SELECT ను ఫార్మాట్ చేయండి, దాని అప్‌స్ట్రీమ్ టేబుల్‌లు మరియు అవుట్‌పుట్ కాలమ్‌లను మ్యాప్ చేయండి మరియు dbt ప్యాక్ డౌన్‌లోడ్ చేయండి: source() తో మోడల్ SQL, సూచించిన టెస్ట్‌లతో schema.yml మరియు లీనియేజ్/ఇంపాక్ట్ నోట్.","Drop target/manifest.json: get lineage, blast-radius ranking (most downstream models), untested/orphan models, and a docs ZIP — no dbt install needed.":"target/manifest.json ను వేయండి: లీనియేజ్, బ్లాస్ట్-రేడియస్ ర్యాంకింగ్ (అత్యధిక డౌన్‌స్ట్రీమ్ మోడల్‌లు), టెస్ట్ చేయని/అనాథ మోడల్‌లు మరియు docs ZIP పొందండి — dbt ఇన్‌స్టాల్ అవసరం లేదు.","Drop a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY export: credits by warehouse/day (or longest/queued queries), savings flags, and a PDF + Markdown report. Credits exact; money uses your rate.":"WAREHOUSE_METERING_HISTORY లేదా QUERY_HISTORY ఎక్స్‌పోర్ట్‌ను వేయండి: వేర్‌హౌస్/రోజు వారీగా క్రెడిట్‌లు (లేదా అత్యంత పొడవైన/క్యూలో ఉన్న క్వెరీలు), పొదుపు ఫ్లాగ్‌లు మరియు PDF + Markdown నివేదిక. క్రెడిట్‌లు ఖచ్చితం; డబ్బు మీ రేటును ఉపయోగిస్తుంది.","From a CREATE TABLE DDL or a CSV header: bronze (raw) / silver (typed, deduped) / gold DDL, three dbt models and SodaCL checks in one ZIP.":"CREATE TABLE DDL లేదా CSV హెడర్ నుంచి: bronze (raw) / silver (typed, deduped) / gold DDL, మూడు dbt మోడల్‌లు మరియు SodaCL తనిఖీలు ఒక ZIP లో.","Static-check a DAG file (retries, catchup, start_date, SLA, timeouts), explain its schedule in plain words, and download a hardening report + merge-by-hand snippets. The DAG is never executed.":"DAG ఫైల్‌ను స్టాటిక్‌గా తనిఖీ చేయండి (retries, catchup, start_date, SLA, timeouts), దాని షెడ్యూల్‌ను సాధారణ మాటల్లో వివరించండి మరియు హార్డెనింగ్ నివేదిక + చేతితో మెర్జ్ చేసే స్నిప్పెట్‌లను డౌన్‌లోడ్ చేయండి. DAG ఎప్పుడూ అమలు చేయబడదు.","Strip cookies and tokens from a HAR, rank the slowest APIs, and draft a vendor-ready ticket.":"HAR నుంచి కుకీలు మరియు టోకెన్‌లను తీసివేయండి, అత్యంత నెమ్మదైన API లను ర్యాంక్ చేయండి మరియు వెండర్‌కు సిద్ధంగా ఉన్న టికెట్‌ను రాయండి.","Group log errors, build a timeline, and draft a blameless postmortem with actions.":"లాగ్ లోపాలను సమూహం చేయండి, టైమ్‌లైన్‌ను నిర్మించండి మరియు చర్యలతో నిందలేని పోస్ట్‌మార్టమ్‌ను రాయండి.","Turn a git diff into a PR description, changelog entry and user release notes.":"git diff ను PR వివరణ, చారిత్రక మార్పుల నమోదు మరియు వినియోగదారు విడుదల నోట్స్‌గా మార్చండి.","Extract decisions and owners from notes, then draft standup and follow-up email.":"నోట్స్ నుంచి నిర్ణయాలు మరియు బాధ్యులను తీసి, తర్వాత స్టాండప్ మరియు ఫాలో-అప్ ఇమెయిల్‌ను రాయండి.","Compare two OpenAPI JSON specs, list breaking changes and a migration checklist with semver verdict.":"రెండు OpenAPI JSON స్పెక్‌లను పోల్చండి, బ్రేకింగ్ మార్పులు మరియు semver తీర్పుతో మైగ్రేషన్ చెక్‌లిస్ట్‌ను జాబితా చేయండి.","Rank bill services by share and produce a savings-checks report from your own bill data.":"బిల్లు సేవలను వాటా వారీగా ర్యాంక్ చేసి, మీ స్వంత బిల్లు డేటా నుంచి పొదుపు-తనిఖీల నివేదికను రూపొందించండి.","Compare two env/config files with secrets masked and generate a deploy checklist.":"రహస్యాలు మాస్క్ చేసి రెండు env/config ఫైల్‌లను పోల్చండి మరియు డిప్లాయ్ చెక్‌లిస్ట్‌ను రూపొందించండి.","Build a CycloneDX-style SBOM from package.json/requirements/pom and flag pinning and licence risks. No vulnerability database claim.":"package.json/requirements/pom నుంచి CycloneDX-శైలి SBOM ను నిర్మించి, పిన్నింగ్ మరియు లైసెన్స్ ప్రమాదాలను ఫ్లాగ్ చేయండి. దుర్బలత్వ డేటాబేస్ వాదన లేదు.","OCR every page on this device, read the tables, download a CSV.":"ఈ పరికరంలోనే ప్రతి పేజీని OCR చేయండి, టేబుల్‌లను చదవండి, CSV డౌన్‌లోడ్ చేయండి.","Take photos of pages (or upload them): edges are detected and straightened, the page is enhanced, OCR runs on this device, and you download a searchable PDF plus the text — and a CSV when a table is found.":"పేజీల ఫోటోలు తీయండి (లేదా వాటిని అప్‌లోడ్ చేయండి): అంచులు గుర్తించి సరిచేయబడతాయి, పేజీ మెరుగుపరచబడుతుంది, OCR ఈ పరికరంలోనే నడుస్తుంది మరియు మీరు శోధించదగిన PDF తో పాటు టెక్స్ట్‌ను — టేబుల్ దొరికినప్పుడు CSV ను డౌన్‌లోడ్ చేస్తారు.","Merge PDFs, compress, black out emails/phones/cards/PAN/Aadhaar, lock with a password.":"PDF లను మెర్జ్ చేయండి, కుదించండి, ఇమెయిల్‌లు/ఫోన్‌లు/కార్డులు/PAN/Aadhaar ను నల్లబరచండి, పాస్‌వర్డ్‌తో లాక్ చేయండి.","Extract invoice fields and line items to CSV and SQL. With your saved AI key the text goes directly to your provider; without a key it extracts locally on this device.":"ఇన్‌వాయిస్ ఫీల్డ్‌లు మరియు లైన్ వస్తువులను CSV మరియు SQL కు తీయండి. మీ సేవ్ చేసిన AI కీతో టెక్స్ట్ నేరుగా మీ ప్రొవైడర్‌కు వెళుతుంది; కీ లేకుండా ఇది ఈ పరికరంలోనే స్థానికంగా తీస్తుంది.","Shrink and convert the image, then wrap it in a tidy PDF page.":"చిత్రాన్ని తగ్గించి మార్చండి, తర్వాత దానిని చక్కని PDF పేజీలో చుట్టండి.","Open Résumé Builder Match & Pipelines: ATS check, weighted JD match, reorder-only tailoring, cover letter, export. Local by default; optional AI with your key.":"Résumé Builder Match & Pipelines తెరవండి: ATS తనిఖీ, బరువు వేసిన JD మ్యాచ్, క్రమం మార్చడం మాత్రమే చేసే టైలరింగ్, కవర్ లెటర్, ఎక్స్‌పోర్ట్. డిఫాల్ట్‌గా స్థానికం; మీ కీతో ఐచ్ఛిక AI.","Clean the CSV, chart the numbers, download a one-page PDF report.":"CSV ను శుభ్రం చేయండి, సంఖ్యలను చార్ట్ చేయండి, ఒక పేజీ PDF నివేదికను డౌన్‌లోడ్ చేయండి.","Drop a bank/UPI statement CSV: transactions are categorised (food, transport, bills, EMI…) and you get a cleaned CSV plus a spend summary. On-device — statements never upload.":"బ్యాంక్/UPI స్టేట్‌మెంట్ CSV ను వేయండి: లావాదేవీలు వర్గీకరించబడతాయి (food, transport, bills, EMI…) మరియు మీకు శుభ్రం చేసిన CSV తో పాటు ఖర్చు సారాంశం లభిస్తుంది. పరికరంలోనే — స్టేట్‌మెంట్‌లు ఎప్పుడూ అప్‌లోడ్ కావు.","Validate syntax, flag role and disposable addresses, remove duplicates, and download clean + rejected CSVs. No SMTP check is claimed.":"సింటాక్స్‌ను ధృవీకరించండి, role మరియు disposable చిరునామాలను ఫ్లాగ్ చేయండి, నకలులను తీసివేయండి మరియు శుభ్రమైన + తిరస్కరించిన CSV లను డౌన్‌లోడ్ చేయండి. SMTP తనిఖీ వాదించబడదు.","Pick the job description and your profile/résumé text: matched skills are listed honestly, then a cover letter, outreach email and application tracker are drafted from your words only.":"ఉద్యోగ వివరణ మరియు మీ ప్రొఫైల్/రెజ్యూమె టెక్స్ట్‌ను ఎంచుకోండి: సరిపోలిన నైపుణ్యాలు నిజాయితీగా జాబితా చేయబడతాయి, తర్వాత కవర్ లెటర్, ఔట్‌రీచ్ ఇమెయిల్ మరియు దరఖాస్తు ట్రాకర్ మీ మాటల నుంచి మాత్రమే రాయబడతాయి.","A details file (parties, purpose, term) becomes a mutual-NDA draft in Markdown + printable HTML with a signing checklist. A draft to review, not legal advice.":"వివరాల ఫైల్ (పక్షాలు, ఉద్దేశ్యం, కాలం) Markdown + ముద్రించదగిన HTML లో సంతకం చెక్‌లిస్ట్‌తో పరస్పర-NDA డ్రాఫ్ట్‌గా మారుతుంది. సమీక్షించడానికి డ్రాఫ్ట్, న్యాయ సలహా కాదు.","Turn a menu or price list into a printable poster with a QR code of the list, plus a clean price-sheet CSV. Print it, stick it, done.":"మెనూ లేదా ధర జాబితాను జాబితా QR కోడ్‌తో ముద్రించదగిన పోస్టర్‌గా, అలాగే శుభ్రమైన ధర-షీట్ CSV గా మార్చండి. ముద్రించండి, అతికించండి, పూర్తయింది.","Paste source lines (title, author, year, URL): get APA + MLA citations, an outline scaffold and a formatted assignment starter. Your words, structured.":"మూల లైన్‌లను (title, author, year, URL) అతికించండి: APA + MLA ఉల్లేఖనాలు, అవుట్‌లైన్ స్కాఫోల్డ్ మరియు ఫార్మాట్ చేసిన అసైన్‌మెంట్ స్టార్టర్ పొందండి. మీ మాటలు, నిర్మాణాత్మకంగా.","One photo becomes Instagram square/portrait, story, X, LinkedIn, OG share and YouTube thumbnail sizes — centre-cropped on-device, metadata stripped by re-encoding.":"ఒక ఫోటో Instagram square/portrait, story, X, LinkedIn, OG share మరియు YouTube thumbnail సైజులుగా మారుతుంది — పరికరంలోనే మధ్యలో క్రాప్ చేయబడుతుంది, మళ్లీ ఎన్‌కోడ్ చేయడం ద్వారా మెటాడేటా తీసివేయబడుతుంది.","Re-encode a screenshot to strip EXIF/metadata, compress it as JPEG, and make chat-friendly and document widths. Check the image for visible secrets first — this does not blur text.":"EXIF/metadata ను తీసివేయడానికి స్క్రీన్‌షాట్‌ను మళ్లీ ఎన్‌కోడ్ చేయండి, దానిని JPEG గా కుదించండి మరియు చాట్‌కు అనుకూలమైన మరియు డాక్యుమెంట్ వెడల్పులను చేయండి. ముందు కనిపించే రహస్యాల కోసం చిత్రాన్ని తనిఖీ చేయండి — ఇది టెక్స్ట్‌ను బ్లర్ చేయదు.","Drop a module spec (ports, clock, reset, vectors) and download a SystemVerilog RTL skeleton, self-checking testbench and checklist.":"మాడ్యూల్ స్పెక్‌ను (ports, clock, reset, vectors) వేసి SystemVerilog RTL అస్థిపంజరం, స్వీయ-తనిఖీ టెస్ట్‌బెంచ్ మరియు చెక్‌లిస్ట్‌ను డౌన్‌లోడ్ చేయండి.","Drop an STA report excerpt and get violations ranked by slack with a per-path fix checklist. SDC exceptions are flagged as candidates, never asserted.":"STA నివేదిక భాగాన్ని వేసి slack వారీగా ర్యాంక్ చేసిన ఉల్లంఘనలను ప్రతి పాత్‌కు పరిష్కార చెక్‌లిస్ట్‌తో పొందండి. SDC మినహాయింపులు అభ్యర్థులుగా ఫ్లాగ్ చేయబడతాయి, ఎప్పుడూ నొక్కి చెప్పబడవు.","Turn a batch of photos into one tidy A4 PDF album, one captioned photo per page, resized on this device. HEIC photos only work if your browser can decode them; very large batches are capped at 50 photos.":"ఫోటోల బ్యాచ్‌ను ఒక చక్కని A4 PDF ఆల్బమ్‌గా మార్చండి, ప్రతి పేజీకి శీర్షికతో ఒక ఫోటో, ఈ పరికరంలోనే పరిమాణం మార్చబడుతుంది. HEIC ఫోటోలు మీ బ్రౌజర్ వాటిని డీకోడ్ చేయగలిగితేనే పనిచేస్తాయి; చాలా పెద్ద బ్యాచ్‌లు 50 ఫోటోలకు పరిమితం.","Render every PDF page to a JPEG (about 150 dpi) and download them as one ZIP. Pages become pictures — text is no longer selectable in the images. Capped at 100 pages.":"ప్రతి PDF పేజీని JPEG గా (సుమారు 150 dpi) రెండర్ చేసి వాటిని ఒక ZIP గా డౌన్‌లోడ్ చేయండి. పేజీలు చిత్రాలుగా మారతాయి — చిత్రాలలో టెక్స్ట్ ఇక ఎంచుకోలేరు. 100 పేజీలకు పరిమితం.","Resize a batch of images to at most 1600 px on the long side, convert to JPEG and download one ZIP. Transparency becomes white; animated images keep only the first frame. Capped at 100 images.":"చిత్రాల బ్యాచ్‌ను పొడవైన వైపున గరిష్టంగా 1600 px కు పరిమాణం మార్చండి, JPEG కు మార్చండి మరియు ఒక ZIP డౌన్‌లోడ్ చేయండి. పారదర్శకత తెలుపుగా మారుతుంది; యానిమేటెడ్ చిత్రాలు మొదటి ఫ్రేమ్‌ను మాత్రమే ఉంచుతాయి. 100 చిత్రాలకు పరిమితం.","Add a typed signature (you choose the text, page and corner), flatten form fields so they cannot be edited, then lock the PDF with a password. A typed signature is visual only — it is not a cryptographic digital signature and proves nothing about who signed.":"టైప్ చేసిన సంతకాన్ని జోడించండి (మీరు టెక్స్ట్, పేజీ మరియు మూలను ఎంచుకుంటారు), ఫారం ఫీల్డ్‌లను సవరించలేనంతగా చదును చేయండి, తర్వాత PDF ను పాస్‌వర్డ్‌తో లాక్ చేయండి. టైప్ చేసిన సంతకం దృశ్యం మాత్రమే — ఇది క్రిప్టోగ్రాఫిక్ డిజిటల్ సంతకం కాదు మరియు ఎవరు సంతకం చేశారో నిరూపించదు.","Split a PDF at its top-level bookmarks (the sidebar outline) into one named PDF per section, downloaded as a ZIP. If the PDF has no bookmarks this cannot run — headings that merely look like chapters are not detected.":"PDF ను దాని అగ్ర-స్థాయి బుక్‌మార్క్‌ల వద్ద (సైడ్‌బార్ అవుట్‌లైన్) ప్రతి విభాగానికి ఒక పేరున్న PDF గా విభజించి, ZIP గా డౌన్‌లోడ్ చేయండి. PDF కు బుక్‌మార్క్‌లు లేకపోతే ఇది నడవదు — అధ్యాయాలలా కనిపించే శీర్షికలు మాత్రమే గుర్తించబడవు.","Centre-crop one photo to 35×45 mm and tile copies on an A4 sheet ready to print at 100% scale. No face detection, background removal or official-spec check — you must confirm the photo meets your authority's rules.":"ఒక ఫోటోను 35×45 mm కు మధ్యలో క్రాప్ చేసి, 100% స్కేల్‌లో ముద్రించడానికి సిద్ధంగా A4 షీట్‌పై కాపీలను టైల్ చేయండి. ముఖ గుర్తింపు, నేపథ్య తొలగింపు లేదా అధికారిక-స్పెక్ తనిఖీ లేదు — ఫోటో మీ అధికార సంస్థ నియమాలకు సరిపోతుందని మీరే ధృవీకరించాలి.","Key out a plain/white background on this device (colour key, not AI — busy backgrounds: use AI Background Removal), fit Amazon/Shopify/eBay/Etsy sizes, download one ZIP.":"ఈ పరికరంలోనే సాధారణ/తెలుపు నేపథ్యాన్ని తీసివేయండి (colour key, AI కాదు — రద్దీ నేపథ్యాలు: AI Background Removal వాడండి), Amazon/Shopify/eBay/Etsy సైజులకు సరిపోయేలా చేయండి, ఒక ZIP డౌన్‌లోడ్ చేయండి.","Favicons, apple-touch and Android icons, a 1200×630 OG image, web manifest and the HTML snippet — one ZIP, on this device.":"Favicons, apple-touch మరియు Android ఐకాన్‌లు, 1200×630 OG చిత్రం, web manifest మరియు HTML స్నిప్పెట్ — ఒక ZIP, ఈ పరికరంలోనే.","Read the first sheet, clean it, chart and pivot the numbers, download a PDF report plus the cleaned CSV.":"మొదటి షీట్‌ను చదవండి, దానిని శుభ్రం చేయండి, సంఖ్యలను చార్ట్ మరియు pivot చేయండి, PDF నివేదికతో పాటు శుభ్రం చేసిన CSV ను డౌన్‌లోడ్ చేయండి.","Merge several Excel/CSV files (columns matched by header name), drop duplicate rows, download the merged CSV and a summary.":"అనేక Excel/CSV ఫైల్‌లను మెర్జ్ చేయండి (కాలమ్‌లు హెడర్ పేరుతో సరిపోల్చబడతాయి), నకిలీ వరుసలను తీసివేయండి, మెర్జ్ చేసిన CSV మరియు సారాంశాన్ని డౌన్‌లోడ్ చేయండి.","Extract date, vendor and total from each receipt PDF/image on this device, total by vendor and month, download an expense XLSX + CSV. Check every total before claiming.":"ఈ పరికరంలోనే ప్రతి రసీదు PDF/చిత్రం నుంచి తేదీ, వెండర్ మరియు మొత్తాన్ని తీయండి, వెండర్ మరియు నెల వారీగా మొత్తం చేయండి, ఖర్చు XLSX + CSV డౌన్‌లోడ్ చేయండి. క్లెయిమ్ చేసే ముందు ప్రతి మొత్తాన్ని తనిఖీ చేయండి.","Summarise outward invoices into B2B/B2C and rate-wise totals with duplicate, GSTIN and cross-foot flags, plus a filing checklist. Summary only — not the portal JSON.":"బయటి ఇన్‌వాయిస్‌లను B2B/B2C మరియు రేటు వారీ మొత్తాలుగా నకిలీ, GSTIN మరియు cross-foot ఫ్లాగ్‌లతో, అలాగే ఫైలింగ్ చెక్‌లిస్ట్‌తో సంగ్రహించండి. సారాంశం మాత్రమే — పోర్టల్ JSON కాదు.","Infer a JSON Schema from your file, generate deterministic mock rows, and get Postgres + Snowflake DDL — packed in one ZIP, on this device.":"మీ ఫైల్ నుంచి JSON Schema ను ఊహించండి, నిర్ణయాత్మక mock వరుసలను రూపొందించండి మరియు Postgres + Snowflake DDL పొందండి — ఒక ZIP లో ప్యాక్ చేయబడింది, ఈ పరికరంలోనే.","Profile the CSV (nulls, duplicates, inferred types), export typed data and SQL DDL with a DQ report. No Parquet writer is bundled, so typed NDJSON is included and labelled — never fake .parquet bytes.":"CSV ను ప్రొఫైల్ చేయండి (nulls, duplicates, inferred types), DQ నివేదికతో typed డేటా మరియు SQL DDL ను ఎక్స్‌పోర్ట్ చేయండి. Parquet writer చేర్చబడలేదు, కాబట్టి typed NDJSON చేర్చి లేబుల్ చేయబడుతుంది — ఎప్పుడూ నకిలీ .parquet bytes కాదు.","Wrap a SELECT as a dbt model with source() placeholders, a schema.yml with name-suggested tests, and singular tests — ZIP ready to drop into a dbt project.":"SELECT ను source() placeholders తో dbt మోడల్‌గా, పేరు-సూచించిన టెస్ట్‌లతో schema.yml మరియు singular tests తో చుట్టండి — dbt ప్రాజెక్ట్‌లో వేయడానికి ZIP సిద్ధం.","Turn Markdown/text notes into a PDF, a Word document and a slide deck in one ZIP. Headings become sections and slides; everything runs on this device.":"Markdown/text నోట్స్‌ను PDF, Word డాక్యుమెంట్ మరియు స్లైడ్ డెక్‌గా ఒక ZIP లో మార్చండి. శీర్షికలు విభాగాలు మరియు స్లైడ్‌లుగా మారతాయి; అన్నీ ఈ పరికరంలోనే నడుస్తాయి.","Extract definitions from your notes into Anki-ready flashcards and a multiple-choice quiz with answer key. Extractive and local — cards come from your text, nothing is invented.":"మీ నోట్స్ నుంచి నిర్వచనాలను Anki-సిద్ధ ఫ్లాష్‌కార్డులు మరియు సమాధాన కీతో బహుళ-ఎంపిక క్విజ్‌గా తీయండి. సంగ్రహాత్మకం మరియు స్థానికం — కార్డులు మీ టెక్స్ట్ నుంచి వస్తాయి, ఏదీ కల్పించబడదు.","Transcribe audio on this device with Whisper (model downloads only when you run it) and download SRT + VTT subtitles and a plain transcript in one ZIP. Audio is never uploaded.":"ఈ పరికరంలోనే Whisper తో ఆడియోను లిప్యంతరీకరించండి (మీరు నడిపినప్పుడే మోడల్ డౌన్‌లోడ్ అవుతుంది) మరియు SRT + VTT ఉపశీర్షికలు మరియు సాధారణ లిపిని ఒక ZIP లో డౌన్‌లోడ్ చేయండి. ఆడియో ఎప్పుడూ అప్‌లోడ్ కాదు.","▶ Run pipeline":"▶ పైప్‌లైన్ నడపండి","Run pipeline":"పైప్‌లైన్ నడపండి","Guide →":"గైడ్ →","Guide":"గైడ్","Copy link":"లింక్ కాపీ చేయండి","Link copied ✓":"లింక్ కాపీ అయింది ✓","Open Résumé Builder →":"Résumé Builder తెరవండి →","No uploads":"అప్‌లోడ్‌లు లేవు","No sign-up":"సైన్-అప్ లేదు","Works offline":"ఆఫ్‌లైన్ పనిచేస్తుంది","Sponsored":"ప్రాయోజితం","Merge PDFs":"PDF లను మెర్జ్ చేయండి","Are these tools really free?":"ఈ టూల్స్ నిజంగా ఉచితమా?","Is Stackpile really free?":"Stackpile నిజంగా ఉచితమా?","Are my files uploaded anywhere?":"నా ఫైల్‌లు ఎక్కడైనా అప్‌లోడ్ అవుతాయా?","1,000+ free tools + 52 one-click pipelines — documents, images, AI, data, business, career, money, study and more. No uploads, no account (BYOK AI only with your key).":"1,000+ ఉచిత టూల్స్ + 52 ఒక-క్లిక్ పైప్‌లైన్‌లు — డాక్యుమెంట్లు, చిత్రాలు, AI, డేటా, వ్యాపారం, కెరీర్, డబ్బు, చదువు మరియు మరిన్ని. అప్‌లోడ్‌లు లేవు, ఖాతా లేదు (BYOK AI మీ కీతో మాత్రమే).","Full workbenches for photos, PDFs, data, code and agents — one tap away":"ఫోటోలు, PDF లు, డేటా, కోడ్ మరియు ఏజెంట్ల కోసం పూర్తి వర్క్‌బెంచ్‌లు — ఒక ట్యాప్ దూరంలో","Not a file job?":"ఫైల్ పని కాదా?","Workflow builder":"వర్క్‌ఫ్లో బిల్డర్","100% on-device":"100% పరికరంలోనే","AI only with your key":"AI మీ కీతో మాత్రమే"});
  Object.assign(PHRASES.es,{"Drop a CSV of items (item,type,length_m,width_m,height_m,quantity,rate) and download a BOQ pack: quantities, amounts at YOUR rates, estimate summary and README. Types: concrete, brick, plaster, tiles, paint, excavation, steel, generic. Blank rates stay blank and flagged - no invented market rates.":"Suelta un CSV de elementos (item,type,length_m,width_m,height_m,quantity,rate) y descarga un paquete BOQ: cantidades, importes con TUS tarifas, resumen de la estimación y README. Tipos: concrete, brick, plaster, tiles, paint, excavation, steel, generic. Las tarifas en blanco quedan en blanco y marcadas - sin tarifas de mercado inventadas.","Drop a text/CSV file: first line the base CIDR (192.168.1.0/24), then name,hosts rows. Get a largest-first VLSM allocation with masks, ranges, waste and free space as CSV + report.":"Suelta un archivo de texto/CSV: primera línea el CIDR base (192.168.1.0/24), luego filas name,hosts. Obtén una asignación VLSM de mayor a menor con máscaras, rangos, desperdicio y espacio libre como CSV + informe.","Drop a load list (name,qty,watts, optional voltage/pf/length lines). Get demand load, design current, cable size, MCB rating and voltage-drop check as a report + CSV. Preliminary sizing only.":"Suelta una lista de cargas (name,qty,watts, líneas opcionales voltage/pf/length). Obtén carga de demanda, corriente de diseño, tamaño de cable, calibre del MCB y comprobación de caída de tensión como informe + CSV. Solo dimensionamiento preliminar.","Profile the file, generate SodaCL checks, clean it, and download a ZIP: cleaned CSV, Snowflake DDL + COPY INTO, dbt source YAML and a profile report.":"Perfila el archivo, genera comprobaciones SodaCL, límpialo y descarga un ZIP: CSV limpio, DDL de Snowflake + COPY INTO, YAML de origen de dbt y un informe de perfil.","Format a SELECT, map its upstream tables and output columns, and download a dbt pack: model SQL with source(), schema.yml with suggested tests, and a lineage/impact note.":"Formatea un SELECT, mapea sus tablas de origen y columnas de salida, y descarga un paquete dbt: SQL del modelo con source(), schema.yml con pruebas sugeridas y una nota de linaje/impacto.","Drop target/manifest.json: get lineage, blast-radius ranking (most downstream models), untested/orphan models, and a docs ZIP — no dbt install needed.":"Suelta target/manifest.json: obtén el linaje, la clasificación por radio de impacto (modelos con más descendientes), modelos sin pruebas/huérfanos y un ZIP de documentación — sin necesidad de instalar dbt.","Drop a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY export: credits by warehouse/day (or longest/queued queries), savings flags, and a PDF + Markdown report. Credits exact; money uses your rate.":"Suelta una exportación de WAREHOUSE_METERING_HISTORY o QUERY_HISTORY: créditos por warehouse/día (o las consultas más largas/en cola), avisos de ahorro y un informe en PDF + Markdown. Créditos exactos; el dinero usa tu tarifa.","From a CREATE TABLE DDL or a CSV header: bronze (raw) / silver (typed, deduped) / gold DDL, three dbt models and SodaCL checks in one ZIP.":"A partir de un DDL CREATE TABLE o un encabezado CSV: DDL bronze (raw) / silver (tipado, sin duplicados) / gold, tres modelos dbt y comprobaciones SodaCL en un ZIP.","Static-check a DAG file (retries, catchup, start_date, SLA, timeouts), explain its schedule in plain words, and download a hardening report + merge-by-hand snippets. The DAG is never executed.":"Revisa estáticamente un archivo DAG (retries, catchup, start_date, SLA, timeouts), explica su programación en palabras sencillas y descarga un informe de endurecimiento + fragmentos para fusionar a mano. El DAG nunca se ejecuta.","Strip cookies and tokens from a HAR, rank the slowest APIs, and draft a vendor-ready ticket.":"Elimina cookies y tokens de un HAR, clasifica las API más lentas y redacta un ticket listo para el proveedor.","Group log errors, build a timeline, and draft a blameless postmortem with actions.":"Agrupa errores de registro, crea una línea de tiempo y redacta un postmortem sin culpas con acciones.","Turn a git diff into a PR description, changelog entry and user release notes.":"Convierte un diff de git en una descripción de PR, una entrada de changelog y notas de lanzamiento para usuarios.","Extract decisions and owners from notes, then draft standup and follow-up email.":"Extrae decisiones y responsables de las notas, luego redacta el standup y el correo de seguimiento.","Compare two OpenAPI JSON specs, list breaking changes and a migration checklist with semver verdict.":"Compara dos especificaciones OpenAPI JSON, enumera los cambios incompatibles y una lista de verificación de migración con veredicto semver.","Rank bill services by share and produce a savings-checks report from your own bill data.":"Clasifica los servicios de la factura por participación y genera un informe de comprobaciones de ahorro a partir de los datos de tu propia factura.","Compare two env/config files with secrets masked and generate a deploy checklist.":"Compara dos archivos env/config con secretos enmascarados y genera una lista de verificación de despliegue.","Build a CycloneDX-style SBOM from package.json/requirements/pom and flag pinning and licence risks. No vulnerability database claim.":"Crea un SBOM estilo CycloneDX desde package.json/requirements/pom y marca riesgos de fijación de versiones y licencias. Sin afirmar una base de datos de vulnerabilidades.","OCR every page on this device, read the tables, download a CSV.":"OCR de cada página en este dispositivo, lee las tablas, descarga un CSV.","Take photos of pages (or upload them): edges are detected and straightened, the page is enhanced, OCR runs on this device, and you download a searchable PDF plus the text — and a CSV when a table is found.":"Haz fotos de páginas (o súbelas): se detectan y enderezan los bordes, se mejora la página, el OCR se ejecuta en este dispositivo y descargas un PDF con búsqueda más el texto — y un CSV cuando se encuentra una tabla.","Merge PDFs, compress, black out emails/phones/cards/PAN/Aadhaar, lock with a password.":"Fusiona PDF, comprime, oculta correos/teléfonos/tarjetas/PAN/Aadhaar, bloquea con contraseña.","Extract invoice fields and line items to CSV and SQL. With your saved AI key the text goes directly to your provider; without a key it extracts locally on this device.":"Extrae campos de factura y líneas a CSV y SQL. Con tu clave de IA guardada, el texto va directamente a tu proveedor; sin clave, se extrae localmente en este dispositivo.","Shrink and convert the image, then wrap it in a tidy PDF page.":"Reduce y convierte la imagen, luego envuélvela en una página PDF ordenada.","Open Résumé Builder Match & Pipelines: ATS check, weighted JD match, reorder-only tailoring, cover letter, export. Local by default; optional AI with your key.":"Abre Résumé Builder Match & Pipelines: comprobación ATS, coincidencia ponderada con la descripción del puesto, adaptación solo reordenando, carta de presentación, exportación. Local por defecto; IA opcional con tu clave.","Clean the CSV, chart the numbers, download a one-page PDF report.":"Limpia el CSV, grafica los números, descarga un informe PDF de una página.","Drop a bank/UPI statement CSV: transactions are categorised (food, transport, bills, EMI…) and you get a cleaned CSV plus a spend summary. On-device — statements never upload.":"Suelta un CSV de extracto bancario/UPI: las transacciones se categorizan (comida, transporte, facturas, EMI…) y obtienes un CSV limpio más un resumen de gastos. En el dispositivo — los extractos nunca se suben.","Validate syntax, flag role and disposable addresses, remove duplicates, and download clean + rejected CSVs. No SMTP check is claimed.":"Valida la sintaxis, marca direcciones por rol y desechables, elimina duplicados y descarga CSV limpios + rechazados. No se afirma ninguna comprobación SMTP.","Pick the job description and your profile/résumé text: matched skills are listed honestly, then a cover letter, outreach email and application tracker are drafted from your words only.":"Elige la descripción del puesto y tu perfil/texto de currículum: las habilidades coincidentes se enumeran con honestidad, luego se redactan una carta de presentación, un correo de contacto y un seguimiento de solicitud solo a partir de tus palabras.","A details file (parties, purpose, term) becomes a mutual-NDA draft in Markdown + printable HTML with a signing checklist. A draft to review, not legal advice.":"Un archivo de detalles (partes, propósito, plazo) se convierte en un borrador de NDA mutuo en Markdown + HTML imprimible con una lista de verificación de firma. Un borrador para revisar, no asesoramiento legal.","Turn a menu or price list into a printable poster with a QR code of the list, plus a clean price-sheet CSV. Print it, stick it, done.":"Convierte un menú o lista de precios en un póster imprimible con un código QR de la lista, más un CSV limpio de precios. Imprímelo, pégalo, listo.","Paste source lines (title, author, year, URL): get APA + MLA citations, an outline scaffold and a formatted assignment starter. Your words, structured.":"Pega líneas de fuentes (title, author, year, URL): obtén citas APA + MLA, un esquema y un inicio de tarea formateado. Tus palabras, estructuradas.","One photo becomes Instagram square/portrait, story, X, LinkedIn, OG share and YouTube thumbnail sizes — centre-cropped on-device, metadata stripped by re-encoding.":"Una foto se convierte en tamaños cuadrado/vertical de Instagram, historia, X, LinkedIn, OG para compartir y miniatura de YouTube — recortada al centro en el dispositivo, metadatos eliminados al recodificar.","Re-encode a screenshot to strip EXIF/metadata, compress it as JPEG, and make chat-friendly and document widths. Check the image for visible secrets first — this does not blur text.":"Recodifica una captura de pantalla para eliminar EXIF/metadatos, comprímela como JPEG y crea anchos aptos para chat y documentos. Primero revisa si la imagen tiene secretos visibles — esto no difumina el texto.","Drop a module spec (ports, clock, reset, vectors) and download a SystemVerilog RTL skeleton, self-checking testbench and checklist.":"Suelta una especificación de módulo (ports, clock, reset, vectors) y descarga un esqueleto RTL SystemVerilog, un testbench autocomprobable y una lista de verificación.","Drop an STA report excerpt and get violations ranked by slack with a per-path fix checklist. SDC exceptions are flagged as candidates, never asserted.":"Suelta un extracto de informe STA y obtén las violaciones clasificadas por slack con una lista de corrección por ruta. Las excepciones SDC se marcan como candidatas, nunca se afirman.","Turn a batch of photos into one tidy A4 PDF album, one captioned photo per page, resized on this device. HEIC photos only work if your browser can decode them; very large batches are capped at 50 photos.":"Convierte un lote de fotos en un álbum PDF A4 ordenado, una foto con pie por página, redimensionadas en este dispositivo. Las fotos HEIC solo funcionan si tu navegador puede decodificarlas; los lotes muy grandes están limitados a 50 fotos.","Render every PDF page to a JPEG (about 150 dpi) and download them as one ZIP. Pages become pictures — text is no longer selectable in the images. Capped at 100 pages.":"Renderiza cada página PDF a JPEG (unos 150 dpi) y descárgalas como un ZIP. Las páginas se vuelven imágenes — el texto ya no se puede seleccionar en las imágenes. Limitado a 100 páginas.","Resize a batch of images to at most 1600 px on the long side, convert to JPEG and download one ZIP. Transparency becomes white; animated images keep only the first frame. Capped at 100 images.":"Redimensiona un lote de imágenes a un máximo de 1600 px en el lado largo, convierte a JPEG y descarga un ZIP. La transparencia se vuelve blanca; las imágenes animadas conservan solo el primer fotograma. Limitado a 100 imágenes.","Add a typed signature (you choose the text, page and corner), flatten form fields so they cannot be edited, then lock the PDF with a password. A typed signature is visual only — it is not a cryptographic digital signature and proves nothing about who signed.":"Añade una firma escrita (tú eliges el texto, la página y la esquina), aplana los campos de formulario para que no se puedan editar y luego bloquea el PDF con contraseña. Una firma escrita es solo visual — no es una firma digital criptográfica y no prueba quién firmó.","Split a PDF at its top-level bookmarks (the sidebar outline) into one named PDF per section, downloaded as a ZIP. If the PDF has no bookmarks this cannot run — headings that merely look like chapters are not detected.":"Divide un PDF por sus marcadores de nivel superior (el esquema de la barra lateral) en un PDF con nombre por sección, descargados como ZIP. Si el PDF no tiene marcadores, esto no puede ejecutarse — los encabezados que solo parecen capítulos no se detectan.","Centre-crop one photo to 35×45 mm and tile copies on an A4 sheet ready to print at 100% scale. No face detection, background removal or official-spec check — you must confirm the photo meets your authority's rules.":"Recorta al centro una foto a 35×45 mm y coloca copias en mosaico en una hoja A4 lista para imprimir al 100% de escala. Sin detección de rostros, eliminación de fondo ni comprobación de especificaciones oficiales — debes confirmar que la foto cumple las normas de tu autoridad.","Key out a plain/white background on this device (colour key, not AI — busy backgrounds: use AI Background Removal), fit Amazon/Shopify/eBay/Etsy sizes, download one ZIP.":"Elimina un fondo liso/blanco en este dispositivo (clave de color, no IA — fondos complejos: usa AI Background Removal), ajusta a tamaños de Amazon/Shopify/eBay/Etsy, descarga un ZIP.","Favicons, apple-touch and Android icons, a 1200×630 OG image, web manifest and the HTML snippet — one ZIP, on this device.":"Favicons, iconos apple-touch y Android, una imagen OG de 1200×630, manifiesto web y el fragmento HTML — un ZIP, en este dispositivo.","Read the first sheet, clean it, chart and pivot the numbers, download a PDF report plus the cleaned CSV.":"Lee la primera hoja, límpiala, grafica y pivota los números, descarga un informe PDF más el CSV limpio.","Merge several Excel/CSV files (columns matched by header name), drop duplicate rows, download the merged CSV and a summary.":"Fusiona varios archivos Excel/CSV (columnas coincidentes por nombre de encabezado), elimina filas duplicadas, descarga el CSV fusionado y un resumen.","Extract date, vendor and total from each receipt PDF/image on this device, total by vendor and month, download an expense XLSX + CSV. Check every total before claiming.":"Extrae fecha, proveedor y total de cada PDF/imagen de recibo en este dispositivo, suma por proveedor y mes, descarga un XLSX de gastos + CSV. Revisa cada total antes de reclamar.","Summarise outward invoices into B2B/B2C and rate-wise totals with duplicate, GSTIN and cross-foot flags, plus a filing checklist. Summary only — not the portal JSON.":"Resume las facturas emitidas en totales B2B/B2C y por tarifa con avisos de duplicados, GSTIN y sumas cruzadas, más una lista de verificación de presentación. Solo resumen — no el JSON del portal.","Infer a JSON Schema from your file, generate deterministic mock rows, and get Postgres + Snowflake DDL — packed in one ZIP, on this device.":"Infiere un JSON Schema de tu archivo, genera filas simuladas deterministas y obtén DDL de Postgres + Snowflake — todo en un ZIP, en este dispositivo.","Profile the CSV (nulls, duplicates, inferred types), export typed data and SQL DDL with a DQ report. No Parquet writer is bundled, so typed NDJSON is included and labelled — never fake .parquet bytes.":"Perfila el CSV (nulos, duplicados, tipos inferidos), exporta datos tipados y DDL SQL con un informe DQ. No se incluye escritor Parquet, así que se incluye NDJSON tipado y etiquetado — nunca bytes .parquet falsos.","Wrap a SELECT as a dbt model with source() placeholders, a schema.yml with name-suggested tests, and singular tests — ZIP ready to drop into a dbt project.":"Envuelve un SELECT como modelo dbt con marcadores source(), un schema.yml con pruebas sugeridas por nombre y pruebas singulares — ZIP listo para colocar en un proyecto dbt.","Turn Markdown/text notes into a PDF, a Word document and a slide deck in one ZIP. Headings become sections and slides; everything runs on this device.":"Convierte notas Markdown/texto en un PDF, un documento Word y una presentación en un ZIP. Los encabezados se vuelven secciones y diapositivas; todo se ejecuta en este dispositivo.","Extract definitions from your notes into Anki-ready flashcards and a multiple-choice quiz with answer key. Extractive and local — cards come from your text, nothing is invented.":"Extrae definiciones de tus notas en tarjetas listas para Anki y un cuestionario de opción múltiple con clave de respuestas. Extractivo y local — las tarjetas vienen de tu texto, nada se inventa.","Transcribe audio on this device with Whisper (model downloads only when you run it) and download SRT + VTT subtitles and a plain transcript in one ZIP. Audio is never uploaded.":"Transcribe audio en este dispositivo con Whisper (el modelo se descarga solo cuando lo ejecutas) y descarga subtítulos SRT + VTT y una transcripción simple en un ZIP. El audio nunca se sube.","▶ Run pipeline":"▶ Ejecutar pipeline","Run pipeline":"Ejecutar pipeline","Guide →":"Guía →","Guide":"Guía","Copy link":"Copiar enlace","Link copied ✓":"Enlace copiado ✓","Open Résumé Builder →":"Abrir Résumé Builder →","No uploads":"Sin subidas","No sign-up":"Sin registro","Works offline":"Funciona sin conexión","Sponsored":"Patrocinado","Merge PDFs":"Fusionar PDF","Are these tools really free?":"¿Estas herramientas son realmente gratuitas?","Is Stackpile really free?":"¿Stackpile es realmente gratuito?","Are my files uploaded anywhere?":"¿Mis archivos se suben a algún lugar?","1,000+ free tools + 52 one-click pipelines — documents, images, AI, data, business, career, money, study and more. No uploads, no account (BYOK AI only with your key).":"Más de 1,000 herramientas gratuitas + 52 pipelines de un clic — documentos, imágenes, IA, datos, negocios, carrera, dinero, estudio y más. Sin subidas, sin cuenta (IA BYOK solo con tu clave).","Full workbenches for photos, PDFs, data, code and agents — one tap away":"Bancos de trabajo completos para fotos, PDF, datos, código y agentes — a un toque de distancia","Not a file job?":"¿No es un trabajo con archivos?","Workflow builder":"Creador de flujos de trabajo","100% on-device":"100% en el dispositivo","AI only with your key":"IA solo con tu clave"});

  /* ---- cache (memory + localStorage, page text only) ---- */
  var memCache = new Map();
  function cacheGet(lang, text) {
    var k = lang + "|" + text;
    if (memCache.has(k)) return memCache.get(k);
    return null;
  }
  function cacheSet(lang, text, value) {
    if (value === text) return; /* identity = model gave up; retry next time */
    if (memCache.size >= CACHE_MAX) memCache.delete(memCache.keys().next().value);
    memCache.set(lang + "|" + text, value);
    schedulePersist();
  }
  var persistTimer = 0, lastPersist = 0;
  /* Persist at most every 10 s: stringifying ~1.5 MB every 800 ms
     during a long run was main-thread jank on the owner's phone. */
  function schedulePersist(force) {
    if (typeof localStorage === "undefined" || persistTimer) return;
    var wait = force ? 0 : Math.max(800, 10000 - (Date.now() - lastPersist));
    persistTimer = setTimeout(function () {
      persistTimer = 0; lastPersist = Date.now();
      try {
        var obj = {}, bytes = 0;
        memCache.forEach(function (v, k) {
          bytes += k.length + String(v).length;
          if (bytes < 1500000) obj[k] = v; /* stay under localStorage quota */
        });
        localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
      } catch (e) { /* quota: cache is best-effort */ }
    }, wait);
  }
  function loadPersisted() {
    if (typeof localStorage === "undefined") return;
    try {
      var obj = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
      Object.keys(obj).slice(0, CACHE_MAX).forEach(function (k) { memCache.set(k, obj[k]); });
    } catch (e) { /* ignore */ }
  }

  /* ---- engines ---- */
  function dictTranslate(text, lang) {
    var d = PHRASES[lang];
    if (!d) return null;
    var t = text.trim();
    return d[t] ? text.replace(t, d[t]) : null;
  }

  var chromeTranslators = {}; // lang -> Promise<translator|null>
  function chromeTranslator(lang) {
    if (chromeTranslators[lang]) return chromeTranslators[lang];
    chromeTranslators[lang] = (async function () {
      if (typeof global.Translator === "undefined") return null;
      try {
        var opts = { sourceLanguage: "en", targetLanguage: lang };
        var avail = await global.Translator.availability(opts);
        if (avail === "unavailable") return null;
        /* 'downloadable' needs a user gesture: language pick is one,
           so create() here is allowed and fetches the pack once. */
        return await global.Translator.create(opts);
      } catch (e) { return null; }
    })();
    /* Never cache a failure: availability can change (pack download,
       user gesture, policy), so the next language pick retries. */
    chromeTranslators[lang].then(function (t) {
      if (!t) delete chromeTranslators[lang];
    });
    return chromeTranslators[lang];
  }

  /* Returns {engine, translate(text)->Promise<string|null>} */
  function withTimeout(promise, ms) {
    return Promise.race([promise,
      new Promise(function (res) { setTimeout(function () { res(null); }, ms); })]);
  }
  async function pickEngine(lang) {
    /* Engine pick must always resolve: a hung availability/create
       left "translating…" on screen indefinitely. */
    var t = await withTimeout(chromeTranslator(lang), 8000);
    if (t) {
      return {
        engine: "chrome-translator-api",
        translate: async function (text) {
          var pieces = chunk(text);
          var out = [];
          for (var i = 0; i < pieces.length; i++) out.push(await t.translate(pieces[i]));
          return out.join("");
        }
      };
    }
    var berg = global.StackpileBergamot;
    if (berg && typeof berg.translateBatch === "function" && berg.MODELS && berg.MODELS[lang]) {
      /* Consent + lazy download (~20-25 MB, ja ~64 MB) happens here,
         only because the visitor picked this language. Declining
         falls through to the dictionary, honestly labelled. */
      var ready = false;
      try { ready = await withTimeout(berg.ensure(lang), 180000); } catch (e) { ready = false; }
      if (ready) {
        return {
          engine: "bergamot-wasm",
          translate: async function (text) {
            var pieces = chunk(text);
            var r = await berg.translateBatch(pieces, "en", lang);
            if (!r || r.some(function (x) { return !x; })) return null;
            return r.join("");
          },
          translateBatch: async function (texts) {
            var jobs = texts.map(function (t) { return chunk(t); });
            var flat = [], owners = [];
            jobs.forEach(function (pieces, i) { pieces.forEach(function (pc) { flat.push(pc); owners.push(i); }); });
            var r = await berg.translateBatch(flat, "en", lang);
            var out = texts.map(function () { return ""; });
            var bad = {};
            (r || []).forEach(function (x, i) { if (x) out[owners[i]] += x; else bad[owners[i]] = 1; });
            return out.map(function (x, i) { return bad[i] ? null : x; });
          }
        };
      }
    }
    return { engine: "dictionary", translate: async function () { return null; } };
  }

  function keepSpace(src, out) {
    var lead = (String(src).match(/^\s*/) || [""])[0];
    var trail = (String(src).match(/\s*$/) || [""])[0];
    return lead + String(out).trim() + trail;
  }
  async function translateText(text, lang, engine) {
    if (lang === "en" || !isTranslatable(text)) return text;
    var hit = cacheGet(lang, text);
    if (hit !== null) return hit;
    var dict = dictTranslate(text, lang);
    if (dict !== null) { cacheSet(lang, text, dict); return dict; }
    var p = protect(text);
    /* If masking left no letters, nothing to translate. */
    if (!/[A-Za-z]{2,}/.test(p.masked.replace(/⟦\d+⟧/g, ""))) return text;
    var raw = null;
    try { raw = await engine.translate(p.masked); } catch (e) { raw = null; }
    /* Placeholder lost/mangled by the model: retry once unmasked
       rather than showing ⟦0⟧ or leaving the whole string English. */
    if (raw && p.kept.length && !/⟦\s*0\s*⟧|【\s*0\s*】/.test(raw)) {
      try { raw = await engine.translate(text); p = { kept: [] }; } catch (e) {}
    }
    if (!raw) return text; // honest fallback: leave English, never blank
    var out = keepSpace(text, restore(raw, p.kept));
    cacheSet(lang, text, out);
    return out;
  }

  /* ---- DOM walk: text nodes + attributes, dynamic subtrees ---- */
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var originals = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var attrOriginals = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var ownWrites = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var ownAttrWrites = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  function chromeDict(lang) {
    return (typeof global.I18N !== "undefined" && global.I18N[lang]) || null;
  }
  /* True when applyLang already translated this chrome key, so MT must
     not touch it. False when it fell back to English — then dynamic
     MT fills the gap instead of leaving English forever. */
  function chromeTranslated(key, lang) {
    if (!key || lang === "en") return false;
    var dict = chromeDict(lang), en = chromeDict("en");
    return !!(dict && en && dict[key] && dict[key] !== en[key]);
  }
  function isSkippedEl(n, lang) {
    /* INPUT stays walkable so its placeholder/title/aria-label (UI
       text, never the typed value) can translate; it has no text
       children to leak. TEXTAREA/SELECT/OPTION stay fully skipped. */
    if (SKIP_TAGS[n.tagName]) return true;
    if (!n.getAttribute) return false;
    if (n.getAttribute("data-no-translate") !== null) return true;
    if (n.getAttribute("contenteditable") === "true") return true;
    var hk = n.getAttribute("data-i18n-html");
    if (hk !== null && chromeTranslated(hk, lang)) return true;
    var k = n.getAttribute("data-i18n");
    if (k !== null && chromeTranslated(k, lang)) return true;
    return false;
  }
  /* Items: {kind:"text",node} | {kind:"attr",node,attr}. `all` is the
     English-restore walk and must include already-translated nodes. */
  function collectItems(root, lang, out, skipped) {
    out = out || [];
    if (!root) return out;
    var all = lang === "en";
    if (root.nodeType === 3) {
      if (!skipped && (all || isTranslatable(root.nodeValue)))
        out.push({ kind: "text", node: root });
      return out;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return out;
    var skip = skipped || (root.nodeType === 1 && isSkippedEl(root, lang));
    if (!skip && root.nodeType === 1 && root.getAttribute) {
      var attrs = ATTRS.slice();
      /* Button-input labels live in value=, not text content. */
      if (root.tagName === "INPUT" &&
          /^(button|submit|reset)$/i.test(root.getAttribute("type") || ""))
        attrs.push("value");
      attrs.forEach(function (attr) {
        var v = root.getAttribute(attr);
        if (!v || (!all && !isTranslatable(v))) return;
        if (attr === "placeholder") {
          if (root.getAttribute("data-demo") !== null) return; /* demo types its own localised hint */
          var pk = root.getAttribute("data-i18n-ph");
          if (pk !== null && chromeTranslated(pk, lang)) return;
        }
        out.push({ kind: "attr", node: root, attr: attr });
      });
    }
    /* TEXTAREA children are the user's/default value: attrs only. */
    if (root.tagName === "TEXTAREA") return out;
    var kids = root.childNodes || [];
    for (var i = 0; i < kids.length; i++) collectItems(kids[i], lang, out, skip);
    if (!skip && root.shadowRoot) collectItems(root.shadowRoot, lang, out, false);
    if (!skip && root.tagName === "IFRAME") {
      try {
        var doc = root.contentDocument;
        if (doc && doc.body) collectItems(doc.body, lang, out, false);
      } catch (e) { /* cross-origin frame: cannot and must not */ }
    }
    return out;
  }
  function collectTextNodes(root, out, all) {
    return collectItems(root, all ? "en" : currentLang)
      .filter(function (it) { return it.kind === "text"; })
      .map(function (it) { return it.node; });
  }
  function itemValue(it) {
    if (it.kind === "title") return it.node.title;
    return it.kind === "text" ? it.node.nodeValue : it.node.getAttribute(it.attr);
  }
  function itemOriginal(it) {
    if (it.kind === "title") return it.node.__spTitleOrig;
    if (it.kind === "text") return originals && originals.has(it.node) ? originals.get(it.node) : undefined;
    var m = attrOriginals && attrOriginals.get(it.node);
    return m ? m[it.attr] : undefined;
  }
  function itemOwnWrite(it) {
    if (it.kind === "title") return it.node.__spTitleOwn;
    if (it.kind === "text") return ownWrites ? ownWrites.get(it.node) : undefined;
    var m = ownAttrWrites && ownAttrWrites.get(it.node);
    return m ? m[it.attr] : undefined;
  }
  /* Source string for an item. If the app itself changed the value
     (dynamic label/counter/placeholder), that new value is the source;
     if the current value is our translation or the stored original,
     the stored English original is the source. */
  function itemSource(it) {
    var cur = itemValue(it), orig = itemOriginal(it);
    if (orig !== undefined && (cur === orig || cur === itemOwnWrite(it))) return orig;
    /* Chrome strings are rewritten by applyLang on every switch: a
       value that is neither the English original nor our own write
       is the PREVIOUS language's chrome, never a new source. Never
       overwrite the stored English original with it (stale Support /
       sidebar strings after hi→te→es, mobile test 15 Dec 2026). */
    if (it.kind !== "title") {
      var el = it.node && it.node.nodeType === 3 ? it.node.parentNode : it.node;
      var hops = 0;
      while (el && el.getAttribute && hops++ < 4) {
        var ck = el.getAttribute("data-i18n") ||
          (it.attr === "placeholder" ? el.getAttribute("data-i18n-ph") : null);
        if (ck !== null || el.getAttribute("data-i18n-html") !== null) {
          if (orig !== undefined) return orig;
          /* Chrome was dictionary-translated in the previous language
             and never stored an original: the English dictionary
             value is the source, not the stale chrome text. */
          var enDict = chromeDict("en");
          if (ck && enDict && enDict[ck] && cur !== enDict[ck]) {
            if (it.kind === "text") { if (originals) originals.set(it.node, enDict[ck]); }
            else if (attrOriginals) {
              var mm = attrOriginals.get(it.node) || {};
              mm[it.attr] = enDict[ck]; attrOriginals.set(it.node, mm);
            }
            return enDict[ck];
          }
          break;
        }
        el = el.parentNode;
      }
    }
    if (it.kind === "title") it.node.__spTitleOrig = cur;
    else if (it.kind === "text") { if (originals) originals.set(it.node, cur); }
    else if (attrOriginals) {
      var m = attrOriginals.get(it.node) || {};
      m[it.attr] = cur; attrOriginals.set(it.node, m);
    }
    return cur;
  }
  function itemSet(it, value) {
    if (itemValue(it) === value) return;
    applying = true;
    try {
      if (it.kind === "title") {
        it.node.title = value; it.node.__spTitleOwn = value;
      } else if (it.kind === "text") {
        it.node.nodeValue = value;
        if (ownWrites) ownWrites.set(it.node, value);
      } else {
        it.node.setAttribute(it.attr, value);
        if (ownAttrWrites) {
          var m = ownAttrWrites.get(it.node) || {};
          m[it.attr] = value; ownAttrWrites.set(it.node, m);
        }
      }
    } finally { applying = false; }
  }

  var currentLang = "en";
  var applying = false;
  var runToken = 0;
  /* Engine chosen once per language. A declined model download is
     remembered, so SPA re-renders never re-prompt; an explicit new
     language pick (applyLang) clears it and offers the download again. */
  var engineCache = {};

  /* Restore every stored English original synchronously. Run before
     applyLang / a language switch so no previous-language string can
     survive as a stale leftover or be mistaken for a source. */
  function restoreOriginals(root) {
    var roots = root ? (Array.isArray(root) ? root : [root])
      : [typeof document !== "undefined" ? document.body : null];
    roots.filter(Boolean).forEach(function (r) {
      collectItems(r, "en", []).forEach(function (it) {
        var orig = itemOriginal(it);
        if (orig !== undefined) { itemSet(it, orig); return; }
        /* Dictionary chrome with no stored original: reset to the
           English dictionary value so applyLang starts clean. */
        if (it.kind === "text") {
          var el = it.node.parentNode;
          var ck = el && el.getAttribute && el.getAttribute("data-i18n");
          var enDict = chromeDict("en");
          if (ck && enDict && enDict[ck]) itemSet(it, enDict[ck]);
        }
      });
    });
    if (!root && typeof document !== "undefined" && document.__spTitleOrig !== undefined)
      document.title = document.__spTitleOrig;
  }

  /* Queue phases (mobile test 15 Dec 2026: blog body stayed English
     >6 min while sidebar/footer translated first — hidden/off-canvas
     items report rect.top ≈ 0 and outranked the article):
       0 visible main content (#pageBody/main/article, in viewport)
       1 other main content, then visible chrome/dialogs/drawer
       2 hidden, off-canvas, sidebar/rail and footer
     Within a phase: in-viewport first by top, then below, then above. */
  function band0(top, vh) { return !vh || top < vh; }
  function itemOrder(items) {
    var vh = (typeof window !== "undefined" && window.innerHeight) || 0;
    var vw = (typeof window !== "undefined" && window.innerWidth) || 0;
    var rectCache = typeof Map !== "undefined" ? new Map() : null;
    function rectOf(el) {
      if (!el || !el.getBoundingClientRect) return null;
      if (rectCache && rectCache.has(el)) return rectCache.get(el);
      var r = null;
      try { r = el.getBoundingClientRect(); } catch (e) { r = null; }
      if (rectCache) rectCache.set(el, r);
      return r;
    }
    var classCache = typeof Map !== "undefined" ? new Map() : null;
    var keys = items.map(function (it) {
      if (it.kind === "title") return [1, 0, 0, 0];
      var el = it.node && it.node.nodeType === 3 ? it.node.parentNode : it.node;
      /* Thousands of items share ancestors: classify each element
         once, not once per text node (main-thread seconds on home). */
      if (classCache && el && classCache.has(el)) return classCache.get(el).slice();
      var inMain = false, inChrome = false, inDialog = false, hidden = false, inArticle = false;
      var n = el, hops = 0;
      while (n && hops++ < 40) {
        var tag = n.tagName || "";
        if (tag === "MAIN" || tag === "ARTICLE" || n.id === "pageBody" ||
            n.id === "pageContent" || (n.getAttribute && n.getAttribute("role") === "main"))
          inMain = true;
        /* Article/page body specifically (not generic main, which also
           holds the hidden tool catalogue): its strings are the page
           the reader opened and must never be scoped out. */
        if (tag === "ARTICLE" || n.id === "pageBody" || n.id === "pageView" ||
            n.id === "blogView" || /(^|\s)art-body(\s|$)/.test(n.className || ""))
          inArticle = true;
        if (tag === "FOOTER" || tag === "ASIDE" || tag === "NAV" || tag === "HEADER")
          inChrome = true;
        if (n.getAttribute && (n.getAttribute("role") === "dialog" ||
            n.getAttribute("aria-modal") === "true" ||
            /(^|\s)(sp-pop|modal|drawer|sheet)(\s|$)/.test(n.className || "")))
          inDialog = true;
        if (n.hidden || (n.getAttribute && n.getAttribute("aria-hidden") === "true" && !inDialog))
          hidden = true;
        n = n.parentNode;
      }
      var r = rectOf(el);
      var offCanvas = false, zeroSize = false, top = 0, inView = false;
      if (r) {
        top = r.top;
        zeroSize = !(r.width || r.height);
        if (vw && (r.right <= 0 || r.left >= vw)) offCanvas = true;
        if (vh && r.bottom > 0 && r.top < vh) inView = true;
      }
      var phase;
      /* Article in the viewport is urgent even if an ancestor carries
         hidden/aria-hidden or the view class landed after collect
         (browser test 15 Dec: denominator 25 chrome-only, article
         English at 100%). Active page/blog view with a zero rect
         (pre-layout) is urgent too; below-fold article stays lazy. */
      var activeView = typeof document !== "undefined" && document.body &&
        document.body.classList &&
        (document.body.classList.contains("pagev") ||
         document.body.classList.contains("blogv"));
      if (inArticle && ((inView && !zeroSize) || (activeView && band0(top, vh))))
        phase = 0;
      else if (hidden || offCanvas || zeroSize) phase = 2;
      else if (inMain && (inView || !vh)) phase = 0;
      else if (inMain || inDialog) phase = 1;
      else if (inChrome && !inView && vh) phase = 2;
      else phase = 1;
      /* band: 0 in viewport, 1 below, 2 above; then by top */
      var band = !vh || inView ? 0 : (top >= vh ? 1 : 2);
      var key = [phase, (hidden || offCanvas || zeroSize) ? 1 : 0, band, top];
      if (classCache && el) classCache.set(el, key);
      return key;
    });
    itemOrder.lastKeys = keys;
    return items.map(function (_, i) { return i; }).sort(function (a, b) {
      var ka = keys[a], kb = keys[b];
      return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2] || ka[3] - kb[3] || a - b;
    });
  }

  /* Scope (owner phone 15 Dec 2026: pill frozen 0/10570 on one blog
     article): index.html carries every tool UI hidden in the DOM, so a
     whole-body collect sweeps ~10k invisible catalogue/sidebar/footer
     strings and the worker chews those while the article stays English.
     Full-page runs now translate ONLY visible main + in-viewport chrome
     up front; everything else is deferred and translated lazily when it
     scrolls near or its drawer/dialog opens (IntersectionObserver).
     Nothing invisible is enqueued, and the progress denominator is the
     visible unique-string count, so % moves immediately. */
  function scopeItems(items) {
    var vh = (typeof window !== "undefined" && window.innerHeight) || 0;
    if (!vh) return { urgent: items.slice(), deferred: [] };
    var order;
    try { order = itemOrder(items); } catch (e) { return { urgent: items.slice(), deferred: [] }; }
    var keys = itemOrder.lastKeys || [];
    var urgent = [], deferred = [];
    items.forEach(function (it, i) {
      var k = keys[i];
      if (it.kind === "title" || !k || k[0] === 0 || (k[0] === 1 && k[2] === 0)) urgent.push(it);
      else deferred.push(it);
    });
    return { urgent: urgent, deferred: deferred };
  }
  var lazyObserver = null, lazyByEl = null, lazyLang = null;
  function clearLazy() {
    if (lazyObserver && lazyObserver.disconnect) lazyObserver.disconnect();
    lazyObserver = null; lazyByEl = null; lazyLang = null;
  }
  function lazyContainer(it) {
    var el = it.node && it.node.nodeType === 3 ? it.node.parentNode : it.node;
    var n = el, hops = 0, best = el;
    while (n && hops++ < 12) {
      var tag = n.tagName || "";
      if (tag === "FOOTER" || tag === "ASIDE" || tag === "HEADER" || tag === "NAV" ||
          tag === "SECTION" || tag === "ARTICLE" || n.id === "pageBody" ||
          (n.getAttribute && (n.getAttribute("role") === "dialog" ||
            /(^|\s)(modal|drawer|sheet|sp-pop)(\s|$)/.test(n.className || ""))))
        best = n;
      if (tag === "BODY") break;
      n = n.parentNode;
    }
    return best;
  }
  function registerLazy(items, lang) {
    if (!items.length || typeof IntersectionObserver === "undefined") return 0;
    if (!lazyByEl || lazyLang !== lang) {
      clearLazy();
      lazyByEl = typeof Map !== "undefined" ? new Map() : null;
      if (!lazyByEl) return 0;
      lazyLang = lang;
      lazyObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var batch = lazyByEl && lazyByEl.get(en.target);
          if (!batch) return;
          lazyByEl.delete(en.target);
          if (lazyObserver) lazyObserver.unobserve(en.target);
          if (lazyLang && lazyLang !== "en")
            translatePage(lazyLang, null, { quiet: true, items: batch });
        });
      }, { rootMargin: "600px 0px" });
    }
    var grouped = 0;
    items.forEach(function (it) {
      var el = lazyContainer(it);
      if (!el || !el.nodeType) return;
      if (!lazyByEl.has(el)) { lazyByEl.set(el, []); lazyObserver.observe(el); }
      lazyByEl.get(el).push(it); grouped++;
    });
    return grouped;
  }

  async function translatePage(lang, root, opts) {
    lang = lang || "en";
    opts = opts || {};
    var prevLang = currentLang;
    if (!opts.quiet) currentLang = lang;
    if (!opts.quiet && lang === "en") {
      /* Switching to English cancels everything synchronously:
         lazy registry and queued subtrees. */
      clearLazy(); queue = [];
    }
    var token = opts.quiet ? runToken : ++runToken;
    var roots = root ? (Array.isArray(root) ? root : [root])
      : [typeof document !== "undefined" ? document.body : null];
    roots = roots.filter(Boolean);
    if (!roots.length && !opts.items) return { engine: "none", translated: 0, total: 0 };
    if (!opts.quiet && typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = lang;
      document.documentElement.dir = RTL[lang] ? "rtl" : "ltr";
    }
    /* Language switch: restore English originals first, synchronously,
       so nothing from the previous language survives or is re-sourced. */
    if (!opts.quiet && lang !== "en" && prevLang !== "en" && prevLang !== lang)
      restoreOriginals(root ? roots : null);
    var items = [];
    if (opts.items) items = opts.items.slice();
    else {
      roots.forEach(function (r) { collectItems(r, lang, items); });
      if (!root && typeof document !== "undefined" && document.title &&
          (lang === "en" || isTranslatable(document.title)))
        items.push({ kind: "title", node: document });
      /* Full-page run: visible scope only, rest lazy (see scopeItems).
         Explicit subtree roots (dialogs, SPA renders) translate as-is. */
      if (!root && lang !== "en") {
        if (!opts.quiet) clearLazy();
        var scoped = scopeItems(items);
        registerLazy(scoped.deferred, lang);
        items = scoped.urgent;
      }
    }
    if (lang === "en") {
      items.forEach(function (it) {
        var orig = itemOriginal(it);
        if (orig !== undefined) itemSet(it, orig);
      });
      return { engine: "restore", translated: 0, total: items.length };
    }
    /* Hybrid dictionaries: dictionary/cache hits apply synchronously
       BEFORE engine pick, so chrome/tool/guide strings switch instantly
       even while the Bergamot consent/download is still pending. The
       engine queue below then only carries article/guide body and
       long-tail strings (dict hits are excluded there too). */
    items.forEach(function (it) {
      var src = itemSource(it);
      if (!isTranslatable(src)) return;
      var hit = cacheGet(lang, src);
      if (hit !== null) { itemSet(it, hit); return; }
      var dict = dictTranslate(src, lang);
      if (dict !== null) { cacheSet(lang, src, dict); itemSet(it, dict); }
    });
    if (opts.explicit) delete engineCache[lang];
    if (!engineCache[lang]) engineCache[lang] = pickEngine(lang);
    var engine = await engineCache[lang];
    /* Article trigger (browser retest 15 Dec): a cached dictionary
       engine from an earlier declined/not-ready pick was reused by
       quiet SPA runs forever, so blog prose stayed English even with
       the model downloaded. If the model is on-device now, re-pick. */
    if (engine.engine === "dictionary") {
      var bergNow = global.StackpileBergamot;
      if (bergNow && bergNow.isDownloaded && bergNow.MODELS && bergNow.MODELS[lang]) {
        var haveModel = false;
        try { haveModel = await bergNow.isDownloaded(lang); } catch (e) {}
        if (haveModel) {
          delete engineCache[lang];
          engineCache[lang] = pickEngine(lang);
          engine = await engineCache[lang];
        }
      }
    }
    if (token !== runToken && !opts.quiet) return { engine: engine.engine, translated: 0, total: items.length };
    /* Article rendered while the engine loaded (SPA route boot):
       re-collect the active page/blog body so its strings join this
       run instead of staying English. */
    if (!opts.quiet && !root && typeof document !== "undefined" &&
        document.body && document.body.classList &&
        (document.body.classList.contains("pagev") ||
         document.body.classList.contains("blogv"))) {
      var bodyEl = document.getElementById &&
        (document.getElementById("pageBody") || document.getElementById("blogList"));
      if (bodyEl) {
        var have = typeof Set !== "undefined" ? new Set(items.map(function (it) { return it.node; })) : null;
        collectItems(bodyEl, lang, []).forEach(function (it) {
          if (!have || !have.has(it.node)) items.push(it);
        });
      }
    }
    var srcs = items.map(itemSource);
    var translated = 0, outs = null;
    /* Visible-first: on a 1,282-card blog index or a long article the
       reader must see their screen translate in seconds, not after
       every string on the page. Items keep their identity; only the
       engine queue order changes. */
    var order;
    try { order = itemOrder(items); }
    catch (e) { order = items.map(function (_, i) { return i; }); }
    if (typeof engine.translateBatch === "function") {
      outs = new Array(srcs.length).fill(null);
      var todoIdx = [], todoMasked = [], todoKept = [], seenSrc = {};
      order.forEach(function (i) { var src = srcs[i];
        if (!isTranslatable(src)) { outs[i] = src; return; }
        var hit = cacheGet(lang, src);
        if (hit !== null) { outs[i] = hit; return; }
        var dict = dictTranslate(src, lang);
        if (dict !== null) { cacheSet(lang, src, dict); outs[i] = dict; return; }
        var pr = protect(src);
        if (!/[A-Za-z]{2,}/.test(pr.masked.replace(/⟦\d+⟧/g, ""))) { outs[i] = src; return; }
        if (seenSrc[src]) { outs[i] = seenSrc[src]; return; } /* dedupe repeats */
        seenSrc[src] = { pending: i };
        todoIdx.push(i); todoMasked.push(pr.masked); todoKept.push(pr.kept);
      });
      /* Apply everything already known (dictionary/cache) immediately. */
      items.forEach(function (it, i) {
        if (outs[i] && typeof outs[i] === "string") {
          itemSet(it, outs[i]); if (outs[i] !== srcs[i]) translated++;
        }
      });
      if (todoMasked.length) {
        /* Urgent = visible main + in-viewport chrome: the reader's
        screen finishes first. Everything else
        (below-fold, hidden sidebar/footer) keeps translating in
        the background at idle — every word still converts, the
        page just stops feeling stuck. */
        var keys = itemOrder.lastKeys || [];
        var urgent = [], background = [];
        todoIdx.forEach(function (idx, j) {
            var k = keys[idx];
            if (!k || k[0] === 0 || (k[0] === 1 && k[2] === 0)) urgent.push(j);
          else background.push(j);
          });
        var rawAll = new Array(todoMasked.length).fill(null);
        var applyBatch = function (js, raw) {
          js.forEach(function (j, n) {
              var idx = todoIdx[j], r = raw && raw[n];
              rawAll[j] = r || null;
              var lost = todoKept[j].length && r &&
              !/⟦\s*0\s*⟧|【\s*0\s*】/.test(r);
              if (r &&!lost) {
                outs[idx] = keepSpace(srcs[idx], restore(r, todoKept[j]));
                cacheSet(lang, srcs[idx], outs[idx]);
                itemSet(items[idx], outs[idx]);
                if (outs[idx]!== srcs[idx]) translated++;
              }
            });
        };
        /* Batch plan: first batch tiny (fast first paint), then
        32-string / 6,000-char batches — Marian intgemm packs far
        better at 32 than at 10, and 203 sequential round trips
        for a home page was the "super slow" the owner hit.
        Up to 3 batches in flight so the worker never idles
        waiting on main-thread apply/status/yield. */
        var runJobs = async function (jobs, firstSmall, onProgress, idleYield) {
          var plan = [], i = 0;
          while (i < jobs.length) {
            var capN = firstSmall &&!plan.length? 8: 32;
            var capC = firstSmall &&!plan.length? 1200: 6000;
            var js = [], chars = 0;
            while (i < jobs.length && js.length < capN &&
              (!js.length || chars + todoMasked[jobs[i]].length <= capC)) {
              chars += todoMasked[jobs[i]].length; js.push(jobs[i]); i++;
            }
            plan.push(js);
          }
          var done = 0, next = 0, inflight = [];
          var launch = function () {
            if (next >= plan.length) return;
            var js = plan[next++];
            inflight.push((async function () {
                  var raw = null;
                  try { raw = await engine.translateBatch(js.map(function (j) { return todoMasked[j];}));}
                  catch (e) { raw = null;}
                  return { js: js, raw: raw};
                })());
          };
          while (next < plan.length && inflight.length < 3) launch();
          while (inflight.length) {
            if (!opts.quiet && token!== runToken) return false;
            var res = await inflight.shift();
            applyBatch(res.js, res.raw);
            done += res.js.length;
            if (onProgress) onProgress(done);
            launch();
            await new Promise(function (r) { setTimeout(r, idleYield? 50: 0);});
          }
          return true;
        };
        var urgentDone = await runJobs(urgent, true, null, false);
        /* Background strings are no longer enqueued at all: full-page
           scope deferred them to lazy-on-scroll/open. Any background
           items here came from an explicit subtree root — finish them
           quietly in the background. */
        if (urgentDone && background.length &&
          (opts.quiet || token === runToken)) {
              await runJobs(background, false, null, true);
        }
        var retry = [];
        todoIdx.forEach(function (idx, j) {
            var lost = todoKept[j].length && rawAll[j] &&
            !/⟦\s*0\s*⟧|【\s*0\s*】/.test(rawAll[j]);
            if (rawAll[j] &&!lost) {
              outs[idx] = keepSpace(srcs[idx], restore(rawAll[j], todoKept[j]));
              cacheSet(lang, srcs[idx], outs[idx]);
            } else retry.push(j);
          });
        /* Retry failed/lost-placeholder segments once, unmasked,
        windowed like the main pass (was 10-at-a-time serial). */
        for (var r0 = 0; r0 < retry.length;) {
          if (!opts.quiet && token!== runToken) break;
          var rPlan = [];
          while (r0 < retry.length && rPlan.length < 3) {
            rPlan.push(retry.slice(r0, r0 + 16)); r0 += 16;
          }
          var rResults = await Promise.all(rPlan.map(async function (rSlice) {
                var raw2 = null;
                try { raw2 = await engine.translateBatch(rSlice.map(function (j) { return srcs[todoIdx[j]];}));}
                catch (e) { raw2 = null;}
                return { rSlice: rSlice, raw2: raw2};
              }));
          rResults.forEach(function (rr) {
              rr.rSlice.forEach(function (j, k) {
                  var idx = todoIdx[j];
                  if (rr.raw2 && rr.raw2[k]) {
                  outs[idx] = keepSpace(srcs[idx], rr.raw2[k]);
                  cacheSet(lang, srcs[idx], outs[idx]);
                  itemSet(items[idx], outs[idx]);
                } else outs[idx] = srcs[idx];
              });
          });
        await new Promise(function (r) { setTimeout(r, 0);});
      }
      schedulePersist(true);
    }
    }
    /* Apply in queue order too (main content first). */
    for (var oi = 0; oi < order.length; oi++) {
      var i = order[oi];
      if (!opts.quiet && token !== runToken) break;
      var out = outs ? outs[i] : await translateText(srcs[i], lang, engine);
      if (out && typeof out === "object") out = outs[out.pending]; /* deduped copy */
      if (out != null && typeof out === "string") itemSet(items[i], out);
      if (out !== srcs[i] && !(outs && typeof outs[i] === "string" && itemValue(items[i]) === out && translated && false)) translated += 0;
    }
    translated = items.filter(function (it, i) {
      return itemValue(it) !== srcs[i];
    }).length;
    if (!opts.quiet && token === runToken &&
        engine.engine !== "dictionary" && translated === 0 && items.length > 10)
      delete engineCache[lang]; /* engine produced nothing: next explicit pick retries / re-offers download */
    return { engine: engine.engine, translated: translated, total: items.length };
  }

  /* Dynamic content: SPA re-renders, counters, status text and
     attribute changes are queued as subtrees and translated alone —
     never a whole-page re-walk, never our own writes, and content
     rendered while a run is applying is queued, not dropped. */
  var observer = null, debounce = 0, queue = [];
  function inConsentOrStatus(node) {
    var n = node && node.nodeType === 3 ? node.parentNode : node;
    while (n && n.getAttribute) {
      if (n.id === "bergamotConsent" || n.id === "langStatus") return true;
      if (n.getAttribute("data-no-translate") !== null) return true;
      n = n.parentNode;
    }
    return false;
  }
  function isDialogNode(node) {
    var n = node && node.nodeType === 3 ? node.parentNode : node;
    var hops = 0;
    while (n && hops++ < 6) {
      if (n.getAttribute && (n.getAttribute("role") === "dialog" ||
          n.getAttribute("aria-modal") === "true" ||
          /(^|\s)(sp-pop|modal|drawer|sheet)(\s|$)/.test(n.className || "")))
        return true;
      n = n.parentNode;
    }
    return false;
  }
  function queueRoot(node) {
    if (!node || inConsentOrStatus(node)) return;
    if (queue.indexOf(node) >= 0) return;
    /* Newly opened dialogs/drawers (support popover) jump the queue:
       dictionary strings apply instantly, never behind a page run. */
    if (isDialogNode(node)) {
      queue.unshift(node);
      clearTimeout(debounce);
      debounce = setTimeout(flushQueue, 0);
      return;
    }
    queue.push(node);
    clearTimeout(debounce);
    debounce = setTimeout(flushQueue, 200);
  }
  function flushQueue() {
    debounce = 0;
    if (currentLang === "en" || !queue.length) { queue = []; return; }
    var roots = queue; queue = [];
    /* Drop roots already covered by an ancestor root in the batch. */
    roots = roots.filter(function (r, i) {
      return !roots.some(function (o, j) {
        return j !== i && o !== r && o.contains && r.nodeType !== 3 && o.contains(r);
      });
    });
    translatePage(currentLang, roots, { quiet: true });
  }
  function handleMutations(records) {
    if (currentLang === "en") return;
    (records || []).forEach(function (rec) {
      if (rec.type === "childList") {
        Array.prototype.forEach.call(rec.addedNodes || [], queueRoot);
      } else if (rec.type === "characterData") {
        var t = rec.target;
        if (ownWrites && ownWrites.get(t) === t.nodeValue) return;
        queueRoot(t);
      } else if (rec.type === "attributes") {
        var el = rec.target;
        if (rec.attributeName === "placeholder" && el.getAttribute && el.getAttribute("data-demo") !== null) return;
        var m = ownAttrWrites && ownAttrWrites.get(el);
        if (m && el.getAttribute && m[rec.attributeName] === el.getAttribute(rec.attributeName)) return;
        queueRoot(el);
      }
    });
  }
  function watch() {
    if (observer || typeof MutationObserver === "undefined" ||
        typeof document === "undefined" || !document.body) return;
    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS
    });
  }

  /* Honest picker labels: which languages get full-page translation
     via a one-time on-device model download, and which are interface
     language + the browser's own full-page translate where supported. */
  function langModeLabel(code) {
    if (code === "en") return "Original";
    var berg = global.StackpileBergamot;
    if (berg && berg.MODELS && berg.MODELS[code]) {
      var size = "";
      try { size = " (~" + berg.mb(berg.modelBytes(code) + berg.WASM_BYTES) + ")"; } catch (e) {}
      return "Full page · download model" + size;
    }
    return "Interface · browser full-page where supported";
  }
  /* Per-language model download icon in the picker. Everything is
     local: the model lands in Cache Storage on this device only.
     States: ⬇ download (size in tooltip) → % while downloading →
     ✓ downloaded (tap opens Settings → Page translation models,
     where it can be deleted) → ↻ retry after a failure. Tapping
     the icon never selects the language; the row itself does. */
  var dlState = {}; /* code -> {status, pct} */
  function langIconLabel(code, status) {
    var berg = global.StackpileBergamot;
    var name = (berg && berg.MODELS && berg.MODELS[code] && berg.MODELS[code].name) || code;
    var size = "";
    try { size = " (" + berg.mb(berg.modelBytes(code) + berg.WASM_BYTES) + ", stored only on this device)"; } catch (e) {}
    if (status === "done") return name + " model downloaded — open Settings to manage or delete it";
    if (status === "busy") return "Downloading " + name + " model" + size;
    if (status === "error") return "Retry downloading the " + name + " model" + size;
    return "Download the " + name + " full-page model" + size;
  }
  function paintLangIcon(icon, code) {
    var st = dlState[code] || { status: "idle", pct: 0 };
    icon.className = "lang-dl" + (st.status === "done" ? " is-done" :
      st.status === "busy" ? " is-busy" : st.status === "error" ? " is-error" : "");
    icon.textContent = st.status === "done" ? "✓" :
      st.status === "busy" ? (st.pct ? st.pct + "%" : "…") :
      st.status === "error" ? "↻" : "⬇";
    var label = langIconLabel(code, st.status);
    icon.setAttribute("aria-label", label);
    icon.setAttribute("title", label);
    icon.setAttribute("aria-busy", st.status === "busy" ? "true" : "false");
    icon.setAttribute("data-lang-dl-state", st.status);
  }
  function refreshLangIcons() {
    if (typeof document === "undefined" || !document.querySelectorAll) return;
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-lang-dl]"), function (icon) {
        paintLangIcon(icon, icon.getAttribute("data-lang-dl"));
      });
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-lang-pick] .lang-mode"), function (badge) {
        var btn = badge.parentNode;
        var code = btn && btn.getAttribute && btn.getAttribute("data-lang-pick");
        if (code && dlState[code] && dlState[code].status === "done")
          badge.textContent = "Full page · model downloaded ✓";
        else if (code && dlState[code] && dlState[code].status === "idle")
          badge.textContent = langModeLabel(code);
      });
  }
  function openModelSettings() {
    if (typeof global.closeLangModal === "function") global.closeLangModal();
    if (typeof global.openSettings === "function") global.openSettings();
    var row = document.getElementById && document.getElementById("setTranslateRow");
    if (row && row.scrollIntoView) {
      try { row.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { row.scrollIntoView(); }
      if (row.classList && row.classList.add) {
        row.classList.add("set-flash");
        setTimeout(function () { row.classList.remove("set-flash"); }, 1600);
      }
    }
    var berg = global.StackpileBergamot;
    if (berg && berg.renderSettings) berg.renderSettings();
  }
  function startLangDownload(code) {
    var berg = global.StackpileBergamot;
    if (!berg || !berg.download) return Promise.resolve(false);
    var st = dlState[code] || (dlState[code] = { status: "idle", pct: 0 });
    if (st.status === "busy") return Promise.resolve(false); /* no duplicates */
    if (st.status === "done") { openModelSettings(); return Promise.resolve(true); }
    st.status = "busy"; st.pct = 0; refreshLangIcons();
    return berg.download(code, function (got, tot) {
      st.pct = tot ? Math.round((got / tot) * 100) : 0;
      refreshLangIcons();
    }).then(function () {
      st.status = "done"; st.pct = 100; refreshLangIcons();
      if (berg.renderSettings) berg.renderSettings();
      if (currentLang === code) { delete engineCache[code]; translatePage(code, null, { explicit: true }); }
      return true;
    }).catch(function () {
      st.status = "error"; st.pct = 0; refreshLangIcons();
      return false;
    });
  }
  function decorateLangGrid() {
    if (typeof document === "undefined" || !document.getElementById) return;
    var grid = document.getElementById("langGrid");
    if (!grid || !grid.querySelectorAll) return;
    Array.prototype.forEach.call(grid.querySelectorAll("[data-lang-pick]"), function (btn) {
      if (btn.querySelector && btn.querySelector(".lang-mode")) return;
      var code = btn.getAttribute("data-lang-pick");
      var badge = document.createElement("span");
      badge.className = "lang-mode";
      badge.setAttribute("data-no-translate", "");
      badge.style.cssText = "display:block;font-size:11px;opacity:.75;font-weight:400";
      badge.textContent = langModeLabel(code);
      btn.appendChild(badge);
      var berg = global.StackpileBergamot;
      if (!berg || !berg.MODELS || !berg.MODELS[code]) return;
      /* Icon is a sibling button, never nested inside the row button:
         tapping it downloads/manages the model without selecting
         the language. */
      var wrap = document.createElement("div");
      wrap.className = "lang-opt-wrap";
      if (btn.parentNode && btn.parentNode.insertBefore) {
        btn.parentNode.insertBefore(wrap, btn);
        wrap.appendChild(btn);
      } else return;
      var icon = document.createElement("button");
      icon.setAttribute("type", "button");
      icon.setAttribute("data-lang-dl", code);
      icon.setAttribute("data-no-translate", "");
      if (!dlState[code]) dlState[code] = { status: "idle", pct: 0 };
      paintLangIcon(icon, code);
      icon.addEventListener("click", function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (e && e.preventDefault) e.preventDefault();
        startLangDownload(code);
      });
      wrap.appendChild(icon);
      if (berg.isDownloaded) {
        berg.isDownloaded(code).then(function (have) {
          var st = dlState[code];
          if (st && st.status !== "busy") {
            st.status = have ? "done" : "idle";
            refreshLangIcons();
          }
        }).catch(function () {});
      }
    });
  }

  function install() {
    loadPersisted();
    watch();
    if (typeof global.applyLang === "function" && !global.applyLang.__pageTranslate) {
      var orig = global.applyLang;
      var wrapped = function (code) {
        /* Restore English originals before applyLang rewrites chrome,
           so no previous-language string survives the switch. */
        restoreOriginals(null);
        var r = orig.apply(this, arguments);
        /* Explicit pick: offer the model download again even if it
           was declined before; dynamic re-renders never re-prompt. */
        translatePage(code || global.CUR_LANG || "en", null, { explicit: true });
        return r;
      };
      wrapped.__pageTranslate = true;
      global.applyLang = wrapped;
    }
    if (typeof global.renderLangGrid === "function" && !global.renderLangGrid.__pageTranslate) {
      var origGrid = global.renderLangGrid;
      var wrappedGrid = function () {
        var r = origGrid.apply(this, arguments);
        decorateLangGrid();
        return r;
      };
      wrappedGrid.__pageTranslate = true;
      global.renderLangGrid = wrappedGrid;
    }
    decorateLangGrid();
    /* Model downloaded/deleted in Settings (or via consent sheet):
       picker icons and badges follow without a reload. */
    if (typeof document !== "undefined" && document.addEventListener &&
        !install.__bergamotListener) {
      install.__bergamotListener = true;
      document.addEventListener("stackpile-bergamot-changed", function (e) {
        var code = e && e.detail && e.detail.lang;
        var berg = global.StackpileBergamot;
        if (code && berg && berg.isDownloaded) {
          berg.isDownloaded(code).then(function (have) {
            var st = dlState[code] || (dlState[code] = { status: "idle", pct: 0 });
            if (st.status !== "busy") st.status = have ? "done" : "idle";
            refreshLangIcons();
          }).catch(function () {});
        } else refreshLangIcons();
      });
    }
    if (global.CUR_LANG && global.CUR_LANG !== "en") translatePage(global.CUR_LANG);
  }

  var api = {
    translatePage: translatePage,
    translateText: translateText,
    pickEngine: pickEngine,
    dictTranslate: dictTranslate,
    protect: protect,
    restore: restore,
    chunk: chunk,
    isTranslatable: isTranslatable,
    collectTextNodes: collectTextNodes,
    collectItems: collectItems,
    handleMutations: handleMutations,
    restoreOriginals: restoreOriginals,
    itemOrder: itemOrder,
    scopeItems: scopeItems,
    registerLazy: registerLazy,
    clearLazy: clearLazy,
    _lazyCount: function () { var n = 0; if (lazyByEl) lazyByEl.forEach(function (v) { n += v.length; }); return n; },
    isDialogNode: isDialogNode,
    decorateLangGrid: decorateLangGrid,
    langModeLabel: langModeLabel,
    langIconLabel: langIconLabel,
    startLangDownload: startLangDownload,
    refreshLangIcons: refreshLangIcons,
    openModelSettings: openModelSettings,
    _dlState: dlState,
    _resetEngines: function () { engineCache = {}; },
    install: install,
    PHRASES: PHRASES,
    _cache: memCache
  };
  global.StackpilePageTranslate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined" && document.body) install();
  else if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", install);
  }
})(typeof window !== "undefined" ? window : globalThis);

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
  var STATUS_EN = {
    translating: "Translating on this device…",
    unavailable: "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.",
    modelNeeded: "Download the language model to translate the full page on this device.",
    failed: "Translation could not finish on this device.",
    download: "Download model",
    retry: "Retry",
    close: "Close",
    done: ""
  };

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

  function statusMsg(kind, lang) {
    var msg = STATUS_EN[kind] || "";
    if (msg && PHRASES[lang] && PHRASES[lang][msg]) msg = PHRASES[lang][msg];
    return msg;
  }
  /* Visible floating status: #langStatus lives inside the closed
     language modal, so progress/failure there was invisible and a
     declined model left the blog silently English (owner screenshot
     15 Dec 2026). This pill is outside the modal, above the dock,
     with a Download/Retry action — never silent English. */
  var statusTimer = 0, statusDismissed = {}; /* lang|kind -> true, session only */
  function hideStatus() {
    if (statusTimer) { clearTimeout(statusTimer); statusTimer = 0; }
    if (typeof document === "undefined" || !document.getElementById) return;
    var pill = document.getElementById("translateStatus");
    if (pill) { pill.hidden = true; pill.__spKind = ""; }
    var el = document.getElementById("langStatus");
    if (el) { el.textContent = ""; el.hidden = true; }
  }
  function setStatus(kind, lang, detail) {
    if (typeof document === "undefined" || !document.body || !document.createElement) return;
    var berg = global.StackpileBergamot;
    var hasModel = !!(berg && berg.MODELS && berg.MODELS[lang]);
    if (kind === "unavailable" && hasModel) kind = "modelNeeded";
    /* A dismissed notice stays dismissed for this language/session;
       an explicit new pick (detail.explicit) re-offers it. */
    if ((kind === "modelNeeded" || kind === "unavailable" || kind === "failed") &&
        statusDismissed[lang + "|" + kind] && !(detail && detail.explicit)) {
      hideStatus(); return;
    }
    if (detail && detail.explicit) delete statusDismissed[lang + "|" + kind];
    var msg = statusMsg(kind, lang);
    if (detail && detail.total) {
      var doneN = Math.min(detail.done || 0, detail.total);
      msg += " " + Math.round((doneN / detail.total) * 100) + "% (" + doneN + "/" + detail.total + ")";
    }
    var el = document.getElementById && document.getElementById("langStatus");
    if (el) { el.textContent = msg; el.hidden = !msg; }
    var pill = document.getElementById && document.getElementById("translateStatus");
    if (!msg) { hideStatus(); return; }
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "translateStatus";
      pill.setAttribute("data-no-translate", "");
      pill.setAttribute("role", "status");
      pill.setAttribute("aria-live", "polite");
      pill.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:min(92vw,480px);display:flex;gap:10px;align-items:center;background:#1c1917;color:#fff;padding:10px 14px;border-radius:999px;font-size:13px;line-height:1.35;box-shadow:0 8px 28px rgba(0,0,0,.35)";
      document.body.appendChild(pill);
    }
    pill.hidden = false;
    /* Progress ticks reuse the existing span: rebuilding pill DOM
       every batch forced layout on the main thread mid-run. */
    if (kind === "translating" && pill.__spKind === kind &&
        pill.firstChild && pill.firstChild.tagName === "SPAN") {
      pill.firstChild.textContent = msg;
      armStatusTimer(kind, lang);
      return;
    }
    pill.__spKind = kind;
    pill.innerHTML = "";
    var span = document.createElement("span");
    span.textContent = msg;
    pill.appendChild(span);
    if (kind === "modelNeeded" || kind === "failed") {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = statusMsg(kind === "modelNeeded" ? "download" : "retry", lang);
      btn.style.cssText = "flex:none;background:#f59e0b;color:#1c1917;border:0;border-radius:999px;padding:6px 12px;font-weight:700;cursor:pointer";
      btn.addEventListener("click", function () {
        btn.disabled = true;
        if (kind === "modelNeeded") {
          setStatus("translating", lang);
          startLangDownload(lang).then(function (ok) {
            if (ok) { delete engineCache[lang]; translatePage(lang, null, { explicit: true }); }
            else setStatus("failed", lang);
          });
        } else {
          delete engineCache[lang];
          translatePage(lang, null, { explicit: true });
        }
      });
      pill.appendChild(btn);
    }
    /* Every pill is dismissible; notices auto-expire and a stalled
       "translating…" watchdog hides instead of sitting indefinitely
       (owner 15 Dec: status shown forever after language switch). */
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "✕";
    x.setAttribute("aria-label", statusMsg("close", lang) || "Close");
    x.setAttribute("data-sp-dismiss", kind);
    x.style.cssText = "flex:none;background:transparent;color:#fff;border:0;font-size:14px;line-height:1;padding:4px 2px;cursor:pointer;opacity:.85";
    x.addEventListener("click", function () {
      statusDismissed[lang + "|" + kind] = true;
      hideStatus();
    });
    pill.appendChild(x);
    armStatusTimer(kind, lang);
  }
  function armStatusTimer(kind, lang) {
    if (statusTimer) clearTimeout(statusTimer);
    /* Notices: 8 s. Translating: 15 s without a progress tick means
       the run stalled/superseded — hide, unless the model consent
       sheet is open (download legitimately takes longer). */
    var ms = kind === "translating" ? 15000 : 8000;
    statusTimer = setTimeout(function () {
      statusTimer = 0;
      if (kind === "translating" && typeof document !== "undefined" &&
          document.getElementById) {
        var consent = document.getElementById("bergamotConsent");
        if (consent && !consent.hidden) { armStatusTimer(kind, lang); return; }
      }
      hideStatus();
    }, ms);
    if (statusTimer && statusTimer.unref) statusTimer.unref();
  }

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
         lazy registry, queued subtrees and the status pill — no
         previous-language run may leave status behind. */
      clearLazy(); queue = []; hideStatus();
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
      if (!opts.quiet) setStatus("done", lang);
      return { engine: "restore", translated: 0, total: items.length };
    }
    var uniqueTotal = 1;
    if (!opts.quiet) {
      var seen0 = {};
      items.forEach(function (it) { seen0[itemSource(it)] = 1; });
      uniqueTotal = Math.max(Object.keys(seen0).length, 1);
      setStatus("translating", lang, { done: 0, total: uniqueTotal });
    }
    if (opts.explicit) delete engineCache[lang];
    if (!engineCache[lang]) engineCache[lang] = pickEngine(lang);
    var engine = await engineCache[lang];
    if (token !== runToken && !opts.quiet) return { engine: engine.engine, translated: 0, total: items.length };
    /* Article rendered while the engine loaded (SPA route boot):
       re-collect the active page/blog body so its strings join this
       run instead of staying English behind a 100% chrome pill. */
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
    if (!opts.quiet) {
      var seen1 = {};
      items.forEach(function (it) { seen1[itemSource(it)] = 1; });
      uniqueTotal = Math.max(Object.keys(seen1).length, 1);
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
        screen finishes first and the pill clears. Everything else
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
        var instantUnique = Math.max(uniqueTotal - todoMasked.length, 0);
        var urgentDone = await runJobs(urgent, true, function (done) {
            if (!opts.quiet) setStatus("translating", lang,
              { done: instantUnique + done, total: uniqueTotal });
          }, false);
        /* Background strings are no longer enqueued at all: full-page
           scope deferred them to lazy-on-scroll/open. Any background
           items here came from an explicit subtree root — finish them
           quietly after the pill clears. */
        if (urgentDone && background.length &&
          (opts.quiet || token === runToken)) {
          if (!opts.quiet) setStatus("done", lang);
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
    /* Apply in queue order too (main content first), with progress
       on the sequential engine path. */
    for (var oi = 0; oi < order.length; oi++) {
      var i = order[oi];
      if (!opts.quiet && token !== runToken) break;
      var out = outs ? outs[i] : await translateText(srcs[i], lang, engine);
      if (!outs && !opts.quiet && (oi % 10 === 9 || oi === order.length - 1))
        setStatus("translating", lang, { done: Math.min(oi + 1, uniqueTotal), total: uniqueTotal });
      if (out && typeof out === "object") out = outs[out.pending]; /* deduped copy */
      if (out != null && typeof out === "string") itemSet(items[i], out);
      if (out !== srcs[i] && !(outs && typeof outs[i] === "string" && itemValue(items[i]) === out && translated && false)) translated += 0;
    }
    translated = items.filter(function (it, i) {
      return itemValue(it) !== srcs[i];
    }).length;
    if (!opts.quiet && token === runToken) {
      if (engine.engine === "dictionary")
        setStatus("unavailable", lang, { explicit: !!opts.explicit });
      else if (translated === 0 && items.length > 10) {
        delete engineCache[lang]; /* engine produced nothing: visible failure + Retry, never silent English */
        setStatus("failed", lang, { explicit: !!opts.explicit });
      } else setStatus("done", lang);
    }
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
      if (n.id === "bergamotConsent" || n.id === "langStatus" || n.id === "translateStatus") return true;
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
    setStatus: setStatus,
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

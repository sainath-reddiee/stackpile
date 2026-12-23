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
  var CACHE_KEY = "stackpile_i18n_cache_v3"; /* v3: tool-internal UI dictionary shipped; v2 MT cache could mask it */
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
  /* Medical Coding pipelines (23 Dec 2026): descriptions hi/te/es, machine-translated like the other pipeline descs. */
  Object.assign(PHRASES.hi,{"Parse an X12 835 on-device, rank CARC adjustments by count and dollars, and draft an appeal checklist from your own remit.": "X12 835 को इसी डिवाइस पर पार्स करें, CARC समायोजनों को संख्या और डॉलर के अनुसार क्रम दें, और अपने remit से अपील चेकलिस्ट का मसौदा बनाएँ।", "Dedupe and normalise a code list, flag ICD-10-CM / CPT / HCPCS / modifier shapes and unknowns. Shape only — confirm validity in the validator.": "कोड सूची के डुप्लिकेट हटाएँ और सामान्य बनाएँ, ICD-10-CM / CPT / HCPCS / modifier आकारों और अज्ञात कोडों को चिह्नित करें। केवल आकार — वैधता validator में पुष्ट करें।", "Group a denial export by CARC with counts and dollars at risk, then download a prioritised appeal tracker.": "denial export को CARC के अनुसार समूहित करें, संख्या और जोखिम वाले डॉलर के साथ, फिर प्राथमिकता वाला अपील tracker डाउनलोड करें।", "Compare billed, allowed and paid per line from your own export and rank the short-paid lines for follow-up.": "अपने export से प्रति पंक्ति billed, allowed और paid की तुलना करें और कम भुगतान वाली पंक्तियों को follow-up के लिए क्रम दें।", "Extract code-shaped tokens and note sections from an encounter note and draft physician-query templates for the gaps.": "encounter note से कोड-आकार के token और note अनुभाग निकालें और कमियों के लिए physician-query template का मसौदा बनाएँ।", "Draw a deterministic every-Nth sample (up to 30 rows) from an audit export and score accuracy when a result column exists.": "audit export से निश्चित every-Nth नमूना (30 पंक्तियों तक) निकालें और result column होने पर accuracy का स्कोर करें।", "Compare two code lists (before/after a code-set update): added, removed and unchanged, plus the cleaned new list.": "दो कोड सूचियों की तुलना करें (code-set update से पहले/बाद): जुड़े, हटे और अपरिवर्तित, साथ में साफ़ की गई नई सूची।", "Bucket a revenue-cycle worklist by age, total it by status and owner, and download it oldest-and-largest first.": "revenue-cycle worklist को आयु के अनुसार बाँटें, status और owner के अनुसार कुल करें, और सबसे पुराना-और-सबसे-बड़ा पहले डाउनलोड करें।"});
  Object.assign(PHRASES.te,{"Parse an X12 835 on-device, rank CARC adjustments by count and dollars, and draft an appeal checklist from your own remit.": "X12 835ను ఈ డివైస్‌లోనే పార్స్ చేయండి, CARC సర్దుబాట్లను సంఖ్య మరియు డాలర్ల ప్రకారం ర్యాంక్ చేయండి, మీ remit నుండి అప్పీల్ చెక్‌లిస్ట్ ముసాయిదా చేయండి.", "Dedupe and normalise a code list, flag ICD-10-CM / CPT / HCPCS / modifier shapes and unknowns. Shape only — confirm validity in the validator.": "కోడ్ జాబితా డూప్లికేట్లు తొలగించి సాధారణీకరించండి, ICD-10-CM / CPT / HCPCS / modifier ఆకారాలను మరియు తెలియనివాటిని గుర్తించండి. ఆకారం మాత్రమే — చెల్లుబాటును validatorలో నిర్ధారించండి.", "Group a denial export by CARC with counts and dollars at risk, then download a prioritised appeal tracker.": "denial exportను CARC ప్రకారం గుంపు చేయండి, సంఖ్యలు మరియు ప్రమాదంలో ఉన్న డాలర్లతో, తర్వాత ప్రాధాన్యత గల అప్పీల్ tracker డౌన్‌లోడ్ చేయండి.", "Compare billed, allowed and paid per line from your own export and rank the short-paid lines for follow-up.": "మీ export నుండి ప్రతి లైన్‌కు billed, allowed మరియు paid పోల్చండి మరియు తక్కువ చెల్లించిన లైన్‌లను follow-up కోసం ర్యాంక్ చేయండి.", "Extract code-shaped tokens and note sections from an encounter note and draft physician-query templates for the gaps.": "encounter note నుండి కోడ్-ఆకార tokenలు మరియు note విభాగాలను తీసి, లోపాల కోసం physician-query template ముసాయిదా చేయండి.", "Draw a deterministic every-Nth sample (up to 30 rows) from an audit export and score accuracy when a result column exists.": "audit export నుండి నిర్దిష్ట every-Nth నమూనా (30 వరుసల వరకు) తీసి, result column ఉన్నప్పుడు accuracy స్కోర్ చేయండి.", "Compare two code lists (before/after a code-set update): added, removed and unchanged, plus the cleaned new list.": "రెండు కోడ్ జాబితాలను పోల్చండి (code-set update ముందు/తర్వాత): జోడించినవి, తొలగించినవి మరియు మారనివి, శుభ్రం చేసిన కొత్త జాబితాతో సహా.", "Bucket a revenue-cycle worklist by age, total it by status and owner, and download it oldest-and-largest first.": "revenue-cycle worklistను వయస్సు ప్రకారం విభజించండి, status మరియు owner ప్రకారం మొత్తం చేయండి, పురాతనమైనది-మరియు-అతిపెద్దది ముందు డౌన్‌లోడ్ చేయండి."});
  Object.assign(PHRASES.es,{"Parse an X12 835 on-device, rank CARC adjustments by count and dollars, and draft an appeal checklist from your own remit.": "Analice un X12 835 en el dispositivo, clasifique los ajustes CARC por cantidad y dólares, y redacte una lista de verificación de apelación desde su propio remit.", "Dedupe and normalise a code list, flag ICD-10-CM / CPT / HCPCS / modifier shapes and unknowns. Shape only — confirm validity in the validator.": "Elimine duplicados y normalice una lista de códigos, marque formas ICD-10-CM / CPT / HCPCS / modificador y desconocidos. Solo forma: confirme la validez en el validador.", "Group a denial export by CARC with counts and dollars at risk, then download a prioritised appeal tracker.": "Agrupe una exportación de denegaciones por CARC con cantidades y dólares en riesgo, y descargue un rastreador de apelaciones priorizado.", "Compare billed, allowed and paid per line from your own export and rank the short-paid lines for follow-up.": "Compare facturado, permitido y pagado por línea desde su propia exportación y clasifique las líneas con pago insuficiente para seguimiento.", "Extract code-shaped tokens and note sections from an encounter note and draft physician-query templates for the gaps.": "Extraiga tokens con forma de código y secciones de una nota de encuentro y redacte plantillas de consulta al médico para las brechas.", "Draw a deterministic every-Nth sample (up to 30 rows) from an audit export and score accuracy when a result column exists.": "Tome una muestra determinista cada N (hasta 30 filas) de una exportación de auditoría y puntúe la precisión cuando exista una columna de resultado.", "Compare two code lists (before/after a code-set update): added, removed and unchanged, plus the cleaned new list.": "Compare dos listas de códigos (antes/después de una actualización): añadidos, eliminados y sin cambios, más la lista nueva limpia.", "Bucket a revenue-cycle worklist by age, total it by status and owner, and download it oldest-and-largest first.": "Agrupe una lista de trabajo de ciclo de ingresos por antigüedad, totalice por estado y responsable, y descárguela de más antigua y mayor primero."});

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
  /* FAQ/runner/sponsors dictionary completion 15 Dec: instant hi/te/es, no pill. */
  Object.assign(PHRASES.hi,{"Privacy and on-device processing":"गोपनीयता और डिवाइस पर प्रोसेसिंग","No. Stackpile tools run inside your browser tab, so the files and text you open stay on your device while they are processed. There is no upload step, no account and no server copy to delete later. A small number of tools contact the network on purpose, and those cases are named in the next answer and on the":"नहीं। Stackpile के टूल आपके ब्राउज़र टैब के अंदर चलते हैं, इसलिए आप जो फ़ाइलें और टेक्स्ट खोलते हैं, वे प्रोसेस होते समय आपके डिवाइस पर ही रहते हैं। कोई अपलोड चरण नहीं है, कोई खाता नहीं है और बाद में हटाने के लिए सर्वर पर कोई कॉपी नहीं है। कुछ टूल जानबूझकर नेटवर्क से संपर्क करते हैं, और उन मामलों का उल्लेख अगले उत्तर में और यहाँ किया गया है —","Privacy page":"गोपनीयता पृष्ठ","What ever leaves my device?":"मेरे डिवाइस से कभी क्या बाहर जाता है?","Only a short, named list. Fonts and some libraries or AI models download to your browser.":"केवल एक छोटी, नामित सूची। फ़ॉन्ट और कुछ लाइब्रेरी या AI मॉडल आपके ब्राउज़र में डाउनलोड होते हैं।","DNS Lookup":"DNS लुकअप","sends the hostname you type to a public resolver. The":"आपके द्वारा टाइप किया गया hostname सार्वजनिक resolver को भेजता है।","API Tester":"API टेस्टर","and":"और","WebSocket Tester":"WebSocket टेस्टर","send exactly what you type to the address you enter. Cloud AI tools using your own key send your content to that provider, as explained under Security. In":"आप जो टाइप करते हैं, ठीक वही आपके द्वारा डाले गए address पर भेजते हैं। अपनी key का उपयोग करने वाले Cloud AI टूल आपकी सामग्री उस provider को भेजते हैं, जैसा कि सुरक्षा अनुभाग के अंतर्गत समझाया गया है।","P2P Share":"P2P शेयर","and whiteboard rooms, your file or board goes directly to the people you invite; our server only introduces the browsers, as the next answer explains.":"और whiteboard rooms में, आपकी file या board सीधे उन लोगों तक जाता है जिन्हें आप आमंत्रित करते हैं; हमारा server केवल browsers का परिचय कराता है, जैसा कि अगला उत्तर समझाता है।","How does P2P Share work — does my file go through your server?":"P2P Share कैसे काम करता है — क्या मेरी file आपके server से होकर जाती है?","No. Our server stores a room code and passes connection details between you and your invitees — that is all. Files, whiteboard and chat travel directly between browsers over an encrypted WebRTC connection, never through our server, so we cannot see, store or recover them. The server does see that a room was created, when, and the network addresses joining it; records are deleted when the room closes or expires after 15 minutes idle. Every join needs host approval, there is no relay, and manual mode uses no server. Details are on the":"नहीं। हमारा server एक room code संग्रहीत करता है और आपके तथा आपके आमंत्रितों के बीच connection विवरण आगे बढ़ाता है — बस इतना ही। Files, whiteboard और chat encrypted WebRTC connection पर browsers के बीच सीधे जाते हैं, कभी हमारे server से होकर नहीं, इसलिए हम उन्हें देख, संग्रहीत या पुनः प्राप्त नहीं कर सकते। Server यह अवश्य देखता है कि room बनाया गया, कब बनाया गया, और उसमें शामिल होने वाले network addresses; room बंद होने पर या 15 मिनट निष्क्रिय रहने के बाद समाप्त होने पर records हटा दिए जाते हैं। हर join के लिए host की स्वीकृति चाहिए, कोई relay नहीं है, और manual mode किसी server का उपयोग नहीं करता। विवरण यहाँ हैं —","Do I need an account, and am I tracked?":"क्या मुझे खाते की आवश्यकता है, और क्या मेरी tracking होती है?","No account is needed for any tool, and there are no advertising cookies or analytics scripts watching what you open. Stackpile cannot see your files, your inputs or your results, because processing happens locally. Optional support payments happen on the payment provider's own site, not here. The":"किसी भी टूल के लिए खाता आवश्यक नहीं है, और आप क्या खोलते हैं, इस पर नज़र रखने वाली कोई advertising cookies या analytics scripts नहीं हैं। Stackpile आपकी files, आपके inputs या आपके results नहीं देख सकता, क्योंकि प्रोसेसिंग स्थानीय रूप से होती है। वैकल्पिक support payments payment provider की अपनी site पर होते हैं, यहाँ नहीं।","Cookies page":"Cookies पृष्ठ","lists the small amount of data kept in your browser instead.":"में आपके browser में रखे गए थोड़े से data की सूची दी गई है।","What is stored in my browser, and how do I clear it?":"मेरे browser में क्या संग्रहीत होता है, और मैं उसे कैसे साफ़ करूँ?","Your browser keeps small local data: recently opened tools (up to twelve), favourites, most-used counts, theme and language choices, and drafts or recent files for tools that offer them. It sits in localStorage and IndexedDB on your device only. Clear it any time by deleting site data for stackpile.dev in your browser settings, as the":"आपका browser छोटा स्थानीय data रखता है: हाल में खोले गए टूल (अधिकतम बारह), पसंदीदा, सबसे अधिक उपयोग की गिनती, theme और भाषा के विकल्प, तथा उन टूल के लिए drafts या हाल की files जो ये सुविधा देते हैं। यह केवल आपके डिवाइस पर localStorage और IndexedDB में रहता है। अपने browser settings में stackpile.dev के लिए site data हटाकर इसे कभी भी साफ़ करें,","describes.":"में बताए अनुसार।","Can I use Stackpile for confidential work files?":"क्या गोपनीय कार्य files के लिए Stackpile का उपयोग किया जा सकता है?","On-device processing makes Stackpile a reasonable fit for sensitive documents, since files are not uploaded for conversion, merging or cleanup. Still check your employer's policy first, because some workplaces restrict browser tools regardless of design. Avoid the network tools for secrets: anything typed into the":"डिवाइस पर प्रोसेसिंग Stackpile को संवेदनशील दस्तावेज़ों के लिए उचित विकल्प बनाती है, क्योंकि conversion, merging या cleanup के लिए files अपलोड नहीं होतीं। फिर भी पहले अपने नियोक्ता की नीति जाँचें, क्योंकि कुछ कार्यस्थल डिज़ाइन चाहे जैसा हो, browser tools पर प्रतिबंध लगाते हैं। Secrets के लिए network tools से बचें: आप जो कुछ भी टाइप करते हैं —","goes to the address you enter, by design.":"— वह डिज़ाइन के अनुसार आपके द्वारा डाले गए address पर जाता है।","Is it safe for patient, client or children's data?":"क्या यह मरीज़, client या बच्चों के data के लिए सुरक्षित है?","Treat Stackpile as a general-purpose toolkit, not a regulated system. On-device tools such as":"Stackpile को सामान्य-उद्देश्य toolkit समझें, विनियमित प्रणाली नहीं। डिवाइस पर चलने वाले टूल, जैसे —","keep documents local, which helps, but Stackpile is not directed at children and offers no compliance certification. Never paste patient identifiers, client secrets or a child's details into cloud AI tools, the":"दस्तावेज़ों को स्थानीय रखते हैं, जिससे मदद मिलती है, लेकिन Stackpile बच्चों के लिए निर्देशित नहीं है और कोई compliance certification नहीं देता। मरीज़ की पहचान, client के secrets या किसी बच्चे का विवरण कभी भी cloud AI tools, —","or any tool that contacts a network.":"— या network से संपर्क करने वाले किसी भी टूल में न डालें।","How can I check the privacy claims myself?":"मैं गोपनीयता के दावों की स्वयं जाँच कैसे करूँ?","Open your browser's developer tools, watch the Network tab, then run a tool such as":"अपने browser के developer tools खोलें, Network tab देखें, फिर कोई टूल चलाएँ, जैसे —","on a sample file: you should see the page and its libraries load, not your document leave. You can also load a tool, switch on airplane mode, and keep working. The":"किसी sample file पर: आपको page और उसकी libraries load होती दिखनी चाहिए, आपका दस्तावेज़ बाहर जाता नहीं। आप कोई टूल load करके airplane mode चालू कर सकते हैं और काम जारी रख सकते हैं।","Security page":"सुरक्षा पृष्ठ","explain each network case in plain words.":"में प्रत्येक network मामले को सरल शब्दों में समझाया गया है।","Limits and formats":"सीमाएँ और formats","Can I compress a PDF under a specific size, like 2 MB?":"क्या PDF को किसी निश्चित आकार, जैसे 2 MB, से छोटा compress किया जा सकता है?","Yes.":"हाँ।","has a Target size level with Under 1, 2, 5 and 10 MB presets (or your own MB/KB number): it tries quality levels best-first until the file fits, shows original and compressed previews side by side before you commit, and says plainly if the target cannot be met, with the smallest size it reached. If even that is over an upload cap,":"में Target size स्तर है, जिसमें Under 1, 2, 5 और 10 MB presets हैं (या आपका अपना MB/KB नंबर): यह file के फिट होने तक quality स्तरों को सर्वोत्तम से शुरू करके आज़माता है, प्रतिबद्ध होने से पहले मूल और compressed previews साथ-साथ दिखाता है, और यदि लक्ष्य पूरा नहीं हो सकता तो स्पष्ट कहता है, साथ में वह सबसे छोटा आकार भी बताता है जिस तक वह पहुँचा। यदि वह भी upload सीमा से अधिक है, तो","Split PDF by File Size":"फ़ाइल आकार से PDF विभाजित करें","cuts it into parts under the limit instead. Both run on your device; nothing is uploaded.":"इसके बजाय उसे सीमा से छोटे हिस्सों में काटता है। दोनों आपके डिवाइस पर चलते हैं; कुछ भी अपलोड नहीं होता।","Is there a file-size limit?":"क्या file आकार की कोई सीमा है?","There is no per-file limit set by Stackpile and no daily quota, because your device does the work. The real ceiling is your browser's memory and processor: a huge PDF, a long video or a 610 MB AI model can stall a modest phone. If a job struggles, split the file, lower the quality setting, or move to a desktop browser.":"Stackpile द्वारा प्रति-file कोई सीमा तय नहीं है और कोई दैनिक quota नहीं है, क्योंकि काम आपका डिवाइस करता है। असली सीमा आपके browser की memory और processor है: बहुत बड़ी PDF, लंबा video या 610 MB का AI model साधारण phone को अटका सकता है। यदि कोई काम अटकता है, तो file को बाँटें, quality setting घटाएँ, या desktop browser पर जाएँ।","helps shrink oversized documents first.":"पहले बड़े आकार के दस्तावेज़ों को छोटा करने में मदद करता है।","Can I process several files at once?":"क्या एक साथ कई files प्रोसेस की जा सकती हैं?","Many tools accept a batch. Drop several PDFs into":"कई टूल batch स्वीकार करते हैं। कई PDFs डालें —",", several images into":", कई images डालें —",", or a folder of rows into a data converter, and the tool works through them together where that makes sense. Batch support varies by tool, so check the drop area wording. Very large batches still share your device's memory, so smaller groups finish more reliably.":", या rows का folder किसी data converter में डालें, और जहाँ यह उचित होता है, टूल उन्हें साथ-साथ प्रोसेस करता है। Batch समर्थन टूल के अनुसार अलग होता है, इसलिए drop क्षेत्र की शब्दावली जाँचें। बहुत बड़े batches फिर भी आपके डिवाइस की memory साझा करते हैं, इसलिए छोटे समूह अधिक विश्वसनीय रूप से पूरे होते हैं।","Which tools are partial or limited?":"कौन से टूल आंशिक या सीमित हैं?","Four tools carry a plain “Partial” label: the video compressor, converter and trimmer re-encode through your browser, so output formats and quality depend on its encoders, and":"चार टूल पर स्पष्ट “Partial” लेबल है: video compressor, converter और trimmer आपके browser के माध्यम से फिर से encode करते हैं, इसलिए output formats और quality उसके encoders पर निर्भर करते हैं, और","AI Colourise":"AI रंग भरें","guesses colours rather than recovering originals.":"मूल रंगों को पुनः प्राप्त करने के बजाय रंगों का अनुमान लगाता है।","rebuilds headings, tables and images as a clean re-layout rather than an exact photocopy, and scanned pages are read by an in-tool OCR fallback (up to 20 scanned pages per run) in PDF to Word, PDF to Excel and Extract Text. Each limited tool states its exact limit on its own page before you run it.":"headings, tables और images को सटीक photocopy के बजाय साफ़ नए layout के रूप में फिर से बनाता है, और scanned pages को PDF to Word, PDF to Excel और Extract Text में टूल के अंदर के OCR fallback द्वारा पढ़ा जाता है (प्रति run अधिकतम 20 scanned pages)। प्रत्येक सीमित टूल चलाने से पहले अपने page पर अपनी सटीक सीमा बताता है।","Are any tools just placeholders?":"क्या कोई टूल केवल placeholders हैं?","A handful of pages exist for tools that are not built yet, such as some exotic PDF and video ideas. They are kept out of search results and the sitemap, and they do not pretend to process your file. Everything listed in the categories and search is meant to work today. If a tool looks unfinished, tell the maker through the":"मुट्ठी भर pages उन टूल के लिए मौजूद हैं जो अभी बने नहीं हैं, जैसे कुछ अनोखे PDF और video विचार। उन्हें search results और sitemap से बाहर रखा जाता है, और वे आपकी file प्रोसेस करने का दिखावा नहीं करते। Categories और search में सूचीबद्ध हर चीज़ आज काम करने के लिए है। यदि कोई टूल अधूरा लगे, तो निर्माता को यहाँ बताएँ —","Contact page":"संपर्क पृष्ठ","so it can be fixed or removed.":"ताकि उसे ठीक या हटाया जा सके।","Which file formats are covered?":"कौन से file formats शामिल हैं?","Coverage is broad: PDF; Office documents such as DOCX, XLSX and PPTX plus OpenDocument ODT and ODS; images including JPG, PNG, WebP and SVG; audio and video; archives such as ZIP; and data formats including CSV, JSON, XML, SQL and YAML. Start from a converter like":"कवरेज व्यापक है: PDF; DOCX, XLSX और PPTX जैसे Office दस्तावेज़ तथा OpenDocument ODT और ODS; JPG, PNG, WebP और SVG सहित images; audio और video; ZIP जैसे archives; और CSV, JSON, XML, SQL और YAML सहित data formats। किसी converter से शुरू करें, जैसे —","or":"या","CSV to JSON":"CSV से JSON",", and the category pages list every format family.":", और category pages प्रत्येक format परिवार की सूची देते हैं।","Will conversion keep my layout and quality?":"क्या conversion मेरा layout और quality बनाए रखेगा?","It depends on the direction. PDF tools that edit pages directly keep layout well, while rebuilding formats, such as":"यह दिशा पर निर्भर करता है। Pages को सीधे edit करने वाले PDF टूल layout अच्छी तरह बनाए रखते हैं, जबकि फिर से बनाने वाले formats, जैसे —","PDF to PPTX":"PDF से PPTX","or PDF to Word, preserve text and rough structure rather than exact design. Image and video tools trade quality for size using settings you control. Always open the result and check fonts, tables and page breaks before sending it anywhere important.":"या PDF to Word, सटीक डिज़ाइन के बजाय टेक्स्ट और मोटा-मोटा ढाँचा बनाए रखते हैं। Image और video टूल आपके द्वारा नियंत्रित settings का उपयोग करके आकार के लिए quality का सौदा करते हैं। किसी महत्वपूर्ण जगह भेजने से पहले हमेशा result खोलकर fonts, tables और page breaks जाँचें।","Does Stackpile work on phones and every browser?":"क्या Stackpile phones और हर browser पर काम करता है?","Yes, on modern Chrome, Edge, Firefox and Safari, on phones, tablets and desktops, with nothing to install. Light tools such as":"हाँ, आधुनिक Chrome, Edge, Firefox और Safari पर, phones, tablets और desktops पर, बिना कुछ install किए। हल्के टूल, जैसे —","Unit Converter":"इकाई कन्वर्टर","run happily on a phone. Heavy jobs, including video re-encoding and the largest AI models, are faster and more reliable on a desktop with more memory. Keep your browser updated, because several tools rely on recent browser features.":"phone पर आसानी से चलते हैं। भारी काम, जिनमें video re-encoding और सबसे बड़े AI models शामिल हैं, अधिक memory वाले desktop पर तेज़ और अधिक विश्वसनीय होते हैं। अपना browser updated रखें, क्योंकि कई टूल हाल की browser सुविधाओं पर निर्भर करते हैं।","Security and keys":"सुरक्षा और keys","Do the AI tools need an API key?":"क्या AI टूल को API key चाहिए?","The on-device AI tools need no key at all: models such as the roughly 39 MB one behind":"डिवाइस पर चलने वाले AI टूल को बिल्कुल कोई key नहीं चाहिए: लगभग 39 MB वाले model जैसे models —","AI Transcribe":"AI ट्रांसक्राइब","download once and run locally. Separately, some cloud AI tools can use your own API key through":"एक बार download होते हैं और स्थानीय रूप से चलते हैं। अलग से, कुछ cloud AI टूल आपकी अपनी API key का उपयोग यहाँ कर सकते हैं —","AI Settings":"AI सेटिंग्स",". That is optional, never required, and the next answer explains exactly where such a key and your content go.":"। यह वैकल्पिक है, कभी आवश्यक नहीं, और अगला उत्तर ठीक-ठीक समझाता है कि ऐसी key और आपकी सामग्री कहाँ जाती है।","If I add my own API key, where does it go?":"यदि मैं अपनी API key जोड़ूँ, तो वह कहाँ जाती है?","Your key is stored only on this device. By default it is session-only and disappears when the session ends; it is kept longer only if you tick Remember in":"आपकी key केवल इस डिवाइस पर संग्रहीत होती है। डिफ़ॉल्ट रूप से यह केवल session के लिए होती है और session समाप्त होने पर गायब हो जाती है; यह तभी अधिक समय तक रखी जाती है जब आप यहाँ Remember पर टिक करें —",". When a cloud AI tool runs, your browser sends your content and key directly to the provider you chose. Stackpile never receives either, but that provider's own terms and privacy policy then apply.":"। जब कोई cloud AI टूल चलता है, तो आपका browser आपकी सामग्री और key सीधे आपके द्वारा चुने गए provider को भेजता है। Stackpile दोनों में से कोई भी कभी प्राप्त नहीं करता, लेकिन फिर उस provider की अपनी शर्तें और गोपनीयता नीति लागू होती हैं।","Is it safe to paste passwords or secrets into tools?":"क्या टूल में passwords या secrets paste करना सुरक्षित है?","Generators such as":"ऐसे generators, जैसे —","UUID Generator":"UUID जनरेटर","create values locally and send nothing anywhere. Even so, never paste a real production password, private key or access token into any website, including this one. Use sample values when testing, keep real secrets in a password manager, and treat the":"मान स्थानीय रूप से बनाते हैं और कहीं कुछ नहीं भेजते। फिर भी, असली production password, private key या access token कभी किसी website में paste न करें, इसमें भी नहीं। Testing के समय sample मान उपयोग करें, असली secrets password manager में रखें, और —","as a network tool, because it sends what you type.":"— को network टूल समझें, क्योंकि यह वही भेजता है जो आप टाइप करते हैं।","How strong are the encryption tools?":"Encryption टूल कितने मज़बूत हैं?","Tools such as":"टूल, जैसे —","Encrypt Text":"टेक्स्ट एन्क्रिप्ट करें","File Encrypt":"फ़ाइल एन्क्रिप्ट करें","run locally, so your content and password are not uploaded. Their real strength depends mostly on the password you choose: a long, unique passphrase beats a short clever one. There is no recovery service and no back door, so if you lose the password, the encrypted result cannot be opened by anyone, including Stackpile.":"स्थानीय रूप से चलते हैं, इसलिए आपकी सामग्री और password अपलोड नहीं होते। उनकी असली मज़बूती मुख्यतः आपके द्वारा चुने गए password पर निर्भर करती है: लंबा, अनोखा passphrase छोटे चतुर passphrase से बेहतर होता है। कोई recovery service और कोई back door नहीं है, इसलिए यदि आप password खो देते हैं, तो encrypted result को कोई नहीं खोल सकता, Stackpile भी नहीं।","What should I do on a shared or work computer?":"साझा या कार्य computer पर मुझे क्या करना चाहिए?","Assume anything saved in the browser can be seen by the next person using that profile. Prefer session-only keys in":"मान लें कि browser में सहेजी गई कोई भी चीज़ उस profile का उपयोग करने वाला अगला व्यक्ति देख सकता है। यहाँ केवल session वाली keys पसंद करें —",", skip the Remember option, download results to a folder you control, and clear site data for stackpile.dev when you finish. For genuinely sensitive documents, a private device and a private browser window are the safer combination.":", Remember विकल्प छोड़ दें, results उस folder में download करें जिसे आप नियंत्रित करते हैं, और समाप्त होने पर stackpile.dev के लिए site data साफ़ करें। वास्तव में संवेदनशील दस्तावेज़ों के लिए, निजी डिवाइस और निजी browser window सुरक्षित संयोजन हैं।","How do I report a security problem?":"मैं सुरक्षा समस्या की रिपोर्ट कैसे करूँ?","Use the":"इसका उपयोग करें —","and describe what you found, which tool is affected, and the steps that reproduce it, using sample data rather than real files or secrets. Please do not test against other people's data. The":"और वर्णन करें कि आपको क्या मिला, कौन सा टूल प्रभावित है, और वे चरण जो उसे पुनः उत्पन्न करते हैं, असली files या secrets के बजाय sample data का उपयोग करते हुए। कृपया अन्य लोगों के data के विरुद्ध testing न करें।","summarises how Stackpile handles data, and genuine reports help get issues fixed for everyone using the tools.":"में सारांश है कि Stackpile data को कैसे संभालता है, और वास्तविक reports टूल का उपयोग करने वाले सभी लोगों के लिए समस्याएँ ठीक कराने में मदद करती हैं।","Pricing and support":"कीमत और support","Yes. Every tool is free to use, with no sign-up, no watermark, no per-file charge and no locked “pro” tier hiding the useful settings. That is possible because your device does the processing, so there is no server bill per conversion. Optional ways to support the project exist, and they are described on the":"हाँ। प्रत्येक टूल उपयोग के लिए मुफ़्त है, बिना sign-up, बिना watermark, बिना प्रति-file शुल्क और उपयोगी settings छिपाने वाले किसी बंद “pro” स्तर के बिना। यह संभव है क्योंकि प्रोसेसिंग आपका डिवाइस करता है, इसलिए प्रति conversion कोई server बिल नहीं है। Project का समर्थन करने के वैकल्पिक तरीके मौजूद हैं, और उनका वर्णन यहाँ है —","Support page":"support पृष्ठ",", but ignoring them changes nothing about the tools.":", लेकिन उन्हें अनदेखा करने से टूल के बारे में कुछ नहीं बदलता।","What does supporting Stackpile buy me?":"Stackpile का समर्थन करने से मुझे क्या मिलता है?","Nothing is unlocked, because nothing is locked. Support is a thank-you that helps cover the domain, hosting and development time behind more than a thousand tools. You can support through the options on the":"कुछ भी unlock नहीं होता, क्योंकि कुछ भी locked नहीं है। Support एक धन्यवाद है जो हज़ार से अधिक टूल के पीछे domain, hosting और development समय का खर्च उठाने में मदद करता है। आप यहाँ दिए विकल्पों के माध्यम से समर्थन कर सकते हैं —",", including PayPal and Buy Me a Coffee, or by buying the Data Engineer Kit. Payment is handled by that provider, and Stackpile never sees your card or payment details.":", जिनमें PayPal और Buy Me a Coffee शामिल हैं, या Data Engineer Kit खरीदकर। Payment उस provider द्वारा संभाला जाता है, और Stackpile आपका card या payment विवरण कभी नहीं देखता।","What is the Data Engineer Kit, and what about refunds?":"Data Engineer Kit क्या है, और refunds के बारे में क्या?","The Data Engineer Kit is a separate reference product for data engineers, sold through Gumroad at $20 or more on a pay-what-you-want basis; it is not required to use any tool here. Because Gumroad handles that purchase, its checkout and refund process apply. The":"Data Engineer Kit data engineers के लिए एक अलग reference product है, जो Gumroad के माध्यम से $20 या अधिक में pay-what-you-want आधार पर बेचा जाता है; यहाँ किसी टूल के उपयोग के लिए यह आवश्यक नहीं है। क्योंकि Gumroad उस खरीद को संभालता है, उसका checkout और refund process लागू होता है।","Refunds page":"refunds पृष्ठ","explains the route, and the":"में मार्ग समझाया गया है, और","links to the kit.":"kit से link करता है।","Are there sponsor slots or ads?":"क्या sponsor slots या ads हैं?","Sponsor placements are designed to be clearly labelled and kept separate from tool rankings, so a sponsor could never buy a better position in search or categories. Online checkout is not switched on yet, so no payment is taken on this site; sponsor booking is by email enquiry to hello@stackpile.dev and slots are confirmed by reply. The":"Sponsor placements स्पष्ट रूप से लेबल किए जाने और टूल rankings से अलग रखे जाने के लिए डिज़ाइन किए गए हैं, ताकि कोई sponsor search या categories में बेहतर स्थान कभी न खरीद सके। Online checkout अभी चालू नहीं है, इसलिए इस site पर कोई payment नहीं लिया जाता; sponsor booking hello@stackpile.dev पर email पूछताछ द्वारा होती है और slots उत्तर द्वारा पुष्ट किए जाते हैं।","Sponsors page":"sponsors पृष्ठ","gives the current status and a contact route for enquiries.":"में वर्तमान स्थिति और पूछताछ के लिए संपर्क मार्ग दिया गया है।","Can I use Stackpile at work or for a business?":"क्या Stackpile का उपयोग काम पर या व्यवसाय के लिए किया जा सकता है?","Yes, the tools are free for everyday work use, and the files you create are yours to use. There is no team plan, seat licence or invoice for tool access, because there are no accounts. If your organisation wants to support the project, the":"हाँ, टूल रोज़मर्रा के कार्य उपयोग के लिए मुफ़्त हैं, और आपके द्वारा बनाई गई files आपके उपयोग के लिए हैं। कोई team plan, seat licence या टूल पहुँच के लिए invoice नहीं है, क्योंकि कोई खाते नहीं हैं। यदि आपका संगठन project का समर्थन करना चाहता है, तो","is the route. As with any tool, check outputs before they reach customers, filings or production systems, per the":"ही मार्ग है। किसी भी टूल की तरह, outputs की जाँच करें, इससे पहले कि वे customers, filings या production systems तक पहुँचें, जैसा कि यहाँ कहा गया है —","Terms":"शर्तें","How Stackpile works":"Stackpile कैसे काम करता है","What is Stackpile, exactly?":"Stackpile ठीक-ठीक क्या है?","Stackpile is a browser workspace of more than 1,000 tools across 27 categories, covering PDF, Office documents, images, media, data formats, SQL, data engineering, development, security, money, health, medical coding reference and more. Tools such as":"Stackpile 27 categories में 1,000 से अधिक टूल का browser workspace है, जिसमें PDF, Office दस्तावेज़, images, media, data formats, SQL, data engineering, development, security, money, health, medical coding reference और अधिक शामिल हैं। ऐसे टूल, जैसे —","all run on your device, with nothing to install and no account to create.":"सभी आपके डिवाइस पर चलते हैं, बिना कुछ install किए और बिना खाता बनाए।","How do I find the right tool quickly?":"मैं सही टूल जल्दी कैसे खोजूँ?","Press Ctrl+K and type what you want to do, in plain words such as “merge pdf” or “csv to json”. You can also drop a file onto the home page and Stackpile suggests tools that accept it, browse the 27 categories, or return to recent and favourite tools kept in your browser. Search understands formats too, so “docx” finds":"Ctrl+K दबाएँ और सरल शब्दों में टाइप करें कि आप क्या करना चाहते हैं, जैसे “merge pdf” या “csv to json”। आप home page पर file भी छोड़ सकते हैं और Stackpile उसे स्वीकार करने वाले टूल सुझाता है, 27 categories देख सकते हैं, या आपके browser में रखे हाल के और पसंदीदा टूल पर लौट सकते हैं। Search formats को भी समझता है, इसलिए “docx” खोजने पर मिलता है —","and its neighbours.":"और उसके पड़ोसी।","Does it work offline?":"क्या यह offline काम करता है?","Yes, with one honest boundary. After your first online visit, the app shell is stored on your device (about 5 MB, the files that first load already downloaded), so Stackpile opens offline and installs as an app. Tools in the shell run without a connection, and lazy tool files, engines and models you have used once are kept for offline use. First use of a tool or model you have never opened, such as":"हाँ, एक ईमानदार सीमा के साथ। आपकी पहली online यात्रा के बाद, app shell आपके डिवाइस पर संग्रहीत होता है (लगभग 5 MB, वे files जो पहली load पहले ही download कर चुकी होती है), इसलिए Stackpile offline खुलता है और app के रूप में install होता है। Shell के टूल बिना connection चलते हैं, और एक बार उपयोग किए गए lazy tool files, engines और models offline उपयोग के लिए रखे जाते हैं। किसी टूल या model का पहला उपयोग जिसे आपने कभी नहीं खोला, जैसे —","'s model, still needs one online download. P2P rooms and cloud AI need a connection while used.":"का model, फिर भी एक online download माँगता है। P2P rooms और cloud AI को उपयोग के दौरान connection चाहिए।","Why do some AI tools download a model first?":"कुछ AI टूल पहले model क्यों download करते हैं?","On-device AI needs the model on your device before it can run. Sizes are stated on each tool and range from about 1.3 MB for face blurring to roughly 610 MB for the largest code model;":"डिवाइस पर AI को चलने से पहले model आपके डिवाइस पर चाहिए। आकार प्रत्येक टूल पर बताए गए हैं और face blurring के लिए लगभग 1.3 MB से सबसे बड़े code model के लिए लगभग 610 MB तक हैं;","AI Chat":"AI चैट","is about 488 MB. The download happens once, your browser caches it, and afterwards the tool works locally, including offline in the loaded tab.":"लगभग 488 MB है। Download एक बार होता है, आपका browser उसे cache करता है, और उसके बाद टूल स्थानीय रूप से काम करता है, load किए गए tab में offline भी।","Which languages does Stackpile support?":"Stackpile किन भाषाओं का समर्थन करता है?","The language picker offers 22 interface languages. Sixteen international languages — Spanish, French, German, Portuguese, Indonesian, Vietnamese, Arabic, Japanese, Italian, Dutch, Polish, Turkish, Russian, Ukrainian, Chinese and Korean — have full instant dictionaries and localized pages, and Hindi and Telugu switch instantly too. Full article text can translate on your device after a one-time model download where a model is available; other languages cover the interface with English fallback. For translating your own text,":"भाषा चयनकर्ता 22 इंटरफ़ेस भाषाएँ देता है। सोलह अंतरराष्ट्रीय भाषाओं — स्पेनिश, फ्रेंच, जर्मन, पुर्तगाली, इंडोनेशियाई, वियतनामी, अरबी, जापानी, इतालवी, डच, पोलिश, तुर्की, रूसी, यूक्रेनी, चीनी और कोरियाई — के पास पूर्ण तत्काल शब्दकोश और स्थानीयकृत पेज हैं, और हिंदी व तेलुगु भी तुरंत बदल जाते हैं। जहाँ मॉडल उपलब्ध हो, वहाँ एक बार मॉडल डाउनलोड करने के बाद पूरा लेख आपके डिवाइस पर अनुवाद हो सकता है; अन्य भाषाएँ अंग्रेज़ी फ़ॉलबैक के साथ इंटरफ़ेस को कवर करती हैं। अपने टेक्स्ट का अनुवाद करने के लिए,","AI Translate":"AI अनुवाद","runs a model on your device. Language coverage improves over time, and corrections are welcome through the":"आपके डिवाइस पर model चलाता है। भाषा कवरेज समय के साथ सुधरता है, और सुधार यहाँ स्वागत योग्य हैं —","Where are the guides and explanations?":"Guides और स्पष्टीकरण कहाँ हैं?","Nearly every tool has a matching guide in the":"लगभग हर टूल के लिए मिलती-जुलती guide यहाँ है —","Stackpile Blog":"Stackpile ब्लॉग",", explaining what the tool does, its settings, limits and common mistakes, with examples. Tool pages also carry their own notes and questions. Start from the tool, such as":", जो समझाती है कि टूल क्या करता है, उसकी settings, सीमाएँ और सामान्य गलतियाँ, उदाहरणों के साथ। टूल pages में उनके अपने notes और प्रश्न भी होते हैं। टूल से शुरू करें, जैसे —",", and follow its guide link when you want the deeper explanation before trusting an important file to it.":", और जब आप महत्वपूर्ण file उस पर भरोसा करने से पहले गहरी व्याख्या चाहते हैं, तो उसके guide link का पालन करें।","Who makes Stackpile, and is this the official site?":"Stackpile कौन बनाता है, और क्या यह आधिकारिक site है?","Yes, stackpile.dev is the official address; sites elsewhere using the Stackpile name are not affiliated with it. Stackpile is designed, built and maintained by Sainath, a data engineer, alongside the Data Engineer Hub blog. Questions, corrections and tool requests are welcome through the":"हाँ, stackpile.dev आधिकारिक पता है; अन्य जगह Stackpile नाम का उपयोग करने वाली sites इससे संबद्ध नहीं हैं। Stackpile को Sainath, एक data engineer, द्वारा Data Engineer Hub blog के साथ डिज़ाइन, निर्मित और बनाए रखा जाता है। प्रश्न, सुधार और टूल अनुरोध यहाँ स्वागत योग्य हैं —",", and the":", और","About page":"About पृष्ठ","explains the project in more detail.":"project को अधिक विस्तार से समझाता है।","Troubleshooting":"समस्या निवारण","A tool will not load. What should I try?":"कोई टूल load नहीं होगा। मुझे क्या आज़माना चाहिए?","First, hard-refresh the page so your browser fetches the newest files instead of a stale cached copy. Then check your connection, because some tools load their engine on first use. If it still fails, try a private window to rule out an extension, and another modern browser if you have one. Report the tool name and browser through the":"पहले, page को hard-refresh करें ताकि आपका browser पुरानी cached copy के बजाय नवीनतम files लाए। फिर अपना connection जाँचें, क्योंकि कुछ टूल पहले उपयोग पर अपना engine load करते हैं। यदि यह फिर भी विफल हो, तो extension को खारिज करने के लिए निजी window आज़माएँ, और यदि आपके पास हो तो दूसरा आधुनिक browser। टूल नाम और browser यहाँ report करें —","Report a bug page":"bug report पृष्ठ","if it persists.":"यदि यह बना रहता है।","The result looks wrong. How do I check it?":"Result गलत लगता है। मैं इसे कैसे जाँचूँ?","Run the same tool on a small sample file where you already know the correct answer, then compare. Check the settings you chose, especially quality, page range and output format, and read the tool's stated limits;":"उसी टूल को छोटे sample file पर चलाएँ जहाँ आप सही उत्तर पहले से जानते हैं, फिर तुलना करें। अपने द्वारा चुनी गई settings जाँचें, विशेष रूप से quality, page range और output format, और टूल की बताई गई सीमाएँ पढ़ें;",", for example, keeps text rather than layout. If the sample also fails, report the file's shape, never the file itself, via the":", उदाहरण के लिए, layout के बजाय टेक्स्ट रखता है। यदि sample भी विफल हो, तो file का आकार report करें, file स्वयं कभी नहीं, यहाँ के माध्यम से —","A huge file stalls or the tab freezes. Why?":"बहुत बड़ी file अटकती है या tab जम जाता है। क्यों?","Your browser is doing all the work, so a very large PDF, long video or big spreadsheet can exhaust its memory. Split the job into smaller pieces, close other heavy tabs, lower quality or resolution settings, and prefer a desktop for the largest files. Shrinking first with":"आपका browser सारा काम कर रहा है, इसलिए बहुत बड़ी PDF, लंबा video या बड़ी spreadsheet उसकी memory समाप्त कर सकती है। काम को छोटे हिस्सों में बाँटें, अन्य भारी tabs बंद करें, quality या resolution settings घटाएँ, और सबसे बड़ी files के लिए desktop पसंद करें। पहले इसके साथ छोटा करना —","often turns an impossible job into an easy one.":"अक्सर असंभव काम को आसान काम में बदल देता है।","My download did not save. Where is it?":"मेरा download save नहीं हुआ। वह कहाँ है?","Check your browser's downloads list and its default download folder first, then look for a blocked-download or multiple-download prompt near the address bar, which some browsers show quietly. If the result is still on screen, use the tool's download button again before closing the tab, because results live only in that tab. Nothing is kept on a server to re-download later.":"पहले अपने browser की downloads सूची और उसका default download folder जाँचें, फिर address bar के पास blocked-download या multiple-download prompt देखें, जिसे कुछ browsers चुपचाप दिखाते हैं। यदि result अभी भी screen पर है, तो tab बंद करने से पहले टूल के download button का फिर उपयोग करें, क्योंकि results केवल उस tab में रहते हैं। बाद में फिर download करने के लिए server पर कुछ नहीं रखा जाता।","Why is the first AI run so slow?":"पहला AI run इतना धीमा क्यों है?","The first run downloads the model, which ranges from about 1.3 MB to roughly 610 MB depending on the tool, and then your device has to load and run it. Later runs reuse the cached model and feel much faster. A wired or strong Wi-Fi connection helps for the big models, such as":"पहला run model download करता है, जो टूल के अनुसार लगभग 1.3 MB से लगभग 610 MB तक होता है, और फिर आपके डिवाइस को उसे load और run करना होता है। बाद के runs cached model का फिर उपयोग करते हैं और बहुत तेज़ लगते हैं। Wired या मज़बूत Wi-Fi connection बड़े models में मदद करता है, जैसे —","at about 488 MB, and phones will always be slower than desktops.":"लगभग 488 MB पर, और phones हमेशा desktops से धीमे होंगे।","How do I reset Stackpile completely?":"मैं Stackpile को पूरी तरह reset कैसे करूँ?","Clear site data for stackpile.dev in your browser settings. That removes recent tools, favourites, theme and language choices, drafts, cached models and any remembered API key from":"अपने browser settings में stackpile.dev के लिए site data साफ़ करें। इससे हाल के टूल, पसंदीदा, theme और भाषा विकल्प, drafts, cached models और यहाँ याद रखी गई कोई API key हट जाती है —",". Your downloaded results stay wherever you saved them, because they are ordinary files on your device. After clearing, Stackpile behaves like a first visit, with no account needed to start again.":"। आपके download किए गए results वहीं रहते हैं जहाँ आपने उन्हें save किया था, क्योंकि वे आपके डिवाइस पर सामान्य files हैं। साफ़ करने के बाद, Stackpile पहली यात्रा जैसा व्यवहार करता है, फिर शुरू करने के लिए किसी खाते की आवश्यकता नहीं।","Trust and accuracy":"भरोसा और सटीकता","Can I rely on the results?":"क्या results पर भरोसा किया जा सकता है?","Tools are tested, and limits are stated on the tool rather than hidden, but you remain responsible for checking an output before it goes into production, an invoice, a filing or a claim. Spot-check totals, page counts and a few converted rows against the original. The":"टूल tested हैं, और सीमाएँ छिपाने के बजाय टूल पर बताई जाती हैं, लेकिन output के production, invoice, filing या claim में जाने से पहले उसकी जाँच की ज़िम्मेदारी आपकी रहती है। Totals, page counts और कुछ converted rows को मूल से spot-check करें।","set out this responsibility, and reporting a wrong result through the":"में यह ज़िम्मेदारी बताई गई है, और गलत result की report यहाँ करने से —","gets it investigated.":"उसकी जाँच होती है।","Are finance, medical and legal tools advice?":"क्या finance, medical और legal टूल सलाह हैं?","No. Calculators and reference tools, from":"नहीं। Calculators और reference टूल, — से","GST Calculator":"GST कैलकुलेटर","to medical coding lookups, are aids for checking and learning, not professional advice for your situation. Rules, rates and codes change, and your circumstances matter. Confirm important figures with the official source or a qualified professional before filing, billing, treating or signing anything based on a result.":"medical coding lookups तक, जाँच और सीखने के साधन हैं, आपकी स्थिति के लिए पेशेवर सलाह नहीं। नियम, दरें और codes बदलते हैं, और आपकी परिस्थितियाँ महत्वपूर्ण हैं। किसी result के आधार पर filing, billing, उपचार या हस्ताक्षर करने से पहले महत्वपूर्ण आंकड़े आधिकारिक स्रोत या योग्य पेशेवर से पुष्ट करें।","How current are rates, codes and reference data?":"दरें, codes और reference data कितने वर्तमान हैं?","Reference data is stamped or dated where it matters, and tools warn you to verify before acting when figures can change, such as tax slabs, savings rates or coding updates. Treat any number as a starting point and check it against the current official publication for the period you are working on. If you spot stale data, the":"Reference data जहाँ महत्वपूर्ण है वहाँ stamped या dated होता है, और जब आंकड़े बदल सकते हैं, जैसे tax slabs, savings rates या coding updates, तो टूल कार्य करने से पहले सत्यापित करने की चेतावनी देते हैं। किसी भी संख्या को प्रारंभिक बिंदु समझें और जिस अवधि पर आप काम कर रहे हैं, उसके लिए वर्तमान आधिकारिक प्रकाशन से उसकी जाँच करें। यदि आपको पुराना data दिखे, तो","is the fastest way to flag it.":"उसे flag करने का सबसे तेज़ तरीका है।"});
  Object.assign(PHRASES.te,{"Privacy and on-device processing":"గోప్యత మరియు పరికరంలోనే ప్రాసెసింగ్","No. Stackpile tools run inside your browser tab, so the files and text you open stay on your device while they are processed. There is no upload step, no account and no server copy to delete later. A small number of tools contact the network on purpose, and those cases are named in the next answer and on the":"కాదు. Stackpile టూల్స్ మీ బ్రౌజర్ ట్యాబ్ లోపలే నడుస్తాయి, కాబట్టి మీరు తెరిచే ఫైళ్లు మరియు టెక్స్ట్ ప్రాసెస్ అవుతున్నప్పుడు మీ పరికరంలోనే ఉంటాయి. అప్‌లోడ్ దశ లేదు, ఖాతా లేదు, తర్వాత తొలగించడానికి సర్వర్‌లో కాపీ లేదు. కొన్ని టూల్స్ ఉద్దేశపూర్వకంగా నెట్‌వర్క్‌ను సంప్రదిస్తాయి, ఆ సందర్భాలు తదుపరి సమాధానంలో మరియు ఇక్కడ పేర్కొనబడ్డాయి —","Privacy page":"గోప్యత పేజీ","What ever leaves my device?":"నా పరికరం నుండి ఎప్పుడైనా ఏది బయటకు వెళ్తుంది?","Only a short, named list. Fonts and some libraries or AI models download to your browser.":"చిన్నదైన, పేరు పెట్టిన జాబితా మాత్రమే. ఫాంట్‌లు మరియు కొన్ని లైబ్రరీలు లేదా AI మోడళ్లు మీ బ్రౌజర్‌కు డౌన్‌లోడ్ అవుతాయి.","DNS Lookup":"DNS లుకప్","sends the hostname you type to a public resolver. The":"మీరు టైప్ చేసే hostnameను పబ్లిక్ resolverకు పంపుతుంది.","API Tester":"API టెస్టర్","and":"మరియు","WebSocket Tester":"WebSocket టెస్టర్","send exactly what you type to the address you enter. Cloud AI tools using your own key send your content to that provider, as explained under Security. In":"మీరు టైప్ చేసేదాన్ని సరిగ్గా మీరు నమోదు చేసిన చిరునామాకే పంపుతాయి. మీ స్వంత keyను ఉపయోగించే Cloud AI టూల్స్ మీ కంటెంట్‌ను ఆ providerకు పంపుతాయి, భద్రతా విభాగం కింద వివరించినట్లుగా.","P2P Share":"P2P షేర్","and whiteboard rooms, your file or board goes directly to the people you invite; our server only introduces the browsers, as the next answer explains.":"మరియు whiteboard roomsలో, మీ file లేదా board మీరు ఆహ్వానించిన వారికే నేరుగా వెళ్తుంది; మా server browsersను పరిచయం మాత్రమే చేస్తుంది, తదుపరి సమాధానం వివరించినట్లుగా.","How does P2P Share work — does my file go through your server?":"P2P Share ఎలా పని చేస్తుంది — నా file మీ server ద్వారా వెళ్తుందా?","No. Our server stores a room code and passes connection details between you and your invitees — that is all. Files, whiteboard and chat travel directly between browsers over an encrypted WebRTC connection, never through our server, so we cannot see, store or recover them. The server does see that a room was created, when, and the network addresses joining it; records are deleted when the room closes or expires after 15 minutes idle. Every join needs host approval, there is no relay, and manual mode uses no server. Details are on the":"కాదు. మా server ఒక room codeను నిల్వ చేసి, మీకు మరియు మీ ఆహ్వానితులకు మధ్య connection వివరాలను అందిస్తుంది — అంతే. Files, whiteboard మరియు chat encrypted WebRTC connection ద్వారా browsers మధ్య నేరుగా వెళ్తాయి, ఎప్పుడూ మా server ద్వారా కాదు, కాబట్టి మేము వాటిని చూడలేము, నిల్వ చేయలేము లేదా తిరిగి పొందలేము. Room సృష్టించబడిందని, ఎప్పుడని, దానిలో చేరే network చిరునామాలను server చూస్తుంది; room మూసివేసినప్పుడు లేదా 15 నిమిషాలు నిష్క్రియంగా ఉన్న తర్వాత గడువు ముగిసినప్పుడు records తొలగించబడతాయి. ప్రతి joinకు host ఆమోదం అవసరం, relay లేదు, manual mode ఏ serverనూ ఉపయోగించదు. వివరాలు ఇక్కడ ఉన్నాయి —","Do I need an account, and am I tracked?":"నాకు ఖాతా అవసరమా, నన్ను track చేస్తున్నారా?","No account is needed for any tool, and there are no advertising cookies or analytics scripts watching what you open. Stackpile cannot see your files, your inputs or your results, because processing happens locally. Optional support payments happen on the payment provider's own site, not here. The":"ఏ టూల్‌కూ ఖాతా అవసరం లేదు, మీరు ఏది తెరుస్తున్నారో గమనించే advertising cookies లేదా analytics scripts లేవు. ప్రాసెసింగ్ స్థానికంగా జరుగుతుంది కాబట్టి Stackpile మీ files, మీ inputs లేదా మీ results చూడలేదు. ఐచ్ఛిక support payments payment provider యొక్క స్వంత siteలో జరుగుతాయి, ఇక్కడ కాదు.","Cookies page":"Cookies పేజీ","lists the small amount of data kept in your browser instead.":"లో మీ browserలో ఉంచబడిన కొద్దిపాటి data జాబితా ఉంది.","What is stored in my browser, and how do I clear it?":"నా browserలో ఏది నిల్వ అవుతుంది, దాన్ని నేను ఎలా శుభ్రం చేయాలి?","Your browser keeps small local data: recently opened tools (up to twelve), favourites, most-used counts, theme and language choices, and drafts or recent files for tools that offer them. It sits in localStorage and IndexedDB on your device only. Clear it any time by deleting site data for stackpile.dev in your browser settings, as the":"మీ browser చిన్న స్థానిక dataను ఉంచుతుంది: ఇటీవల తెరిచిన టూల్స్ (గరిష్ఠంగా పన్నెండు), ఇష్టమైనవి, అత్యధికంగా ఉపయోగించిన లెక్కలు, theme మరియు భాష ఎంపికలు, మరియు ఆ సదుపాయం ఇచ్చే టూల్స్ కోసం drafts లేదా ఇటీవలి files. ఇది మీ పరికరంలో మాత్రమే localStorage మరియు IndexedDBలో ఉంటుంది. మీ browser settingsలో stackpile.dev కోసం site dataను తొలగించి దీన్ని ఎప్పుడైనా శుభ్రం చేయండి,","describes.":"లో వివరించినట్లుగా.","Can I use Stackpile for confidential work files?":"గోప్యమైన పని files కోసం Stackpileను ఉపయోగించవచ్చా?","On-device processing makes Stackpile a reasonable fit for sensitive documents, since files are not uploaded for conversion, merging or cleanup. Still check your employer's policy first, because some workplaces restrict browser tools regardless of design. Avoid the network tools for secrets: anything typed into the":"పరికరంలోనే ప్రాసెసింగ్ Stackpileను సున్నితమైన పత్రాలకు సరైన ఎంపికగా చేస్తుంది, ఎందుకంటే conversion, merging లేదా cleanup కోసం files అప్‌లోడ్ కావు. అయినా ముందు మీ యజమాని విధానాన్ని తనిఖీ చేయండి, ఎందుకంటే కొన్ని కార్యాలయాలు రూపకల్పన ఎలా ఉన్నా browser toolsను పరిమితం చేస్తాయి. Secrets కోసం network toolsను నివారించండి: మీరు టైప్ చేసేది ఏదైనా —","goes to the address you enter, by design.":"— అది రూపకల్పన ప్రకారం మీరు నమోదు చేసిన చిరునామాకే వెళ్తుంది.","Is it safe for patient, client or children's data?":"రోగి, client లేదా పిల్లల data కోసం ఇది సురక్షితమా?","Treat Stackpile as a general-purpose toolkit, not a regulated system. On-device tools such as":"Stackpileను సాధారణ ప్రయోజన toolkitగా భావించండి, నియంత్రిత వ్యవస్థగా కాదు. పరికరంలోనే నడిచే టూల్స్, ఉదాహరణకు —","keep documents local, which helps, but Stackpile is not directed at children and offers no compliance certification. Never paste patient identifiers, client secrets or a child's details into cloud AI tools, the":"పత్రాలను స్థానికంగా ఉంచుతాయి, ఇది సహాయపడుతుంది, కానీ Stackpile పిల్లల కోసం ఉద్దేశించబడలేదు మరియు ఏ compliance certification ఇవ్వదు. రోగి గుర్తింపులు, client secrets లేదా పిల్లవాడి వివరాలను ఎప్పుడూ cloud AI toolsలో, —","or any tool that contacts a network.":"— లేదా networkను సంప్రదించే ఏ టూల్‌లోనూ పెట్టకండి.","How can I check the privacy claims myself?":"గోప్యత వాదనలను నేనే ఎలా తనిఖీ చేయగలను?","Open your browser's developer tools, watch the Network tab, then run a tool such as":"మీ browser developer tools తెరవండి, Network tab చూడండి, తర్వాత ఒక టూల్‌ను నడపండి, ఉదాహరణకు —","on a sample file: you should see the page and its libraries load, not your document leave. You can also load a tool, switch on airplane mode, and keep working. The":"ఒక sample fileపై: page మరియు దాని libraries load అవ్వడం మీరు చూడాలి, మీ పత్రం బయటకు వెళ్లడం కాదు. మీరు ఒక టూల్‌ను load చేసి, airplane mode ఆన్ చేసి, పని కొనసాగించవచ్చు.","Security page":"భద్రత పేజీ","explain each network case in plain words.":"లో ప్రతి network సందర్భం సరళమైన మాటల్లో వివరించబడింది.","Limits and formats":"పరిమితులు మరియు formats","Can I compress a PDF under a specific size, like 2 MB?":"PDFను నిర్దిష్ట పరిమాణం కంటే తక్కువగా, ఉదాహరణకు 2 MB, compress చేయవచ్చా?","Yes.":"అవును.","has a Target size level with Under 1, 2, 5 and 10 MB presets (or your own MB/KB number): it tries quality levels best-first until the file fits, shows original and compressed previews side by side before you commit, and says plainly if the target cannot be met, with the smallest size it reached. If even that is over an upload cap,":"లో Target size స్థాయి ఉంది, దీనిలో Under 1, 2, 5 మరియు 10 MB presets ఉన్నాయి (లేదా మీ స్వంత MB/KB సంఖ్య): file సరిపోయే వరకు quality స్థాయిలను ఉత్తమం నుండి ప్రారంభించి ప్రయత్నిస్తుంది, మీరు ఖరారు చేసే ముందు అసలు మరియు compressed previews పక్కపక్కనే చూపిస్తుంది, మరియు లక్ష్యం నెరవేరకపోతే, అది చేరుకున్న అతిచిన్న పరిమాణంతో సహా స్పష్టంగా చెబుతుంది. అది కూడా upload పరిమితి కంటే ఎక్కువైతే,","Split PDF by File Size":"ఫైల్ పరిమాణం ద్వారా PDF విభజించండి","cuts it into parts under the limit instead. Both run on your device; nothing is uploaded.":"బదులుగా దాన్ని పరిమితి కంటే చిన్న భాగాలుగా కత్తిరిస్తుంది. రెండూ మీ పరికరంలోనే నడుస్తాయి; ఏదీ అప్‌లోడ్ కాదు.","Is there a file-size limit?":"file పరిమాణ పరిమితి ఉందా?","There is no per-file limit set by Stackpile and no daily quota, because your device does the work. The real ceiling is your browser's memory and processor: a huge PDF, a long video or a 610 MB AI model can stall a modest phone. If a job struggles, split the file, lower the quality setting, or move to a desktop browser.":"Stackpile నిర్ణయించిన ప్రతి-file పరిమితి లేదు, రోజువారీ quota లేదు, ఎందుకంటే పని మీ పరికరమే చేస్తుంది. నిజమైన పరిమితి మీ browser memory మరియు processor: భారీ PDF, పొడవైన video లేదా 610 MB AI model సాధారణ phoneను నిలిపివేయవచ్చు. ఒక పని కష్టపడితే, fileను విభజించండి, quality setting తగ్గించండి, లేదా desktop browserకు మారండి.","helps shrink oversized documents first.":"ముందుగా అతిపెద్ద పత్రాలను చిన్నవిగా చేయడంలో సహాయపడుతుంది.","Can I process several files at once?":"ఒకేసారి అనేక files ప్రాసెస్ చేయవచ్చా?","Many tools accept a batch. Drop several PDFs into":"అనేక టూల్స్ batchను అంగీకరిస్తాయి. అనేక PDFs వేయండి —",", several images into":", అనేక images వేయండి —",", or a folder of rows into a data converter, and the tool works through them together where that makes sense. Batch support varies by tool, so check the drop area wording. Very large batches still share your device's memory, so smaller groups finish more reliably.":", లేదా rows folderను data converterలో వేయండి, అది సమంజసమైన చోట టూల్ వాటిని కలిసి ప్రాసెస్ చేస్తుంది. Batch మద్దతు టూల్‌ను బట్టి మారుతుంది, కాబట్టి drop ప్రాంతంలోని వాక్యాన్ని తనిఖీ చేయండి. చాలా పెద్ద batches అయినా మీ పరికర memoryనే పంచుకుంటాయి, కాబట్టి చిన్న సమూహాలు మరింత నమ్మకంగా పూర్తవుతాయి.","Which tools are partial or limited?":"ఏ టూల్స్ పాక్షికం లేదా పరిమితం?","Four tools carry a plain “Partial” label: the video compressor, converter and trimmer re-encode through your browser, so output formats and quality depend on its encoders, and":"నాలుగు టూల్స్‌పై స్పష్టమైన “Partial” లేబుల్ ఉంది: video compressor, converter మరియు trimmer మీ browser ద్వారా మళ్లీ encode చేస్తాయి, కాబట్టి output formats మరియు quality దాని encodersపై ఆధారపడతాయి, మరియు","AI Colourise":"AI రంగు వేయండి","guesses colours rather than recovering originals.":"అసలు రంగులను తిరిగి పొందే బదులు రంగులను ఊహిస్తుంది.","rebuilds headings, tables and images as a clean re-layout rather than an exact photocopy, and scanned pages are read by an in-tool OCR fallback (up to 20 scanned pages per run) in PDF to Word, PDF to Excel and Extract Text. Each limited tool states its exact limit on its own page before you run it.":"headings, tables మరియు imagesను ఖచ్చితమైన photocopyగా కాకుండా శుభ్రమైన కొత్త layoutగా మళ్లీ నిర్మిస్తుంది, మరియు scanned pages PDF to Word, PDF to Excel మరియు Extract Textలలో టూల్ లోపలి OCR fallback ద్వారా చదవబడతాయి (ప్రతి runకు గరిష్ఠంగా 20 scanned pages). ప్రతి పరిమిత టూల్ మీరు నడిపే ముందు దాని స్వంత pageలో దాని ఖచ్చితమైన పరిమితిని చెబుతుంది.","Are any tools just placeholders?":"ఏవైనా టూల్స్ కేవలం placeholders మాత్రమేనా?","A handful of pages exist for tools that are not built yet, such as some exotic PDF and video ideas. They are kept out of search results and the sitemap, and they do not pretend to process your file. Everything listed in the categories and search is meant to work today. If a tool looks unfinished, tell the maker through the":"ఇంకా నిర్మించని టూల్స్ కోసం కొన్ని pages ఉన్నాయి, ఉదాహరణకు కొన్ని వింత PDF మరియు video ఆలోచనలు. వాటిని search results మరియు sitemap నుండి దూరంగా ఉంచుతారు, మరియు అవి మీ fileను ప్రాసెస్ చేస్తున్నట్లు నటించవు. Categories మరియు searchలో జాబితా చేయబడిన ప్రతిదీ ఈరోజు పని చేయడానికే ఉద్దేశించబడింది. ఒక టూల్ అసంపూర్ణంగా అనిపిస్తే, తయారీదారుకు ఇక్కడ చెప్పండి —","Contact page":"సంప్రదింపు పేజీ","so it can be fixed or removed.":"దాన్ని సరిచేయడానికి లేదా తొలగించడానికి.","Which file formats are covered?":"ఏ file formats కవర్ చేయబడ్డాయి?","Coverage is broad: PDF; Office documents such as DOCX, XLSX and PPTX plus OpenDocument ODT and ODS; images including JPG, PNG, WebP and SVG; audio and video; archives such as ZIP; and data formats including CSV, JSON, XML, SQL and YAML. Start from a converter like":"కవరేజ్ విస్తృతమైనది: PDF; DOCX, XLSX మరియు PPTX వంటి Office పత్రాలు మరియు OpenDocument ODT మరియు ODS; JPG, PNG, WebP మరియు SVGతో సహా images; audio మరియు video; ZIP వంటి archives; మరియు CSV, JSON, XML, SQL మరియు YAMLతో సహా data formats. ఒక converterతో ప్రారంభించండి, ఉదాహరణకు —","or":"లేదా","CSV to JSON":"CSV నుండి JSON",", and the category pages list every format family.":", మరియు category pages ప్రతి format కుటుంబాన్ని జాబితా చేస్తాయి.","Will conversion keep my layout and quality?":"conversion నా layout మరియు qualityను నిలుపుతుందా?","It depends on the direction. PDF tools that edit pages directly keep layout well, while rebuilding formats, such as":"ఇది దిశపై ఆధారపడుతుంది. Pagesను నేరుగా edit చేసే PDF టూల్స్ layoutను బాగా నిలుపుతాయి, అయితే మళ్లీ నిర్మించే formats, ఉదాహరణకు —","PDF to PPTX":"PDF నుండి PPTX","or PDF to Word, preserve text and rough structure rather than exact design. Image and video tools trade quality for size using settings you control. Always open the result and check fonts, tables and page breaks before sending it anywhere important.":"లేదా PDF to Word, ఖచ్చితమైన రూపకల్పన కంటే టెక్స్ట్ మరియు స్థూల నిర్మాణాన్ని నిలుపుతాయి. Image మరియు video టూల్స్ మీరు నియంత్రించే settingsను ఉపయోగించి పరిమాణం కోసం qualityను మార్పిడి చేస్తాయి. ముఖ్యమైన చోటికి పంపే ముందు ఎల్లప్పుడూ result తెరిచి fonts, tables మరియు page breaks తనిఖీ చేయండి.","Does Stackpile work on phones and every browser?":"Stackpile phones మరియు ప్రతి browserలో పని చేస్తుందా?","Yes, on modern Chrome, Edge, Firefox and Safari, on phones, tablets and desktops, with nothing to install. Light tools such as":"అవును, ఆధునిక Chrome, Edge, Firefox మరియు Safariలో, phones, tablets మరియు desktopsలో, ఏదీ install చేయకుండా. తేలికపాటి టూల్స్, ఉదాహరణకు —","Unit Converter":"యూనిట్ కన్వర్టర్","run happily on a phone. Heavy jobs, including video re-encoding and the largest AI models, are faster and more reliable on a desktop with more memory. Keep your browser updated, because several tools rely on recent browser features.":"phoneలో సంతోషంగా నడుస్తాయి. Video re-encoding మరియు అతిపెద్ద AI modelsతో సహా భారీ పనులు, ఎక్కువ memory ఉన్న desktopలో వేగంగా మరియు మరింత నమ్మకంగా ఉంటాయి. మీ browserను updatedగా ఉంచండి, ఎందుకంటే అనేక టూల్స్ ఇటీవలి browser లక్షణాలపై ఆధారపడతాయి.","Security and keys":"భద్రత మరియు keys","Do the AI tools need an API key?":"AI టూల్స్‌కు API key అవసరమా?","The on-device AI tools need no key at all: models such as the roughly 39 MB one behind":"పరికరంలోనే నడిచే AI టూల్స్‌కు అస్సలు key అవసరం లేదు: సుమారు 39 MB ఉన్నది వంటి models —","AI Transcribe":"AI ట్రాన్స్‌క్రైబ్","download once and run locally. Separately, some cloud AI tools can use your own API key through":"ఒకసారి download అయి స్థానికంగా నడుస్తాయి. విడిగా, కొన్ని cloud AI టూల్స్ మీ స్వంత API keyను ఇక్కడ ఉపయోగించవచ్చు —","AI Settings":"AI సెట్టింగ్‌లు",". That is optional, never required, and the next answer explains exactly where such a key and your content go.":". అది ఐచ్ఛికం, ఎప్పుడూ అవసరం కాదు, మరియు తదుపరి సమాధానం అటువంటి key మరియు మీ కంటెంట్ ఖచ్చితంగా ఎక్కడికి వెళ్తాయో వివరిస్తుంది.","If I add my own API key, where does it go?":"నేను నా స్వంత API keyను జోడిస్తే, అది ఎక్కడికి వెళ్తుంది?","Your key is stored only on this device. By default it is session-only and disappears when the session ends; it is kept longer only if you tick Remember in":"మీ key ఈ పరికరంలో మాత్రమే నిల్వ అవుతుంది. డిఫాల్ట్‌గా ఇది session కోసం మాత్రమే ఉంటుంది మరియు session ముగిసినప్పుడు అదృశ్యమవుతుంది; మీరు ఇక్కడ Rememberను tick చేస్తేనే ఇది ఎక్కువ కాలం ఉంచబడుతుంది —",". When a cloud AI tool runs, your browser sends your content and key directly to the provider you chose. Stackpile never receives either, but that provider's own terms and privacy policy then apply.":". Cloud AI టూల్ నడిచినప్పుడు, మీ browser మీ కంటెంట్ మరియు keyను మీరు ఎంచుకున్న providerకు నేరుగా పంపుతుంది. Stackpile రెండింటిలో దేన్నీ ఎప్పుడూ స్వీకరించదు, కానీ అప్పుడు ఆ provider యొక్క స్వంత నిబంధనలు మరియు గోప్యతా విధానం వర్తిస్తాయి.","Is it safe to paste passwords or secrets into tools?":"టూల్స్‌లో passwords లేదా secrets paste చేయడం సురక్షితమా?","Generators such as":"ఇలాంటి generators, ఉదాహరణకు —","UUID Generator":"UUID జనరేటర్","create values locally and send nothing anywhere. Even so, never paste a real production password, private key or access token into any website, including this one. Use sample values when testing, keep real secrets in a password manager, and treat the":"విలువలను స్థానికంగా సృష్టిస్తాయి మరియు ఎక్కడికీ ఏదీ పంపవు. అయినా, నిజమైన production password, private key లేదా access tokenను ఈ siteతో సహా ఏ websiteలోనూ ఎప్పుడూ paste చేయకండి. Testing సమయంలో sample విలువలను ఉపయోగించండి, నిజమైన secretsను password managerలో ఉంచండి, మరియు —","as a network tool, because it sends what you type.":"— ను network టూల్‌గా భావించండి, ఎందుకంటే ఇది మీరు టైప్ చేసేదాన్ని పంపుతుంది.","How strong are the encryption tools?":"Encryption టూల్స్ ఎంత బలంగా ఉన్నాయి?","Tools such as":"టూల్స్, ఉదాహరణకు —","Encrypt Text":"టెక్స్ట్ ఎన్‌క్రిప్ట్ చేయండి","File Encrypt":"ఫైల్ ఎన్‌క్రిప్ట్ చేయండి","run locally, so your content and password are not uploaded. Their real strength depends mostly on the password you choose: a long, unique passphrase beats a short clever one. There is no recovery service and no back door, so if you lose the password, the encrypted result cannot be opened by anyone, including Stackpile.":"స్థానికంగా నడుస్తాయి, కాబట్టి మీ కంటెంట్ మరియు password అప్‌లోడ్ కావు. వాటి నిజమైన బలం ప్రధానంగా మీరు ఎంచుకునే passwordపై ఆధారపడుతుంది: పొడవైన, ప్రత్యేకమైన passphrase చిన్న తెలివైన దాని కంటే మెరుగైనది. Recovery service లేదు, back door లేదు, కాబట్టి మీరు password పోగొట్టుకుంటే, encrypted resultను Stackpileతో సహా ఎవరూ తెరవలేరు.","What should I do on a shared or work computer?":"భాగస్వామ్య లేదా పని computerలో నేను ఏమి చేయాలి?","Assume anything saved in the browser can be seen by the next person using that profile. Prefer session-only keys in":"browserలో సేవ్ చేసినది ఏదైనా ఆ profileను ఉపయోగించే తదుపరి వ్యక్తి చూడగలడని భావించండి. ఇక్కడ session కోసం మాత్రమే ఉండే keysను ఇష్టపడండి —",", skip the Remember option, download results to a folder you control, and clear site data for stackpile.dev when you finish. For genuinely sensitive documents, a private device and a private browser window are the safer combination.":", Remember ఎంపికను దాటవేయండి, resultsను మీరు నియంత్రించే folderలోకి download చేయండి, మరియు పూర్తయినప్పుడు stackpile.dev కోసం site dataను శుభ్రం చేయండి. నిజంగా సున్నితమైన పత్రాల కోసం, ప్రైవేట్ పరికరం మరియు ప్రైవేట్ browser window సురక్షితమైన కలయిక.","How do I report a security problem?":"భద్రతా సమస్యను నేను ఎలా నివేదించాలి?","Use the":"దీన్ని ఉపయోగించండి —","and describe what you found, which tool is affected, and the steps that reproduce it, using sample data rather than real files or secrets. Please do not test against other people's data. The":"మరియు మీకు ఏది దొరికింది, ఏ టూల్ ప్రభావితమైంది, మరియు దాన్ని పునరుత్పత్తి చేసే దశలను వివరించండి, నిజమైన files లేదా secretsకు బదులుగా sample dataను ఉపయోగిస్తూ. దయచేసి ఇతర వ్యక్తుల dataపై testing చేయకండి.","summarises how Stackpile handles data, and genuine reports help get issues fixed for everyone using the tools.":"లో Stackpile dataను ఎలా నిర్వహిస్తుందో సారాంశం ఉంది, మరియు నిజమైన reports టూల్స్ ఉపయోగించే ప్రతి ఒక్కరి కోసం సమస్యలను సరిచేయడంలో సహాయపడతాయి.","Pricing and support":"ధర మరియు support","Yes. Every tool is free to use, with no sign-up, no watermark, no per-file charge and no locked “pro” tier hiding the useful settings. That is possible because your device does the processing, so there is no server bill per conversion. Optional ways to support the project exist, and they are described on the":"అవును. ప్రతి టూల్ ఉపయోగించడానికి ఉచితం, sign-up లేకుండా, watermark లేకుండా, ప్రతి-file రుసుము లేకుండా మరియు ఉపయోగకరమైన settingsను దాచే మూసివేసిన “pro” స్థాయి లేకుండా. ఇది సాధ్యం ఎందుకంటే ప్రాసెసింగ్ మీ పరికరమే చేస్తుంది, కాబట్టి ప్రతి conversionకు server బిల్లు లేదు. Projectకు మద్దతు ఇచ్చే ఐచ్ఛిక మార్గాలు ఉన్నాయి, మరియు అవి ఇక్కడ వివరించబడ్డాయి —","Support page":"support పేజీ",", but ignoring them changes nothing about the tools.":", కానీ వాటిని విస్మరించడం వల్ల టూల్స్ గురించి ఏమీ మారదు.","What does supporting Stackpile buy me?":"Stackpileకు మద్దతు ఇవ్వడం వల్ల నాకు ఏమి లభిస్తుంది?","Nothing is unlocked, because nothing is locked. Support is a thank-you that helps cover the domain, hosting and development time behind more than a thousand tools. You can support through the options on the":"ఏదీ unlock కాదు, ఎందుకంటే ఏదీ locked కాదు. Support అనేది వెయ్యికి పైగా టూల్స్ వెనుక ఉన్న domain, hosting మరియు development సమయం ఖర్చును భరించడంలో సహాయపడే కృతజ్ఞత. మీరు ఇక్కడి ఎంపికల ద్వారా మద్దతు ఇవ్వవచ్చు —",", including PayPal and Buy Me a Coffee, or by buying the Data Engineer Kit. Payment is handled by that provider, and Stackpile never sees your card or payment details.":", వాటిలో PayPal మరియు Buy Me a Coffee ఉన్నాయి, లేదా Data Engineer Kit కొనుగోలు చేయడం ద్వారా. Payment ఆ provider ద్వారా నిర్వహించబడుతుంది, మరియు Stackpile మీ card లేదా payment వివరాలను ఎప్పుడూ చూడదు.","What is the Data Engineer Kit, and what about refunds?":"Data Engineer Kit అంటే ఏమిటి, refunds గురించి ఏమిటి?","The Data Engineer Kit is a separate reference product for data engineers, sold through Gumroad at $20 or more on a pay-what-you-want basis; it is not required to use any tool here. Because Gumroad handles that purchase, its checkout and refund process apply. The":"Data Engineer Kit data engineers కోసం ఒక ప్రత్యేక reference product, Gumroad ద్వారా $20 లేదా అంతకంటే ఎక్కువకు pay-what-you-want ప్రాతిపదికన విక్రయించబడుతుంది; ఇక్కడ ఏ టూల్‌ను ఉపయోగించడానికీ ఇది అవసరం లేదు. Gumroad ఆ కొనుగోలును నిర్వహిస్తుంది కాబట్టి, దాని checkout మరియు refund process వర్తిస్తాయి.","Refunds page":"refunds పేజీ","explains the route, and the":"లో మార్గం వివరించబడింది, మరియు","links to the kit.":"kitకు link చేస్తుంది.","Are there sponsor slots or ads?":"sponsor slots లేదా ads ఉన్నాయా?","Sponsor placements are designed to be clearly labelled and kept separate from tool rankings, so a sponsor could never buy a better position in search or categories. Online checkout is not switched on yet, so no payment is taken on this site; sponsor booking is by email enquiry to hello@stackpile.dev and slots are confirmed by reply. The":"Sponsor placements స్పష్టంగా లేబుల్ చేయబడటానికి మరియు టూల్ rankings నుండి వేరుగా ఉంచబడటానికి రూపొందించబడ్డాయి, తద్వారా sponsor search లేదా categoriesలో మెరుగైన స్థానాన్ని ఎప్పుడూ కొనలేడు. Online checkout ఇంకా ఆన్ చేయబడలేదు, కాబట్టి ఈ siteలో ఏ payment తీసుకోబడదు; sponsor booking hello@stackpile.devకు email విచారణ ద్వారా జరుగుతుంది మరియు slots సమాధానం ద్వారా ధృవీకరించబడతాయి.","Sponsors page":"sponsors పేజీ","gives the current status and a contact route for enquiries.":"లో ప్రస్తుత స్థితి మరియు విచారణల కోసం సంప్రదింపు మార్గం ఇవ్వబడింది.","Can I use Stackpile at work or for a business?":"పనిలో లేదా వ్యాపారం కోసం Stackpileను ఉపయోగించవచ్చా?","Yes, the tools are free for everyday work use, and the files you create are yours to use. There is no team plan, seat licence or invoice for tool access, because there are no accounts. If your organisation wants to support the project, the":"అవును, టూల్స్ రోజువారీ పని ఉపయోగం కోసం ఉచితం, మరియు మీరు సృష్టించే files మీ ఉపయోగం కోసమే. Team plan, seat licence లేదా టూల్ యాక్సెస్ కోసం invoice లేదు, ఎందుకంటే ఖాతాలు లేవు. మీ సంస్థ projectకు మద్దతు ఇవ్వాలనుకుంటే,","is the route. As with any tool, check outputs before they reach customers, filings or production systems, per the":"యే మార్గం. ఏ టూల్‌తోనైనా వలె, outputs customers, filings లేదా production systemsకు చేరే ముందు వాటిని తనిఖీ చేయండి, ఇక్కడ చెప్పినట్లుగా —","Terms":"నిబంధనలు","How Stackpile works":"Stackpile ఎలా పని చేస్తుంది","What is Stackpile, exactly?":"Stackpile ఖచ్చితంగా ఏమిటి?","Stackpile is a browser workspace of more than 1,000 tools across 27 categories, covering PDF, Office documents, images, media, data formats, SQL, data engineering, development, security, money, health, medical coding reference and more. Tools such as":"Stackpile 27 categoriesలో 1,000కు పైగా టూల్స్ ఉన్న browser workspace, దీనిలో PDF, Office పత్రాలు, images, media, data formats, SQL, data engineering, development, security, money, health, medical coding reference మరియు మరిన్ని ఉన్నాయి. ఇలాంటి టూల్స్, ఉదాహరణకు —","all run on your device, with nothing to install and no account to create.":"అన్నీ మీ పరికరంలోనే నడుస్తాయి, ఏదీ install చేయకుండా మరియు ఖాతా సృష్టించకుండా.","How do I find the right tool quickly?":"సరైన టూల్‌ను త్వరగా ఎలా కనుగొనాలి?","Press Ctrl+K and type what you want to do, in plain words such as “merge pdf” or “csv to json”. You can also drop a file onto the home page and Stackpile suggests tools that accept it, browse the 27 categories, or return to recent and favourite tools kept in your browser. Search understands formats too, so “docx” finds":"Ctrl+K నొక్కి, మీరు ఏమి చేయాలనుకుంటున్నారో సరళమైన మాటల్లో టైప్ చేయండి, ఉదాహరణకు “merge pdf” లేదా “csv to json”. మీరు home pageపై fileను కూడా వేయవచ్చు మరియు Stackpile దాన్ని అంగీకరించే టూల్స్‌ను సూచిస్తుంది, 27 categoriesను చూడవచ్చు, లేదా మీ browserలో ఉంచిన ఇటీవలి మరియు ఇష్టమైన టూల్స్‌కు తిరిగి వెళ్లవచ్చు. Search formatsను కూడా అర్థం చేసుకుంటుంది, కాబట్టి “docx” వెతికితే దొరుకుతుంది —","and its neighbours.":"మరియు దాని పొరుగువి.","Does it work offline?":"ఇది offline పని చేస్తుందా?","Yes, with one honest boundary. After your first online visit, the app shell is stored on your device (about 5 MB, the files that first load already downloaded), so Stackpile opens offline and installs as an app. Tools in the shell run without a connection, and lazy tool files, engines and models you have used once are kept for offline use. First use of a tool or model you have never opened, such as":"అవును, ఒక నిజాయితీగల పరిమితితో. మీ మొదటి online సందర్శన తర్వాత, app shell మీ పరికరంలో నిల్వ అవుతుంది (సుమారు 5 MB, మొదటి load ఇప్పటికే download చేసిన files), కాబట్టి Stackpile offline తెరుచుకుంటుంది మరియు appగా install అవుతుంది. Shellలోని టూల్స్ connection లేకుండా నడుస్తాయి, మరియు ఒకసారి ఉపయోగించిన lazy tool files, engines మరియు models offline ఉపయోగం కోసం ఉంచబడతాయి. మీరు ఎప్పుడూ తెరవని టూల్ లేదా model యొక్క మొదటి ఉపయోగం, ఉదాహరణకు —","'s model, still needs one online download. P2P rooms and cloud AI need a connection while used.":"యొక్క model, అయినా ఒక online download అవసరం. P2P rooms మరియు cloud AIకి ఉపయోగించేటప్పుడు connection అవసరం.","Why do some AI tools download a model first?":"కొన్ని AI టూల్స్ ముందు modelను ఎందుకు download చేస్తాయి?","On-device AI needs the model on your device before it can run. Sizes are stated on each tool and range from about 1.3 MB for face blurring to roughly 610 MB for the largest code model;":"పరికరంలోని AI నడవడానికి ముందు model మీ పరికరంలో ఉండాలి. పరిమాణాలు ప్రతి టూల్‌పై చెప్పబడ్డాయి మరియు face blurring కోసం సుమారు 1.3 MB నుండి అతిపెద్ద code model కోసం సుమారు 610 MB వరకు ఉంటాయి;","AI Chat":"AI చాట్","is about 488 MB. The download happens once, your browser caches it, and afterwards the tool works locally, including offline in the loaded tab.":"సుమారు 488 MB. Download ఒకసారి జరుగుతుంది, మీ browser దాన్ని cache చేస్తుంది, మరియు ఆ తర్వాత టూల్ స్థానికంగా పని చేస్తుంది, load అయిన tabలో offline కూడా.","Which languages does Stackpile support?":"Stackpile ఏ భాషలకు మద్దతు ఇస్తుంది?","The language picker offers 22 interface languages. Sixteen international languages — Spanish, French, German, Portuguese, Indonesian, Vietnamese, Arabic, Japanese, Italian, Dutch, Polish, Turkish, Russian, Ukrainian, Chinese and Korean — have full instant dictionaries and localized pages, and Hindi and Telugu switch instantly too. Full article text can translate on your device after a one-time model download where a model is available; other languages cover the interface with English fallback. For translating your own text,":"భాషా ఎంపిక 22 ఇంటర్‌ఫేస్ భాషలను అందిస్తుంది. పదహారు అంతర్జాతీయ భాషలు — స్పానిష్, ఫ్రెంచ్, జర్మన్, పోర్చుగీస్, ఇండోనేషియన్, వియత్నామీస్, అరబిక్, జపనీస్, ఇటాలియన్, డచ్, పోలిష్, టర్కిష్, రష్యన్, ఉక్రేనియన్, చైనీస్ మరియు కొరియన్ — పూర్తి తక్షణ నిఘంటువులు మరియు స్థానికీకరించిన పేజీలను కలిగి ఉన్నాయి, హిందీ మరియు తెలుగు కూడా తక్షణమే మారతాయి. మోడల్ అందుబాటులో ఉన్న చోట, ఒకసారి మోడల్ డౌన్‌లోడ్ చేసిన తర్వాత పూర్తి వ్యాస వచనం మీ డివైస్‌లో అనువదించబడుతుంది; ఇతర భాషలు ఆంగ్ల ఫాల్‌బ్యాక్‌తో ఇంటర్‌ఫేస్‌ను కవర్ చేస్తాయి. మీ స్వంత వచనాన్ని అనువదించడానికి,","AI Translate":"AI అనువాదం","runs a model on your device. Language coverage improves over time, and corrections are welcome through the":"మీ పరికరంలో modelను నడుపుతుంది. భాషా కవరేజ్ కాలక్రమేణా మెరుగుపడుతుంది, మరియు సవరణలు ఇక్కడ స్వాగతించబడతాయి —","Where are the guides and explanations?":"Guides మరియు వివరణలు ఎక్కడ ఉన్నాయి?","Nearly every tool has a matching guide in the":"దాదాపు ప్రతి టూల్‌కు సరిపోయే guide ఇక్కడ ఉంది —","Stackpile Blog":"Stackpile బ్లాగ్",", explaining what the tool does, its settings, limits and common mistakes, with examples. Tool pages also carry their own notes and questions. Start from the tool, such as":", టూల్ ఏమి చేస్తుంది, దాని settings, పరిమితులు మరియు సాధారణ తప్పులను ఉదాహరణలతో వివరిస్తుంది. టూల్ pagesలో వాటి స్వంత notes మరియు ప్రశ్నలు కూడా ఉంటాయి. టూల్‌తో ప్రారంభించండి, ఉదాహరణకు —",", and follow its guide link when you want the deeper explanation before trusting an important file to it.":", మరియు ముఖ్యమైన fileను దానిపై నమ్మే ముందు లోతైన వివరణ కావాలనుకున్నప్పుడు దాని guide linkను అనుసరించండి.","Who makes Stackpile, and is this the official site?":"Stackpileను ఎవరు తయారు చేస్తారు, ఇది అధికారిక siteనా?","Yes, stackpile.dev is the official address; sites elsewhere using the Stackpile name are not affiliated with it. Stackpile is designed, built and maintained by Sainath, a data engineer, alongside the Data Engineer Hub blog. Questions, corrections and tool requests are welcome through the":"అవును, stackpile.dev అధికారిక చిరునామా; వేరే చోట Stackpile పేరును ఉపయోగించే sites దీనితో అనుబంధించబడలేదు. Stackpileను Sainath, ఒక data engineer, Data Engineer Hub blogతో పాటు రూపొందించి, నిర్మించి, నిర్వహిస్తున్నారు. ప్రశ్నలు, సవరణలు మరియు టూల్ అభ్యర్థనలు ఇక్కడ స్వాగతించబడతాయి —",", and the":", మరియు","About page":"About పేజీ","explains the project in more detail.":"projectను మరింత వివరంగా వివరిస్తుంది.","Troubleshooting":"సమస్య పరిష్కారం","A tool will not load. What should I try?":"ఒక టూల్ load కావడం లేదు. నేను ఏమి ప్రయత్నించాలి?","First, hard-refresh the page so your browser fetches the newest files instead of a stale cached copy. Then check your connection, because some tools load their engine on first use. If it still fails, try a private window to rule out an extension, and another modern browser if you have one. Report the tool name and browser through the":"ముందుగా, pageను hard-refresh చేయండి, తద్వారా మీ browser పాత cached copyకి బదులుగా తాజా filesను తెస్తుంది. తర్వాత మీ connectionను తనిఖీ చేయండి, ఎందుకంటే కొన్ని టూల్స్ మొదటి ఉపయోగంలో వాటి engineను load చేస్తాయి. అది ఇంకా విఫలమైతే, extensionను తోసిపుచ్చడానికి ప్రైవేట్ windowను ప్రయత్నించండి, మరియు మీ వద్ద ఉంటే మరో ఆధునిక browserను. టూల్ పేరు మరియు browserను ఇక్కడ నివేదించండి —","Report a bug page":"bug నివేదిక పేజీ","if it persists.":"అది కొనసాగితే.","The result looks wrong. How do I check it?":"Result తప్పుగా కనిపిస్తుంది. దాన్ని నేను ఎలా తనిఖీ చేయాలి?","Run the same tool on a small sample file where you already know the correct answer, then compare. Check the settings you chose, especially quality, page range and output format, and read the tool's stated limits;":"అదే టూల్‌ను మీకు సరైన సమాధానం ఇప్పటికే తెలిసిన చిన్న sample fileపై నడిపి, తర్వాత పోల్చండి. మీరు ఎంచుకున్న settingsను తనిఖీ చేయండి, ముఖ్యంగా quality, page range మరియు output format, మరియు టూల్ చెప్పిన పరిమితులను చదవండి;",", for example, keeps text rather than layout. If the sample also fails, report the file's shape, never the file itself, via the":", ఉదాహరణకు, layout కంటే టెక్స్ట్‌ను నిలుపుతుంది. Sample కూడా విఫలమైతే, file ఆకారాన్ని నివేదించండి, fileను ఎప్పుడూ కాదు, దీని ద్వారా —","A huge file stalls or the tab freezes. Why?":"భారీ file నిలిచిపోతుంది లేదా tab గడ్డకడుతుంది. ఎందుకు?","Your browser is doing all the work, so a very large PDF, long video or big spreadsheet can exhaust its memory. Split the job into smaller pieces, close other heavy tabs, lower quality or resolution settings, and prefer a desktop for the largest files. Shrinking first with":"మీ browser అంతా పని చేస్తోంది, కాబట్టి చాలా పెద్ద PDF, పొడవైన video లేదా పెద్ద spreadsheet దాని memoryను అయిపోయేలా చేయవచ్చు. పనిని చిన్న భాగాలుగా విభజించండి, ఇతర భారీ tabs మూసివేయండి, quality లేదా resolution settings తగ్గించండి, మరియు అతిపెద్ద files కోసం desktopను ఇష్టపడండి. ముందుగా దీనితో చిన్నది చేయడం —","often turns an impossible job into an easy one.":"తరచుగా అసాధ్యమైన పనిని సులభమైనదిగా మారుస్తుంది.","My download did not save. Where is it?":"నా download save కాలేదు. అది ఎక్కడ ఉంది?","Check your browser's downloads list and its default download folder first, then look for a blocked-download or multiple-download prompt near the address bar, which some browsers show quietly. If the result is still on screen, use the tool's download button again before closing the tab, because results live only in that tab. Nothing is kept on a server to re-download later.":"ముందుగా మీ browser downloads జాబితా మరియు దాని default download folderను తనిఖీ చేయండి, తర్వాత address bar దగ్గర blocked-download లేదా multiple-download prompt కోసం చూడండి, దాన్ని కొన్ని browsers నిశ్శబ్దంగా చూపిస్తాయి. Result ఇంకా screenపై ఉంటే, tab మూసివేసే ముందు టూల్ download buttonను మళ్లీ ఉపయోగించండి, ఎందుకంటే results ఆ tabలో మాత్రమే ఉంటాయి. తర్వాత మళ్లీ download చేయడానికి serverలో ఏదీ ఉంచబడదు.","Why is the first AI run so slow?":"మొదటి AI run ఎందుకు అంత నెమ్మదిగా ఉంది?","The first run downloads the model, which ranges from about 1.3 MB to roughly 610 MB depending on the tool, and then your device has to load and run it. Later runs reuse the cached model and feel much faster. A wired or strong Wi-Fi connection helps for the big models, such as":"మొదటి run modelను download చేస్తుంది, ఇది టూల్‌ను బట్టి సుమారు 1.3 MB నుండి సుమారు 610 MB వరకు ఉంటుంది, మరియు తర్వాత మీ పరికరం దాన్ని load చేసి run చేయాలి. తదుపరి runs cached modelను మళ్లీ ఉపయోగిస్తాయి మరియు చాలా వేగంగా అనిపిస్తాయి. Wired లేదా బలమైన Wi-Fi connection పెద్ద modelsకు సహాయపడుతుంది, ఉదాహరణకు —","at about 488 MB, and phones will always be slower than desktops.":"సుమారు 488 MB వద్ద, మరియు phones ఎల్లప్పుడూ desktops కంటే నెమ్మదిగా ఉంటాయి.","How do I reset Stackpile completely?":"Stackpileను పూర్తిగా reset ఎలా చేయాలి?","Clear site data for stackpile.dev in your browser settings. That removes recent tools, favourites, theme and language choices, drafts, cached models and any remembered API key from":"మీ browser settingsలో stackpile.dev కోసం site dataను శుభ్రం చేయండి. ఇది ఇటీవలి టూల్స్, ఇష్టమైనవి, theme మరియు భాష ఎంపికలు, drafts, cached models మరియు ఇక్కడ గుర్తుంచుకున్న ఏ API keyనైనా తొలగిస్తుంది —",". Your downloaded results stay wherever you saved them, because they are ordinary files on your device. After clearing, Stackpile behaves like a first visit, with no account needed to start again.":". మీరు download చేసిన results మీరు save చేసిన చోటే ఉంటాయి, ఎందుకంటే అవి మీ పరికరంలో సాధారణ files. శుభ్రం చేసిన తర్వాత, Stackpile మొదటి సందర్శనలా ప్రవర్తిస్తుంది, మళ్లీ ప్రారంభించడానికి ఖాతా అవసరం లేదు.","Trust and accuracy":"నమ్మకం మరియు ఖచ్చితత్వం","Can I rely on the results?":"resultsపై నేను ఆధారపడవచ్చా?","Tools are tested, and limits are stated on the tool rather than hidden, but you remain responsible for checking an output before it goes into production, an invoice, a filing or a claim. Spot-check totals, page counts and a few converted rows against the original. The":"టూల్స్ tested, మరియు పరిమితులు దాచడానికి బదులు టూల్‌పై చెప్పబడతాయి, కానీ output production, invoice, filing లేదా claimలోకి వెళ్లే ముందు దాన్ని తనిఖీ చేసే బాధ్యత మీదే ఉంటుంది. Totals, page counts మరియు కొన్ని converted rowsను అసలుతో spot-check చేయండి.","set out this responsibility, and reporting a wrong result through the":"లో ఈ బాధ్యత వివరించబడింది, మరియు తప్పు resultను ఇక్కడ నివేదించడం వల్ల —","gets it investigated.":"దానిపై దర్యాప్తు జరుగుతుంది.","Are finance, medical and legal tools advice?":"finance, medical మరియు legal టూల్స్ సలహానా?","No. Calculators and reference tools, from":"కాదు. Calculators మరియు reference టూల్స్, — నుండి","GST Calculator":"GST కాలిక్యులేటర్","to medical coding lookups, are aids for checking and learning, not professional advice for your situation. Rules, rates and codes change, and your circumstances matter. Confirm important figures with the official source or a qualified professional before filing, billing, treating or signing anything based on a result.":"medical coding lookups వరకు, తనిఖీ మరియు నేర్చుకోవడానికి సహాయాలు, మీ పరిస్థితికి వృత్తిపరమైన సలహా కాదు. నియమాలు, రేట్లు మరియు codes మారతాయి, మరియు మీ పరిస్థితులు ముఖ్యం. ఒక result ఆధారంగా filing, billing, చికిత్స లేదా సంతకం చేసే ముందు ముఖ్యమైన సంఖ్యలను అధికారిక మూలం లేదా అర్హత కలిగిన నిపుణుడితో ధృవీకరించండి.","How current are rates, codes and reference data?":"రేట్లు, codes మరియు reference data ఎంత ప్రస్తుతం?","Reference data is stamped or dated where it matters, and tools warn you to verify before acting when figures can change, such as tax slabs, savings rates or coding updates. Treat any number as a starting point and check it against the current official publication for the period you are working on. If you spot stale data, the":"Reference data ముఖ్యమైన చోట stamped లేదా datedగా ఉంటుంది, మరియు సంఖ్యలు మారగలిగినప్పుడు, ఉదాహరణకు tax slabs, savings rates లేదా coding updates, టూల్స్ చర్య తీసుకునే ముందు ధృవీకరించమని హెచ్చరిస్తాయి. ఏ సంఖ్యనైనా ప్రారంభ బిందువుగా భావించి, మీరు పని చేస్తున్న కాలానికి ప్రస్తుత అధికారిక ప్రచురణతో దాన్ని తనిఖీ చేయండి. మీకు పాత data కనిపిస్తే,","is the fastest way to flag it.":"దాన్ని flag చేయడానికి అత్యంత వేగవంతమైన మార్గం."});
  Object.assign(PHRASES.es,{"Privacy and on-device processing":"Privacidad y procesamiento en el dispositivo","No. Stackpile tools run inside your browser tab, so the files and text you open stay on your device while they are processed. There is no upload step, no account and no server copy to delete later. A small number of tools contact the network on purpose, and those cases are named in the next answer and on the":"No. Las herramientas de Stackpile se ejecutan dentro de la pestaña de tu navegador, así que los archivos y el texto que abres permanecen en tu dispositivo mientras se procesan. No hay paso de subida, ni cuenta, ni copia en un servidor que borrar después. Un pequeño número de herramientas contacta con la red a propósito, y esos casos se nombran en la siguiente respuesta y en la","Privacy page":"página de Privacidad","What ever leaves my device?":"¿Qué sale alguna vez de mi dispositivo?","Only a short, named list. Fonts and some libraries or AI models download to your browser.":"Solo una lista breve y nombrada. Las fuentes y algunas bibliotecas o modelos de IA se descargan en tu navegador.","DNS Lookup":"Consulta DNS","sends the hostname you type to a public resolver. The":"envía el nombre de host que escribes a un resolver público. El","API Tester":"Probador de API","and":"y","WebSocket Tester":"Probador de WebSocket","send exactly what you type to the address you enter. Cloud AI tools using your own key send your content to that provider, as explained under Security. In":"envían exactamente lo que escribes a la dirección que introduces. Las herramientas de IA en la nube que usan tu propia clave envían tu contenido a ese proveedor, como se explica en Seguridad. En","P2P Share":"Compartir P2P","and whiteboard rooms, your file or board goes directly to the people you invite; our server only introduces the browsers, as the next answer explains.":"y en las salas de pizarra, tu archivo o pizarra va directamente a las personas que invitas; nuestro servidor solo presenta los navegadores entre sí, como explica la siguiente respuesta.","How does P2P Share work — does my file go through your server?":"¿Cómo funciona P2P Share? ¿Pasa mi archivo por vuestro servidor?","No. Our server stores a room code and passes connection details between you and your invitees — that is all. Files, whiteboard and chat travel directly between browsers over an encrypted WebRTC connection, never through our server, so we cannot see, store or recover them. The server does see that a room was created, when, and the network addresses joining it; records are deleted when the room closes or expires after 15 minutes idle. Every join needs host approval, there is no relay, and manual mode uses no server. Details are on the":"No. Nuestro servidor guarda un código de sala y pasa los detalles de conexión entre ti y tus invitados: eso es todo. Los archivos, la pizarra y el chat viajan directamente entre navegadores mediante una conexión WebRTC cifrada, nunca a través de nuestro servidor, así que no podemos verlos, guardarlos ni recuperarlos. El servidor sí ve que se creó una sala, cuándo, y las direcciones de red que se unen a ella; los registros se eliminan cuando la sala se cierra o caduca tras 15 minutos de inactividad. Cada acceso necesita la aprobación del anfitrión, no hay retransmisión y el modo manual no usa ningún servidor. Los detalles están en la","Do I need an account, and am I tracked?":"¿Necesito una cuenta? ¿Se me rastrea?","No account is needed for any tool, and there are no advertising cookies or analytics scripts watching what you open. Stackpile cannot see your files, your inputs or your results, because processing happens locally. Optional support payments happen on the payment provider's own site, not here. The":"No se necesita cuenta para ninguna herramienta, y no hay cookies publicitarias ni scripts de analítica observando lo que abres. Stackpile no puede ver tus archivos, tus entradas ni tus resultados, porque el procesamiento ocurre localmente. Los pagos opcionales de apoyo se realizan en el sitio del proveedor de pagos, no aquí. La","Cookies page":"página de Cookies","lists the small amount of data kept in your browser instead.":"enumera la pequeña cantidad de datos guardados en tu navegador.","What is stored in my browser, and how do I clear it?":"¿Qué se guarda en mi navegador y cómo lo borro?","Your browser keeps small local data: recently opened tools (up to twelve), favourites, most-used counts, theme and language choices, and drafts or recent files for tools that offer them. It sits in localStorage and IndexedDB on your device only. Clear it any time by deleting site data for stackpile.dev in your browser settings, as the":"Tu navegador guarda pequeños datos locales: herramientas abiertas recientemente (hasta doce), favoritos, recuentos de las más usadas, opciones de tema e idioma, y borradores o archivos recientes de las herramientas que los ofrecen. Está solo en tu dispositivo, en localStorage e IndexedDB. Bórralo cuando quieras eliminando los datos del sitio stackpile.dev en los ajustes de tu navegador, como la","describes.":"describe.","Can I use Stackpile for confidential work files?":"¿Puedo usar Stackpile para archivos de trabajo confidenciales?","On-device processing makes Stackpile a reasonable fit for sensitive documents, since files are not uploaded for conversion, merging or cleanup. Still check your employer's policy first, because some workplaces restrict browser tools regardless of design. Avoid the network tools for secrets: anything typed into the":"El procesamiento en el dispositivo hace de Stackpile una opción razonable para documentos sensibles, ya que los archivos no se suben para convertirlos, unirlos o limpiarlos. Aun así, consulta primero la política de tu empleador, porque algunos lugares de trabajo restringen las herramientas de navegador sea cual sea su diseño. Evita las herramientas de red para secretos: todo lo que escribas en el","goes to the address you enter, by design.":"va, por diseño, a la dirección que introduces.","Is it safe for patient, client or children's data?":"¿Es seguro para datos de pacientes, clientes o menores?","Treat Stackpile as a general-purpose toolkit, not a regulated system. On-device tools such as":"Trata Stackpile como un conjunto de herramientas de propósito general, no como un sistema regulado. Las herramientas en el dispositivo, como","keep documents local, which helps, but Stackpile is not directed at children and offers no compliance certification. Never paste patient identifiers, client secrets or a child's details into cloud AI tools, the":"mantienen los documentos localmente, lo que ayuda, pero Stackpile no está dirigido a menores y no ofrece ninguna certificación de cumplimiento. Nunca pegues identificadores de pacientes, secretos de clientes ni datos de un menor en herramientas de IA en la nube, en el","or any tool that contacts a network.":"ni en ninguna herramienta que contacte con una red.","How can I check the privacy claims myself?":"¿Cómo puedo comprobar por mi cuenta las afirmaciones de privacidad?","Open your browser's developer tools, watch the Network tab, then run a tool such as":"Abre las herramientas de desarrollador de tu navegador, observa la pestaña Red y luego ejecuta una herramienta como","on a sample file: you should see the page and its libraries load, not your document leave. You can also load a tool, switch on airplane mode, and keep working. The":"en un archivo de muestra: deberías ver cargarse la página y sus bibliotecas, no salir tu documento. También puedes cargar una herramienta, activar el modo avión y seguir trabajando. La","Security page":"página de Seguridad","explain each network case in plain words.":"explica cada caso de red en palabras sencillas.","Limits and formats":"Límites y formatos","Can I compress a PDF under a specific size, like 2 MB?":"¿Puedo comprimir un PDF por debajo de un tamaño concreto, como 2 MB?","Yes.":"Sí.","has a Target size level with Under 1, 2, 5 and 10 MB presets (or your own MB/KB number): it tries quality levels best-first until the file fits, shows original and compressed previews side by side before you commit, and says plainly if the target cannot be met, with the smallest size it reached. If even that is over an upload cap,":"tiene un nivel de tamaño objetivo con ajustes Under 1, 2, 5 y 10 MB (o tu propio número en MB/KB): prueba niveles de calidad empezando por el mejor hasta que el archivo encaja, muestra vistas previas del original y del comprimido lado a lado antes de confirmar, y dice claramente si el objetivo no puede alcanzarse, con el tamaño más pequeño que logró. Si incluso eso supera un límite de subida,","Split PDF by File Size":"Dividir PDF por tamaño de archivo","cuts it into parts under the limit instead. Both run on your device; nothing is uploaded.":"lo corta en partes por debajo del límite. Ambos se ejecutan en tu dispositivo; nada se sube.","Is there a file-size limit?":"¿Hay un límite de tamaño de archivo?","There is no per-file limit set by Stackpile and no daily quota, because your device does the work. The real ceiling is your browser's memory and processor: a huge PDF, a long video or a 610 MB AI model can stall a modest phone. If a job struggles, split the file, lower the quality setting, or move to a desktop browser.":"Stackpile no establece ningún límite por archivo ni cuota diaria, porque el trabajo lo hace tu dispositivo. El techo real es la memoria y el procesador de tu navegador: un PDF enorme, un vídeo largo o un modelo de IA de 610 MB pueden atascar un teléfono modesto. Si un trabajo se resiste, divide el archivo, baja el ajuste de calidad o pasa a un navegador de escritorio.","helps shrink oversized documents first.":"ayuda a reducir primero los documentos demasiado grandes.","Can I process several files at once?":"¿Puedo procesar varios archivos a la vez?","Many tools accept a batch. Drop several PDFs into":"Muchas herramientas aceptan lotes. Suelta varios PDF en",", several images into":", varias imágenes en",", or a folder of rows into a data converter, and the tool works through them together where that makes sense. Batch support varies by tool, so check the drop area wording. Very large batches still share your device's memory, so smaller groups finish more reliably.":", o una carpeta de filas en un conversor de datos, y la herramienta los procesa juntos donde tiene sentido. La compatibilidad con lotes varía según la herramienta, así que revisa el texto del área de soltar. Los lotes muy grandes siguen compartiendo la memoria de tu dispositivo, así que los grupos más pequeños terminan con más fiabilidad.","Which tools are partial or limited?":"¿Qué herramientas son parciales o limitadas?","Four tools carry a plain “Partial” label: the video compressor, converter and trimmer re-encode through your browser, so output formats and quality depend on its encoders, and":"Cuatro herramientas llevan una etiqueta clara de «Partial»: el compresor, el conversor y el recortador de vídeo vuelven a codificar a través de tu navegador, así que los formatos de salida y la calidad dependen de sus codificadores, y","AI Colourise":"Colorear con IA","guesses colours rather than recovering originals.":"adivina los colores en lugar de recuperar los originales.","rebuilds headings, tables and images as a clean re-layout rather than an exact photocopy, and scanned pages are read by an in-tool OCR fallback (up to 20 scanned pages per run) in PDF to Word, PDF to Excel and Extract Text. Each limited tool states its exact limit on its own page before you run it.":"reconstruye encabezados, tablas e imágenes como un nuevo diseño limpio en lugar de una fotocopia exacta, y las páginas escaneadas se leen mediante un OCR de reserva dentro de la herramienta (hasta 20 páginas escaneadas por ejecución) en PDF to Word, PDF to Excel y Extract Text. Cada herramienta limitada indica su límite exacto en su propia página antes de ejecutarla.","Are any tools just placeholders?":"¿Alguna herramienta es solo un marcador de posición?","A handful of pages exist for tools that are not built yet, such as some exotic PDF and video ideas. They are kept out of search results and the sitemap, and they do not pretend to process your file. Everything listed in the categories and search is meant to work today. If a tool looks unfinished, tell the maker through the":"Existe un puñado de páginas para herramientas que aún no están construidas, como algunas ideas exóticas de PDF y vídeo. Se mantienen fuera de los resultados de búsqueda y del sitemap, y no fingen procesar tu archivo. Todo lo listado en las categorías y la búsqueda está pensado para funcionar hoy. Si una herramienta parece inacabada, avisa al creador a través de la","Contact page":"página de Contacto","so it can be fixed or removed.":"para que pueda arreglarse o retirarse.","Which file formats are covered?":"¿Qué formatos de archivo están cubiertos?","Coverage is broad: PDF; Office documents such as DOCX, XLSX and PPTX plus OpenDocument ODT and ODS; images including JPG, PNG, WebP and SVG; audio and video; archives such as ZIP; and data formats including CSV, JSON, XML, SQL and YAML. Start from a converter like":"La cobertura es amplia: PDF; documentos de Office como DOCX, XLSX y PPTX, además de OpenDocument ODT y ODS; imágenes como JPG, PNG, WebP y SVG; audio y vídeo; archivos comprimidos como ZIP; y formatos de datos como CSV, JSON, XML, SQL y YAML. Empieza por un conversor como","or":"o","CSV to JSON":"CSV a JSON",", and the category pages list every format family.":", y las páginas de categorías enumeran cada familia de formatos.","Will conversion keep my layout and quality?":"¿La conversión mantendrá mi diseño y calidad?","It depends on the direction. PDF tools that edit pages directly keep layout well, while rebuilding formats, such as":"Depende de la dirección. Las herramientas PDF que editan páginas directamente conservan bien el diseño, mientras que los formatos que reconstruyen, como","PDF to PPTX":"PDF a PPTX","or PDF to Word, preserve text and rough structure rather than exact design. Image and video tools trade quality for size using settings you control. Always open the result and check fonts, tables and page breaks before sending it anywhere important.":"o PDF to Word, conservan el texto y la estructura aproximada en lugar del diseño exacto. Las herramientas de imagen y vídeo intercambian calidad por tamaño con ajustes que tú controlas. Abre siempre el resultado y revisa fuentes, tablas y saltos de página antes de enviarlo a algún sitio importante.","Does Stackpile work on phones and every browser?":"¿Funciona Stackpile en teléfonos y en todos los navegadores?","Yes, on modern Chrome, Edge, Firefox and Safari, on phones, tablets and desktops, with nothing to install. Light tools such as":"Sí, en Chrome, Edge, Firefox y Safari modernos, en teléfonos, tabletas y ordenadores de escritorio, sin instalar nada. Las herramientas ligeras, como","Unit Converter":"Conversor de unidades","run happily on a phone. Heavy jobs, including video re-encoding and the largest AI models, are faster and more reliable on a desktop with more memory. Keep your browser updated, because several tools rely on recent browser features.":"funcionan sin problema en un teléfono. Los trabajos pesados, incluida la recodificación de vídeo y los modelos de IA más grandes, son más rápidos y fiables en un escritorio con más memoria. Mantén tu navegador actualizado, porque varias herramientas dependen de funciones recientes del navegador.","Security and keys":"Seguridad y claves","Do the AI tools need an API key?":"¿Necesitan las herramientas de IA una clave API?","The on-device AI tools need no key at all: models such as the roughly 39 MB one behind":"Las herramientas de IA en el dispositivo no necesitan ninguna clave: modelos como el de unos 39 MB detrás de","AI Transcribe":"Transcribir con IA","download once and run locally. Separately, some cloud AI tools can use your own API key through":"se descargan una vez y se ejecutan localmente. Por separado, algunas herramientas de IA en la nube pueden usar tu propia clave API a través de","AI Settings":"Ajustes de IA",". That is optional, never required, and the next answer explains exactly where such a key and your content go.":". Eso es opcional, nunca obligatorio, y la siguiente respuesta explica exactamente adónde van esa clave y tu contenido.","If I add my own API key, where does it go?":"Si añado mi propia clave API, ¿adónde va?","Your key is stored only on this device. By default it is session-only and disappears when the session ends; it is kept longer only if you tick Remember in":"Tu clave se guarda solo en este dispositivo. Por defecto es solo para la sesión y desaparece cuando esta termina; se conserva más tiempo solo si marcas Remember en",". When a cloud AI tool runs, your browser sends your content and key directly to the provider you chose. Stackpile never receives either, but that provider's own terms and privacy policy then apply.":". Cuando se ejecuta una herramienta de IA en la nube, tu navegador envía tu contenido y tu clave directamente al proveedor que elegiste. Stackpile nunca recibe ninguno de los dos, pero entonces se aplican los términos y la política de privacidad de ese proveedor.","Is it safe to paste passwords or secrets into tools?":"¿Es seguro pegar contraseñas o secretos en las herramientas?","Generators such as":"Generadores como","UUID Generator":"Generador de UUID","create values locally and send nothing anywhere. Even so, never paste a real production password, private key or access token into any website, including this one. Use sample values when testing, keep real secrets in a password manager, and treat the":"crean valores localmente y no envían nada a ningún sitio. Aun así, nunca pegues una contraseña de producción real, una clave privada o un token de acceso en ningún sitio web, incluido este. Usa valores de muestra al probar, guarda los secretos reales en un gestor de contraseñas y trata el","as a network tool, because it sends what you type.":"como una herramienta de red, porque envía lo que escribes.","How strong are the encryption tools?":"¿Qué tan fuertes son las herramientas de cifrado?","Tools such as":"Herramientas como","Encrypt Text":"Cifrar texto","File Encrypt":"Cifrar archivo","run locally, so your content and password are not uploaded. Their real strength depends mostly on the password you choose: a long, unique passphrase beats a short clever one. There is no recovery service and no back door, so if you lose the password, the encrypted result cannot be opened by anyone, including Stackpile.":"se ejecutan localmente, así que tu contenido y tu contraseña no se suben. Su fuerza real depende sobre todo de la contraseña que elijas: una frase de paso larga y única supera a una corta e ingeniosa. No hay servicio de recuperación ni puerta trasera, así que si pierdes la contraseña, nadie puede abrir el resultado cifrado, ni siquiera Stackpile.","What should I do on a shared or work computer?":"¿Qué debo hacer en un ordenador compartido o de trabajo?","Assume anything saved in the browser can be seen by the next person using that profile. Prefer session-only keys in":"Supón que cualquier cosa guardada en el navegador puede verla la siguiente persona que use ese perfil. Prefiere claves solo de sesión en",", skip the Remember option, download results to a folder you control, and clear site data for stackpile.dev when you finish. For genuinely sensitive documents, a private device and a private browser window are the safer combination.":", omite la opción Remember, descarga los resultados en una carpeta que controles y borra los datos del sitio stackpile.dev cuando termines. Para documentos realmente sensibles, un dispositivo privado y una ventana privada del navegador son la combinación más segura.","How do I report a security problem?":"¿Cómo informo de un problema de seguridad?","Use the":"Usa la","and describe what you found, which tool is affected, and the steps that reproduce it, using sample data rather than real files or secrets. Please do not test against other people's data. The":"y describe lo que encontraste, qué herramienta está afectada y los pasos que lo reproducen, usando datos de muestra en lugar de archivos o secretos reales. Por favor, no pruebes contra datos de otras personas. La","summarises how Stackpile handles data, and genuine reports help get issues fixed for everyone using the tools.":"resume cómo Stackpile maneja los datos, y los informes genuinos ayudan a que los problemas se arreglen para todas las personas que usan las herramientas.","Pricing and support":"Precios y apoyo","Yes. Every tool is free to use, with no sign-up, no watermark, no per-file charge and no locked “pro” tier hiding the useful settings. That is possible because your device does the processing, so there is no server bill per conversion. Optional ways to support the project exist, and they are described on the":"Sí. Todas las herramientas son gratuitas, sin registro, sin marca de agua, sin cargo por archivo y sin un nivel «pro» bloqueado que oculte los ajustes útiles. Es posible porque el procesamiento lo hace tu dispositivo, así que no hay factura de servidor por conversión. Existen formas opcionales de apoyar el proyecto, y se describen en la","Support page":"página de Apoyo",", but ignoring them changes nothing about the tools.":", pero ignorarlas no cambia nada de las herramientas.","What does supporting Stackpile buy me?":"¿Qué me aporta apoyar a Stackpile?","Nothing is unlocked, because nothing is locked. Support is a thank-you that helps cover the domain, hosting and development time behind more than a thousand tools. You can support through the options on the":"Nada se desbloquea, porque nada está bloqueado. El apoyo es un agradecimiento que ayuda a cubrir el dominio, el alojamiento y el tiempo de desarrollo detrás de más de mil herramientas. Puedes apoyar mediante las opciones de la",", including PayPal and Buy Me a Coffee, or by buying the Data Engineer Kit. Payment is handled by that provider, and Stackpile never sees your card or payment details.":", incluidas PayPal y Buy Me a Coffee, o comprando el Data Engineer Kit. El pago lo gestiona ese proveedor, y Stackpile nunca ve tu tarjeta ni tus datos de pago.","What is the Data Engineer Kit, and what about refunds?":"¿Qué es el Data Engineer Kit y qué pasa con los reembolsos?","The Data Engineer Kit is a separate reference product for data engineers, sold through Gumroad at $20 or more on a pay-what-you-want basis; it is not required to use any tool here. Because Gumroad handles that purchase, its checkout and refund process apply. The":"El Data Engineer Kit es un producto de referencia separado para ingenieros de datos, vendido a través de Gumroad por $20 o más con pago a voluntad; no es necesario para usar ninguna herramienta aquí. Como Gumroad gestiona esa compra, se aplican su proceso de pago y de reembolso. La","Refunds page":"página de Reembolsos","explains the route, and the":"explica la vía, y la","links to the kit.":"enlaza al kit.","Are there sponsor slots or ads?":"¿Hay espacios de patrocinio o anuncios?","Sponsor placements are designed to be clearly labelled and kept separate from tool rankings, so a sponsor could never buy a better position in search or categories. Online checkout is not switched on yet, so no payment is taken on this site; sponsor booking is by email enquiry to hello@stackpile.dev and slots are confirmed by reply. The":"Las ubicaciones de patrocinio están diseñadas para estar claramente etiquetadas y separadas de las clasificaciones de herramientas, de modo que un patrocinador nunca pueda comprar una mejor posición en la búsqueda o las categorías. El pago en línea aún no está activado, así que no se cobra ningún pago en este sitio; la reserva de patrocinio es por consulta por correo a hello@stackpile.dev y los espacios se confirman por respuesta. La","Sponsors page":"página de Patrocinadores","gives the current status and a contact route for enquiries.":"da el estado actual y una vía de contacto para consultas.","Can I use Stackpile at work or for a business?":"¿Puedo usar Stackpile en el trabajo o para un negocio?","Yes, the tools are free for everyday work use, and the files you create are yours to use. There is no team plan, seat licence or invoice for tool access, because there are no accounts. If your organisation wants to support the project, the":"Sí, las herramientas son gratuitas para el uso laboral cotidiano, y los archivos que creas son tuyos para usarlos. No hay plan de equipo, licencia por puesto ni factura por el acceso a las herramientas, porque no hay cuentas. Si tu organización quiere apoyar el proyecto, la","is the route. As with any tool, check outputs before they reach customers, filings or production systems, per the":"es la vía. Como con cualquier herramienta, revisa los resultados antes de que lleguen a clientes, presentaciones o sistemas de producción, según los","Terms":"Términos","How Stackpile works":"Cómo funciona Stackpile","What is Stackpile, exactly?":"¿Qué es Stackpile, exactamente?","Stackpile is a browser workspace of more than 1,000 tools across 27 categories, covering PDF, Office documents, images, media, data formats, SQL, data engineering, development, security, money, health, medical coding reference and more. Tools such as":"Stackpile es un espacio de trabajo en el navegador con más de 1.000 herramientas en 27 categorías, que cubre PDF, documentos de Office, imágenes, multimedia, formatos de datos, SQL, ingeniería de datos, desarrollo, seguridad, dinero, salud, referencia de codificación médica y más. Herramientas como","all run on your device, with nothing to install and no account to create.":"todas se ejecutan en tu dispositivo, sin instalar nada y sin crear una cuenta.","How do I find the right tool quickly?":"¿Cómo encuentro rápidamente la herramienta adecuada?","Press Ctrl+K and type what you want to do, in plain words such as “merge pdf” or “csv to json”. You can also drop a file onto the home page and Stackpile suggests tools that accept it, browse the 27 categories, or return to recent and favourite tools kept in your browser. Search understands formats too, so “docx” finds":"Pulsa Ctrl+K y escribe lo que quieres hacer, en palabras sencillas como «merge pdf» o «csv to json». También puedes soltar un archivo en la página de inicio y Stackpile sugiere herramientas que lo aceptan, explorar las 27 categorías o volver a las herramientas recientes y favoritas guardadas en tu navegador. La búsqueda también entiende formatos, así que «docx» encuentra","and its neighbours.":"y sus vecinas.","Does it work offline?":"¿Funciona sin conexión?","Yes, with one honest boundary. After your first online visit, the app shell is stored on your device (about 5 MB, the files that first load already downloaded), so Stackpile opens offline and installs as an app. Tools in the shell run without a connection, and lazy tool files, engines and models you have used once are kept for offline use. First use of a tool or model you have never opened, such as":"Sí, con un límite honesto. Tras tu primera visita en línea, la estructura de la app se guarda en tu dispositivo (unos 5 MB, los archivos que la primera carga ya descargó), así que Stackpile se abre sin conexión y se instala como app. Las herramientas de la estructura funcionan sin conexión, y los archivos de herramientas diferidos, motores y modelos que ya usaste una vez se conservan para uso sin conexión. El primer uso de una herramienta o modelo que nunca abriste, como el modelo de","'s model, still needs one online download. P2P rooms and cloud AI need a connection while used.":", aún necesita una descarga en línea. Las salas P2P y la IA en la nube necesitan conexión mientras se usan.","Why do some AI tools download a model first?":"¿Por qué algunas herramientas de IA descargan primero un modelo?","On-device AI needs the model on your device before it can run. Sizes are stated on each tool and range from about 1.3 MB for face blurring to roughly 610 MB for the largest code model;":"La IA en el dispositivo necesita el modelo en tu dispositivo antes de poder ejecutarse. Los tamaños se indican en cada herramienta y van desde unos 1,3 MB para difuminar rostros hasta unos 610 MB para el modelo de código más grande;","AI Chat":"Chat con IA","is about 488 MB. The download happens once, your browser caches it, and afterwards the tool works locally, including offline in the loaded tab.":"es de unos 488 MB. La descarga ocurre una vez, tu navegador la guarda en caché y después la herramienta funciona localmente, incluso sin conexión en la pestaña cargada.","Which languages does Stackpile support?":"¿Qué idiomas admite Stackpile?","The language picker offers 22 interface languages. Sixteen international languages — Spanish, French, German, Portuguese, Indonesian, Vietnamese, Arabic, Japanese, Italian, Dutch, Polish, Turkish, Russian, Ukrainian, Chinese and Korean — have full instant dictionaries and localized pages, and Hindi and Telugu switch instantly too. Full article text can translate on your device after a one-time model download where a model is available; other languages cover the interface with English fallback. For translating your own text,":"El selector de idioma ofrece 22 idiomas de interfaz. Dieciséis idiomas internacionales — español, francés, alemán, portugués, indonesio, vietnamita, árabe, japonés, italiano, neerlandés, polaco, turco, ruso, ucraniano, chino y coreano — tienen diccionarios instantáneos completos y páginas localizadas, y el hindi y el telugu también cambian al instante. El texto completo de los artículos puede traducirse en tu dispositivo tras descargar un modelo una sola vez, donde haya un modelo disponible; otros idiomas cubren la interfaz con reserva en inglés. Para traducir tu propio texto,","AI Translate":"Traducir con IA","runs a model on your device. Language coverage improves over time, and corrections are welcome through the":"ejecuta un modelo en tu dispositivo. La cobertura de idiomas mejora con el tiempo, y las correcciones son bienvenidas a través de la","Where are the guides and explanations?":"¿Dónde están las guías y explicaciones?","Nearly every tool has a matching guide in the":"Casi cada herramienta tiene una guía correspondiente en el","Stackpile Blog":"Blog de Stackpile",", explaining what the tool does, its settings, limits and common mistakes, with examples. Tool pages also carry their own notes and questions. Start from the tool, such as":", que explica qué hace la herramienta, sus ajustes, límites y errores comunes, con ejemplos. Las páginas de herramientas también llevan sus propias notas y preguntas. Empieza por la herramienta, como",", and follow its guide link when you want the deeper explanation before trusting an important file to it.":", y sigue su enlace a la guía cuando quieras la explicación más profunda antes de confiarle un archivo importante.","Who makes Stackpile, and is this the official site?":"¿Quién hace Stackpile y es este el sitio oficial?","Yes, stackpile.dev is the official address; sites elsewhere using the Stackpile name are not affiliated with it. Stackpile is designed, built and maintained by Sainath, a data engineer, alongside the Data Engineer Hub blog. Questions, corrections and tool requests are welcome through the":"Sí, stackpile.dev es la dirección oficial; los sitios en otros lugares que usan el nombre Stackpile no están afiliados. Stackpile lo diseña, construye y mantiene Sainath, ingeniero de datos, junto al blog Data Engineer Hub. Las preguntas, correcciones y peticiones de herramientas son bienvenidas a través de la",", and the":", y la","About page":"página Acerca de","explains the project in more detail.":"explica el proyecto con más detalle.","Troubleshooting":"Solución de problemas","A tool will not load. What should I try?":"Una herramienta no carga. ¿Qué debo probar?","First, hard-refresh the page so your browser fetches the newest files instead of a stale cached copy. Then check your connection, because some tools load their engine on first use. If it still fails, try a private window to rule out an extension, and another modern browser if you have one. Report the tool name and browser through the":"Primero, recarga la página forzando la actualización para que tu navegador traiga los archivos más recientes en lugar de una copia en caché antigua. Luego revisa tu conexión, porque algunas herramientas cargan su motor en el primer uso. Si sigue fallando, prueba una ventana privada para descartar una extensión, y otro navegador moderno si tienes uno. Informa del nombre de la herramienta y del navegador a través de la","Report a bug page":"página para informar de un error","if it persists.":"si persiste.","The result looks wrong. How do I check it?":"El resultado parece incorrecto. ¿Cómo lo compruebo?","Run the same tool on a small sample file where you already know the correct answer, then compare. Check the settings you chose, especially quality, page range and output format, and read the tool's stated limits;":"Ejecuta la misma herramienta en un archivo de muestra pequeño donde ya conozcas la respuesta correcta y luego compara. Revisa los ajustes que elegiste, especialmente calidad, rango de páginas y formato de salida, y lee los límites indicados por la herramienta;",", for example, keeps text rather than layout. If the sample also fails, report the file's shape, never the file itself, via the":", por ejemplo, conserva el texto en lugar del diseño. Si la muestra también falla, informa de la forma del archivo, nunca del archivo en sí, a través de la","A huge file stalls or the tab freezes. Why?":"Un archivo enorme se atasca o la pestaña se congela. ¿Por qué?","Your browser is doing all the work, so a very large PDF, long video or big spreadsheet can exhaust its memory. Split the job into smaller pieces, close other heavy tabs, lower quality or resolution settings, and prefer a desktop for the largest files. Shrinking first with":"Tu navegador hace todo el trabajo, así que un PDF muy grande, un vídeo largo o una hoja de cálculo grande pueden agotar su memoria. Divide el trabajo en partes más pequeñas, cierra otras pestañas pesadas, baja los ajustes de calidad o resolución y prefiere un escritorio para los archivos más grandes. Reducir primero con","often turns an impossible job into an easy one.":"a menudo convierte un trabajo imposible en uno fácil.","My download did not save. Where is it?":"Mi descarga no se guardó. ¿Dónde está?","Check your browser's downloads list and its default download folder first, then look for a blocked-download or multiple-download prompt near the address bar, which some browsers show quietly. If the result is still on screen, use the tool's download button again before closing the tab, because results live only in that tab. Nothing is kept on a server to re-download later.":"Revisa primero la lista de descargas de tu navegador y su carpeta de descargas predeterminada, y luego busca cerca de la barra de direcciones un aviso de descarga bloqueada o de descargas múltiples, que algunos navegadores muestran discretamente. Si el resultado sigue en pantalla, usa de nuevo el botón de descarga de la herramienta antes de cerrar la pestaña, porque los resultados viven solo en esa pestaña. Nada se guarda en un servidor para volver a descargarlo después.","Why is the first AI run so slow?":"¿Por qué la primera ejecución de IA es tan lenta?","The first run downloads the model, which ranges from about 1.3 MB to roughly 610 MB depending on the tool, and then your device has to load and run it. Later runs reuse the cached model and feel much faster. A wired or strong Wi-Fi connection helps for the big models, such as":"La primera ejecución descarga el modelo, que va desde unos 1,3 MB hasta unos 610 MB según la herramienta, y luego tu dispositivo tiene que cargarlo y ejecutarlo. Las ejecuciones posteriores reutilizan el modelo en caché y se sienten mucho más rápidas. Una conexión por cable o Wi-Fi fuerte ayuda con los modelos grandes, como","at about 488 MB, and phones will always be slower than desktops.":"con unos 488 MB, y los teléfonos siempre serán más lentos que los ordenadores de escritorio.","How do I reset Stackpile completely?":"¿Cómo restablezco Stackpile por completo?","Clear site data for stackpile.dev in your browser settings. That removes recent tools, favourites, theme and language choices, drafts, cached models and any remembered API key from":"Borra los datos del sitio stackpile.dev en los ajustes de tu navegador. Eso elimina herramientas recientes, favoritos, opciones de tema e idioma, borradores, modelos en caché y cualquier clave API recordada en",". Your downloaded results stay wherever you saved them, because they are ordinary files on your device. After clearing, Stackpile behaves like a first visit, with no account needed to start again.":". Tus resultados descargados permanecen donde los guardaste, porque son archivos normales en tu dispositivo. Después de borrar, Stackpile se comporta como en una primera visita, sin necesidad de cuenta para empezar de nuevo.","Trust and accuracy":"Confianza y precisión","Can I rely on the results?":"¿Puedo confiar en los resultados?","Tools are tested, and limits are stated on the tool rather than hidden, but you remain responsible for checking an output before it goes into production, an invoice, a filing or a claim. Spot-check totals, page counts and a few converted rows against the original. The":"Las herramientas están probadas y los límites se indican en la herramienta en lugar de ocultarse, pero sigues siendo responsable de revisar un resultado antes de que pase a producción, una factura, una presentación o una reclamación. Comprueba totales, recuentos de páginas y algunas filas convertidas contra el original. Los","set out this responsibility, and reporting a wrong result through the":"establecen esta responsabilidad, e informar de un resultado incorrecto a través de la","gets it investigated.":"hace que se investigue.","Are finance, medical and legal tools advice?":"¿Son asesoramiento las herramientas financieras, médicas y legales?","No. Calculators and reference tools, from":"No. Las calculadoras y herramientas de referencia, desde","GST Calculator":"Calculadora GST","to medical coding lookups, are aids for checking and learning, not professional advice for your situation. Rules, rates and codes change, and your circumstances matter. Confirm important figures with the official source or a qualified professional before filing, billing, treating or signing anything based on a result.":"hasta las consultas de codificación médica, son ayudas para comprobar y aprender, no asesoramiento profesional para tu situación. Las reglas, tarifas y códigos cambian, y tus circunstancias importan. Confirma las cifras importantes con la fuente oficial o un profesional cualificado antes de presentar, facturar, tratar o firmar algo basándote en un resultado.","How current are rates, codes and reference data?":"¿Qué tan actuales son las tarifas, códigos y datos de referencia?","Reference data is stamped or dated where it matters, and tools warn you to verify before acting when figures can change, such as tax slabs, savings rates or coding updates. Treat any number as a starting point and check it against the current official publication for the period you are working on. If you spot stale data, the":"Los datos de referencia llevan sello o fecha donde importa, y las herramientas te advierten que verifiques antes de actuar cuando las cifras pueden cambiar, como tramos impositivos, tasas de ahorro o actualizaciones de codificación. Trata cualquier número como punto de partida y compruébalo contra la publicación oficial actual del periodo en el que trabajas. Si ves datos desactualizados, la","is the fastest way to flag it.":"es la forma más rápida de señalarlo."});
  Object.assign(PHRASES.hi,{"Read PDF pages":"PDF पेज पढ़ें","OCR (on-device)":"OCR (डिवाइस पर)","Extract tables":"तालिकाएँ निकालें","Build CSV":"CSV बनाएँ","PDF":"PDF","Scanned PDF":"स्कैन किया गया PDF","CSV":"CSV","~1 min":"~1 मिनट","Capture pages":"पेज कैप्चर करें","Detect edges & straighten":"किनारे पहचानें और सीधा करें","Enhance page":"पेज बेहतर करें","Build searchable PDF":"खोज योग्य PDF बनाएँ","Camera / photos":"कैमरा / फ़ोटो","Searchable PDF + TXT (+CSV)":"खोज योग्य PDF + TXT (+CSV)","~1 min/page":"~1 मिनट/पेज","Compress":"कंप्रेस करें","Redact personal data":"व्यक्तिगत डेटा छिपाएँ","Password protect":"पासवर्ड से सुरक्षित करें","PDFs":"PDFs","Protected PDF":"सुरक्षित PDF","~30 sec":"~30 सेकंड","Read invoice text":"इनवॉइस टेक्स्ट पढ़ें","Extract fields":"फ़ील्ड निकालें","Build SQL":"SQL बनाएँ","Business":"व्यवसाय","Invoice PDF":"इनवॉइस PDF","CSV + SQL":"CSV + SQL","Load image":"इमेज लोड करें","Convert format":"फ़ॉर्मेट बदलें","Build PDF":"PDF बनाएँ","~10 sec":"~10 सेकंड","Import résumé":"रिज़्यूमे आयात करें","ATS check":"ATS जाँच","JD match":"JD मिलान","Tailor":"अनुकूलित करें","Cover letter":"कवर लेटर","Export":"निर्यात करें","Career":"करियर","Résumé + JD":"रिज़्यूमे + JD","Tailored résumé + cover letter":"अनुकूलित रिज़्यूमे + कवर लेटर","~2 min":"~2 मिनट","Read CSV":"CSV पढ़ें","Clean rows":"पंक्तियाँ साफ़ करें","Chart numbers":"संख्याओं का चार्ट बनाएँ","Build PDF report":"PDF रिपोर्ट बनाएँ","Data":"डेटा","PDF report":"PDF रिपोर्ट","~20 sec":"~20 सेकंड","Scanned/image PDF. English OCR; the first 20 pages are read. Takes about a minute — keep this tab open.":"स्कैन किया गया/इमेज PDF। अंग्रेज़ी OCR; पहले 20 पेज पढ़े जाते हैं। लगभग एक मिनट लगता है — इस टैब को खुला रखें।","Up to 20 pages. One page per photo, flat and well lit. Upload photos works if the camera is denied.":"20 पेज तक। प्रति फ़ोटो एक पेज, समतल और अच्छी रोशनी में। कैमरा अस्वीकार होने पर फ़ोटो अपलोड करना काम करता है।","One or more PDFs, merged in the order you review below. You set the lock password in this sheet.":"एक या अधिक PDF, नीचे आपके द्वारा समीक्षा किए गए क्रम में मर्ज किए गए। आप इस शीट में लॉक पासवर्ड सेट करते हैं।","A text-based invoice PDF. Scanned invoices: run Scanned PDF → CSV first. AI extraction only with your saved key.":"टेक्स्ट-आधारित इनवॉइस PDF। स्कैन किए गए इनवॉइस: पहले Scanned PDF → CSV चलाएँ। AI निष्कर्षण केवल आपकी सहेजी गई कुंजी के साथ।","Opens Résumé Builder (Match & Pipelines) — import your résumé there and paste the job description.":"Résumé Builder (Match & Pipelines) खोलता है — वहाँ अपना रिज़्यूमे आयात करें और नौकरी का विवरण चिपकाएँ।","CSV with a header row. A numeric column gets charted in the PDF report.":"हेडर पंक्ति वाला CSV। एक संख्यात्मक कॉलम PDF रिपोर्ट में चार्ट किया जाता है।","PDF + a typed signature (Latin letters) + a lock password you set here.":"PDF + टाइप किया गया हस्ताक्षर (लैटिन अक्षर) + यहाँ आपके द्वारा सेट किया गया लॉक पासवर्ड।","The PDF needs bookmarks/outline entries — each top-level bookmark becomes a section PDF.":"PDF को बुकमार्क/आउटलाइन प्रविष्टियाँ चाहिए — प्रत्येक शीर्ष-स्तरीय बुकमार्क एक अनुभाग PDF बन जाता है।","Excel/CSV — only the first sheet is read.":"Excel/CSV — केवल पहली शीट पढ़ी जाती है।","Excel/CSV files with matching headers; rows are merged and exact duplicates dropped.":"मिलते-जुलते हेडर वाली Excel/CSV फ़ाइलें; पंक्तियाँ मर्ज की जाती हैं और सटीक डुप्लिकेट हटा दिए जाते हैं।","Invoice register CSV/Excel with columns like:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nSummary + checklist only — not portal JSON. Verify against your books before filing.":"इनवॉइस रजिस्टर CSV/Excel, इन जैसे कॉलम के साथ:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nकेवल सारांश + चेकलिस्ट — पोर्टल JSON नहीं। दाखिल करने से पहले अपने खातों से मिलान करें।","Any JSON file — an object or array of objects works best for schema + DDL.":"कोई भी JSON फ़ाइल — ऑब्जेक्ट या ऑब्जेक्ट की ऐरे schema + DDL के लिए सबसे अच्छा काम करती है।","CSV with a header row. Output is typed NDJSON + SQL (labelled honestly, not a fake .parquet).":"हेडर पंक्ति वाला CSV। आउटपुट टाइप किया गया NDJSON + SQL है (ईमानदारी से लेबल किया गया, नकली .parquet नहीं)।","A .sql file with one SELECT query.":"एक SELECT क्वेरी वाली .sql फ़ाइल।","Notes as Markdown/text. Definition lines drive flashcards:\nTerm: definition":"Markdown/टेक्स्ट के रूप में नोट्स। परिभाषा पंक्तियाँ फ़्लैशकार्ड चलाती हैं:\nTerm: definition","Audio file. A speech model downloads once on first run; the audio itself stays on this device. Takes about the audio length.":"ऑडियो फ़ाइल। स्पीच मॉडल पहली बार चलने पर एक बार डाउनलोड होता है; ऑडियो स्वयं इस डिवाइस पर रहता है। लगभग ऑडियो की लंबाई जितना समय लगता है।","The manifest.json from your dbt project's target/ folder (run dbt compile first).":"आपके dbt प्रोजेक्ट के target/ फ़ोल्डर से manifest.json (पहले dbt compile चलाएँ)।","ACCOUNT_USAGE export (CSV/JSON) — e.g. WAREHOUSE_METERING_HISTORY or QUERY_HISTORY columns.":"ACCOUNT_USAGE निर्यात (CSV/JSON) — उदाहरण के लिए WAREHOUSE_METERING_HISTORY या QUERY_HISTORY कॉलम।","A CREATE TABLE DDL file, or a CSV whose header row defines the columns. Excel files are not read here.":"CREATE TABLE DDL फ़ाइल, या CSV जिसकी हेडर पंक्ति कॉलम परिभाषित करती है। Excel फ़ाइलें यहाँ नहीं पढ़ी जातीं।","Your DAG .py file.":"आपकी DAG .py फ़ाइल।","Text/CSV file:\n10.0.0.0/24\nsales,50\nengineering,25":"टेक्स्ट/CSV फ़ाइल:\n10.0.0.0/24\nsales,50\nengineering,25","Load list text/CSV, one load per line:\nname,qty,watts\nlights,10,60\nac,2,1500":"लोड सूची टेक्स्ट/CSV, प्रति पंक्ति एक लोड:\nname,qty,watts\nlights,10,60\nac,2,1500","Dimensions CSV/Excel with header:\nitem,type,length_m,width_m,depth_m,qty,rate\nRates are yours to enter — nothing is priced for you.":"हेडर के साथ आयाम CSV/Excel:\nitem,type,length_m,width_m,depth_m,qty,rate\nदरें आपको दर्ज करनी हैं — आपके लिए कुछ भी मूल्यांकित नहीं किया जाता।","Spec text/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8":"स्पेक टेक्स्ट/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8","Timing report text with slack lines, e.g.:\nslack -0.42 ns  (path: reg_a -> reg_b)":"slack पंक्तियों वाला टाइमिंग रिपोर्ट टेक्स्ट, उदाहरण के लिए:\nslack -0.42 ns  (path: reg_a -> reg_b)","A .har export from browser devtools (Network tab → Export HAR). Secrets are redacted before the ticket is drafted.":"ब्राउज़र devtools से .har निर्यात (Network टैब → Export HAR)। टिकट का मसौदा तैयार होने से पहले गुप्त जानकारी छिपा दी जाती है।","Pick the OLD (v1) OpenAPI JSON first, then the NEW (v2). Order matters — you review it before running.":"पहले OLD (v1) OpenAPI JSON चुनें, फिर NEW (v2)। क्रम मायने रखता है — चलाने से पहले आप इसकी समीक्षा करते हैं।","Bill CSV with a cost/amount column (and ideally a service column).":"cost/amount कॉलम वाला बिल CSV (और आदर्श रूप से service कॉलम)।","Pick the STAGE config first, then PROD (.env/.txt/.json/.yaml). Secret values are masked in the report.":"पहले STAGE कॉन्फ़िग चुनें, फिर PROD (.env/.txt/.json/.yaml)। रिपोर्ट में गुप्त मान छिपाए जाते हैं।","package.json, requirements.txt or pom.xml. No vulnerability database is queried — this is an inventory + risk flags.":"package.json, requirements.txt या pom.xml। किसी भेद्यता डेटाबेस से पूछताछ नहीं की जाती — यह इन्वेंट्री + जोखिम फ़्लैग है।","Statement CSV export with date, description/narration and debit/credit (or amount) columns. Stays on this device.":"date, description/narration और debit/credit (या amount) कॉलम वाला स्टेटमेंट CSV निर्यात। इस डिवाइस पर रहता है।","CSV or text containing email addresses. Syntax/pattern checks only — no SMTP verification is claimed.":"ईमेल पते वाला CSV या टेक्स्ट। केवल सिंटैक्स/पैटर्न जाँच — SMTP सत्यापन का कोई दावा नहीं किया जाता।","Two text files: pick the job description FIRST, then your profile/résumé text. Order matters — you review it before running.":"दो टेक्स्ट फ़ाइलें: पहले नौकरी का विवरण चुनें, फिर अपनी प्रोफ़ाइल/रिज़्यूमे टेक्स्ट। क्रम मायने रखता है — चलाने से पहले आप इसकी समीक्षा करते हैं।","Details text/JSON naming the parties, purpose and term. Output is a draft to review, not legal advice.":"पक्षों, उद्देश्य और अवधि का नाम देने वाला विवरण टेक्स्ट/JSON। आउटपुट समीक्षा के लिए मसौदा है, कानूनी सलाह नहीं।","Menu CSV/text, one item per line with the price last:\nMasala Dosa,120\nFilter Coffee,40":"मेनू CSV/टेक्स्ट, प्रति पंक्ति एक आइटम और अंत में कीमत:\nMasala Dosa,120\nFilter Coffee,40","One source per line:\nTitle | Author | Year | URL":"प्रति पंक्ति एक स्रोत:\nTitle | Author | Year | URL","Product photo on a plain background (corner-colour keying). Busy backgrounds: use the AI background remover tool instead.":"सादी पृष्ठभूमि पर उत्पाद की फ़ोटो (कोने के रंग की कीइंग)। व्यस्त पृष्ठभूमि के लिए: इसके बजाय AI पृष्ठभूमि हटाने वाले टूल का उपयोग करें।","v1 spec (old)":"v1 स्पेक (पुराना)","v2 spec (new)":"v2 स्पेक (नया)","Stage config":"Stage कॉन्फ़िग","Prod config":"Prod कॉन्फ़िग","Job description":"नौकरी का विवरण","Your profile / résumé text":"आपकी प्रोफ़ाइल / रिज़्यूमे टेक्स्ट","Dev":"Dev","Media":"मीडिया","Civil":"सिविल","VLSI":"VLSI","IT":"IT","Try a sample":"नमूना आज़माएँ","Share this pipeline":"यह पाइपलाइन साझा करें","Choose a different file":"दूसरी फ़ाइल चुनें","Choose different files":"दूसरी फ़ाइलें चुनें","▶ Run whole pipeline":"▶ पूरी पाइपलाइन चलाएँ","What to give it":"क्या देना है","AI disclosure:":"AI प्रकटीकरण:","if you saved an AI key in Settings, only the extracted invoice text is sent from this browser directly to that provider. No key saved = local extract, nothing leaves this device.":"यदि आपने Settings में AI कुंजी सहेजी है, तो केवल निकाला गया इनवॉइस टेक्स्ट इस ब्राउज़र से सीधे उस प्रदाता को भेजा जाता है। कोई कुंजी सहेजी नहीं = स्थानीय निष्कर्षण, कुछ भी इस डिवाइस से बाहर नहीं जाता।","Cancelling after the current step…":"वर्तमान चरण के बाद रद्द किया जा रहा है…","Running on this device…":"इस डिवाइस पर चल रहा है…","Run again":"फिर से चलाएँ","Files in run order":"रन क्रम में फ़ाइलें","Move up":"ऊपर ले जाएँ","Move down":"नीचे ले जाएँ","Check these files and their order, then run.":"इन फ़ाइलों और उनके क्रम की जाँच करें, फिर चलाएँ।","Type your signature (name)":"अपना हस्ताक्षर टाइप करें (नाम)","Typed signature":"टाइप किया गया हस्ताक्षर","Password for the protected PDF (4+ characters)":"सुरक्षित PDF के लिए पासवर्ड (4+ अक्षर)","Password for the protected PDF":"सुरक्षित PDF के लिए पासवर्ड","Set a password of at least 4 characters first — the last step locks the PDF with it.":"पहले कम से कम 4 अक्षरों का पासवर्ड सेट करें — अंतिम चरण PDF को उसी से लॉक करता है।","Type your signature first — it is stamped on the last page, then flattened and locked.":"पहले अपना हस्ताक्षर टाइप करें — यह अंतिम पेज पर लगाया जाता है, फिर फ़्लैटन और लॉक किया जाता है।","Camera preview":"कैमरा पूर्वावलोकन","📷 Open camera":"📷 कैमरा खोलें","Take photo":"फ़ोटो लें","Upload photos":"फ़ोटो अपलोड करें","Page look":"पेज का रूप","Clean grey":"साफ़ ग्रे","Colour":"रंग","Black & white":"ब्लैक एंड व्हाइट","Original":"मूल","Frame one page per photo, flat and well lit. Edges are detected and straightened on this device; retake or reorder pages before running. Camera denied? Upload photos instead — same chain.":"प्रति फ़ोटो एक पेज फ्रेम करें, समतल और अच्छी रोशनी में। किनारे इस डिवाइस पर पहचाने और सीधे किए जाते हैं; चलाने से पहले पेज फिर से लें या क्रम बदलें। कैमरा अस्वीकार? इसके बजाय फ़ोटो अपलोड करें — वही शृंखला।","Retake":"फिर से लें","Take a photo of each page, or upload photos.":"प्रत्येक पेज की फ़ोटो लें, या फ़ोटो अपलोड करें।","This browser cannot open a camera here — upload photos instead, same chain.":"यह ब्राउज़र यहाँ कैमरा नहीं खोल सकता — इसके बजाय फ़ोटो अपलोड करें, वही शृंखला।","Camera on — frame the page, then Take photo. One photo per page.":"कैमरा चालू है — पेज फ्रेम करें, फिर फ़ोटो लें। प्रति पेज एक फ़ोटो।","Camera permission was denied — allow it in the browser prompt, or upload photos instead.":"कैमरा अनुमति अस्वीकार कर दी गई — ब्राउज़र प्रॉम्प्ट में अनुमति दें, या इसके बजाय फ़ोटो अपलोड करें।","The camera is not ready yet.":"कैमरा अभी तैयार नहीं है।","One photo could not be read as an image.":"एक फ़ोटो को इमेज के रूप में नहीं पढ़ा जा सका।","Choose files":"फ़ाइलें चुनें","Making a sample file on this device…":"इस डिवाइस पर नमूना फ़ाइल बनाई जा रही है…","The sample could not be made — choose your own file instead.":"नमूना नहीं बनाया जा सका — इसके बजाय अपनी फ़ाइल चुनें।","Pick a file and the whole chain runs — no step-by-step tool hopping.":"फ़ाइल चुनें और पूरी शृंखला चलती है — चरण-दर-चरण टूल बदलने की ज़रूरत नहीं।","Link copied — paste it anywhere to share this pipeline.":"लिंक कॉपी हो गया — इस पाइपलाइन को साझा करने के लिए इसे कहीं भी चिपकाएँ।","Whole workflows in one tap — OCR to CSV, merge to protected PDF, résumé to cover letter. Files carry through every step and stay on this device (AI steps only with your own key, disclosed).":"एक टैप में पूरे वर्कफ़्लो — OCR से CSV, मर्ज से सुरक्षित PDF, रिज़्यूमे से कवर लेटर। फ़ाइलें हर चरण से गुज़रती हैं और इस डिवाइस पर रहती हैं (AI चरण केवल आपकी अपनी कुंजी के साथ, प्रकट किया गया)।","pipelines":"पाइपलाइन","Build your own chain":"अपनी शृंखला बनाएँ","Run a pipeline:":"पाइपलाइन चलाएँ:","That result is no longer staged — run the tool again.":"वह परिणाम अब स्टेज नहीं है — टूल फिर से चलाएँ।"});
  Object.assign(PHRASES.te,{"Read PDF pages":"PDF పేజీలను చదవండి","OCR (on-device)":"OCR (డివైస్‌లో)","Extract tables":"పట్టికలను సంగ్రహించండి","Build CSV":"CSV సృష్టించండి","PDF":"PDF","Scanned PDF":"స్కాన్ చేసిన PDF","CSV":"CSV","~1 min":"~1 నిమిషం","Capture pages":"పేజీలను క్యాప్చర్ చేయండి","Detect edges & straighten":"అంచులను గుర్తించి సరిచేయండి","Enhance page":"పేజీని మెరుగుపరచండి","Build searchable PDF":"శోధించదగిన PDF సృష్టించండి","Camera / photos":"కెమెరా / ఫోటోలు","Searchable PDF + TXT (+CSV)":"శోధించదగిన PDF + TXT (+CSV)","~1 min/page":"~1 నిమిషం/పేజీ","Compress":"కంప్రెస్ చేయండి","Redact personal data":"వ్యక్తిగత డేటాను దాచండి","Password protect":"పాస్‌వర్డ్‌తో రక్షించండి","PDFs":"PDFs","Protected PDF":"రక్షిత PDF","~30 sec":"~30 సెకన్లు","Read invoice text":"ఇన్‌వాయిస్ వచనాన్ని చదవండి","Extract fields":"ఫీల్డ్‌లను సంగ్రహించండి","Build SQL":"SQL సృష్టించండి","Business":"వ్యాపారం","Invoice PDF":"ఇన్‌వాయిస్ PDF","CSV + SQL":"CSV + SQL","Load image":"చిత్రాన్ని లోడ్ చేయండి","Convert format":"ఫార్మాట్‌ను మార్చండి","Build PDF":"PDF సృష్టించండి","~10 sec":"~10 సెకన్లు","Import résumé":"రెజ్యూమెను దిగుమతి చేయండి","ATS check":"ATS తనిఖీ","JD match":"JD సరిపోలిక","Tailor":"అనుకూలీకరించండి","Cover letter":"కవర్ లెటర్","Export":"ఎగుమతి చేయండి","Career":"కెరీర్","Résumé + JD":"రెజ్యూమె + JD","Tailored résumé + cover letter":"అనుకూలీకరించిన రెజ్యూమె + కవర్ లెటర్","~2 min":"~2 నిమిషాలు","Read CSV":"CSV చదవండి","Clean rows":"వరుసలను శుభ్రం చేయండి","Chart numbers":"సంఖ్యలను చార్ట్ చేయండి","Build PDF report":"PDF నివేదికను సృష్టించండి","Data":"డేటా","PDF report":"PDF నివేదిక","~20 sec":"~20 సెకన్లు","Scanned/image PDF. English OCR; the first 20 pages are read. Takes about a minute — keep this tab open.":"స్కాన్ చేసిన/చిత్ర PDF. ఇంగ్లీష్ OCR; మొదటి 20 పేజీలు చదవబడతాయి. సుమారు ఒక నిమిషం పడుతుంది — ఈ ట్యాబ్‌ను తెరిచి ఉంచండి.","Up to 20 pages. One page per photo, flat and well lit. Upload photos works if the camera is denied.":"20 పేజీల వరకు. ఒక్కో ఫోటోకు ఒక్కో పేజీ, చదునుగా మరియు మంచి వెలుతురులో. కెమెరా నిరాకరించబడితే ఫోటోలను అప్‌లోడ్ చేయడం పనిచేస్తుంది.","One or more PDFs, merged in the order you review below. You set the lock password in this sheet.":"ఒకటి లేదా అంతకంటే ఎక్కువ PDFలు, కింద మీరు సమీక్షించే క్రమంలో విలీనం చేయబడతాయి. మీరు ఈ షీట్‌లో లాక్ పాస్‌వర్డ్‌ను సెట్ చేస్తారు.","A text-based invoice PDF. Scanned invoices: run Scanned PDF → CSV first. AI extraction only with your saved key.":"వచన-ఆధారిత ఇన్‌వాయిస్ PDF. స్కాన్ చేసిన ఇన్‌వాయిస్‌లు: ముందుగా Scanned PDF → CSV నడపండి. AI సంగ్రహణ మీ సేవ్ చేసిన కీతో మాత్రమే.","Opens Résumé Builder (Match & Pipelines) — import your résumé there and paste the job description.":"Résumé Builder (Match & Pipelines) తెరుస్తుంది — అక్కడ మీ రెజ్యూమెను దిగుమతి చేసి, ఉద్యోగ వివరణను అతికించండి.","CSV with a header row. A numeric column gets charted in the PDF report.":"హెడర్ వరుస ఉన్న CSV. ఒక సంఖ్యా నిలువు వరుస PDF నివేదికలో చార్ట్ చేయబడుతుంది.","PDF + a typed signature (Latin letters) + a lock password you set here.":"PDF + టైప్ చేసిన సంతకం (లాటిన్ అక్షరాలు) + ఇక్కడ మీరు సెట్ చేసే లాక్ పాస్‌వర్డ్.","The PDF needs bookmarks/outline entries — each top-level bookmark becomes a section PDF.":"PDFకు బుక్‌మార్క్‌లు/అవుట్‌లైన్ ఎంట్రీలు అవసరం — ప్రతి టాప్-లెవెల్ బుక్‌మార్క్ ఒక విభాగ PDF అవుతుంది.","Excel/CSV — only the first sheet is read.":"Excel/CSV — మొదటి షీట్ మాత్రమే చదవబడుతుంది.","Excel/CSV files with matching headers; rows are merged and exact duplicates dropped.":"సరిపోలే హెడర్‌లు ఉన్న Excel/CSV ఫైళ్లు; వరుసలు విలీనం చేయబడతాయి మరియు ఖచ్చితమైన నకిలీలు తొలగించబడతాయి.","Invoice register CSV/Excel with columns like:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nSummary + checklist only — not portal JSON. Verify against your books before filing.":"ఇలాంటి నిలువు వరుసలు ఉన్న ఇన్‌వాయిస్ రిజిస్టర్ CSV/Excel:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nసారాంశం + చెక్‌లిస్ట్ మాత్రమే — పోర్టల్ JSON కాదు. ఫైల్ చేసే ముందు మీ పుస్తకాలతో సరిచూసుకోండి.","Any JSON file — an object or array of objects works best for schema + DDL.":"ఏదైనా JSON ఫైల్ — ఒక ఆబ్జెక్ట్ లేదా ఆబ్జెక్ట్‌ల అర్రే schema + DDL కోసం ఉత్తమంగా పనిచేస్తుంది.","CSV with a header row. Output is typed NDJSON + SQL (labelled honestly, not a fake .parquet).":"హెడర్ వరుస ఉన్న CSV. అవుట్‌పుట్ టైప్ చేసిన NDJSON + SQL (నిజాయితీగా లేబుల్ చేయబడింది, నకిలీ .parquet కాదు).","A .sql file with one SELECT query.":"ఒక SELECT ప్రశ్న ఉన్న .sql ఫైల్.","Notes as Markdown/text. Definition lines drive flashcards:\nTerm: definition":"Markdown/వచనంగా గమనికలు. నిర్వచన పంక్తులు ఫ్లాష్‌కార్డ్‌లను నడిపిస్తాయి:\nTerm: definition","Audio file. A speech model downloads once on first run; the audio itself stays on this device. Takes about the audio length.":"ఆడియో ఫైల్. స్పీచ్ మోడల్ మొదటి రన్‌లో ఒకసారి డౌన్‌లోడ్ అవుతుంది; ఆడియో ఈ డివైస్‌లోనే ఉంటుంది. సుమారు ఆడియో పొడవంత సమయం పడుతుంది.","The manifest.json from your dbt project's target/ folder (run dbt compile first).":"మీ dbt ప్రాజెక్ట్ యొక్క target/ ఫోల్డర్ నుండి manifest.json (ముందుగా dbt compile నడపండి).","ACCOUNT_USAGE export (CSV/JSON) — e.g. WAREHOUSE_METERING_HISTORY or QUERY_HISTORY columns.":"ACCOUNT_USAGE ఎగుమతి (CSV/JSON) — ఉదా. WAREHOUSE_METERING_HISTORY లేదా QUERY_HISTORY నిలువు వరుసలు.","A CREATE TABLE DDL file, or a CSV whose header row defines the columns. Excel files are not read here.":"CREATE TABLE DDL ఫైల్, లేదా హెడర్ వరుస నిలువు వరుసలను నిర్వచించే CSV. Excel ఫైళ్లు ఇక్కడ చదవబడవు.","Your DAG .py file.":"మీ DAG .py ఫైల్.","Text/CSV file:\n10.0.0.0/24\nsales,50\nengineering,25":"వచన/CSV ఫైల్:\n10.0.0.0/24\nsales,50\nengineering,25","Load list text/CSV, one load per line:\nname,qty,watts\nlights,10,60\nac,2,1500":"లోడ్ జాబితా వచనం/CSV, ఒక్కో పంక్తికి ఒక్కో లోడ్:\nname,qty,watts\nlights,10,60\nac,2,1500","Dimensions CSV/Excel with header:\nitem,type,length_m,width_m,depth_m,qty,rate\nRates are yours to enter — nothing is priced for you.":"హెడర్‌తో కొలతలు CSV/Excel:\nitem,type,length_m,width_m,depth_m,qty,rate\nరేట్లు మీరే నమోదు చేయాలి — మీ కోసం ఏదీ ధర నిర్ణయించబడదు.","Spec text/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8":"స్పెక్ వచనం/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8","Timing report text with slack lines, e.g.:\nslack -0.42 ns  (path: reg_a -> reg_b)":"slack పంక్తులు ఉన్న టైమింగ్ నివేదిక వచనం, ఉదా.:\nslack -0.42 ns  (path: reg_a -> reg_b)","A .har export from browser devtools (Network tab → Export HAR). Secrets are redacted before the ticket is drafted.":"బ్రౌజర్ devtools నుండి .har ఎగుమతి (Network ట్యాబ్ → Export HAR). టికెట్ ముసాయిదా చేయబడే ముందు రహస్యాలు దాచబడతాయి.","Pick the OLD (v1) OpenAPI JSON first, then the NEW (v2). Order matters — you review it before running.":"ముందుగా OLD (v1) OpenAPI JSON ఎంచుకోండి, తర్వాత NEW (v2). క్రమం ముఖ్యం — నడిపే ముందు మీరు దానిని సమీక్షిస్తారు.","Bill CSV with a cost/amount column (and ideally a service column).":"cost/amount నిలువు వరుస ఉన్న బిల్ CSV (మరియు ఆదర్శంగా service నిలువు వరుస).","Pick the STAGE config first, then PROD (.env/.txt/.json/.yaml). Secret values are masked in the report.":"ముందుగా STAGE కాన్ఫిగ్ ఎంచుకోండి, తర్వాత PROD (.env/.txt/.json/.yaml). నివేదికలో రహస్య విలువలు మాస్క్ చేయబడతాయి.","package.json, requirements.txt or pom.xml. No vulnerability database is queried — this is an inventory + risk flags.":"package.json, requirements.txt లేదా pom.xml. ఏ దుర్బలత్వ డేటాబేస్‌ను ప్రశ్నించరు — ఇది ఇన్వెంటరీ + రిస్క్ ఫ్లాగ్‌లు.","Statement CSV export with date, description/narration and debit/credit (or amount) columns. Stays on this device.":"date, description/narration మరియు debit/credit (లేదా amount) నిలువు వరుసలు ఉన్న స్టేట్‌మెంట్ CSV ఎగుమతి. ఈ డివైస్‌లోనే ఉంటుంది.","CSV or text containing email addresses. Syntax/pattern checks only — no SMTP verification is claimed.":"ఇమెయిల్ చిరునామాలు ఉన్న CSV లేదా వచనం. సింటాక్స్/ప్యాటర్న్ తనిఖీలు మాత్రమే — SMTP ధృవీకరణ ఉందని చెప్పబడదు.","Two text files: pick the job description FIRST, then your profile/résumé text. Order matters — you review it before running.":"రెండు వచన ఫైళ్లు: ముందుగా ఉద్యోగ వివరణను ఎంచుకోండి, తర్వాత మీ ప్రొఫైల్/రెజ్యూమె వచనాన్ని. క్రమం ముఖ్యం — నడిపే ముందు మీరు దానిని సమీక్షిస్తారు.","Details text/JSON naming the parties, purpose and term. Output is a draft to review, not legal advice.":"పక్షాలు, ఉద్దేశ్యం మరియు కాలపరిమితిని పేర్కొనే వివరాల వచనం/JSON. అవుట్‌పుట్ సమీక్షించాల్సిన ముసాయిదా, చట్టపరమైన సలహా కాదు.","Menu CSV/text, one item per line with the price last:\nMasala Dosa,120\nFilter Coffee,40":"మెనూ CSV/వచనం, ఒక్కో పంక్తికి ఒక్కో అంశం, చివర ధరతో:\nMasala Dosa,120\nFilter Coffee,40","One source per line:\nTitle | Author | Year | URL":"ఒక్కో పంక్తికి ఒక్కో మూలం:\nTitle | Author | Year | URL","Product photo on a plain background (corner-colour keying). Busy backgrounds: use the AI background remover tool instead.":"సాదా నేపథ్యంలో ఉత్పత్తి ఫోటో (మూల రంగు కీయింగ్). రద్దీగా ఉన్న నేపథ్యాలు: బదులుగా AI నేపథ్య తొలగింపు సాధనాన్ని ఉపయోగించండి.","v1 spec (old)":"v1 స్పెక్ (పాతది)","v2 spec (new)":"v2 స్పెక్ (కొత్తది)","Stage config":"Stage కాన్ఫిగ్","Prod config":"Prod కాన్ఫిగ్","Job description":"ఉద్యోగ వివరణ","Your profile / résumé text":"మీ ప్రొఫైల్ / రెజ్యూమె వచనం","Dev":"Dev","Media":"మీడియా","Civil":"సివిల్","VLSI":"VLSI","IT":"IT","Try a sample":"నమూనాను ప్రయత్నించండి","Share this pipeline":"ఈ పైప్‌లైన్‌ను పంచుకోండి","Choose a different file":"వేరే ఫైల్‌ను ఎంచుకోండి","Choose different files":"వేరే ఫైళ్లను ఎంచుకోండి","▶ Run whole pipeline":"▶ మొత్తం పైప్‌లైన్‌ను నడపండి","What to give it":"ఏమి ఇవ్వాలి","AI disclosure:":"AI వెల్లడి:","if you saved an AI key in Settings, only the extracted invoice text is sent from this browser directly to that provider. No key saved = local extract, nothing leaves this device.":"మీరు Settingsలో AI కీని సేవ్ చేస్తే, సంగ్రహించిన ఇన్‌వాయిస్ వచనం మాత్రమే ఈ బ్రౌజర్ నుండి నేరుగా ఆ ప్రొవైడర్‌కు పంపబడుతుంది. కీ సేవ్ చేయకపోతే = స్థానిక సంగ్రహణ, ఏదీ ఈ డివైస్ నుండి బయటకు వెళ్లదు.","Cancelling after the current step…":"ప్రస్తుత దశ తర్వాత రద్దు చేస్తోంది…","Running on this device…":"ఈ డివైస్‌లో నడుస్తోంది…","Run again":"మళ్లీ నడపండి","Files in run order":"రన్ క్రమంలో ఫైళ్లు","Move up":"పైకి తరలించండి","Move down":"కిందకు తరలించండి","Check these files and their order, then run.":"ఈ ఫైళ్లను మరియు వాటి క్రమాన్ని తనిఖీ చేసి, తర్వాత నడపండి.","Type your signature (name)":"మీ సంతకాన్ని టైప్ చేయండి (పేరు)","Typed signature":"టైప్ చేసిన సంతకం","Password for the protected PDF (4+ characters)":"రక్షిత PDF కోసం పాస్‌వర్డ్ (4+ అక్షరాలు)","Password for the protected PDF":"రక్షిత PDF కోసం పాస్‌వర్డ్","Set a password of at least 4 characters first — the last step locks the PDF with it.":"ముందుగా కనీసం 4 అక్షరాల పాస్‌వర్డ్‌ను సెట్ చేయండి — చివరి దశ PDFను దానితో లాక్ చేస్తుంది.","Type your signature first — it is stamped on the last page, then flattened and locked.":"ముందుగా మీ సంతకాన్ని టైప్ చేయండి — అది చివరి పేజీపై ముద్రించబడుతుంది, తర్వాత ఫ్లాటెన్ చేసి లాక్ చేయబడుతుంది.","Camera preview":"కెమెరా ప్రివ్యూ","📷 Open camera":"📷 కెమెరాను తెరవండి","Take photo":"ఫోటో తీయండి","Upload photos":"ఫోటోలను అప్‌లోడ్ చేయండి","Page look":"పేజీ రూపం","Clean grey":"శుభ్రమైన బూడిద","Colour":"రంగు","Black & white":"నలుపు & తెలుపు","Original":"అసలు","Frame one page per photo, flat and well lit. Edges are detected and straightened on this device; retake or reorder pages before running. Camera denied? Upload photos instead — same chain.":"ఒక్కో ఫోటోకు ఒక్కో పేజీని ఫ్రేమ్ చేయండి, చదునుగా మరియు మంచి వెలుతురులో. అంచులు ఈ డివైస్‌లో గుర్తించబడి సరిచేయబడతాయి; నడిపే ముందు పేజీలను మళ్లీ తీయండి లేదా క్రమాన్ని మార్చండి. కెమెరా నిరాకరించబడిందా? బదులుగా ఫోటోలను అప్‌లోడ్ చేయండి — అదే గొలుసు.","Retake":"మళ్లీ తీయండి","Take a photo of each page, or upload photos.":"ప్రతి పేజీ ఫోటో తీయండి, లేదా ఫోటోలను అప్‌లోడ్ చేయండి.","This browser cannot open a camera here — upload photos instead, same chain.":"ఈ బ్రౌజర్ ఇక్కడ కెమెరాను తెరవలేదు — బదులుగా ఫోటోలను అప్‌లోడ్ చేయండి, అదే గొలుసు.","Camera on — frame the page, then Take photo. One photo per page.":"కెమెరా ఆన్‌లో ఉంది — పేజీని ఫ్రేమ్ చేసి, తర్వాత ఫోటో తీయండి. ఒక్కో పేజీకి ఒక్కో ఫోటో.","Camera permission was denied — allow it in the browser prompt, or upload photos instead.":"కెమెరా అనుమతి నిరాకరించబడింది — బ్రౌజర్ ప్రాంప్ట్‌లో అనుమతించండి, లేదా బదులుగా ఫోటోలను అప్‌లోడ్ చేయండి.","The camera is not ready yet.":"కెమెరా ఇంకా సిద్ధంగా లేదు.","One photo could not be read as an image.":"ఒక ఫోటోను చిత్రంగా చదవలేకపోయారు.","Choose files":"ఫైళ్లను ఎంచుకోండి","Making a sample file on this device…":"ఈ డివైస్‌లో నమూనా ఫైల్ సృష్టించబడుతోంది…","The sample could not be made — choose your own file instead.":"నమూనాను సృష్టించలేకపోయారు — బదులుగా మీ స్వంత ఫైల్‌ను ఎంచుకోండి.","Pick a file and the whole chain runs — no step-by-step tool hopping.":"ఫైల్‌ను ఎంచుకోండి, మొత్తం గొలుసు నడుస్తుంది — దశలవారీగా సాధనాల మధ్య మారాల్సిన అవసరం లేదు.","Link copied — paste it anywhere to share this pipeline.":"లింక్ కాపీ చేయబడింది — ఈ పైప్‌లైన్‌ను పంచుకోవడానికి దానిని ఎక్కడైనా అతికించండి.","Whole workflows in one tap — OCR to CSV, merge to protected PDF, résumé to cover letter. Files carry through every step and stay on this device (AI steps only with your own key, disclosed).":"ఒక్క ట్యాప్‌లో మొత్తం వర్క్‌ఫ్లోలు — OCR నుండి CSV, విలీనం నుండి రక్షిత PDF, రెజ్యూమె నుండి కవర్ లెటర్. ఫైళ్లు ప్రతి దశ గుండా వెళ్లి ఈ డివైస్‌లోనే ఉంటాయి (AI దశలు మీ స్వంత కీతో మాత్రమే, వెల్లడించబడింది).","pipelines":"పైప్‌లైన్‌లు","Build your own chain":"మీ స్వంత గొలుసును సృష్టించండి","Run a pipeline:":"పైప్‌లైన్‌ను నడపండి:","That result is no longer staged — run the tool again.":"ఆ ఫలితం ఇక స్టేజ్ చేయబడలేదు — సాధనాన్ని మళ్లీ నడపండి."});
  Object.assign(PHRASES.es,{"Read PDF pages":"Leer páginas del PDF","OCR (on-device)":"OCR (en el dispositivo)","Extract tables":"Extraer tablas","Build CSV":"Crear CSV","PDF":"PDF","Scanned PDF":"PDF escaneado","CSV":"CSV","~1 min":"~1 min","Capture pages":"Capturar páginas","Detect edges & straighten":"Detectar bordes y enderezar","Enhance page":"Mejorar la página","Build searchable PDF":"Crear PDF con búsqueda","Camera / photos":"Cámara / fotos","Searchable PDF + TXT (+CSV)":"PDF con búsqueda + TXT (+CSV)","~1 min/page":"~1 min/página","Compress":"Comprimir","Redact personal data":"Ocultar datos personales","Password protect":"Proteger con contraseña","PDFs":"PDFs","Protected PDF":"PDF protegido","~30 sec":"~30 seg","Read invoice text":"Leer texto de la factura","Extract fields":"Extraer campos","Build SQL":"Crear SQL","Business":"Negocios","Invoice PDF":"PDF de factura","CSV + SQL":"CSV + SQL","Load image":"Cargar imagen","Convert format":"Convertir formato","Build PDF":"Crear PDF","~10 sec":"~10 seg","Import résumé":"Importar currículum","ATS check":"Comprobación ATS","JD match":"Coincidencia con JD","Tailor":"Adaptar","Cover letter":"Carta de presentación","Export":"Exportar","Career":"Carrera","Résumé + JD":"Currículum + JD","Tailored résumé + cover letter":"Currículum adaptado + carta de presentación","~2 min":"~2 min","Read CSV":"Leer CSV","Clean rows":"Limpiar filas","Chart numbers":"Graficar números","Build PDF report":"Crear informe PDF","Data":"Datos","PDF report":"Informe PDF","~20 sec":"~20 seg","Scanned/image PDF. English OCR; the first 20 pages are read. Takes about a minute — keep this tab open.":"PDF escaneado o de imagen. OCR en inglés; se leen las primeras 20 páginas. Tarda aproximadamente un minuto: mantén esta pestaña abierta.","Up to 20 pages. One page per photo, flat and well lit. Upload photos works if the camera is denied.":"Hasta 20 páginas. Una página por foto, plana y bien iluminada. Subir fotos funciona si se deniega la cámara.","One or more PDFs, merged in the order you review below. You set the lock password in this sheet.":"Uno o más PDF, combinados en el orden que revises abajo. Estableces la contraseña de bloqueo en esta hoja.","A text-based invoice PDF. Scanned invoices: run Scanned PDF → CSV first. AI extraction only with your saved key.":"Un PDF de factura basado en texto. Facturas escaneadas: ejecuta primero Scanned PDF → CSV. Extracción con AI solo con tu clave guardada.","Opens Résumé Builder (Match & Pipelines) — import your résumé there and paste the job description.":"Abre Résumé Builder (Match & Pipelines): importa allí tu currículum y pega la descripción del puesto.","CSV with a header row. A numeric column gets charted in the PDF report.":"CSV con una fila de encabezado. Una columna numérica se grafica en el informe PDF.","PDF + a typed signature (Latin letters) + a lock password you set here.":"PDF + una firma escrita (letras latinas) + una contraseña de bloqueo que estableces aquí.","The PDF needs bookmarks/outline entries — each top-level bookmark becomes a section PDF.":"El PDF necesita marcadores o entradas de esquema: cada marcador de nivel superior se convierte en un PDF de sección.","Excel/CSV — only the first sheet is read.":"Excel/CSV: solo se lee la primera hoja.","Excel/CSV files with matching headers; rows are merged and exact duplicates dropped.":"Archivos Excel/CSV con encabezados coincidentes; las filas se combinan y se eliminan los duplicados exactos.","Invoice register CSV/Excel with columns like:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nSummary + checklist only — not portal JSON. Verify against your books before filing.":"Registro de facturas CSV/Excel con columnas como:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nSolo resumen + lista de verificación, no JSON del portal. Verifica con tus libros antes de presentar.","Any JSON file — an object or array of objects works best for schema + DDL.":"Cualquier archivo JSON: un objeto o una matriz de objetos funciona mejor para schema + DDL.","CSV with a header row. Output is typed NDJSON + SQL (labelled honestly, not a fake .parquet).":"CSV con una fila de encabezado. La salida es NDJSON + SQL con tipos (etiquetado con honestidad, no un .parquet falso).","A .sql file with one SELECT query.":"Un archivo .sql con una consulta SELECT.","Notes as Markdown/text. Definition lines drive flashcards:\nTerm: definition":"Notas en Markdown/texto. Las líneas de definición impulsan las tarjetas:\nTerm: definition","Audio file. A speech model downloads once on first run; the audio itself stays on this device. Takes about the audio length.":"Archivo de audio. Un modelo de voz se descarga una vez en la primera ejecución; el audio permanece en este dispositivo. Tarda aproximadamente la duración del audio.","The manifest.json from your dbt project's target/ folder (run dbt compile first).":"El manifest.json de la carpeta target/ de tu proyecto dbt (ejecuta primero dbt compile).","ACCOUNT_USAGE export (CSV/JSON) — e.g. WAREHOUSE_METERING_HISTORY or QUERY_HISTORY columns.":"Exportación de ACCOUNT_USAGE (CSV/JSON), p. ej., columnas WAREHOUSE_METERING_HISTORY o QUERY_HISTORY.","A CREATE TABLE DDL file, or a CSV whose header row defines the columns. Excel files are not read here.":"Un archivo DDL CREATE TABLE, o un CSV cuya fila de encabezado define las columnas. Aquí no se leen archivos Excel.","Your DAG .py file.":"Tu archivo DAG .py.","Text/CSV file:\n10.0.0.0/24\nsales,50\nengineering,25":"Archivo de texto/CSV:\n10.0.0.0/24\nsales,50\nengineering,25","Load list text/CSV, one load per line:\nname,qty,watts\nlights,10,60\nac,2,1500":"Lista de cargas en texto/CSV, una carga por línea:\nname,qty,watts\nlights,10,60\nac,2,1500","Dimensions CSV/Excel with header:\nitem,type,length_m,width_m,depth_m,qty,rate\nRates are yours to enter — nothing is priced for you.":"Dimensiones CSV/Excel con encabezado:\nitem,type,length_m,width_m,depth_m,qty,rate\nLas tarifas las introduces tú: nada se valora por ti.","Spec text/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8":"Texto/Markdown de especificación:\nmodule: counter\nport: clk input 1\nport: count output 8","Timing report text with slack lines, e.g.:\nslack -0.42 ns  (path: reg_a -> reg_b)":"Texto de informe de tiempos con líneas slack, p. ej.:\nslack -0.42 ns  (path: reg_a -> reg_b)","A .har export from browser devtools (Network tab → Export HAR). Secrets are redacted before the ticket is drafted.":"Una exportación .har de las devtools del navegador (pestaña Network → Export HAR). Los secretos se ocultan antes de redactar el ticket.","Pick the OLD (v1) OpenAPI JSON first, then the NEW (v2). Order matters — you review it before running.":"Elige primero el JSON OpenAPI OLD (v1) y luego el NEW (v2). El orden importa: lo revisas antes de ejecutar.","Bill CSV with a cost/amount column (and ideally a service column).":"CSV de factura con una columna cost/amount (e idealmente una columna service).","Pick the STAGE config first, then PROD (.env/.txt/.json/.yaml). Secret values are masked in the report.":"Elige primero la configuración STAGE y luego PROD (.env/.txt/.json/.yaml). Los valores secretos se enmascaran en el informe.","package.json, requirements.txt or pom.xml. No vulnerability database is queried — this is an inventory + risk flags.":"package.json, requirements.txt o pom.xml. No se consulta ninguna base de datos de vulnerabilidades: es un inventario + indicadores de riesgo.","Statement CSV export with date, description/narration and debit/credit (or amount) columns. Stays on this device.":"Exportación CSV del estado con columnas date, description/narration y debit/credit (o amount). Permanece en este dispositivo.","CSV or text containing email addresses. Syntax/pattern checks only — no SMTP verification is claimed.":"CSV o texto con direcciones de correo electrónico. Solo comprobaciones de sintaxis/patrones: no se afirma verificación SMTP.","Two text files: pick the job description FIRST, then your profile/résumé text. Order matters — you review it before running.":"Dos archivos de texto: elige PRIMERO la descripción del puesto y luego el texto de tu perfil/currículum. El orden importa: lo revisas antes de ejecutar.","Details text/JSON naming the parties, purpose and term. Output is a draft to review, not legal advice.":"Texto/JSON de detalles que nombra a las partes, el propósito y el plazo. La salida es un borrador para revisar, no asesoramiento legal.","Menu CSV/text, one item per line with the price last:\nMasala Dosa,120\nFilter Coffee,40":"Menú CSV/texto, un artículo por línea con el precio al final:\nMasala Dosa,120\nFilter Coffee,40","One source per line:\nTitle | Author | Year | URL":"Una fuente por línea:\nTitle | Author | Year | URL","Product photo on a plain background (corner-colour keying). Busy backgrounds: use the AI background remover tool instead.":"Foto del producto sobre un fondo liso (recorte por color de esquina). Fondos recargados: usa en su lugar la herramienta AI para eliminar fondos.","v1 spec (old)":"especificación v1 (antigua)","v2 spec (new)":"especificación v2 (nueva)","Stage config":"Configuración Stage","Prod config":"Configuración Prod","Job description":"Descripción del puesto","Your profile / résumé text":"Texto de tu perfil / currículum","Dev":"Dev","Media":"Medios","Civil":"Civil","VLSI":"VLSI","IT":"IT","Try a sample":"Probar una muestra","Share this pipeline":"Compartir este pipeline","Choose a different file":"Elegir otro archivo","Choose different files":"Elegir otros archivos","▶ Run whole pipeline":"▶ Ejecutar todo el pipeline","What to give it":"Qué darle","AI disclosure:":"Divulgación de AI:","if you saved an AI key in Settings, only the extracted invoice text is sent from this browser directly to that provider. No key saved = local extract, nothing leaves this device.":"si guardaste una clave de AI en Settings, solo el texto de factura extraído se envía desde este navegador directamente a ese proveedor. Sin clave guardada = extracción local, nada sale de este dispositivo.","Cancelling after the current step…":"Cancelando después del paso actual…","Running on this device…":"Ejecutándose en este dispositivo…","Run again":"Ejecutar de nuevo","Files in run order":"Archivos en orden de ejecución","Move up":"Mover arriba","Move down":"Mover abajo","Check these files and their order, then run.":"Comprueba estos archivos y su orden, luego ejecuta.","Type your signature (name)":"Escribe tu firma (nombre)","Typed signature":"Firma escrita","Password for the protected PDF (4+ characters)":"Contraseña para el PDF protegido (4+ caracteres)","Password for the protected PDF":"Contraseña para el PDF protegido","Set a password of at least 4 characters first — the last step locks the PDF with it.":"Establece primero una contraseña de al menos 4 caracteres: el último paso bloquea el PDF con ella.","Type your signature first — it is stamped on the last page, then flattened and locked.":"Escribe primero tu firma: se estampa en la última página, luego se aplana y se bloquea.","Camera preview":"Vista previa de la cámara","📷 Open camera":"📷 Abrir cámara","Take photo":"Tomar foto","Upload photos":"Subir fotos","Page look":"Aspecto de la página","Clean grey":"Gris limpio","Colour":"Color","Black & white":"Blanco y negro","Original":"Original","Frame one page per photo, flat and well lit. Edges are detected and straightened on this device; retake or reorder pages before running. Camera denied? Upload photos instead — same chain.":"Encuadra una página por foto, plana y bien iluminada. Los bordes se detectan y se enderezan en este dispositivo; vuelve a tomar o reordena las páginas antes de ejecutar. ¿Cámara denegada? Sube fotos en su lugar: la misma cadena.","Retake":"Volver a tomar","Take a photo of each page, or upload photos.":"Toma una foto de cada página o sube fotos.","This browser cannot open a camera here — upload photos instead, same chain.":"Este navegador no puede abrir una cámara aquí: sube fotos en su lugar, la misma cadena.","Camera on — frame the page, then Take photo. One photo per page.":"Cámara encendida: encuadra la página y luego toma la foto. Una foto por página.","Camera permission was denied — allow it in the browser prompt, or upload photos instead.":"Se denegó el permiso de la cámara: permítelo en el aviso del navegador o sube fotos en su lugar.","The camera is not ready yet.":"La cámara aún no está lista.","One photo could not be read as an image.":"Una foto no se pudo leer como imagen.","Choose files":"Elegir archivos","Making a sample file on this device…":"Creando un archivo de muestra en este dispositivo…","The sample could not be made — choose your own file instead.":"No se pudo crear la muestra: elige tu propio archivo en su lugar.","Pick a file and the whole chain runs — no step-by-step tool hopping.":"Elige un archivo y toda la cadena se ejecuta, sin saltar de herramienta en herramienta paso a paso.","Link copied — paste it anywhere to share this pipeline.":"Enlace copiado: pégalo en cualquier lugar para compartir este pipeline.","Whole workflows in one tap — OCR to CSV, merge to protected PDF, résumé to cover letter. Files carry through every step and stay on this device (AI steps only with your own key, disclosed).":"Flujos de trabajo completos con un toque: OCR a CSV, combinar a PDF protegido, currículum a carta de presentación. Los archivos pasan por cada paso y permanecen en este dispositivo (pasos de AI solo con tu propia clave, divulgado).","pipelines":"pipelines","Build your own chain":"Crea tu propia cadena","Run a pipeline:":"Ejecutar un pipeline:","That result is no longer staged — run the tool again.":"Ese resultado ya no está preparado: ejecuta la herramienta de nuevo."});
  Object.assign(PHRASES.hi,{"Put your brand inside the toolbox people open to get work done —":"अपने ब्रांड को उस टूलबॉक्स के अंदर रखें जिसे लोग काम पूरा करने के लिए खोलते हैं —","1,186 free on-device tools, 52 one-click pipelines, 27 categories":"1,186 मुफ़्त ऑन-डिवाइस टूल, 52 वन-क्लिक पाइपलाइन, 27 श्रेणियाँ",", from PDF and GST to data engineering and IT. No uploads, no accounts: your slot sits next to tools people already trust with their files.":", PDF और GST से लेकर डेटा इंजीनियरिंग और IT तक। कोई अपलोड नहीं, कोई खाता नहीं: आपका स्लॉट उन टूल के बगल में रहता है जिन पर लोग पहले से अपनी फ़ाइलों के लिए भरोसा करते हैं।","Prices in USD. Online checkout is not switched on yet, so booking is by email enquiry and no payment is taken on this site — the full rules are in Policies below.":"कीमतें USD में हैं। ऑनलाइन चेकआउट अभी चालू नहीं हुआ है, इसलिए बुकिंग ईमेल पूछताछ से होती है और इस साइट पर कोई भुगतान नहीं लिया जाता — पूरे नियम नीचे नीतियों में हैं।","Where your brand appears":"आपका ब्रांड कहाँ दिखता है","Every placement shows on phone and desktop. Pick a surface, choose 30 or 90 days — approval usually within two business days.":"हर प्लेसमेंट फ़ोन और डेस्कटॉप पर दिखता है। एक सतह चुनें, 30 या 90 दिन चुनें — स्वीकृति आमतौर पर दो कार्यदिवसों के भीतर मिल जाती है।","The front door: hero, search and the sponsored row every visitor scrolls past.":"मुख्य प्रवेश: हीरो, सर्च और वह प्रायोजित पंक्ति जिससे हर विज़िटर स्क्रॉल करके गुज़रता है।","Every tool for work and life.":"काम और जीवन के लिए हर टूल।","One pile, on your device.":"एक ढेर, आपके डिवाइस पर।","Search 1,186 tools…":"1,186 टूल खोजें…","HOME STRIP · SPONSORED":"होम स्ट्रिप · प्रायोजित","Warehouse costs, explained in one dashboard. Try it free →":"वेयरहाउस लागत, एक डैशबोर्ड में समझाई गई। मुफ़्त आज़माएँ →","Sponsored tile":"प्रायोजित टाइल","Documents":"दस्तावेज़","Business":"व्यवसाय","Your brand here":"आपका ब्रांड यहाँ","Search tools…":"टूल खोजें…","SPONSORED":"प्रायोजित","Warehouse costs, explained →":"वेयरहाउस लागत, समझाई गई →","Home strip":"होम स्ट्रिप","A wide banner under the hero and search — the first sponsored surface every visitor sees, on phone and desktop.":"हीरो और सर्च के नीचे एक चौड़ा बैनर — पहला प्रायोजित स्थान जो हर विज़िटर फ़ोन और डेस्कटॉप पर देखता है।","2 units · daily rotation":"2 यूनिट · दैनिक रोटेशन","$79 / 30 days":"$79 / 30 दिन","$199 / 90 days · save $38":"$199 / 90 दिन · $38 बचाएँ","Home tile":"होम टाइल","A tool-card-sized tile in the Sponsored row, same size and shape as the tools around it. All four tiles always show — no rotation.":"प्रायोजित पंक्ति में टूल-कार्ड के आकार की टाइल, आसपास के टूल के समान आकार और आकृति की। चारों टाइल हमेशा दिखती हैं — कोई रोटेशन नहीं।","4 units · always shown":"4 यूनिट · हमेशा दिखाई जाती हैं","$49 / 30 days":"$49 / 30 दिन","$119 / 90 days · save $28":"$119 / 90 दिन · $28 बचाएँ","Inside the tools":"टूल के अंदर","Where the work happens — next to the workspace, never blocking it.":"जहाँ काम होता है — वर्कस्पेस के बगल में, उसे कभी रोके बिना।","stackpile.dev/tool/snowflake-cost":"stackpile.dev/tool/snowflake-cost","Snowflake Cost Calculator":"Snowflake लागत कैलकुलेटर","TOOL STRIP · SPONSORED":"टूल स्ट्रिप · प्रायोजित","See what every query really costs →":"देखें कि हर क्वेरी की असली लागत कितनी है →","Query costs, explained →":"क्वेरी लागत, समझाई गई →","Tool strip":"टूल स्ट्रिप","Inside tool pages beside the workspace — seen at the exact moment someone is solving the problem your product solves. Our highest-intent surface.":"टूल पेजों के अंदर वर्कस्पेस के बगल में — ठीक उस क्षण दिखता है जब कोई वह समस्या हल कर रहा होता है जिसे आपका उत्पाद हल करता है। हमारी सबसे अधिक इरादे वाली सतह।","$99 / 30 days":"$99 / 30 दिन","$249 / 90 days · save $48":"$249 / 90 दिन · $48 बचाएँ","Guides & categories":"गाइड और श्रेणियाँ","Readers learning a workflow, and browsers exploring a whole category or suite.":"वर्कफ़्लो सीख रहे पाठक, और पूरी श्रेणी या सूट देख रहे ब्राउज़र।","stackpile.dev/blog/…":"stackpile.dev/blog/…","How to reconcile GSTR-2B":"GSTR-2B का मिलान कैसे करें","GUIDE / CATEGORY · SPONSORED":"गाइड / श्रेणी · प्रायोजित","Close your books faster →":"अपने खाते तेज़ी से बंद करें →","Guide / category":"गाइड / श्रेणी","After the intro of tool guides and on category and suite pages — readers in learning mode, matched to the topic they came for.":"टूल गाइड के परिचय के बाद और श्रेणी व सूट पेजों पर — सीखने के मूड में पाठक, उस विषय से मेल खाते हुए जिसके लिए वे आए थे।","$59 / 30 days":"$59 / 30 दिन","$149 / 90 days · save $28":"$149 / 90 दिन · $28 बचाएँ","Sample brand shown for illustration. Enquire with the form below — it pre-fills an email — or email":"उदाहरण के लिए नमूना ब्रांड दिखाया गया है। नीचे दिए फ़ॉर्म से पूछताछ करें — यह ईमेल पहले से भर देता है — या ईमेल करें","Availability & booking":"उपलब्धता और बुकिंग","10 placements in total. Indicative availability, the next 14 days and the price for your term are in the form — pick a slot, term and start date, preview your card, then email to book. Online checkout is not switched on yet, so booking is by email enquiry and slots are confirmed first-come by reply; nothing is held until confirmed.":"कुल 10 प्लेसमेंट। सांकेतिक उपलब्धता, अगले 14 दिन और आपकी अवधि की कीमत फ़ॉर्म में हैं — स्लॉट, अवधि और प्रारंभ तिथि चुनें, अपने कार्ड का पूर्वावलोकन देखें, फिर बुक करने के लिए ईमेल करें। ऑनलाइन चेकआउट अभी चालू नहीं हुआ है, इसलिए बुकिंग ईमेल पूछताछ से होती है और स्लॉट पहले आए, पहले पाए के आधार पर जवाब द्वारा पुष्ट किए जाते हैं; पुष्टि होने तक कुछ भी रोका नहीं जाता।","Loading the booking form… If it does not appear, email":"बुकिंग फ़ॉर्म लोड हो रहा है… यदि यह दिखाई न दे, तो ईमेल करें","with the slot, term, start date, your brand, a one-line description, your link and logo.":"स्लॉट, अवधि, प्रारंभ तिथि, अपने ब्रांड, एक पंक्ति के विवरण, अपने लिंक और लोगो सहित।","Policies":"नीतियाँ","Manual approval.":"मैन्युअल स्वीकृति।","Every booking is approved and set up by hand by the owner, usually within 2 business days — a placement never goes live automatically. If a paid booking is rejected or cannot run as agreed, it is refunded in full to the original payment method (see the":"हर बुकिंग मालिक द्वारा हाथ से स्वीकृत और सेट अप की जाती है, आमतौर पर 2 कार्यदिवसों के भीतर — प्लेसमेंट कभी अपने आप लाइव नहीं होता। यदि भुगतान की गई बुकिंग अस्वीकार कर दी जाती है या सहमति के अनुसार नहीं चल सकती, तो मूल भुगतान विधि में पूरा रिफ़ंड दिया जाता है (देखें","Refund Policy":"रिफ़ंड नीति","Content rules.":"सामग्री के नियम।","Placements must be truthful, lawful and yours to use: no misleading claims, illegal or harmful products, malware, deceptive landing pages, or imitating Stackpile. A placement that breaks the rules can be paused or removed.":"प्लेसमेंट सत्य, वैध और आपके उपयोग के अधिकार वाले होने चाहिए: कोई भ्रामक दावा, अवैध या हानिकारक उत्पाद, मैलवेयर, धोखा देने वाले लैंडिंग पेज, या Stackpile की नकल नहीं। नियम तोड़ने वाला प्लेसमेंट रोका या हटाया जा सकता है।","Always labelled, never influential.":"हमेशा लेबल किया गया, कभी प्रभाव डालने वाला नहीं।","Every placement carries a visible “Sponsored” label and its outbound link uses rel=\"sponsored nofollow\" (":"हर प्लेसमेंट पर दिखाई देने वाला “प्रायोजित” लेबल होता है और उसके आउटबाउंड लिंक में rel=\"sponsored nofollow\" का उपयोग होता है (","appended so you can see your visits). Sponsorship buys visibility only — no ranking credit and no dofollow links — and never changes search, rankings or recommendations, comes with no user data, and adds no click tracking or third-party ad script.":"जोड़ा जाता है ताकि आप अपनी विज़िट देख सकें)। प्रायोजन केवल दृश्यता खरीदता है — कोई रैंकिंग क्रेडिट नहीं और कोई dofollow लिंक नहीं — और यह कभी सर्च, रैंकिंग या सिफ़ारिशों को नहीं बदलता, इसके साथ कोई उपयोगकर्ता डेटा नहीं आता, और यह कोई क्लिक ट्रैकिंग या थर्ड-पार्टी विज्ञापन स्क्रिप्ट नहीं जोड़ता।","Fixed term.":"निश्चित अवधि।","30 or 90 days, one-time USD payment; when online checkout opens, any applicable tax is added there and shown before you pay. No subscription, no auto-renewal, no silent extension — when the term ends the card comes down unless you book again. To cancel or change dates, brand, link or logo, email":"30 या 90 दिन, एक बार USD भुगतान; जब ऑनलाइन चेकआउट खुलेगा, कोई भी लागू कर वहाँ जोड़ा जाएगा और भुगतान से पहले दिखाया जाएगा। कोई सब्सक्रिप्शन नहीं, कोई ऑटो-रिन्यूअल नहीं, कोई चुपचाप विस्तार नहीं — अवधि समाप्त होने पर कार्ड हट जाता है, जब तक आप फिर से बुक न करें। तिथियाँ, ब्रांड, लिंक या लोगो रद्द या बदलने के लिए ईमेल करें","Payment & privacy.":"भुगतान और गोपनीयता।","When online checkout is enabled, Dodo Payments is the processor and Merchant of Record on its hosted checkout and may add applicable taxes; Stackpile never sees card details. Booking details are stored only to run the placement, as explained in the":"जब ऑनलाइन चेकआउट सक्षम होगा, Dodo Payments अपने होस्ट किए गए चेकआउट पर प्रोसेसर और Merchant of Record होगा और लागू कर जोड़ सकता है; Stackpile कभी कार्ड विवरण नहीं देखता। बुकिंग विवरण केवल प्लेसमेंट चलाने के लिए संग्रहीत किए जाते हैं — विवरण देखें:","Privacy page":"गोपनीयता पेज","Sponsor questions":"प्रायोजक प्रश्न","What does the price include?":"कीमत में क्या शामिल है?","The slot for 30 or 90 days at the price shown above, in USD. Booking is currently by email enquiry and no payment is taken on this site. When online checkout opens, Dodo Payments may convert to your local currency and add tax such as GST in India; the exact total will be shown before you pay.":"ऊपर दिखाई गई कीमत पर 30 या 90 दिनों के लिए स्लॉट, USD में। बुकिंग वर्तमान में ईमेल पूछताछ से होती है और इस साइट पर कोई भुगतान नहीं लिया जाता। जब ऑनलाइन चेकआउट खुलेगा, Dodo Payments आपकी स्थानीय मुद्रा में बदल सकता है और भारत में GST जैसा कर जोड़ सकता है; सटीक कुल भुगतान से पहले दिखाया जाएगा।","Who charges me and sends the invoice?":"मुझसे शुल्क कौन लेता है और इनवॉइस कौन भेजता है?","Today, booking is arranged by email and no payment is taken on this site. When online checkout opens, Dodo Payments will be the Merchant of Record: it takes payment on its hosted checkout and issues the invoice/receipt. Stackpile never sees your card details.":"आज, बुकिंग ईमेल द्वारा व्यवस्थित की जाती है और इस साइट पर कोई भुगतान नहीं लिया जाता। जब ऑनलाइन चेकआउट खुलेगा, Dodo Payments Merchant of Record होगा: यह अपने होस्ट किए गए चेकआउट पर भुगतान लेता है और इनवॉइस/रसीद जारी करता है। Stackpile कभी आपके कार्ड विवरण नहीं देखता।","Your product here":"आपका उत्पाद यहाँ","A slim strip right after Quick tools, seen by every Home visitor.":"त्वरित टूल के ठीक बाद एक पतली स्ट्रिप, हर होम विज़िटर को दिखती है।","A native tile in the Most used grid.":"सबसे अधिक उपयोग किए गए ग्रिड में एक नेटिव टाइल।","A thin strip under the result area on every tool page.":"हर टूल पेज पर परिणाम क्षेत्र के नीचे एक पतली स्ट्रिप।","A card alongside the guides and category listings.":"गाइड और श्रेणी सूचियों के साथ एक कार्ड।","A compact tile in the Sponsored row on the Home page, right after Quick tools.":"होम पेज पर प्रायोजित पंक्ति में एक कॉम्पैक्ट टाइल, त्वरित टूल के ठीक बाद।","A native tile in the Sponsored row on the Home page, sized like a tool card. Up to 4 sponsors share this placement.":"होम पेज पर प्रायोजित पंक्ति में टूल कार्ड के आकार की एक नेटिव टाइल। इस प्लेसमेंट को अधिकतम 4 प्रायोजक साझा करते हैं।","A compact tile under the result area on every tool page.":"हर टूल पेज पर परिणाम क्षेत्र के नीचे एक कॉम्पैक्ट टाइल।","Guides & categories card":"गाइड और श्रेणियाँ कार्ड","A compact tile alongside the blog guides and the category listings.":"ब्लॉग गाइड और श्रेणी सूचियों के साथ एक कॉम्पैक्ट टाइल।","Advertise on Stackpile →":"Stackpile पर विज्ञापन दें →","Available":"उपलब्ध","Advertise →":"विज्ञापन दें →","Sponsored placements":"प्रायोजित प्लेसमेंट","Your brand":"आपका ब्रांड","One line about your product, shown next to the tools.":"आपके उत्पाद के बारे में एक पंक्ति, टूल के बगल में दिखाई जाती है।","pricing by email enquiry":"ईमेल पूछताछ द्वारा मूल्य निर्धारण","Availability is confirmed by email.":"उपलब्धता ईमेल द्वारा पुष्ट की जाती है।","Available to book.":"बुक करने के लिए उपलब्ध।","Indicative availability — confirmed by email.":"सांकेतिक उपलब्धता — ईमेल द्वारा पुष्ट।","Opening checkout…":"चेकआउट खुल रहा है…","Online checkout not open yet":"ऑनलाइन चेकआउट अभी नहीं खुला है","Book this slot":"यह स्लॉट बुक करें","Pick a start date first.":"पहले प्रारंभ तिथि चुनें।","Checking availability…":"उपलब्धता जाँच रहे हैं…","Add your brand name.":"अपने ब्रांड का नाम जोड़ें।","Add a one-line description (140 characters max).":"एक पंक्ति का विवरण जोड़ें (अधिकतम 140 अक्षर)।","Add an https:// link for the card.":"कार्ड के लिए https:// लिंक जोड़ें।","Logo must be an https:// image URL, or leave it empty.":"लोगो https:// छवि URL होना चाहिए, या इसे खाली छोड़ दें।","Pick a start date that is today or later.":"आज या बाद की प्रारंभ तिथि चुनें।","Add your name so I know who is booking.":"अपना नाम जोड़ें ताकि मुझे पता चले कि कौन बुक कर रहा है।","Add a valid email for the booking confirmation.":"बुकिंग पुष्टि के लिए मान्य ईमेल जोड़ें।","Please tick the box confirming manual approval and the fixed term.":"कृपया मैन्युअल स्वीकृति और निश्चित अवधि की पुष्टि करने वाले बॉक्स पर टिक करें।","Online checkout is off right now — please use the email button below and I will confirm your slot by reply.":"ऑनलाइन चेकआउट अभी बंद है — कृपया नीचे ईमेल बटन का उपयोग करें और मैं जवाब द्वारा आपका स्लॉट पुष्ट करूँगा।","Online checkout has just been switched off — please use the email button below instead.":"ऑनलाइन चेकआउट अभी-अभी बंद कर दिया गया है — कृपया इसके बजाय नीचे ईमेल बटन का उपयोग करें।","The booking could not be started. Check the details, or email hello@stackpile.dev to book at the price shown.":"बुकिंग शुरू नहीं की जा सकी। विवरण जाँचें, या दिखाई गई कीमत पर बुक करने के लिए hello@stackpile.dev पर ईमेल करें।","The booking could not be started — the connection failed. Please use the email button below.":"बुकिंग शुरू नहीं की जा सकी — कनेक्शन विफल रहा। कृपया नीचे ईमेल बटन का उपयोग करें।","Home · Sponsored row":"होम · प्रायोजित पंक्ति","Every tool page":"हर टूल पेज","Home · after Quick tools":"होम · त्वरित टूल के बाद","Availability for the next 14 days":"अगले 14 दिनों के लिए उपलब्धता","Payment not completed — no charge was taken.":"भुगतान पूरा नहीं हुआ — कोई शुल्क नहीं लिया गया।","Your slot was not booked. You can try again below, or email hello@stackpile.dev and I will help.":"आपका स्लॉट बुक नहीं हुआ। आप नीचे फिर से प्रयास कर सकते हैं, या hello@stackpile.dev पर ईमेल करें और मैं मदद करूँगा।","Payment received — your booking is pending approval.":"भुगतान प्राप्त हुआ — आपकी बुकिंग स्वीकृति की प्रतीक्षा में है।","1 · Pick a slot":"1 · स्लॉट चुनें","Term length":"अवधि की लंबाई","Next 14 days · indicative, confirmed by email":"अगले 14 दिन · सांकेतिक, ईमेल द्वारा पुष्ट","2 · Term and start date":"2 · अवधि और प्रारंभ तिथि","Check availability":"उपलब्धता जाँचें","3 · Your card":"3 · आपका कार्ड","Brand":"ब्रांड","Description":"विवरण","One line, shown next to your logo. 140 characters max.":"एक पंक्ति, आपके लोगो के बगल में दिखाई जाती है। अधिकतम 140 अक्षर।","One line about your product":"आपके उत्पाद के बारे में एक पंक्ति","Link":"लिंक","Outbound link for your card — it will carry rel=\"sponsored nofollow\" (no ranking credit).":"आपके कार्ड के लिए आउटबाउंड लिंक — इसमें rel=\"sponsored nofollow\" होगा (कोई रैंकिंग क्रेडिट नहीं)।","Logo URL (optional)":"लोगो URL (वैकल्पिक)","An https image URL. Leave empty and the card runs without a logo.":"एक https छवि URL। खाली छोड़ें और कार्ड बिना लोगो के चलेगा।","Live preview — updates as you type":"लाइव पूर्वावलोकन — जैसे आप टाइप करते हैं, अपडेट होता है","4 · Who is booking":"4 · कौन बुक कर रहा है","Email":"ईमेल","For the confirmation and setup emails only.":"केवल पुष्टि और सेटअप ईमेल के लिए।","Note (optional)":"नोट (वैकल्पिक)","Anything I should know before approving?":"स्वीकृत करने से पहले मुझे कुछ जानना चाहिए?","Company website":"कंपनी वेबसाइट","Book by email — pre-filled":"ईमेल द्वारा बुक करें — पहले से भरा हुआ","Show fewer":"कम दिखाएँ","Start date":"प्रारंभ तिथि","Your name":"आपका नाम","Sponsor slots: 10 placements · availability confirmed by email":"प्रायोजक स्लॉट: 10 प्लेसमेंट · उपलब्धता ईमेल द्वारा पुष्ट","Online checkout is not reachable right now. Email hello@stackpile.dev instead — the email button pre-fills your booking details.":"ऑनलाइन चेकआउट अभी पहुँच योग्य नहीं है। इसके बजाय hello@stackpile.dev पर ईमेल करें — ईमेल बटन आपके बुकिंग विवरण पहले से भर देता है।","Online checkout is not switched on yet — no payment is taken here. Email hello@stackpile.dev to book at the price shown; the email button pre-fills your booking details, and slots are confirmed first-come by reply.":"ऑनलाइन चेकआउट अभी चालू नहीं हुआ है — यहाँ कोई भुगतान नहीं लिया जाता। दिखाई गई कीमत पर बुक करने के लिए hello@stackpile.dev पर ईमेल करें; ईमेल बटन आपके बुकिंग विवरण पहले से भर देता है, और स्लॉट पहले आए, पहले पाए के आधार पर जवाब द्वारा पुष्ट किए जाते हैं।","That slot is not free for the dates picked. Choose a later start date, or email hello@stackpile.dev.":"वह स्लॉट चुनी गई तिथियों के लिए खाली नहीं है। बाद की प्रारंभ तिथि चुनें, या hello@stackpile.dev पर ईमेल करें।","Prices are in USD, plus any tax Dodo adds at checkout. See Policies below for approval, refund and labelling rules.":"कीमतें USD में हैं, साथ ही कोई कर जो Dodo चेकआउट पर जोड़ता है। स्वीकृति, रिफ़ंड और लेबलिंग नियमों के लिए नीचे नीतियाँ देखें।","Availability check is offline — email hello@stackpile.dev and I will confirm the dates.":"उपलब्धता जाँच ऑफ़लाइन है — hello@stackpile.dev पर ईमेल करें और मैं तिथियाँ पुष्ट करूँगा।","Could not check those dates just now — you can still continue, or email hello@stackpile.dev.":"अभी उन तिथियों की जाँच नहीं कर सके — आप फिर भी जारी रख सकते हैं, या hello@stackpile.dev पर ईमेल करें।","Those dates look taken (indicative). Try a later start date, or email hello@stackpile.dev to confirm.":"वे तिथियाँ ली हुई लगती हैं (सांकेतिक)। बाद की प्रारंभ तिथि आज़माएँ, या पुष्ट करने के लिए hello@stackpile.dev पर ईमेल करें।","Those dates look free (indicative) — online checkout is not switched on yet and nothing is held. Email hello@stackpile.dev to book at the price shown; slots are confirmed by reply.":"वे तिथियाँ खाली लगती हैं (सांकेतिक) — ऑनलाइन चेकआउट अभी चालू नहीं हुआ है और कुछ भी रोका नहीं गया है। दिखाई गई कीमत पर बुक करने के लिए hello@stackpile.dev पर ईमेल करें; स्लॉट जवाब द्वारा पुष्ट किए जाते हैं।","Not available for those dates. Try a later start date, or email hello@stackpile.dev.":"उन तिथियों के लिए उपलब्ध नहीं है। बाद की प्रारंभ तिथि आज़माएँ, या hello@stackpile.dev पर ईमेल करें।","I understand every booking is approved and set up manually by the owner, the card is labelled “Sponsored”, it never influences tool rankings, and it runs for the fixed term I picked with no silent renewal.":"मैं समझता/समझती हूँ कि हर बुकिंग मालिक द्वारा मैन्युअल रूप से स्वीकृत और सेट अप की जाती है, कार्ड पर “प्रायोजित” लेबल होता है, यह कभी टूल रैंकिंग को प्रभावित नहीं करता, और यह मेरे द्वारा चुनी गई निश्चित अवधि के लिए बिना किसी चुपचाप नवीनीकरण के चलता है।","Thanks! Returning from checkout does not switch the placement on yet. I check every booking by hand, usually within 2 business days, set the slot up manually, and email you once it is running — or refund you in full if it cannot run.":"धन्यवाद! चेकआउट से लौटने से प्लेसमेंट अभी चालू नहीं होता। मैं हर बुकिंग हाथ से जाँचता हूँ, आमतौर पर 2 कार्यदिवसों के भीतर, स्लॉट मैन्युअल रूप से सेट अप करता हूँ, और चलने पर आपको ईमेल करता हूँ — या यदि यह नहीं चल सकता तो पूरा रिफ़ंड देता हूँ।","Dates are confirmed by email reply; nothing is held until confirmed. When online checkout opens, booking holds your dates for 45 minutes while you pay.":"तिथियाँ ईमेल जवाब द्वारा पुष्ट की जाती हैं; पुष्टि होने तक कुछ भी रोका नहीं जाता। जब ऑनलाइन चेकआउट खुलेगा, बुकिंग आपके भुगतान करते समय आपकी तिथियों को 45 मिनट तक रोकती है।"});
  Object.assign(PHRASES.te,{"Put your brand inside the toolbox people open to get work done —":"పని పూర్తి చేసుకోవడానికి ప్రజలు తెరిచే టూల్‌బాక్స్ లోపల మీ బ్రాండ్‌ను ఉంచండి —","1,186 free on-device tools, 52 one-click pipelines, 27 categories":"1,186 ఉచిత ఆన్-డివైస్ టూల్స్, 52 వన్-క్లిక్ పైప్‌లైన్‌లు, 27 వర్గాలు",", from PDF and GST to data engineering and IT. No uploads, no accounts: your slot sits next to tools people already trust with their files.":", PDF మరియు GST నుండి డేటా ఇంజనీరింగ్ మరియు IT వరకు. అప్‌లోడ్‌లు లేవు, ఖాతాలు లేవు: తమ ఫైళ్ల కోసం ప్రజలు ఇప్పటికే నమ్మే టూల్స్ పక్కనే మీ స్లాట్ ఉంటుంది.","Prices in USD. Online checkout is not switched on yet, so booking is by email enquiry and no payment is taken on this site — the full rules are in Policies below.":"ధరలు USDలో ఉన్నాయి. ఆన్‌లైన్ చెక్‌అవుట్ ఇంకా ప్రారంభించబడలేదు, కాబట్టి బుకింగ్ ఇమెయిల్ విచారణ ద్వారా జరుగుతుంది మరియు ఈ సైట్‌లో ఎటువంటి చెల్లింపు తీసుకోబడదు — పూర్తి నియమాలు కింద విధానాలలో ఉన్నాయి.","Where your brand appears":"మీ బ్రాండ్ ఎక్కడ కనిపిస్తుంది","Every placement shows on phone and desktop. Pick a surface, choose 30 or 90 days — approval usually within two business days.":"ప్రతి ప్లేస్‌మెంట్ ఫోన్ మరియు డెస్క్‌టాప్‌లో కనిపిస్తుంది. ఒక ఉపరితలాన్ని ఎంచుకోండి, 30 లేదా 90 రోజులు ఎంచుకోండి — ఆమోదం సాధారణంగా రెండు పని దినాల్లో వస్తుంది.","The front door: hero, search and the sponsored row every visitor scrolls past.":"ప్రధాన ద్వారం: హీరో, శోధన మరియు ప్రతి సందర్శకుడు స్క్రోల్ చేసి దాటే స్పాన్సర్ చేసిన వరుస.","Every tool for work and life.":"పని మరియు జీవితం కోసం ప్రతి టూల్.","One pile, on your device.":"ఒక కుప్ప, మీ డివైస్‌లో.","Search 1,186 tools…":"1,186 టూల్స్‌ను శోధించండి…","HOME STRIP · SPONSORED":"హోమ్ స్ట్రిప్ · స్పాన్సర్ చేసినది","Warehouse costs, explained in one dashboard. Try it free →":"వేర్‌హౌస్ ఖర్చులు, ఒక డాష్‌బోర్డ్‌లో వివరించబడ్డాయి. ఉచితంగా ప్రయత్నించండి →","Sponsored tile":"స్పాన్సర్ చేసిన టైల్","Documents":"పత్రాలు","Business":"వ్యాపారం","Your brand here":"మీ బ్రాండ్ ఇక్కడ","Search tools…":"టూల్స్‌ను శోధించండి…","SPONSORED":"స్పాన్సర్ చేసినది","Warehouse costs, explained →":"వేర్‌హౌస్ ఖర్చులు, వివరించబడ్డాయి →","Home strip":"హోమ్ స్ట్రిప్","A wide banner under the hero and search — the first sponsored surface every visitor sees, on phone and desktop.":"హీరో మరియు శోధన కింద విస్తృత బ్యానర్ — ఫోన్ మరియు డెస్క్‌టాప్‌లో ప్రతి సందర్శకుడు చూసే మొదటి స్పాన్సర్ చేసిన ఉపరితలం.","2 units · daily rotation":"2 యూనిట్లు · రోజువారీ రొటేషన్","$79 / 30 days":"$79 / 30 రోజులు","$199 / 90 days · save $38":"$199 / 90 రోజులు · $38 ఆదా చేయండి","Home tile":"హోమ్ టైల్","A tool-card-sized tile in the Sponsored row, same size and shape as the tools around it. All four tiles always show — no rotation.":"స్పాన్సర్ చేసిన వరుసలో టూల్-కార్డ్ పరిమాణంలోని టైల్, చుట్టూ ఉన్న టూల్స్ మాదిరిగానే పరిమాణం మరియు ఆకారం. నాలుగు టైల్స్ ఎల్లప్పుడూ కనిపిస్తాయి — రొటేషన్ లేదు.","4 units · always shown":"4 యూనిట్లు · ఎల్లప్పుడూ చూపబడతాయి","$49 / 30 days":"$49 / 30 రోజులు","$119 / 90 days · save $28":"$119 / 90 రోజులు · $28 ఆదా చేయండి","Inside the tools":"టూల్స్ లోపల","Where the work happens — next to the workspace, never blocking it.":"పని జరిగే చోట — వర్క్‌స్పేస్ పక్కనే, దానిని ఎప్పుడూ అడ్డుకోకుండా.","stackpile.dev/tool/snowflake-cost":"stackpile.dev/tool/snowflake-cost","Snowflake Cost Calculator":"Snowflake ఖర్చు కాలిక్యులేటర్","TOOL STRIP · SPONSORED":"టూల్ స్ట్రిప్ · స్పాన్సర్ చేసినది","See what every query really costs →":"ప్రతి క్వెరీకి నిజంగా ఎంత ఖర్చవుతుందో చూడండి →","Query costs, explained →":"క్వెరీ ఖర్చులు, వివరించబడ్డాయి →","Tool strip":"టూల్ స్ట్రిప్","Inside tool pages beside the workspace — seen at the exact moment someone is solving the problem your product solves. Our highest-intent surface.":"టూల్ పేజీల లోపల వర్క్‌స్పేస్ పక్కన — మీ ఉత్పత్తి పరిష్కరించే సమస్యను ఎవరైనా పరిష్కరిస్తున్న ఖచ్చితమైన క్షణంలో కనిపిస్తుంది. మా అత్యధిక ఉద్దేశం గల ఉపరితలం.","$99 / 30 days":"$99 / 30 రోజులు","$249 / 90 days · save $48":"$249 / 90 రోజులు · $48 ఆదా చేయండి","Guides & categories":"గైడ్‌లు & వర్గాలు","Readers learning a workflow, and browsers exploring a whole category or suite.":"వర్క్‌ఫ్లో నేర్చుకుంటున్న పాఠకులు, మరియు మొత్తం వర్గం లేదా సూట్‌ను అన్వేషిస్తున్న బ్రౌజర్లు.","stackpile.dev/blog/…":"stackpile.dev/blog/…","How to reconcile GSTR-2B":"GSTR-2Bను ఎలా సరిపోల్చాలి","GUIDE / CATEGORY · SPONSORED":"గైడ్ / వర్గం · స్పాన్సర్ చేసినది","Close your books faster →":"మీ ఖాతాలను వేగంగా ముగించండి →","Guide / category":"గైడ్ / వర్గం","After the intro of tool guides and on category and suite pages — readers in learning mode, matched to the topic they came for.":"టూల్ గైడ్‌ల పరిచయం తర్వాత మరియు వర్గం, సూట్ పేజీలలో — నేర్చుకునే మూడ్‌లో ఉన్న పాఠకులు, వారు వచ్చిన అంశానికి సరిపోయేలా.","$59 / 30 days":"$59 / 30 రోజులు","$149 / 90 days · save $28":"$149 / 90 రోజులు · $28 ఆదా చేయండి","Sample brand shown for illustration. Enquire with the form below — it pre-fills an email — or email":"ఉదాహరణ కోసం నమూనా బ్రాండ్ చూపబడింది. కింది ఫారమ్‌తో విచారించండి — ఇది ఇమెయిల్‌ను ముందే నింపుతుంది — లేదా ఇమెయిల్ చేయండి","Availability & booking":"లభ్యత & బుకింగ్","10 placements in total. Indicative availability, the next 14 days and the price for your term are in the form — pick a slot, term and start date, preview your card, then email to book. Online checkout is not switched on yet, so booking is by email enquiry and slots are confirmed first-come by reply; nothing is held until confirmed.":"మొత్తం 10 ప్లేస్‌మెంట్లు. సూచనాత్మక లభ్యత, తదుపరి 14 రోజులు మరియు మీ కాలానికి ధర ఫారమ్‌లో ఉన్నాయి — స్లాట్, కాలం మరియు ప్రారంభ తేదీని ఎంచుకోండి, మీ కార్డ్‌ను ముందుగా చూడండి, ఆపై బుక్ చేయడానికి ఇమెయిల్ చేయండి. ఆన్‌లైన్ చెక్‌అవుట్ ఇంకా ప్రారంభించబడలేదు, కాబట్టి బుకింగ్ ఇమెయిల్ విచారణ ద్వారా జరుగుతుంది మరియు స్లాట్లు ముందు వచ్చినవారికి ముందు అనే ప్రాతిపదికన సమాధానం ద్వారా నిర్ధారించబడతాయి; నిర్ధారించే వరకు ఏదీ నిలిపి ఉంచబడదు.","Loading the booking form… If it does not appear, email":"బుకింగ్ ఫారమ్ లోడ్ అవుతోంది… అది కనిపించకపోతే, ఇమెయిల్ చేయండి","with the slot, term, start date, your brand, a one-line description, your link and logo.":"స్లాట్, కాలం, ప్రారంభ తేదీ, మీ బ్రాండ్, ఒక లైన్ వివరణ, మీ లింక్ మరియు లోగోతో.","Policies":"విధానాలు","Manual approval.":"మాన్యువల్ ఆమోదం.","Every booking is approved and set up by hand by the owner, usually within 2 business days — a placement never goes live automatically. If a paid booking is rejected or cannot run as agreed, it is refunded in full to the original payment method (see the":"ప్రతి బుకింగ్ యజమాని చేతితో ఆమోదించి సెటప్ చేస్తారు, సాధారణంగా 2 పని దినాల్లో — ప్లేస్‌మెంట్ ఎప్పుడూ స్వయంచాలకంగా లైవ్‌కి వెళ్లదు. చెల్లించిన బుకింగ్ తిరస్కరించబడితే లేదా అంగీకరించినట్లు నడవలేకపోతే, అసలు చెల్లింపు పద్ధతికి పూర్తిగా వాపసు ఇవ్వబడుతుంది (చూడండి","Refund Policy":"వాపసు విధానం","Content rules.":"కంటెంట్ నియమాలు.","Placements must be truthful, lawful and yours to use: no misleading claims, illegal or harmful products, malware, deceptive landing pages, or imitating Stackpile. A placement that breaks the rules can be paused or removed.":"ప్లేస్‌మెంట్లు నిజాయితీగా, చట్టబద్ధంగా మరియు మీరు ఉపయోగించే హక్కు కలిగినవిగా ఉండాలి: తప్పుదారి పట్టించే వాదనలు, చట్టవిరుద్ధమైన లేదా హానికరమైన ఉత్పత్తులు, మాల్వేర్, మోసపూరిత ల్యాండింగ్ పేజీలు లేదా Stackpileను అనుకరించడం వద్దు. నియమాలను ఉల్లంఘించే ప్లేస్‌మెంట్‌ను నిలిపివేయవచ్చు లేదా తొలగించవచ్చు.","Always labelled, never influential.":"ఎల్లప్పుడూ లేబుల్ చేయబడుతుంది, ఎప్పుడూ ప్రభావం చూపదు.","Every placement carries a visible “Sponsored” label and its outbound link uses rel=\"sponsored nofollow\" (":"ప్రతి ప్లేస్‌మెంట్‌పై కనిపించే “స్పాన్సర్ చేసినది” లేబుల్ ఉంటుంది మరియు దాని అవుట్‌బౌండ్ లింక్ rel=\"sponsored nofollow\" ను ఉపయోగిస్తుంది (","appended so you can see your visits). Sponsorship buys visibility only — no ranking credit and no dofollow links — and never changes search, rankings or recommendations, comes with no user data, and adds no click tracking or third-party ad script.":"మీ సందర్శనలను మీరు చూడగలిగేలా జోడించబడుతుంది). స్పాన్సర్‌షిప్ దృశ్యమానతను మాత్రమే కొనుగోలు చేస్తుంది — ర్యాంకింగ్ క్రెడిట్ లేదు, dofollow లింక్‌లు లేవు — మరియు శోధన, ర్యాంకింగ్‌లు లేదా సిఫార్సులను ఎప్పుడూ మార్చదు, దీనితో వినియోగదారు డేటా రాదు, మరియు క్లిక్ ట్రాకింగ్ లేదా థర్డ్-పార్టీ ప్రకటన స్క్రిప్ట్ జోడించదు.","Fixed term.":"స్థిర కాలం.","30 or 90 days, one-time USD payment; when online checkout opens, any applicable tax is added there and shown before you pay. No subscription, no auto-renewal, no silent extension — when the term ends the card comes down unless you book again. To cancel or change dates, brand, link or logo, email":"30 లేదా 90 రోజులు, ఒకసారి USD చెల్లింపు; ఆన్‌లైన్ చెక్‌అవుట్ తెరిచినప్పుడు, వర్తించే పన్ను అక్కడ జోడించబడి మీరు చెల్లించే ముందు చూపబడుతుంది. సబ్‌స్క్రిప్షన్ లేదు, ఆటో-రెన్యూవల్ లేదు, నిశ్శబ్ద పొడిగింపు లేదు — మీరు మళ్లీ బుక్ చేయకపోతే కాలం ముగిసినప్పుడు కార్డ్ తొలగించబడుతుంది. తేదీలు, బ్రాండ్, లింక్ లేదా లోగోను రద్దు చేయడానికి లేదా మార్చడానికి ఇమెయిల్ చేయండి","Payment & privacy.":"చెల్లింపు & గోప్యత.","When online checkout is enabled, Dodo Payments is the processor and Merchant of Record on its hosted checkout and may add applicable taxes; Stackpile never sees card details. Booking details are stored only to run the placement, as explained in the":"ఆన్‌లైన్ చెక్‌అవుట్ ప్రారంభించబడినప్పుడు, Dodo Payments దాని హోస్ట్ చేసిన చెక్‌అవుట్‌లో ప్రాసెసర్ మరియు Merchant of Recordగా ఉంటుంది మరియు వర్తించే పన్నులను జోడించవచ్చు; Stackpile కార్డ్ వివరాలను ఎప్పుడూ చూడదు. బుకింగ్ వివరాలు ప్లేస్‌మెంట్‌ను నడపడానికి మాత్రమే నిల్వ చేయబడతాయి — వివరాల కోసం చూడండి:","Privacy page":"గోప్యత పేజీ","Sponsor questions":"స్పాన్సర్ ప్రశ్నలు","What does the price include?":"ధరలో ఏమి ఉంటుంది?","The slot for 30 or 90 days at the price shown above, in USD. Booking is currently by email enquiry and no payment is taken on this site. When online checkout opens, Dodo Payments may convert to your local currency and add tax such as GST in India; the exact total will be shown before you pay.":"పైన చూపిన ధరకు 30 లేదా 90 రోజుల స్లాట్, USDలో. బుకింగ్ ప్రస్తుతం ఇమెయిల్ విచారణ ద్వారా జరుగుతుంది మరియు ఈ సైట్‌లో ఎటువంటి చెల్లింపు తీసుకోబడదు. ఆన్‌లైన్ చెక్‌అవుట్ తెరిచినప్పుడు, Dodo Payments మీ స్థానిక కరెన్సీకి మార్చి భారతదేశంలో GST వంటి పన్నును జోడించవచ్చు; ఖచ్చితమైన మొత్తం మీరు చెల్లించే ముందు చూపబడుతుంది.","Who charges me and sends the invoice?":"నా నుండి ఎవరు వసూలు చేస్తారు మరియు ఇన్వాయిస్ పంపుతారు?","Today, booking is arranged by email and no payment is taken on this site. When online checkout opens, Dodo Payments will be the Merchant of Record: it takes payment on its hosted checkout and issues the invoice/receipt. Stackpile never sees your card details.":"నేడు, బుకింగ్ ఇమెయిల్ ద్వారా ఏర్పాటు చేయబడుతుంది మరియు ఈ సైట్‌లో ఎటువంటి చెల్లింపు తీసుకోబడదు. ఆన్‌లైన్ చెక్‌అవుట్ తెరిచినప్పుడు, Dodo Payments Merchant of Recordగా ఉంటుంది: అది దాని హోస్ట్ చేసిన చెక్‌అవుట్‌లో చెల్లింపు తీసుకుని ఇన్వాయిస్/రసీదు జారీ చేస్తుంది. Stackpile మీ కార్డ్ వివరాలను ఎప్పుడూ చూడదు.","Your product here":"మీ ఉత్పత్తి ఇక్కడ","A slim strip right after Quick tools, seen by every Home visitor.":"త్వరిత టూల్స్ తర్వాత వెంటనే సన్నని స్ట్రిప్, ప్రతి హోమ్ సందర్శకుడికి కనిపిస్తుంది.","A native tile in the Most used grid.":"ఎక్కువగా ఉపయోగించే గ్రిడ్‌లో నేటివ్ టైల్.","A thin strip under the result area on every tool page.":"ప్రతి టూల్ పేజీలో ఫలిత ప్రాంతం కింద సన్నని స్ట్రిప్.","A card alongside the guides and category listings.":"గైడ్‌లు మరియు వర్గ జాబితాల పక్కన కార్డ్.","A compact tile in the Sponsored row on the Home page, right after Quick tools.":"హోమ్ పేజీలో స్పాన్సర్ చేసిన వరుసలో కాంపాక్ట్ టైల్, త్వరిత టూల్స్ తర్వాత వెంటనే.","A native tile in the Sponsored row on the Home page, sized like a tool card. Up to 4 sponsors share this placement.":"హోమ్ పేజీలో స్పాన్సర్ చేసిన వరుసలో టూల్ కార్డ్ పరిమాణంలో నేటివ్ టైల్. ఈ ప్లేస్‌మెంట్‌ను గరిష్టంగా 4 స్పాన్సర్లు పంచుకుంటారు.","A compact tile under the result area on every tool page.":"ప్రతి టూల్ పేజీలో ఫలిత ప్రాంతం కింద కాంపాక్ట్ టైల్.","Guides & categories card":"గైడ్‌లు & వర్గాల కార్డ్","A compact tile alongside the blog guides and the category listings.":"బ్లాగ్ గైడ్‌లు మరియు వర్గ జాబితాల పక్కన కాంపాక్ట్ టైల్.","Advertise on Stackpile →":"Stackpileలో ప్రకటన ఇవ్వండి →","Available":"అందుబాటులో ఉంది","Advertise →":"ప్రకటన ఇవ్వండి →","Sponsored placements":"స్పాన్సర్ చేసిన ప్లేస్‌మెంట్లు","Your brand":"మీ బ్రాండ్","One line about your product, shown next to the tools.":"మీ ఉత్పత్తి గురించి ఒక లైన్, టూల్స్ పక్కన చూపబడుతుంది.","pricing by email enquiry":"ఇమెయిల్ విచారణ ద్వారా ధర నిర్ణయం","Availability is confirmed by email.":"లభ్యత ఇమెయిల్ ద్వారా నిర్ధారించబడుతుంది.","Available to book.":"బుక్ చేయడానికి అందుబాటులో ఉంది.","Indicative availability — confirmed by email.":"సూచనాత్మక లభ్యత — ఇమెయిల్ ద్వారా నిర్ధారించబడుతుంది.","Opening checkout…":"చెక్‌అవుట్ తెరుచుకుంటోంది…","Online checkout not open yet":"ఆన్‌లైన్ చెక్‌అవుట్ ఇంకా తెరవలేదు","Book this slot":"ఈ స్లాట్‌ను బుక్ చేయండి","Pick a start date first.":"ముందు ప్రారంభ తేదీని ఎంచుకోండి.","Checking availability…":"లభ్యతను తనిఖీ చేస్తోంది…","Add your brand name.":"మీ బ్రాండ్ పేరును జోడించండి.","Add a one-line description (140 characters max).":"ఒక లైన్ వివరణను జోడించండి (గరిష్టంగా 140 అక్షరాలు).","Add an https:// link for the card.":"కార్డ్ కోసం https:// లింక్‌ను జోడించండి.","Logo must be an https:// image URL, or leave it empty.":"లోగో https:// చిత్ర URLగా ఉండాలి, లేదా దానిని ఖాళీగా వదిలేయండి.","Pick a start date that is today or later.":"నేడు లేదా తర్వాత ఉన్న ప్రారంభ తేదీని ఎంచుకోండి.","Add your name so I know who is booking.":"ఎవరు బుక్ చేస్తున్నారో నాకు తెలిసేలా మీ పేరును జోడించండి.","Add a valid email for the booking confirmation.":"బుకింగ్ నిర్ధారణ కోసం చెల్లుబాటు అయ్యే ఇమెయిల్‌ను జోడించండి.","Please tick the box confirming manual approval and the fixed term.":"దయచేసి మాన్యువల్ ఆమోదం మరియు స్థిర కాలాన్ని నిర్ధారించే బాక్స్‌ను టిక్ చేయండి.","Online checkout is off right now — please use the email button below and I will confirm your slot by reply.":"ఆన్‌లైన్ చెక్‌అవుట్ ఇప్పుడు ఆఫ్‌లో ఉంది — దయచేసి కింది ఇమెయిల్ బటన్‌ను ఉపయోగించండి, నేను సమాధానం ద్వారా మీ స్లాట్‌ను నిర్ధారిస్తాను.","Online checkout has just been switched off — please use the email button below instead.":"ఆన్‌లైన్ చెక్‌అవుట్ ఇప్పుడే ఆఫ్ చేయబడింది — దయచేసి బదులుగా కింది ఇమెయిల్ బటన్‌ను ఉపయోగించండి.","The booking could not be started. Check the details, or email hello@stackpile.dev to book at the price shown.":"బుకింగ్ ప్రారంభించబడలేదు. వివరాలను తనిఖీ చేయండి, లేదా చూపిన ధరకు బుక్ చేయడానికి hello@stackpile.devకు ఇమెయిల్ చేయండి.","The booking could not be started — the connection failed. Please use the email button below.":"బుకింగ్ ప్రారంభించబడలేదు — కనెక్షన్ విఫలమైంది. దయచేసి కింది ఇమెయిల్ బటన్‌ను ఉపయోగించండి.","Home · Sponsored row":"హోమ్ · స్పాన్సర్ చేసిన వరుస","Every tool page":"ప్రతి టూల్ పేజీ","Home · after Quick tools":"హోమ్ · త్వరిత టూల్స్ తర్వాత","Availability for the next 14 days":"తదుపరి 14 రోజుల లభ్యత","Payment not completed — no charge was taken.":"చెల్లింపు పూర్తి కాలేదు — ఎటువంటి వసూలు తీసుకోబడలేదు.","Your slot was not booked. You can try again below, or email hello@stackpile.dev and I will help.":"మీ స్లాట్ బుక్ చేయబడలేదు. మీరు కింద మళ్లీ ప్రయత్నించవచ్చు, లేదా hello@stackpile.devకు ఇమెయిల్ చేయండి, నేను సహాయం చేస్తాను.","Payment received — your booking is pending approval.":"చెల్లింపు అందింది — మీ బుకింగ్ ఆమోదం కోసం వేచి ఉంది.","1 · Pick a slot":"1 · స్లాట్‌ను ఎంచుకోండి","Term length":"కాల వ్యవధి","Next 14 days · indicative, confirmed by email":"తదుపరి 14 రోజులు · సూచనాత్మకం, ఇమెయిల్ ద్వారా నిర్ధారించబడుతుంది","2 · Term and start date":"2 · కాలం మరియు ప్రారంభ తేదీ","Check availability":"లభ్యతను తనిఖీ చేయండి","3 · Your card":"3 · మీ కార్డ్","Brand":"బ్రాండ్","Description":"వివరణ","One line, shown next to your logo. 140 characters max.":"ఒక లైన్, మీ లోగో పక్కన చూపబడుతుంది. గరిష్టంగా 140 అక్షరాలు.","One line about your product":"మీ ఉత్పత్తి గురించి ఒక లైన్","Link":"లింక్","Outbound link for your card — it will carry rel=\"sponsored nofollow\" (no ranking credit).":"మీ కార్డ్ కోసం అవుట్‌బౌండ్ లింక్ — దీనిలో rel=\"sponsored nofollow\" ఉంటుంది (ర్యాంకింగ్ క్రెడిట్ లేదు).","Logo URL (optional)":"లోగో URL (ఐచ్ఛికం)","An https image URL. Leave empty and the card runs without a logo.":"https చిత్ర URL. ఖాళీగా వదిలేయండి, కార్డ్ లోగో లేకుండా నడుస్తుంది.","Live preview — updates as you type":"లైవ్ ప్రివ్యూ — మీరు టైప్ చేస్తున్నప్పుడు నవీకరించబడుతుంది","4 · Who is booking":"4 · ఎవరు బుక్ చేస్తున్నారు","Email":"ఇమెయిల్","For the confirmation and setup emails only.":"నిర్ధారణ మరియు సెటప్ ఇమెయిల్‌ల కోసం మాత్రమే.","Note (optional)":"గమనిక (ఐచ్ఛికం)","Anything I should know before approving?":"ఆమోదించే ముందు నేను తెలుసుకోవాల్సినది ఏదైనా ఉందా?","Company website":"కంపెనీ వెబ్‌సైట్","Book by email — pre-filled":"ఇమెయిల్ ద్వారా బుక్ చేయండి — ముందే నింపబడింది","Show fewer":"తక్కువ చూపించండి","Start date":"ప్రారంభ తేదీ","Your name":"మీ పేరు","Sponsor slots: 10 placements · availability confirmed by email":"స్పాన్సర్ స్లాట్లు: 10 ప్లేస్‌మెంట్లు · లభ్యత ఇమెయిల్ ద్వారా నిర్ధారించబడుతుంది","Online checkout is not reachable right now. Email hello@stackpile.dev instead — the email button pre-fills your booking details.":"ఆన్‌లైన్ చెక్‌అవుట్ ఇప్పుడు అందుబాటులో లేదు. బదులుగా hello@stackpile.devకు ఇమెయిల్ చేయండి — ఇమెయిల్ బటన్ మీ బుకింగ్ వివరాలను ముందే నింపుతుంది.","Online checkout is not switched on yet — no payment is taken here. Email hello@stackpile.dev to book at the price shown; the email button pre-fills your booking details, and slots are confirmed first-come by reply.":"ఆన్‌లైన్ చెక్‌అవుట్ ఇంకా ప్రారంభించబడలేదు — ఇక్కడ ఎటువంటి చెల్లింపు తీసుకోబడదు. చూపిన ధరకు బుక్ చేయడానికి hello@stackpile.devకు ఇమెయిల్ చేయండి; ఇమెయిల్ బటన్ మీ బుకింగ్ వివరాలను ముందే నింపుతుంది, మరియు స్లాట్లు ముందు వచ్చినవారికి ముందు అనే ప్రాతిపదికన సమాధానం ద్వారా నిర్ధారించబడతాయి.","That slot is not free for the dates picked. Choose a later start date, or email hello@stackpile.dev.":"ఎంచుకున్న తేదీలకు ఆ స్లాట్ ఖాళీగా లేదు. తర్వాతి ప్రారంభ తేదీని ఎంచుకోండి, లేదా hello@stackpile.devకు ఇమెయిల్ చేయండి.","Prices are in USD, plus any tax Dodo adds at checkout. See Policies below for approval, refund and labelling rules.":"ధరలు USDలో ఉన్నాయి, చెక్‌అవుట్‌లో Dodo జోడించే పన్నుతో పాటు. ఆమోదం, వాపసు మరియు లేబులింగ్ నియమాల కోసం కింద విధానాలను చూడండి.","Availability check is offline — email hello@stackpile.dev and I will confirm the dates.":"లభ్యత తనిఖీ ఆఫ్‌లైన్‌లో ఉంది — hello@stackpile.devకు ఇమెయిల్ చేయండి, నేను తేదీలను నిర్ధారిస్తాను.","Could not check those dates just now — you can still continue, or email hello@stackpile.dev.":"ఇప్పుడు ఆ తేదీలను తనిఖీ చేయలేకపోయాము — మీరు ఇంకా కొనసాగవచ్చు, లేదా hello@stackpile.devకు ఇమెయిల్ చేయండి.","Those dates look taken (indicative). Try a later start date, or email hello@stackpile.dev to confirm.":"ఆ తేదీలు తీసుకున్నట్లు కనిపిస్తున్నాయి (సూచనాత్మకం). తర్వాతి ప్రారంభ తేదీని ప్రయత్నించండి, లేదా నిర్ధారించడానికి hello@stackpile.devకు ఇమెయిల్ చేయండి.","Those dates look free (indicative) — online checkout is not switched on yet and nothing is held. Email hello@stackpile.dev to book at the price shown; slots are confirmed by reply.":"ఆ తేదీలు ఖాళీగా ఉన్నట్లు కనిపిస్తున్నాయి (సూచనాత్మకం) — ఆన్‌లైన్ చెక్‌అవుట్ ఇంకా ప్రారంభించబడలేదు మరియు ఏదీ నిలిపి ఉంచబడలేదు. చూపిన ధరకు బుక్ చేయడానికి hello@stackpile.devకు ఇమెయిల్ చేయండి; స్లాట్లు సమాధానం ద్వారా నిర్ధారించబడతాయి.","Not available for those dates. Try a later start date, or email hello@stackpile.dev.":"ఆ తేదీలకు అందుబాటులో లేదు. తర్వాతి ప్రారంభ తేదీని ప్రయత్నించండి, లేదా hello@stackpile.devకు ఇమెయిల్ చేయండి.","I understand every booking is approved and set up manually by the owner, the card is labelled “Sponsored”, it never influences tool rankings, and it runs for the fixed term I picked with no silent renewal.":"ప్రతి బుకింగ్ యజమాని మాన్యువల్‌గా ఆమోదించి సెటప్ చేస్తారని, కార్డ్‌పై “స్పాన్సర్ చేసినది” లేబుల్ ఉంటుందని, అది టూల్ ర్యాంకింగ్‌లను ఎప్పుడూ ప్రభావితం చేయదని, మరియు నేను ఎంచుకున్న స్థిర కాలం పాటు నిశ్శబ్ద పునరుద్ధరణ లేకుండా నడుస్తుందని నాకు అర్థమైంది.","Thanks! Returning from checkout does not switch the placement on yet. I check every booking by hand, usually within 2 business days, set the slot up manually, and email you once it is running — or refund you in full if it cannot run.":"ధన్యవాదాలు! చెక్‌అవుట్ నుండి తిరిగి రావడం ప్లేస్‌మెంట్‌ను ఇంకా ప్రారంభించదు. నేను ప్రతి బుకింగ్‌ను చేతితో తనిఖీ చేస్తాను, సాధారణంగా 2 పని దినాల్లో, స్లాట్‌ను మాన్యువల్‌గా సెటప్ చేస్తాను, మరియు అది నడుస్తున్న తర్వాత మీకు ఇమెయిల్ చేస్తాను — లేదా అది నడవలేకపోతే పూర్తిగా వాపసు ఇస్తాను.","Dates are confirmed by email reply; nothing is held until confirmed. When online checkout opens, booking holds your dates for 45 minutes while you pay.":"తేదీలు ఇమెయిల్ సమాధానం ద్వారా నిర్ధారించబడతాయి; నిర్ధారించే వరకు ఏదీ నిలిపి ఉంచబడదు. ఆన్‌లైన్ చెక్‌అవుట్ తెరిచినప్పుడు, మీరు చెల్లిస్తున్నప్పుడు బుకింగ్ మీ తేదీలను 45 నిమిషాలు నిలిపి ఉంచుతుంది."});
  Object.assign(PHRASES.es,{"Put your brand inside the toolbox people open to get work done —":"Pon tu marca dentro de la caja de herramientas que la gente abre para hacer su trabajo —","1,186 free on-device tools, 52 one-click pipelines, 27 categories":"1,186 herramientas gratuitas en el dispositivo, 52 pipelines de un clic, 27 categorías",", from PDF and GST to data engineering and IT. No uploads, no accounts: your slot sits next to tools people already trust with their files.":", desde PDF y GST hasta ingeniería de datos e IT. Sin subidas, sin cuentas: tu espacio está junto a herramientas en las que la gente ya confía para sus archivos.","Prices in USD. Online checkout is not switched on yet, so booking is by email enquiry and no payment is taken on this site — the full rules are in Policies below.":"Precios en USD. El pago en línea aún no está activado, así que la reserva es por consulta por correo electrónico y no se cobra ningún pago en este sitio — las reglas completas están en Políticas más abajo.","Where your brand appears":"Dónde aparece tu marca","Every placement shows on phone and desktop. Pick a surface, choose 30 or 90 days — approval usually within two business days.":"Cada ubicación se muestra en teléfono y escritorio. Elige una superficie, elige 30 o 90 días — la aprobación suele llegar en dos días laborables.","The front door: hero, search and the sponsored row every visitor scrolls past.":"La puerta principal: el héroe, la búsqueda y la fila patrocinada por la que pasa cada visitante al desplazarse.","Every tool for work and life.":"Cada herramienta para el trabajo y la vida.","One pile, on your device.":"Una pila, en tu dispositivo.","Search 1,186 tools…":"Buscar 1,186 herramientas…","HOME STRIP · SPONSORED":"FRANJA DE INICIO · PATROCINADO","Warehouse costs, explained in one dashboard. Try it free →":"Costos de almacén de datos, explicados en un panel. Pruébalo gratis →","Sponsored tile":"Mosaico patrocinado","Documents":"Documentos","Business":"Negocios","Your brand here":"Tu marca aquí","Search tools…":"Buscar herramientas…","SPONSORED":"PATROCINADO","Warehouse costs, explained →":"Costos de almacén de datos, explicados →","Home strip":"Franja de inicio","A wide banner under the hero and search — the first sponsored surface every visitor sees, on phone and desktop.":"Un banner ancho bajo el héroe y la búsqueda — la primera superficie patrocinada que ve cada visitante, en teléfono y escritorio.","2 units · daily rotation":"2 unidades · rotación diaria","$79 / 30 days":"$79 / 30 días","$199 / 90 days · save $38":"$199 / 90 días · ahorra $38","Home tile":"Mosaico de inicio","A tool-card-sized tile in the Sponsored row, same size and shape as the tools around it. All four tiles always show — no rotation.":"Un mosaico del tamaño de una tarjeta de herramienta en la fila Patrocinado, del mismo tamaño y forma que las herramientas que lo rodean. Los cuatro mosaicos se muestran siempre — sin rotación.","4 units · always shown":"4 unidades · siempre visibles","$49 / 30 days":"$49 / 30 días","$119 / 90 days · save $28":"$119 / 90 días · ahorra $28","Inside the tools":"Dentro de las herramientas","Where the work happens — next to the workspace, never blocking it.":"Donde ocurre el trabajo — junto al espacio de trabajo, sin bloquearlo nunca.","stackpile.dev/tool/snowflake-cost":"stackpile.dev/tool/snowflake-cost","Snowflake Cost Calculator":"Calculadora de costos de Snowflake","TOOL STRIP · SPONSORED":"FRANJA DE HERRAMIENTA · PATROCINADO","See what every query really costs →":"Descubre cuánto cuesta realmente cada consulta →","Query costs, explained →":"Costos de consultas, explicados →","Tool strip":"Franja de herramienta","Inside tool pages beside the workspace — seen at the exact moment someone is solving the problem your product solves. Our highest-intent surface.":"Dentro de las páginas de herramientas, junto al espacio de trabajo — visible en el momento exacto en que alguien resuelve el problema que tu producto resuelve. Nuestra superficie de mayor intención.","$99 / 30 days":"$99 / 30 días","$249 / 90 days · save $48":"$249 / 90 días · ahorra $48","Guides & categories":"Guías y categorías","Readers learning a workflow, and browsers exploring a whole category or suite.":"Lectores que aprenden un flujo de trabajo y navegantes que exploran una categoría o suite completa.","stackpile.dev/blog/…":"stackpile.dev/blog/…","How to reconcile GSTR-2B":"Cómo conciliar GSTR-2B","GUIDE / CATEGORY · SPONSORED":"GUÍA / CATEGORÍA · PATROCINADO","Close your books faster →":"Cierra tus libros más rápido →","Guide / category":"Guía / categoría","After the intro of tool guides and on category and suite pages — readers in learning mode, matched to the topic they came for.":"Después de la introducción de las guías de herramientas y en páginas de categorías y suites — lectores en modo de aprendizaje, vinculados al tema por el que vinieron.","$59 / 30 days":"$59 / 30 días","$149 / 90 days · save $28":"$149 / 90 días · ahorra $28","Sample brand shown for illustration. Enquire with the form below — it pre-fills an email — or email":"Marca de ejemplo mostrada con fines ilustrativos. Consulta con el formulario de abajo — rellena previamente un correo electrónico — o escribe a","Availability & booking":"Disponibilidad y reserva","10 placements in total. Indicative availability, the next 14 days and the price for your term are in the form — pick a slot, term and start date, preview your card, then email to book. Online checkout is not switched on yet, so booking is by email enquiry and slots are confirmed first-come by reply; nothing is held until confirmed.":"10 ubicaciones en total. La disponibilidad indicativa, los próximos 14 días y el precio de tu período están en el formulario — elige un espacio, un período y una fecha de inicio, previsualiza tu tarjeta y luego escribe por correo para reservar. El pago en línea aún no está activado, así que la reserva es por consulta por correo electrónico y los espacios se confirman por orden de llegada mediante respuesta; nada queda apartado hasta que se confirma.","Loading the booking form… If it does not appear, email":"Cargando el formulario de reserva… Si no aparece, escribe a","with the slot, term, start date, your brand, a one-line description, your link and logo.":"con el espacio, el período, la fecha de inicio, tu marca, una descripción de una línea, tu enlace y tu logotipo.","Policies":"Políticas","Manual approval.":"Aprobación manual.","Every booking is approved and set up by hand by the owner, usually within 2 business days — a placement never goes live automatically. If a paid booking is rejected or cannot run as agreed, it is refunded in full to the original payment method (see the":"Cada reserva es aprobada y configurada a mano por el propietario, normalmente en 2 días laborables — una ubicación nunca se publica automáticamente. Si una reserva pagada se rechaza o no puede ejecutarse según lo acordado, se reembolsa íntegramente al método de pago original (consulta la","Refund Policy":"Política de reembolsos","Content rules.":"Reglas de contenido.","Placements must be truthful, lawful and yours to use: no misleading claims, illegal or harmful products, malware, deceptive landing pages, or imitating Stackpile. A placement that breaks the rules can be paused or removed.":"Las ubicaciones deben ser veraces, legales y de tu propiedad para usarlas: nada de afirmaciones engañosas, productos ilegales o dañinos, malware, páginas de destino engañosas ni imitación de Stackpile. Una ubicación que infrinja las reglas puede pausarse o eliminarse.","Always labelled, never influential.":"Siempre etiquetado, nunca influyente.","Every placement carries a visible “Sponsored” label and its outbound link uses rel=\"sponsored nofollow\" (":"Cada ubicación lleva una etiqueta visible de «Patrocinado» y su enlace saliente usa rel=\"sponsored nofollow\" (","appended so you can see your visits). Sponsorship buys visibility only — no ranking credit and no dofollow links — and never changes search, rankings or recommendations, comes with no user data, and adds no click tracking or third-party ad script.":"añadido para que puedas ver tus visitas). El patrocinio compra solo visibilidad — sin crédito de posicionamiento y sin enlaces dofollow — y nunca cambia la búsqueda, las clasificaciones ni las recomendaciones, no incluye datos de usuarios y no añade seguimiento de clics ni scripts publicitarios de terceros.","Fixed term.":"Período fijo.","30 or 90 days, one-time USD payment; when online checkout opens, any applicable tax is added there and shown before you pay. No subscription, no auto-renewal, no silent extension — when the term ends the card comes down unless you book again. To cancel or change dates, brand, link or logo, email":"30 o 90 días, pago único en USD; cuando se abra el pago en línea, cualquier impuesto aplicable se añadirá allí y se mostrará antes de que pagues. Sin suscripción, sin renovación automática, sin extensión silenciosa — cuando termina el período, la tarjeta se retira a menos que reserves de nuevo. Para cancelar o cambiar fechas, marca, enlace o logotipo, escribe a","Payment & privacy.":"Pago y privacidad.","When online checkout is enabled, Dodo Payments is the processor and Merchant of Record on its hosted checkout and may add applicable taxes; Stackpile never sees card details. Booking details are stored only to run the placement, as explained in the":"Cuando se habilite el pago en línea, Dodo Payments será el procesador y Merchant of Record en su pago alojado y podrá añadir los impuestos aplicables; Stackpile nunca ve los datos de la tarjeta. Los datos de reserva se guardan solo para ejecutar la ubicación, como se explica en la","Privacy page":"Página de privacidad","Sponsor questions":"Preguntas de patrocinadores","What does the price include?":"¿Qué incluye el precio?","The slot for 30 or 90 days at the price shown above, in USD. Booking is currently by email enquiry and no payment is taken on this site. When online checkout opens, Dodo Payments may convert to your local currency and add tax such as GST in India; the exact total will be shown before you pay.":"El espacio durante 30 o 90 días al precio mostrado arriba, en USD. La reserva es actualmente por consulta por correo electrónico y no se cobra ningún pago en este sitio. Cuando se abra el pago en línea, Dodo Payments podrá convertir a tu moneda local y añadir impuestos como el GST en la India; el total exacto se mostrará antes de que pagues.","Who charges me and sends the invoice?":"¿Quién me cobra y envía la factura?","Today, booking is arranged by email and no payment is taken on this site. When online checkout opens, Dodo Payments will be the Merchant of Record: it takes payment on its hosted checkout and issues the invoice/receipt. Stackpile never sees your card details.":"Hoy, la reserva se organiza por correo electrónico y no se cobra ningún pago en este sitio. Cuando se abra el pago en línea, Dodo Payments será el Merchant of Record: cobra el pago en su pago alojado y emite la factura/recibo. Stackpile nunca ve los datos de tu tarjeta.","Your product here":"Tu producto aquí","A slim strip right after Quick tools, seen by every Home visitor.":"Una franja delgada justo después de Herramientas rápidas, visible para cada visitante de Inicio.","A native tile in the Most used grid.":"Un mosaico nativo en la cuadrícula Más usadas.","A thin strip under the result area on every tool page.":"Una franja fina bajo el área de resultados en cada página de herramienta.","A card alongside the guides and category listings.":"Una tarjeta junto a las guías y los listados de categorías.","A compact tile in the Sponsored row on the Home page, right after Quick tools.":"Un mosaico compacto en la fila Patrocinado de la página de Inicio, justo después de Herramientas rápidas.","A native tile in the Sponsored row on the Home page, sized like a tool card. Up to 4 sponsors share this placement.":"Un mosaico nativo en la fila Patrocinado de la página de Inicio, del tamaño de una tarjeta de herramienta. Hasta 4 patrocinadores comparten esta ubicación.","A compact tile under the result area on every tool page.":"Un mosaico compacto bajo el área de resultados en cada página de herramienta.","Guides & categories card":"Tarjeta de guías y categorías","A compact tile alongside the blog guides and the category listings.":"Un mosaico compacto junto a las guías del blog y los listados de categorías.","Advertise on Stackpile →":"Anúnciate en Stackpile →","Available":"Disponible","Advertise →":"Anúnciate →","Sponsored placements":"Ubicaciones patrocinadas","Your brand":"Tu marca","One line about your product, shown next to the tools.":"Una línea sobre tu producto, mostrada junto a las herramientas.","pricing by email enquiry":"precios por consulta por correo electrónico","Availability is confirmed by email.":"La disponibilidad se confirma por correo electrónico.","Available to book.":"Disponible para reservar.","Indicative availability — confirmed by email.":"Disponibilidad indicativa — confirmada por correo electrónico.","Opening checkout…":"Abriendo el pago…","Online checkout not open yet":"El pago en línea aún no está abierto","Book this slot":"Reservar este espacio","Pick a start date first.":"Elige primero una fecha de inicio.","Checking availability…":"Comprobando disponibilidad…","Add your brand name.":"Añade el nombre de tu marca.","Add a one-line description (140 characters max).":"Añade una descripción de una línea (140 caracteres como máximo).","Add an https:// link for the card.":"Añade un enlace https:// para la tarjeta.","Logo must be an https:// image URL, or leave it empty.":"El logotipo debe ser una URL de imagen https://, o déjalo vacío.","Pick a start date that is today or later.":"Elige una fecha de inicio que sea hoy o posterior.","Add your name so I know who is booking.":"Añade tu nombre para que sepa quién reserva.","Add a valid email for the booking confirmation.":"Añade un correo electrónico válido para la confirmación de la reserva.","Please tick the box confirming manual approval and the fixed term.":"Marca la casilla que confirma la aprobación manual y el período fijo.","Online checkout is off right now — please use the email button below and I will confirm your slot by reply.":"El pago en línea está desactivado ahora mismo — usa el botón de correo electrónico de abajo y confirmaré tu espacio por respuesta.","Online checkout has just been switched off — please use the email button below instead.":"El pago en línea acaba de desactivarse — usa en su lugar el botón de correo electrónico de abajo.","The booking could not be started. Check the details, or email hello@stackpile.dev to book at the price shown.":"No se pudo iniciar la reserva. Revisa los datos, o escribe a hello@stackpile.dev para reservar al precio mostrado.","The booking could not be started — the connection failed. Please use the email button below.":"No se pudo iniciar la reserva — la conexión falló. Usa el botón de correo electrónico de abajo.","Home · Sponsored row":"Inicio · Fila Patrocinado","Every tool page":"Cada página de herramienta","Home · after Quick tools":"Inicio · después de Herramientas rápidas","Availability for the next 14 days":"Disponibilidad para los próximos 14 días","Payment not completed — no charge was taken.":"Pago no completado — no se realizó ningún cargo.","Your slot was not booked. You can try again below, or email hello@stackpile.dev and I will help.":"Tu espacio no se reservó. Puedes intentarlo de nuevo abajo, o escribir a hello@stackpile.dev y te ayudaré.","Payment received — your booking is pending approval.":"Pago recibido — tu reserva está pendiente de aprobación.","1 · Pick a slot":"1 · Elige un espacio","Term length":"Duración del período","Next 14 days · indicative, confirmed by email":"Próximos 14 días · indicativo, confirmado por correo electrónico","2 · Term and start date":"2 · Período y fecha de inicio","Check availability":"Comprobar disponibilidad","3 · Your card":"3 · Tu tarjeta","Brand":"Marca","Description":"Descripción","One line, shown next to your logo. 140 characters max.":"Una línea, mostrada junto a tu logotipo. 140 caracteres como máximo.","One line about your product":"Una línea sobre tu producto","Link":"Enlace","Outbound link for your card — it will carry rel=\"sponsored nofollow\" (no ranking credit).":"Enlace saliente para tu tarjeta: llevará rel=\"sponsored nofollow\" (sin crédito de posicionamiento).","Logo URL (optional)":"URL del logotipo (opcional)","An https image URL. Leave empty and the card runs without a logo.":"Una URL de imagen https. Déjala vacía y la tarjeta funcionará sin logotipo.","Live preview — updates as you type":"Vista previa en vivo — se actualiza mientras escribes","4 · Who is booking":"4 · Quién reserva","Email":"Correo electrónico","For the confirmation and setup emails only.":"Solo para los correos de confirmación y configuración.","Note (optional)":"Nota (opcional)","Anything I should know before approving?":"¿Algo que deba saber antes de aprobar?","Company website":"Sitio web de la empresa","Book by email — pre-filled":"Reservar por correo electrónico — prellenado","Show fewer":"Mostrar menos","Start date":"Fecha de inicio","Your name":"Tu nombre","Sponsor slots: 10 placements · availability confirmed by email":"Espacios de patrocinador: 10 ubicaciones · disponibilidad confirmada por correo electrónico","Online checkout is not reachable right now. Email hello@stackpile.dev instead — the email button pre-fills your booking details.":"El pago en línea no está accesible ahora mismo. Escribe en su lugar a hello@stackpile.dev — el botón de correo electrónico rellena previamente tus datos de reserva.","Online checkout is not switched on yet — no payment is taken here. Email hello@stackpile.dev to book at the price shown; the email button pre-fills your booking details, and slots are confirmed first-come by reply.":"El pago en línea aún no está activado — aquí no se cobra ningún pago. Escribe a hello@stackpile.dev para reservar al precio mostrado; el botón de correo electrónico rellena previamente tus datos de reserva, y los espacios se confirman por orden de llegada mediante respuesta.","That slot is not free for the dates picked. Choose a later start date, or email hello@stackpile.dev.":"Ese espacio no está libre para las fechas elegidas. Elige una fecha de inicio posterior, o escribe a hello@stackpile.dev.","Prices are in USD, plus any tax Dodo adds at checkout. See Policies below for approval, refund and labelling rules.":"Los precios están en USD, más cualquier impuesto que Dodo añada en el pago. Consulta Políticas más abajo para las reglas de aprobación, reembolso y etiquetado.","Availability check is offline — email hello@stackpile.dev and I will confirm the dates.":"La comprobación de disponibilidad está sin conexión — escribe a hello@stackpile.dev y confirmaré las fechas.","Could not check those dates just now — you can still continue, or email hello@stackpile.dev.":"No se pudieron comprobar esas fechas ahora mismo — aún puedes continuar, o escribir a hello@stackpile.dev.","Those dates look taken (indicative). Try a later start date, or email hello@stackpile.dev to confirm.":"Esas fechas parecen ocupadas (indicativo). Prueba una fecha de inicio posterior, o escribe a hello@stackpile.dev para confirmar.","Those dates look free (indicative) — online checkout is not switched on yet and nothing is held. Email hello@stackpile.dev to book at the price shown; slots are confirmed by reply.":"Esas fechas parecen libres (indicativo) — el pago en línea aún no está activado y nada queda apartado. Escribe a hello@stackpile.dev para reservar al precio mostrado; los espacios se confirman por respuesta.","Not available for those dates. Try a later start date, or email hello@stackpile.dev.":"No disponible para esas fechas. Prueba una fecha de inicio posterior, o escribe a hello@stackpile.dev.","I understand every booking is approved and set up manually by the owner, the card is labelled “Sponsored”, it never influences tool rankings, and it runs for the fixed term I picked with no silent renewal.":"Entiendo que cada reserva es aprobada y configurada manualmente por el propietario, la tarjeta está etiquetada como «Patrocinado», nunca influye en las clasificaciones de herramientas y se ejecuta durante el período fijo que elegí sin renovación silenciosa.","Thanks! Returning from checkout does not switch the placement on yet. I check every booking by hand, usually within 2 business days, set the slot up manually, and email you once it is running — or refund you in full if it cannot run.":"¡Gracias! Volver del pago aún no activa la ubicación. Reviso cada reserva a mano, normalmente en 2 días laborables, configuro el espacio manualmente y te escribo por correo una vez que esté en marcha — o te reembolso íntegramente si no puede ejecutarse.","Dates are confirmed by email reply; nothing is held until confirmed. When online checkout opens, booking holds your dates for 45 minutes while you pay.":"Las fechas se confirman por respuesta por correo electrónico; nada queda apartado hasta que se confirma. Cuando se abra el pago en línea, la reserva apartará tus fechas durante 45 minutos mientras pagas."});
  /* Dynamic UI strings (counts, dates, prices, file names) cannot be
     exact dictionary keys. Template-translate the fixed frame and
     keep the variable parts (numbers, dates, money, names) intact.
     Runner dialog + sponsors booking render these on open/refresh;
     the MutationObserver then dictionary-hits them instantly. */
  var TPL = {
    hi: { step:"चरण", of:"/", steps:"चरण", onDevice:"इसी डिवाइस पर", doneSteps:function(n){return "हो गया — "+n+" चरण, फ़ाइल हर चरण से गुज़री।";},
      ready:"तैयार: ", runFiles:function(n){return "▶ इन "+n+" फ़ाइलों के साथ चलाएँ";}, download:"⬇ डाउनलोड करें ",
      pagesReady:function(n){return n+" पृष्ठ तैयार — और जोड़ें, फिर से लें, क्रम बदलें, फिर चलाएँ।";},
      retaking:function(n){return "पृष्ठ "+n+" फिर से ले रहे हैं — फ़ोटो लें या अपलोड करें; यह इस पृष्ठ की जगह लेगा।";},
      page:"पृष्ठ", preview:"झलक", delPage:"पृष्ठ हटाएँ", seeAll:function(n){return "सभी "+n+" पाइपलाइन देखें →";},
      pipelines:function(n){return n+" पाइपलाइन";}, stopped:"रुक गया: ", checkOrder:"क्रम जाँचें — ", firstThen:" पहले, फिर ",
      thenRun:" — फिर चलाएँ।", slots:"स्पॉन्सर स्लॉट: ", taken:" में से ", left:" बचे", pending:" लंबित",
      indicative:"संकेतात्मक, ईमेल से पुष्टि", placements:"10 प्लेसमेंट · उपलब्धता ईमेल से पुष्टि होती है",
      available:"उपलब्ध", soldOut:"बिक गया", until:"तक", bookedAhead:"आगे बुक", slotAvail:"उपलब्धता ईमेल से पुष्टि होती है।",
      days:"दिन", save:"बचाएँ", perDay:"/दिन", bookSlot:"यह स्लॉट बुक करें — ", from:"से", to:"तक",
      availFrom:"उपलब्ध: ", indicativeFrom:"संकेतात्मक उपलब्धता (ईमेल से पुष्टि): ", daysFrom:" दिन, शुरू ",
      bookingRef:"बुकिंग संदर्भ: ", sponsored:"स्पॉन्सर्ड: ", opensTab:" (नए टैब में खुलता है)",
      brandHere:"आपका ब्रांड यहाँ — Stackpile पर विज्ञापन दें", showMore:"और दिखाएँ", full:"भरा हुआ",
      openInd:"खुला (संकेतात्मक)", confirmedEmail:"ईमेल से पुष्टि", waitlist:"शुरू तारीख़ उसके बाद चुनें, या प्रतीक्षा सूची के लिए hello@stackpile.dev पर ईमेल करें।" },
    te: { step:"దశ", of:"/", steps:"దశలు", onDevice:"ఈ పరికరంలోనే", doneSteps:function(n){return "పూర్తయింది — "+n+" దశలు, ఫైల్ ప్రతి దశ గుండా వెళ్ళింది.";},
      ready:"సిద్ధం: ", runFiles:function(n){return "▶ ఈ "+n+" ఫైళ్లతో నడపండి";}, download:"⬇ డౌన్‌లోడ్ ",
      pagesReady:function(n){return n+" పేజీ(లు) సిద్ధం — మరిన్ని జోడించండి, మళ్లీ తీయండి, క్రమం మార్చండి, తర్వాత నడపండి.";},
      retaking:function(n){return "పేజీ "+n+" మళ్లీ తీస్తున్నారు — ఫోటో తీయండి లేదా అప్‌లోడ్ చేయండి; ఇది ఈ పేజీ స్థానంలో వస్తుంది.";},
      page:"పేజీ", preview:"ప్రివ్యూ", delPage:"పేజీని తొలగించండి", seeAll:function(n){return "అన్ని "+n+" పైప్‌లైన్‌లు చూడండి →";},
      pipelines:function(n){return n+" పైప్‌లైన్‌లు";}, stopped:"ఆగింది: ", checkOrder:"క్రమాన్ని తనిఖీ చేయండి — ", firstThen:" ముందు, తర్వాత ",
      thenRun:" — తర్వాత నడపండి.", slots:"స్పాన్సర్ స్లాట్లు: ", taken:" లో ", left:" మిగిలాయి", pending:" పెండింగ్",
      indicative:"సూచనాత్మకం, ఈమెయిల్‌తో ధృవీకరణ", placements:"10 ప్లేస్‌మెంట్లు · లభ్యత ఈమెయిల్‌తో ధృవీకరించబడుతుంది",
      available:"అందుబాటులో ఉన్నాయి", soldOut:"అమ్ముడయ్యాయి", until:"వరకు", bookedAhead:"ముందు బుక్ అయ్యాయి", slotAvail:"లభ్యత ఈమెయిల్‌తో ధృవీకరించబడుతుంది.",
      days:"రోజులు", save:"ఆదా", perDay:"/రోజు", bookSlot:"ఈ స్లాట్ బుక్ చేయండి — ", from:"నుండి", to:"వరకు",
      availFrom:"అందుబాటులో ఉంది: ", indicativeFrom:"సూచనాత్మక లభ్యత (ఈమెయిల్‌తో ధృవీకరణ): ", daysFrom:" రోజులు, ప్రారంభం ",
      bookingRef:"బుకింగ్ సూచన: ", sponsored:"స్పాన్సర్డ్: ", opensTab:" (కొత్త ట్యాబ్‌లో తెరుస్తుంది)",
      brandHere:"మీ బ్రాండ్ ఇక్కడ — Stackpileలో ప్రకటన ఇవ్వండి", showMore:"మరిన్ని చూపించండి", full:"నిండింది",
      openInd:"ఖాళీ (సూచనాత్మకం)", confirmedEmail:"ఈమెయిల్‌తో ధృవీకరణ", waitlist:"ఆ తర్వాత ప్రారంభ తేదీని ఎంచుకోండి, లేదా వేచి జాబితా కోసం hello@stackpile.devకు ఈమెయిల్ చేయండి." },
    es: { step:"PASO", of:"DE", steps:"PASOS", onDevice:"EN EL DISPOSITIVO", doneSteps:function(n){return "Listo — "+n+" pasos, el archivo pasó por cada uno.";},
      ready:"Listo: ", runFiles:function(n){return "▶ Ejecutar con estos "+n+" archivos";}, download:"⬇ Descargar ",
      pagesReady:function(n){return n+" página(s) listas — añade más, repite, reordena y ejecuta.";},
      retaking:function(n){return "Repitiendo la página "+n+" — haz una foto o sube una; reemplaza esta página.";},
      page:"Página", preview:"vista previa", delPage:"Eliminar página", seeAll:function(n){return "Ver los "+n+" pipelines →";},
      pipelines:function(n){return n+" pipelines";}, stopped:"Detenido en: ", checkOrder:"Revisa el orden — ", firstThen:" primero, luego ",
      thenRun:" — y ejecuta.", slots:"Espacios de patrocinio: ", taken:" de ", left:" libres", pending:" pendientes",
      indicative:"indicativo, confirmado por correo", placements:"10 ubicaciones · disponibilidad confirmada por correo",
      available:"disponibles", soldOut:"Agotado", until:"hasta", bookedAhead:"reservados por adelantado", slotAvail:"La disponibilidad se confirma por correo.",
      days:"días", save:"ahorra", perDay:"/día", bookSlot:"Reservar este espacio — ", from:"desde", to:"hasta",
      availFrom:"Disponible: ", indicativeFrom:"Disponibilidad indicativa (confirmada por correo): ", daysFrom:" días desde ",
      bookingRef:"Referencia de reserva: ", sponsored:"Patrocinado: ", opensTab:" (se abre en una pestaña nueva)",
      brandHere:"Tu marca aquí — anuncia en Stackpile", showMore:"Mostrar más", full:"completo",
      openInd:"libre (indicativo)", confirmedEmail:"confirmado por correo", waitlist:"Elige una fecha de inicio posterior, o escribe a hello@stackpile.dev para la lista de espera." }    ,
    de: { step:"SCHRITT", of:"VON", steps:"SCHRITTE", onDevice:"AUF DEM GERÄT", doneSteps:function(n){return "Fertig — "+n+" Schritte, Datei durch jeden geführt.";},
      ready:"Bereit: ", runFiles:function(n){return "▶ Mit diesen "+n+" Dateien ausführen";}, download:"⬇ Herunterladen ",
      pagesReady:function(n){return n+" Seite(n) bereit — weitere hinzufügen, neu aufnehmen, umordnen, dann ausführen.";},
      retaking:function(n){return "Seite "+n+" wird neu aufgenommen — Foto machen oder hochladen; ersetzt diese Seite.";},
      page:"Seite", preview:"Vorschau", delPage:"Seite löschen", seeAll:function(n){return "Alle "+n+" Pipelines ansehen →";},
      pipelines:function(n){return n+" Pipelines";}, stopped:"Gestoppt bei: ", checkOrder:"Reihenfolge prüfen — ", firstThen:" zuerst, dann ",
      thenRun:" — dann ausführen.", slots:"Sponsor-Slots: ", taken:" von ", left:" frei", pending:" ausstehend",
      indicative:"unverbindlich, per E-Mail bestätigt", placements:"10 Platzierungen · Verfügbarkeit per E-Mail bestätigt",
      available:"verfügbar", soldOut:"Ausverkauft", until:"bis", bookedAhead:"im Voraus gebucht", slotAvail:"Verfügbarkeit wird per E-Mail bestätigt.",
      days:"Tage", save:"sparen", perDay:"/Tag", bookSlot:"Diesen Slot buchen — ", from:"ab", to:"bis",
      availFrom:"Verfügbar: ", indicativeFrom:"Unverbindliche Verfügbarkeit (per E-Mail bestätigt): ", daysFrom:" Tage ab ",
      bookingRef:"Buchungsreferenz: ", sponsored:"Gesponsert: ", opensTab:" (öffnet in neuem Tab)",
      brandHere:"Ihre Marke hier — auf Stackpile werben", showMore:"Mehr anzeigen", full:"voll",
      openInd:"frei (unverbindlich)", confirmedEmail:"per E-Mail bestätigt", waitlist:"Späteres Startdatum wählen oder für die Warteliste an hello@stackpile.dev schreiben." },
    fr: { step:"ÉTAPE", of:"SUR", steps:"ÉTAPES", onDevice:"SUR L'APPAREIL", doneSteps:function(n){return "Terminé — "+n+" étapes, fichier passé par chacune.";},
      ready:"Prêt : ", runFiles:function(n){return "▶ Exécuter avec ces "+n+" fichiers";}, download:"⬇ Télécharger ",
      pagesReady:function(n){return n+" page(s) prête(s) — ajoutez-en, reprenez, réordonnez, puis exécutez.";},
      retaking:function(n){return "Reprise de la page "+n+" — prenez une photo ou téléversez-en une ; elle remplace cette page.";},
      page:"Page", preview:"aperçu", delPage:"Supprimer la page", seeAll:function(n){return "Voir les "+n+" pipelines →";},
      pipelines:function(n){return n+" pipelines";}, stopped:"Arrêté à : ", checkOrder:"Vérifiez l'ordre — ", firstThen:" d'abord, puis ",
      thenRun:" — puis exécutez.", slots:"Emplacements sponsorisés : ", taken:" sur ", left:" restants", pending:" en attente",
      indicative:"indicatif, confirmé par e-mail", placements:"10 emplacements · disponibilité confirmée par e-mail",
      available:"disponibles", soldOut:"Complet", until:"jusqu'au", bookedAhead:"réservés à l'avance", slotAvail:"La disponibilité est confirmée par e-mail.",
      days:"jours", save:"économisez", perDay:"/jour", bookSlot:"Réserver cet emplacement — ", from:"à partir du", to:"au",
      availFrom:"Disponible : ", indicativeFrom:"Disponibilité indicative (confirmée par e-mail) : ", daysFrom:" jours à partir du ",
      bookingRef:"Référence de réservation : ", sponsored:"Sponsorisé : ", opensTab:" (s'ouvre dans un nouvel onglet)",
      brandHere:"Votre marque ici — annoncez sur Stackpile", showMore:"Afficher plus", full:"complet",
      openInd:"libre (indicatif)", confirmedEmail:"confirmé par e-mail", waitlist:"Choisissez une date de début ultérieure, ou écrivez à hello@stackpile.dev pour la liste d'attente." },
    pt: { step:"ETAPA", of:"DE", steps:"ETAPAS", onDevice:"NO DISPOSITIVO", doneSteps:function(n){return "Pronto — "+n+" etapas, arquivo passou por cada uma.";},
      ready:"Pronto: ", runFiles:function(n){return "▶ Executar com estes "+n+" arquivos";}, download:"⬇ Baixar ",
      pagesReady:function(n){return n+" página(s) pronta(s) — adicione mais, refaça, reordene e execute.";},
      retaking:function(n){return "Refazendo a página "+n+" — tire uma foto ou envie uma; substitui esta página.";},
      page:"Página", preview:"pré-visualização", delPage:"Excluir página", seeAll:function(n){return "Ver todos os "+n+" pipelines →";},
      pipelines:function(n){return n+" pipelines";}, stopped:"Parou em: ", checkOrder:"Verifique a ordem — ", firstThen:" primeiro, depois ",
      thenRun:" — e execute.", slots:"Espaços de patrocínio: ", taken:" de ", left:" livres", pending:" pendentes",
      indicative:"indicativo, confirmado por e-mail", placements:"10 espaços · disponibilidade confirmada por e-mail",
      available:"disponíveis", soldOut:"Esgotado", until:"até", bookedAhead:"reservados antecipadamente", slotAvail:"A disponibilidade é confirmada por e-mail.",
      days:"dias", save:"economize", perDay:"/dia", bookSlot:"Reservar este espaço — ", from:"a partir de", to:"até",
      availFrom:"Disponível: ", indicativeFrom:"Disponibilidade indicativa (confirmada por e-mail): ", daysFrom:" dias a partir de ",
      bookingRef:"Referência da reserva: ", sponsored:"Patrocinado: ", opensTab:" (abre em nova guia)",
      brandHere:"Sua marca aqui — anuncie no Stackpile", showMore:"Mostrar mais", full:"cheio",
      openInd:"livre (indicativo)", confirmedEmail:"confirmado por e-mail", waitlist:"Escolha uma data de início posterior, ou escreva para hello@stackpile.dev para a lista de espera." },
    ja: { step:"ステップ", of:"/", steps:"ステップ", onDevice:"デバイス上", doneSteps:function(n){return "完了 — "+n+"ステップ、ファイルは各ステップを通りました。";},
      ready:"準備完了：", runFiles:function(n){return "▶ この"+n+"ファイルで実行";}, download:"⬇ ダウンロード ",
      pagesReady:function(n){return n+"ページ準備完了 — 追加、撮り直し、並べ替えをしてから実行してください。";},
      retaking:function(n){return "ページ"+n+"を撮り直し中 — 写真を撮るかアップロードしてください。このページと置き換わります。";},
      page:"ページ", preview:"プレビュー", delPage:"ページを削除", seeAll:function(n){return n+"件のパイプラインをすべて見る →";},
      pipelines:function(n){return n+"件のパイプライン";}, stopped:"停止：", checkOrder:"順序を確認 — ", firstThen:" の次に ",
      thenRun:" — その後実行。", slots:"スポンサー枠：", taken:" / ", left:" 空き", pending:" 保留中",
      indicative:"目安、メールで確認", placements:"10枠 · 空き状況はメールで確認",
      available:"空きあり", soldOut:"完売", until:"まで", bookedAhead:"事前予約済み", slotAvail:"空き状況はメールで確認します。",
      days:"日", save:"お得", perDay:"/日", bookSlot:"この枠を予約 — ", from:"開始", to:"まで",
      availFrom:"空きあり：", indicativeFrom:"空き状況の目安（メールで確認）：", daysFrom:" 日間、開始 ",
      bookingRef:"予約参照：", sponsored:"スポンサー：", opensTab:"（新しいタブで開きます）",
      brandHere:"あなたのブランドをここに — Stackpileで広告", showMore:"もっと見る", full:"満枠",
      openInd:"空き（目安）", confirmedEmail:"メールで確認", waitlist:"それ以降の開始日を選ぶか、キャンセル待ちのため hello@stackpile.dev へメールしてください。" },
    /* Static URL locales that lacked TPL: patterns like "See all N
       pipelines →" never matched the phrase dictionary alone. */
    ko: { step:"단계", of:"/", steps:"단계", onDevice:"기기에서", doneSteps:function(n){return "완료 — "+n+"단계, 파일이 각 단계를 거쳤습니다.";},
      ready:"준비됨: ", runFiles:function(n){return "▶ 이 "+n+"개 파일로 실행";}, download:"⬇ 다운로드 ",
      pagesReady:function(n){return n+"페이지 준비됨 — 더 추가하고, 다시 찍고, 순서를 바꾼 뒤 실행하세요.";},
      retaking:function(n){return n+"페이지 다시 촬영 중 — 사진을 찍거나 업로드하면 이 페이지를 대체합니다.";},
      page:"페이지", preview:"미리보기", delPage:"페이지 삭제", seeAll:function(n){return "파이프라인 "+n+"개 모두 보기 →";},
      pipelines:function(n){return "파이프라인 "+n+"개";}, stopped:"중지됨: ", checkOrder:"순서 확인 — ", firstThen:" 다음 ",
      thenRun:" — 그다음 실행.", slots:"스폰서 슬롯: ", taken:" / ", left:" 남음", pending:" 대기",
      indicative:"참고용, 이메일로 확인", placements:"10개 자리 · 가능 여부는 이메일로 확인",
      available:"가능", soldOut:"매진", until:"까지", bookedAhead:"사전 예약됨", slotAvail:"가능 여부는 이메일로 확인합니다.",
      days:"일", save:"절약", perDay:"/일", bookSlot:"이 슬롯 예약 — ", from:"부터", to:"까지",
      availFrom:"가능: ", indicativeFrom:"참고 가능 여부(이메일 확인): ", daysFrom:"일, 시작 ",
      bookingRef:"예약 참조: ", sponsored:"스폰서: ", opensTab:"(새 탭에서 열림)",
      brandHere:"여기에 브랜드 — Stackpile에 광고", showMore:"더 보기", full:"만원",
      openInd:"가능(참고)", confirmedEmail:"이메일 확인", waitlist:"이후 시작일을 고르거나 대기 명단은 hello@stackpile.dev로 메일하세요." },
    zh: { step:"步骤", of:"/", steps:"步骤", onDevice:"在本机", doneSteps:function(n){return "完成 — "+n+" 步，文件已走过每一步。";},
      ready:"就绪：", runFiles:function(n){return "▶ 用这 "+n+" 个文件运行";}, download:"⬇ 下载 ",
      pagesReady:function(n){return n+" 页已就绪 — 可继续添加、重拍、排序，然后运行。";},
      retaking:function(n){return "正在重拍第 "+n+" 页 — 拍照或上传以替换此页。";},
      page:"页", preview:"预览", delPage:"删除页面", seeAll:function(n){return "查看全部 "+n+" 条流水线 →";},
      pipelines:function(n){return n+" 条流水线";}, stopped:"已停止：", checkOrder:"请检查顺序 — ", firstThen:"，然后 ",
      thenRun:" — 再运行。", slots:"赞助位：", taken:" / ", left:" 剩余", pending:" 待定",
      indicative:"参考，以邮件确认为准", placements:"10 个位置 · 可用性以邮件确认",
      available:"可用", soldOut:"售罄", until:"至", bookedAhead:"已提前预订", slotAvail:"可用性以邮件确认。",
      days:"天", save:"省", perDay:"/天", bookSlot:"预订此位 — ", from:"从", to:"至",
      availFrom:"可用：", indicativeFrom:"参考可用性（邮件确认）：", daysFrom:" 天，开始于 ",
      bookingRef:"预订编号：", sponsored:"赞助：", opensTab:"（在新标签页打开）",
      brandHere:"您的品牌在此 — 在 Stackpile 投放广告", showMore:"显示更多", full:"已满",
      openInd:"空闲（参考）", confirmedEmail:"邮件确认", waitlist:"请选择更晚的开始日期，或发邮件至 hello@stackpile.dev 加入候补。" },
    ru: { step:"ШАГ", of:"ИЗ", steps:"ШАГОВ", onDevice:"НА УСТРОЙСТВЕ", doneSteps:function(n){return "Готово — "+n+" шагов, файл прошёл каждый.";},
      ready:"Готово: ", runFiles:function(n){return "▶ Запустить с этими "+n+" файлами";}, download:"⬇ Скачать ",
      pagesReady:function(n){return n+" стр. готово — добавьте, переснимите, переставьте, затем запустите.";},
      retaking:function(n){return "Пересъёмка стр. "+n+" — сделайте фото или загрузите; заменит эту страницу.";},
      page:"Стр.", preview:"превью", delPage:"Удалить страницу", seeAll:function(n){return "Смотреть все "+n+" конвейеров →";},
      pipelines:function(n){return n+" конвейеров";}, stopped:"Остановлено на: ", checkOrder:"Проверьте порядок — ", firstThen:" сначала, затем ",
      thenRun:" — затем запустите.", slots:"Слоты спонсоров: ", taken:" из ", left:" свободно", pending:" ожидает",
      indicative:"ориентировочно, подтверждается по email", placements:"10 мест · доступность подтверждается по email",
      available:"доступно", soldOut:"Распродано", until:"до", bookedAhead:"забронировано заранее", slotAvail:"Доступность подтверждается по email.",
      days:"дн.", save:"экономия", perDay:"/день", bookSlot:"Забронировать слот — ", from:"с", to:"по",
      availFrom:"Доступно: ", indicativeFrom:"Ориентировочная доступность (email): ", daysFrom:" дн. с ",
      bookingRef:"Номер брони: ", sponsored:"Спонсор: ", opensTab:" (откроется в новой вкладке)",
      brandHere:"Ваш бренд здесь — реклама на Stackpile", showMore:"Показать ещё", full:"занято",
      openInd:"свободно (ориентир)", confirmedEmail:"подтверждено по email", waitlist:"Выберите более позднюю дату или напишите hello@stackpile.dev в лист ожидания." },
    ar: { step:"خطوة", of:"من", steps:"خطوات", onDevice:"على الجهاز", doneSteps:function(n){return "تم — "+n+" خطوات، مرّ الملف بكل واحدة.";},
      ready:"جاهز: ", runFiles:function(n){return "▶ تشغيل بهذه الملفات الـ"+n;}, download:"⬇ تنزيل ",
      pagesReady:function(n){return n+" صفحة جاهزة — أضف المزيد أو أعد الالتقاط أو أعد الترتيب ثم شغّل.";},
      retaking:function(n){return "إعادة التقاط الصفحة "+n+" — صوّر أو ارفع صورة؛ تستبدل هذه الصفحة.";},
      page:"صفحة", preview:"معاينة", delPage:"حذف الصفحة", seeAll:function(n){return "عرض كل مسارات العمل الـ"+n+" ←";},
      pipelines:function(n){return n+" مسارات عمل";}, stopped:"توقف عند: ", checkOrder:"تحقق من الترتيب — ", firstThen:" أولاً ثم ",
      thenRun:" — ثم شغّل.", slots:"مساحات الرعاة: ", taken:" من ", left:" متبقية", pending:" معلّقة",
      indicative:"تقديري، يُؤكد بالبريد", placements:"10 مواضع · التوفر يُؤكد بالبريد",
      available:"متاحة", soldOut:"نفدت", until:"حتى", bookedAhead:"محجوزة مسبقاً", slotAvail:"التوفر يُؤكد بالبريد.",
      days:"أيام", save:"وفّر", perDay:"/يوم", bookSlot:"احجز هذه المساحة — ", from:"من", to:"إلى",
      availFrom:"متاح: ", indicativeFrom:"توفر تقديري (بريد): ", daysFrom:" أيام من ",
      bookingRef:"مرجع الحجز: ", sponsored:"برعاية: ", opensTab:" (يفتح في تبويب جديد)",
      brandHere:"علامتك هنا — أعلن على Stackpile", showMore:"عرض المزيد", full:"ممتلئ",
      openInd:"مفتوح (تقديري)", confirmedEmail:"مؤكد بالبريد", waitlist:"اختر تاريخ بداية لاحقاً أو راسل hello@stackpile.dev لقائمة الانتظار." }
  };
  function tplTranslate(t, lang, d) {
    var L = TPL[lang]; if (!L) return null;
    var m;
    function lookup(s) { /* case-insensitive exact (STEP tag uppercases step names) */
      if (d[s]) return d[s];
      var low = s.toLowerCase();
      if (d.__lower && d.__lower[low]) return d.__lower[low];
      for (var k in d) if (k.toLowerCase() === low) return d[k];
      return s;
    }
    if ((m = t.match(/^STEP (\d+) OF (\d+) · (.+)$/)))
      return L.step + " " + m[1] + " " + L.of + " " + m[2] + " · " + lookup(m[3]);
    if ((m = t.match(/^1-CLICK PIPELINE · (\d+) STEPS · ON-DEVICE$/)))
      return "1-CLICK PIPELINE · " + m[1] + " " + L.steps + " · " + L.onDevice;
    if ((m = t.match(/^Done — (\d+) steps, file carried through each one\.$/))) return L.doneSteps(m[1]);
    if ((m = t.match(/^Done — (\d+) steps in one tap\. Files stayed on this device\.$/))) return L.doneSteps(m[1]);
    if ((m = t.match(/^Ready: (.+)$/))) return L.ready + m[1];
    if ((m = t.match(/^▶ Run with these (\d+) files$/))) return L.runFiles(m[1]);
    if ((m = t.match(/^⬇ Download (.+)$/))) return L.download + m[1];
    if ((m = t.match(/^(\d+) page\(s\) ready — add more, retake, reorder, then run\.$/))) return L.pagesReady(m[1]);
    if ((m = t.match(/^Retaking page (\d+) — take a photo or upload one; it replaces this page\.$/))) return L.retaking(m[1]);
    if ((m = t.match(/^Page (\d+) preview$/))) return L.page + " " + m[1] + " " + L.preview;
    if ((m = t.match(/^Delete page (\d+)$/))) return L.delPage + " " + m[1];
    if ((m = t.match(/^Page (\d+)$/))) return L.page + " " + m[1];
    if ((m = t.match(/^See all (\d+) pipelines →$/))) return L.seeAll(m[1]);
    if ((m = t.match(/^(\d+) pipelines$/))) return L.pipelines(m[1]);
    if ((m = t.match(/^Stopped at “([^”]+)”: (.+)$/))) return L.stopped + "“" + lookup(m[1]) + "”: " + m[2];
    if ((m = t.match(/^Check the order — (.+) — then run\.$/)))
      return L.checkOrder + m[1].split(" first, then ").map(lookup).join(L.firstThen) + L.thenRun;
    if ((m = t.match(/^Sponsor slots: (\d+) of (\d+) taken · (\d+) left(?: · (\d+) pending)?(?: · indicative, confirmed by email)?$/)))
      return L.slots + m[1] + L.taken + m[2] + " · " + m[3] + L.left + (m[4] ? " · " + m[4] + L.pending : "") +
        (t.indexOf("indicative") >= 0 ? " · " + L.indicative : "");
    if (t === "Sponsor slots: 10 placements · availability confirmed by email") return L.slots + L.placements;
    if ((m = t.match(/^(\d+) of (\d+) taken(?: · (\d+) pending)?(?: · Sold out(?: until (.+))?| · (\d+) available)?(?: · (\d+) booked ahead)?\.(?: Pick a start date after that, or email hello@stackpile\.dev for the waitlist\.)?$/)))
      return m[1] + L.taken + m[2] + (m[3] ? " · " + m[3] + L.pending : "") +
        (m[5] ? " · " + m[5] + " " + L.available : " · " + L.soldOut + (m[4] ? " " + L.until + " " + m[4] : "")) +
        (m[6] ? " · " + m[6] + " " + L.bookedAhead : "") + "." +
        (t.indexOf("waitlist") >= 0 ? " " + L.waitlist : "");
    if ((m = t.match(/^(\d+) slots? · availability confirmed by email\.$/))) return m[1] + " · " + L.slotAvail;
    if ((m = t.match(/^(\d+) of (\d+) free$/))) return m[1] + L.taken + m[2] + " " + L.available;
    if ((m = t.match(/^(\d+) of (\d+) left$/))) return m[1] + L.taken + m[2] + L.left;
    if ((m = t.match(/^(\d+) slots? · check by email$/))) return m[1] + " · " + L.confirmedEmail;
    if ((m = t.match(/^Sold out(?: · next (.+))?$/))) return L.soldOut + (m[1] ? " · " + m[1] : "");
    if ((m = t.match(/^(\$[\d.]+)\/day · (\d+) days(?: · save (\d+)% )?$/)))
      return m[1] + L.perDay + " · " + m[2] + " " + L.days + (m[3] ? " · " + L.save + " " + m[3] + "%" : "");
    if ((m = t.match(/^(\d+) days(?: · save up to (\d+)%| — (\$[\d,]+))?$/)))
      return m[1] + " " + L.days + (m[2] ? " · " + L.save + " " + m[2] + "%" : m[3] ? " — " + m[3] : "");
    if ((m = t.match(/^Book this slot — (\$[\d,]+)$/))) return L.bookSlot + m[1];
    if ((m = t.match(/^(.+) · (\d+) days · (\$[\d,]+|pricing by email enquiry)(?: · from (.+))?$/)))
      return lookup(m[1]) + " · " + m[2] + " " + L.days + " · " + (m[3].charAt(0) === "$" ? m[3] : lookup(m[3])) +
        (m[4] ? " · " + L.from + " " + m[4] : "");
    if ((m = t.match(/^(Available: |Indicative availability \(confirmed by email\): )(.+), (\d+) days from (.+?)(?: to (.+?))?(?: — (\$[\d,]+|pricing by email enquiry))?\.$/)))
      return (m[1].indexOf("Indicative") === 0 ? L.indicativeFrom : L.availFrom) + lookup(m[2]) + ", " + m[3] + L.daysFrom + m[4] +
        (m[5] ? " " + L.to + " " + m[5] : "") + (m[6] ? " — " + (m[6].charAt(0) === "$" ? m[6] : lookup(m[6])) : "") + ".";
    if ((m = t.match(/^Booking reference: (.+)\.$/))) return L.bookingRef + m[1] + ".";
    if ((m = t.match(/^Sponsored: (.+) \(opens in a new tab\)$/))) return L.sponsored + m[1] + L.opensTab;
    if (t === "Your brand here — advertise on Stackpile") return L.brandHere;
    if ((m = t.match(/^Show more \((\d+)\)$/))) return L.showMore + " (" + m[1] + ")";
    if ((m = t.match(/^(.+) — (full|open \(indicative\)|confirmed by email)$/)))
      return m[1] + " — " + (m[2] === "full" ? L.full : m[2].indexOf("open") === 0 ? L.openInd : L.confirmedEmail);
    return null;
  }
  /* Merged dictionary per language: bundled PHRASES (hi/te/es) plus
     the lazy pack phrases (de/fr/pt/ja full packs; hi/te/es packs now
     also carry the tool-internal UI block, so lazy must MERGE with
     bundled, never replace it — replacing lost the 774 bundled keys).
     Cached by lazy-object identity; a pack loading later (or the
     tool-ui block merging into it) rebuilds the merge. The lowercase
     index keeps tplTranslate lookup O(1) with thousands of keys. */
  var dictCache = {};
  /* Freeze fix: Object.keys() over a ~9,400-key pack costs ~0.8 ms, and
     this ran on EVERY dictTranslate call, so a page of ~10,000 strings
     blocked the main thread for 8-10 s (the "Not now" / language-switch
     freeze). Pack mutations (a new pack object, or the tool-UI block
     Object.assign'd in by its own script) only happen in another task,
     so counting once per task is enough: the "checked" mark clears on
     the next macrotask. (A microtask reset was not: translateText awaits
     between strings, so it recounted per string inside one long task.) */
  var dictTickQueued = false;
  function clearDictChecks() {
    dictTickQueued = false;
    for (var l in dictCache) if (dictCache[l]) dictCache[l].checked = false;
  }
  function markDictChecked(entry) {
    entry.checked = true;
    if (dictTickQueued) return;
    dictTickQueued = true;
    setTimeout(clearDictChecks, 0);
  }
  function mergedDict(lang) {
    var lazy = global.__SP_PHRASES && global.__SP_PHRASES[lang];
    var bundled = PHRASES[lang];
    if (!lazy && !bundled) return null;
    var hit = dictCache[lang];
    if (hit && hit.lazy === lazy && hit.checked) return hit.dict;
    var lazyCount = lazy ? Object.keys(lazy).length : 0;
    if (hit && hit.lazy === lazy && hit.lazyCount === lazyCount) { markDictChecked(hit); return hit.dict; }
    var dict = {};
    if (bundled) for (var k in bundled) dict[k] = bundled[k];
    if (lazy) for (var k2 in lazy) dict[k2] = lazy[k2];
    var lower = {};
    for (var k3 in dict) lower[k3.toLowerCase()] = dict[k3];
    Object.defineProperty(dict, "__lower", { value: lower });
    dictCache[lang] = { lazy: lazy, lazyCount: lazyCount, dict: dict, checked: false };
    markDictChecked(dictCache[lang]);
    return dict;
  }
  /* ---- localized page-depth packs (assets/i18n-depth/<lang>/) ----
     Server-built, hash-keyed translations of the English tool / category /
     page prose (How to use, worked examples, FAQ, control labels). Same
     segmentation and hash as functions/_lib/depth-segments.js (keep in
     sync): this is what makes a tool page switch fully, not just its
     title, in browsers with no on-device translation engine. Loaded for
     the current route only; a miss falls through to the next stage. */
  function depthHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function depthFnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i) & 0xff; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  var depthIndex = null;       // {chunks, langs:{lang:[files]}} from assets/i18n-depth/index.json
  var depthIndexP = null;
  var depthMaps = {};          // lang -> {common:{}, own:{}, loaded:{file:true}}
  var depthInflight = {};
  function depthRoutePath() {
    var p = (typeof location !== "undefined" && location.pathname) || "/";
    var m = /^\/([a-z]{2})(\/.*)?$/.exec(p);
    if (m && depthIndex && depthIndex.langs && depthIndex.langs[m[1]]) p = m[2] || "/";
    if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
    return p;
  }
  function depthFetchJson(url) {
    return global.fetch(url, { credentials: "same-origin" }).then(function (r) {
      return r && r.ok ? r.json() : null;
    }).catch(function () { return null; });
  }
  function ensureDepth(lang) {
    if (typeof global.fetch !== "function" || lang === "en") return Promise.resolve();
    if (!depthIndexP) depthIndexP = depthFetchJson("/assets/i18n-depth/index.json").then(function (j) { depthIndex = j; return j; });
    return depthIndexP.then(function (idx) {
      var files = idx && idx.langs && idx.langs[lang];
      if (!files) return;
      var dm = depthMaps[lang] || (depthMaps[lang] = { common: {}, own: {}, loaded: {} });
      var path = depthRoutePath();
      var rf = path === "/blog" ? "chunk-blog.json"
        : (path === "/" || path === "/categories") ? "chunk-home.json"
        : "chunk-" + (depthFnv1a(path) % idx.chunks) + ".json";
      var jobs = [];
      var want = function (file, apply) {
        if (dm.loaded[file] || files.indexOf(file) < 0) return;
        var key = lang + "/" + file;
        if (!depthInflight[key]) {
          depthInflight[key] = depthFetchJson("/assets/i18n-depth/" + lang + "/" + file).then(function (j) {
            if (j) { dm.loaded[file] = true; apply(j); }
          });
        }
        jobs.push(depthInflight[key]);
      };
      want("common.json", function (j) { dm.common = j.t || {}; });
      want(rf, function (j) {
        var r = j.routes && j.routes[path];
        if (r) for (var k in r) dm.own[k] = r[k];
      });
      return Promise.all(jobs).then(function () {});
    });
  }
  function depthLookup(text, lang) {
    var dm = depthMaps[lang];
    if (!dm) return null;
    var norm = text.replace(/\s+/g, " ").trim();
    var h = depthHash(norm);
    var v = dm.own[h];
    if (v === undefined) v = dm.common[h];
    return v === undefined ? null : v;
  }
  function dictTranslate(text, lang) {
    var d = mergedDict(lang);
    var t = text.trim();
    var put = function (v) { return text.replace(t, function () { return v; }); };
    if (d && d[t]) return put(d[t]);
    var dv = depthLookup(t, lang);
    if (dv !== null) return put(dv);
    if (!d) return null;
    var tpl = tplTranslate(t, lang, d);
    return tpl ? put(tpl) : null;
  }

  var chromeTranslators = {}; // lang -> Promise<translator|null>
  /* Some Chromium builds expose Translator but availability() never
     settles. Waiting out the 8 s engine timeout on every pick was the
     "nothing happens after I tap a language" lag. Give availability a
     short budget and remember a hang for this tab session, so later
     picks and the reload onto a /xx/ page go straight to the next engine. */
  var HANG_KEY = "sp_translator_hung_v1";
  function translatorHung() {
    try { return global.sessionStorage && global.sessionStorage.getItem(HANG_KEY) === "1"; } catch (e) { return false; }
  }
  function markTranslatorHung() {
    try { if (global.sessionStorage) global.sessionStorage.setItem(HANG_KEY, "1"); } catch (e) {}
  }
  function chromeTranslator(lang) {
    if (chromeTranslators[lang]) return chromeTranslators[lang];
    chromeTranslators[lang] = (async function () {
      if (typeof global.Translator === "undefined" || translatorHung()) return null;
      try {
        var opts = { sourceLanguage: "en", targetLanguage: lang };
        var avail = await withTimeout(global.Translator.availability(opts), 2000);
        if (avail == null) { markTranslatorHung(); return null; }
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
  /* prompt: "force" = a fresh pick in the language picker, always offer
     the download; "ask" = boot restore of an in-place language, offer
     unless declined before on this device; "never" = quiet/dynamic passes
     and static locale pages, use the model only if already on-device. */
  async function pickEngine(lang, prompt) {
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
      var ready = false, mayPrompt = prompt === "force" ||
        (prompt === "ask" && !(berg.wasDeclined && berg.wasDeclined(lang)));
      if (!mayPrompt) {
        /* Adapter without isDownloaded: cannot tell, keep ensure(). */
        if (typeof berg.isDownloaded !== "function") mayPrompt = true;
        else { try { mayPrompt = !!(await berg.isDownloaded(lang)); } catch (e) { mayPrompt = false; } }
      }
      if (mayPrompt) {
        try { ready = await withTimeout(berg.ensure(lang), 180000); } catch (e) { ready = false; }
      }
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
    var dict = dictTranslate(text, lang);
    if (dict !== null) { cacheSet(lang, text, dict); return dict; }
    var hit = cacheGet(lang, text);
    if (hit !== null) return hit;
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
        if (orig !== undefined) {
          /* Byte-exact restore only over our own write. If the app
             itself changed the node since (dynamic label/counter
             rendered in English while translated), that new value is
             the truth — restoring the stale original would clobber it. */
          var cur = itemValue(it);
          if (cur === orig || cur === itemOwnWrite(it)) itemSet(it, orig);
          return;
        }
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
    /* Ancestor flags, memoized per element: each element combines its
       own flags with its parent's, so a page of ~10k strings costs one
       visit per element instead of a 40-hop walk per element (that walk
       was the largest remaining main-thread cost after a language
       switch). Same rules as the walk it replaces: aria-hidden on an
       ancestor is ignored when a dialog sits at or below it. */
    var flagCache = typeof Map !== "undefined" ? new Map() : null;
    function ownFlags(n) {
      var tag = n.tagName || "", id = n.id, cls = typeof n.className === "string" ? n.className : "";
      var ga = n.getAttribute ? function (a) { return n.getAttribute(a); } : function () { return null; };
      var role = ga("role");
      return {
        main: tag === "MAIN" || tag === "ARTICLE" || id === "pageBody" || id === "pageContent" || role === "main",
        /* Article/page body specifically (not generic main, which also
           holds the hidden tool catalogue): its strings are the page
           the reader opened and must never be scoped out. */
        article: tag === "ARTICLE" || id === "pageBody" || id === "pageView" ||
          id === "blogView" || /(^|\s)art-body(\s|$)/.test(cls),
        chrome: tag === "FOOTER" || tag === "ASIDE" || tag === "NAV" || tag === "HEADER",
        dialog: role === "dialog" || ga("aria-modal") === "true" ||
          /(^|\s)(sp-pop|modal|drawer|sheet)(\s|$)/.test(cls),
        hard: !!n.hidden,
        aria: ga("aria-hidden") === "true"
      };
    }
    function flagsOf(n) {
      if (!n || n.nodeType !== 1) return null;
      if (flagCache && flagCache.has(n)) return flagCache.get(n);
      var o = ownFlags(n), p = flagsOf(n.parentNode);
      var f = {
        inMain: o.main || !!(p && p.inMain),
        inArticle: o.article || !!(p && p.inArticle),
        inChrome: o.chrome || !!(p && p.inChrome),
        inDialog: o.dialog || !!(p && p.inDialog),
        /* hidden ignoring aria-hidden (used under a dialog) */
        hardHidden: o.hard || !!(p && p.hardHidden)
      };
      f.hidden = o.dialog ? f.hardHidden : (o.hard || o.aria || !!(p && p.hidden));
      if (flagCache) flagCache.set(n, f);
      return f;
    }
    var keys = items.map(function (it) {
      if (it.kind === "title") return [1, 0, 0, 0];
      var el = it.node && it.node.nodeType === 3 ? it.node.parentNode : it.node;
      /* Thousands of items share ancestors: classify each element
         once, not once per text node (main-thread seconds on home). */
      if (classCache && el && classCache.has(el)) return classCache.get(el).slice();
      var fl = flagsOf(el) || {};
      var inMain = !!fl.inMain, inChrome = !!fl.inChrome, inDialog = !!fl.inDialog,
        hidden = !!fl.hidden, inArticle = !!fl.inArticle;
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
      clearLazy(); takeQueue();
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
    /* opts.restored: the applyLang wrapper already restored the whole
       body a moment ago; a second full-body walk only cost main-thread
       time on every switch. */
    if (!opts.quiet && !opts.restored && lang !== "en" && prevLang !== "en" && prevLang !== lang)
      restoreOriginals(root ? roots : null);
    /* Depth packs for this route (no-op for languages without one). */
    if (lang !== "en") { try { await ensureDepth(lang); } catch (e) { /* dictionary + engine still run */ } }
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
        if (orig === undefined) return;
        /* Same no-clobber rule as restoreOriginals: only restore
           over our own write, never over an app-changed value. */
        var cur = itemValue(it);
        if (cur === orig || cur === itemOwnWrite(it)) itemSet(it, orig);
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
      var dict = dictTranslate(src, lang);
      if (dict !== null) { cacheSet(lang, src, dict); itemSet(it, dict); return; }
      var hit = cacheGet(lang, src);
      if (hit !== null) { itemSet(it, hit); return; }
    });
    if (opts.explicit) delete engineCache[lang];
    if (!engineCache[lang]) engineCache[lang] = pickEngine(lang,
      opts.explicit ? (opts.userPick ? "force" : "ask") : "never");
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
          engineCache[lang] = pickEngine(lang, "never");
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
        var dict = dictTranslate(src, lang);
        if (dict !== null) { cacheSet(lang, src, dict); outs[i] = dict; return; }
        var hit = cacheGet(lang, src);
        if (hit !== null) { outs[i] = hit; return; }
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
  /* SPA wholesale re-renders (blog grid, article body) pause the
     observer so one intentional translatePage runs instead of
     hundreds of childList queues thrashing the main thread. */
  var muteMutations = 0;
  function pauseWatch() { muteMutations++; }
  function resumeWatch() {
    muteMutations = Math.max(0, muteMutations - 1);
    if (!muteMutations && queue.length) {
      clearTimeout(debounce);
      debounce = setTimeout(flushQueue, 0);
    }
  }
  /* Membership set for the queue: a language switch rewrites thousands
     of nodes, and queue.indexOf per mutation made queueing O(n^2). */
  var queued = typeof Set !== "undefined" ? new Set() : null;
  function queueHas(node) { return queued ? queued.has(node) : queue.indexOf(node) >= 0; }
  function takeQueue() {
    var q = queue; queue = [];
    if (queued) queued.clear();
    return q;
  }
  function queueRoot(node) {
    if (muteMutations || !node || inConsentOrStatus(node)) return;
    if (queueHas(node)) return;
    if (queued) queued.add(node);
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
    if (muteMutations || currentLang === "en" || !queue.length) {
      if (muteMutations) return;
      takeQueue();
      return;
    }
    var roots = takeQueue();
    /* Drop roots already covered by an ancestor root in the batch.
       Walk each root's ancestors against a Set (O(n * depth)): the old
       every-pair contains() check was O(n^2) and, with the thousands of
       nodes a language switch rewrites, blocked the main thread for
       ~2.5 s right after the switch. Text nodes are kept as before. */
    if (roots.length > 1 && typeof Set !== "undefined") {
      var rootSet = new Set(roots);
      roots = roots.filter(function (r) {
        if (r.nodeType === 3) return true;
        for (var p = r.parentNode; p; p = p.parentNode) if (rootSet.has(p)) return false;
        return true;
      });
    }
    translatePage(currentLang, roots, { quiet: true });
  }
  function handleMutations(records) {
    if (muteMutations || currentLang === "en") return;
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
    if ({ hi:1, te:1, es:1, fr:1, de:1, pt:1, id:1, vi:1, ar:1, ja:1, it:1, nl:1, zh:1, ru:1, uk:1, ko:1, pl:1, tr:1 }[code])
      return "Instant dictionary · browser full-page where supported";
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
        var next = code || global.CUR_LANG || "en";
        /* setLanguage() flags a real picker choice; boot restores and
           Clear data call it with inPlace and leave this unset. */
        var userPick = global.__SP_LANG_PICK === next;
        global.__SP_LANG_PICK = null;
        /* Edge-localized static pages already shipped chrome/meta for
           this locale. Skip the expensive explicit full-page pass that
           re-prompted Bergamot and re-scanned the whole blog DOM on
           every boot restore — but still run a quiet dictionary pass so
           JS-injected English (1-Click Pipelines strip, decks, cards)
           picks up phrases from the lazy pack. Without that, nav chrome
           (data-i18n) looked translated while home body stayed English. */
        if (next !== "en" && global.__SP_LOCALE && global.__SP_LOCALE === next) {
          currentLang = next;
          if (typeof document !== "undefined" && document.documentElement) {
            document.documentElement.lang = next;
            document.documentElement.dir = RTL[next] ? "rtl" : "ltr";
          }
          setTimeout(function () {
            if (currentLang !== next) return;
            translatePage(next, null, { quiet: true });
          }, 0);
          return r;
        }
        /* Explicit pick: offer the model download again even if it
           was declined before; dynamic re-renders never re-prompt. */
        translatePage(next, null, { explicit: true, userPick: userPick, restored: true });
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
    /* One boot pass for whatever is already in the DOM (tool grids
       re-rendered by lang-extra's applyLang before this file wrapped
       it). Edge-locale restoreLang later skips a second explicit pass
       via the applyLang wrap above. */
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
    pauseWatch: pauseWatch,
    resumeWatch: resumeWatch,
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

//# sourceMappingURL=page-translate.js.map
